import { createLayer, fmt, ink } from './orbit-guides.js';

const reasons = {
  static: 'Container is position: static',
  collapse: 'Container shrinks without items',
  position: 'Item stays in normal flow',
  centers: 'Multiple center items',
  'center-size': 'Center item exceeds the box',
  area: 'Items exceed available area',
  spacing: 'No room at this gap and sweep',
};
const curves = new Set(['spiral', 'logarithmic', 'superellipse', 'path', 'bezier']);
const rad = Math.PI / 180;
const xy = p => fmt(p.x) + ' ' + fmt(p.y);
const client = p => p && ({ x: p.clientX, y: p.clientY });
const middle = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const visible = r => r.width > 0 && r.height > 0;
const point = (angle, rx, ry = rx) => ({ x: rx * Math.sin(angle * rad), y: -ry * Math.cos(angle * rad) });
const px = (el, key) => parseFloat(el.style.getPropertyValue('--o-layout-fit-' + key));

// Use Orbit's own path sampler. In particular, interpolating the centers of
// three marks would turn a spiral into a triangle. Cache normalized samples.
const cache = new WeakMap();
function trace(samples, ring, record) {
  if (cache.get(ring)?.key !== record.key) {
    const layout = ring.getAttribute('o-layout');
    const count = Math.min(4096, Math.max(192, 48 * (+ring.getAttribute('o-turns') || 2)));
    const points = samples(ring, layout, Math.round(count)) || [];
    if (points.length && (layout === 'superellipse' || /z$/i.test(ring.getAttribute('o-path')?.trim()))) points.push(points[0]);
    cache.set(ring, { key: record.key, points });
  }
  return cache.get(ring).points;
}

function line(points, project) {
  let d = '', start = true;
  for (const local of points) {
    const p = project(local);
    if (!p) { start = true; continue; }
    d += (start ? 'M' : 'L') + xy(p);
    start = false;
  }
  return d;
}

// A wrapping flow can have asymmetric padding and borders. Positions from
// the packer are relative to its padding edge, before any viewport scaling.
function flowPlane(ring, rect, space) {
  const sx = rect.width / (ring.offsetWidth || 1), sy = rect.height / (ring.offsetHeight || 1);
  const x = rect.left + (ring.clientLeft + space.left + space.width / 2 - ring.scrollLeft) * sx;
  const y = rect.top + (ring.clientTop + space.top + space.height / 2 - ring.scrollTop) * sy;
  return p => ({ x: x + p.x * sx, y: y + p.y * sy });
}

function spacing(space) {
  const gap = fmt(space.gap) + (space.gap === space.gapY ? '' : ' × ' + fmt(space.gapY));
  return fmt(space.width) + ' × ' + fmt(space.height) + ' px  ·  gap ' + gap;
}

// The configured gap and the actual space between two boxes often differ,
// especially with weighted satellite spacing and multiple packed rows.
function clearance(item, items) {
  let distance = Infinity;
  const a = item.rect;
  for (const other of items) {
    if (other === item || other.ring !== item.ring) continue;
    if (!item.direct && !other.mark.matches('.satellite')) continue;
    const b = other.rect;
    const dx = Math.max(0, a.left - b.right, b.left - a.right);
    const dy = Math.max(0, a.top - b.bottom, b.top - a.bottom);
    distance = Math.min(distance, Math.hypot(dx, dy));
  }
  return distance;
}

function readout(layer, item, orbit, items) {
  const { ring, mark, rect, origin, fit, direct, index, count, layout } = item;
  const local = direct ? null : orbit.position(mark);
  const radius = direct ? px(mark, 'radius') : local?.radius;
  const angle = direct ? px(mark, 'angle') : local?.angle;
  const projected = local && (local.z ? orbit.project(ring, local) : item.plane?.project(local));
  const target = client(projected) || middle(rect);
  const lines = [layout + '   #' + index + '   ·   ' + count + (count === 1 ? ' item' : ' items')];
  if (origin && Number.isFinite(radius)) {
    layer.path('M' + xy(origin) + 'L' + xy(target), ink.active, 'radius');
    lines.push(fmt((angle % 360 + 360) % 360) + '°   r ' + fmt(radius) + ' px');
  }
  if (fit) lines.push(spacing(fit.space));
  if (!item.spatial && (direct || mark.matches('.satellite'))) {
    const distance = clearance(item, items);
    if (Number.isFinite(distance)) lines.push('Nearest box  ' + fmt(distance) + ' px');
  }
  if (local && item.spatial) {
    lines.push('xyz  ' + [local.x, local.y, local.z].map(fmt).join('  '));
    lines.push(projected ? 'screen  ' + fmt(target.x) + '  ' + fmt(target.y) : 'Projection unavailable');
  }
  // Prefer free space outside the layout, especially on narrow screens.
  const area = item.area;
  const height = lines.length * 16 + 20;
  const below = area.bottom + height < ring.ownerDocument.documentElement.clientHeight;
  const above = area.top > height;
  const y = below ? area.bottom + 8 :
    above ? area.top - height : rect.top > height ? rect.top - height : rect.bottom + 12;
  layer.box(rect, ink.active, 'selected', 3);
  layer.label(target.x, y, lines, ink.active, 'readout');
}

