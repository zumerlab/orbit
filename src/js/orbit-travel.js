// o-travel: the marks of a timed lane go along its curve, and the lane keeps
// still. A lane is a list of pieces (lines, circular arcs and cubic curves), in
// units of the radius of its ring, with the center of the ring at 0, 0. Each
// piece knows its length, and a pen can draw a part of it on a canvas.
import { number } from './orbit-paths.js';
import { setLayoutProperty } from './orbit-layout.js';

const AWAY = 'data-orbit-away';
const TURN = 2 * Math.PI;
const SIZES = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
const PARAMETERS = ['o-layout', 'o-path', 'o-bezier', 'o-turns', 'o-path-ratio', 'o-exponent'];
const lanes = new WeakMap(); // ring → the lane it had, and what it was made of

function line(x, y, tx, ty) {
  const length = Math.hypot(tx - x, ty - y);
  const at = s => [x + (tx - x) * s / length, y + (ty - y) * s / length];
  return { length, at, trace: (pen, from, to) => pen.line(at(from), at(to)) };
}

// The length of a curve that has no formula for it: add up short chords.
function measured(point) {
  const steps = 128, lengths = new Float64Array(steps + 1);
  let last = point(0);
  for (let i = 1; i <= steps; i++) {
    const next = point(i / steps);
    lengths[i] = lengths[i - 1] + Math.hypot(next[0] - last[0], next[1] - last[1]);
    last = next;
  }
  const part = s => {
    let low = 0, high = steps;
    while (high - low > 1) {
      const middle = low + high >> 1;
      if (lengths[middle] <= s) low = middle; else high = middle;
    }
    return (low + Math.min(1, (s - lengths[low]) / (lengths[high] - lengths[low] || 1))) / steps;
  };
  return { length: lengths[steps], part };
}

function arc(cx, cy, radius, start, sweep) {
  const length = radius * Math.abs(sweep), angle = s => start + sweep * s / length;
  return { length, at: s => [cx + radius * Math.cos(angle(s)), cy + radius * Math.sin(angle(s))],
    trace: (pen, from, to) => pen.arc(cx, cy, radius, angle(from), angle(to)) };
}

// The cubic curve that follows an arc of the unit circle, up to a quarter of it.
function quarter(from, to) {
  const reach = 4 / 3 * Math.tan((to - from) / 4), [c, s, C, S] = [Math.cos(from), Math.sin(from), Math.cos(to), Math.sin(to)];
  return [[c, s], [c - reach * s, s + reach * c], [C + reach * S, S - reach * C], [C, S]];
}

const quarters = (from, to) => {
  const count = Math.max(1, Math.ceil(Math.abs(to - from) / (TURN / 8) - 1e-9)), step = (to - from) / count;
  return Array.from({ length: count }, (_, i) => quarter(from + step * i, from + step * (i + 1)));
};

function cubic(points) {
  // Three times the same t is the point at t. Mixed, they are the handles of a part of the curve.
  const mix = (a, b, c) => [0, 1].map(axis => {
    let row = points.map(point => point[axis]);
    for (const t of [a, b, c]) row = row.slice(1).map((value, i) => row[i] + (value - row[i]) * t);
    return row[0];
  });
  const { length, part } = measured(t => mix(t, t, t));
  return { length, at: s => { const t = part(s); return mix(t, t, t); },
    trace: (pen, from, to) => { const a = part(from), b = part(to); pen.curve(mix(a, a, a), mix(a, a, b), mix(a, b, b), mix(b, b, b)); } };
}

