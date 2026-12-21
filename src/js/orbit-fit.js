import { composedClosest } from './orbit-dom.js';
import { cssNumber, layoutOwner, setLayoutProperty } from './orbit-layout.js';

const FIT = '.auto-fit:not([o-layout]), [o-layout="fit"]';
const ITEM = '.satellite:not(.at-center, .at-value)';
const RAD = Math.PI / 180;
const FLOW = { position: 'relative', overflow: 'auto', corner: '0', events: 'auto' };

function write(element, key, value) {
  const name = '--o-layout-fit-' + key;
  if (value == null) element.style.removeProperty(name);
  else setLayoutProperty(element, name, value);
}

function place(item, point, origin) {
  write(item, 'angle', point && point.angle + 'deg');
  write(item, 'radius', point && point.radius + 'px');
  // A direct child may also position its own children. Keep its local
  // origin separate from the coordinates it receives from the outer ring.
  if (origin || !point) {
    write(item, 'cx', origin?.x);
    write(item, 'cy', origin?.y);
  }
}

function flow(ring, enabled) {
  for (const [key, value] of Object.entries(FLOW)) write(ring, key, enabled ? value : null);
}

// The first pass finds how many items fit. Then spread that prefix around the
// available arc, giving wide items more angle. At each trial check the actual
// rectangles, including the seam and every previously completed row.
function packRow(items, placed, radius, { from, direction, range, gap, gapY, direct, fit, center }) {
  const start = placed.length;
  const step = Math.max(.5, 1 / (Math.max(radius, 1) * RAD));
  // A container splits its range as a ring does: in one step per item, so the
  // last one stops a step short of the end, as it must on a full circle. With
  // .fit-range the first and the last sit on the two ends of a partial range.
  // A ring that packs by width (.auto-fit) fills the range it has.
  const open = range === 360 || (direct && !fit);
  function trial(limit, scale, even = false) {
    placed.length = start;
    let arc = 0;
    for (let i = start; i < limit; i++) {
      const { w, h } = items[i];
      if (even) arc = (i - start) * scale;
      else if (i > start) arc += (items[i - 1].w + w + gap) * scale;
      const end = !even && open && i > start ? range - (w + items[start].w + gap) * scale : range;
      while (arc <= end + 1e-6) {
        const angle = from + direction * arc;
        const x = radius * Math.sin(angle * RAD);
        const y = -radius * Math.cos(angle * RAD);
        const overlaps = p => Math.abs(p.x - x) < w + p.w + gap && Math.abs(p.y - y) < h + p.h + gapY;
        if (!(center && overlaps(center)) && !placed.some(overlaps)) {
          placed.push({ angle, radius, x, y, w, h });
          break;
        }
        if (even) return placed.length;
        arc += step;
      }
      if (placed.length <= i) break;
    }
    return placed.length;
  }
  // Prefer identical angular intervals, even for unequal controls. If their
  // boxes collide, share the same packing pass as a classic auto-fit ring.
  if (direct) {
    const steps = items.length - start - (open ? 0 : 1);
    if (trial(items.length, range / Math.max(1, steps), true) === items.length) return;
  }
  const limit = trial(items.length, 0);
  if (limit <= start + 1) return;
  let length = open ? items[start].w + items[limit - 1].w + gap : 0;
  for (let i = start + 1; i < limit; i++) length += items[i - 1].w + items[i].w + gap;
  let lo = 0, hi = range / length;
  if (trial(limit, hi) === limit) return;
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2;
    if (trial(limit, mid) === limit) lo = mid;
    else hi = mid;
  }
  trial(limit, lo);
}

function gapSize(ring, value, extent) {
  // A computed length-percentage can still be a calc(), min() or clamp().
  // Supply the percentage basis and let the browser resolve the expression.
  if (value.includes('(')) {
    const length = value.replace(/([\d.]+(?:e[+-]?\d+)?)%/gi, (_, n) => (n * extent / 100) + 'px');
    return cssNumber(ring, length, 0, 'length');
  }
  const size = parseFloat(value) || 0;
  return value.endsWith('%') ? size * extent / 100 : size;
}

