// CSS owns presentation; this scheduler owns discovery, ordering and invalidation.
// One observer per document batches related changes into one animation frame.
// Shared across repeated classic-script loads and ESM/classic entrypoints.
import { HIDDEN, composedClosest, orbitNumber, warnOnce } from './orbit-dom.js';
import { registerProperties } from './orbit-properties.js';
import { isScene, sceneChild, sceneModes, configureLayout, laneLayout, releaseScene, releaseCube } from './orbit-scenes.js';
import { expandRepeats } from './orbit-repeat.js';
import { boxIssues, checkCollisions } from './orbit-diagnostics.js';
import { bindControls, releaseControls, syncControls } from './orbit-controls.js';
import { updatePaths, disposePaths, samples } from './orbit-paths.js';
import { updateFit, disposeFit } from './orbit-fit.js';
import { updateForces, disposeForces } from './orbit-forces.js';
import { updateTime, disposeTime } from './orbit-time.js';
import { updateCameras, disposeCameras } from './orbit-camera.js';
import { updateLinks, disposeLinks } from './orbit-links.js';

const DEV = Symbol.for('zumer.orbit.dev.v1');
const STATE = Symbol.for('zumer.orbit.layout.state.v1');
const REGISTRY = Symbol.for('zumer.orbit.layout.registry.v1');
const PROBE = Symbol.for('zumer.orbit.layout.probe.v1');
const VISUALS = 'o-arc, o-progress';
const OBSERVE = { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true };

const STRUCTURE = '.gravity-spot, .orbit, [data-orbit-ring], o-arc, o-progress, [o-repeat], [data-orbit-copy], ' +
  '[o-bind], [o-toggle], [o-link], [o-center], [o-aim], [o-camera], [o-layout]';
const KINDS = '.satellite, .vector, .side, o-arc, o-progress';
// On a container of its own, these three are plain CSS (see _fit.scss).
const NATIVE = ['orbit', 'flex', 'grid'];

function describe(element) {
  const classes = [...element.classList].slice(0, 3).map(name => '.' + name).join('');
  return `<${element.localName}${classes ? ' ' + classes : ''}>`;
}

/** Explain empty or broken layouts: the usual reasons nothing shows up. */
function diagnose(ring) {
  if (ring.hasAttribute('data-orbit-scene')) return false;
  const spot = ring.parentElement;
  // A spot at the top of a shadow root sits in its host.
  const universe = composedClosest(spot.parentElement || spot.getRootNode().host, '.bigbang, .satellite');
  if (!universe) {
    warnOnce(spot, 'universe', 'A .gravity-spot is not inside a .bigbang, so it measures the viewport. ' +
      'Wrap it: <div class="bigbang"><div class="gravity-spot">…</div></div>.');
  } else if (universe.getClientRects().length && (!universe.clientWidth || !universe.clientHeight)) {
    warnOnce(universe, 'empty', `${describe(universe)} has no size (${universe.clientWidth}×${universe.clientHeight}px), ` +
      'so its system is invisible. Give it a width, or place it in a parent with a width.');
  }
  // Arcs and progress hide on an elliptical ring (see _support.scss); say why.
  const visual = ring.querySelector(':scope > o-arc, :scope > o-progress');
  if (visual) {
    const style = ring.ownerDocument.defaultView.getComputedStyle(ring);
    const x = style.getPropertyValue('--o-ellipse-x').trim(), y = style.getPropertyValue('--o-ellipse-y').trim();
    if ((x && Number(x) !== 1) || (y && Number(y) !== 1)) {
      warnOnce(ring, 'ellipse-visual', `${describe(visual)} is on ${describe(ring)}, which is stretched into an ellipse ` +
        `(--o-ellipse-x: ${x || 1}, --o-ellipse-y: ${y || 1}). Arcs and progress are drawn on circles only, so it is hidden. ` +
        'Put it on a round ring.');
    }
  }
  if (!composedClosest(ring, '.dev-orbit')) return false;
  for (const child of ring.children) {
    if (child.hasAttribute('data-orbit-measure') || child.hasAttribute('o-link')) continue;
    if (orbitNumber(child) !== undefined) {
      warnOnce(child, 'nested-ring', `${describe(child)} is inside another ring. Rings must be direct children of .gravity-spot; ` +
        'to nest a system, put a .gravity-spot directly inside a .satellite.');
    } else if (!child.matches(KINDS)) {
      warnOnce(child, 'ring-child', `${describe(child)} is not placed by its ring. A ring holds only .satellite, .vector, .side, <o-arc> and <o-progress>; ` +
        'wrap content as <div class="satellite"><div class="capsule">…</div></div>.');
    } else if (child.classList.contains('satellite')) {
      for (const inner of child.children) {
        if (!inner.matches('.capsule, .gravity-spot, .bigbang, [data-orbit-measure], [o-link], [o-bind]') &&
            !ring.matches('.auto-fit, [o-layout="fit"]')) {
          warnOnce(inner, 'satellite-child', `${describe(inner)} sits directly in a .satellite. Put content in a .capsule so it stays upright and centered.`);
        }
      }
    }
  }
  return true;
}

