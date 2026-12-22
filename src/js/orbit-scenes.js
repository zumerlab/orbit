// A compact scene is both the viewport and its one lane. Keep authored
// children in place, including focusable controls and repeat sources.
import { meant } from './orbit-hints.js';
import { HIDDEN, warnOnce } from './orbit-dom.js';
import { samples } from './orbit-paths.js';
import { setAttributeIfChanged, setLayoutProperty as write } from './orbit-layout.js';

const curves = ['torus', 'fibonacci', 'spiral', 'logarithmic', 'superellipse', 'path', 'bezier'];
const shapes = new Set(['sphere', 'cube', 'helix', 'cartesian', 'grid', 'list', 'ring', ...curves]);
const slots = new WeakMap();
const owner = new WeakMap();

export function sceneModes(ring) {
  const names = ring.getAttribute('o-layout')?.trim().split(/\s+/) || [];
  if (!names.length || !names.every(name => shapes.has(name))) return null;
  const explicit = ring.parentElement?.classList.contains('gravity-spot');
  // Preserve the existing single-layout ring rules and native grid.
  if (names.length === 1 && names[0] !== 'cartesian') {
    if (explicit || !['sphere', 'cube', 'helix', 'torus'].includes(names[0])) return null;
  }
  return [...new Set(names)];
}

export function isScene(el) {
  return el?.hasAttribute('o-layout') && !el.parentElement?.classList.contains('gravity-spot') && !!sceneModes(el);
}

export function sceneChild(el) {
  return el.style && !el.matches('script, style, template, link, .at-center, .at-value, [data-orbit-measure], [o-link], ' + HIDDEN);
}

function clear(point, compact) {
  point.removeAttribute('data-orbit-point');
  for (const key of [...point.style]) {
    if (key.startsWith('--o-layout-pose-') || key.startsWith('--o-layout-cube-') ||
        (compact && ['--o-index', '--o-count', '--o-fraction', '--o-layout-index'].includes(key))) {
      point.style.removeProperty(key);
    }
  }
  owner.delete(point);
}

export function releaseScene(ring, keep) {
  const record = slots.get(ring);
  if (!record) return;
  for (const point of record.points) {
    if (owner.get(point) === ring && !keep?.has(point)) clear(point, record.compact);
  }
  if (!keep) {
    ring.removeAttribute('data-orbit-poses');
    ring.removeAttribute('data-orbit-scene');
    slots.delete(ring);
  }
}

function cartesian(point) {
  const raw = point.getAttribute('o-position')?.trim();
  const xyz = raw?.split(/\s+/).map(Number);
  if (raw && (xyz.length === 2 || xyz.length === 3) && xyz.every(Number.isFinite)) return xyz;
  if (raw != null) warnOnce(point, 'o-position', 'Use o-position="x y z" with finite coordinates in radii.');
  return [0, 0, 0];
}

function coordinates(point, name, x, y, z = 0) {
  write(point, '--o-layout-pose-' + name + '-x', x);
  write(point, '--o-layout-pose-' + name + '-y', y);
  write(point, '--o-layout-pose-' + name + '-z', z);
}

function configureScene(ring, modes, marks, compact) {
  const names = modes.join(' ');
  const previous = slots.get(ring);
  if (previous && (previous.names !== names || previous.compact !== compact)) releaseScene(ring);
  const points = new Set(marks);
  releaseScene(ring, points);
  slots.set(ring, { points, compact, names });
  setAttributeIfChanged(ring, 'data-orbit-poses', names);
  if (compact) setAttributeIfChanged(ring, 'data-orbit-scene', '');
  // Custom properties resolve where declared. Select the resting pose on
  // each point so that it reads its own coordinates, not its parent's.
  const count = marks.length;
  for (const [i, point] of marks.entries()) {
    owner.set(point, ring);
    setAttributeIfChanged(point, 'data-orbit-point', '');
    write(point, '--o-layout-pose-default', 'var(--o-' + modes[0] + ')');
    write(point, '--o-layout-pose-depth', 'var(--o-' + modes[0] + '-depth)');
    if (modes.includes('cartesian')) coordinates(point, 'cartesian', ...cartesian(point));
    if (modes.includes('list')) coordinates(point, 'list', 0, (2 * i + 1 - count) / count);
  }
  for (const name of modes) {
    if (!curves.includes(name)) continue;
    const positions = samples(ring, name, count, marks);
    if (!positions) warnOnce(ring, name, 'Invalid ' + name + ' curve. Check the path coordinates.');
    marks.forEach((point, i) => {
      const [angle, radius, z] = positions?.[i] || [0, 0, 0];
      const a = angle * Math.PI / 180;
      coordinates(point, name, Math.sin(a) * radius, -Math.cos(a) * radius, z);
    });
  }
}

