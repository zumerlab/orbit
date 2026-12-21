// Shared DOM helpers for discovery, repetition and developer diagnostics.
export function orbitNumber(element) {
  for (const token of element.classList || []) {
    if (/^orbit-\d+$/.test(token)) return Number(token.slice(6));
  }
  return element.classList?.contains('orbit') ? null : undefined;
}

/**
 * A hidden element has no box, so it takes no slot. hidden="until-found"
 * keeps its box, as it does in the browser.
 */
export const HIDDEN = '[hidden]:not([hidden="until-found" i])';

const WARNED = Symbol.for('zumer.orbit.warned.v1');

/** Log a message once per element and key, so layout loops never flood the console. */
export function warnOnce(element, key, message) {
  const seen = element[WARNED] || (element[WARNED] = new Set());
  if (seen.has(key)) return;
  seen.add(key);
  console.warn(`[orbit] ${message}`);
}

/** closest() that also climbs out of shadow roots, like container queries do. */
export function composedClosest(element, selector) {
  for (let current = element; current; current = current.parentElement || current.getRootNode?.().host) {
    if (current.matches?.(selector)) return current;
  }
  return null;
}

const SVG = 'http://www.w3.org/2000/svg';

/**
 * An SVG element built node by node. Orbit never parses an HTML string, so a
 * page that requires Trusted Types can load it.
 */
export function svgElement(doc, name, attributes = {}, children = []) {
  const element = doc.createElementNS(SVG, name);
  for (const key of Object.keys(attributes)) element.setAttribute(key, attributes[key]);
  element.append(...children);
  return element;
}

const SHEETS = new WeakMap(); // document → Map(CSS text → CSSStyleSheet)

/**
 * Style a shadow root with a constructed stylesheet, one per document for
 * every element that uses the same CSS. A Content-Security-Policy without
 * 'unsafe-inline' blocks a <style> element, but not this. Call it again after
 * the root moves to another document: a stylesheet stays with the document
 * that made it.
 */
export function adoptStyles(root, css) {
  const doc = root.ownerDocument;
  try {
    let known = SHEETS.get(doc);
    if (!known) SHEETS.set(doc, known = new Map());
    let sheet = known.get(css);
    if (!sheet) {
      sheet = new doc.defaultView.CSSStyleSheet();
      sheet.replaceSync(css);
      known.set(css, sheet);
    }
    // Ours goes first, so a stylesheet the page adds to the root wins.
    if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [sheet, ...root.adoptedStyleSheets];
    root.querySelector('style[data-orbit-styles]')?.remove();
    return;
  } catch (error) { /* No constructed stylesheets here: use a <style> element. */ }
  if (root.querySelector('style[data-orbit-styles]')) return;
  const style = doc.createElement('style');
  style.setAttribute('data-orbit-styles', '');
  style.textContent = css;
  root.prepend(style);
}