/** Write an attribute only when it changes: a same-value write still repaints SVG. */
export function setAttributeIfChanged(element, name, value) {
  const text = String(value);
  if (element.getAttribute(name) !== text) element.setAttribute(name, text);
}

export function setLayoutProperty(element, name, value) {
  const text = String(value);
  if (element.style.getPropertyValue(name) !== text) element.style.setProperty(name, text);
}

// An expression of plain numbers and angles, like calc(360deg / 12), has the
// same value wherever it is resolved. Anything with another unit, a keyword
// or a function outside these depends on where it is used.
const NUMBER = '(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?(?:deg|g?rad|turn)?(?![\\w%.])';
const MATH = '(?:calc|min|max|clamp|round|mod|rem|abs|sign|sin|cos|tan|asin|acos|atan2?|pow|sqrt|hypot|log|exp)\\(';
const CONSTANT = '(?:pi|e|infinity|nan|nearest|up|down|to-zero)(?![\\w(-])';
const PURE = new RegExp(`^(?:\\s|[-+*/(),]|${NUMBER}|${MATH}|${CONSTANT})+$`, 'i');
const RESOLVED = new Map();

/** Resolve calc()/angle units through the browser, without evaluating CSS as JS. */
export function cssNumber(element, value, fallback = 0, type = 'number') {
  const raw = String(value || '').trim();
  if (!raw) return fallback;
  if (type === 'number' && /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw)) return Number(raw);
  const angle = raw.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(deg|rad|grad|turn)?$/);
  if (type === 'angle' && angle) {
    return Number(angle[1]) * ({ deg: 1, rad: 180 / Math.PI, grad: .9, turn: 360 }[angle[2]] || 1);
  }
  // Every arc of a ring reads the same expressions. Asking the browser costs
  // a style recalculation each time, so ask once for each.
  const key = type + ' ' + raw;
  const known = RESOLVED.get(key);
  if (known !== undefined) return known ?? fallback;
  const resolved = measure(element, raw, type);
  if (type !== 'length' && PURE.test(raw)) {
    // An animated value is a new expression on every frame.
    if (RESOLVED.size >= 2000) RESOLVED.clear();
    RESOLVED.set(key, resolved);
  }
  return resolved ?? fallback;
}

function measure(element, raw, type) {
  const doc = element.ownerDocument;
  if (!doc?.documentElement) return null;
  let probe = doc[PROBE];
  if (!probe) {
    probe = doc.createElement('span');
    probe.setAttribute('data-orbit-measure', '');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'all:initial!important;position:fixed!important;visibility:hidden!important;pointer-events:none!important;width:0!important;height:0!important;overflow:hidden!important;';
    Object.defineProperty(doc, PROBE, { value: probe, configurable: true });
  }
  // A renderer that owns the whole document (React on `document`) removes the
  // nodes it did not create. A detached probe resolves nothing, so put it back.
  if (!probe.isConnected) doc.documentElement.appendChild(probe);
  const property = type === 'angle' ? 'rotate' : type === 'length' ? 'width' : 'scale';
  probe.style.removeProperty(property);
  probe.style.setProperty(property, raw, 'important');
  if (!probe.style.getPropertyValue(property)) return null;
  const computed = doc.defaultView.getComputedStyle(probe).getPropertyValue(property);
  const resolved = parseFloat(computed);
  return Number.isFinite(resolved) ? resolved : null;
}

