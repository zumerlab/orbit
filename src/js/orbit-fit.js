import { composedClosest } from './orbit-dom.js';
import { cssNumber, setLayoutProperty } from './orbit-layout.js';

const FIT = '.auto-fit:not([o-layout]), [o-layout="fit"]';
const ITEM = '.satellite:not(.at-center, .at-value)';
const RAD = Math.PI / 180;
const FLOW = { position: 'relative', overflow: 'auto', corner: '0', events: 'auto' };

function write(element, key, value) {
  const name = '--o-layout-fit-' + key;
  if (value == null) element.style.removeProperty(name);
  else setLayoutProperty(element, name, value);
}

function place(item, point) {
  write(item, 'angle', point && point.angle + 'deg');
  write(item, 'radius', point && point.radius + 'px');
}

function flow(ring, enabled) {
  for (const [key, value] of Object.entries(FLOW)) write(ring, key, enabled ? value : null);
}

// The first pass finds how many items fit. Then spread that prefix around the
// available arc, giving wide items more angle. At each trial check the actual
// rectangles, including the seam and every previously completed row.
function packRow(items, placed, radius, { from, direction, range, gap }) {
  const start = placed.length;
  const step = Math.max(.5, 1 / (Math.max(radius, 1) * RAD));
  function trial(limit, scale) {
    placed.length = start;
    let arc = 0;
    for (let i = start; i < limit; i++) {
      const { w, h } = items[i];
      if (i > start) arc += (items[i - 1].w + w + gap) * scale;
      const end = range === 360 && i > start ? range - (w + items[start].w + gap) * scale : range;
      while (arc <= end + 1e-6) {
        const angle = from + direction * arc;
        const x = radius * Math.sin(angle * RAD);
        const y = -radius * Math.cos(angle * RAD);
        if (!placed.some(p => Math.abs(p.x - x) < w + p.w + gap && Math.abs(p.y - y) < h + p.h + gap)) {
          placed.push({ angle, radius, x, y, w, h });
          break;
        }
        arc += step;
      }
      if (placed.length <= i) break;
    }
    return placed.length;
  }
  const limit = trial(items.length, 0);
  if (limit <= start + 1) return;
  let length = range === 360 ? items[start].w + items[limit - 1].w + gap : 0;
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

function layout(ring, { items: members, box }, view) {
  const input = ring.getAttribute('o-fit-gap')?.trim();
  const explicit = input && Number.isFinite(+input) && +input >= 0;
  write(ring, 'gap', explicit ? +input + 'px' : null);
  const style = view.getComputedStyle(ring);
  const options = {
    from: cssNumber(ring, style.getPropertyValue('--o-from'), 0, 'angle'),
    direction: cssNumber(ring, style.getPropertyValue('--o-direction'), 1) < 0 ? -1 : 1,
    range: Math.max(0, Math.min(360, cssNumber(ring, style.getPropertyValue('--o-range'), 360, 'angle'))),
    gap: parseFloat(style.columnGap) || 0
  };
  const width = box?.clientWidth ?? view.innerWidth;
  const height = box?.clientHeight ?? view.innerHeight;
  const items = [];
  let radius = Math.floor(Math.min(ring.offsetWidth, ring.offsetHeight) / 2);
  let area = 0, rowHeight = 0;
  for (const element of members) {
    // offset sizes ignore ancestor transforms. Round outwards for fractional text metrics.
    const w = element.offsetWidth, h = element.offsetHeight;
    if (!w || !h) { place(element, null); continue; }
    items.push({ element, w: (w + 1) / 2, h: (h + 1) / 2 });
    radius = Math.min(radius, (width - w) / 2 - 1, (height - h) / 2 - 1);
    rowHeight = Math.max(rowHeight, h + 1);
    area += w * h;
  }
  const placed = [];
  if (area <= width * height && items.length) {
    while (radius >= 0 && placed.length < items.length) {
      const start = placed.length;
      packRow(items, placed, radius, options);
      if (radius === 0) break;
      // Near the sides a wide label may need a little more inset.
      const inset = placed.length > start ? rowHeight + options.gap : Math.max(4, rowHeight / 4);
      radius = Math.max(0, radius - inset);
    }
  }
  const overflow = placed.length !== items.length;
  flow(ring, overflow);
  items.forEach(({ element }, i) => place(element, overflow ? null : placed[i]));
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
    place(item, null);
  }
  if (!next) {
    fit.members.delete(ring);
    flow(ring, false);
    write(ring, 'gap', null);
  }
}

export function disposeFit(state) {
  if (!state.fit) return;
  state.fit.resize.disconnect();
  for (const ring of state.fit.members.keys()) release(state.fit, ring);
  state.fit = null;
}

export function updateFit(state, rings) {
  const active = rings.filter(ring => ring.matches(FIT));
  if (!state.fit && !active.length) return;
  state.fit ??= {
    members: new Map(),
    targets: new Map(),
    resize: new state.view.ResizeObserver(entries => {
      const dirty = new Set();
      for (const { target } of entries) {
        for (const ring of state.fit?.targets.get(target) || []) dirty.add(ring);
      }
      for (const ring of dirty) state.invalidate(ring);
    })
  };
  const fit = state.fit;
  for (const ring of fit.members.keys()) {
    if (!state.rings.has(ring) || !ring.matches(FIT)) release(fit, ring);
  }
  // Reconcile all controls, including moves between rings, before positioning.
  for (const ring of active) {
    const box = composedClosest(ring.parentElement, '.bigbang, .satellite');
    const items = new Set([...ring.children].filter(item => item.matches(ITEM)));
    release(fit, ring, { box, items });
    watch(fit, ring, box);
    for (const item of items) watch(fit, ring, item);
    fit.members.set(ring, { box, items });
  }
  for (const ring of active) layout(ring, fit.members.get(ring), state.view);
  if (!fit.members.size) disposeFit(state);
}
