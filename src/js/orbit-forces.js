import { HIDDEN, warnOnce } from './orbit-dom.js';
import { setLayoutProperty } from './orbit-layout.js';

// Distances are fractions of the ring radius. A fixed time step makes the
// equilibrium independent of the frame rate and of reduced-motion settings.
const MAX_STEPS = 144;
const LIMIT = 128;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function parameter(element, name, min = 0) {
  const raw = element.getAttribute(name);
  const value = Number(raw);
  if (!raw?.trim() || !Number.isFinite(value)) return 1;
  return Math.min(20, Math.max(min, value));
}

function contain(node) {
  const limit = Math.max(0, 1 - node.radius);
  const d2 = node.x * node.x + node.y * node.y;
  if (d2 <= limit * limit) return;
  const distance = Math.sqrt(d2);
  node.x *= limit / distance;
  node.y *= limit / distance;
}

function body(el, index, count, diameter, previous) {
  const style = el.ownerDocument.defaultView.getComputedStyle(el);
  const radius = Math.max(parseFloat(style.width), parseFloat(style.height)) / diameter || 0;
  const mass = parameter(el, 'o-mass', .1);
  const pin = el.getAttribute('o-pin');
  const point = pin?.trim().split(/[\s,]+/).map(Number);
  const angle = index * GOLDEN_ANGLE;
  const r = .8 * Math.sqrt((index + .5) / count);
  const start = pin !== null && point.length === 2 && point.every(Number.isFinite)
    ? { x: point[0], y: point[1] } : pin === null && previous;
  const node = {
    el, radius, mass, pin, inverse: pin === null ? 1 / mass : 0,
    x: start ? start.x : r * Math.sin(angle), y: start ? start.y : -r * Math.cos(angle),
    vx: 0, vy: 0,
  };
  contain(node);
  return node;
}

// Pairwise repulsion, plus a spring for each declared attraction. The same
// impulse moves light bodies farther. A pinned body has zero inverse mass.
function interact(a, b, repel) {
  const x = a.x - b.x, y = a.y - b.y;
  const d2 = x * x + y * y + .01;
  let force = repel / (d2 * Math.sqrt(d2));
  if (a.target === b) force -= .016 * Math.sqrt(b.mass);
  if (b.target === a) force -= .016 * Math.sqrt(a.mass);
  a.vx += x * force * a.inverse;
  a.vy += y * force * a.inverse;
  b.vx -= x * force * b.inverse;
  b.vy -= y * force * b.inverse;
}

function separate(a, b) {
  const inverse = a.inverse + b.inverse;
  const gap = a.radius + b.radius + .008;
  let x = a.x - b.x, y = a.y - b.y;
  const d2 = x * x + y * y;
  if (!inverse || d2 >= gap * gap) return;
  const distance = Math.sqrt(d2);
  if (distance === 0) x = 1;
  const correction = (gap - distance) / ((distance || 1) * inverse);
  a.x += x * correction * a.inverse;
  a.y += y * correction * a.inverse;
  b.x -= x * correction * b.inverse;
  b.y -= y * correction * b.inverse;
}

function advance(sim) {
  const { nodes, gravity, repel } = sim;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    for (let j = 0; j < i; j++) interact(a, nodes[j], repel);
  }
  for (const a of nodes) {
    a.oldX = a.x;
    a.oldY = a.y;
    if (!a.inverse) continue;
    a.vx -= gravity * a.x;
    a.vy -= gravity * a.y;
    const damping = Math.min(.74, .07 / (Math.hypot(a.vx, a.vy) || 1));
    a.x += a.vx * damping;
    a.y += a.vy * damping;
  }
  // Project the new positions onto the contact and boundary constraints.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = 0; j < i; j++) separate(nodes[i], nodes[j]);
    }
    for (const node of nodes) contain(node);
  }
  let speed = 0;
  for (const a of nodes) {
    a.vx = a.x - a.oldX;
    a.vy = a.y - a.oldY;
    speed = Math.max(speed, Math.abs(a.vx), Math.abs(a.vy));
  }
  sim.steps++;
  return sim.steps < MAX_STEPS && speed > .00015;
}