// Pack each positive margin as space around the border box. Absolute
// positioning already adds the leading margins, so offset the translation
// to put the center of the entire margin box at the computed point.
function marginBox(style, width, height) {
  const left = parseFloat(style.marginLeft) || 0;
  const top = parseFloat(style.marginTop) || 0;
  const extraX = Math.max(0, left) + Math.max(0, parseFloat(style.marginRight) || 0);
  const extraY = Math.max(0, top) + Math.max(0, parseFloat(style.marginBottom) || 0);
  return {
    width: width + extraX, height: height + extraY,
    dx: extraX / 2 + Math.min(0, left), dy: extraY / 2 + Math.min(0, top)
  };
}

// A focused control can move outside the scrollport when a wheel wraps or
// a row breaks. Scroll only this container, leaving the page and focus alone.
function revealFocus(ring) {
  const active = ring.getRootNode().activeElement;
  if (!active || active === ring || !ring.contains(active)) return;
  const bounds = ring.getBoundingClientRect();
  // Keep the whole label in view when it fits. For an oversized item,
  // reveal the focused control itself.
  let item = active;
  while (item.parentElement !== ring) item = item.parentElement;
  const rect = (item.offsetWidth <= ring.clientWidth && item.offsetHeight <= ring.clientHeight
    ? item : active).getBoundingClientRect();
  if (!bounds.width || !bounds.height || !rect.width || !rect.height) return;
  function shift(start, length, scale, border, extent) {
    const near = start * scale - border;
    const far = near + length * scale - extent;
    if (near < 0 && far < 0) return Math.floor(Math.max(near, far));
    if (near > 0 && far > 0) return Math.ceil(Math.min(near, far));
    return 0;
  }
  const left = shift(rect.left - bounds.left, rect.width, ring.offsetWidth / bounds.width, ring.clientLeft, ring.clientWidth);
  const top = shift(rect.top - bounds.top, rect.height, ring.offsetHeight / bounds.height, ring.clientTop, ring.clientHeight);
  if (left || top) ring.scrollBy({ left, top, behavior: 'instant' });
}

// What packing reads of an element: its border box, and the padding box of
// the one that holds the ring.
function measured(element) {
  if (element.offsetWidth == null) {
    const rect = element.getBoundingClientRect();
    return rect.width + ' ' + rect.height;
  }
  return element.offsetWidth + ' ' + element.offsetHeight + ' ' + element.clientWidth + ' ' + element.clientHeight;
}

