import { isScene, sceneChild } from './orbit-scenes.js';
import { orbitNumber, warnOnce } from './orbit-dom.js';

const COPY = 'data-orbit-copy';
const OWNER = Symbol.for('zumer.orbit.repeat.owner.v1');
const LIMIT = 10000;
// Attributes that name other elements by ID: HTML's and ARIA's, then Orbit's.
const REFERENCES = ['for', 'form', 'list', 'headers', 'popovertarget', 'commandfor', 'aria-labelledby', 'aria-describedby',
  'aria-controls', 'aria-owns', 'aria-details', 'aria-errormessage', 'aria-flowto', 'aria-activedescendant',
  'o-bind', 'o-toggle', 'o-reset', 'o-link', 'o-aim', 'o-center', 'o-attract', 'o-sync'];
const REFERRING = REFERENCES.map(name => `[${name}]`).join(', ');
const BOUND = /^(#?)([^:\s]+)(:o-[a-z][a-z0-9-]*)$/;
const serials = new WeakMap(); // document → the last number given to a copy's IDs

function parseCount(element) {
  const value = element.getAttribute('o-repeat')?.trim();
  const count = Number(value);
  return /^\d+$/.test(value) && count >= 1 && count <= LIMIT ? count : 0;
}

function countFor(source) {
  // Copies of a nested system have the same diagnostics as its original.
  const warn = message => {
    if (!source.closest(`[${COPY}]`)) warnOnce(source, 'o-repeat', message);
    return 1;
  };
  const parentRing = source.parentElement;
  if (!(isScene(parentRing) && sceneChild(source)) &&
      (!source.matches('.vector, .satellite, .side, o-arc') || !parentRing || orbitNumber(parentRing) === undefined)) {
    return warn('Put o-repeat on a .vector, .satellite, .side or <o-arc> directly inside .orbit or .orbit-N.');
  }
  const count = parseCount(source);
  if (!count) {
    return warn(`o-repeat="${source.getAttribute('o-repeat')}" needs an integer from 1 to ${LIMIT}, including the original.`);
  }

  // A copy can itself contain a system. Bound the product along each path so
  // a pair of individually valid counts cannot allocate millions of nodes.
  const ancestors = [];
  let parent = source.parentElement;
  while ((parent = parent?.closest(`[o-repeat], [${COPY}]`))) {
    const outer = parent[OWNER] || parent;
    ancestors.push(parseCount(outer));
    parent = outer.parentElement;
  }
  let total = 1;
  // An invalid or oversized ancestor was left as a single original.
  for (const n of ancestors.reverse()) if (n && total * n <= LIMIT) total *= n;
  return total * count <= LIMIT ? count : warn(`Nested o-repeat counts may multiply to at most ${LIMIT}.`);
}

const within = element => [element, ...element.querySelectorAll('*')];

// Rewrite the IDs a reference names: "id", "#id" or Orbit's "id:o-attribute".
function rename(value, change) {
  return value.replace(/\S+/g, token => {
    const bound = token.match(BOUND);
    if (bound) return bound[1] + change(bound[2]) + bound[3];
    return token[0] === '#' ? '#' + change(token.slice(1)) : change(token);
  });
}

/** The IDs of the template that something in the template refers to. */
function ownReferences(template) {
  const ids = new Set(within(template).map(element => element.id).filter(Boolean));
  if (!ids.size) return null;
  const used = new Set();
  const note = id => (ids.has(id) && used.add(id), id);
  for (const element of within(template)) {
    if (!element.matches(REFERRING)) continue;
    for (const name of REFERENCES) if (element.hasAttribute(name)) rename(element.getAttribute(name), note);
  }
  return used.size ? used : null;
}

// A copy cannot repeat an ID. IDs that only the page refers to go. IDs that
// the copy itself refers to get a number, so a label keeps its own field and
// a control keeps its own target, in every copy.
function relink(copy, ids, root) {
  const doc = copy.ownerDocument;
  let serial = serials.get(doc) || 1, suffix;
  do suffix = '-' + ++serial; while ([...ids].some(id => root.getElementById?.(id + suffix)));
  serials.set(doc, serial);
  const change = id => ids.has(id) ? id + suffix : id;
  for (const element of within(copy)) {
    if (element.id) {
      if (ids.has(element.id)) element.id += suffix;
      else element.removeAttribute('id');
    }
    if (!element.matches(REFERRING)) continue;
    for (const name of REFERENCES) {
      const value = element.getAttribute(name);
      if (value === null) continue;
      const next = rename(value, change);
      if (next !== value) element.setAttribute(name, next);
    }
  }
}

function appendCopies(source, after, count) {
  const template = source.cloneNode(true);
  template.removeAttribute('o-repeat');
  template.setAttribute(COPY, '');
  // The source may already have been expanded. Only clone authored children.
  for (const old of template.querySelectorAll(`[${COPY}]`)) old.remove();
  const ids = ownReferences(template);
  if (!ids) for (const element of within(template)) element.removeAttribute('id');

  const fragment = source.ownerDocument.createDocumentFragment();
  const nested = template.querySelector('[o-repeat]');
  const root = source.getRootNode();
  for (let i = 0; i < count; i++) {
    const copy = i === count - 1 ? template : template.cloneNode(true);
    if (ids) relink(copy, ids, root);
    copy[OWNER] = source;
    if (nested) expandRepeats(copy);
    fragment.append(copy);
  }
  after.after(fragment);
}

/**
 * Expand before layout, or on a detached fragment before it is inserted.
 * The scheduler passes a set, to learn which parents gained or lost a copy.
 */
export function expandRepeats(root = globalThis.document, changed) {
  if (!root) return;
  // Owners survive repeated bundle loads. A deep clone of an expanded tree
  // has no owner links, so discard its stale copies and recreate them below.
  const groups = new Map();
  for (const copy of root.querySelectorAll(`[${COPY}]`)) {
    const owner = copy[OWNER];
    if (!owner?.hasAttribute('o-repeat') || owner.parentNode !== copy.parentNode) {
      changed?.add(copy.parentNode);
      copy.remove();
      continue;
    }
    if (!groups.has(owner)) groups.set(owner, []);
    groups.get(owner).push(copy);
  }

  for (const source of root.querySelectorAll('[o-repeat]')) {
    // A preceding outer repeat may already have removed this subtree.
    if (!root.contains(source) || source.hasAttribute(COPY)) continue;
    let needed = countFor(source) - 1;
    let last = source;
    // Keep the actual nodes, including custom styling, focus and listeners.
    for (const copy of groups.get(source) || []) {
      if (!needed) {
        changed?.add(copy.parentNode);
        copy.remove();
        continue;
      }
      if (last.nextElementSibling !== copy) {
        changed?.add(source.parentNode);
        last.after(copy);
      }
      last = copy;
      needed--;
    }
    if (needed) {
      changed?.add(source.parentNode);
      appendCopies(source, last, needed);
    }
  }
}
