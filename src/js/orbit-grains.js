// <o-arc o-grain="coffee">: the band is full of grains, and they belong to a
// name. When the arcs of that name change, or others take their place, the
// same grains go to where they are now.
//
// An arc keeps drawing its band. This only fills it, on a canvas over the
// universe, with the shape that the arc has.
import { press, stampFor } from './orbit-dots.js';
import { cssNumber } from './orbit-layout.js';

const TURN = 2 * Math.PI;
const RADIANS = Math.PI / 180;
const ARCS = 'o-arc[o-grain]';
const POINTER = ['pointerover', 'pointerout', 'focusin', 'focusout'];

const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
const soft = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3;
const wrap = angle => angle - TURN * Math.floor(angle / TURN);
// The same numbers every time, so a page looks the same when it loads again.
const noise = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

// A CSS color as bytes and an alpha from 0 to 1.
function rgba(state, color) {
  const { ink, inks } = state.grains;
  if (!inks.has(color)) {
    ink.clearRect(0, 0, 1, 1);
    ink.fillStyle = color;
    ink.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ink.getImageData(0, 0, 1, 1).data;
    inks.set(color, [r, g, b, a / 255]);
  }
  return inks.get(color);
}

function open(state, box) {
  const { doc } = state, canvas = doc.createElement('canvas');
  for (const name of ['data-orbit-canvas', 'data-orbit-measure']) canvas.setAttribute(name, '');
  canvas.setAttribute('aria-hidden', 'true');
  box.append(canvas);
  const surface = { box, canvas, context: canvas.getContext('2d'), pools: new Map(), arcs: new Map(), stamps: new Map() };
  // Any rule of the page can color an arc under the pointer: read it again.
  surface.listen = () => state.view.queueMicrotask(() => { if (shade(state, surface)) run(state, surface); });
  for (const type of POINTER) box.addEventListener(type, surface.listen);
  state.resize.observe(box);
  return surface;
}

function close(state, surface) {
  for (const type of POINTER) surface.box.removeEventListener(type, surface.listen);
  state.view.cancelAnimationFrame(surface.frame);
  surface.canvas.remove();
}

export function disposeGrains(state) {
  if (!state.grains) return;
  for (const surface of state.grains.surfaces.values()) close(state, surface);
  state.grains = null;
}

/** After a layout: send the grains to where their arcs are. */
export function updateGrains(state) {
  const arcs = [...state.visuals].filter(arc => arc.matches(ARCS));
  if (!arcs.length && !state.grains) return;
  state.grains ??= { surfaces: new Map(), inks: new Map(),
    ink: Object.assign(state.doc.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }) };
  const { surfaces } = state.grains, boxes = new Map();
  for (const arc of arcs) {
    const box = arc.closest('.bigbang');
    if (box) boxes.set(box, [...boxes.get(box) || [], arc]);
  }
  for (const [box, surface] of surfaces) if (!boxes.has(box)) {
    close(state, surface);
    surfaces.delete(box);
  }
  for (const [box, own] of boxes) {
    if (!surfaces.has(box)) surfaces.set(box, open(state, box));
    gather(state, surfaces.get(box), own);
  }
}

// Where an arc is in its universe, in halves of its shorter side, so a new
// size of the page moves nothing.
function readArc(state, surface, arc) {
  const band = arc._band, { ring, view } = { ring: arc.parentElement, view: state.view };
  if (!band?.d || !arc.getClientRects().length || !(band.radius > 0)) return null;
  const style = view.getComputedStyle(arc), outer = surface.rect, own = ring.getBoundingClientRect();
  const unit = band.radius / 50 / surface.unit, read = (name, fallback, type) => cssNumber(arc, style.getPropertyValue(name), fallback, type);
  const level = Math.max(0, Math.min(1, Number(arc.getAttribute('o-level') ?? 1)));
  const known = {
    arc, ring, d: band.d, unit, turn: style.rotate === 'none' ? 0 : cssNumber(arc, style.rotate, 0, 'angle') * RADIANS, sweep: band.angle * RADIANS,
    inner: Math.max(0, band.middle - band.half), outer: band.middle + band.half,
    x: (own.left + own.width / 2 - outer.left - outer.width / 2) / surface.unit, y: (own.top + own.height / 2 - outer.top - outer.height / 2) / surface.unit,
    swirl: read('--o-grain-swirl', 0, 'angle') * RADIANS, density: read('--o-grain-density', 1), color: style.color,
  };
  known.outer = known.inner + (known.outer - known.inner) * level;
  known.weight = known.sweep * (known.outer ** 2 - known.inner ** 2) * unit ** 2 * known.density;
  known.key = [known.d, level, unit.toFixed(4), known.turn.toFixed(4), known.x.toFixed(3), known.y.toFixed(3), known.density].join();
  return known;
}

