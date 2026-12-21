import { cssNumber } from './orbit-layout.js';
import { syncControls } from './orbit-controls.js';

const CAMERA = Symbol.for('zumer.orbit.camera.v1');
const defaults = { yaw: 0, pitch: 0, zoom: 1, perspective: 900 };
const limits = { pitch: [-89, 89], zoom: [.1, 10], perspective: [1, 100000] };
const controls = [
  'a[href]', 'button', 'input', 'select', 'textarea', 'label', 'summary', '[tabindex]', '[interactive]',
  '[contenteditable]:not([contenteditable=false])', '[draggable=true]', '[role=button]', '[role=slider]',
].join(',');

function onControl(event, box) {
  // Include controls inside an open shadow tree, up to this camera only.
  for (const node of event.composedPath()) {
    if (node === box) break;
    if (node.matches?.(controls)) return true;
  }
  return false;
}

function bindControls(box, state, set, reset) {
  const view = box.ownerDocument.defaultView;
  const controller = new view.AbortController();
  const { signal } = controller;
  const added = [];
  const provide = (name, value) => {
    if (box.hasAttribute(name)) return;
    box.setAttribute(name, value);
    added.push([name, value]);
  };
  provide('data-orbit-interactive', '');
  provide('tabindex', '0');
  provide('role', 'group');
  if (!box.hasAttribute('aria-labelledby')) provide('aria-label', '3D view');
  if (!box.hasAttribute('aria-describedby')) {
    provide('aria-description', 'Use the arrow keys to rotate, plus and minus to zoom, and Home to reset.');
  }
  const touch = box.style.getPropertyValue('touch-action');
  const priority = box.style.getPropertyPriority('touch-action');
  box.style.setProperty('touch-action', 'pinch-zoom');

  let endDrag;
  box.addEventListener('pointerdown', event => {
    if (endDrag || event.defaultPrevented || event.button !== 0 || onControl(event, box)) return;
    box.focus({ preventScroll: true });
    const { pointerId, clientX, clientY } = event;
    const { yaw, pitch } = state;
    const { width, height } = box.getBoundingClientRect();
    const step = 180 / (Math.min(width, height) || 360);
    const drag = new view.AbortController();
    const watch = { signal: drag.signal, capture: true };
    let moving = false;
    endDrag = () => {
      drag.abort();
      endDrag = null;
      if (box.hasPointerCapture(pointerId)) box.releasePointerCapture(pointerId);
    };
    const finish = e => { if (e.pointerId === pointerId) endDrag(); };
    // Leave a tap on a satellite alone. Capture only once a drag starts.
    view.addEventListener('pointermove', e => {
      if (e.pointerId !== pointerId) return;
      const dx = e.clientX - clientX, dy = e.clientY - clientY;
      if (!moving) {
        if (Math.hypot(dx, dy) < 3) return;
        moving = true;
        // Synthetic pointers may not be registered for native capture.
        try { box.setPointerCapture(pointerId); } catch { /* The window still tracks this drag. */ }
      }
      set({ yaw: yaw + dx * step, pitch: pitch - dy * step });
    }, watch);
    view.addEventListener('pointerup', finish, watch);
    view.addEventListener('pointercancel', finish, watch);
    view.addEventListener('blur', endDrag, { signal: drag.signal });
    box.addEventListener('lostpointercapture', e => { if (e.target === box) finish(e); }, watch);
    box.addEventListener('selectstart', e => e.preventDefault(), watch);
  }, { signal });

  box.addEventListener('keydown', event => {
    if (event.composedPath()[0] !== box || event.defaultPrevented || event.isComposing ||
        event.ctrlKey || event.altKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowLeft': set({ yaw: state.yaw - 5 }); break;
      case 'ArrowRight': set({ yaw: state.yaw + 5 }); break;
      case 'ArrowDown': set({ pitch: state.pitch - 5 }); break;
      case 'ArrowUp': set({ pitch: state.pitch + 5 }); break;
      case '+': case '=': set({ zoom: state.zoom * 1.1 }); break;
      case '-': set({ zoom: state.zoom / 1.1 }); break;
      case 'Home': reset(); break;
      default: return;
    }
    event.preventDefault();
  }, { signal });

  box.addEventListener('wheel', event => {
    if (!event.ctrlKey || !event.deltaY || event.defaultPrevented || !box.matches(':focus') || onControl(event, box)) return;
    event.preventDefault();
    set({ zoom: event.deltaY < 0 ? state.zoom * 1.1 : state.zoom / 1.1 });
  }, { signal, passive: false });

  return () => {
    endDrag?.();
    controller.abort();
    for (const [name, value] of added) {
      if (box.getAttribute(name) === value) box.removeAttribute(name);
    }
    if (box.style.touchAction === 'pinch-zoom' && !box.style.getPropertyPriority('touch-action')) {
      box.style.setProperty('touch-action', touch, priority);
    }
  };
}

