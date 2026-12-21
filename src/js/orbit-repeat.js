import { isScene, sceneChild } from './orbit-scenes.js';
import { orbitNumber, warnOnce } from './orbit-dom.js';

const COPY = 'data-orbit-copy';
const OWNER = Symbol.for('zumer.orbit.repeat.owner.v1');
const LIMIT = 10000;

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

function appendCopies(source, after, count) {
  const template = source.cloneNode(true);
  template.removeAttribute('o-repeat');
  template.setAttribute(COPY, '');
  // The source may already have been expanded. Only clone authored children.
  for (const old of template.querySelectorAll(`[${COPY}]`)) old.remove();
  template.removeAttribute('id');
  for (const child of template.querySelectorAll('[id]')) child.removeAttribute('id');

  const fragment = source.ownerDocument.createDocumentFragment();
  const nested = template.querySelector('[o-repeat]');
  for (let i = 0; i < count; i++) {
    const copy = i === count - 1 ? template : template.cloneNode(true);
    copy[OWNER] = source;
    if (nested) expandRepeats(copy);
    fragment.append(copy);
  }
  after.after(fragment);
}

/** Expand before layout, or on a detached fragment before it is inserted. */
export function expandRepeats(root = globalThis.document) {
  if (!root) return;
  // Owners survive repeated bundle loads. A deep clone of an expanded tree
  // has no owner links, so discard its stale copies and recreate them below.
  const groups = new Map();
  for (const copy of root.querySelectorAll(`[${COPY}]`)) {
    const owner = copy[OWNER];
    if (!owner?.hasAttribute('o-repeat') || owner.parentNode !== copy.parentNode) {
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
        copy.remove();
        continue;
      }
      if (last.nextElementSibling !== copy) last.after(copy);
      last = copy;
      needed--;
    }
    if (needed) appendCopies(source, last, needed);
  }
}