function gather(state, surface, arcs) {
  const { box, canvas } = surface, style = state.view.getComputedStyle(box);
  const { clientWidth: width, clientHeight: height } = box;
  surface.rect = box.getBoundingClientRect();
  surface.unit = Math.min(width, height) / 2 || 1;
  surface.scale = Math.min(2, state.view.devicePixelRatio || 1);
  const w = Math.round(width * surface.scale), h = Math.round(height * surface.scale);
  if (canvas.width !== w || canvas.height !== h || !surface.image) {
    canvas.width = w;
    canvas.height = h;
    Object.assign(canvas.style, { width: width + 'px', height: height + 'px' });
    surface.image = w && h ? surface.context.createImageData(w, h) : null;
    surface.pixels = surface.image && new Uint32Array(surface.image.data.buffer);
    surface.stamps.clear();
  }
  const total = cssNumber(box, style.getPropertyValue('--o-grains'), 6000);
  surface.size = cssNumber(box, style.getPropertyValue('--o-grain-size'), 1.3, 'length');
  const names = new Map();
  for (const arc of arcs) {
    const found = readArc(state, surface, arc);
    const name = arc.getAttribute('o-grain').trim();
    if (found) names.set(name, [...names.get(name) || [], found]);
  }
  for (const [name, found] of names) {
    let pool = surface.pools.get(name);
    if (!pool) {
      // As many as fit its share of a full turn, the first time it shows.
      const count = Math.round(total * found.reduce((sum, { sweep }) => sum + sweep, 0) / TURN);
      surface.pools.set(name, pool = { count, key: '', fresh: true });
      for (const list of ['a0', 'a1', 'r0', 'r1', 'x0', 'x1', 'y0', 'y1', 'l0', 'l1', 'wait', 'whole', 'red', 'green', 'blue', 'light']) pool[list] = new Float32Array(count);
      pool.home = new Array(count).fill(null);
    }
    const key = found.map(({ key }) => key).join(';');
    if (key !== pool.key) send(state, surface, pool, found);
    pool.key = key;
  }
  // A name without arcs keeps its grains where they were, out of sight.
  for (const [name, pool] of surface.pools) if (!names.has(name) && pool.key) {
    pool.key = '';
    pool.home.fill(null);
  }
  shade(state, surface);
  run(state, surface);
}

// Points spread evenly over the band, kept when they are inside its shape.
function sample(state, { d, sweep, inner, outer }, count) {
  const { ink } = state.grains, shape = new Path2D(d), points = [], loose = .5 / Math.sqrt(count || 1), long = (inner + outer) / 2 * sweep / (outer - inner || 1);
  const add = (a, r) => {
    if (ink.isPointInPath(shape, 50 + r * Math.sin(a), 50 - r * Math.cos(a))) points.push([a, r, (r - inner) / (outer - inner || 1)]);
  };
  // One of eight goes to the rim, so the edge of the shape is clear.
  for (let i = 0, rim = Math.round(count / 8); points.length < rim && i < rim * 4 + 50; i++) {
    add((.5 + i * .6180339887) % 1 * sweep, outer - .15 - (outer - inner) * .06 * noise(i) ** 2);
  }
  for (let i = 0; points.length < count && i < count * 8 + 200; i++) {
    // Even, but not in rows: each one moves up to half the way to the next.
    const u = (.5 + i * .7548776662 + loose * (noise(i + .3) - .5) * 2.4 / Math.sqrt(long) + 1) % 1, v = (.5 + i * .569840291 + loose * (noise(i + .7) - .5) * 2.4 * Math.sqrt(long) + 1) % 1;
    add(u * sweep, Math.sqrt(inner ** 2 + (outer ** 2 - inner ** 2) * v));
  }
  return points;
}

