import { warnOnce } from './orbit-dom.js';

// A binding names an element in this document or shadow root and one Orbit
// attribute. No selector evaluation, script expressions or arbitrary writes.
function binding(scope, control) {
  const ref = control.getAttribute('o-bind')?.trim();
  const match = ref?.match(/^#?([^:\s]+):(o-[a-z][a-z0-9-]*)$/);
  if (!match || match[2] === 'o-bind') return null;
  const target = scope.getElementById(match[1]);
  return target && { target, name: match[2] };
}

const controls = 'button[o-bind], select[o-bind], input[o-bind]';
const pressed = new WeakMap();

function releaseButton(state, button) {
  const saved = pressed.get(button);
  if (!saved || saved.scope !== state.scope) return;
  pressed.delete(button);
  // Leave any later change by the application intact.
  if (button.getAttribute('aria-pressed') !== saved.value) return;
  if (saved.original === null) button.removeAttribute('aria-pressed');
  else button.setAttribute('aria-pressed', saved.original);
}

export function releaseControls(state) {
  for (const control of state.bindings || []) {
    if (state.disposed || !control.hasAttribute('o-bind') || control.getRootNode() !== state.scope) {
      releaseButton(state, control);
    }
  }
}

export function bindControls(state, listen) {
  const send = event => {
    const control = event.target.closest?.(controls);
    if (!control || control.matches(':disabled') || control.type === 'file') return;
    if ((event.type === 'click') !== (control.localName === 'button')) return;
    if (control.type === 'radio' && !control.checked) return;
    const ref = binding(state.scope, control);
    if (!ref) {
      warnOnce(control, 'o-bind', 'Use o-bind="id:o-attribute" with a target in this document or shadow root.');
      return;
    }
    const { target, name } = ref;
    if (control.type === 'checkbox') {
      if (control.checked) {
        if (target.getAttribute(name) !== '') target.setAttribute(name, '');
      } else target.removeAttribute(name);
    } else if (target.getAttribute(name) !== control.value) {
      target.setAttribute(name, control.value);
    } else if (control.value.trim()) {
      // Re-selecting the same preset after a drag also restores that axis.
      state.cameras?.get(target)?.handle.set({ [name.slice(2)]: Number(control.value) });
    }
  };
  for (const event of ['click', 'input', 'change']) listen(state.scope, event, send);
}

// The target remains the source of truth, even after a programmatic change.
export function syncControls(state, scan, source) {
  if (scan) {
    releaseControls(state);
    state.bindings = state.scope.querySelectorAll(controls);
  }
  for (const control of state.bindings || []) {
    const ref = binding(state.scope, control);
    if (!ref) {
      releaseButton(state, control);
      continue;
    }
    if (control.type === 'file' || (source && ref.target !== source)) continue;
    // Dragging and keyboard input change the projection independently of
    // its initial markup. Reflect the live value without rewriting the DOM.
    const camera = state.cameras?.get(ref.target)?.handle.state;
    const key = ref.name.slice(2);
    const value = camera && Object.hasOwn(camera, key)
      ? String(camera[key]) : ref.target.getAttribute(ref.name);
    if (control.localName === 'button') {
      const current = control.getAttribute('aria-pressed');
      const next = String(value === control.value);
      const saved = pressed.get(control);
      if (!saved || saved.scope !== state.scope || saved.value !== next || current !== next) {
        const original = saved?.value === current ? saved.original : current;
        pressed.set(control, { scope: state.scope, original, value: next });
      }
      if (current !== next) control.setAttribute('aria-pressed', next);
    } else if (control.type === 'checkbox') control.checked = value !== null && !/^(false|0)$/i.test(value.trim());
    else if (control.type === 'radio') control.checked = value === control.value;
    else if (value !== null && control.value !== value) control.value = value;
  }
}

const modes = new Set(['ring', 'grid', 'list', 'fit', 'force', 'sphere', 'cube', 'helix', 'spiral',
  'logarithmic', 'superellipse', 'torus', 'fibonacci', 'bezier', 'path']);

export function releaseCube(ring) {
  ring.style.removeProperty('--o-layout-cube-side');
  for (const mark of ring.children) {
    for (const axis of ['x', 'z', 'level', 'edge', 'grid-x', 'grid-z']) mark.style.removeProperty('--o-layout-cube-' + axis);
  }
}

export function configureLayout(ring, marks, write) {
  const layout = ring.getAttribute('o-layout');
  if (layout && !modes.has(layout)) warnOnce(ring, 'layout', 'Unknown o-layout="' + layout + '". Try ring, list, grid or sphere.');
  const transition = ring.getAttribute('o-transition');
  if (transition !== null) {
    const time = /^(?:\d*\.)?\d+(?:ms|s)$/.test(transition) ? transition : '500ms';
    write(ring, '--o-layout-duration', time);
  } else if (ring.style.getPropertyValue('--o-layout-duration')) ring.style.removeProperty('--o-layout-duration');
  if (layout === 'cube' || ring.classList.contains('cube')) {
    // Fill X, then Z, then rise one level. Keep cell units independent of
    // the ring size so CSS can resize or animate the same points.
    const cells = marks.filter(mark => !mark.matches('.at-center, .at-value'));
    const side = Math.ceil(Math.cbrt(cells.length || 1));
    const center = (side - 1) / 2;
    // Unfold each vertical stack into its own patch of the XZ plane.
    const columns = Math.ceil(Math.sqrt(side));
    const rows = Math.ceil(side / columns);
    write(ring, '--o-layout-cube-side', side);
    cells.forEach((mark, i) => {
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
  if (layout === 'grid' || layout === 'list') {
    marks = marks.filter(mark => !mark.matches('.at-center, .at-value'));
    const n = Math.max(1, marks.length);
    const requested = Number(ring.getAttribute('o-columns'));
    const columns = layout === 'list' ? 1 : Number.isInteger(requested) && requested > 0 ?
      Math.min(n, requested) : Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / columns);
    marks.forEach((mark, i) => {
      const row = Math.floor(i / columns);
      const width = Math.min(columns, n - row * columns);
      write(mark, '--o-layout-x', (2 * (i % columns) + 1 - width) / columns);
      write(mark, '--o-layout-y', (2 * row + 1 - rows) / rows);
    });
  }
}
