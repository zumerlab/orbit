<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="orbit-logo-blanco.svg">
    <img src="orbit-logo-negro.svg" alt="Orbit" width="120">
  </picture>
</p>

# Orbit

**Orbit is a radial layout system for HTML.** Use Flexbox to arrange tools along an axis, Grid to align rows and columns, and Orbit to place elements around a center.

A calendar grid helps you find a date. A circle makes it obvious that Sunday and Monday are neighbors. [Try the same seven checkboxes in all three layouts](docs/layouts.html) and edit the source.

## One container

With the Orbit 3 stylesheet and runtime, put `o-layout="orbit"` on an ordinary HTML container. Each direct child keeps its identity, input state and place in the tab order.

```html
<nav o-layout="orbit" aria-label="Sections">
  <a href="#news">News</a>
  <a href="#events">Events</a>
  <a href="#people">People</a>
  <a href="#places">Places</a>
</nav>
```

```css
nav {
  width: min(100%, 20rem);
  gap: .75rem;
  flex-wrap: wrap;
  grid-template-columns: repeat(2, 1fr);
}
```

Change the attribute to `flex` or `grid` to use the browser’s Flexbox or Grid implementation. The radial mode fits upright items to the available space and falls back to a wrapping row when space runs out. Set `--o-from` and `--o-range` to describe an arc. Add `.at-center` to one child to reserve the middle.

