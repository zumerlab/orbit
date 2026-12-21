import { warnOnce } from './orbit-dom.js';
import { plane } from './orbit-geometry.js';

const LINKS = '.gravity-spot[o-center], .satellite[o-aim], .vector[o-aim], [o-link]';
const properties = {
  center: ['center-x', 'center-y'],
  aim: ['aim'],
  link: ['link-x', 'link-y', 'link-width', 'link-angle'],
};

function clear({ node, kind }) {
  for (const name of properties[kind]) node.style.removeProperty('--o-layout-' + name);
  if (kind === 'aim') node.removeAttribute('data-orbit-aimed');
}

function write(node, name, value) {
  const key = '--o-layout-' + name;
  if (node.style.getPropertyValue(key) !== value) node.style.setProperty(key, value);
}

const px = value => Math.round(value * 1000) / 1000 + 'px';
const degrees = (x, y) => Math.atan2(y, x) * 180 / Math.PI + 'deg';

// A target can itself depend on another relationship, even through an ancestor.
// Sort by dependency depth so all reads in a layer precede all its writes.
function plan(scope, nodes) {
  const entries = new Map();
  for (const node of nodes) {
    const kind = node.hasAttribute('o-link') ? 'link' : node.hasAttribute('o-aim') ? 'aim' : 'center';
    const ids = node.getAttribute('o-' + kind).trim().split(/\s+/);
    const targets = ids.map(id => scope.getElementById(id.replace(/^#/, '')));
    const valid = targets.length === (kind === 'link' ? 2 : 1) && targets.every(Boolean);
    // Prepare anchors together before the first layer reads geometry.
    const startAt = valid && kind === 'aim' && node.hasAttribute('o-anchor')
      ? arcAnchor(node, targets[0]) : targets[0];
    entries.set(node, { node, kind, targets, startAt, valid });
  }

  const layers = [];
  function visit(entry) {
    if (entry.depth !== undefined) return entry.depth;
    if (entry.visiting) {
      warnOnce(entry.node, 'link-cycle', 'Circular Orbit relationship. Remove one o-center, o-aim or o-link reference.');
      return -1;
    }
    entry.visiting = true;
    let depth = 0;
    for (const endpoint of [entry.node.parentElement, ...entry.targets]) {
      const dependency = entries.get(endpoint?.closest(LINKS));
      if (!dependency) continue;
      const parent = visit(dependency);
      if (parent < 0) entry.valid = false;
      depth = Math.max(depth, parent + 1);
    }
    entry.depth = entry.valid ? depth : -1;
    if (entry.valid) (layers[depth] ??= []).push(entry);
    else clear(entry);
    return entry.depth;
  }
  for (const entry of entries.values()) visit(entry);
  return { entries, layers };
}

function center(element) {
  if (!element?.getClientRects().length) return null;
  const rect = element.getBoundingClientRect();
  return { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
}

// The host spans the whole ring. A zero-size point in the same shadow
// root follows its CSS transforms, even under perspective. Only targeted
// arcs need a point. Keep the host as the dependency and resize target.
function arcAnchor(node, target) {
  if (node.getAttribute('o-anchor') !== 'mid' || target.localName !== 'o-arc') {
    warnOnce(node, 'anchor', 'Use o-anchor="mid" with o-aim pointing to an <o-arc> ID.');
    return null;
  }
  if (!target._midpoint) return null;
  let marker = target.shadowRoot.getElementById('orbitMid');
  if (!marker) {
    marker = target.ownerDocument.createElement('span');
    marker.id = 'orbitMid';
    marker.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
    target.shadowRoot.append(marker);
  }
  // The arc's SVG viewBox is 0 0 100 100.
  marker.style.left = target._midpoint.x + '%';
  marker.style.top = target._midpoint.y + '%';
  return marker;
}

function measure({ node, kind, targets, startAt }, mappings) {
  if (!node.isConnected || !node.getClientRects().length) return null;
  const container = kind === 'link' ? node.offsetParent : node.parentElement;
  if (!container) return null;
  if (!mappings.has(container)) mappings.set(container, plane(container));
  const mapping = mappings.get(container);
  const local = point => point && mapping?.pointer(point);
  const start = center(startAt);

  if (kind === 'aim') {
    const point = local(start);
    if (!point?.radius) return null;
    const style = node.ownerDocument.defaultView.getComputedStyle(node);
    return [degrees(point.x * Number(style.getPropertyValue('--o-ellipse-x') || 1),
      point.y * Number(style.getPropertyValue('--o-ellipse-y') || 1))];
  }

  if (kind === 'center') {
    const here = local(center(node)), there = local(start);
    if (!here || !there) return null;
    // Apply only the remaining displacement. This preserves the natural origin
    // (including .at-bottom and nested systems) across repeated updates.
    return ['x', 'y'].map(axis => {
      const old = parseFloat(node.style.getPropertyValue('--o-layout-center-' + axis)) || 0;
      const delta = there[axis] - here[axis];
      return px(old + (Math.abs(delta) < .001 ? 0 : delta));
    });
  }

  const end = center(targets[1]);
  if (!start || !end) return null;
  let x, y, dx, dy;
  if (!mapping && container === node.ownerDocument.body) {
    // A static body leaves the initial containing block as the origin.
    const view = node.ownerDocument.defaultView;
    x = px(start.clientX + view.scrollX);
    y = px(start.clientY + view.scrollY);
    dx = end.clientX - start.clientX;
    dy = end.clientY - start.clientY;
  } else {
    const a = local(start), b = local(end);
    if (!a || !b) return null;
    const style = node.ownerDocument.defaultView.getComputedStyle(container);
    const shift = (l, r) => (parseFloat(r) - parseFloat(l)) / 2;
    x = 'calc(50% + ' + px(a.x + shift(style.borderLeftWidth, style.borderRightWidth)) + ')';
    y = 'calc(50% + ' + px(a.y + shift(style.borderTopWidth, style.borderBottomWidth)) + ')';
    dx = b.x - a.x;
    dy = b.y - a.y;
  }
  return [x, y, px(Math.hypot(dx, dy)), degrees(dx, dy)];
}

function draw(links) {
  for (const layer of links.layers) {
    const mappings = new Map();
    const results = layer.map(entry => measure(entry, mappings));
    layer.forEach((entry, index) => {
      const values = results[index];
      if (!values) return clear(entry);
      const { node, kind } = entry;
      properties[kind].forEach((name, i) => write(node, name, values[i]));
      if (kind === 'aim') node.toggleAttribute('data-orbit-aimed', true);
    });
  }
}

function watch(state) {
  const { view, scope } = state;
  const controller = new view.AbortController();
  const links = { controller, frame: 0, watched: new Set(), times: new WeakMap(), animations: 0 };
  // An animation moves its element while its time moves. That covers CSS
  // transitions and animations, element.animate(), a paused animation that a
  // script scrubs and one that follows the scroll. One that ends or is
  // cancelled gives its element back, which moves it too.
  const moving = () => {
    let moved = false, count = 0;
    for (const element of links.watched) {
      for (const animation of element.getAnimations?.() || []) {
        count++;
        const time = animation.currentTime;
        if (links.times.get(animation) === time) continue;
        links.times.set(animation, time);
        moved = true;
      }
    }
    if (count !== links.animations) moved = true;
    links.animations = count;
    return moved;
  };
  const queue = () => {
    if (!links.frame) links.frame = view.requestAnimationFrame(() => {
      links.frame = 0;
      draw(links);
      if (moving()) queue();
    });
  };
  const motion = () => {
    if (moving()) queue();
  };
  links.resize = new view.ResizeObserver(queue);
  links.styles = new view.MutationObserver(records => {
    // Ignore our own properties and driver writes.
    const authored = text => (text || '').replace(/--o-layout-[\w-]+:[^;]+;?\s*/g, '').trim();
    if (records.some(({ target, attributeName, oldValue }) => attributeName !== 'style' ||
      authored(oldValue) !== authored(target.getAttribute('style')))) queue();
  });
  links.motion = motion;
  const options = { capture: true, signal: controller.signal };
  view.addEventListener('scroll', queue, options);
  if (scope.host) scope.addEventListener('scroll', queue, options);
  for (const type of ['animationstart', 'transitionrun']) {
    scope.addEventListener(type, event => { if (links.watched.has(event.target)) motion(); }, options);
  }
  // element.animate() fires no event when it starts. Look a few times a
  // second, which costs a few microseconds while nothing moves.
  links.poll = view.setInterval(() => {
    if (!state.doc.hidden && !links.frame) motion();
  }, 200);
  state.onTime = () => draw(links);
  return links;
}

export function disposeLinks(state) {
  const links = state.links;
  if (!links) return;
  links.controller.abort();
  state.view.clearInterval(links.poll);
  links.styles.disconnect();
  links.resize.disconnect();
  state.view.cancelAnimationFrame(links.frame);
  for (const entry of links.entries.values()) clear(entry);
  state.links = state.onTime = null;
}

export function updateLinks(state) {
  const nodes = state.scope.querySelectorAll(LINKS);
  if (!nodes.length) return disposeLinks(state);
  const links = state.links ??= watch(state);
  const { entries, layers } = plan(state.scope, nodes);
  for (const entry of links.entries?.values() || []) {
    if (entries.get(entry.node)?.kind !== entry.kind) clear(entry);
  }
  links.entries = entries;
  links.layers = layers;
  const watched = new Set();
  for (const { node, targets } of entries.values()) {
    for (let element of [node, ...targets]) {
      while (element && !watched.has(element)) {
        watched.add(element);
        element = element.parentElement || element.getRootNode().host;
      }
    }
  }
  if (watched.size !== links.watched.size || [...watched].some(element => !links.watched.has(element))) {
    links.styles.disconnect();
    links.resize.disconnect();
    links.watched = watched;
    for (const element of watched) {
      links.styles.observe(element, { attributes: true, attributeOldValue: true,
        attributeFilter: ['style', 'hidden', 'class'] });
      if (!element.hasAttribute('o-link')) links.resize.observe(element);
    }
  }
  draw(links);
  // A layout pass is also the moment to notice an animation that started
  // without an event: Orbit.refresh() follows it from its first frame.
  links.motion();
}