// What a ring writes on each of its children.
const SLOT = ['--o-layout-index', '--o-index', '--o-count', '--o-fraction'];

/** Take back a child's slot once it is hidden, has left its ring or the ring is no longer one. */
function releaseSlot(item) {
  if (!item.style?.length) return;
  for (const name of SLOT) item.style.removeProperty(name);
}

function group(element) {
  if (element.hasAttribute('hidden') && element.matches(HIDDEN)) return null;
  // An arc with start is placed on the ring's scale: it takes no slot.
  if (element.localName === 'o-arc') return element.hasAttribute('start') ? 'placed' : 'arc';
  if (element.localName === 'o-progress') return 'progress';
  for (const name of ['satellite', 'vector', 'side']) if (element.classList.contains(name)) return name;
  return null;
}

function gapWeight(element) {
  const raw = element.getAttribute('o-weight');
  if (raw === null) return 1;
  const weight = Number(raw);
  if (Number.isFinite(weight) && weight > 0) return weight;
  warnOnce(element, 'weight', `${describe(element)} needs a positive o-weight. Using 1.`);
  return 1;
}

// Each weight sizes the gap AFTER its point. The last gap disappears on an
// open (fit-range) scale. Express both positions in units of the ring's step
// so CSS still handles range, direction, offsets and responsive fit changes.
function weightedSlots(items, steps, fitSteps) {
  const weights = items.map(gapWeight);
  const slots = [0];
  let largest = 0;
  for (const weight of weights) largest = Math.max(largest, weight);
  for (const weight of weights) slots.push(slots.at(-1) + weight / largest);
  const total = slots.pop();
  const open = slots.at(-1);
  return slots.map(distance => {
    const closedSlot = distance / total * steps;
    const fitSlot = open ? distance / open * fitSteps : 0;
    return `calc(${closedSlot} + ${fitSlot - closedSlot} * var(--o-fit-range, 0))`;
  });
}

function layoutRing(ring) {
  const poses = sceneModes(ring);
  const compact = !!poses && !ring.hasAttribute('data-orbit-ring');
  const groups = { arc: [], satellite: [], vector: [], side: [], placed: [], progress: [] };
  for (const child of ring.children) {
    const kind = compact ? (sceneChild(child) ? 'satellite' : null) : group(child);
    if (kind) groups[kind].push(child);
    else releaseSlot(child);
  }
  if (poses && !compact) {
    groups.satellite = groups.satellite.filter(mark => !mark.matches('.at-center, .at-value'));
  }
  configureLayout(ring, groups.satellite, poses, compact);
  const count = Math.max(groups.arc.length, groups.satellite.length, groups.vector.length, 1);
  // Preserve Orbit's existing mixed-group convention. Sides close a polygon
  // and therefore never subtract the fit-range endpoint. fit-range puts points
  // on both ends of the range; arcs are spans, so a ring of arcs only fills it.
  const sides = groups.side.length;
  const points = groups.satellite.length || groups.vector.length;
  const divisor = sides ? String(sides) : points ? `max(1, ${count} - var(--o-fit-range, 0))` : String(count);
  setLayoutProperty(ring, '--o-layout-angle', `calc(var(--o-range, 360deg) / ${divisor})`);
  for (const [kind, items] of Object.entries(groups)) {
    const weighted = (kind === 'satellite' || kind === 'vector') && items.some(item => item.hasAttribute('o-weight'));
    const slots = weighted && weightedSlots(items, sides || count, sides || Math.max(1, count - 1));
    items.forEach((item, i) => {
      const slot = kind === 'side' ? i - 1 : kind === 'progress' || kind === 'placed' ? 0 : i;
      setLayoutProperty(item, '--o-layout-index', weighted ? slots[i] : slot);
      setLayoutProperty(item, '--o-index', i);
      setLayoutProperty(item, '--o-count', items.length);
      setLayoutProperty(item, '--o-fraction', items.length > 1 ? i / (items.length - 1) : 0);
    });
  }
}