function drawRing(ctx, ring, direct) {
  const { state, layer, orbit, helpers, items } = ctx;
  const rect = ring.getBoundingClientRect();
  const fit = state.fit?.members.get(ring);
  if (!visible(rect) || rect.right < 0 || rect.bottom < 0 ||
      rect.left > state.view.innerWidth || rect.top > state.view.innerHeight) return;
  const spatial = !direct && !!helpers.composedClosest(ring, '.depth, .orbit-camera, [data-orbit-scene]');
  const layout = ring.getAttribute('o-layout') || (fit ? 'fit' : ring.matches('.helix') ? 'helix' :
    ring.matches('.sphere') ? 'sphere' : ring.matches('.cube') ? 'cube' : 'ring');
  if (fit?.reason) {
    layer.box(rect, ink.issue, 'fallback');
    layer.label(middle(rect).x, rect.bottom + 5, ['Flexbox fallback', reasons[fit.reason], spacing(fit.space)], ink.issue, 'reason');
    return;
  }
  const plane = !direct && orbit.plane(ring);
  const project = direct ? flowPlane(ring, rect, fit.space) : p => client(plane?.project(p));
  const origin = project({ x: 0, y: 0 });
  const css = state.view.getComputedStyle(ring);
  const property = (key, fallback, type = 'angle') =>
    helpers.cssNumber(ring, css.getPropertyValue('--o-' + key), fallback, type);
  const from = property('from', 0), direction = property('direction', 1, 'number');
  const range = fit ? Math.min(360, Math.max(0, property('range', 360))) : property('range', 360);
  const rx = parseFloat(css.width) / 2, ry = parseFloat(css.height) / 2;
  if (origin) layer.center(origin);
  function lane(x, y) {
    if (!(x > 0 && y > 0)) return;
    const points = Array.from({ length: 97 }, (_, i) => point(from + direction * range * i / 96, x, y));
    layer.path(line(points, project), ink.lane, 'lane', true);
  }
  if (direct) layer.box(rect, ink.box, 'container', 0);
  if (ring.hasAttribute('data-orbit-path') && curves.has(layout)) {
    const start = from + property('offset', 270) * direction + 90;
    const points = trace(helpers.samples, ring, state.paths.get(ring));
    layer.path(line(points.map(([angle, k]) => point(start + direction * angle, rx * k, ry * k)), project),
      ink.lane, 'curve', true);
  } else if (!fit && !ring.hasAttribute('data-orbit-poses') && !['grid', 'list', 'force', 'sphere', 'cube', 'helix', 'torus', 'fibonacci'].includes(layout)) {
    lane(rx, ry);
  }
  const radii = new Set();
  const marks = direct ? [...fit.items] : [...ring.querySelectorAll(':scope > .satellite, :scope > .vector, :scope > .side, :scope > [data-orbit-point]')];
  const centers = [], controls = [];
  const small = marks.length <= 16;
  let dots = '';
  for (const [i, mark] of marks.entries()) {
    const box = mark.getBoundingClientRect();
    if (!visible(box) || state.view.getComputedStyle(mark).visibility !== 'visible') continue;
    if (direct) controls.push({ rect: box, satellite: mark });
    const index = direct ? i : Number(mark.style.getPropertyValue('--o-index'));
    const count = direct ? marks.length : Number(mark.style.getPropertyValue('--o-count'));
    const radius = px(mark, 'radius');
    if (fit && radius > 0) radii.add(radius);
    const p = middle(box);
    centers.push(p);
    items.push({ mark, ring, rect: box, area: rect, index, count, origin, plane, layout, spatial, fit, direct });
    if (small) {
      if (!mark.matches('.vector, .side')) {
        layer.box(box, ink.box, 'bounds');
        if (!mark.querySelector('.gravity-spot, [o-layout="orbit"]')) layer.protect(box);
      }
      if (!mark.matches('.at-center')) layer.index(box, index);
    } else dots += 'M' + xy(p) + 'h.1';
  }
  if (direct && !helpers.composedClosest(ring, '.depth, .orbit-camera')) {
    helpers.boxIssues(controls, rect, (kind, entries) => ctx.report('item-' + kind, entries));
  }
  for (const radius of radii) lane(radius, radius);
  if (dots) layer.path(dots, ink.box, 'marks');
  if (layout === 'helix' && spatial) layer.path(line(centers, p => p), ink.lane, 'helix', true);
  if (layout === 'force') {
    for (const node of state.forces.get(ring)?.nodes || []) {
      if (node.target) layer.path('M' + xy(middle(node.el.getBoundingClientRect())) +
        'L' + xy(middle(node.target.el.getBoundingClientRect())), ink.lane, 'spring', true);
    }
  }
}

