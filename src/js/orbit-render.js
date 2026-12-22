// Paint the marks of a ring on a canvas instead of laying them out as boxes:
// <div class="orbit-12" o-render="canvas">.
//
// The marks stay in the page as the description of the drawing. They are
// measured once, while they are boxes, and then the ring leaves the layout.
// From there a new angle, a turn of the clock or a move of the camera is
// arithmetic: no style is resolved again for each mark.
//
// The line of a lane (--o-track) and the ones its marks leave behind
// (--o-trail) go on the same canvas for a ring that stays as HTML.
import { matrixOf, reachOf } from './orbit-geometry.js';
import { HIDDEN, warnOnce } from './orbit-dom.js';
import { authored, cssNumber, report, setAttributeIfChanged } from './orbit-layout.js';
import { areDots, drawDots } from './orbit-dots.js';
import { along, circle, laneOf, leaves, penFor } from './orbit-travel.js';

const CAMERA = Symbol.for('zumer.orbit.camera.v1');
// An experiment, not an API: a ring can carry its marks as data instead of
// elements. Only proposals/canvas-camera uses it.
const MARKS = Symbol.for('zumer.orbit.marks.v1');
const RECORD = Symbol.for('zumer.orbit.painted.v1');
const PAINTED = 'data-orbit-painted';
const CANVAS = 'data-orbit-canvas';
const GROW = 'data-orbit-grow';
const RADIANS = Math.PI / 180;
// ms without a new frame until a canvas is still, and how much there is to paint on one that is slow.
const REST = 160;
const MANY = 250;
const CURVES = ['spiral', 'logarithmic', 'superellipse', 'fibonacci', 'path', 'bezier'];
// The line between two marks says nothing about the curve of these.
const WRITTEN_CURVES = ['path', 'bezier', 'superellipse'];
const FLAT = [...CURVES, 'ring', null];
// What can change on a ring without measuring its marks again.
const CURVE = ['o-layout', 'o-turns', 'o-path-ratio', 'o-exponent', 'o-bezier', 'o-path'];
const POSE = /^(?:--o-(?:from|range|direction|offset|fit-range|track|track-width|zoom-grow)|opacity|clip-path)$/;
// What a mark can take from its universe.
const INHERITED = /^(?:--|color$|font|visibility$)/;
// These move their marks after the layout, or turn the ring into a list that scrolls.
const LIVE = '[o-layout="force"], [o-layout="fit"], .auto-fit';
let around;

const isFlat = ring => !ring.hasAttribute('data-orbit-poses') && !ring.matches(LIVE) && !ring.parentElement?.matches('.depth');
const recordOf = (state, ring) => state.painted.get(ring) || state.lined.get(ring);

/** Does this ring ask for a canvas, and can it have one? What a painted ring holds is painted with it. */
export function isPainted(ring) {
  let held = false;
  if (ring.getAttribute('o-render')?.trim() !== 'canvas') {
    const outer = ring.parentElement?.closest('.bigbang, [data-orbit-ring][o-render]');
    held = !!outer?.hasAttribute('o-render') && isPainted(outer);
    if (!held) return false;
  }
  if (isFlat(ring)) return true;
  warnOnce(ring, 'render-lane', 'o-render="canvas" paints flat rings. A lane with depth, a 3D layout, fit or force ' +
    (held ? 'does not show inside one.' : 'stays as HTML.'));
  return false;
}

/** Is this change only about where the marks of a painted ring go? */
export function onlyMoves(state, record) {
  const { target, attributeName: name, oldValue } = record;
  if (!state.painted?.has(target)) return false;
  if (CURVE.includes(name)) {
    const painted = state.painted.get(target);
    painted.styled = false;
    return FLAT.includes(target.getAttribute('o-layout')) && FLAT.includes(painted.layout);
  }
  if (name !== 'style') return false;
  const was = declarations(oldValue), is = declarations(target.getAttribute('style'));
  const changed = [...new Set([...was.keys(), ...is.keys()])].filter(key => was.get(key) !== is.get(key) && !key.startsWith('--o-layout-'));
  if (!changed.every(key => POSE.test(key))) return false;
  // A plain value written on the ring needs no styles: hundreds of rings can fade in the same frame.
  const painted = state.painted.get(target);
  if (!changed.every(key => PLAIN[key]?.(painted, is.get(key) ?? ''))) painted.styled = false;
  return true;
}

const PLAIN = {
  opacity: (record, value) => /^[\d.]+$/.test(value) && Number.isFinite(record.opacity = Math.min(1, Number(value))),
  'clip-path': (record, value) => /^circle\([\d.]+px\)$/.test(value) && (record.cut = cutOf(value)) < Infinity,
};

// circle(40px), centered on the ring, is the one shape a ring is cut to here.
function cutOf(clip) {
  const found = clip?.match(/^circle\(([\d.e+-]+)px(?: at (?:50% 50%|center(?: center)?))?\)$/i);
  return found ? Number(found[1]) : Infinity;
}

/**
 * Can a painted mark look different after this change? It shows what it was
 * when it was measured. A class and what Orbit reads count already.
 */
export function repaints(state, { target, attributeName: name, oldValue }) {
  if (name.startsWith('o-') || name.startsWith('data-orbit-')) return false;
  const near = ring => ring.contains(target) || target.contains(ring);
  const rings = [...state.painted.keys()].filter(near), lines = [...state.lined.keys()].filter(near);
  if (name !== 'style' || !rings.length && !lines.length) return !!rings.length;
  const was = declarations(authored(oldValue)), is = declarations(authored(target.getAttribute('style')));
  const changed = [...new Set([...was.keys(), ...is.keys()])].filter(key => was.get(key) !== is.get(key));
  // The line of an HTML ring fades and is cut with it.
  if (state.lined.has(target) && changed.some(key => key === 'opacity' || key === 'clip-path')) {
    const line = state.lined.get(target);
    place(state, target, line);
    state.looked(line.surface.box);
  }
  if (String(changed) === 'opacity' && fades(state, target)) return false;
  // The canvas moves and fades with its universe. Styles written outside it
  // can change in every frame, for something else: Orbit.refresh() takes them.
  return rings.some(ring => {
    const { box } = state.painted.get(ring).surface;
    return box === target ? changed.some(key => INHERITED.test(key)) : box.contains(target) && changed.length > 0;
  });
}

