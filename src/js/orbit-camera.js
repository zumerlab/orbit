import { cssNumber, layoutOwner } from './orbit-layout.js';
import { syncControls } from './orbit-controls.js';
import { warnOnce } from './orbit-dom.js';
import { placeIn, reachOf } from './orbit-geometry.js';

const CAMERA = Symbol.for('zumer.orbit.camera.v1');
const defaults = { yaw: 0, pitch: 0, zoom: 1, perspective: 900 };
// The point the camera looks at, in radii of the universe: 0 is its center
// and 1 the edge of orbit-12. In the state, and on the element, once in use.
const pan = ['panX', 'panY', 'panZ'];
const KEYS = [...Object.keys(defaults), ...pan];
const limits = { pitch: [-89, 89], perspective: [1, 100000] };
// How far the visitor goes by hand, in or out from the zoom the author gives.
const REACH = 10;
const dashed = key => key.replace(/[A-Z]/, letter => '-' + letter.toLowerCase());
const propertyOf = key => '--o-' + dashed(key);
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

function bindControls(box, state, set, reset, can, start) {
  const view = box.ownerDocument.defaultView;
  const controller = new view.AbortController();
  const { signal } = controller;
  const added = new Map();
  // An author can go further. The visitor then moves from there without a jump.
  const zoomBy = by => set({ zoom: Math.min(Math.max(start.zoom * REACH, state.zoom),
    Math.max(Math.min(start.zoom / REACH, state.zoom), state.zoom * by)) });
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
      zoomBy(key === '-' ? 1 / 1.1 : 1.1);
    } else if (key === 'Home' && (hand.yaw || hand.pitch || hand.zoom)) reset();
    else return;
    event.preventDefault();
  }, { signal });

  box.addEventListener('wheel', event => {
    if (!event.ctrlKey || !event.deltaY || event.defaultPrevented || !can().zoom || !box.matches(':focus') || onControl(event, box)) return;
    event.preventDefault();
    zoomBy(event.deltaY < 0 ? 1.1 : 1 / 1.1);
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
    for (const key of KEYS) {
      let value = partial[key];
      if (!Number.isFinite(value) || (key === 'zoom' && value <= 0)) continue;
      if (limits[key]) value = Math.min(limits[key][1], Math.max(limits[key][0], value));
      // A camera that never moved off the center has no pan to write.
      if ((state[key] ?? (pan.includes(key) ? 0 : undefined)) === value) continue;
      state[key] = value;
      box?.style.setProperty(propertyOf(key), cssValue(key));
      changed = true;
    }
    if (!changed || !initialized) return;
    options.onChange?.({ ...state });
    if (box) layoutOwner(box)?.looked(box);
    if (!box || telling) return;
    telling = true;
    if (own.later) own.later(tell);
    else tell();
  }

  // Read all defaults before writing any, since the CSS expressions may refer to one another.
  const start = {};
  for (const key of KEYS) {
    const property = propertyOf(key), fallback = defaults[key] ?? 0;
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
  const controls = box && options.interactive !== false ? bindControls(box, state, set, reset, can, start) : null;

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
      const property = propertyOf(key);
      if (!(key in state) || value === cssValue(key) || box.style.getPropertyValue(property) !== value ||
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
        const property = propertyOf(key);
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
  const name = 'o-' + dashed(key);
  const raw = box.getAttribute(name)?.trim();
  if (!raw) return undefined;
  const angle = key === 'yaw' || key === 'pitch';
  const value = angle ? cssNumber(box, raw, NaN, 'angle') : Number(key === 'perspective' ? raw.replace(/px$/i, '') : raw);
  if (Number.isFinite(value) && !(key === 'zoom' && value <= 0)) return value;
  warnOnce(box, `${name}:${raw}`, `${name}="${raw}" is not ${angle
    ? `an angle, so the camera keeps its ${key}. Use degrees or a CSS angle: ${name}="20", "20deg" or ".05turn".`
    : `a ${key === 'zoom' && Number.isFinite(value) ? 'positive ' : ''}number, so the camera keeps its ${key}.`}`);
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
    for (const key of KEYS) {
      const value = attributeValue(box, key) ?? css[key];
      if (value !== start[key]) next[key] = start[key] = value;
    }
    handle.set(next);
  }
  followCameras(state, true);
}

/** The mark that o-look names: the element with that ID, or the mark that holds it. */
function lookedAt(state, box) {
  const id = box.getAttribute('o-look')?.trim().replace(/^#/, '');
  if (!id) return null;
  const mark = state.scope.getElementById(id)?.closest('.satellite, .vector, [data-orbit-point]');
  if (mark && mark !== box && box.contains(mark)) return mark;
  warnOnce(box, 'o-look:' + id, `o-look="${id}" is not the ID of a mark inside this universe, so the camera looks at ` +
    'the point its o-pan-x and o-pan-y give.');
  return null;
}

// Keep the mark in the middle, wherever its ring or the clock takes it. With
// o-transition the camera travels there first, also to a mark that moves.
export function followCameras(state, laidOut) {
  if (!state.cameras?.size) return;
  let travelling = false;
  for (const [box, camera] of state.cameras) {
    const mark = lookedAt(state, box);
    if (!mark && !camera.mark && !camera.travel) continue;
    const { handle, start } = camera;
    // The points of a compact scene carry the view in their own transform, and
    // with o-transition the stylesheet eases it. Read the mark once it is still.
    const scene = box.hasAttribute('data-orbit-scene');
    const moving = scene && mark?.getAnimations?.() || [];
    if (moving.length) {
      camera.wait ??= Promise.allSettled(moving.map(animation => animation.finished)).then(() => {
        camera.wait = null;
        if (state.cameras?.get(box) === camera) followCameras(state);
      });
      continue;
    }
    const now = state.view.performance.now();
    if (mark !== camera.mark) {
      const { panX = 0, panY = 0, panZ = 0 } = handle.state;
      const time = camera.mark === undefined || scene || state.view.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration(box);
      camera.travel = time ? { from: [panX, panY, panZ], begin: now, time } : null;
      camera.mark = mark;
    }
    const space = scene ? box : box.querySelector(':scope > .depth, :scope > .gravity-spot');
    if (laidOut || !camera.reach) camera.reach = space && reachOf(space);
    const place = mark && space && placeIn(mark, space);
    let to = place && camera.reach ? [place.x, place.y, place.z].map(px => px / camera.reach) : pan.map(key => start[key]);
    if (camera.travel) {
      const { from, begin, time } = camera.travel;
      const t = Math.min(1, (now - begin) / time), eased = t * t * (3 - 2 * t);
      to = to.map((value, i) => from[i] + (value - from[i]) * eased);
      if (t < 1) travelling = true;
      else camera.travel = null;
    }
    handle.set(Object.fromEntries(pan.map((key, i) => [key, to[i]])));
  }
  if (travelling && !state.travelFrame) state.travelFrame = state.view.requestAnimationFrame(() => {
    state.travelFrame = 0;
    followCameras(state);
    state.moved?.();
  });
}

function duration(box) {
  const raw = box.getAttribute('o-transition')?.trim();
  if (raw == null) return 0;
  const match = raw.match(/^(\d+\.?\d*|\.\d+)(ms|s)?$/);
  return match ? Number(match[1]) * (match[2] === 's' ? 1000 : 1) : 500;
}

/** Did something outside take away what the camera of this universe wrote on it? */
export function cameraLost(state, box) {
  return !!state.cameras?.get(box)?.restore(true);
}

export function disposeCameras(state) {
  for (const { handle } of state.cameras?.values() || []) handle.destroy();
  if (state.travelFrame) state.view.cancelAnimationFrame(state.travelFrame);
  state.travelFrame = 0;
  state.cameras = null;
}
