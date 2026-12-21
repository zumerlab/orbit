import { composedClosest, warnOnce } from './orbit-dom.js';

function visible(element) {
  if (element.checkVisibility) return element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const style = element.ownerDocument.defaultView.getComputedStyle(element);
  return style.visibility === 'visible' && style.opacity !== '0';
}

// A label is the text a satellite carries, in a capsule or directly in it.
// Its box can have empty space on either side, or text hanging outside it.
// Measure the text on each line, not the box that holds it.
function measure(ring, range, labels) {
  const doc = ring.ownerDocument;
  for (const satellite of ring.querySelectorAll(':scope > .satellite')) {
    const walker = doc.createTreeWalker(satellite, 4 /* SHOW_TEXT */);
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const parent = text.parentElement;
      if (!text.data.trim() || parent.closest('svg, script, style, [data-orbit-measure]') || !visible(parent)) continue;
      // A system nested in the satellite checks its own labels, and so does
      // the capsule that holds one.
      const nested = parent.closest('.bigbang, .gravity-spot');
      if (satellite.contains(nested) || parent.closest('.capsule')?.querySelector('.bigbang, .gravity-spot')) continue;
      range.selectNodeContents(text);
      for (const rect of range.getClientRects()) {
        if (rect.width > 2 && rect.height > 2) labels.push({ rect, text, ring, satellite });
      }
    }
  }
}

function lane(ring) {
  return [...ring.classList].find(token => /^orbit(-\d+)?$/.test(token));
}

function describe({ text, ring }) {
  return `"${text.data.trim().replace(/\s+/g, ' ').slice(0, 40)}" on .${lane(ring)}`;
}

function overlaps(a, b) {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return width > 2 && height > 2 && width * height > .1 * Math.min(a.width * a.height, b.width * b.height);
}

// Use inscribed circles so touching corners of the bounding boxes do not count.
function discsOverlap(a, b) {
  const dx = a.left + a.width / 2 - b.left - b.width / 2;
  const dy = a.top + a.height / 2 - b.top - b.height / 2;
  const radii = (Math.min(a.width, a.height) + Math.min(b.width, b.height)) / 2;
  return Math.hypot(dx, dy) < radii - 2;
}

function crowded(ring) {
  const discs = [];
  for (const satellite of ring.querySelectorAll(':scope > .satellite:not(.at-center, .at-value)')) {
    if (satellite.textContent.trim() || satellite.querySelector('.gravity-spot, .bigbang') || !visible(satellite)) continue;
    // Ignore transparent containers, even when they have an outline.
    const style = ring.ownerDocument.defaultView.getComputedStyle(satellite);
    if (style.backgroundImage === 'none' && /^(?:transparent|rgba\(.*, 0\)|.* \/ 0\))$/.test(style.backgroundColor)) continue;
    const rect = satellite.getBoundingClientRect();
    if (rect.width > 2 && rect.height > 2) discs.push({ rect, satellite });
  }
  return discs.length > 1 && firstOverlap(discs, discsOverlap);
}

// Use the widest and tallest boxes as cell dimensions. Each box touches
// at most four cells. Bound the sample in a cell even for a pile of boxes.
function firstOverlap(items, intersects) {
  let width = 1, height = 1;
  for (const { rect } of items) {
    width = Math.max(width, rect.width);
    height = Math.max(height, rect.height);
  }
  const cells = new Map();
  for (const item of items) {
    const { rect } = item;
    for (let x = Math.floor(rect.left / width); x <= Math.floor(rect.right / width); x++) {
      for (let y = Math.floor(rect.top / height); y <= Math.floor(rect.bottom / height); y++) {
        const key = x + ',' + y;
        const nearby = cells.get(key) || [];
        for (const other of nearby) {
          if (item.satellite !== other.satellite && intersects(rect, other.rect)) return [other, item];
        }
        if (nearby.length < 64) nearby.push(item);
        cells.set(key, nearby);
      }
    }
  }
}

// Ordinary HTML can still overflow after packing, for example when the
// author scales a control. Check the final boxes with the same tolerance.
export function boxIssues(items, box, report) {
  const outside = items.find(({ rect }) => rect.left < box.left - 2 || rect.right > box.right + 2 ||
    rect.top < box.top - 2 || rect.bottom > box.bottom + 2);
  if (outside) report('overflow', [outside]);
  const pair = firstOverlap(items, overlaps);
  if (pair) report('overlap', pair);
}

const spatialShapes = ['sphere', 'helix', 'cube'];