// What holds painted rings can fade: the marks are still the same.
function fades(state, target) {
  const boxes = new Set();
  for (const record of [...state.painted.values(), ...state.lined.values()]) if (record.above.includes(target)) {
    record.veil = null;
    boxes.add(record.surface.box);
  }
  for (const box of boxes) state.looked(box);
  return boxes.size > 0;
}

function declarations(text) {
  const found = new Map();
  for (const part of String(text || '').split(';')) {
    const colon = part.indexOf(':');
    if (colon > 0) found.set(part.slice(0, colon).trim(), part.slice(colon + 1).trim());
  }
  return found;
}

/** Before a layout: the marks it measures have to be boxes again, and so does what holds them. */
export function revealMarks(ring) {
  for (let node = ring; node; node = node.parentElement?.closest(`[${PAINTED}]`)) {
    if (node.hasAttribute(PAINTED)) node.removeAttribute(PAINTED);
  }
}

const px = value => parseFloat(value) || 0;
// rgba(0, 0, 0, 0), or any color with / 0 at its end.
const transparent = color => !color || color === 'transparent' || /(?:\/|^(?:rgb|hsl)a\(.*,)\s*0(?:\.0+)?%?\s*\)$/.test(color);

// Most lengths are written in px. Asking the browser for each mark takes a while.
// A number on its own is px too.
const lengthOf = (mark, raw, fallback) => !raw.trim() ? fallback : /^\s*[\d.]+(?:px)?\s*$/.test(raw) ? parseFloat(raw) : cssNumber(mark, raw, fallback, 'length');

