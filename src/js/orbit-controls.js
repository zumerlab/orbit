import { warnOnce } from './orbit-dom.js';

// A binding names an element in this document or shadow root and one thing of
// Orbit's on it: an o-* attribute, a --o-* property, or the value or max of an
// arc or a progress band. No selector evaluation, script expressions or
// arbitrary writes.
const REFERENCE = /^#?([^:\s]+):(o-[a-z][a-z0-9-]*|--o-[a-z0-9_-]+|value|max)$/;
const CAMERA = /^--o-(?:yaw|pitch|zoom|perspective|pan-[xyz])$/;
const usage = 'Name an o-* attribute, a --o-* property, or the value or max of an <o-arc> or <o-progress>: ' +
  'o-bind="pads:o-layout", o-bind="gauge:--o-progress", o-bind="meter:value".';

/** What a control points at, or the reason it points at nothing. */
function resolve(scope, control) {
  const toggle = control.hasAttribute('o-toggle');
  const attribute = toggle ? 'o-toggle' : 'o-bind';
  const ref = control.getAttribute(attribute).trim();
  const written = `${attribute}="${ref}"`;
  const match = ref.match(REFERENCE);
  if (!match || ['o-bind', 'o-toggle', 'o-reset'].includes(match[2])) {
    return { error: `${written} is not "id:name". ${toggle ? 'Name an o-* attribute to switch on and off: o-toggle="fleet:o-paused".' : usage}` };
  }
  const [, id, name] = match;
  if (toggle && !name.startsWith('o-')) return { error: `${written} switches an attribute on and off, and ${name} is not one of Orbit's. Use o-bind for it.` };
  // What the runtime writes for itself is not for a control to write.
  if (name.startsWith('--o-layout-')) return { error: `${written} names a property that Orbit writes itself.` };
  const target = scope.getElementById(id);
  if (!target) return { missing: `${written} points at #${id}, which is not in this document or shadow root.` };
  if (!name.startsWith('-') && !name.startsWith('o-') && !target.matches('o-arc, o-progress')) {
    return { error: `${written} cannot write ${name} on <${target.localName}>: only an <o-arc> or an <o-progress> has one. ${usage}` };
  }
  if (CAMERA.test(name) && target.hasAttribute('o-camera')) {
    return { error: `${written} names a property the camera of #${id} writes itself. Bind the attribute: o-bind="${id}:${name.slice(2)}".` };
  }
  return { target, name };
}

const isProperty = name => name.startsWith('--');
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i;
const WITH_UNIT = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)([a-z%]+)$/i;

/** The value of an attribute, or of a property: the inline one, else the one its stylesheet gives. */
function read(target, name, inlineOnly) {
  if (!isProperty(name)) return target.getAttribute(name);
  const inline = target.style.getPropertyValue(name).trim();
  if (inline || inlineOnly) return inline || null;
  return target.ownerDocument.defaultView.getComputedStyle(target).getPropertyValue(name).trim() || null;
}

function write(target, name, value) {
  if (!isProperty(name)) {
    if (value === null) target.removeAttribute(name);
    else if (target.getAttribute(name) !== value) target.setAttribute(name, value);
  } else if (value === null) target.style.removeProperty(name);
  else if (target.style.getPropertyValue(name) !== value) target.style.setProperty(name, value);
}

/** A number sent to a property keeps the unit the property has: 120 becomes 120deg on --o-from. */
function withUnit(target, name, value) {
  if (!isProperty(name) || !NUMBER.test(value.trim())) return value;
  return value.trim() + (read(target, name)?.match(WITH_UNIT)?.[2] || '');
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
        // Back to the start the lane was written with: its phase, or the cue
        // it had then. A lane without a cue keeps turning from there.
        track.rewind = true;
        if (target.hasAttribute('o-progress')) target.setAttribute('o-progress', track.origin ?? '0');
        else state.queue();
      } else warnOnce(control, 'o-reset', 'Point o-reset at a camera or timed lane in this root.');
      return;
    }
    const ref = resolve(state.scope, control);
    if (!ref.target) {
      warnOnce(control, ref.error || ref.missing, ref.error || ref.missing);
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
      // An attribute is there or not. A property takes the value of the box, or 1.
      write(target, name, control.checked ? (isProperty(name) ? control.getAttribute('value') ?? '1' : '') : null);
    } else if (read(target, name, true) !== withUnit(target, name, control.value)) {
      write(target, name, withUnit(target, name, control.value));
    } else if (control.value.trim() && name.startsWith('o-')) {
      // Re-selecting the same preset after a drag also restores that axis.
      state.cameras?.get(target)?.handle.set({ [name.slice(2).replace(/-(.)/g, (_, letter) => letter.toUpperCase())]: Number(control.value) });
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
    const ref = resolve(state.scope, control);
    if (!ref.target) {
      // A reference that can never work is said at once. A target that is
      // not there may still come: that waits for someone to use the control.
      if (ref.error) warnOnce(control, ref.error, ref.error);
      releaseButton(state, control);
      continue;
    }
    if (control.type === 'file' || (source && ref.target !== source) || isEditing(control)) continue;
    // Dragging and keyboard input change the projection independently of
    // its initial markup. Reflect the live value without rewriting the DOM.
    const camera = state.cameras?.get(ref.target)?.handle.state;
    const key = ref.name.startsWith('o-') ? ref.name.slice(2) : '';
    const progress = key === 'progress' ? state.time?.tracks.get(ref.target)?.progress : null;
    const property = isProperty(ref.name);
    let value = progress != null ? String(progressValue(control, progress)) : camera && Object.hasOwn(camera, key)
      ? String(camera[key]) : read(ref.target, ref.name, property && control.type === 'checkbox');
    // A control that holds a number shows the number of 120deg.
    const unit = property && value !== null && NUMBER.test(control.value.trim() || '0') ? value.match(WITH_UNIT) : null;
    if (unit && control.type !== 'checkbox') value = unit[1];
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
    } else if (control.type === 'checkbox') control.checked = value !== null && (property || !/^(false|0)$/i.test(value.trim()));
    else if (control.type === 'radio') control.checked = value === control.value;
    else if (value !== null && control.value !== value) control.value = value;
  }
}
