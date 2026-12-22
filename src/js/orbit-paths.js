import { HIDDEN, warnOnce } from './orbit-dom.js';
import { setAttributeIfChanged, setLayoutProperty } from './orbit-layout.js';
import { laneOf, polarAt, settleDown, starts, travels } from './orbit-travel.js';

const layouts = new Set(['spiral', 'logarithmic', 'superellipse', 'fibonacci', 'torus', 'bezier', 'path']);
const parameters = ['o-turns', 'o-path-ratio', 'o-exponent', 'o-bezier', 'o-path'];
const goldenAngle = 180 * (3 - Math.sqrt(5));
const radians = Math.PI / 180;
const svgNS = 'http://www.w3.org/2000/svg';

export function number(ring, name, fallback, min, max) {
  const raw = ring.getAttribute(name);
  if (raw === null) return fallback;
  const value = Number(raw);
  if (raw.trim() && value >= min && value <= max) return value;
  warnOnce(ring, name, `${name} needs a number from ${min} to ${max}. Using ${fallback}.`);
  return fallback;
}

// All coordinates are in units of the ring radius. CSS owns the actual
// dimensions, projection and bearing, even during a resize or animation.
export function samples(ring, layout, count, marks) {
  const points = [];
  if (layout === 'path' || layout === 'bezier') {
    const fractions = marks ? marks.map(pathFraction) : Array(count).fill(null);
    return curve(ring, layout, distances(ring, layout, fractions));
  }
  if (layout === 'spiral' || layout === 'logarithmic') {
    const turns = number(ring, 'o-turns', 2, 0, 100);
    const log = layout === 'logarithmic';
    const start = log ? number(ring, 'o-path-ratio', .08, .001, 1) : number(ring, 'o-path-ratio', 0, 0, 1);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? .5 : i / (count - 1);
      points.push([360 * turns * t, log ? start ** (1 - t) : start + (1 - start) * t]);
    }
  } else if (layout === 'superellipse') {
    const n = number(ring, 'o-exponent', 4, .5, 16);
    for (let i = 0; i < count; i++) {
      const angle = 360 * i / count;
      const x = Math.abs(Math.sin(angle * radians)), y = Math.abs(Math.cos(angle * radians));
      points.push([angle, (x ** n + y ** n) ** (-1 / n)]);
    }
  } else if (layout === 'torus') {
    // Sweep once around the hole. The golden angle samples the tube without
    // requiring a particular number of rows or columns.
    const tube = number(ring, 'o-path-ratio', .28, 0, .5);
    for (let i = 0; i < count; i++) {
      const phase = i * goldenAngle * radians;
      points.push([360 * i / count, 1 - tube + tube * Math.cos(phase), tube * Math.sin(phase)]);
    }
  } else {
    // A Fibonacci disk, with one point per equal-area annulus.
    for (let i = 0; i < count; i++) points.push([i * goldenAngle, Math.sqrt((i + .5) / count)]);
  }
  return points;
}

function cubic(ring) {
  const raw = ring.getAttribute('o-bezier') ?? '0 80 25 -120 75 200 100 0';
  const values = raw.trim().split(/[\s,]+/).map(Number);
  if (values.length !== 8 || !values.every(Number.isFinite)) return '';
  return `M${values[0]} ${values[1]} C${values.slice(2).join(' ')}`;
}

function pathFraction(mark) {
  const raw = mark.getAttribute('o-at');
  if (raw === null) return null;
  const t = Number(raw);
  if (raw.trim() && t >= 0 && t <= 1) return t;
  warnOnce(mark, 'o-at', 'o-at needs a number from 0 to 1. Using automatic spacing.');
  return null;
}

// A placed satellite consumes no slot. Only the remaining marks share the
// length, including both ends on open paths and the seam once on closed ones.
function distances(ring, layout, values) {
  const closed = layout === 'path' && /z$/i.test(ring.getAttribute('o-path')?.trim());
  const slots = values.filter(t => t === null).length;
  let i = 0;
  return values.map(t => {
    if (t !== null) return t;
    if (closed) return i++ / slots;
    return slots === 1 ? .5 : i++ / (slots - 1);
  });
}