[Try the live comparison](https://zumerlab.com/orbit/layouts.html). Orbit is a library. The [independent CSS discussion draft](proposals/radial-layout/README.md) explores what a native radial layout would need.

## Multiple rings and depth

Give each ring a radius and add your own buttons, links or labels. CSS handles the geometry and styling. A small JavaScript runtime updates numbering, spacing and SVG arcs as the DOM changes. You can nest a responsive watch face, radial menu or 3D view inside a regular Flexbox or Grid layout.

[Documentation and examples](https://zumerlab.com/orbit/) · [npm](https://www.npmjs.com/package/@zumer/orbit)

## Why Orbit

**Orbit is not a chart library.** It is a third layout mode, next to Flexbox and Grid, for placing real HTML around a center.

### What makes it different

Chart libraries draw on a canvas or in SVG. Orbit places real buttons, links and inputs: they work with the keyboard, a screen reader reads them and ordinary CSS styles them. Doing that by hand takes trigonometry, transforms and a layout that does not break on a narrow screen. That is the part nobody wants to write.

### New since 3.4

These changes bring Orbit closer to that idea.

- **Less structure.** A gauge is one tag, `<o-progress>`. A whole dial follows one value. The smallest explicit structure went from five nested levels to three.
- **Less JavaScript for you.** `o-bind` now connects a native control, such as a slider, to the value of a gauge. You write no code.
- **More reliable.** A review found real bugs in geometry, inheritance and measurement. They are fixed and covered by tests. A layout also comes back by itself when htmx, Turbo or LiveView rewrite the DOM.
- **It explains itself.** Common mistakes show up in the console, with the fix.

### What it is for

All of these already have working examples on the site:

- **Instruments and dashboards.** [Gauges](https://zumerlab.com/orbit/examples/#gauges), [progress rings](https://zumerlab.com/orbit/examples/#01-minimal-gauge) and [status](https://zumerlab.com/orbit/examples/#layered-status-rings); [energy](https://zumerlab.com/orbit/examples/#solar-power), [sleep](https://zumerlab.com/orbit/examples/#sleep) and [telemetry](https://zumerlab.com/orbit/examples/#telemetry).
- **Controls.** [Knobs](https://zumerlab.com/orbit/examples/#05-knob), [radial menus](https://zumerlab.com/orbit/examples/#03-radial-menu), [time pickers](https://zumerlab.com/orbit/kit/time-picker.html) and [color pickers](https://zumerlab.com/orbit/kit/color-wheel.html).
- **Time and cycles.** [Clocks](https://zumerlab.com/orbit/examples/#clocks) and [calendars](https://zumerlab.com/orbit/examples/#circular-year-calendar). A cycle is easier to understand when it is drawn as a cycle.
- **Light charts.** [Donut](https://zumerlab.com/orbit/examples/#donut-chart), [sunburst](https://zumerlab.com/orbit/examples/#sunburst-chart) and [radar](https://zumerlab.com/orbit/kit/radar-chart.html), when there are few values and you want real, accessible text.
- **Diagrams.** [Molecules](https://zumerlab.com/orbit/examples/#molecular-models), [a solar system](https://zumerlab.com/orbit/examples/#solar-system) and [team maps](https://zumerlab.com/orbit/examples/#07-satellites).
- **3D scenes in HTML.** [Spheres](https://zumerlab.com/orbit/examples/#wireframe), [helices](https://zumerlab.com/orbit/examples/#filament) and [choreographies](https://zumerlab.com/orbit/examples/#swarm), without WebGL and with elements you can click.

## Install

```sh
npm install @zumer/orbit
```

```js
import '@zumer/orbit/style'
import '@zumer/orbit'
```

Or, in a plain page:

```html
<link rel="stylesheet" href="https://unpkg.com/@zumer/orbit/dist/orbit.min.css">
<script defer src="https://unpkg.com/@zumer/orbit/dist/orbit.min.js"></script>
```

## Your first universe

Save this as `index.html` and open it. It draws a progress ring with a label in the middle, and the whole thing is as big as its 240px box.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>A first Orbit</title>
  <link rel="stylesheet" href="https://unpkg.com/@zumer/orbit/dist/orbit.min.css">
  <script defer src="https://unpkg.com/@zumer/orbit/dist/orbit.min.js"></script>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; }
    .gauge { width: 240px; }
    .gauge o-progress { --o-fill: #3da9fc; --o-back-fill: #1d3749; --o-stroke: none; }
    .gauge .value { font-size: 40px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="gauge bigbang">
    <div class="gravity-spot">
      <div class="orbit-10" style="--o-size-ratio: 2">
        <o-progress value="72" shape="rounded" aria-label="Upload"></o-progress>
      </div>
      <div class="orbit-0" style="--o-size-ratio: 12">
        <div class="satellite at-center value">72%</div>
      </div>
    </div>
  </div>
</body>
</html>
```

Change `width` on `.gauge` and everything follows: the ring, its thickness, the space for the label. Change `value` and the ring redraws. The name in `aria-label` makes the band a progress bar to screen readers, with its value kept up to date.

## How Orbit thinks

Orbit borrows its words from a solar system. It sounds like a gimmick for about a minute; after that it is the easiest way to remember what each piece does.

**First there is a big bang.** A `.bigbang` creates the universe: the space your layout lives in. Its box is the only size you ever set. It is square by default, as wide as its parent, and a parent with a height keeps it from growing taller.

**Then gravity.** Inside it, a `.gravity-spot` is the center of mass. Its gravity reaches as far as the shorter side of the universe; that reach is `--o-force`, and it is the diameter of the outermost orbit, `orbit-12`.

**Gravity draws orbits.** From the center to that edge there are 12 lanes. `orbit-1` is the first lane, `orbit-6` is halfway out, `orbit-12` touches the edge. `orbit-0` is the center itself, and `orbit-13` to `orbit-24` exist too, past the edge, for things that should stick out.

**Satellites travel the orbits.** A `.satellite` sits on a ring, and Orbit spreads all the satellites of a ring around it on its own. Each one carries your content, kept upright however far around the ring it is. A `.capsule` inside is optional: it is the part you turn.

**And there is more up there.** A `.vector` is a ray pointing out from the center: ticks, needles. A `.side` is a chord between neighbors: polygons. `<o-arc>` draws a piece of a lane, with text along it if you want. `<o-progress>` fills a lane up to a value.

```
.bigbang                          the universe: its box sets the size
└── .gravity-spot                 the center; reaches the shorter side
    ├── .orbit-N                  a lane, N twelfths of the way out
    │   ├── .satellite            ← your content
    │   ├── .vector · .side       rays and chords
    │   └── <o-arc> · <o-progress>
    └── .orbit-M …
```

That is all the structure there is. A few rules keep it working:

- Rings are direct children of a `.gravity-spot`, never of another ring.
- A ring holds only `.satellite`, `.vector`, `.side`, `<o-arc>` and `<o-progress>`.
- Content goes in a `.satellite`. A `.capsule` inside is optional: add one to turn a label, in a `.spin-lock` satellite, and to stack layers. Centered content goes in `.orbit-0 > .satellite.at-center`.
- For a flat system, one element can be both the universe and its center: `<div class="bigbang gravity-spot">`.

Add `dev-orbit` to an `o-layout="orbit"` container or a `.bigbang` while you build. CSS outlines the boxes and the runtime checks explicit rings for mistakes, collisions and overflowing labels. With `orbit-dev.js` loaded, the structure of every system on the page is checked without the class.

For the [SVG inspector](https://zumerlab.com/orbit/craft/visual-aids.html), add `import '@zumer/orbit/dev'` to the development entry after the normal imports, or load `dist/orbit-dev.js` alongside the matching runtime. Hover or focus a mark to measure its radius, angle and projected position. Narrow the layout to see the reason for a Flexbox fallback. Remove the class to release the guides.

### Repeat and style marks

Orbit 3 can draw all 60 minute ticks from one vector. Try this inside a gravity spot.

```html
<div class="orbit-10">
  <div class="vector tick" o-repeat="60"></div>
</div>
```

```css
.tick {
  background: hsl(calc(165 + 155 * var(--o-fraction)) 80% 68%);
  animation-delay: calc(1s * var(--o-index) / var(--o-count));
}
.tick:nth-child(5n + 1) { --o-size-ratio: 2; }
```

`o-repeat` counts the original and works on vectors, satellites, sides and arcs. For a ring of 12 equal segments, use `<o-arc o-repeat="12"></o-arc>` on its own lane. Each kind on a ring gets a zero-based `--o-index`, its own `--o-count`, and `--o-fraction` from 0 to 1. A single mark has fraction 0. On satellites and vectors, `o-weight="2"` doubles the gap **after** a mark relative to a gap of weight 1. The last gap drops out with `.fit-range`.

[Edit the examples](https://zumerlab.com/orbit/reference/orbit.html#repeat) · [Inspect the Bass spectrum](https://zumerlab.com/orbit/demos/inspector.html#bass) · [Benchmark 100, 500 and 2,000 vectors](https://zumerlab.com/orbit/demos/benchmark.html)

### Size is a fraction of the universe

Every element on a ring is one lane thick: a twelfth of the radius. A satellite on `orbit-8` is a circle one lane across; a band of `<o-progress>` is one lane wide. To make things thicker or thinner, set `--o-size-ratio`, in lanes, on the element, on its ring, or on the whole `.gravity-spot`:

```html
<div class="orbit-8" style="--o-size-ratio: 2">
  <div class="satellite">A</div>
  <div class="satellite">B</div>
  <div class="satellite">C</div>
</div>
```

An element on `orbit-N` reaches half its thickness past lane N. So a band two lanes thick on `orbit-11` ends exactly at the edge of the universe.

Because everything is a fraction of one box, an Orbit layout is responsive without any code. Put it in a sidebar, a card or a full screen and it scales as one piece. If you need a fixed size instead, give the reach a length: `.gravity-spot { --o-force: 400px }`.

### Universes inside universes

A satellite is a universe too. Put a `.gravity-spot` inside one and its reach is the satellite's edge, like a moon system around a planet:

```html
<div class="orbit-9" style="--o-size-ratio: 4">
  <div class="satellite">
    <div class="gravity-spot">
      <div class="orbit-12"><o-progress value="40"></o-progress></div>
    </div>
  </div>
</div>
```

Every `.gravity-spot` starts from the defaults, so a nested system does not inherit the sizes or angles of the one around it.

### Angles

Angles start at the top and grow clockwise. `--o-range` is how much of the circle a ring uses, and `--o-from` where it starts:

```html
<div class="orbit-10" style="--o-range: 240deg; --o-from: 240deg">…</div>
```

Classes cover the common values: `range-180`, `from-270`, `ccw` to go counterclockwise, and `fit-range` to put the first and last satellite or tick on the two ends of a partial range. They mean the same on a ring, on a `.gravity-spot` and on an `o-layout="orbit"` container, and `ccw` turns everything on the ring: satellites, vectors, sides, arcs and progress.

| Property | Default | Set it on | What it does |
| --- | --- | --- | --- |
| `--o-force` | `100cqmin` | `.gravity-spot` | Reach: the diameter of `orbit-12`. |
| `--o-size-ratio` | `1` | system, ring or element | Thickness, in lanes. |
| `--o-range` | `360deg` | system or ring | How much of the circle the ring uses. |
| `--o-from` | `0deg` | system or ring | Where the range starts. |
| `--o-gap` | `1` | system, ring or arc | Space between sibling arcs. |
| `--o-alignment` | `0px` | element | Moves an element in (positive) or out (negative) from its lane. Also set by `.inner-orbit` and `.outer-orbit`. |

Values cascade, so set them once on the `.gravity-spot` for the whole system or on a ring for its elements.

### Which way is out

Each satellite tells its content where it sits: `--o-dir-x` and `--o-dir-y` are the direction from the center, from `-1` to `1` (`y` grows down, and both are `0` on the center satellite). Two classes use them for labels. On the content of a satellite, `.outward` sets a label just outside it along that direction, and `.outward-y` only above or below: above the satellites of the upper half, below the rest. `--o-outward-gap` (4px) is the space between them.

```html
<div class="satellite">
  <span class="dot"></span><span class="outward-y">Mars</span>
</div>
```

## Arcs and progress

`<o-arc>` and `<o-progress>` go straight into a ring. Both take a `value` out of `max` (100 by default) and an ending: `shape="rounded"`, `circle`, `arrow`, `slash`, `zigzag` and a few more, all scaled to the band.

An `<o-progress>` also works on its own. Outside a ring it is a gauge in one tag: a box 5em wide unless you size it, with the band around its content.

```html
<o-progress value="72" shape="rounded" aria-label="CPU load">72%</o-progress>
```

On a ring, `--o-progress` is the value of everything that reads it: the band, a `.satellite.at-value` knob and a `.vector.at-value` needle. Set it on the ring or on the whole system, and bind a slider to it for a gauge with no script:

```html
<input type="range" o-bind="speed:--o-progress" aria-label="Speed">
<div class="bigbang">
  <div class="gravity-spot range-240 from-240" id="speed" style="--o-progress: 64">
    <div class="orbit-10"><o-progress shape="rounded" aria-label="Speed"></o-progress></div>
    <div class="orbit-4" style="--o-size-ratio: 8"><div class="vector at-value"></div></div>
  </div>
</div>
```

Without `value`, sibling arcs split the ring between them: that is a segmented ring or a pie. With `value`, they stack one after another: that is a donut chart.

```html
<div class="orbit-10" style="--o-size-ratio: 3">
  <o-arc id="north" value="45" style="--o-fill: #3da9fc"></o-arc>
  <o-arc value="30" style="--o-fill: #ef4565"></o-arc>
  <o-arc value="25" style="--o-fill: #90b4ce"></o-arc>
</div>
```

To align an HTML label with the first slice, give its satellite `o-aim="north" o-anchor="mid"`. The label keeps its own radius and follows the [middle of the arc](docs/reference/arc.html#split-or-stack) as the values change.

Text inside an arc is drawn along it. With `range="auto"` the arc is as long as its text, and consecutive auto arcs follow each other, which makes curved menus easy. `text-anchor="middle"` centers an auto arc on its angle:

```html
<div class="orbit-11 from-300">
  <o-arc range="auto">Home</o-arc><o-arc range="auto">Projects</o-arc><o-arc range="auto">About</o-arc>
</div>
```

`start` places an arc at a point of its ring, on the same scale as `value`. A placed arc takes no slot and moves no other arc, so labels and segments can go over a ring that already has arcs. `--o-max` on a ring or system sets the scale for everything below it, so values stay in their own units, hours for example:

```html
<div class="orbit-9" style="--o-max: 12; --o-from: 40deg; --o-range: 320deg">
  <o-arc value="12" style="--o-fill: #222a33"></o-arc>
  <o-arc start="1" value="2.5" style="--o-fill: #4fd1c5"></o-arc>
  <o-arc range="auto" start="0" text-anchor="end" style="--o-fill: transparent">Lights</o-arc>
</div>
```

`class="ripple"` sends waves out of an arc to call for attention; `--o-ripple-color`, `--o-ripple-duration` and `--o-ripple-scale` tune them.

Progress rings draw filled bands. For a thin gauge line, use `variant="stroke"`: a 2px line over a gray track, colored with `--o-stroke` and `--o-back-stroke`. A `.satellite.at-value` in the same ring sits on the value of the progress and follows it, like the knob of a dial.

Arcs and progress are decorative until you say otherwise. `interactive` makes the whole band clickable, transparent or not, and `hit-width="12"` adds 12px of touch area on each side:

```html
<div class="orbit-10" style="--o-size-ratio: 2">
  <o-arc interactive hit-width="8" style="--o-fill: transparent" aria-label="Volume"></o-arc>
</div>
```

You bring the keyboard behavior and the accessible names for any control you build. Arcs are placed with the `rotate` property, so a `transform` or `scale` of yours adds to it instead of replacing it.

## Declarative layouts

Use a standard HTML control to change a ring. Each button below writes its value to the `o-layout` attribute of `#swatches`. Try selecting a checkbox and switching layouts. The same form control moves with its checked state intact.

```html
<button type="button" o-bind="swatches:o-layout" value="grid">Grid</button>
<button type="button" o-bind="swatches:o-layout" value="ring">Ring</button>
<button type="button" o-bind="swatches:o-layout" value="sphere">Sphere</button>
<div class="bigbang" o-camera style="max-width: 360px">
  <div class="gravity-spot depth">
    <div class="orbit-9" id="swatches" o-layout="ring" o-transition="500ms">
      <input class="satellite orbit-billboard" type="checkbox" aria-label="Coral">
      <input class="satellite orbit-billboard" type="checkbox" aria-label="Mint">
      <input class="satellite orbit-billboard" type="checkbox" aria-label="Indigo">
      <input class="satellite orbit-billboard" type="checkbox" aria-label="Gold">
    </div>
  </div>
</div>
```

The [seven editable examples](docs/craft/declarative.html) use HTML, CSS and the Orbit runtime. The runtime listens for native input and button events. IDs resolve within the same document or shadow root.

| Goal | Declare |
| --- | --- |
| Change the arrangement | Set `o-layout` to `list`, `grid`, `ring`, `sphere`, `cube` or `helix`. Use `o-columns` to size the grid. |
| Fit a menu | Put `auto-fit` on a ring with satellite buttons. Set the minimum gap with `o-fit-gap`. Crowded labels wrap inward, then fall back to a scrollable list. |
| Attract particles | Use `o-layout="force"` with `o-gravity` and `o-repel`. Use `o-pin`, `o-mass` and `o-attract` on individual satellites. |
| Synchronize rings | Set `id="seconds" o-period="60s"` on a driver and `o-sync="seconds" o-ratio="1/60"` on a follower for a one-hour cycle. |
| [Adjust the 3D camera](docs/craft/declarative.html#camera) | Put `o-camera` on the universe. Try `o-yaw="-30" o-pitch="18" o-zoom="1.1" o-perspective="900"`. |
| Follow a curve | Use `spiral`, `logarithmic`, `fibonacci`, `superellipse`, `torus`, `bezier` or `path`. Pass SVG path data via `o-path`. |
| [Move a marker along a route](docs/craft/declarative.html#distance) | Set `o-at="0.62"` on a satellite to place it 62% of the way along a `path` or `bezier` curve. The other marks keep their spacing. |
| Connect systems | Give the ends IDs. Use `o-center` on a gravity spot, `o-aim` on a mark and `o-link="alpha beta"` on a connector. |

## Depth

A system can stack its rings in 3D. Add `depth` to the `.gravity-spot` and each ring becomes a layer: `data-depth="1"` sends it one step back, `.layer-front` marks the one in front. Layers keep their apparent size, because the scale makes up for the perspective, and they animate when their depth changes.

```html
<div class="gravity-spot depth" style="--o-depth-grow: .42">
  <div class="orbit-4 layer-front"><o-progress value="82"></o-progress></div>
  <div class="orbit-4" data-depth="1"><o-progress value="40"></o-progress></div>
  <div class="orbit-4" data-depth="2"><o-progress value="65"></o-progress></div>
</div>
```

| Property | Default | What it does |
| --- | --- | --- |
| `--o-z` | `depth × step` | Position on the z axis in unitless pixels; negative is farther. Overrides `data-depth`. |
| `--o-depth-step` | `-110` | Distance between steps. |
| `--o-perspective` | `900` | Perspective, in unitless pixels. |
| `--o-depth-grow` | `0` | Extra size per step back: `.42` gives 1×, 1.42×, 1.84×. |
| `--o-depth-compensate` | `1` | `0` lets farther layers look smaller. |
| `--o-back-opacity` | `1` | Opacity of the layers behind the front one. |
| `--o-depth-duration` / `--o-depth-easing` | `.8s` / `cubic-bezier(.2,.8,.2,1)` | The depth transition. Off with `prefers-reduced-motion`. |

A layer can be a whole system, ring, label and face together: make it a nested `.gravity-spot` with `data-depth`. To tilt the whole object from outside (with the pointer, say), add `outer-perspective` next to `depth` and set `--o-perspective` to the perspective of the ancestor that owns it. The [depth demo](https://zumerlab.com/orbit/demos/11-depth-layers.html) shows both.

### Place HTML in 3D

For a single scene, put the layout and camera on an ordinary container. Orbit positions its direct children and keeps them facing the viewer.

```html
<div o-layout="sphere" o-camera aria-label="Point cloud">
  <i o-repeat="216"></i>
</div>
```

For several formations, list the layouts in one attribute. The first sets the starting position. The same points can move between all three with CSS keyframes.

```html
<div id="fleet" o-layout="grid cube sphere" o-camera o-pitch="-18" o-yaw="24"
     o-period="16s" o-progress="0" aria-label="Flight formations">
  <i o-repeat="216"></i>
</div>
<button type="button" o-toggle="fleet:o-paused">Pause</button>
<input type="range" min="0" max="1" step=".01" o-bind="fleet:o-progress" aria-label="Flight progress">
<button type="button" o-reset="fleet">Reset view</button>
```

```css
#fleet { width: min(100%, 320px); }
#fleet i { animation: flight var(--o-time) ease-in-out; }
@keyframes flight {
  0%, 100% { transform: var(--o-grid); }
  30%, 80% { transform: var(--o-cube); }
  55%      { transform: var(--o-sphere); }
}
```

Orbit advances the clock and CSS samples it through `var(--o-time)`. The range follows playback and seeks across its own minimum and maximum. The camera remains independent. See [Drone choreography](https://zumerlab.com/orbit/examples/spatial/swarm.html) for a flight with a landing grid.

For measured coordinates, use `o-layout="cartesian"` and set `o-position=".5 -.3 .2"` on a child. One unit is the scene radius. Positive X points right, Y down and Z toward the viewer. Omit Z for a flat point. Use `opacity: calc(.6 + .4 * var(--o-view-depth))` to dim distant points.

Orbit's camera controls a single 3D projection. Set `o-yaw` and `o-pitch` in degrees or as CSS angles (`20`, `20deg`, `.05turn`), `o-zoom` as the optical scale of the scene and `o-perspective` as the viewing distance in CSS pixels. The value of `o-camera` names what the visitor changes by hand: `o-camera="yaw"` turns only sideways and leaves vertical swipes to the page. Each change of the view fires an `o-camera` event with `yaw`, `pitch`, `zoom` and `perspective` in its `detail`. Use [Zumly](https://github.com/zumerlab/zumly) for zoom navigation between views.

Tilt individual rings with `--o-tilt-x`, `--o-tilt-y` and `--o-tilt-z`. A satellite or vector can have its own `--o-z` offset in pixels relative to the ring. For programmatic camera controls, use `Orbit.camera()` in place of the `o-camera` attribute.

```html
<div class="bigbang orbit-camera" id="sky">
  <div class="gravity-spot depth">
    <div class="orbit-8 sphere">
      <div class="satellite orbit-lit" o-repeat="72"></div>
    </div>
    <div class="orbit-10" style="--o-tilt-x: 40deg">
      <div class="satellite orbit-billboard" style="--o-z: 24">A</div>
    </div>
  </div>
</div>
```

```js
const camera = Orbit.camera(document.querySelector('#sky'), { pitch: 18, yaw: -30 })
camera.set({ zoom: 1.1 })
// Run camera.destroy() when the view unmounts.
```

Use `o-layout="cube"` for a cubic grid. With `o-repeat="27"`, each side has three points. Use `.sphere` for even coverage or `.helix` for a sequence with `--o-turns` and `--o-rise` per turn. A billboard faces the viewer. The `.orbit-lit` class adds CSS shading and a reflected highlight. Drag the scene, use the arrow keys, zoom with + and − or press Home to reset.

Try the [observatory](https://zumerlab.com/orbit/demos/observatory.html), the [3D inspector](https://zumerlab.com/orbit/demos/spatial.html) and a [tilted dial](https://zumerlab.com/orbit/craft/depth.html#local). For features ahead of the npm release, use the build in this checkout with `npm ci` and `npm run docs`.

## In an app

Orbit watches the DOM for you: added, removed and reordered elements, attribute and style changes, and resized containers. Updates are batched into the next animation frame.

The package is safe to import during server rendering; import it in the browser entry too, so it can register the elements and watch the page. It exports `Orbit`, `OrbitArc`, `OrbitProgress` and `registerOrbit`, to `import` and to `require()` alike; registration happens on import and calling `registerOrbit()` again is harmless.

A few things for when you need them:

```js
import { Orbit } from '@zumer/orbit'

await Orbit.ready()                 // every pending arc is drawn
gauge.addEventListener('o-rendered', () => measure(gauge))  // one arc redrew
scene.addEventListener('o-camera', e => show(e.detail.yaw)) // the view of a camera changed
Orbit.refresh(panel)                // update now, e.g. after editing a stylesheet through CSSOM
Orbit.repeat(fragment)              // expand a detached template before customizing its marks
const { angle, radius, x, y } = Orbit.pointer(dial, event) // clockwise from north, CSS pixels
const hit = Orbit.pointer(dial, event, { space: 'local' }) // on the tilted dial
const point = Orbit.position(mark)  // local coordinates before tilt
const screen = point && Orbit.project(dial, point) // clientX and clientY
Orbit.angleDelta(350, 10)           // +20 degrees
Orbit.lerpAngle(350, 10, 0.5)       // 360 degrees, halfway across the top
```

For many points on one plane, reuse `Orbit.plane(dial, z)` until the view scrolls, resizes or moves. Local picking and projection return `null` if the plane is edge-on or cannot be measured.

`Orbit.resize(target)` only matters for systems with a fixed px `--o-force`: it scales them with the target's width, taking 500px as 1×, and returns a function that stops it.

For shadow DOM, include the stylesheet inside each shadow root. Arcs and progress elements register their shadow root automatically. In a shadow tree without either element, call `Orbit.refresh(shadowRoot)` after each mount, for example in `connectedCallback()`. Disconnecting the host releases its observers and camera controls. The custom properties Orbit registers with `@property` do not register from a stylesheet inside a shadow root, so the runtime registers them itself; without the runtime, load `@zumer/orbit/properties` (`dist/orbit-properties.css`) in the page.

The runtime redraws for added, removed and reordered elements, changes to `class`, `id`, `o-*` attributes, inline `--o-*` and font properties, the attributes of `<o-arc>` and `<o-progress>`, and containers that change size. Moving the pointer or focus over a ring leaves the drawing alone. Hover styles are plain CSS. When a library that morphs the page (htmx, Turbo, LiveView) or a style binding strips what Orbit wrote on your elements, Orbit writes it again on the next frame.

Override Orbit through the documented custom properties. The runtime manages `data-orbit-ring`, `--o-layout-*`, `--o-arc-start` and `--o-arc-anchor` itself.

### TypeScript and editors

The package ships types for the API and for `document.querySelector('o-progress')`. For JSX, load the element types once, for example in a `.d.ts` file:

```ts
import type {} from '@zumer/orbit/react'
```

`@zumer/orbit/custom-elements.json` is a [Custom Elements Manifest](https://custom-elements-manifest.open-wc.org/). For attribute completion in VS Code:

```json
{ "html.customData": ["./node_modules/@zumer/orbit/dist/vscode.html-custom-data.json"] }
```

## When something looks wrong

Orbit explains common mistakes in the browser console, starting with `[orbit]`:

| You see | Because | Fix |
| --- | --- | --- |
| Nothing, and the console says *has no size* | The `.bigbang` is 0px wide or tall, usually in a parent that shrinks to fit. | Give the `.bigbang` or its parent a width. |
| A layout as big as the window | The `.gravity-spot` is not inside a `.bigbang`, so it measures the viewport. | Wrap it in a `.bigbang`, or put both classes on one element. |
| An empty arc or ring | `value` is not a number, or `max` is not positive. | Fix the attribute; the console names it. |
| An `<o-arc>` that shows nothing, and the console says *its parent is not one* | An arc is drawn on a ring, and it sits somewhere else. | Put it directly in a ring. For one value on a circle, `<o-progress>` works on its own. |
| Content overlapping or off the ring | It sits directly in a ring instead of a `.satellite`. | Add `dev-orbit` to see where, then wrap it in a `.satellite`. |
| A label lying on its side in a `.spin-lock` satellite | There, only a `.capsule` turns to face the center. | Wrap the content in a `.capsule`. |
| A control that does nothing, and the console quotes its `o-bind` | The reference is not `id:name`, the ID is not in the page, or the name cannot be written there. | Follow the message. A control writes an `o-*` attribute, a `--o-*` property, or the `value` or `max` of an arc or a progress band. |
| Curved text cut off | The text is longer than its arc. | Shorten it, widen `--o-range`, use `range="auto"`, or `fit-range`. |
| Everything thin | Elements are one lane thick. | Raise `--o-size-ratio` on the ring or the system. |
| An arc that ignores clicks | Arcs are decorative by default. | Add `interactive`, and `hit-width` for a bigger target. |

The reset and the default theme have zero specificity, so a single class of yours always wins, also inside a `.capsule`. `theme-cyan` gives a ready-made cyan look and combines with `dev-orbit`.

Orbit needs CSS `sin()`, `cos()` and container query units. Without JavaScript, a CSS fallback still places simple layouts (up to 24 rings and 60 children per type; it also needs `:has()` and `:nth-child(… of …)`); `<o-arc>` and `<o-progress>` always need the runtime.

## Coming from 2.x

Keep your rings, arcs and progress elements. Update the stylesheet and runtime together. The [Orbit 3 migration guide](https://zumerlab.com/orbit/migrating.html#from-2-x) covers CSS names, TypeScript mocks and an editable gauge that replaces four marks with one `o-repeat` attribute.

## Coming from 1.x

Version 2 changes where size comes from. In 1.x every system was 500px across, whatever the size of its `.bigbang`, and you needed `Orbit.resize()` to make it responsive. Now `orbit-12` reaches the edge of the `.bigbang`.

- **To keep the 1.x size**, set `.gravity-spot { --o-force: 500px }`. `Orbit.resize()` still scales those systems.
- **To move to the new model**, remove `--o-force` and `Orbit.resize()` and pick rings by their share of the space. A 1.x `orbit-N` in a box `W` px wide lands near `orbit-(N × 500 / W)`, and its thickness near `--o-size-ratio: 500 / W`.
- A `.bigbang` is a size container, so it is the containing block of `position: fixed` descendants. Directly in `<body>` it is capped at the viewport height instead of forced to it.
- `.satellite` no longer resets `--o-size-ratio`, so a value on its ring reaches it. `shrink-N` on a ring only changes how close it sits to the previous lane.
- `--o-gap` cascades from the ring and the system. `--o-aligment` still works; `--o-alignment` is the right spelling.
- `fit-range` on a ring of arcs no longer overflows the range.
- Satellites have no border by default. The reset, the default theme and `theme-cyan` have zero specificity apart from their own class, so your styles apply without `!important`.
- `<o-arc>` and `<o-progress>` are placed with `rotate` instead of `transform`, and endings scale with the band. `interactive` makes the whole band clickable.
- `variant="stroke"` on `<o-progress>` draws a 2px line over a gray track by default.

The 1.x source and README stay on GitHub, at the [v1.6.0 tag](https://github.com/zumerlab/orbit/tree/v1.6.0#readme).

## Demos

From a checkout:

```sh
npm ci
npm run docs
```

Then open <http://127.0.0.1:5174> (`PORT=5175 npm run docs` for another port). That is this repo's documentation site, from `docs/`, running on your local build. Start with [the universe model](docs/demos/00-universe.html): drag the corner of the box and watch the system follow. All the examples are in the gallery, from full pages to small pieces with their code open.

The [documentation site](https://zumerlab.com/orbit/) has many more: [gauges](https://zumerlab.com/orbit/examples/gauges/), [charts](https://zumerlab.com/orbit/examples/charts/), [radial menus](https://zumerlab.com/orbit/examples/piemenu.html), [knobs](https://zumerlab.com/orbit/examples/knobs/), [watch faces](https://zumerlab.com/orbit/examples/watches/). [Orbit Kit](https://zumerlab.com/orbit/kit/) has ready-made components built on Orbit.

## Help and contributing

Report bugs in [Issues](https://github.com/zumerlab/orbit/issues), share what you made or ask in [Discussions](https://github.com/zumerlab/orbit/discussions), or say hi in the [Telegram group](https://t.me/ZumlyCommunity). To work on Orbit itself, see [CONTRIBUTING.md](CONTRIBUTING.md).

## AI agents

The [Orbit 3 skill](skills/orbit/SKILL.md) and its [layout and camera reference](skills/orbit/references/reference.md) include runnable examples. For ChatGPT or Claude chat, [download the combined text](https://zumerlab.com/orbit/orbit-skill.txt) and attach it to a chat or project.

For Codex, Cursor, Gemini CLI or GitHub Copilot, choose your agent in the skills CLI.

```sh
npx skills add zumerlab/orbit --skill orbit
```

In Claude Code, install the plugin from the Zumerlab marketplace.

```
/plugin install orbit --marketplace zumerlab/orbit
```

Find the bundled skill in `node_modules/@zumer/orbit/skills/orbit/`. See the [AI agents guide](https://zumerlab.com/orbit/agents.html) for project setup, an example prompt and other installation options.

## Sponsor

Orbit is free and made in spare time. If it saves you time, you can [sponsor it on GitHub](https://github.com/sponsors/tinchox5).

## License

[MIT](LICENSE)