function nearest(items, pointer) {
  let best = 13, found;
  // A nested system takes precedence over the satellite containing it.
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (item.mark.contains(pointer.target)) return item;
    const p = middle(item.rect);
    const distance = Math.hypot(pointer.clientX - p.x, pointer.clientY - p.y);
    if (distance < best) { best = distance; found = item; }
  }
  return found;
}

// One layer per registered document or shadow root. Repaint on projection,
// scrolling and animation changes without making the layout dirty.
export function createInspector(state, helpers) {
  const { scope, doc, view } = state;
  const layer = createLayer(doc);
  const orbit = view.Orbit;
  const events = new view.AbortController();
  const listen = (el, type, fn) => el.addEventListener(type, fn, { capture: true, passive: true, signal: events.signal });
  let rings, flows, items = [], pointer, focused, frame = 0;
  const watched = new Set();
  const animations = new Set();
  const styles = new view.MutationObserver(schedule);

  function schedule() {
    if (!frame && !events.signal.aborted) frame = view.requestAnimationFrame(draw);
  }
  function draw() {
    view.cancelAnimationFrame(frame);
    frame = 0;
    items = [];
    const issues = [];
    const report = (type, entries) => issues.push({ type, entries });
    const ctx = { state, layer, helpers, orbit, items, report };
    for (const ring of rings) if (ring.isConnected) drawRing(ctx, ring, false);
    for (const flow of flows) if (flow.isConnected) drawRing(ctx, flow, true);
    helpers.checkCollisions(rings, report);
    for (const { type, entries } of issues) {
      for (const { rect } of entries) layer.box(rect, ink.issue, type, 2);
      const rect = entries[0].rect;
      if (rect.bottom < 0 || rect.top > view.innerHeight || rect.right < 0 || rect.left > view.innerWidth) continue;
      const top = type.endsWith('overflow') && rect.top > 32 ? rect.top - 30 : rect.bottom + 6;
      layer.label(middle(rect).x, top, [type.replace('-', ' ')], ink.issue, 'diagnostic');
    }
    const selected = pointer ? nearest(items, pointer) : items.findLast(item => item.mark.contains(focused));
    if (selected) readout(layer, selected, orbit, items);
    layer.paint();
    for (const anim of animations) if (anim.playState !== 'running' || !anim.effect?.target?.isConnected) animations.delete(anim);
    if (animations.size) schedule();
  }
  const move = event => {
    const next = { clientX: event.clientX, clientY: event.clientY, target: event.composedPath()[0] };
    const previous = pointer && nearest(items, pointer);
    pointer = next;
    if (previous !== nearest(items, next) || focused) schedule();
    focused = null;
  };
  listen(scope, 'pointermove', move);
  listen(scope, 'pointerdown', move);
  listen(scope, 'pointerout', e => { if (!e.relatedTarget) { pointer = null; schedule(); } });
  listen(scope, 'focusin', e => { focused = e.composedPath()[0]; pointer = null; schedule(); });
  listen(scope, 'focusout', () => { focused = null; schedule(); });
  listen(view, 'scroll', schedule);
  if (scope !== doc) listen(scope, 'scroll', schedule);
  for (const type of ['animationstart', 'transitionrun']) listen(scope, type, e => {
    if (!watched.has(e.target) && !helpers.composedClosest(e.target, '.dev-orbit')) return;
    for (const anim of e.target.getAnimations()) animations.add(anim);
    schedule();
  });

  return {
    update(nextRings, nextFlows) {
      rings = nextRings;
      flows = nextFlows;
      styles.disconnect();
      watched.clear();
      for (const root of [...rings, ...flows]) {
        for (let el = root; el && !watched.has(el); el = el.parentElement || el.getRootNode().host) {
          watched.add(el);
          styles.observe(el, { attributes: true, attributeFilter: ['style', 'class'] });
        }
        // Force simulations change child translations between layout passes.
        if (root.matches('[o-layout="force"]')) styles.observe(root, {
          attributes: true, attributeFilter: ['style', 'class'], subtree: true,
        });
      }
      if (!pointer) focused = scope.activeElement;
      draw();
    },
    destroy() {
      events.abort();
      styles.disconnect();
      view.cancelAnimationFrame(frame);
      layer.destroy();
      state.inspector = null;
    },
  };
}