/** Control a camera with CSS properties on the universe, leaving its geometry unchanged. */
export function camera(bigbang, options = {}) {
  return createCamera(bigbang, options).handle;
}

function createCamera(bigbang, options) {
  const view = bigbang?.ownerDocument?.defaultView;
  const box = view && bigbang.style ? bigbang : null;
  box?.[CAMERA]?.destroy();
  const addClass = box && !box.classList.contains('orbit-camera');
  if (addClass) box.classList.add('orbit-camera');
  const computed = box && view.getComputedStyle(box);
  const previous = [];
  const state = {};
  const cssValue = key => state[key] + (key === 'yaw' || key === 'pitch' ? 'deg' : '');
  let destroyed = false;

  function set(partial) {
    if (destroyed) return;
    let changed = false;
    for (const key of Object.keys(defaults)) {
      let value = partial[key];
      if (!Number.isFinite(value)) continue;
      if (limits[key]) value = Math.min(limits[key][1], Math.max(limits[key][0], value));
      if (state[key] === value) continue;
      state[key] = value;
      box?.style.setProperty('--o-' + key, cssValue(key));
      changed = true;
    }
    if (changed && initialized) options.onChange?.({ ...state });
  }

  // Read all defaults before writing any, since the CSS expressions may refer to one another.
  const start = {};
  for (const [key, fallback] of Object.entries(defaults)) {
    const property = '--o-' + key;
    if (box) previous.push([key, box.style.getPropertyValue(property), box.style.getPropertyPriority(property)]);
    const type = key === 'yaw' || key === 'pitch' ? 'angle' : 'number';
    start[key] = Number.isFinite(options[key]) ? options[key] :
      cssNumber(box, computed?.getPropertyValue(property), fallback, type);
  }
  let initialized = false;
  set(start);
  initialized = true;
  const reset = () => set(start);
  const unbind = box && options.interactive !== false ? bindControls(box, state, set, reset) : null;

  const handle = {
    get state() { return { ...state }; },
    set,
    reset,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      unbind?.();
      if (!box) return;
      // A framework may have already applied the next scene's inline styles.
      for (const [key, value, priority] of previous) {
        const property = '--o-' + key;
        if (box.style.getPropertyValue(property) === cssValue(key) && !box.style.getPropertyPriority(property)) {
          box.style.setProperty(property, value, priority);
        }
      }
      if (addClass) box.classList.remove('orbit-camera');
      delete box[CAMERA];
    },
  };
  if (box) box[CAMERA] = handle;
  return { handle, start };
}

// One controller per opted-in universe. The initial CSS values are the
// fallback when an attribute is removed. Home restores the authored settings.
export function updateCameras(state, scan) {
  if (scan) {
    const boxes = state.scope.querySelectorAll(':is(.bigbang, [data-orbit-scene])[o-camera]');
    if (!boxes.length) return disposeCameras(state);
    const cameras = state.cameras ??= new Map();
    for (const [box, instance] of cameras) {
      if (box.matches(':is(.bigbang, [data-orbit-scene])[o-camera]') && box.getRootNode() === state.scope) continue;
      instance.handle.destroy();
      cameras.delete(box);
    }
    for (const box of boxes) {
      if (cameras.has(box)) continue;
      const { handle, start } = createCamera(box, {
        onChange: () => syncControls(state, false, box),
      });
      cameras.set(box, { handle, start, css: { ...start } });
    }
  }
  // Reapply only edited parameters. A layout pass must not undo a drag.
  for (const [box, { handle, start, css }] of state.cameras) {
    const next = {};
    for (const key of Object.keys(defaults)) {
      const raw = box.getAttribute('o-' + key)?.trim();
      const value = raw && Number.isFinite(+raw) ? +raw : css[key];
      if (value !== start[key]) next[key] = start[key] = value;
    }
    handle.set(next);
  }
}

export function disposeCameras(state) {
  for (const { handle } of state.cameras?.values() || []) handle.destroy();
  state.cameras = null;
}