// Where grain i is now: angle, radius, center, light and how far along it is.
// Together they turn like one body, and find their own place at the end.
const spot = new Float64Array(6);
function now(pool, i, time) {
  const t = (time - pool.start - pool.wait[i]) / pool.span, turn = ease(t), way = ease(t * 1.12), own = ease((t - .3) / .7), whole = pool.whole[i];
  spot[0] = pool.a0[i] + whole * turn + (pool.a1[i] - pool.a0[i] - whole) * own;
  spot[1] = pool.r0[i] + (pool.r1[i] - pool.r0[i]) * way;
  spot[2] = pool.x0[i] + (pool.x1[i] - pool.x0[i]) * way;
  spot[3] = pool.y0[i] + (pool.y1[i] - pool.y0[i]) * way;
  spot[4] = pool.l0[i] + (pool.l1[i] - pool.l0[i]) * soft(t);
  spot[5] = t;
}

function send(state, surface, pool, arcs) {
  const { count } = pool, time = state.view.performance.now(), still = state.view.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // Freeze them where they are, with the color they have.
  if (!pool.fresh) for (let i = 0; i < count; i++) {
    now(pool, i, time);
    tint(pool, i, spot[5]);
    ['a0', 'r0', 'x0', 'y0', 'l0'].forEach((list, k) => { pool[list][i] = spot[k]; });
    ['red', 'green', 'blue', 'light'].forEach((list, k) => { pool[list][i] = tone[k]; });
  }
  // The outer rings take the grains that are further out.
  const rings = [...new Set(arcs.map(({ ring }) => ring))].map(ring => arcs.filter(arc => arc.ring === ring).sort((a, b) => a.turn - b.turn))
    .sort((a, b) => b[0].outer * b[0].unit - a[0].outer * a[0].unit);
  const whole = arcs.reduce((sum, { weight }) => sum + weight, 0) || 1;
  const free = Array.from({ length: count }, (_, i) => i);
  if (!pool.fresh) free.sort((i, j) => pool.r0[j] - pool.r0[i]);
  const before = pool.rings || new Map(), came = pool.home.map(arc => arc?.parentElement);
  let taken = 0, carried = 0;
  for (const ring of rings) {
    const weight = ring.reduce((sum, arc) => sum + arc.weight, 0), [first] = ring;
    carried += weight;
    const end = ring === rings.at(-1) ? count : Math.round(count * carried / whole), group = free.slice(taken, end);
    taken = end;
    let places = [], part = 0;
    for (const arc of ring) {
      const done = Math.round(group.length * part / weight);
      part += arc.weight;
      // Keep them in one turn, from the first arc on.
      const turn = arc.turn < first.turn ? arc.turn + TURN : arc.turn;
      for (const [a, r, depth] of sample(state, arc, Math.round(group.length * part / weight) - done)) places.push([turn + a, r * arc.unit, depth, arc]);
    }
    // The ones that come from different rings travel apart: the outer ones stay outside.
    places.sort((a, b) => b[1] - a[1]);
    for (const from of new Set(group.map(i => came[i]))) {
      const some = group.filter(i => came[i] === from), spots = places.slice(0, some.length).sort((a, b) => a[0] - b[0]);
      places = places.slice(some.length);
      if (spots.length) travel(pool, some, spots, first.swirl || -(before.get(from) || 0), !!first.swirl);
      for (const i of some.splice(spots.length)) pool.home[i] = null;
    }
  }
  pool.rings = new Map(rings.map(([{ ring, swirl }]) => [ring, swirl]));
  // Without a color of their own they take the one of the arc at once.
  if (pool.fresh) pool.light.fill(-1);
  pool.start = still ? -1e6 : time;
  pool.span = pool.fresh ? 560 : 900;
  pool.fresh = false;
}

