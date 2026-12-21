import { cssNumber } from './orbit-layout.js';
import { syncControls } from './orbit-controls.js';
import { warnOnce } from './orbit-dom.js';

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
  const added = new Map();
  const touch = box.style.getPropertyValue('touch-action');
  const priority = box.style.getPropertyPriority('touch-action');
  // Give the universe what it lacks. With `check`, only tell whether it lacks something.
  const provide = check => {
    let lacking = false;
    const give = (name, value) => {
      if (box.hasAttribute(name)) return;
      lacking = true;
      if (check) return;
      box.setAttribute(name, value);
      added.set(name, value);
    };
    give('data-orbit-interactive', '');
    give('tabindex', '0');
    give('role', 'group');
    if (!box.hasAttribute('aria-labelledby')) give('aria-label', '3D view');
    if (!box.hasAttribute('aria-describedby')) {
      give('aria-description', 'Use the arrow keys to rotate, plus and minus to zoom, and Home to reset.');
    }
    // The author's own touch-action, or none: the drag needs the gesture.
    if (box.style.getPropertyValue('touch-action') === touch && box.style.getPropertyPriority('touch-action') === priority &&
        (touch !== 'pinch-zoom' || priority)) {
      lacking = true;
      if (!check) box.style.setProperty('touch-action', 'pinch-zoom');
    }
    return lacking;
  };
  provide();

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

  const release = () => {
    endDrag?.();
    controller.abort();
    for (const [name, value] of added) {
      if (box.getAttribute(name) === value) box.removeAttribute(name);
    }
    if (box.style.touchAction === 'pinch-zoom' && !box.style.getPropertyPriority('touch-action')) {
      box.style.setProperty('touch-action', touch, priority);
    }
  };
  return { provide, release };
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
  const controls = box && options.interactive !== false ? bindControls(box, state, set, reset) : null;

  // A class or style binding, or a morph of the DOM back to its HTML, takes
  // away what the camera wrote on its universe. Write again what is back to
  // the author's value, and leave what the page changed to a value of its own.
  // With `check`, only tell whether there is something to write.
  function restore(check) {
    if (destroyed || !box) return false;
    let lost = false;
    if (addClass && !box.classList.contains('orbit-camera')) {
      lost = true;
      if (!check) box.classList.add('orbit-camera');
    }
    for (const [key, value, priority] of previous) {
      const property = '--o-' + key;
      if (value === cssValue(key) || box.style.getPropertyValue(property) !== value ||
          box.style.getPropertyPriority(property) !== priority) continue;
      lost = true;
      if (!check) box.style.setProperty(property, cssValue(key));
    }
    return controls?.provide(check) || lost;
  }

  const handle = {
    get state() { return { ...state }; },
    set,
    reset,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      controls?.release();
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
  return { handle, start, restore };
}

// A camera attribute is a number: degrees for yaw and pitch, which also take
// a CSS angle (20deg, .05turn), and CSS pixels for the perspective.
function attributeValue(box, key) {
  const raw = box.getAttribute('o-' + key)?.trim();
  if (!raw) return undefined;
  const angle = key === 'yaw' || key === 'pitch';
  const value = angle ? cssNumber(box, raw, NaN, 'angle') : Number(key === 'perspective' ? raw.replace(/px$/i, '') : raw);
  if (Number.isFinite(value)) return value;
  warnOnce(box, `o-${key}:${raw}`, `o-${key}="${raw}" is not ${angle
    ? `an angle, so the camera keeps its ${key}. Use degrees or a CSS angle: o-${key}="20", "20deg" or ".05turn".`
    : `a number, so the camera keeps its ${key}.`}`);
  return undefined;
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
      const { handle, start, restore } = createCamera(box, {
        onChange: () => syncControls(state, false, box),
      });
      cameras.set(box, { handle, start, restore, css: { ...start } });
    }
  }
  // Reapply only edited parameters. A layout pass must not undo a drag.
  for (const [box, { handle, start, restore, css }] of state.cameras) {
    restore();
    const next = {};
    for (const key of Object.keys(defaults)) {
      const value = attributeValue(box, key) ?? css[key];
      if (value !== start[key]) next[key] = start[key] = value;
    }
    handle.set(next);
  }
}

/** Did something outside take away what the camera of this universe wrote on it? */
export function cameraLost(state, box) {
  return !!state.cameras?.get(box)?.restore(true);
}

export function disposeCameras(state) {
  for (const { handle } of state.cameras?.values() || []) handle.destroy();
  state.cameras = null;
}
