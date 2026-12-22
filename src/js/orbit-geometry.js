import { paintedPlace, paintedPosition } from './orbit-render.js';

function polar(x, y) {
  const radius = Math.hypot(x, y);
  const angle = radius === 0 ? 0 : (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
  return { angle, radius, x, y };
}

function probeFor(doc, transform) {
  const probe = doc.createElement('span');
  probe.setAttribute('data-orbit-measure', '');
  probe.style.cssText = `all:initial!important;position:absolute!important;left:50%!important;top:50%!important;
    width:0!important;height:0!important;visibility:hidden!important;pointer-events:none!important;
    transform:${transform}!important`;
  return probe;
}

// Some engines include CSS zoom in computed translations. Check once per
// document, only when reading a mark in a zoomed layout.
const zoomedMatrices = new WeakMap();
function translationScale(mark, view) {
  const zoom = mark.currentCSSZoom;
  if (!zoom || zoom === 1) return 1;
  const doc = mark.ownerDocument;
  if (!zoomedMatrices.has(doc)) {
    const probe = probeFor(doc, 'translateX(1px)');
    mark.append(probe);
    try {
      const matrix = new view.DOMMatrixReadOnly(view.getComputedStyle(probe).transform);
      zoomedMatrices.set(doc, matrix.m41 !== 1);
    } finally {
      probe.remove();
    }
  }
  return zoomedMatrices.get(doc) ? zoom : 1;
}

// Orbit centers the untransformed mark on its ring. Its own translation
// therefore gives local XYZ, before ancestor tilt, camera and perspective.
export function position(mark) {
  const view = mark?.ownerDocument?.defaultView;
  if (!view || !mark.isConnected || !mark.matches('.satellite, .vector, [data-orbit-point]')) return null;
  // A painted ring is out of the layout: its record knows where its marks are.
  const painted = paintedPosition(mark, true);
  if (painted) return { ...polar(painted.x, painted.y), z: 0 };
  const transform = view.getComputedStyle(mark).transform;
  if (!transform || transform === 'none') return null;
  let matrix = new view.DOMMatrixReadOnly(transform);
  const scene = mark.parentElement;
  if (scene?.hasAttribute('data-orbit-scene')) {
    // Compact scenes compose the camera directly onto each point. Undo
    // that prefix so the public coordinates stay local, even mid-flight.
    const probe = probeFor(mark.ownerDocument, 'var(--o-view)');
    try {
      scene.append(probe);
      const camera = new view.DOMMatrixReadOnly(view.getComputedStyle(probe).transform);
      matrix = camera.inverse().multiply(matrix);
    } finally { probe.remove(); }
  }
  const { m41: x, m42: y, m43: z } = matrix;
  const scale = translationScale(mark, view);
  return { ...polar(x / scale, y / scale), z: z / scale };
}

/** The radius of orbit-12 in a gravity spot, or the radius of a scene, in its own CSS pixels. */
export function reachOf(space) {
  const radius = space.hasAttribute('data-orbit-scene') ? 'var(--o-scene-radius, 40cqmin)'
    : 'calc(var(--o-force, 100cqmin) * var(--o-force-ratio, 1) / 2)';
  const probe = probeFor(space.ownerDocument, `translateX(${radius})`);
  try {
    space.append(probe);
    const { transform } = space.ownerDocument.defaultView.getComputedStyle(probe);
    return new DOMMatrixReadOnly(transform === 'none' ? '' : transform).m41;
  } finally { probe.remove(); }
}

const AXIS = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };

// What an element does to its own box: translate, rotate, scale and transform,
// in the order CSS applies them. Computed values are in px and deg.
export function matrixOf(element) {
  const { translate, rotate, scale, transform } = element.ownerDocument.defaultView.getComputedStyle(element);
  const matrix = new DOMMatrix(transform === 'none' ? '' : transform);
  if ((!scale || scale === 'none') && (!rotate || rotate === 'none') && (!translate || translate === 'none')) return matrix;
  const before = new DOMMatrix();
  if (translate && translate !== 'none') before.translateSelf(...translate.split(' ').map(parseFloat));
  if (rotate && rotate !== 'none') {
    const parts = rotate.split(' ');
    const axis = parts.length === 1 ? AXIS.z : AXIS[parts[0]] || parts.slice(0, 3).map(Number);
    before.rotateAxisAngleSelf(...axis, parseFloat(parts.at(-1)));
  }
  if (scale && scale !== 'none') {
    const [x, y = x, z = 1] = scale.split(' ').map(Number);
    before.scaleSelf(x, y, z);
  }
  return before.multiplySelf(matrix);
}

