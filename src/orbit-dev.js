// Optional side-effect entry. Classic scripts and ESM imports can load in
// either order. Use the running layout's helpers, never a second scheduler.
import { createInspector } from './js/orbit-inspector.js';

const key = Symbol.for('zumer.orbit.dev.v1');
if (typeof document !== 'undefined' && !document[key]) {
  document[key] = (state, helpers) => {
    const active = element => helpers.composedClosest(element, '.dev-orbit');
    const rings = [...state.rings].filter(active);
    const flows = [...state.flows].filter(active);
    if (!rings.length && !flows.length) {
      state.inspector?.destroy();
      return;
    }
    state.inspector ??= createInspector(state, helpers);
    state.inspector.update(rings, flows);
  };
  globalThis.Orbit?.ready?.();
}