// Check the authored 3D controls, never the camera's current orientation.
function checkDepth(ring) {
  const spot = ring.parentElement;
  const depth = spot.classList.contains('depth');
  const shapes = spatialShapes.filter(name => ring.classList.contains(name));
  const layout = ring.getAttribute('o-layout');
  if (!depth && (layout ? layout.split(/\s+/).some(name => name === 'cartesian' || spatialShapes.includes(name)) : shapes.length)) {
    const shape = layout ? `o-layout="${layout}"` : '.' + shapes[0];
    warnOnce(ring, 'shape-depth', `${shape} on .${lane(ring)} needs a .gravity-spot.depth parent. Add .depth to the gravity spot.`);
  }
  if (shapes.length > 1) {
    warnOnce(ring, 'shape-conflict', `.${lane(ring)} has both .${shapes[0]} and .${shapes[1]}. Choose one satellite layout per ring.`);
  }
  if (spot.matches('.sphere, .helix, .cube') || (depth && ring.querySelector(':scope > .satellite:is(.sphere, .helix, .cube)'))) {
    warnOnce(spot, 'shape-placement', 'Put .sphere, .helix or .cube on a ring such as .orbit-8 inside .gravity-spot.depth.');
  }

  const view = ring.ownerDocument.defaultView;
  const style = view.getComputedStyle(ring);
  const tilts = ['--o-tilt-x', '--o-tilt-y', '--o-tilt-z'];
  for (const key of tilts) {
    const angle = style.getPropertyValue(key).trim();
    if (!angle || /^0(?:deg|rad|grad|turn)?$/.test(angle)) continue;
    if (!view.CSS.supports('transform', `rotateX(${angle})`)) {
      warnOnce(ring, key, `${key} on .${lane(ring)} needs a CSS angle such as 30deg or .25turn.`);
    } else if (!depth) {
      warnOnce(ring, 'tilt-depth', `${key} on .${lane(ring)} needs .depth on the parent .gravity-spot.`);
    }
  }

  // Check direct children only. A nested system has its own gravity spot and depth settings.
  for (const satellite of ring.querySelectorAll(':scope > .satellite')) {
    const sat = view.getComputedStyle(satellite);
    const z = sat.getPropertyValue('--o-z').trim();
    const ownZ = satellite.style.getPropertyValue('--o-z') ||
      (z && z !== '0' && z !== style.getPropertyValue('--o-z').trim());
    if (!depth && (ownZ || satellite.hasAttribute('data-depth'))) {
      warnOnce(ring, 'satellite-depth', `A satellite on .${lane(ring)} sets --o-z or data-depth outside .gravity-spot.depth. ` +
        'Add .depth to the gravity spot containing this ring.');
    } else if (ownZ && z && !view.CSS.supports('transform', `scaleZ(${z})`)) {
      warnOnce(ring, 'satellite-z', `Satellite --o-z on .${lane(ring)} uses unitless pixels. Use 40 instead of 40px.`);
    }
    if (tilts.some(key => satellite.style.getPropertyValue(key))) {
      warnOnce(ring, 'tilt-placement', `Move --o-tilt-x, --o-tilt-y or --o-tilt-z from the satellite to .${lane(ring)}.`);
    }
  }
}

/** Inspect the final positions across all lanes of each opt-in system. */
export function checkCollisions(rings, report) {
  const systems = new Map();
  for (const ring of rings) {
    if (!ring.isConnected || !composedClosest(ring, '.dev-orbit')) continue;
    if (ring.hasAttribute('data-orbit-scene')) continue;
    checkDepth(ring);
    // Points at different depths can share screen coordinates by design.
    if (composedClosest(ring, '.gravity-spot.depth, .bigbang.orbit-camera')) continue;
    const spot = ring.parentElement;
    if (!systems.has(spot)) systems.set(spot, []);
    systems.get(spot).push(ring);
  }
  for (const [spot, lanes] of systems) {
    const universe = composedClosest(spot, '.bigbang');
    if (!universe) continue;
    for (const collision of lanes) {
      const discs = crowded(collision);
      if (!discs) continue;
      report?.('satellite-overlap', discs);
      warnOnce(spot, 'satellite-overlap', `Satellites on .${lane(collision)} overlap. ` +
        'Reduce --o-size-ratio, spread the satellites out or move them to a larger ring.');
      break;
    }
    const labels = [];
    const range = spot.ownerDocument.createRange();
    for (const ring of lanes) measure(ring, range, labels);
    if (!labels.length) continue;

    boxIssues(labels, universe.getBoundingClientRect(), (kind, entries) => {
      report?.('label-' + kind, entries);
      if (kind === 'overflow') {
        warnOnce(spot, 'label-overflow', `Label ${describe(entries[0])} overflows its .bigbang. ` +
          'Try a smaller ring, a shorter label or a smaller --o-force.');
      } else {
        warnOnce(spot, 'label-overlap', `Labels ${describe(entries[0])} and ${describe(entries[1])} overlap. ` +
          'Shorten the labels, move one to another ring or increase the space between satellites.');
      }
    });
  }
}