/** The rounded border box, or nothing for an element that has no such box (SVG). */
function boxSize(element) {
  return element.offsetWidth === undefined ? '' : element.offsetWidth + ' ' + element.offsetHeight;
}

/** Follow the size of a new ring or arc. */
function watch(state, element) {
  state.resize.observe(element);
  state.fresh.add(element);
}

function isScope(root) {
  return root?.nodeType === 9 || (root?.nodeType === 11 && !!root.host);
}

function scopeFor(element) {
  if (isScope(element)) return element;
  const root = element?.getRootNode?.();
  return isScope(root) ? root : null;
}

function composedContains(ancestor, node) {
  for (let current = node; current; current = current.getRootNode?.().host) {
    if (ancestor === current || ancestor.contains?.(current)) return true;
  }
  return false;
}

function registryFor(doc) {
  if (!doc[REGISTRY]) Object.defineProperty(doc, REGISTRY, {
    value: { states: new Set() }, configurable: true,
  });
  return doc[REGISTRY];
}

function cancel(state) {
  if (state.frame < 0) state.view.clearTimeout(-state.frame);
  else if (state.frame) state.view.cancelAnimationFrame(state.frame);
  state.frame = 0;
}

function settle(state) {
  for (const resolve of state.waiters.splice(0)) resolve();
}

// Moving a subtree between roots can let the new owner draw first.
export function layoutOwner(element) {
  return element.getRootNode()[STATE];
}

function releaseRing(state, ring) {
  const owner = layoutOwner(ring);
  if (owner !== state && owner?.rings.has(ring)) return;
  releaseScene(ring);
  ring.style.removeProperty('--o-layout-duration');
  ring.removeAttribute('data-orbit-ring');
  if (ring.style.getPropertyValue('--o-layout-cube-side')) releaseCube(ring);
  for (const name of ['--o-layout-number', '--o-layout-angle']) ring.style.removeProperty(name);
  for (const child of ring.children) releaseSlot(child);
}

function dispose(state) {
  if (state.disposed) return;
  state.disposed = true;
  cancel(state);
  settle(state);
  state.observer.disconnect();
  state.resize.disconnect();
  state.inspector?.destroy();
  for (const remove of state.listeners) remove();
  releaseControls(state);
  disposePaths(state);
  disposeFit(state);
  disposeForces(state);
  disposeTime(state);
  disposeCameras(state);
  disposeLinks(state);
  for (const ring of state.rings) releaseRing(state, ring);
  state.rings.clear();
  state.flows.clear();
  state.visuals.clear();
  state.dirty.clear();
  state.registry.states.delete(state);
  if (state.scope[STATE] === state) delete state.scope[STATE];
}

function pruneDisconnected(registry) {
  for (const state of registry.states) {
    if (state.scope.host && !state.scope.host.isConnected) dispose(state);
  }
}

function invalidateDescendants(state, target = state.scope) {
  for (const other of state.registry.states) {
    if (other !== state && other.scope.host && composedContains(target, other.scope.host)) {
      other.all = true;
      other.queue();
    }
  }
}

function hasLayoutStructure(node) {
  if (node.nodeType !== 1 || node.hasAttribute('data-orbit-measure')) return false;
  if (orbitNumber(node) !== undefined || node.matches(STRUCTURE)) return true;
  return !!node.querySelector(STRUCTURE);
}

function hasStylesheet(node) {
  return node.nodeType === 1 && (node.matches('style, link[rel~="stylesheet"]') ||
    !!node.querySelector('style, link[rel~="stylesheet"]'));
}

