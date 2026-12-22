# Contributing to Orbit

Thanks for helping. Bug reports, examples and pull requests are all welcome. Ask questions in [Discussions](https://github.com/zumerlab/orbit/discussions) or the [Telegram group](https://t.me/ZumlyCommunity), and report bugs in [Issues](https://github.com/zumerlab/orbit/issues) with the smallest HTML that shows the problem.

## Set up

```sh
npm ci
npm run docs
```

`npm run docs` compiles the source and serves the documentation site in [`docs/`](docs/), at <http://127.0.0.1:5174> with the local build. Recompile with `npm run compile` after a change and reload the page.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/scss/` | Geometry and appearance. `_bigbang.scss` and `_gravity-spot.scss` define the universe model; `_orbit-class.scss` the lanes; `_satellite.scss`, `_vector.scss`, `_side.scss` the elements; `_utilities.scss` the helper classes. |
| `src/scss/_depth.scss`, `_spatial.scss` | Layer offsets, tilted rings, the shared camera, spheres, helices and lit markers. |
| `src/js/orbit-scenes.js`, `src/scss/_scenes.scss` | Place the direct children of a scene in 3D and expose their positions to CSS. |
| `src/js/orbit-layout.js` | Discovers rings, assigns indices and weighted spacing, and batches DOM updates per frame. It also decides what a change redraws: `node test/invalidation.mjs` counts the drawings. |
| `src/js/orbit-dom.js`, `orbit-repeat.js`, `orbit-diagnostics.js` | Shared DOM helpers, expansion of `o-repeat` and developer checks for collisions and 3D controls. |
| `src/orbit-dev.js`, `src/js/orbit-inspector.js`, `orbit-guides.js` | Optional inspector entry, measurements and SVG. Run `node test/dev.mjs` after compiling. |
| `src/js/orbit-geometry.js`, `orbit-camera.js` | Mark positions, projection, local pointer coordinates and both camera entry points, `o-camera` and `Orbit.camera()`. |
| `src/js/orbit-render.js` | Measures the marks of a ring with `o-render="canvas"` and paints them. See the [proposal](proposals/canvas-camera/README.md). |
| `src/js/orbit-travel.js` | Reads the curve of a lane, takes its marks along it with `o-travel` and draws it on the canvas. |
| `src/js/orbit-controls.js`, `src/scss/_presets.scss` | Bind native controls with `o-bind`, switch layouts with `o-layout` and animate satellite transforms. |
| `src/js/orbit-fit.js`, `orbit-forces.js`, `orbit-paths.js` | Measure labels, settle force layouts and sample curves. The matching SCSS partials apply positions. |
| `src/js/orbit-time.js`, `orbit-links.js` | Synchronize rings and connect targets across universes. |
| `src/js/orbit-base.js`, `orbit-arc.js`, `orbit-progress.js` | The `<o-arc>` and `<o-progress>` elements and their SVG paths. |
| `src/js/orbit-resize.js` | Assembles the public `Orbit` API, including `ready()`, `refresh()` and `resize()`. |
| `src/types/` | TypeScript declarations, copied to `dist/`. Update them with any public API change. |
| `src/elements.mjs` | Attributes and CSS properties of the custom elements. The build turns it into `custom-elements.json` and the VS Code data file. |
| `docs/` | The documentation site (plain HTML, GitHub Pages). `docs/demos/` has the full-page examples. `npm run docs:sync` copies the build into `docs/orbit/`. |
| `docs/lab/` | Experiments, one page each, on a build that can be ahead of the release. `npm run docs:lab` compiles your branch and copies it into `docs/lab/orbit/`. |
| `scripts/version.mjs` | Points the CDN snippets of the docs and the skill at the version in `package.json`. `npm run test:skill` fails when one names another version. |
| [`docs/layouts.html`](docs/layouts.html) | A weekly schedule that switches between three layouts and a comparison of three color pickers. |
| [`docs/craft/declarative.html`](docs/craft/declarative.html) | Editable examples for layout switches, fitting, forces, time, the [3D camera](docs/craft/declarative.html#camera), paths and links. |
| `test/` | Package, browser, shadow DOM, layout, spatial and demo tests. |

## Guidelines

- Explain the metaphor through the code. A `.bigbang` defines the universe, a `.gravity-spot` gives the rings a center and `.orbit-N` selects a lane. The default reach sets the diameter of `.orbit-12`. Size radial features in lanes.
- Check descriptions against the SCSS, the runtime and the example readers can edit. After changing documentation or skills, run `node scripts/llms.mjs`, `node scripts/search.mjs` for the search of the site, and `npm run test:skill`.
- Keep the Orbit camera scoped to a single 3D projection. `o-yaw`, `o-pitch`, `o-zoom` and `o-perspective` control orientation, optical scale and viewing distance. `o-pan-x`, `o-pan-y` and `o-look` choose the point it looks at. What changes where you look from belongs here. What changes what is on screen belongs in [Zumly](https://github.com/zumerlab/zumly), which handles navigation between views.
- Library defaults that people commonly override belong in zero-specificity `:where()` rules, or in the `.gravity-spot` defaults so they cascade.
- When a mistake is easy to make, report it once with `warnOnce()` from `orbit-dom.js`, with the fix in the message. Structural checks run inside `.dev-orbit`, and on the whole page once the development build (`orbit-dev.js`) is loaded. Outlines, collision checks and the inspector stay with the class.
- Write code, comments and demo text in English.
- Add a test in `test/` for every fixed bug or new behavior.
- Keep declarative attributes and ID references scoped to the document or shadow root. Use `--o-layout-*` for runtime position writes so they do not schedule another layout. Release observers, frames and owned styles on teardown.
- A change redraws the rings and arcs that hold the changed element and the ones inside it. Keep it that way: mark what a change reaches instead of everything, and add the case to `test/invalidation.mjs`.
- Build SVG and other markup node by node and keep styles in constructed stylesheets, so Orbit runs under a strict Content-Security-Policy. `node test/csp.mjs` checks it.

## Test

```sh
npx playwright install chromium firefox webkit
BROWSERS=chromium,firefox,webkit npm test
```

`npm test` compiles first and uses Chromium unless `BROWSERS` is set. For a focused run after compiling, use `npm run test:package`, `npm run test:browser`, `npm run test:shadow`, `npm run test:layout` or `npm run test:spatial`. The spatial suite checks 3D geometry, projection and camera input.

Run `npm run test:declarative` after compiling to check the declarative features. Run `node test/flow.mjs` for ordinary containers and `node test/radial-comparison.mjs` for the [CSS comparison](proposals/radial-layout/README.md). To check just the camera attributes, run `node test/declarative-camera.mjs`. Use `BROWSERS=chromium,firefox,webkit` for cross-browser checks.

Run `npm run test:demos` separately in a second terminal with the docs server running. It checks the gallery, inspectors, benchmark, observatory, layout comparison and declarative examples in Chromium. If you change the server port, set the same `PORT` for the tests.

## Release

Orbit compiles its CSS, JavaScript, types and editor data into `dist/`: a classic script, an ES module and a CommonJS module from the same entry. Run `npm run compile` to build those files alone. The `prepack` hook runs that compilation automatically for both `npm pack` and `npm publish`.

Start on a clean `main` with the latest tags and run the tests.

1. `npm run bump:dry` previews the version change.
2. `npm run bump` runs the interactive version prompt. `npm version` creates the local version commit and tag, then `postversion` updates `CHANGELOG.md`. Review the entry before continuing. Before the commit, the `version` hook compiles, copies the build into `docs/orbit/`, points the CDN snippets at the new version and regenerates the `llms` files and the search index, so the commit includes them.
3. `npm run release` commits only `CHANGELOG.md` and pushes the branch and annotated tags to GitHub.
4. `npm publish --access public` publishes the package to npm as a separate step.

To inspect the package before publishing, use `npm pack --dry-run`. To save a tarball locally, use `npm run build`. Both run `prepack`.
