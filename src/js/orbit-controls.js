import { warnOnce } from './orbit-dom.js';

// A binding names an element in this document or shadow root and one Orbit
// attribute. No selector evaluation, script expressions or arbitrary writes.
function binding(scope, control) {
  const ref = (control.getAttribute('o-toggle') ?? control.getAttribute('o-bind'))?.trim();
  const match = ref?.match(/^#?([^:\s]+):(o-[a-z][a-z0-9-]*)$/);
  if (!match || ['o-bind', 'o-toggle', 'o-reset'].includes(match[2])) return null;
  const target = scope.getElementById(match[1]);
  return target && { target, name: match[2] };
}

const controls = 'button[o-bind], button[o-toggle], select[o-bind], input[o-bind]';
const pressed = new WeakMap();
// Fields someone is typing in, with the last value each one sent. The target
// must not write its value back over a half-typed one ("-" on the way to
// "-45"), nor a playing lane over a cue.
const editing = new WeakMap();
const PICKERS = ['range', 'checkbox', 'radio', 'color', 'file', 'button', 'submit', 'reset', 'image', 'hidden'];

function typed(control) {
  return control.localName === 'input' && !PICKERS.includes(control.type);
}

function isEditing(control) {
  if (!editing.has(control)) return false;
  if (control.matches(':focus')) return true;
  editing.delete(control);
  return false;
}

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
    if (state.disposed || !control.matches(controls) || control.getRootNode() !== state.scope) {
      releaseButton(state, control);
    }
  }
}

// Match a scrubber's own units, including the native 0–100 default.
function progressValue(control, progress) {
  if (control.type !== 'range') return progress ?? control.value;
  const min = Number(control.min || 0);
  const span = Number(control.max || 100) - min;
  if (progress != null) return min + progress * span;
  return span > 0 ? (control.valueAsNumber - min) / span : 0;
}

export function bindControls(state, listen) {
  const send = event => {
    const control = event.target.closest?.(controls + ', button[o-reset]');
    if (!control || control.matches(':disabled') || control.type === 'file') return;
    if ((event.type === 'click') !== (control.localName === 'button')) return;
    if (control.type === 'radio' && !control.checked) return;
    if (control.hasAttribute('o-reset')) {
      const id = control.getAttribute('o-reset').trim().replace(/^#/, '');
      const target = state.scope.getElementById(id);
      const camera = state.cameras?.get(target);
      const track = state.time?.tracks.get(target);
      if (camera) camera.handle.reset();
      else if (track?.period) {
        // Preserve automatic rotation on lanes that have no progress cue.
        if (target.hasAttribute('o-progress')) target.setAttribute('o-progress', '0');
        else {
          track.seek = true;
          state.queue();
        }
      } else warnOnce(control, 'o-reset', 'Point o-reset at a camera or timed lane in this root.');
      return;
    }
    const ref = binding(state.scope, control);
    if (!ref) {
      const attribute = control.hasAttribute('o-toggle') ? 'o-toggle' : 'o-bind';
      warnOnce(control, attribute, `Use ${attribute}="id:o-attribute" with a target in this document or shadow root.`);
      return;
    }
    const { target, name } = ref;
    if (typed(control)) {
      const last = editing.get(control);
      // A number field reports "" for text that is not a number yet, and for
      // an empty field. Neither is a value to send.
      const blank = control.validity?.badInput || (control.type === 'number' && !control.value.trim());
      if (event.type === 'change') {
        // Enter or leaving the field commits: the target is the truth again.
        editing.delete(control);
        state.queue();
      } else if (control.matches(':focus')) editing.set(control, blank ? last : control.value);
      // The same value again is not a new one: a trailing "." in a number,
      // or the change event that follows the last keystroke.
      if (blank || last === control.value) return;
    }
    if (control.hasAttribute('o-toggle')) {
      const on = target.hasAttribute(name) && !/^(false|0)$/i.test(target.getAttribute(name).trim());
      const track = state.time?.tracks.get(target);
      if (track && name === 'o-paused') track.manual = on && state.time.motion.matches;
      if (on) target.removeAttribute(name);
      else target.setAttribute(name, '');
      return;
    }
    if (name === 'o-progress') {
      // Setting the same cue again is a new seek, even after a full turn.
      target.setAttribute(name, progressValue(control));
      return;
    }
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
  // Leaving a field without a change (an unfinished number) shows the target's value again.
  listen(state.scope, 'focusout', event => {
    if (editing.delete(event.target)) state.queue();
  });
}

// The target remains the source of truth, even after a programmatic change.
export function syncControls(state, scan, source, ticking = false) {
  if (scan) {
    releaseControls(state);
    state.bindings = state.scope.querySelectorAll(controls);
    state.scrubbers = [...state.bindings].filter(c => c.getAttribute('o-bind')?.trim().endsWith(':o-progress'));
  }
  for (const control of (ticking ? state.scrubbers : state.bindings) || []) {
    const ref = binding(state.scope, control);
    if (!ref) {
      releaseButton(state, control);
      continue;
    }
    if (control.type === 'file' || (source && ref.target !== source) || isEditing(control)) continue;
    // Dragging and keyboard input change the projection independently of
    // its initial markup. Reflect the live value without rewriting the DOM.
    const camera = state.cameras?.get(ref.target)?.handle.state;
    const key = ref.name.slice(2);
    const progress = key === 'progress' ? state.time?.tracks.get(ref.target)?.progress : null;
    const value = progress != null ? String(progressValue(control, progress)) : camera && Object.hasOwn(camera, key)
      ? String(camera[key]) : ref.target.getAttribute(ref.name);
    if (control.localName === 'button') {
      const current = control.getAttribute('aria-pressed');
      const next = String(control.hasAttribute('o-toggle')
        ? value !== null && !/^(false|0)$/i.test(value.trim()) : value === control.value);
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