// Inherited direction and writing mode can swap logical padding or margins
// without resizing a border box. Arc text also depends on the font.
// Moving the camera changes only the projection. Keep drag events out of
// discovery, slot numbering and SVG redraws, including in shadow trees.
const READ_INLINE = /^(?:--o-(?!layout-|(?:yaw|pitch|zoom|perspective)$)|font|letter-spacing|word-spacing|direction$|writing-mode$)/;

function readDeclarations(text) {
  const declarations = new Map();
  for (const part of String(text || '').split(';')) {
    const colon = part.indexOf(':');
    if (colon < 0) continue;
    const name = part.slice(0, colon).trim();
    if (READ_INLINE.test(name)) declarations.set(name, part.slice(colon + 1).trim());
  }
  return declarations;
}

/** Did an inline style change touch something the drawing reads? */
function inlineStyleChanged(before, after) {
  if (before === after) return false;
  const was = readDeclarations(before), is = readDeclarations(after);
  if (was.size !== is.size) return true;
  for (const [name, value] of was) if (is.get(name) !== value) return true;
  return false;
}

// Observe selectors, repeats, weights, inline --o-* and font properties,
// and the attributes of arcs and progress bands.
// Anything else, like a transform or a custom property of the page written on
// an ancestor, leaves the drawing alone.
function attributeMatters(record, target) {
  const name = record.attributeName;
  if (name === 'class' || name === 'id' || name === 'dir' || name.startsWith('o-') || name === 'data-depth') return true;
  if (name === 'style') {
    const after = target.getAttribute('style');
    if (target.matches('[o-layout="orbit"], [o-layout="orbit"] > *') && record.oldValue !== after) return true;
    return inlineStyleChanged(record.oldValue, after);
  }
  // A hidden child gives its slot to its siblings.
  if (name === 'hidden') return target.parentElement?.matches('[o-layout="orbit"], [data-orbit-scene], [data-orbit-ring]');
  return !!target.matches?.(VISUALS);
}

function needsDiscovery(record, state) {
  if (record.attributeName === 'o-layout') {
    return !record.target.parentElement?.classList.contains('gravity-spot') || !state.rings.has(record.target);
  }
  if (record.type === 'childList') {
    if (record.nextSibling?.hasAttribute?.('data-orbit-copy')) return true;
    return [...record.addedNodes, ...record.removedNodes].some(hasLayoutStructure);
  }
  if (['o-repeat', 'o-bind', 'o-toggle', 'o-link', 'o-camera', 'o-center', 'o-aim'].includes(record.attributeName)) return true;
  if (record.attributeName !== 'class') return false;
  const element = record.target;
  return state.rings.has(element) || element.matches('[o-repeat], [o-camera], [o-aim]') || element.classList.contains('gravity-spot') ||
    orbitNumber(element) !== undefined ||
    (record.oldValue || '').split(/\s+/).some(token => token === 'gravity-spot' || token === 'orbit' || /^orbit-\d+$/.test(token));
}

