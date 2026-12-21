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

const AXES = ['yaw', 'pitch', 'zoom'];
const ALL = { yaw: true, pitch: true, zoom: true };
const NONE = {};

// What the visitor can change by hand. The value of o-camera names it: "yaw",
// "pitch" and "zoom", any of them together, or "none". Unnamed: all three.
function hands(box, value) {
  if (value === false) return NONE;
  if (typeof value !== 'string') return ALL;
  const tokens = value.toLowerCase().split(/\s+/).filter(Boolean);
  const unknown = tokens.find(token => token !== 'none' && !AXES.includes(token));
  if (unknown !== undefined) {
    warnOnce(box, 'o-camera:' + unknown, `"${unknown}" is not a camera option, so it is skipped. ` +
      'Name what the visitor can change by hand: o-camera="yaw", "pitch", "zoom", several of them, or "none".');
  }
  if (tokens.includes('none')) return NONE;
  const named = AXES.filter(axis => tokens.includes(axis));
  return named.length ? Object.fromEntries(named.map(axis => [axis, true])) : ALL;
}

function instructions(hand) {
  const keys = hand.yaw && hand.pitch ? 'the arrow keys' : hand.yaw ? 'the left and right arrow keys' : 'the up and down arrow keys';
  const parts = [];
  if (hand.yaw || hand.pitch) parts.push(keys + ' to rotate');
  if (hand.zoom) parts.push('plus and minus to zoom');
  return `Use ${parts.join(', ')}, and Home to reset.`;
}

