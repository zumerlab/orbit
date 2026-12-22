// What is written and does nothing says so. Each element is read once, when
// its ring first shows up: from then on, an attribute that comes and goes is
// someone's decision.
import { orbitNumber, warnOnce } from './orbit-dom.js';

const CLOCK = ['o-speed', 'o-acceleration', 'o-phase', 'o-paused', 'o-ratio', 'o-direction', 'o-progress'];
const CAMERA = ['o-yaw', 'o-pitch', 'o-zoom', 'o-pan-x', 'o-pan-y', 'o-look', 'o-perspective'];
// The layout that reads each of these, on the ring.
const SHAPE = {
  'o-turns': 'spiral', 'o-path-ratio': 'spiral', 'o-exponent': 'superellipse', 'o-path': 'path', 'o-bezier': 'bezier',
  'o-columns': 'grid', 'o-gravity': 'force', 'o-repel': 'force', 'o-fit-gap': 'fit',
};
// The same, on its marks.
const MARK = { 'o-at': 'path', 'o-mass': 'force', 'o-pin': 'force', 'o-attract': 'force', 'o-position': 'cartesian' };
const REFERENCE = { 'o-aim': 1, 'o-center': 1, 'o-attract': 1, 'o-link': 2 };
const KNOWN = [...CLOCK, ...CAMERA, ...Object.keys(SHAPE), ...Object.keys(MARK), ...Object.keys(REFERENCE), 'o-period', 'o-sync', 'o-travel',
  'o-layout', 'o-render', 'o-transition', 'o-camera', 'o-repeat', 'o-weight', 'o-anchor', 'o-bind', 'o-toggle', 'o-reset'];

const ANGLES = ['--o-from', '--o-range'];
const LENGTHS = ['--o-force', '--o-alignment'];
const NUMBERS = ['--o-size-ratio', '--o-ellipse-x', '--o-ellipse-y', '--o-fit-range', '--o-direction', '--o-gap', '--o-max', '--o-progress', '--o-zoom-grow'];
const PROPERTIES = [...ANGLES, ...LENGTHS, ...NUMBERS, '--o-track', '--o-track-width', '--o-trail', '--o-trail-width', '--o-fill', '--o-stroke', '--o-stroke-width',
  '--o-back-fill', '--o-back-stroke', '--o-color', '--o-z', '--o-angle', '--o-offset', '--o-tilt-x', '--o-tilt-y', '--o-tilt-z', '--o-transform-custom', '--o-fit-gap', '--o-scene-radius'];
// What a gravity spot does not take from its universe, and what a ring reads for all of its marks.
const OWN = ['--o-force', '--o-from', '--o-range', '--o-size-ratio', '--o-gap', '--o-max', '--o-direction', '--o-fit-range', '--o-ellipse-x', '--o-ellipse-y'];
const LINES = ['--o-track', '--o-track-width', '--o-zoom-grow'];
// A property of Orbit's in a style attribute, and not one that the layout writes.
const WRITES = /--o-(?!layout-)/;
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

// One letter more, one less, another one, or two that changed places.
function isTypo(a, b) {
  let from = 0, to = 0;
  while (from < a.length && a[from] === b[from]) from++;
  while (to < Math.min(a.length, b.length) - from && a.at(-1 - to) === b.at(-1 - to)) to++;
  const left = a.slice(from, a.length - to), right = b.slice(from, b.length - to);
  return Math.max(left.length, right.length) === 1 || left.length === 2 && left === right[1] + right[0];
}
/** The name in a list that this one was meant to be, when they are one letter apart. */
export const meant = (name, list) => list.includes(name) ? null : list.find(known => isTypo(name, known));

const name = element => `<${element.localName}${[...element.classList].slice(0, 3).map(token => ' .' + token).join('')}>`;