function createState(scope) {
  const doc = scope.nodeType === 9 ? scope : scope.ownerDocument;
  const view = doc.defaultView;
  const registry = registryFor(doc);
  // Components adopted into another document bring the properties along.
  registerProperties(view);
  const state = { scope, doc, view, registry, rings: new Set(), flows: new Set(), visuals: new Set(), dirty: new Set(),
    scan: true, all: true, frame: 0, disposed: false, listeners: [], waiters: [], fresh: new Set(), sizes: new WeakMap() };
  const listen = (target, event, listener, options) => {
    target?.addEventListener(event, listener, options);
    state.listeners.push(() => target?.removeEventListener(event, listener, options));
  };
  bindControls(state, listen);
  // Draw on the next frame. Hidden pages get no frames, so they use a task:
  // layouts are ready in background tabs and in tests.
  const queue = () => {
    if (state.disposed || state.frame) return;
    const run = () => { state.frame = 0; state.flush(); };
    state.frame = doc.visibilityState === 'hidden'
      ? -view.setTimeout(run, 0)
      : view.requestAnimationFrame(run);
  };
  state.queue = queue;
  state.flush = () => flush(state);
  state.invalidate = (target = scope, includeDescendants = true) => {
    if (includeDescendants && (target === scope || target === doc.documentElement || target === doc.head)) state.all = true;
    else {
      for (const ring of state.rings) if (ring === target || ring.contains(target) || (includeDescendants && target.contains?.(ring))) state.dirty.add(ring);
      for (const flow of state.flows) if (flow === target || flow.contains(target) || (includeDescendants && target.contains?.(flow))) state.dirty.add(flow);
      for (const visual of state.visuals) if (visual === target || visual.contains(target) || (includeDescendants && target.contains?.(visual))) state.dirty.add(visual);
    }
    if (state.all || state.dirty.size || state.scan) queue();
  };
  state.observer = new view.MutationObserver(records => {
    if (records.some(record => record.type === 'childList')) pruneDisconnected(registry);
    if (state.disposed) return;
    for (const record of records) {
      const target = record.target.nodeType === 3 ? record.target.parentElement : record.target;
      if (!target || target.hasAttribute?.('data-orbit-measure')) continue;
      // Measuring a plane must not schedule another layout or o-rendered event.
      if (record.type === 'childList' && [...record.addedNodes, ...record.removedNodes]
        .every(node => node.hasAttribute?.('data-orbit-measure'))) continue;
      if (record.attributeName === 'value' && target.matches('button[o-bind], input[o-bind]')) queue();
      if (record.type === 'attributes' && !attributeMatters(record, target)) continue;
      // Controls and connectors can sit beside a universe. They may not
      // contain a dirty ring themselves, but still need a scoped sync.
      if (record.attributeName === 'id' || record.attributeName?.startsWith('o-')) queue();
      if (record.type === 'childList' && (state.links || state.bindings?.length) &&
          [...record.addedNodes, ...record.removedNodes].some(node => node.id || node.querySelector?.('[id]'))) queue();
      if (record.attributeName === 'o-progress') {
        const track = state.time?.tracks.get(target);
        if (track) {
          track.seek = true;
          continue;
        }
      }
      if (record.type === 'childList' && state.rings.has(target)) {
        for (const node of record.removedNodes) {
          if (node.nodeType === 1 && !node.parentElement?.hasAttribute('data-orbit-ring')) releaseSlot(node);
        }
      }
      const structural = needsDiscovery(record, state);
      if (structural) state.scan = true;
      const stylesheetChange = record.type === 'childList' &&
        [...record.addedNodes, ...record.removedNodes].some(hasStylesheet);
      if (stylesheetChange || target.closest?.('head, style') || target.localName === 'link') {
        state.all = true;
        invalidateDescendants(state);
      } else if (record.type === 'attributes') invalidateDescendants(state, target);
      state.invalidate(target, record.type === 'attributes' || structural);
    }
  });
  state.observer.observe(scope, OBSERVE);
  state.resize = new view.ResizeObserver(entries => {
    for (const { target } of entries) {
      // The first report of a new element tells the size it was just drawn at.
      const drawn = state.sizes.get(target);
      if (drawn && state.sizes.delete(target) && drawn === boxSize(target)) continue;
      state.dirty.add(target);
    }
    if (state.all || state.dirty.size || state.scan) queue();
  });
  const invalidateAll = () => {
    state.all = true;
    invalidateDescendants(state);
    queue();
  };
  // A frame requested before the page was hidden would wait until it shows.
  listen(doc, 'visibilitychange', () => {
    if (doc.visibilityState === 'hidden' && state.frame > 0) {
      cancel(state);
      queue();
    }
  });
  // A document state supplies viewport/font events for all its shadow scopes.
  if (scope === doc) {
    listen(view, 'resize', invalidateAll);
    listen(doc.fonts, 'loadingdone', invalidateAll);
  }
  listen(scope, 'load', event => {
    if (event.target.localName === 'link') invalidateAll();
  }, true);
  // Hover and focus never redraw: their styles are CSS (--o-fill, scale). A
  // :hover rule that changes geometry needs Orbit.refresh(element) by hand.
  Object.defineProperty(scope, STATE, { value: state, configurable: true });
  registry.states.add(state);
  queue();
  return state;
}

