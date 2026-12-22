# Working on Orbit

Read [the Orbit skill](skills/orbit/SKILL.md) for examples and [the reference](skills/orbit/references/reference.md) for individual properties. Edit those files directly. Claude Code and Codex discover the same folder through project links.

## Layout

- Check `package.json` for the current version. For Orbit 3, start with `o-layout="orbit"` on an ordinary container. Keep the same DOM and native controls across Orbit, Flexbox and Grid.
- Use explicit rings for arcs, ticks, independent radii or depth. Prefer `o-repeat`, `o-bind` and `o-camera` over hand-placed copies or JS controllers. Orbit owns the camera inside a scene. Zumly navigates between views. Orbit Kit 2.2.0 provides ready-made controls.
- Preserve keyboard order, focus and reduced motion. Test compact widths, long labels, RTL, resize and fallback. Release observers and frames when a root detaches.
- In a shared checkout with `../coordinacion/`, read its `README.md` and the Orbit section of `PENDIENTES.md` first. Record changes in `ESTADO.md`, `PENDIENTES.md` and `BITACORA.md` when done. Flag API changes affecting Pulse.

## Verification

- Follow [CONTRIBUTING.md](CONTRIBUTING.md). Run `npm ci` and `npm run compile` for the local build. Use `npm run test:package` for packaged exports and `npm run test:declarative` for layouts. `npm test` compiles and runs the suite. Set `BROWSERS=chromium,firefox,webkit` when all three are installed.
- Run `node scripts/llms.mjs` and `node scripts/search.mjs` after changing docs or skills, then `npm run test:skill`. Keep the skill, reference and download in sync. Verify examples against the build that readers will load.
