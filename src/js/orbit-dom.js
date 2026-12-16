// Shared DOM helpers for discovery, repetition and developer diagnostics.
export function orbitNumber(element) {
  for (const token of element.classList || []) {
    if (/^orbit-\d+$/.test(token)) return Number(token.slice(6));
  }
  return element.classList?.contains('orbit') ? null : undefined;
}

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