// The browser parses SVG path data and measures arc length. getBBox needs
// a connected SVG in all three engines. No probe remains in the document.
function curve(ring, layout, positions, previous) {
  // A moving marker only needs one new sample. Keep just the last frame,
  // so scrubbing a long path cannot grow a cache of historical positions.
  if (previous?.points === null) return null;
  const points = positions.map((t, i) => previous?.positions?.[i] === t ? previous.points[i] : null);
  if (points.every(Boolean)) return points;
  const doc = ring.ownerDocument;
  const d = layout === 'bezier' ? cubic(ring) : ring.getAttribute('o-path')?.trim().replace(/\s+/g, ' ');
  if (!d || !/^[Mm][0-9aAcChHlLmMqQsStTvVzZeE+., -]+$/.test(d)) return null;
  const css = doc.defaultView.CSS;
  if (css.supports('offset-path', 'path("M0 0L1 1")') && !css.supports('offset-path', `path("${d}")`)) return null;
  const svg = doc.createElementNS(svgNS, 'svg');
  const path = doc.createElementNS(svgNS, 'path');
  svg.setAttribute('data-orbit-measure', '');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0';
  path.setAttribute('d', d);
  svg.append(path);
  doc.documentElement.append(svg);
  try {
    const length = path.getTotalLength();
    const { x, y, width, height } = path.getBBox();
    const scale = Math.max(width, height) / 2;
    if (!(length > 0 && scale > 0)) return null;
    for (let i = 0; i < positions.length; i++) {
      if (points[i]) continue;
      const point = path.getPointAtLength(positions[i] * length);
      const dx = (point.x - x - width / 2) / scale;
      const dy = (point.y - y - height / 2) / scale;
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
      points[i] = [Math.atan2(dx, -dy) / radians, Math.hypot(dx, dy)];
    }
    return points;
  } catch {
    // Engines can throw when a path cannot be measured.
    return null;
  } finally {
    svg.remove();
  }
}

function clear(mark) {
  for (const key of ['--o-path-angle', '--o-path-radius', '--o-path-z']) mark.style.removeProperty(key);
  settleDown(mark);
}

function release(ring, record, keep) {
  if (!keep) ring.removeAttribute('data-orbit-path');
  for (const mark of record.marks) {
    if (keep?.has(mark)) continue;
    // A move can dirty both rings, in either order. Leave an incoming
    // point alone if its new path already supplied its coordinates.
    const parent = mark.parentElement;
    if (parent === ring || !layouts.has(parent?.getAttribute('o-layout'))) clear(mark);
  }
}

export function disposePaths(state) {
  if (!state.paths) return;
  for (const [ring, record] of state.paths) release(ring, record);
  state.paths.clear();
}

export function updatePaths(state, rings) {
  // A removed layer need not appear in the dirty list.
  if (state.paths) for (const [ring, record] of state.paths) {
    if (!state.rings.has(ring)) {
      release(ring, record);
      state.paths.delete(ring);
    }
  }
  for (const ring of rings) {
    const layout = ring.getAttribute('o-layout');
    if (ring.hasAttribute('o-travel') && !travels(ring)) {
      warnOnce(ring, 'o-travel', 'o-travel needs a clock (o-period or o-sync) and a curve: o-layout="path", bezier, spiral, logarithmic or superellipse.');
    }
    const previous = state.paths?.get(ring);
    if (!layouts.has(layout) || ring.hasAttribute('data-orbit-poses')) {
      if (previous) {
        release(ring, previous);
        state.paths.delete(ring);
      } else if (ring.hasAttribute('data-orbit-path')) {
        // A clone of a measured ring can be inserted in a different mode.
        ring.removeAttribute('data-orbit-path');
      }
      continue;
    }
    const marks = [...ring.querySelectorAll(`:scope > .satellite:not(.at-center, .at-value, ${HIDDEN})`)];
    // Marks that go along the lane start with the same distance between them, and may leave it.
    const lane = travels(ring) ? laneOf(ring) : null;
    const key = JSON.stringify([layout, marks.length, !!lane, ...parameters.map(name => ring.getAttribute(name))]);
    // Reuse measurements through camera, style and size changes. A reorder
    // can reuse the points too, but must assign them in the new DOM order.
    const cached = previous?.key === key ? previous : null;
    const positions = lane ? starts(marks, marks.map(pathFraction))
      : layout === 'path' || layout === 'bezier' ? distances(ring, layout, marks.map(pathFraction)) : null;
    const points = lane ? positions.map(t => polarAt(lane, t))
      : positions ? curve(ring, layout, positions, cached)
        : cached ? cached.points : samples(ring, layout, marks.length);
    if (previous) release(ring, previous, new Set(marks));
    state.paths ??= new Map();
    state.paths.set(ring, { key, marks, positions, points, lane });
    if (!lane) marks.forEach(settleDown);
    if (!points) {
      ring.removeAttribute('data-orbit-path');
      warnOnce(ring, layout, `Invalid or empty ${layout} geometry. Using ordinary ring positions.`);
      marks.forEach(clear);
      continue;
    }
    setAttributeIfChanged(ring, 'data-orbit-path', '');
    marks.forEach((mark, index) => {
      const [angle, radius, z = 0] = points[index];
      setLayoutProperty(mark, '--o-path-angle', `${angle}deg`);
      setLayoutProperty(mark, '--o-path-radius', radius);
      setLayoutProperty(mark, '--o-path-z', z);
    });
  }
}