function ensureState(scope) {
  const doc = scope.nodeType === 9 ? scope : scope.ownerDocument;
  if (!doc?.defaultView || !doc.documentElement || (scope.host && !scope.host.isConnected)) return null;
  if (scope[STATE] && scope[STATE].doc !== doc) dispose(scope[STATE]);
  // Observing each ancestor root catches host inheritance and host removal,
  // including nested and closed shadow trees registered by their components.
  if (scope.host) {
    const parent = scopeFor(scope.host);
    if (parent) ensureState(parent);
  }
  return scope[STATE] || createState(scope);
}

function discover(state) {
  expandRepeats(state.scope);
  const nextRings = new Set();
  const automaticCounts = new Map();
  for (const ring of state.scope.querySelectorAll('.gravity-spot > *')) {
    const number = orbitNumber(ring);
    if (number === undefined) continue;
    let automatic = automaticCounts.get(ring.parentElement) || 0;
    if (ring.classList.contains('orbit')) automaticCounts.set(ring.parentElement, ++automatic);
    const resolved = number === null ? automatic : number;
    ring.setAttribute('data-orbit-ring', '');
    setLayoutProperty(ring, '--o-layout-number', resolved === 0 ? .00001 : resolved);
    nextRings.add(ring);
    state.dirty.add(ring);
    if (!state.rings.has(ring)) watch(state, ring);
  }
  for (const box of state.scope.querySelectorAll('[o-layout]:not(.gravity-spot > *)')) {
    if (!isScene(box)) {
      const layout = box.getAttribute('o-layout').trim();
      if (!NATIVE.includes(layout)) {
        warnOnce(box, 'layout:' + layout, `o-layout="${layout}" does nothing on ${describe(box)}. ` + (laneLayout(layout)
          ? `It lays out a lane: <div class="gravity-spot"><div class="orbit" o-layout="${layout}">…</div></div>. `
          : '') + 'A container on its own takes orbit, flex, grid, sphere, cube, helix, torus or cartesian.');
      }
      continue;
    }
    nextRings.add(box);
    state.dirty.add(box);
    if (!state.rings.has(box)) watch(state, box);
  }
  for (const old of state.rings) if (!nextRings.has(old)) {
    state.resize.unobserve(old);
    releaseRing(state, old);
  }
  state.rings = nextRings;
  // A semantic container owns its direct children. It has no lane number,
  // gravity spot or required child classes.
  state.flows = new Set(state.scope.querySelectorAll('[o-layout="orbit"]:not(.gravity-spot > *)'));
  for (const container of state.flows) state.dirty.add(container);
  const nextVisuals = new Set(state.scope.querySelectorAll(VISUALS));
  for (const old of state.visuals) if (!nextVisuals.has(old)) state.resize.unobserve(old);
  for (const visual of nextVisuals) if (!state.visuals.has(visual)) {
    watch(state, visual);
    state.dirty.add(visual);
  }
  state.visuals = nextVisuals;
  state.scan = false;
}

// One failure must not stop the rest of the page. Report it as the browser
// reports an uncaught error, and go on.
function report(state, error) {
  if (typeof state.view.reportError === 'function') state.view.reportError(error);
  else state.view.setTimeout(() => { throw error; });
}