// They keep their order around the center, and all of them go the same way.
function travel(pool, grains, spots, swirl, inward) {
  const mean = list => list.reduce((sum, value) => sum + value, 0) / (list.length || 1);
  if (!pool.fresh) grains.sort((i, j) => pool.a0[i] - pool.a0[j]);
  const apart = pool.fresh ? 0 : mean(spots.map(([a]) => a)) - mean(grains.map(i => pool.a0[i]));
  const turns = Math.round((swirl - apart) / TURN) * TURN;
  grains.slice(0, spots.length).forEach((i, k) => {
    const [a, r, depth, { x, y, arc }] = spots[k], chance = noise(i);
    pool.a1[i] = a + (pool.fresh ? 0 : turns);
    pool.whole[i] = pool.fresh ? 0 : apart + turns;
    pool.r1[i] = r;
    pool.x1[i] = x;
    pool.y1[i] = y;
    pool.l1[i] = .42 + .58 * depth ** 4 + .3 * noise(i + 7);
    pool.home[i] = arc;
    if (pool.fresh) {
      // They come in around the ring, from inside.
      pool.a0[i] = a - .9 - .5 * chance;
      pool.r0[i] = r * .5;
      pool.x0[i] = x;
      pool.y0[i] = y;
      pool.l0[i] = 0;
      pool.wait[i] = 620 * wrap(a) / TURN + 120 * chance;
    } else pool.wait[i] = (inward ? 220 * (1 - depth) : swirl ? 160 * depth : 60) + 110 * chance;
  });
}

// The color a grain had, on its way to the one of its arc.
const tone = new Float64Array(4);
function tint(pool, i, t) {
  const goal = pool.home[i] && pool.colors?.get(pool.home[i])?.now, part = !goal ? 0 : pool.light[i] < 0 ? 1 : soft(t * 1.6);
  tone[0] = pool.red[i];
  tone[1] = pool.green[i];
  tone[2] = pool.blue[i];
  tone[3] = Math.max(0, pool.light[i]);
  if (part) for (let k = 0; k < 4; k++) tone[k] = part >= 1 ? goal[k] : tone[k] + (goal[k] - tone[k]) * part;
}

// The color of an arc is the color of its text. It eases to a new one.
function shade(state, surface) {
  let changed = false;
  for (const pool of surface.pools.values()) pool.colors = surface.arcs;
  for (const arc of surface.box.querySelectorAll(ARCS)) {
    const goal = rgba(state, state.view.getComputedStyle(arc).color), known = surface.arcs.get(arc);
    if (!known) surface.arcs.set(arc, { now: goal, goal });
    else if (known.goal !== goal) {
      known.goal = goal;
      changed = true;
    }
  }
  for (const arc of surface.arcs.keys()) if (!arc.isConnected) surface.arcs.delete(arc);
  return changed;
}

function run(state, surface) {
  if (surface.frame) return;
  const step = () => {
    surface.frame = 0;
    if (!state.disposed && surface.canvas.isConnected && paint(state, surface)) surface.frame = state.view.requestAnimationFrame(step);
    else surface.time = 0;
  };
  surface.frame = state.view.requestAnimationFrame(step);
}

/** Paint every grain. True while something still moves. */
function paint(state, surface) {
  const { pixels, image, canvas, context, unit, scale, stamps } = surface;
  if (!pixels) return false;
  const time = state.view.performance.now(), passed = Math.min(50, time - (surface.time || time - 16));
  surface.time = time;
  let moving = false;
  for (const color of surface.arcs.values()) if (color.now !== color.goal) {
    const part = 1 - Math.exp(-passed / 70), next = color.now.map((value, k) => value + (color.goal[k] - value) * part);
    color.now = next.every((value, k) => Math.abs(value - color.goal[k]) < (k === 3 ? .005 : .6)) ? color.goal : next;
    moving = true;
  }
  const { width: w, height: h } = canvas, radius = surface.size / 2 * scale, size = unit * scale;
  if (!stamps.has(radius)) stamps.set(radius, stampFor(radius, w));
  const stamp = stamps.get(radius);
  pixels.fill(0);
  for (const pool of surface.pools.values()) {
    if (!pool.key) continue;
    let left = false;
    for (let i = 0; i < pool.count; i++) {
      if (!pool.home[i]) continue;
      now(pool, i, time);
      if (spot[5] < 1) left = true;
      tint(pool, i, spot[5]);
      const alpha = Math.min(1, spot[4]) * tone[3];
      if (alpha < .01) continue;
      press(pixels, w, h, stamp, w / 2 + (spot[2] + spot[1] * Math.sin(spot[0])) * size, h / 2 + (spot[3] - spot[1] * Math.cos(spot[0])) * size, tone[0] | tone[1] << 8 | tone[2] << 16, alpha);
    }
    if (left) moving = true;
  }
  context.putImageData(image, 0, 0);
  return moving;
}