// From the ends of an arc, as SVG writes it, to its center (SVG 2, appendix B.2.4).
function arcBetween(x, y, [rx, ry, degrees, large, clockwise, tx, ty]) {
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  if (!rx || !ry) return [line(x, y, tx, ty)];
  if (x === tx && y === ty) return [];
  const tilt = degrees * Math.PI / 180, cos = Math.cos(tilt), sin = Math.sin(tilt);
  const dx = (x - tx) / 2, dy = (y - ty) / 2;
  const u = cos * dx + sin * dy, v = cos * dy - sin * dx;
  const grow = Math.sqrt(Math.max(1, (u / rx) ** 2 + (v / ry) ** 2));
  rx *= grow;
  ry *= grow;
  const far = (rx * v) ** 2 + (ry * u) ** 2;
  const side = (large === clockwise ? -1 : 1) * Math.sqrt(Math.max(0, (rx * ry) ** 2 / far - 1));
  const cu = side * rx * v / ry, cv = -side * ry * u / rx;
  const start = Math.atan2((v - cv) / ry, (u - cu) / rx), end = Math.atan2((-v - cv) / ry, (-u - cu) / rx);
  let sweep = (end - start) % TURN;
  if (clockwise && sweep < 0) sweep += TURN;
  if (!clockwise && sweep > 0) sweep -= TURN;
  const cx = cos * cu - sin * cv + (x + tx) / 2, cy = sin * cu + cos * cv + (y + ty) / 2;
  if (rx === ry) return [arc(cx, cy, rx, start + tilt, sweep)];
  return quarters(start, start + sweep).map(points => cubic(points.map(([u, v]) => [cx + rx * u * cos - ry * v * sin, cy + rx * u * sin + ry * v * cos])));
}