function bindControls(box, state, set, reset, can) {
  const view = box.ownerDocument.defaultView;
  const controller = new view.AbortController();
  const { signal } = controller;
  const added = new Map();
  const touch = box.style.getPropertyValue('touch-action');
  const priority = box.style.getPropertyPriority('touch-action');
  // The touch-action written here, as the browser gives it back, and what it was written for.
  let gesture = null, gestureFor = null;
  // Give the universe what it lacks for the hands it has now, and take back
  // what they no longer need. With `check`, only tell whether there is something to do.
  const provide = check => {
    const hand = can();
    const turns = !!(hand.yaw || hand.pitch), any = turns || !!hand.zoom;
    let lacking = false;
    const keep = (name, value) => {
      const mine = added.has(name) && box.getAttribute(name) === added.get(name);
      if (value === undefined ? !mine : box.hasAttribute(name) && !(mine && added.get(name) !== value)) return;
      lacking = true;
      if (check) return;
      if (value === undefined) {
        box.removeAttribute(name);
        added.delete(name);
      } else {
        box.setAttribute(name, value);
        added.set(name, value);
      }
    };
    keep('data-orbit-interactive', turns ? '' : undefined);
    keep('tabindex', any ? '0' : undefined);
    keep('role', any ? 'group' : undefined);
    keep('aria-label', any && !box.hasAttribute('aria-labelledby') ? '3D view' : undefined);
    keep('aria-description', any && !box.hasAttribute('aria-describedby') ? instructions(hand) : undefined);
    // The drag needs the gesture on the axes it turns, whatever touch-action
    // the author wrote. The other axis stays with the page: a camera that only
    // turns sideways lets a vertical swipe scroll.
    const want = hand.yaw && hand.pitch ? 'pinch-zoom' : hand.yaw ? 'pan-y pinch-zoom' : hand.pitch ? 'pan-x pinch-zoom' : null;
    const value = box.style.getPropertyValue('touch-action'), important = box.style.getPropertyPriority('touch-action');
    const authored = value === touch && important === priority;
    const mine = gesture !== null && value === gesture && !important;
    if (want === null) {
      if (mine && !authored) {
        lacking = true;
        if (!check) {
          box.style.setProperty('touch-action', touch, priority);
          gesture = gestureFor = null;
        }
      }
    } else if (mine ? gestureFor !== want : authored && (value !== want || !!important)) {
      lacking = true;
      if (!check) {
        box.style.setProperty('touch-action', want);
        gesture = box.style.getPropertyValue('touch-action');
        gestureFor = want;
      }
    }
    return lacking;
  };
  provide();

  let endDrag;
  box.addEventListener('pointerdown', event => {
    const hand = can();
    if (!(hand.yaw || hand.pitch) || endDrag || event.defaultPrevented || event.button !== 0 || onControl(event, box)) return;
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
      // Only the axes this camera turns by hand count, for the start of the drag too.
      const dx = hand.yaw ? e.clientX - clientX : 0, dy = hand.pitch ? e.clientY - clientY : 0;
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

  const turn = { ArrowLeft: ['yaw', -5], ArrowRight: ['yaw', 5], ArrowDown: ['pitch', -5], ArrowUp: ['pitch', 5] };
  box.addEventListener('keydown', event => {
    if (event.composedPath()[0] !== box || event.defaultPrevented || event.isComposing ||
        event.ctrlKey || event.altKey || event.metaKey) return;
    // A key for something this camera does not change by hand stays with the page.
    const hand = can(), { key } = event;
    if (turn[key]) {
      const [axis, by] = turn[key];
      if (!hand[axis]) return;
      set({ [axis]: state[axis] + by });
    } else if (key === '+' || key === '=' || key === '-') {
      if (!hand.zoom) return;
      set({ zoom: key === '-' ? state.zoom / 1.1 : state.zoom * 1.1 });
    } else if (key === 'Home' && (hand.yaw || hand.pitch || hand.zoom)) reset();
    else return;
    event.preventDefault();
  }, { signal });

  box.addEventListener('wheel', event => {
    if (!event.ctrlKey || !event.deltaY || event.defaultPrevented || !can().zoom || !box.matches(':focus') || onControl(event, box)) return;
    event.preventDefault();
    set({ zoom: event.deltaY < 0 ? state.zoom * 1.1 : state.zoom / 1.1 });
  }, { signal, passive: false });

  const release = () => {
    endDrag?.();
    controller.abort();
    for (const [name, value] of added) {
      if (box.getAttribute(name) === value) box.removeAttribute(name);
    }
    if (gesture !== null && box.style.getPropertyValue('touch-action') === gesture && !box.style.getPropertyPriority('touch-action')) {
      box.style.setProperty('touch-action', touch, priority);
    }
  };
  return { provide, release };
}

/** Control a camera with CSS properties on the universe, leaving its geometry unchanged. */
export function camera(bigbang, options = {}) {
  return createCamera(bigbang, options).handle;
}

// `own` is the scheduler's side of a declarative camera: `hands()` reads what
// the attribute allows now, and `later(fire)` holds an event until its batch ends.
function createCamera(bigbang, options, own = {}) {
  const view = bigbang?.ownerDocument?.defaultView;
  const box = view && bigbang.style ? bigbang : null;
  box?.[CAMERA]?.destroy();
  const addClass = box && !box.classList.contains('orbit-camera');
  if (addClass) box.classList.add('orbit-camera');
  const computed = box && view.getComputedStyle(box);
  const previous = [];
  const state = {};
  const cssValue = key => state[key] + (key === 'yaw' || key === 'pitch' ? 'deg' : '');
  let destroyed = false, telling = false;

  // Tell the page of the new view, once for all the changes of a batch.
  const tell = () => {
    telling = false;
    if (destroyed) return;
    box.dispatchEvent(new view.CustomEvent('o-camera', { bubbles: true, composed: true, detail: { ...state } }));
  };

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
    if (!changed || !initialized) return;
    options.onChange?.({ ...state });
    if (!box || telling) return;
    telling = true;
    if (own.later) own.later(tell);
    else tell();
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
  const can = own.hands || (() => hands(box, options.interactive));
  const controls = box && options.interactive !== false ? bindControls(box, state, set, reset, can) : null;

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
      }, {
        hands: () => hands(box, box.getAttribute('o-camera')),
        // Inside a batch nothing watches the page: the event waits for its end.
        later: fire => { if (state.after) state.after.push(fire); else fire(); },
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