function layout(ring, entry, view, sizes) {
  const { items: members, box, direct } = entry;
  const input = ring.getAttribute('o-fit-gap')?.trim();
  const explicit = input && Number.isFinite(+input) && +input >= 0;
  write(ring, 'gap', explicit ? +input + 'px' : null);
  const style = view.getComputedStyle(ring);
  // Absolute coordinates start at the padding edge. Inset the available
  // area by the authored padding, including asymmetric logical padding.
  const left = direct ? parseFloat(style.paddingLeft) : 0;
  const top = direct ? parseFloat(style.paddingTop) : 0;
  const boxWidth = box?.clientWidth ?? view.innerWidth;
  const boxHeight = box?.clientHeight ?? view.innerHeight;
  if (box) sizes.set(box, measured(box));
  // Resolve percentages and shrink-to-fit sizes against the actual absolute
  // containing block before packing. Measuring flex boxes here can alternate
  // between fallback and radial placement on every ResizeObserver callback.
  // Keep the first failed constraint so the optional inspector can explain
  // this pass without trying to pack the elements a second time.
  let invalid = direct && style.position === 'static' ? 'static' : '';
  const wasRadial = direct && ring.hasAttribute('data-orbit-flow');
  // Temporarily removing the controls from flow can reset both scroll axes.
  const scrollLeft = direct && !wasRadial ? ring.scrollLeft : 0;
  const scrollTop = direct && !wasRadial ? ring.scrollTop : 0;
  if (direct && members.size && !wasRadial) {
    ring.setAttribute('data-orbit-flow', '');
    // Intrinsically sized containers can collapse when children leave flow.
    if (ring.clientWidth < boxWidth || ring.clientHeight < boxHeight) invalid ||= 'collapse';
  }
  const width = boxWidth - left - (direct ? parseFloat(style.paddingRight) : 0);
  const height = boxHeight - top - (direct ? parseFloat(style.paddingBottom) : 0);
  const options = {
    direct,
    from: cssNumber(ring, style.getPropertyValue('--o-from'), 0, 'angle'),
    direction: cssNumber(ring, style.getPropertyValue('--o-direction'), 1) < 0 ? -1 : 1,
    range: Math.max(0, Math.min(360, cssNumber(ring, style.getPropertyValue('--o-range'), 360, 'angle'))),
    fit: cssNumber(ring, style.getPropertyValue('--o-fit-range'), 0) > 0,
    gap: gapSize(ring, style.columnGap, width),
    gapY: gapSize(ring, direct ? style.rowGap : style.columnGap, height)
  };
  const items = [];
  let radius = Math.floor(Math.min(ring.offsetWidth, ring.offsetHeight) / 2);
  let area = 0, rowHeight = 0;
  for (const element of members) {
    // offset sizes ignore ancestor transforms. Round outwards for fractional text metrics.
    // Inline SVG roots have CSS boxes but no offsetWidth or offsetHeight.
    const rect = element.offsetWidth == null ? element.getBoundingClientRect() : null;
    const ew = rect ? rect.width : element.offsetWidth, eh = rect ? rect.height : element.offsetHeight;
    sizes.set(element, measured(element));
    if (!ew || !eh) { place(element, null); continue; }
    const childStyle = direct && view.getComputedStyle(element);
    // A stronger CSS rule may still keep a child in normal flow. Applying
    // radial coordinates from that starting position can push it offscreen.
    if (direct && childStyle.position !== 'absolute') invalid ||= 'position';
    const { width: w, height: h, dx, dy } = direct
      ? marginBox(childStyle, ew, eh) : { width: ew, height: eh };
    const item = { element, w: (w + 1) / 2, h: (h + 1) / 2, dx, dy };
    if (direct && element.classList.contains('at-center')) {
      if (options.center) invalid ||= 'centers';
      else if (w > width || h > height) invalid ||= 'center-size';
      if (options.center) place(options.center.element, null);
      options.center = { ...item, x: 0, y: 0, radius: 0, angle: 0 };
      continue;
    }
    items.push(item);
    radius = Math.min(radius, (width - w) / 2 - 1, (height - h) / 2 - 1);
    rowHeight = Math.max(rowHeight, h + 1);
    area += w * h;
  }
  const placed = [];
  if (!invalid && area <= width * height && items.length) {
    while (radius >= 0 && placed.length < items.length) {
      const start = placed.length;
      packRow(items, placed, radius, options);
      if (radius === 0) break;
      // Near the sides a wide label may need a little more inset.
      const inset = placed.length > start ? rowHeight + options.gapY : Math.max(4, rowHeight / 4);
      radius = Math.max(0, radius - inset);
    }
  }
  const overflow = !!invalid || placed.length !== items.length;
  entry.reason = invalid || (area > width * height ? 'area' : overflow ? 'spacing' : '');
  entry.space = { width, height, left, top, gap: options.gap, gapY: options.gapY };
  function origin(item) {
    if (direct && !overflow) return { x: left + width / 2 - item.dx + 'px', y: top + height / 2 - item.dy + 'px' };
  }
  if (direct) {
    ring.toggleAttribute('data-orbit-flow', !overflow && !!(items.length || options.center));
    if (options.center) place(options.center.element, overflow ? null : options.center, origin(options.center));
  } else flow(ring, overflow);
  items.forEach((item, i) => place(item.element, overflow ? null : placed[i], origin(item)));
  if (direct && overflow) {
    if (scrollLeft || scrollTop) ring.scrollTo({ left: scrollLeft, top: scrollTop, behavior: 'instant' });
    // A refresh at the same size should respect deliberate scrolling.
    if (wasRadial || entry.width !== boxWidth || entry.height !== boxHeight) revealFocus(ring);
  }
  entry.width = boxWidth;
  entry.height = boxHeight;
}