const modes = new Set([...shapes, 'fit', 'force']);

/** Is this a layout, or a list of them, that a lane inside a gravity spot takes? */
export function laneLayout(value) {
  const names = value.split(/\s+/);
  return names.every(name => shapes.has(name)) || (names.length === 1 && modes.has(value));
}

export function releaseCube(ring) {
  ring.style.removeProperty('--o-layout-cube-side');
  for (const mark of ring.children) {
    for (const axis of ['x', 'z', 'level', 'edge', 'grid-x', 'grid-z']) mark.style.removeProperty('--o-layout-cube-' + axis);
  }
}

export function configureLayout(ring, marks, poses, compact) {
  const layout = ring.getAttribute('o-layout');
  if (poses) configureScene(ring, poses, marks, compact);
  else releaseScene(ring);
  if (layout && !poses && !modes.has(layout)) {
    const near = meant(layout, [...modes]);
    warnOnce(ring, 'layout', `Unknown o-layout="${layout}". ` + (near ? `Did you mean ${near}?` : layout === 'orbit' || layout === 'flex'
      ? 'That one is for a container of its own, outside a .gravity-spot. This is already a ring.' : 'Try ring, list, grid, path, spiral or sphere.'));
  }
  const transition = ring.getAttribute('o-transition');
  if (transition !== null) {
    const time = /^(?:\d*\.)?\d+(?:ms|s)$/.test(transition) ? transition : '500ms';
    write(ring, '--o-layout-duration', time);
  } else if (ring.style.getPropertyValue('--o-layout-duration')) ring.style.removeProperty('--o-layout-duration');
  if (!poses && (layout === 'grid' || layout === 'list' || layout === 'cube' || ring.classList.contains('cube'))) {
    marks = marks.filter(mark => !mark.matches('.at-center, .at-value'));
  }
  if (layout === 'cube' || poses?.includes('cube') || ring.classList.contains('cube')) {
    // Fill X, then Z, then rise one level. Keep cell units independent of
    // the ring size so CSS can resize or animate the same points.
    // A cube root is not exact in every engine: WebKit gives 6.000000000000001
    // for 216, which would round up to a side of seven and leave a level half
    // empty. Step back when the smaller cube already holds every mark.
    const count = marks.length || 1;
    let side = Math.ceil(Math.cbrt(count));
    if ((side - 1) ** 3 >= count) side--;
    const center = (side - 1) / 2;
    // Unfold each vertical stack into its own patch of the XZ plane.
    const columns = Math.ceil(Math.sqrt(side));
    const rows = Math.ceil(side / columns);
    write(ring, '--o-layout-cube-side', side);
    marks.forEach((mark, i) => {
      const x = i % side - center;
      const z = Math.floor(i / side) % side - center;
      const level = Math.floor(i / (side * side));
      const faces = [x, z, center - level].filter(v => Math.abs(v) === center).length;
      write(mark, '--o-layout-cube-x', x);
      write(mark, '--o-layout-cube-z', z);
      write(mark, '--o-layout-cube-level', level);
      write(mark, '--o-layout-cube-grid-x', (x + (level % columns + .5) / columns - .5) / side);
      write(mark, '--o-layout-cube-grid-z', (z + (Math.floor(level / columns) + .5) / rows - .5) / side);
      write(mark, '--o-layout-cube-edge', faces >= 2 ? 1 : 0);
    });
  } else if (ring.style.getPropertyValue('--o-layout-cube-side')) releaseCube(ring);
  if (layout === 'grid' || layout === 'list' || poses?.includes('grid')) {
    const n = Math.max(1, marks.length);
    const requested = Number(ring.getAttribute('o-columns'));
    const columns = layout === 'list' ? 1 : Number.isInteger(requested) && requested > 0 ?
      Math.min(n, requested) : Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / columns);
    const prefix = poses ? '--o-layout-pose-grid-' : '--o-layout-';
    marks.forEach((mark, i) => {
      const row = Math.floor(i / columns);
      const width = Math.min(columns, n - row * columns);
      write(mark, prefix + 'x', (2 * (i % columns) + 1 - width) / columns);
      write(mark, prefix + 'y', (2 * row + 1 - rows) / rows);
    });
  }
}