// The box of a mark as something to paint. Nested content stays out.
function look(view, mark) {
  const style = view.getComputedStyle(mark);
  if (style.display === 'none') return null;
  const matrix = new DOMMatrix(style.transform === 'none' ? '' : style.transform);
  // Top, right, bottom and left. On a round mark each side is a quarter of the circle.
  const sides = ['Top', 'Right', 'Bottom', 'Left'].map(side => ['none', 'hidden'].includes(style[`border${side}Style`]) ? null
    : { width: px(style[`border${side}Width`]), color: style[`border${side}Color`] }).map(side => side?.width && !transparent(side.color) ? side : null);
  const [first] = sides, whole = first && sides.every(side => side && side.width === first.width && side.color === first.color);
  const outer = style.boxSizing === 'border-box';
  const w = px(style.width) + (outer ? 0 : px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth));
  const h = px(style.height) + (outer ? 0 : px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth));
  // A radius in % is an ellipse on a box that is not square.
  const corner = style.borderTopLeftRadius, radius = px(corner);
  const [rx, ry] = [w, h].map(side => corner.endsWith('%') ? side * Math.min(50, radius) / 100 : Math.min(radius, w / 2, h / 2));
  const text = mark.childElementCount ? '' : mark.textContent.trim();
  // A system inside a mark has rings of its own to paint.
  const missing = [...mark.children].some(child => !child.matches('.gravity-spot')) ? 'the elements inside it' : style.boxShadow !== 'none' ? 'its box-shadow'
    : style.backgroundImage !== 'none' ? 'its background-image' : '';
  if (missing) {
    warnOnce(mark.parentElement, 'render-content', 'o-render="canvas" paints the background color, the border and the text of a mark, ' +
      `not ${missing}. Keep marks like this on a ring of their own, without o-render.`);
  }
  // The background can stop at the border, or at the padding.
  const clip = style.backgroundClip, inner = clip === 'padding-box' || clip === 'content-box'
    ? ['Top', 'Right', 'Bottom', 'Left'].map(side => px(style[`border${side}Width`]) + (clip === 'content-box' ? px(style[`padding${side}`]) : 0)) : null;
  return {
    x: matrix.m41, y: matrix.m42, matrix, w, h, inner: inner?.some(Boolean) ? inner : null, border: whole ? first.width : 0, sides: !whole && sides.some(Boolean) ? sides : null,
    rx, ry, fill: transparent(style.backgroundColor) ? '' : style.backgroundColor,
    line: whole ? first.color : '',
    alpha: style.visibility === 'hidden' ? 0 : Number(style.opacity),
    text, ink: style.color, font: text && `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
    trail: lengthOf(mark, style.getPropertyValue('--o-trail'), 0), trailWidth: lengthOf(mark, style.getPropertyValue('--o-trail-width'), 1),
    // A vector turns with its place on the ring. A curve places satellites only.
    turns: mark.matches('.vector, .spin-lock'),
    curved: mark.matches('.satellite:not(.at-center, .at-value)'),
  };
}

/** Measure a ring that was just laid out, while its marks are boxes. */
function measure(state, ring, record) {
  const { view } = state;
  const style = size(state, ring, record);
  // Hidden, here or further up: there is nothing to measure or to paint.
  const shown = ring.getClientRects().length > 0;
  const data = shown && ring[MARKS];
  if (data) {
    // Read what they share once: thousands of marks may change in every frame.
    const ink = style.color, font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    record.marks = data.map(item => {
      const size = item.size ?? 4, color = item.color ?? ink;
      return { arm: (item.radius ?? 1) * record.radius, w: size, h: size, rx: size / 2, ry: size / 2, border: 0, line: '', fill: color, ink: color,
        arc: item.arc, stroke: item.stroke ?? 1, alpha: item.opacity ?? 1, dx: item.x ?? 0, dy: item.y ?? 0, text: String(item.text ?? ''), font: item.font ?? font };
    });
    record.index = new Map();
    record.count = data.length;
    record.slots = slotsOf(data.map(item => item.weight ?? 1), data.length);
  } else {
    const children = shown ? [...ring.children] : [];
    const elements = children.filter(child => child.matches(`.satellite:not(${HIDDEN}), .vector:not(${HIDDEN})`));
    if (children.length !== elements.length) {
      const other = children.find(child => !elements.includes(child) && !child.matches(`${HIDDEN}, [data-orbit-measure], [o-link]`));
      if (other) warnOnce(ring, 'render-kind', `o-render="canvas" paints satellites and vectors. <${other.localName}> is not painted: put it on a ring of its own, without o-render.`);
    }
    // Satellites and vectors each take slots of their own, as in layoutRing().
    slot(record, elements);
    record.marks = elements.map(mark => look(view, mark));
  }
  place(state, ring, record);
  if (!data) fit(record, [...record.index.keys()]);
  const { context } = record.surface, plain = new Map([['', '']]);
  for (const mark of record.marks) {
    if (!mark) continue;
    // A round mark, with the same border all around or none, is a point: the fast way to paint it.
    mark.point = !mark.own && !mark.turns && !mark.sides && mark.w === mark.h && mark.rx >= mark.w / 2 - .01 && !mark.inner?.some(side => side !== mark.inner[0]);
    // The canvas reads a CSS color every time it gets one. Resolve each once.
    if (!plain.has(mark.fill)) {
      context.fillStyle = mark.fill;
      plain.set(mark.fill, context.fillStyle);
    }
    mark.fill = plain.get(mark.fill);
  }
  record.dots = areDots(record.marks);
  record.seen = record.tints = null;
  // Elements are painted in the order of the page. Data goes color by color.
  record.order = data ? record.marks.map((_, i) => i).sort((i, j) => {
    const a = record.marks[i].fill, b = record.marks[j].fill;
    return a < b ? -1 : a > b ? 1 : i - j;
  }) : null;
}

function size(state, ring, record) {
  const style = state.view.getComputedStyle(ring);
  record.where = null;
  record.clock = state.time?.tracks.get(ring);
  record.layout = ring.getAttribute('o-layout');
  record.ex = Number(style.getPropertyValue('--o-ellipse-x')) || 1;
  record.ey = Number(style.getPropertyValue('--o-ellipse-y')) || 1;
  record.radius = px(style.getPropertyValue('width')) / 2 * record.ex;
  return style;
}

function slot(record, elements) {
  const kinds = ['satellite', 'vector'].map(kind => elements.filter(mark => mark.classList.contains(kind)));
  record.index = new Map(elements.map((mark, i) => [mark, i]));
  record.count = Math.max(1, ...kinds.map(kind => kind.length));
  const slots = new Map();
  for (const kind of kinds) {
    slotsOf(kind.map(mark => Math.max(0, Number(mark.getAttribute('o-weight'))) || 1), record.count,
      kind.some(mark => mark.hasAttribute('o-weight'))).forEach((slot, i) => slots.set(kind[i], slot));
  }
  record.slots = elements.map(mark => slots.get(mark));
}

/** Does a ring that stays as HTML want something drawn: its lane, or a line behind each of its marks? */
function linesOf(state, ring) {
  const { view } = state, style = view.getComputedStyle(ring), track = style.getPropertyValue('--o-track').trim();
  const timed = ring.matches('[o-period], [o-sync]');
  const marks = timed ? [...ring.children].filter(child => child.matches(`.satellite:not(${HIDDEN}), .vector:not(${HIDDEN})`)) : [];
  const trails = marks.some(mark => px(view.getComputedStyle(mark).getPropertyValue('--o-trail')));
  if (!trails && (!track || track === 'none' || transparent(track)) || !ring.getClientRects().length) return false;
  if (isFlat(ring) && FLAT.includes(ring.getAttribute('o-layout'))) return true;
  warnOnce(ring, 'line-lane', '--o-track and --o-trail draw a flat ring or its curve. A lane with depth, a 3D layout, a grid, a list, fit or force has no line.');
  return false;
}

/** The marks of an HTML ring as its lines need them. Their boxes may be on their way to another place, so it is worked out. */
function trace(state, ring, record) {
  const { view } = state;
  size(state, ring, record);
  const elements = [...ring.children].filter(child => child.matches(`.satellite:not(${HIDDEN}), .vector:not(${HIDDEN})`));
  slot(record, elements);
  record.marks = elements.map(mark => {
    const style = view.getComputedStyle(mark), vector = mark.matches('.vector');
    const inset = style.getPropertyValue('--o-alignment').trim() || style.getPropertyValue('--o-aligment');
    return { w: 0, h: 0, dx: 0, dy: 0, arm: record.radius - lengthOf(mark, inset, vector ? 1 : 0), ink: style.color,
      alpha: style.visibility === 'hidden' ? 0 : Number(style.opacity), curved: mark.matches('.satellite:not(.at-center, .at-value)'),
      trail: lengthOf(mark, style.getPropertyValue('--o-trail'), 0), trailWidth: lengthOf(mark, style.getPropertyValue('--o-trail-width'), 1) };
  });
  place(state, ring, record);
  // A mark at an angle of its own, or at the center, is where its box is.
  if (record.lane || ring.getAnimations?.({ subtree: true }).length) return;
  elements.forEach((element, i) => {
    const { transform } = view.getComputedStyle(element), { m41: x, m42: y } = new DOMMatrix(transform === 'none' ? '' : transform);
    if (element.matches('.at-center, .at-value, [o-aim], [class*="angle-"]') && Math.hypot(x - record.x[i], y - record.y[i]) > 1) record.marks[i].fixed = [x, y];
  });
  move(record);
}

// Each weight is the gap after its mark. The last one closes the ring, or
// disappears on a ring with fit-range.
function slotsOf(weights, count, weighted = true) {
  const { length } = weights;
  if (!length) return [];
  if (!weighted) return weights.map((_, i) => [i, i]);
  let largest = 0;
  for (const weight of weights) largest = Math.max(largest, weight);
  const at = new Float64Array(length + 1);
  for (let i = 0; i < length; i++) at[i + 1] = at[i] + weights[i] / largest;
  const total = at[length], open = at[length - 1], steps = Math.max(1, count - 1);
  return Array.from({ length }, (_, i) => [at[i] / total * count, open ? at[i] / open * steps : 0]);
}

// The same list for every frame: with thousands of marks, a new one leaves a lot to clean up.
const room = (list, length) => list?.length === length ? list.fill(0) : new Float64Array(length);

/** Read what moves the whole ring, and give each mark its angle. */
function place(state, ring, record) {
  record.styled = true;
  const style = state.view.getComputedStyle(ring);
  const read = (name, fallback, type) => cssNumber(ring, style.getPropertyValue(name), fallback, type);
  const { length } = record.marks;
  const fitRange = read('--o-fit-range', 0);
  const from = read('--o-from', 0, 'angle'), range = read('--o-range', 360, 'angle');
  const direction = read('--o-direction', 1), offset = read('--o-offset', 270, 'angle');
  const step = range / Math.max(1, record.count - fitRange);
  record.opacity = Number(style.opacity);
  record.cut = cutOf(style.clipPath);
  record.grow = read('--o-zoom-grow', 1);
  const track = style.getPropertyValue('--o-track').trim();
  record.track = track === 'none' || transparent(track) ? '' : track;
  record.trackWidth = lengthOf(ring, style.getPropertyValue('--o-track-width'), 1);
  record.color = style.color;
  const path = CURVES.includes(record.layout) ? state.paths?.get(ring) : null, curve = path?.points;
  // From the lane as it is written to the lane on the ring, for what follows its curve.
  const turned = (from + (90 + offset) * direction) * RADIANS, side = Math.sign(direction) || 1;
  record.twist = [Math.cos(turned), Math.sin(turned), -Math.sin(turned) * side, Math.cos(turned) * side];
  record.lane = path?.lane;
  record.starts = path?.positions;
  record.carried = NaN;
  // Only its opacity, its cut or its track changed: the marks are where they were.
  const where = curve ? null : [from, range, direction, offset, fitRange].join();
  if (where && where === record.where) return;
  record.where = where;
  const angles = record.angles = room(record.angles, length), factors = record.factors = room(record.factors, length);
  let onCurve = 0;
  for (let i = 0; i < length; i++) {
    const point = curve && record.marks[i]?.curved ? curve[onCurve++] : null;
    const slot = record.slots[i], closed = slot[0], open = slot[1];
    angles[i] = (from + ((point ? point[0] : step * (closed + (open - closed) * fitRange)) + offset) * direction) * RADIANS;
    factors[i] = point ? point[1] : 1;
  }
  // The end of a ring that is not full, for its track.
  record.end = curve || fitRange >= 1 ? null : { angle: (from + (range + offset) * direction) * RADIANS, closed: Math.abs(range) >= 360 };
  move(record);
}

// The clock takes the marks of a lane with o-travel along it, and the lane keeps still.
function carry(record) {
  const { ring, lane, clock, marks, starts, twist, ex, ey, x, y } = record;
  if (!lane || record.carried === clock.angle) return;
  const once = leaves(ring), places = record.places = [];
  let onCurve = 0;
  marks.forEach((mark, i) => {
    if (!mark?.curved) return;
    const t = places[i] = along(starts[onCurve++], clock.angle / 360, once);
    if (t === null) return;
    const [u, v] = lane.at(t * lane.length);
    x[i] = mark.arm / ex * (twist[0] * u + twist[2] * v);
    y[i] = mark.arm / ey * (twist[1] * u + twist[3] * v);
  });
  record.carried = clock.angle;
}

function move(record) {
  const { marks, angles, factors, ex, ey } = record;
  const x = record.x = room(record.x, marks.length), y = record.y = room(record.y, marks.length);
  for (let i = 0; i < marks.length; i++) {
    const mark = marks[i];
    if (!mark) continue;
    if (mark.fixed) {
      x[i] = mark.fixed[0];
      y[i] = mark.fixed[1];
    } else if (mark.arm !== undefined) {
      x[i] = mark.arm * factors[i] / ex * Math.cos(angles[i]);
      y[i] = mark.arm * factors[i] / ey * Math.sin(angles[i]);
    }
  }
}

// Take each measured box apart: how far out it is, along the angle its slot
// gives, and what its own transform adds. A mark that is somewhere else
// (at-center, an angle of its own) keeps the place it was measured at.
function fit(record, elements) {
  const { marks, angles, factors, ex, ey } = record;
  const apart = [];
  marks.forEach((mark, i) => {
    if (!mark) return;
    const { a, b, c, d } = mark.matrix;
    mark.dx = mark.dy = 0;
    mark.own = Math.abs(a - 1) + Math.abs(b) + Math.abs(c) + Math.abs(d - 1) > 1e-6 ? [a, b, c, d] : null;
    mark.at = angles[i];
    if (!settle(mark, mark.x, mark.y, angles[i], factors[i], ex, ey)) apart.push(i);
  });
  // The rest have a translation of their own, or do not follow the ring. Look
  // at their place without the custom transform to tell.
  if (apart.length) {
    const styles = apart.map(i => elements[i].style.transform);
    for (const i of apart) elements[i].style.setProperty('transform', 'var(--o-transform)', 'important');
    const places = apart.map(i => {
      const { transform } = elements[i].ownerDocument.defaultView.getComputedStyle(elements[i]);
      return new DOMMatrix(transform === 'none' ? '' : transform);
    });
    apart.forEach((i, k) => {
      const mark = marks[i], { m41: x, m42: y } = places[k];
      elements[i].style.removeProperty('transform');
      if (styles[k]) elements[i].style.transform = styles[k];
      mark.dx = mark.x - x;
      mark.dy = mark.y - y;
      if (!settle(mark, x, y, angles[i], factors[i], ex, ey)) mark.fixed = [x, y];
    });
  }
  const known = marks.find(mark => mark?.curved && Number.isFinite(mark.arm));
  for (const mark of marks) if (mark && Number.isNaN(mark.arm)) mark.arm = known ? known.arm : record.radius;
  move(record);
}

function settle(mark, x, y, angle, factor, ex, ey) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const arm = x * ex * cos + y * ey * sin, aside = y * ey * cos - x * ex * sin;
  if (Math.abs(aside) > .02 + 1e-4 * Math.abs(arm)) return false;
  // At the start of a spiral, the center does not tell how far the mark goes.
  mark.arm = Math.abs(factor) > 1e-6 ? arm / factor : NaN;
  return true;
}

/**
 * Where a painted mark is on its ring, in px, before the clock turns it.
 * `moved` adds the translation of its own transform, as its box would have it.
 */
export function paintedPosition(mark, moved) {
  const record = mark.parentElement?.[RECORD], i = record?.index.get(mark);
  if (i === undefined) return null;
  carry(record);
  const { dx = 0, dy = 0 } = moved && record.marks[i] || {};
  return { x: record.x[i] + dx, y: record.y[i] + dy };
}

/** The same in its universe, before the camera, and the space that the camera moves. */
export function paintedPlace(mark) {
  const point = paintedPosition(mark);
  if (!point) return null;
  const record = mark.parentElement[RECORD], frame = frameOf(record);
  return frame && { space: record.surface.space, point: { x: frame.a * point.x + frame.c * point.y + frame.e, y: frame.b * point.x + frame.d * point.y + frame.f, z: 0 } };
}

const compose = (m, n) => ({
  a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b, c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d,
  e: m.a * n.e + m.c * n.f + m.e, f: m.b * n.e + m.d * n.f + m.f,
});

// From a ring to its universe: what holds it, the turn its clock gives it, and
// how much of it shows. Null while the mark that holds it is not on its lane.
function frameOf(record) {
  const { ring, above, host, lane, clock } = record;
  let matrix = record.base || chain(above, record.surface.space);
  record.veil ??= veilOf(record);
  let opacity = record.opacity * record.veil;
  const outer = host?.parentElement[RECORD], i = outer?.index.get(host);
  if (i !== undefined) {
    const frame = frameOf(outer), mark = outer.marks[i];
    if (!frame || !mark || outer.places?.[i] === null) return null;
    const [a, b, c, d] = mark.own || [1, 0, 0, 1];
    matrix = compose(compose(frame, { a, b, c, d, e: outer.x[i] + mark.dx, f: outer.y[i] + mark.dy }), matrix);
    opacity *= frame.opacity * mark.alpha;
  }
  carry(record);
  // The clock turns the whole lane, as in _time.scss.
  if (!lane && clock?.angle && !ring.hasAttribute('o-progress')) {
    const angle = clock.angle * RADIANS, cos = Math.cos(angle), sin = Math.sin(angle);
    matrix = compose(matrix, { a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 });
  }
  const { a, b, c, d, e, f } = matrix;
  return { a, b, c, d, e, f, opacity };
}

function surfaceFor(state, ring) {
  const box = ring.parentElement.classList.contains('bigbang') ? ring.parentElement : ring.parentElement.closest('.bigbang');
  if (!box) {
    warnOnce(ring, 'render-universe', 'A ring needs a .bigbang around it for its canvas: o-render="canvas", --o-track and --o-trail paint nothing here.');
    return null;
  }
  let surface = state.surfaces.get(box);
  if (!surface) {
    const canvas = state.doc.createElement('canvas'), context = canvas.getContext('2d');
    if (!context) return null;
    canvas.setAttribute(CANVAS, '');
    // As the probes, it is not part of the structure that the author wrote.
    canvas.setAttribute('data-orbit-measure', '');
    canvas.setAttribute('aria-hidden', 'true');
    state.surfaces.set(box, surface = { box, canvas, context, rings: new Set() });
    state.resize.observe(box);
  }
  if (surface.canvas.parentNode !== box) box.prepend(surface.canvas);
  return surface;
}

function release(state, ring) {
  const record = recordOf(state, ring);
  if (state.painted.delete(ring)) {
    delete ring[RECORD];
    revealMarks(ring);
    if (state.rings.has(ring)) state.resize.observe(ring);
  } else state.lined.delete(ring);
  const { surface } = record;
  surface.rings.delete(ring);
  state.unpainted.add(surface);
  if (surface.rings.size) return;
  state.resize.unobserve(surface.box);
  state.view.clearTimeout(surface.resting);
  surface.canvas.remove();
  state.surfaces.delete(surface.box);
}

export function disposeRender(state) {
  if (!state.painted) return;
  for (const ring of [...state.painted.keys(), ...state.lined.keys()]) release(state, ring);
  state.painted = state.lined = state.surfaces = state.unpainted = null;
}

const sizeOf = box => box.clientWidth + ' ' + box.clientHeight;

/** A universe with painted rings changed size: they all have to be measured again. */
export function resized(state, box) {
  const surface = state.surfaces?.get(box);
  if (!surface || surface.size === sizeOf(box)) return false;
  for (const ring of surface.rings) state.dirty.add(ring);
  return true;
}

/** After a layout: measure the painted rings it touched, move the ones that only moved. */
export function updateRender(state, rings, posed) {
  const now = rings.filter(isPainted), html = rings.filter(ring => !now.includes(ring));
  for (const ring of rings) {
    // On a canvas the zoom reaches the marks as --o-zoom-grow says. This tells the style sheet to do the same.
    const grow = !now.includes(ring) && state.view.getComputedStyle(ring).getPropertyValue('--o-zoom-grow').trim();
    if (ring.hasAttribute(GROW) !== !!grow) ring.toggleAttribute(GROW);
  }
  const lines = html.filter(ring => linesOf(state, ring));
  if (!state.painted && !now.length && !lines.length) return;
  state.painted ??= new Map();
  state.lined ??= new Map();
  state.surfaces ??= new Map();
  state.unpainted ??= new Set();
  for (const ring of [...state.painted.keys()]) if (!state.rings.has(ring) || !isPainted(ring)) release(state, ring);
  for (const ring of [...state.lined.keys()]) if (!state.rings.has(ring) || now.includes(ring) || html.includes(ring) && !lines.includes(ring)) release(state, ring);
  const fresh = now.filter(ring => surfaceFor(state, ring));
  for (const ring of fresh) {
    const surface = surfaceFor(state, ring);
    const record = state.painted.get(ring) || { ring, view: state.view };
    if (record.surface && record.surface !== surface) record.surface.rings.delete(ring);
    record.surface = surface;
    measure(state, ring, record);
    state.painted.set(ring, record);
    ring[RECORD] = record;
    surface.rings.add(ring);
    state.unpainted.add(surface);
  }
  const drawn = lines.filter(ring => surfaceFor(state, ring));
  for (const ring of drawn) {
    const surface = surfaceFor(state, ring), record = state.lined.get(ring) || { ring, view: state.view, line: true };
    if (record.surface && record.surface !== surface) record.surface.rings.delete(ring);
    record.surface = surface;
    trace(state, ring, record);
    state.lined.set(ring, record);
    surface.rings.add(ring);
    state.unpainted.add(surface);
  }
  for (const ring of [...fresh, ...drawn]) hold(state, ring);
  for (const surface of new Set([...fresh, ...drawn].map(ring => recordOf(state, ring).surface))) frame(state, surface);
  for (const ring of fresh) {
    // Its box is about to go. The universe tells of a new size instead.
    state.resize.unobserve(ring);
    state.fresh.delete(ring);
  }
  // Also the ones that were boxes again to measure what they hold.
  if (fresh.length) for (const ring of state.painted.keys()) setAttributeIfChanged(ring, PAINTED, '');
  for (const ring of posed) {
    const record = state.painted.get(ring);
    if (!record || fresh.includes(ring)) continue;
    // Its curve may be another, or what moved it is not a plain value.
    if (record.layout !== ring.getAttribute('o-layout') || !record.styled) {
      record.layout = ring.getAttribute('o-layout');
      place(state, ring, record);
    }
    state.unpainted.add(record.surface);
  }
}

// What is between a painted ring and its universe, or the painted mark that holds it.
function hold(state, ring) {
  const record = recordOf(state, ring), { box } = record.surface;
  const space = record.surface.space = spaceOf(box);
  record.above = [];
  record.host = null;
  for (let node = ring.parentElement; node && node !== box; node = node.parentElement) {
    if (state.painted.get(node.parentElement)?.index.has(node)) {
      record.host = node;
      break;
    }
    record.above.push(node);
  }
  record.moves = record.above.some(node => node.matches('[o-period], [o-sync]'));
  record.base = record.moves ? null : chain(record.above, space);
  record.veil = veilOf(record);
}

const veilOf = ({ above, view }) => above.reduce((veil, node) => veil * Number(view.getComputedStyle(node).opacity), 1);

const spaceOf = box => box.querySelector(':scope > .depth, :scope > .gravity-spot') || box;

// The canvas covers the universe, and the marks that reach past its edge when
// the universe does not clip them.
function frame(state, surface) {
  const { box } = surface;
  surface.size = sizeOf(box);
  surface.reach = reachOf(surface.space);
  const { clientWidth: width, clientHeight: height } = box;
  let pad = 0;
  if (state.view.getComputedStyle(box).overflowX === 'visible') {
    for (const ring of surface.rings) {
      const record = recordOf(state, ring), { marks, x, y } = record, frame = frameOf(record);
      if (!frame) continue;
      const { a, b, c, d, e, f } = frame, size = Math.hypot(a, b) / 2;
      marks.forEach((mark, i) => {
        if (mark) pad = Math.max(pad, Math.abs(a * x[i] + c * y[i] + e) + mark.w * size - width / 2, Math.abs(b * x[i] + d * y[i] + f) + mark.h * size - height / 2);
      });
    }
  }
  pad = Math.ceil(Math.min(pad, Math.max(width, height) / 2));
  surface.width = width + 2 * pad;
  surface.height = height + 2 * pad;
  surface.canvas.style.width = surface.width + 'px';
  surface.canvas.style.height = surface.height + 'px';
  // Rings kept in the order of the page, whatever the order they changed in.
  surface.rings = new Set([...state.rings].filter(ring => surface.rings.has(ring)));
}

// The camera moves the space of the universe: its transform is not part of what holds a ring.
function chain(above, space) {
  let matrix = new DOMMatrix();
  for (const element of above) if (element !== space && !element.contains(space)) matrix = matrixOf(element).multiply(matrix);
  return matrix;
}

/** The camera of a universe moved, or its clock did. */
export function touch(state, box) {
  const surface = state.surfaces?.get(box);
  if (surface) state.unpainted.add(surface);
  return !!surface;
}

/** The clock moved, on its own or by hand: paint what it turns, and only that. */
export function touchTimed(state) {
  if (!state.painted) return;
  for (const { surface, moves, clock, turned } of [...state.painted.values(), ...state.lined.values()]) {
    if (moves || clock?.angle !== turned) state.unpainted.add(surface);
  }
}

export function paintRender(state) {
  if (!state.unpainted?.size) return;
  for (const surface of state.unpainted) {
    // One universe that cannot be painted holds up neither the others nor the layout.
    try { if (surface.canvas.isConnected) paint(state, surface); } catch (error) {
      // A clip may have stayed on. A canvas that gets a size starts over.
      surface.canvas.width = 0;
      report(state, error);
    }
  }
  state.unpainted.clear();
}

// A phone has three pixels for each px. With a lot to paint and in motion two
// look the same, and there are half as many. When it stops, it gets them all.
function scaleOf(state, surface) {
  const { view } = state, now = view.performance.now(), whole = Math.min(3, view.devicePixelRatio || 1);
  const moving = now - surface.painted < REST;
  surface.painted = now;
  surface.light = whole > 2 && moving && (surface.light || surface.orders > MANY);
  if (surface.light && !surface.resting) {
    const rest = () => {
      surface.resting = 0;
      if (!surface.light || state.surfaces?.get(surface.box) !== surface) return;
      const left = REST - (view.performance.now() - surface.painted);
      if (left > 0) {
        surface.resting = view.setTimeout(rest, left + 1);
        return;
      }
      state.unpainted.add(surface);
      paintRender(state);
    };
    surface.resting = view.setTimeout(rest, REST);
  }
  return surface.light ? 2 : whole;
}

function paint(state, surface) {
  const { canvas, context, width, height, reach } = surface;
  const scale = scaleOf(state, surface);
  const w = Math.round(width * scale), h = Math.round(height * scale);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  } else {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, w, h);
  }
  const { zoom = 1, panX = 0, panY = 0, yaw = 0, pitch = 0 } = surface.box[CAMERA]?.state || {};
  if (yaw || pitch) warnOnce(surface.box, 'render-flat', 'o-render="canvas" paints a flat view: it does not turn with o-yaw and o-pitch yet.');
  const seen = [];
  let trails = 0;
  for (const ring of surface.rings) {
    const record = recordOf(state, ring);
    if (!record) continue;
    record.turned = record.clock?.angle;
    const frame = frameOf(record);
    if (!(frame?.opacity > 0)) continue;
    seen.push([record, frame]);
    if (record.clock) record.marks.forEach((mark, i) => { if (mark?.trail && record.places?.[i] !== null) trails++; });
  }
  // A few trails fade in many small steps. With hundreds of them, one shade from corner to corner is enough.
  const shades = Math.min(32, 300 / trails);
  surface.orders = 0;
  for (const [record, frame] of seen) {
    const a = frame.a * zoom, b = frame.b * zoom, c = frame.c * zoom, d = frame.d * zoom;
    surface.orders += drawRing(context, record, { a, b, c, d, e: (frame.e - panX * reach) * zoom, f: (frame.f - panY * reach) * zoom,
      size: Math.hypot(frame.a, frame.b) * zoom ** record.grow, turn: Math.atan2(b, a), scale, w, h, opacity: frame.opacity, shades }, surface);
  }
}

function drawRing(context, record, view, surface) {
  const { marks, x, y, angles, order } = record;
  const { a, b, c, d, e, f, size, scale, w, h, opacity } = view;
  const cx = w / 2, cy = h / 2;
  const cut = Number.isFinite(record.cut);
  if (cut) {
    context.save();
    context.setTransform(a * scale, b * scale, c * scale, d * scale, cx + e * scale, cy + f * scale);
    context.beginPath();
    context.arc(0, 0, record.cut, 0, 2 * Math.PI);
    context.clip();
  }
  let orders = 0;
  if (record.track) drawTrack(context, record, view);
  if (record.clock) orders += drawTrails(context, record, view);
  if (record.line) {
    if (cut) context.restore();
    return orders;
  }
  if (record.dots && drawDots(context, surface, record, view)) {
    if (cut) context.restore();
    return MANY + 1;
  }
  let alpha = -1, fill = null, still = false;
  for (let k = 0; k < marks.length; k++) {
    const i = order ? order[k] : k, mark = marks[i];
    if (!mark || !mark.alpha || record.places?.[i] === null) continue;
    const s = size * scale;
    const u = x[i], v = y[i];
    let sx = cx + (a * u + c * v + e) * scale, sy = cy + (b * u + d * v + f) * scale;
    if (mark.dx || mark.dy) {
      const cos = Math.cos(view.turn), sin = Math.sin(view.turn);
      sx += (mark.dx * cos - mark.dy * sin) * s;
      sy += (mark.dx * sin + mark.dy * cos) * s;
    }
    const half = Math.max(mark.w, mark.h) / 2 * s;
    const far = mark.text ? half + 200 * s : half * (mark.own ? Math.max(1, Math.hypot(mark.own[0], mark.own[1]), Math.hypot(mark.own[2], mark.own[3])) : 1);
    if (sx + far < 0 || sx - far > w || sy + far < 0 || sy - far > h) continue;
    orders++;
    if (mark.alpha * opacity !== alpha) context.globalAlpha = alpha = mark.alpha * opacity;
    if (mark.point) {
      if (!still) context.setTransform(1, 0, 0, 1, 0, 0);
      still = !mark.text;
      if (mark.arc) {
        // Only as data: part of a circle, in degrees from the top, with a line that keeps its width.
        context.strokeStyle = mark.fill;
        context.lineWidth = mark.stroke * scale;
        context.beginPath();
        context.arc(sx, sy, half, (mark.arc[0] - 90) * RADIANS, (mark.arc[1] - 90) * RADIANS);
        context.stroke();
      } else {
        if (mark.fill) {
          if (fill !== mark.fill) context.fillStyle = fill = mark.fill;
          const radius = mark.inner ? half - mark.inner[0] * s : half;
          // This small, a circle and a square of its area look the same, and the square takes half the time.
          // One path for many marks looks tempting: with thousands of them WebKit takes seconds to fill it.
          if (radius < 2.2) {
            const side = radius * 1.7725;
            context.fillRect(sx - side / 2, sy - side / 2, side, side);
          } else {
            context.beginPath();
            context.arc(sx, sy, radius, 0, 2 * Math.PI);
            context.fill();
          }
        }
        if (mark.border && mark.line) {
          context.strokeStyle = mark.line;
          context.lineWidth = mark.border * s;
          context.beginPath();
          context.arc(sx, sy, half - mark.border * s / 2, 0, 2 * Math.PI);
          context.stroke();
        }
      }
    } else {
      still = false;
      const spin = view.turn + (mark.turns ? angles[i] - mark.at : 0);
      const cos = Math.cos(spin) * s, sin = Math.sin(spin) * s;
      const [oa, ob, oc, od] = mark.own || [1, 0, 0, 1];
      context.setTransform(cos * oa - sin * ob, sin * oa + cos * ob, cos * oc - sin * od, sin * oc + cos * od, sx, sy);
      if (mark.fill) {
        context.fillStyle = fill = mark.fill;
        outline(context, mark, mark.inner || NONE);
        context.fill();
      }
      if (mark.border && mark.line) {
        context.strokeStyle = mark.line;
        context.lineWidth = mark.border;
        outline(context, mark, Array(4).fill(mark.border / 2));
        context.stroke();
      }
      if (mark.sides) drawSides(context, mark);
    }
    if (mark.text) {
      if (mark.point) context.setTransform(s, 0, 0, s, sx, sy);
      context.fillStyle = fill = mark.ink;
      write(context, mark);
    }
  }
  context.globalAlpha = 1;
  if (cut) context.restore();
  return orders;
}

// A border that is not the same all around: one line for each side it has.
function drawSides(context, { w, h, rx, ry, sides }) {
  const circle = rx >= w / 2 - .01 && ry >= h / 2 - .01;
  sides.forEach((side, i) => {
    if (!side) return;
    const inset = side.width / 2, x = w / 2 - inset, y = h / 2 - inset;
    context.strokeStyle = side.color;
    context.lineWidth = side.width;
    context.beginPath();
    if (circle) context.ellipse(0, 0, x, y, 0, (i * 90 - 135) * RADIANS, (i * 90 - 45) * RADIANS);
    else {
      const [x0, y0, x1, y1] = [[-w / 2, -y, w / 2, -y], [x, -h / 2, x, h / 2], [-w / 2, y, w / 2, y], [-x, -h / 2, -x, h / 2]][i];
      context.moveTo(x0, y0);
      context.lineTo(x1, y1);
    }
    context.stroke();
  });
}

const NONE = [0, 0, 0, 0];

// The box of a mark, or the one that is left inside it.
function outline(context, { w, h, rx, ry }, [top, right, bottom, left]) {
  const corner = (x, y) => ({ x: Math.max(0, rx - x), y: Math.max(0, ry - y) });
  context.beginPath();
  context.roundRect(left - w / 2, top - h / 2, Math.max(0, w - left - right), Math.max(0, h - top - bottom),
    [corner(left, top), corner(right, top), corner(right, bottom), corner(left, bottom)]);
}

// Centered in its box, as the flex box of a satellite centers a line.
function write(context, mark) {
  if (context.font !== mark.font) context.font = mark.font;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  if (mark.rise === undefined) {
    // Browsers lay out a line with whole pixels above and below the baseline.
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText(mark.text);
    mark.rise = (Math.round(up) - Math.round(down)) / 2;
  }
  context.fillText(mark.text, 0, mark.rise);
}

// A pen for a lane written in units of its radius, on a canvas in its own pixels.
function lanePen(context, { ex, ey, twist: [m, n, o, p] }, { a, b, c, d, e, f, scale, w, h }, arm) {
  const u = arm / ex * scale, v = arm / ey * scale;
  return penFor(context, { a: a * u * m + c * v * n, b: b * u * m + d * v * n, c: a * u * o + c * v * p, d: b * u * o + d * v * p,
    e: w / 2 + e * scale, f: h / 2 + f * scale });
}

// Where each mark comes from, fading away behind it: along its lane, or around the center when the whole ring turns.
function drawTrails(context, record, view) {
  const { ring, marks, x, y, clock, places } = record;
  const { a, b, size, scale, w, h, opacity, shades } = view;
  // An ellipse is longer on one of its sides than its lane says.
  const reach = Math.max(1, Math.sqrt(record.ex / record.ey), Math.sqrt(record.ey / record.ex));
  if (!record.lane && ring.hasAttribute('o-progress')) return 0;
  let strokes = 0;
  context.setTransform(1, 0, 0, 1, 0, 0);
  marks.forEach((mark, i) => {
    if (!mark?.trail || !mark.alpha || places?.[i] === null) return;
    const turns = record.lane && mark.curved ? null : { ex: 1, ey: 1, twist: [1, 0, 0, 1] };
    const lane = turns ? around ??= circle() : record.lane, { length } = lane;
    const arm = turns ? Math.hypot(x[i], y[i]) : mark.arm;
    const head = turns ? Math.atan2(y[i], x[i]) + Math.PI / 2 : places[i] * length;
    // On the screen, from one end of the lane to the other. No trail is longer than the way its mark has come.
    const unit = Math.hypot(a, b) * arm / (turns ? 1 : Math.sqrt(record.ex * record.ey));
    const full = mark.trail * size / unit;
    const past = Math.min(1, Math.abs(!turns && leaves(ring) ? clock.angle : clock.travel) / 360) * length;
    const back = clock.way > 0;
    if (!(Math.min(full, past) * unit * scale > .5)) return;
    const pen = lanePen(context, turns || record, view, arm);
    context.strokeStyle = mark.ink;
    context.lineWidth = mark.trailWidth * size * scale;
    for (let done = 0; done < Math.min(full, past);) {
      let from = (head + (back ? -done : done)) % length;
      if (from < 0 || back && !from) from += length;
      // One line from corner to corner, or several to change its shade on the way. They all
      // reach the end that is closer to the mark, one over the other: side by side, a gap shows.
      const stretch = Math.max(1e-9, Math.min(lane.straight(from, back), past - done));
      const parts = Math.max(1, Math.floor(stretch / full * shades));
      // No point of a line is further from its middle than half its length.
      const [mx, my] = pen.at(lane.at(back ? from - stretch / 2 : from + stretch / 2)), near = stretch * unit * scale * reach / 2 + context.lineWidth;
      const seen = mx + near > 0 && mx - near < w && my + near > 0 && my - near < h;
      for (let k = seen ? parts - 1 : -1, under = 0; k >= 0; k--) {
        const far = stretch * (k + 1) / parts, light = opacity * mark.alpha * Math.max(0, 1 - (done + stretch * k / parts) / full) ** 2;
        if (light < .008) continue;
        context.globalAlpha = 1 - (1 - light) / (1 - under);
        under = light;
        pen.begin();
        lane.trace(pen, back ? from - far : from, back ? from : from + far);
        context.stroke();
        strokes++;
      }
      done += stretch;
    }
  });
  return strokes;
}

// The lane its marks are on, from the first to the last. Between two of them
// the angle and the distance change together, so it follows a spiral too.
function drawTrack(context, record, view) {
  const { a, b, c, d, e, f, scale, w, h, opacity } = view, { marks, angles, factors, ex, ey, end } = record;
  const lane = record.lane || WRITTEN_CURVES.includes(record.layout) && laneOf(record.ring);
  if (lane) {
    const pen = lanePen(context, record, view, marks.find(mark => mark?.curved)?.arm ?? record.radius);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = opacity;
    context.strokeStyle = record.track;
    context.lineWidth = record.trackWidth * scale;
    context.lineJoin = 'round';
    pen.begin();
    lane.trace(pen, 0, lane.length);
    context.stroke();
    context.globalAlpha = 1;
    return;
  }
  const points = [];
  marks.forEach((mark, i) => { if (mark?.arm !== undefined && !mark.fixed) points.push([angles[i], mark.arm * factors[i]]); });
  if (!points.length) return;
  if (end) points.push([end.angle, end.closed ? points[0][1] : points.at(-1)[1]]);
  // Only what is on screen: the camera may be deep inside a long spiral.
  const zoom = Math.hypot(a, b) || 1e-9;
  const inverse = 1 / (a * d - b * c), ox = (c * f - d * e) * inverse, oy = (b * e - a * f) * inverse;
  const middle = Math.hypot(ox * ex, oy * ey), around = Math.hypot(w, h) / 2 / scale / zoom * Math.max(ex, ey) * 1.05;
  const near = middle - around, far = middle + around;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = opacity;
  context.strokeStyle = record.color;
  context.strokeStyle = record.track;
  context.lineWidth = record.trackWidth * scale;
  context.lineJoin = 'round';
  context.beginPath();
  let drawing = false;
  const to = (angle, arm) => {
    const u = arm / ex * Math.cos(angle), v = arm / ey * Math.sin(angle);
    const sx = w / 2 + (a * u + c * v + e) * scale, sy = h / 2 + (b * u + d * v + f) * scale;
    if (drawing) context.lineTo(sx, sy);
    else context.moveTo(sx, sy);
    drawing = true;
  };
  for (let i = 1; i < points.length; i++) {
    const [a0, r0] = points[i - 1], [a1, r1] = points[i];
    let t = 0, last = 1;
    if (r1 !== r0) {
      const enter = (near - r0) / (r1 - r0), leave = (far - r0) / (r1 - r0);
      t = Math.max(0, Math.min(enter, leave));
      last = Math.min(1, Math.max(enter, leave));
    } else if (r0 < near || r0 > far) last = -1;
    if (t >= last) { drawing = false; continue; }
    if (t > 0) drawing = false;
    // Steps short enough to leave a fifth of a pixel between chord and curve.
    // On a spiral the bend depends on how fast it opens, not only on how far it is.
    const sweep = Math.abs(a1 - a0), opening = sweep ? Math.abs(r1 - r0) / sweep : 0;
    // Turns closer than a pixel are not a line any more, and there may be thousands of them.
    if (sweep > 2 * Math.PI && opening * 2 * Math.PI * zoom * scale < 1) { drawing = false; continue; }
    for (;;) {
      to(a0 + (a1 - a0) * t, r0 + (r1 - r0) * t);
      if (t >= last) break;
      const bend = Math.hypot(r0 + (r1 - r0) * t, 2 * opening) * zoom * scale;
      t = sweep ? Math.min(last, t + Math.min(.35, Math.sqrt(1.6 / Math.max(bend, 1e-9))) / sweep) : last;
    }
    if (last < 1) drawing = false;
  }
  context.stroke();
  context.globalAlpha = 1;
}