// SVG path data as commands with their numbers. An error ends the path there, as in SVG.
function commands(d) {
  const patterns = { letter: /[\s,]*([a-z])/iy, number: /[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/iy, flag: /[\s,]*([01])/y };
  const list = [];
  let place = 0, name = '';
  const take = kind => {
    const pattern = patterns[kind];
    pattern.lastIndex = place;
    const match = pattern.exec(d);
    if (match) place = pattern.lastIndex;
    return match?.[1];
  };
  for (;;) {
    const letter = take('letter');
    if (letter) name = letter;
    else if (!name || name.toLowerCase() === 'z') return list;
    const values = [];
    for (let i = 0; i < SIZES[name.toLowerCase()]; i++) {
      const value = take(name.toLowerCase() === 'a' && (i === 3 || i === 4) ? 'flag' : 'number');
      if (value === undefined) return list;
      values.push(Number(value));
    }
    list.push([name, values]);
    if (name === 'M') name = 'L';
    if (name === 'm') name = 'l';
  }
}

// Every command as a piece from the point before it, in the numbers of the path.
function* walk(d) {
  let x = 0, y = 0, x0 = 0, y0 = 0, hx = 0, hy = 0, last = '';
  for (const [name, values] of commands(d)) {
    const kind = name.toLowerCase(), own = name === kind;
    // Relative numbers, except the radii, the tilt and the flags of an arc.
    const v = own ? values.map((value, i) => kind === 'a' && i < 5 ? value : value + (kind === 'v' || (kind === 'a' ? i === 6 : kind !== 'h' && i % 2) ? y : x)) : values;
    const [tx, ty] = kind === 'z' ? [x0, y0] : kind === 'h' ? [v[0], y] : kind === 'v' ? [x, v[0]] : v.slice(-2);
    if (kind === 'm') [x0, y0] = [tx, ty];
    else if (kind === 'a') yield ['a', [x, y], [tx, ty], v];
    else if ('csqt'.includes(kind)) {
      // s and t mirror the handle of the curve before them.
      const mirrored = (kind === 's' ? /[cs]/ : /[qt]/).test(last) ? [2 * x - hx, 2 * y - hy] : [x, y];
      const first = kind === 's' || kind === 't' ? mirrored : [v[0], v[1]];
      const second = kind === 'c' ? [v[2], v[3]] : kind === 's' ? [v[0], v[1]] : first;
      [hx, hy] = second;
      const quadratic = kind === 'q' || kind === 't';
      const near = (point, end) => quadratic ? [end[0] + (point[0] - end[0]) * 2 / 3, end[1] + (point[1] - end[1]) * 2 / 3] : point;
      yield ['c', [x, y], [tx, ty], [[x, y], near(first, [x, y]), near(second, [tx, ty]), [tx, ty]]];
    } else yield ['l', [x, y], [tx, ty]];
    [x, y, last] = [tx, ty, kind];
  }
}

const build = ([kind, from, to, values]) => kind === 'a' ? arcBetween(...from, values) : [kind === 'c' ? cubic(values) : line(...from, ...to)];

function fromPath(d) {
  // The box of the curve fills the ring, as for marks that keep still.
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  const pieces = [...walk(d)];
  for (const { length, at } of pieces.flatMap(build)) {
    if (!length) continue;
    for (let i = 0, steps = 90; i <= steps; i++) {
      const [x, y] = at(length * i / steps);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  const scale = Math.max(right - left, bottom - top) / 2, cx = (left + right) / 2, cy = (top + bottom) / 2;
  if (!(scale > 0)) return null;
  const move = ([x, y]) => [(x - cx) / scale, (y - cy) / scale];
  return pieces.flatMap(([kind, from, to, values]) => build([kind, move(from), move(to),
    kind === 'c' ? values.map(move) : values && [values[0] / scale, values[1] / scale, values[2], values[3], values[4], ...move([values[5], values[6]])]]))
    .filter(piece => piece.length);
}

// A curve with a formula, as short lines.
function sampled(point, turns) {
  const steps = Math.max(48, Math.ceil(96 * turns)), pieces = [];
  let last = point(0);
  for (let i = 1; i <= steps; i++) {
    const next = point(i / steps);
    const piece = line(...last, ...next);
    if (piece.length) pieces.push(piece);
    last = next;
  }
  return pieces;
}

function make(ring, layout) {
  const polar = (angle, radius) => [radius * Math.sin(angle), -radius * Math.cos(angle)];
  if (layout === 'path' || layout === 'bezier') {
    const numbers = (ring.getAttribute('o-bezier') ?? '0 80 25 -120 75 200 100 0').trim().split(/[\s,]+/);
    const d = layout === 'path' ? ring.getAttribute('o-path')?.trim() || '' : `M${numbers.slice(0, 2)} C${numbers.slice(2)}`;
    return fromPath(d);
  }
  if (layout === 'spiral' || layout === 'logarithmic') {
    const turns = number(ring, 'o-turns', 2, 0, 100), log = layout === 'logarithmic';
    const start = log ? number(ring, 'o-path-ratio', .08, .001, 1) : number(ring, 'o-path-ratio', 0, 0, 1);
    return sampled(t => polar(TURN * turns * t, log ? start ** (1 - t) : start + (1 - start) * t), turns);
  }
  if (layout === 'superellipse') {
    const n = number(ring, 'o-exponent', 4, .5, 16);
    return sampled(t => polar(TURN * t, (Math.abs(Math.sin(TURN * t)) ** n + Math.abs(Math.cos(TURN * t)) ** n) ** (-1 / n)), 2);
  }
  return null;
}

// The place in a sorted list of the last value that is not after this one.
function before(list, value) {
  let low = 0, high = list.length - 1;
  while (high - low > 1) {
    const middle = low + high >> 1;
    if (list[middle] <= value) low = middle; else high = middle;
  }
  return low;
}

function laneFrom(pieces) {
  const starts = new Float64Array(pieces.length + 1);
  pieces.forEach((piece, i) => { starts[i + 1] = starts[i] + piece.length; });
  const length = starts[pieces.length];
  // Where the lane turns sharply, and both of its ends.
  const heading = ({ at, length }, from, to) => {
    const [x, y] = at(length * from), [u, v] = at(length * to);
    return Math.atan2(v - y, u - x);
  };
  const corners = [0];
  for (let i = 1; i < pieces.length; i++) {
    if (Math.cos(heading(pieces[i], 0, .01) - heading(pieces[i - 1], .99, 1)) < .8) corners.push(starts[i]);
  }
  corners.push(length);
  return {
    length, corners,
    at(s) {
      const i = before(starts, s);
      return pieces[i].at(Math.min(pieces[i].length, s - starts[i]));
    },
    /** How far the lane goes on from here without a corner, back to its start or on to its end. */
    straight(s, back) {
      const i = before(corners, s);
      return back ? s - corners[i] || s - corners[i - 1] : corners[i + 1] - s;
    },
    /** Draw the part between two distances with a pen. */
    trace(pen, from, to) {
      for (let i = before(starts, from); i < pieces.length && starts[i] < to; i++) {
        const a = Math.max(0, from - starts[i]), b = Math.min(pieces[i].length, to - starts[i]);
        // Nothing but a rounding error is not a piece.
        if (b - a > 1e-7) pieces[i].trace(pen, a, b);
      }
    },
  };
}

/** A full ring, from the top and clockwise. */
export const circle = () => laneFrom([arc(0, 0, 1, -TURN / 4, TURN)]);

/**
 * What draws a lane on a canvas that sees it through a matrix. The points go
 * to the canvas in its own pixels, so a line is as wide everywhere.
 */
export function penFor(context, { a, b, c, d, e, f }) {
  const to = ([x, y]) => [a * x + c * y + e, b * x + d * y + f];
  const scale = Math.hypot(a, b), side = Math.sign(a * d - b * c), turn = Math.atan2(b, a);
  // A circle stays a circle when both axes grow the same and keep their angle.
  const round = Math.hypot(c + side * b, d - side * a) < 1e-6 * scale;
  let x = NaN, y = NaN;
  const start = ([u, v]) => { if (!(Math.abs(u - x) + Math.abs(v - y) < .01)) context.moveTo(u, v); };
  const pen = {
    /** Where a point of the lane is on the canvas. */
    at: to,
    /** A new line, from wherever the next piece starts. */
    begin() { context.beginPath(); x = y = NaN; },
    line(from, end) { start(to(from)); [x, y] = to(end); context.lineTo(x, y); },
    curve(from, one, two, end) { start(to(from)); [x, y] = to(end); context.bezierCurveTo(...to(one), ...to(two), x, y); },
    arc(cx, cy, radius, from, end) {
      if (!round) {
        for (const points of quarters(from, end)) pen.curve(...points.map(([u, v]) => [cx + radius * u, cy + radius * v]));
        return;
      }
      // Without a move first, WebKit strokes a single arc four times faster.
      const [u, v] = to([cx + radius * Math.cos(from), cy + radius * Math.sin(from)]);
      if (x === x) start([u, v]);
      [x, y] = to([cx + radius * Math.cos(end), cy + radius * Math.sin(end)]);
      context.arc(...to([cx, cy]), radius * scale, turn + side * from, turn + side * end, (end < from) !== (side < 0));
    },
  };
  return pen;
}

/** The curve of a ring, or null when what it has written is not one. */
export function laneOf(ring) {
  const key = JSON.stringify(PARAMETERS.map(name => ring.getAttribute(name)));
  const known = lanes.get(ring);
  if (known?.key === key) return known.lane;
  const pieces = make(ring, ring.getAttribute('o-layout'));
  const lane = pieces?.length ? laneFrom(pieces) : null;
  lanes.set(ring, { key, lane });
  return lane;
}

const LANES = ['path', 'bezier', 'spiral', 'logarithmic', 'superellipse'];

/** Do the marks of this ring go along it? They need a curve, and a clock to take them. */
export const travels = ring => ring.hasAttribute('o-travel') && ring.matches('[o-period], [o-sync]') &&
  LANES.includes(ring.getAttribute('o-layout'));

/** Do they leave at its end, instead of starting again? */
export const leaves = ring => ring.getAttribute('o-travel')?.trim().toLowerCase() === 'once';

/** Where marks start: at their o-at, or with the same distance from each one to the next. */
export const starts = (marks, places) => marks.map((_, i) => places[i] ?? i / marks.length);

/** The part of the lane that a mark is at, or null while it is not on it. */
export function along(start, turns, once) {
  const t = start + turns;
  return once ? t >= 0 && t <= 1 ? t : null : t - Math.floor(t);
}

/** Angle in degrees from the top and distance from the center, as _paths.scss reads them. */
export function polarAt(lane, t) {
  const [x, y] = lane.at(t * lane.length);
  return [Math.atan2(x, -y) * 180 / Math.PI, Math.hypot(x, y)];
}

/** Put the marks of a lane in HTML where its clock says. */
export function travel(state, ring, turns) {
  const record = state.paths?.get(ring);
  if (!record?.lane) return;
  const once = leaves(ring);
  record.marks.forEach((mark, i) => {
    const t = along(record.positions[i], turns, once);
    if ((t === null) !== mark.hasAttribute(AWAY)) mark.toggleAttribute(AWAY);
    if (t === null) return;
    const [angle, radius] = polarAt(record.lane, t);
    setLayoutProperty(mark, '--o-layout-travel-angle', `${angle}deg`);
    setLayoutProperty(mark, '--o-layout-travel-radius', radius);
  });
}

/** This mark keeps still from now on. */
export function settleDown(mark) {
  if (mark.hasAttribute(AWAY)) mark.removeAttribute(AWAY);
  for (const key of ['--o-layout-travel-angle', '--o-layout-travel-radius']) mark.style.removeProperty(key);
}