// Every box from a mark up to its universe is centered in the one that holds
// it, so their matrices alone place the mark in the space of the universe.
export function placeIn(mark, space) {
  // The camera looks at the place of a painted mark: what its transform adds may not grow with the zoom.
  const painted = paintedPlace(mark);
  let point = painted ? painted.point : position(mark), element = painted ? painted.space : mark.parentElement;
  if (!point) return point;
  for (; element && element !== space; element = element.parentElement) {
    point = matrixOf(element).transformPoint(point);
  }
  return point;
}

/** Screen space by default. Local space follows a tilted or scaled ring. */
export function pointer(element, event, options) {
  if (options?.space === 'local') return plane(element, options.z)?.pointer(event) ?? null;
  const box = element.getBoundingClientRect();
  return polar(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height / 2));
}

export function project(element, { x, y, z = 0 }) {
  return plane(element, z)?.project({ x, y }) ?? null;
}

// Read a square on the plane in one layout. The browser composes all ancestor
// transforms, perspective origins, zoom, flattening and scroll offsets for us.
function measure(element, z, half) {
  const doc = element.ownerDocument;
  const style = doc.defaultView.getComputedStyle(element);
  const dx = (parseFloat(style.borderRightWidth) - parseFloat(style.borderLeftWidth)) / 2;
  const dy = (parseFloat(style.borderBottomWidth) - parseFloat(style.borderTopWidth)) / 2;
  const prefix = element.hasAttribute('data-orbit-scene') ? 'var(--o-view) ' : '';
  const probes = [[-half, -half], [half, -half], [-half, half], [half, half]].map(([x, y]) =>
    probeFor(doc, `${prefix}translate3d(${x + dx}px,${y + dy}px,${z}px)`));
  try {
    element.append(...probes);
    if (probes[0].offsetParent !== element) return null;
    return probes.map(probe => probe.getBoundingClientRect());
  } finally {
    for (const probe of probes) probe.remove();
  }
}

const difference = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const cross = (a, b) => a.x * b.y - a.y * b.x;

/** Capture an immutable mapping for a batch of points, without retaining the element. */
export function plane(element, z = 0) {
  if (!element?.isConnected || !element.ownerDocument?.defaultView || !Number.isFinite(z)) return null;
  const half = Math.max(32, Math.min(element.clientWidth, element.clientHeight) * 0.45);
  const corners = measure(element, z, half);
  if (!corners) return null;
  return mapping(...corners, half);
}

// Express the far corner as a * right + b * down in the near corner's basis.
// For a parallelogram a = b = 1. Otherwise the homogeneous divisor varies
// linearly over the square, with one coefficient per axis.
function mapping(origin, east, south, far, half) {
  const right = difference(east, origin);
  const down = difference(south, origin);
  const diagonal = difference(far, origin);
  const area = cross(right, down);
  // Edge-on planes can retain a fraction of a pixel from DOMRect rounding.
  if (Math.abs(area) <= 0.04 * Math.max(Math.hypot(right.x, right.y), Math.hypot(down.x, down.y))) return null;
  const a = cross(diagonal, down) / area;
  const b = cross(right, diagonal) / area;
  const scale = a + b - 1;
  if (!(a > 0 && b > 0 && scale > 0)) return null; // The camera cuts through the square.

  return Object.freeze({
    project({ x, y }) {
      const u = 0.5 + x / (2 * half);
      const v = 0.5 + y / (2 * half);
      const w = scale + (1 - b) * u + (1 - a) * v;
      if (!(w > 0 && Number.isFinite(w))) return null;
      return {
        clientX: origin.x + (a * u * right.x + b * v * down.x) / w,
        clientY: origin.y + (a * u * right.y + b * v * down.y) / w,
      };
    },
    pointer({ clientX, clientY }) {
      const offset = { x: clientX - origin.x, y: clientY - origin.y };
      const u = cross(offset, down) / (a * area);
      const v = cross(right, offset) / (b * area);
      const w = 1 - (1 - b) * u - (1 - a) * v;
      if (!(w > 0 && Number.isFinite(w))) return null;
      const x = half * (2 * scale * u / w - 1);
      const y = half * (2 * scale * v / w - 1);
      return polar(Math.abs(x) < 1e-9 ? 0 : x, Math.abs(y) < 1e-9 ? 0 : y);
    },
  });
}

/** Shortest turn in degrees, in [-180, 180). */
export function angleDelta(from, to) {
  // Take the remainder first so even a large negative turn wraps correctly.
  return ((to - from) % 360 + 540) % 360 - 180;
}

/** Stay on the same continuous scale as from, even when crossing zero. */
export function lerpAngle(from, to, t) {
  return from + angleDelta(from, to) * t;
}
