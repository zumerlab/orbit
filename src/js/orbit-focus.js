import { camera } from './orbit-camera.js';
import { plane, project } from './orbit-geometry.js';

const scene = '.bigbang[o-camera]';
const actions = '[o-focus], [o-back], [o-reset]';
const thresholds = '[o-min-zoom], [o-max-zoom]';
const native = 'button, a[href], input, select, textarea, summary';
const controls = native + ', label, [contenteditable], [tabindex], [role=button], [role=slider]';
const hidden = 'data-orbit-zoom-hidden';
const focused = 'data-orbit-focused';
const offset = '--o-layout-focus-';

function number(element, name, fallback) {
  const raw = element.getAttribute('o-' + name)?.trim();
  return raw && Number.isFinite(Number(raw)) ? Number(raw) : fallback;
}

// Pan the whole scene in the camera's plane, leaving the ring coordinates
// untouched. A point at depth moves by a different amount under perspective.
// Sample that ratio with the first move, then correct the residual once.
function center(box, target) {
  const frame = plane(box);
  if (!frame) return;
  const locate = () => {
    const screen = project(target, { x: 0, y: 0 });
    return screen && frame.pointer(screen);
  };
  const before = locate();
  if (!before || before.radius < .05) return;
  const x = parseFloat(box.style.getPropertyValue(offset + 'x')) || 0;
  const y = parseFloat(box.style.getPropertyValue(offset + 'y')) || 0;
  const move = ratio => {
    box.style.setProperty(offset + 'x', x - before.x * ratio + 'px');
    box.style.setProperty(offset + 'y', y - before.y * ratio + 'px');
  };
  move(1);
  const after = locate();
  if (!after || after.radius < .05) return;
  const distance = Math.hypot(before.x - after.x, before.y - after.y);
  if (distance > .001) move(before.radius / distance);
}

// Do not let an inner control or another camera activate an outer satellite.
function actionFor(event, box) {
  for (const node of event.composedPath()) {
    if (node === box || node.matches?.(scene)) break;
    if (node.matches?.(actions)) return node;
    if (node.matches?.(controls)) break;
  }
}

function attach(box, view) {
  const events = new view.AbortController();
  const { signal } = events;
  const history = [];
  const added = new Map();
  const ranges = new Map();
  const controller = camera(box, { onChange: render });
  const defaults = controller.state;
  const home = {};
  let active;

  function render({ zoom } = controller.state) {
    for (const [node, [min, max]] of ranges) {
      node.toggleAttribute(hidden, zoom < min || zoom >= max);
    }
    const target = history.at(-1)?.target;
    if (active !== target) {
      active?.removeAttribute(focused);
      active = target;
      active?.setAttribute(focused, '');
      if (!active) {
        box.style.removeProperty(offset + 'x');
        box.style.removeProperty(offset + 'y');
      }
    }
    if (active) center(box, active);
  }

  function navigate(next, trigger) {
    const previous = controller.state;
    controller.set(next);
    // Selecting a different point at the same zoom does not fire onChange.
    if (Object.keys(next).every(key => previous[key] === controller.state[key])) render();
    const destination = trigger?.getClientRects().length ? trigger : box;
    destination.focus({ preventScroll: true });
  }

  function back(reset) {
    const entry = reset ? history[0] : history.at(-1);
    if (!reset && !entry) return;
    history.length = reset ? 0 : history.length - 1;
    navigate(reset ? home : entry.previous, entry?.trigger);
  }

  box.addEventListener('click', event => {
    const trigger = actionFor(event, box);
    if (!trigger || event.defaultPrevented || trigger.matches(':disabled, [aria-disabled=true]')) return;
    event.preventDefault();
    if (trigger.hasAttribute('o-reset')) return back(true);
    if (trigger.hasAttribute('o-back')) return back(false);
    const target = trigger.closest('.satellite');
    if (!target || !box.contains(target) || target === active) return;
    const previous = controller.state;
    const zoom = number(trigger, 'focus', previous.zoom * 2);
    history.push({ target, trigger, previous });
    navigate({ zoom });
  }, { signal });

  // Capture Home before the underlying camera handles its own reset.
  box.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest(scene) !== box) return;
    if (event.key === 'Home' && event.target === box) {
      event.preventDefault();
      back(true);
    } else if (event.key === 'Escape' && history.length &&
        !event.target.matches('input, textarea, select, [contenteditable]')) {
      event.preventDefault();
      back(false);
    } else if (event.key === 'Enter' || event.key === ' ') {
      const trigger = actionFor(event, box);
      if (!trigger || trigger.matches(native)) return;
      event.preventDefault();
      if (!event.repeat) trigger.click();
    }
  }, { signal, capture: true });

  function restore(node, names) {
    for (const name of names) node.removeAttribute(name);
    added.delete(node);
  }

  function sync() {
    const belongs = node => node.closest(scene) === box;
    for (const [node, names] of added) {
      if (!belongs(node) || !node.matches(actions)) restore(node, names);
    }
    for (const node of ranges.keys()) {
      if (!belongs(node) || !node.matches(thresholds)) {
        node.removeAttribute(hidden);
        ranges.delete(node);
      }
    }
    for (const node of box.querySelectorAll(actions + ', ' + thresholds)) {
      if (!belongs(node)) continue;
      if (node.matches(thresholds)) {
        ranges.set(node, [number(node, 'min-zoom', -Infinity), number(node, 'max-zoom', Infinity)]);
      }
      if (!node.matches(actions) || node.matches(native) || added.has(node)) continue;
      const names = [];
      if (!node.hasAttribute('tabindex')) names.push('tabindex');
      if (!node.hasAttribute('role')) names.push('role');
      for (const name of names) node.setAttribute(name, name === 'role' ? 'button' : '0');
      added.set(node, names);
    }

    // Refresh only edited attributes. Ordinary layout passes must preserve
    // interactive rotation, zoom and the visitor's path through the scene.
    const next = {};
    for (const key of Object.keys(defaults)) {
      const value = number(box, key, defaults[key]);
      if (value !== home[key]) next[key] = home[key] = value;
    }
    if (history.some(({ target, trigger }) => !belongs(target) || !target.contains(trigger) ||
        !trigger.hasAttribute('o-focus'))) {
      history.length = 0;
      Object.assign(next, home);
    }
    controller.set(next);
    render();
  }

  function destroy() {
    events.abort();
    active?.removeAttribute(focused);
    box.style.removeProperty(offset + 'x');
    box.style.removeProperty(offset + 'y');
    for (const node of ranges.keys()) node.removeAttribute(hidden);
    for (const [node, names] of added) restore(node, names);
    controller.destroy();
  }

  return { sync, destroy };
}

export function updateFocus(state) {
  const cameras = state.focus ??= new Map();
  for (const [box, instance] of cameras) {
    if (box.matches(scene) && box.getRootNode() === state.scope) continue;
    instance.destroy();
    cameras.delete(box);
  }
  // Controls can be siblings of the rings. A threshold change may reach
  // this flush without any dirty rings.
  for (const box of state.scope.querySelectorAll(scene)) {
    if (!cameras.has(box)) cameras.set(box, attach(box, state.view));
    cameras.get(box).sync();
  }
}

export function disposeFocus(state) {
  if (!state.focus) return;
  for (const instance of state.focus.values()) instance.destroy();
  state.focus.clear();
}