function place(el, x, y) {
  setLayoutProperty(el, '--o-layout-force-x', x.toFixed(6));
  setLayoutProperty(el, '--o-layout-force-y', y.toFixed(6));
}

function release(sim, view, keep) {
  if (sim.frame) view.cancelAnimationFrame(sim.frame);
  for (const { el } of sim.nodes) {
    if (keep?.has(el) || (el.parentElement !== sim.ring && el.parentElement?.getAttribute('o-layout') === 'force')) continue;
    el.style.removeProperty('--o-layout-force-x');
    el.style.removeProperty('--o-layout-force-y');
  }
}

function simulate(state, ring, elements, old) {
  const style = state.view.getComputedStyle(ring);
  const diameter = Math.min(parseFloat(style.width), parseFloat(style.height));
  const previous = new Map(old?.nodes.map(node => [node.el, node]));
  const nodes = elements.map((el, i) => body(el, i, elements.length, diameter, previous.get(el)));
  const byId = new Map(nodes.filter(n => n.el.id).map(n => [n.el.id, n]));
  for (const node of nodes) node.target = byId.get(node.el.getAttribute('o-attract'));
  const gravity = .012 * parameter(ring, 'o-gravity');
  const repel = .004 * parameter(ring, 'o-repel') / nodes.length;
  // A scan elsewhere on the page must not reheat a settled system.
  if (old && old.gravity === gravity && old.repel === repel && nodes.length === old.nodes.length &&
      nodes.every((node, i) => {
        const before = old.nodes[i];
        return before.el === node.el && before.mass === node.mass && before.pin === node.pin &&
          before.radius === node.radius && before.target?.el === node.target?.el;
      })) {
    // A system at rest writes nothing more. Give its places back to an
    // element that something outside took them from.
    if (!old.frame) for (const { el, x, y } of old.nodes) place(el, x, y);
    return old;
  }
  if (old) release(old, state.view, new Set(elements));
  const sim = { ring, nodes, gravity, repel, steps: 0, frame: 0 };
  const reduced = state.view.matchMedia('(prefers-reduced-motion: reduce)');
  function run(timestamp) {
    sim.frame = 0;
    if (!ring.isConnected || state.disposed || ring.getAttribute('o-layout') !== 'force') return;
    const batch = reduced.matches || state.doc.hidden ? MAX_STEPS : 3;
    let moving;
    for (let i = 0; i < batch; i++) {
      moving = advance(sim);
      if (!moving) break;
    }
    for (const { el, x, y } of nodes) place(el, x, y);
    // The scheduler draws links after the first synchronous batch.
    if (timestamp !== undefined) state.onTime?.();
    if (moving) sim.frame = state.view.requestAnimationFrame(run);
  }
  run();
  return sim;
}

export function updateForces(state, rings) {
  const systems = state.forces ||= new Map();
  for (const [ring, sim] of systems) {
    if (state.rings.has(ring) && ring.getAttribute('o-layout') === 'force') continue;
    release(sim, state.view);
    systems.delete(ring);
  }
  for (const ring of rings) {
    if (ring.getAttribute('o-layout') !== 'force') continue;
    // The center and the value marker keep their own place, as on a curve.
    const elements = [...ring.querySelectorAll(`:scope > .satellite:not(.at-center, .at-value, ${HIDDEN})`)];
    const old = systems.get(ring);
    if (elements.length > LIMIT) warnOnce(ring, 'force-count', `Force layout supports up to ${LIMIT} satellites. Using radial positions.`);
    if (!elements.length || elements.length > LIMIT || !ring.clientWidth || !ring.clientHeight) {
      if (old) release(old, state.view);
      systems.delete(ring);
      continue;
    }
    systems.set(ring, simulate(state, ring, elements, old));
  }
}

export function disposeForces(state) {
  for (const sim of state.forces?.values() || []) release(sim, state.view);
  state.forces?.clear();
}