// One observer per scope. A rectangular universe can narrow without its
// shorter side (and therefore the ring itself) changing size.
function watch(fit, ring, target) {
  if (!target) return;
  if (!fit.targets.has(target)) {
    fit.targets.set(target, new Set());
    fit.resize.observe(target, { box: 'border-box' });
  }
  fit.targets.get(target).add(ring);
}

function unwatch(fit, ring, target) {
  const owners = fit.targets.get(target);
  if (!owners) return;
  owners.delete(ring);
  if (!owners.size) {
    fit.resize.unobserve(target);
    fit.targets.delete(target);
  }
}

function release(fit, ring, next) {
  const old = fit.members.get(ring);
  if (!old) return;
  if (old.box !== next?.box) unwatch(fit, ring, old.box);
  for (const item of old.items) {
    if (next?.items.has(item)) continue;
    unwatch(fit, ring, item);
    const owner = layoutOwner(item)?.fit;
    if (owner !== fit && owner?.members.get(item.parentElement)?.items.has(item)) continue;
    place(item, null);
  }
  if (!next) {
    fit.members.delete(ring);
    const owner = layoutOwner(ring)?.fit;
    if (owner !== fit && owner?.members.has(ring)) return;
    if (old.direct) ring.removeAttribute('data-orbit-flow');
    else flow(ring, false);
    write(ring, 'gap', null);
  }
}

export function disposeFit(state) {
  if (!state.fit) return;
  state.fit.resize.disconnect();
  for (const ring of state.fit.members.keys()) release(state.fit, ring);
  state.fit = null;
}

export function updateFit(state, rings, flows) {
  const active = rings.filter(ring => ring.matches(FIT)).concat(flows);
  if (!state.fit && !active.length) return;
  state.fit ??= {
    members: new Map(),
    targets: new Map(),
    sizes: new WeakMap(),
    resize: new state.view.ResizeObserver(entries => {
      const dirty = new Set();
      for (const { target } of entries) {
        // A report of the size the last packing used is no change. The
        // browser sends one for each element when it is first watched.
        if (state.fit?.sizes.get(target) === measured(target)) continue;
        for (const ring of state.fit?.targets.get(target) || []) dirty.add(ring);
      }
      for (const ring of dirty) state.invalidate(ring);
    })
  };
  const fit = state.fit;
  for (const [ring, { direct }] of fit.members) {
    if (direct ? !state.flows.has(ring) : !state.rings.has(ring) || !ring.matches(FIT)) release(fit, ring);
  }
  // Reconcile all controls, including moves between rings, before positioning.
  for (const ring of active) {
    const direct = state.flows.has(ring);
    const box = direct ? ring : composedClosest(ring.parentElement, '.bigbang, .satellite');
    const items = new Set([...ring.children].filter(item => direct
      ? !item.matches('script, style, template, [data-orbit-measure], [o-link]') : item.matches(ITEM)));
    release(fit, ring, { box, items });
    watch(fit, ring, box);
    for (const item of items) watch(fit, ring, item);
    fit.members.set(ring, { ...fit.members.get(ring), box, items, direct });
  }
  for (const ring of active) layout(ring, fit.members.get(ring), state.view, fit.sizes);
  if (!fit.members.size) disposeFit(state);
}