function attributes(state, element) {
  let names = element.getAttributeNames();
  if (!names.some(key => key.startsWith('o-'))) return;
  names = names.filter(key => key.startsWith('o-'));
  const has = key => element.hasAttribute(key), parent = element.parentElement;
  const said = new Set();
  const say = (key, text) => {
    said.add(key);
    warnOnce(element, 'hint:' + key, `${key} on ${name(element)} does nothing: ${text}`);
  };
  const ring = state.rings.has(element), item = state.rings.has(parent);
  const universe = element.matches('.bigbang, [data-orbit-scene]');
  for (const key of names) {
    if (!KNOWN.includes(key)) {
      const near = meant(key, KNOWN);
      if (near) say(key, `did you mean ${near}?`);
      else if (PROPERTIES.includes('--' + key)) say(key, `it is a CSS property. Write style="--${key}: ${element.getAttribute(key) || '…'}${ANGLES.includes('--' + key) && NUMBER.test(element.getAttribute(key)) ? 'deg' : ''}".`);
    } else if (CLOCK.includes(key) || ['o-period', 'o-sync', 'o-travel'].includes(key)) {
      if (!ring) say(key, 'a clock goes on a ring, such as .orbit-8, and takes everything on it.');
      else if (CLOCK.includes(key) && !has('o-period') && !has('o-sync')) say(key, 'the ring has no clock. Add o-period="10s", or o-sync with the ID of a ring that has one.');
    } else if (CAMERA.includes(key)) {
      if (!universe) say(key, 'the camera goes on the .bigbang, with o-camera.');
      else if (!has('o-camera')) say(key, 'it needs o-camera on the same element. With o-camera="none" the visitor cannot move the view by hand.');
    } else if (key === 'o-camera') {
      if (!universe) say(key, 'the camera goes on the .bigbang.');
    } else if (SHAPE[key]) {
      if (!ring) say(key, 'it goes on a ring, such as .orbit-8.');
      else if (!has('o-layout') && !element.matches('.auto-fit')) say(key, `it needs o-layout="${SHAPE[key]}" on the same ring.`);
    } else if (MARK[key]) {
      if (!item) say(key, `it goes on a .satellite of a ring with o-layout="${MARK[key]}".`);
      else if (!parent.hasAttribute('o-layout')) say(key, `its ring needs o-layout="${MARK[key]}".`);
    } else if (key === 'o-render') {
      if (!ring && !element.matches('.bigbang')) say(key, 'it goes on a ring, such as .orbit-8, or on the .bigbang for all of its rings.');
      else if (element.getAttribute(key).trim() !== 'canvas') say(key, 'its value is canvas. Write o-render="canvas".');
    } else if (key === 'o-layout') {
      if (!ring && element.matches('.gravity-spot, .bigbang')) say(key, 'the layout goes on a ring inside it, such as .orbit-8.');
    } else if (key === 'o-weight') {
      if (ring && !item) say(key, 'it goes on each .satellite or .vector, and is the gap after it.');
    } else if (key === 'o-anchor') {
      if (!has('o-aim')) say(key, 'it needs o-aim on the same element, with the ID of an <o-arc>.');
    } else if (key === 'o-aim') {
      if (!element.matches('.satellite, .vector')) say(key, 'it goes on a .satellite or a .vector.');
    } else if (key === 'o-center') {
      if (!element.matches('.gravity-spot')) say(key, 'it goes on a .gravity-spot.');
    } else if (key === 'o-transition') {
      if (ring && !/^\s*(?:(?:\d*\.)?\d+m?s\s*)?$/.test(element.getAttribute(key))) warnOnce(element, 'hint:' + key, `o-transition="${element.getAttribute(key)}" needs a time such as 400ms. Using 500ms.`);
      else if (element.matches('.bigbang') && !has('o-camera')) say(key, 'on a .bigbang it eases the camera, and there is no o-camera.');
    }
    if (REFERENCE[key] && !said.has(key)) references(state, element, key);
  }
}