function flush(state) {
  if (state.disposed) return;
  if (state.scope.host && !state.scope.host.isConnected) { dispose(state); return; }
  // Discard only our synchronous layout writes, not future user mutations.
  state.observer.disconnect();
  const drawn = [];
  // Each step and each element runs on its own: an error in one ring or arc
  // leaves the others drawn, and the batch always ends.
  const attempt = work => {
    try { return work(); } catch (error) { report(state, error); }
  };
  try {
    const scan = state.scan;
    if (scan) discover(state);
    const dirty = state.all ? new Set([...state.rings, ...state.flows, ...state.visuals]) : state.dirty;
    const visuals = new Set();
    const rings = [];
    const flows = [];
    for (const target of dirty) {
      if (!target.isConnected) continue;
      if (state.rings.has(target)) {
        attempt(() => layoutRing(target));
        rings.push(target);
        for (const visual of target.querySelectorAll(VISUALS)) visuals.add(visual);
      } else if (state.flows.has(target)) flows.push(target);
      else if (state.visuals.has(target)) visuals.add(target);
    }
    attempt(() => updatePaths(state, rings));
    attempt(() => updateFit(state, rings, flows));
    attempt(() => updateForces(state, rings));
    attempt(() => updateTime(state, rings));
    // Keep idle redraws local. A plain ring should never have to scan the
    // whole document to check whether a camera or a connector was added.
    if (scan || state.cameras?.size) attempt(() => updateCameras(state, scan));
    attempt(() => syncControls(state, scan));
    // Batch the ring writes above before diagnostics read the layout.
    let debug = false;
    for (const ring of rings) if (attempt(() => diagnose(ring))) debug = true;
    // The browser reports the size of each new element once, after this
    // batch. Keep the size it is drawn at, to tell that report from a change.
    for (const element of state.fresh) state.sizes.set(element, boxSize(element));
    // DOM order matters for cumulative arcs, including reorders and removals.
    const arcStacks = new Map();
    for (const visual of state.visuals) if (visuals.has(visual) && visual.update) {
      attempt(() => {
        if (visual.localName === 'o-arc') visual.update(arcStacks);
        else visual.update();
        drawn.push(visual);
      });
    }
    // Resolve bearings only after this batch has drawn the new arc midpoints.
    if (scan || state.links) attempt(() => updateLinks(state));
    // The optional inspector shares the final geometry and collision pass.
    // It never participates in placing children or scheduling layout.
    attempt(() => state.doc[DEV]?.(state, { samples, cssNumber, composedClosest, boxIssues, checkCollisions }));
    if (debug && !state.inspector) attempt(() => checkCollisions(state.rings));
  } catch (error) {
    report(state, error);
  } finally {
    // A batch that failed is over too: Orbit.ready() resolves and the next
    // change starts a new one.
    state.dirty = new Set();
    state.all = false;
    state.fresh.clear();
    if (!state.disposed) state.observer.observe(state.scope, OBSERVE);
  }
  // Tell listeners after the whole batch, with observation back on, so they
  // measure final geometry and their own changes are picked up.
  for (const visual of drawn) visual.dispatchEvent(new state.view.Event('o-rendered', { bubbles: true, composed: true }));
  if (!state.frame) settle(state);
}

export function requestLayout(element = globalThis.document) {
  const scope = scopeFor(element);
  if (!scope) return;
  const state = ensureState(scope);
  if (!state) return;
  if (element?.matches?.(VISUALS) && !state.visuals.has(element)) state.scan = true;
  state.invalidate(element || scope);
}

/** Synchronous escape hatch for CSSOM and selector dependencies outside a layout. */
export function refreshLayout(root = globalThis.document) {
  const scope = scopeFor(root);
  if (!scope) return;
  const state = ensureState(scope);
  if (!state) return;
  pruneDisconnected(state.registry);
  for (const current of state.registry.states) {
    if (current !== state && (!current.scope.host || !composedContains(root, current.scope.host))) continue;
    current.scan = true;
    current.all = true;
    cancel(current);
    current.flush();
  }
}

/**
 * Resolves once every pending layout of `root` (and of shadow roots inside it)
 * has been drawn: arcs exist and have their final geometry.
 */
export function layoutReady(root = globalThis.document) {
  const scope = scopeFor(root);
  const state = scope && ensureState(scope);
  if (!state) return Promise.resolve();
  pruneDisconnected(state.registry);
  const pending = [...state.registry.states].filter(current =>
    current === state || (current.scope.host && composedContains(root, current.scope.host)));
  return Promise.all(pending.map(current => new Promise(resolve => {
    current.waiters.push(resolve);
    current.queue();
  }))).then(() => {});
}