function references(state, element, key) {
  const ids = element.getAttribute(key).trim().split(/\s+/).filter(Boolean);
  if (ids.length !== REFERENCE[key]) {
    warnOnce(element, 'hint-id:' + key, `${key}="${element.getAttribute(key)}" needs ${REFERENCE[key] === 2 ? 'two IDs, separated by a space' : 'one ID'}.`);
    return;
  }
  const missing = ids.find(id => !state.scope.getElementById(id.replace(/^#/, '')));
  if (missing) warnOnce(element, 'hint-id:' + key, `${key}="${element.getAttribute(key)}": there is no element with the ID ${missing.replace(/^#/, '')} yet.`);
}

// A unit that is missing leaves a whole ring without a place, and CSS says nothing about it.
// A value that comes from the gravity spot is told once, there. There can be thousands of marks: only what is written on them counts.
function properties(element, above, mark) {
  const view = element.ownerDocument.defaultView, styles = mark ? null : view.getComputedStyle(element), outer = above && view.getComputedStyle(above);
  const read = key => {
    const own = element.style.getPropertyValue(key).trim();
    if (own || !styles) return own;
    const value = styles.getPropertyValue(key).trim();
    return (outer && outer.getPropertyValue(key).trim() === value ? '' : value);
  };
  const say = (key, text) => warnOnce(element, 'hint:' + key, `${key}: ${read(key)} on ${name(element)} ${text}`);
  for (const key of ANGLES) if (NUMBER.test(read(key))) say(key, `needs a unit: ${key}: ${read(key)}deg.`);
  for (const key of LENGTHS) {
    const value = read(key);
    if (NUMBER.test(value)) say(key, `needs a unit: ${key}: ${value}px.`);
    else if (key === '--o-force' && /^[\d.]+%$/.test(value)) say(key, `cannot be a percentage. Use a length, or a part of the universe: ${key}: ${parseFloat(value)}cqmin.`);
  }
  for (const key of NUMBERS) {
    const value = read(key);
    if (/^[+-]?[\d.]+(?:%|[a-z]+)$/i.test(value) || /^(?:c?cw|true|false|reverse)$/.test(value)) say(key, `needs a number without a unit${key === '--o-direction' ? ': 1 or -1' : ''}.`);
  }
  for (const key of element.style) if (key.startsWith('--o-') && !key.startsWith('--o-layout-')) {
    const near = meant(key, PROPERTIES);
    if (near) say(key, `does nothing: did you mean ${near}?`);
  }
}

// A property on the wrong side of the element that reads it.
function misplaced(element, keys, text) {
  for (const key of keys) if (element.style.getPropertyValue(key)) warnOnce(element, 'hint:' + key, `${key} on ${name(element)} does nothing: ${text}`);
}

// range-N, from-N and angle-N are whole degrees up to 360. Any other number has no rule.
function scales(element) {
  for (const token of element.classList) {
    const [, scale, degrees] = token.match(/^(range|from|angle)-(\d+(?:\.\d+)?)$/) || [];
    if (scale && (degrees > 360 || degrees % 1)) {
      warnOnce(element, 'class:' + token, `.${token} on ${name(element)} ${scale === 'angle' ? 'does not place it' : 'does nothing'}: ${scale}-N goes from 0 to 360` +
        (scale === 'angle' ? '.' : `, in whole degrees. For another angle, write style="--o-${scale}: ${degrees}deg".`));
    }
  }
}

function trails(ring) {
  if (!ring.style.getPropertyValue('--o-trail') || ring.matches('[o-period], [o-sync]') || ring.querySelector('[o-period], [o-sync]')) return;
  warnOnce(ring, 'hint:--o-trail', `--o-trail on ${name(ring)} does nothing: a trail is where the clock brings a mark from. Add o-period="10s".`);
}

// Buttons straight on a ring, or a class with a typo: all of them end up at the center, one over the other.
function unplaced(ring) {
  if (ring.hasAttribute('data-orbit-scene')) return;
  const children = [...ring.children].filter(child => !child.matches('[data-orbit-measure], [o-link], script, style, template'));
  if (!children.length || children.some(child => child.matches('.satellite, .vector, .side, o-arc, o-progress') || orbitNumber(child) !== undefined)) return;
  warnOnce(children[0], 'ring-child', `Nothing on ${name(ring)} is placed: a ring holds .satellite, .vector, .side, <o-arc> and <o-progress>, and it has ${name(children[0])}. ` +
    (children[0].localName === 'button' || children[0].localName === 'a' ? `Add the class: <${children[0].localName} class="satellite">.` : 'Wrap it: <div class="satellite">…</div>.'));
}

/** Read what a new ring has written on it, on its marks and on what holds it. */
export function hint(state, fresh) {
  const around = new Set();
  for (const ring of fresh) {
    attributes(state, ring);
    trails(ring);
    scales(ring);
    unplaced(ring);
    const spot = ring.parentElement, box = spot?.closest('.bigbang');
    if (spot?.matches('.gravity-spot') && !around.has(spot)) {
      around.add(spot);
      attributes(state, spot);
      properties(spot, null);
    }
    properties(ring, spot);
    if (box && !around.has(box)) {
      around.add(box);
      attributes(state, box);
      if (!box.matches('.gravity-spot')) misplaced(box, OWN, 'every .gravity-spot starts over. Write it there.');
    }
    for (const mark of ring.children) if (!mark.hasAttribute('data-orbit-copy')) {
      attributes(state, mark);
      if (WRITES.test(mark.getAttribute('style'))) {
        properties(mark, null, true);
        if (!mark.querySelector('.gravity-spot')) misplaced(mark, LINES, 'it goes on the ring.');
      }
      if (mark.classList.length > 1) scales(mark);
    }
  }
}

/** The same for what is not on a ring: a container of its own, a control or a line. */
export function hintOutside(state) {
  for (const flow of state.flows) {
    attributes(state, flow);
    for (const key of ['--o-track', '--o-trail']) if (flow.style.getPropertyValue(key)) warnOnce(flow, 'hint:' + key, `${key} on ${name(flow)} does nothing: it draws on the rings of a .gravity-spot, such as .orbit-8.`);
  }
  if (state.doc.readyState === 'loading') return;
  for (const child of state.scope.querySelectorAll('.bigbang:not(.gravity-spot) > :is(.orbit, [class*="orbit-"]), .gravity-spot > .satellite')) {
    if (child.matches('.satellite') && child.parentElement.matches('.gravity-spot')) {
      warnOnce(child, 'spot-child', `${name(child)} is in a .gravity-spot but not on a ring, so nothing places it. Put it on one: <div class="orbit-6">…</div>.`);
    } else if (orbitNumber(child) !== undefined && !child.matches('.gravity-spot')) {
      warnOnce(child, 'hint:spot', `${name(child)} is straight in a .bigbang, so it is not a ring yet. Put a <div class="gravity-spot"> between them.`);
    }
  }
  for (const line of state.scope.querySelectorAll('[o-link]')) references(state, line, 'o-link');
  for (const node of state.scope.querySelectorAll('[o-bind]:not(button, input, select), :is([o-toggle], [o-reset]):not(button)')) {
    const key = ['o-bind', 'o-toggle', 'o-reset'].find(known => node.hasAttribute(known));
    warnOnce(node, 'hint:' + key, `${key} on ${name(node)} does nothing: it goes on a <button>${key === 'o-bind' ? ', an <input> or a <select>' : ''}.`);
  }
}
