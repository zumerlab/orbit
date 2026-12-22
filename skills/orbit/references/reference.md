# Orbit 3 reference

Less common classes and properties, by element. This reference targets Orbit 3.x. The full pages, with live examples, are under https://zumerlab.com/orbit/reference/.

## Contents

- [Bigbang](#bigbang)
- [Gravity spot](#gravity-spot)
- [Rings](#rings)
- [Layout for ordinary children](#layout-for-ordinary-children)
- [Declarative layouts](#declarative-layouts)
- [Spatial layouts](#spatial-layouts)
- [Camera and coordinates](#camera-and-coordinates)
- [Satellites](#satellites)
- [Capsules](#capsules)
- [Vectors](#vectors)
- [Sides](#sides)
- [Arcs](#arcs)
- [Curved text](#curved-text)
- [Progress](#progress)
- [Themes and colors](#themes-and-colors)

## Bigbang

| Class or property | Default | What it does |
| --- | --- | --- |
| `.bigbang` | | The universe. A size container for one or more gravity spots. Use `position: relative` on it and `position: absolute` on an overlay to anchor the overlay to the box. |
| `.bigbang.gravity-spot` | | One element as both the universe and its center, for a flat system. A depth system or a camera needs the two elements. |
| `width` / `height` / `aspect-ratio` | `100%` / `auto` / `1` | Its size. Your own values win (the defaults have zero specificity). Capped by a parent with a definite height, and by the viewport height directly in `<body>`. |
| `.at-top-left`, `.at-top`, `.at-top-right`, `.at-center-left`, `.at-center-right`, `.at-bottom-left`, `.at-bottom`, `.at-bottom-right` | `.at-center` | Puts the center of the system on that edge or corner of the box. |
| `.dev-orbit` | | Outlines the lanes and misplaced elements. Enables collision and structure diagnostics. With the development build loaded, the structure diagnostics run on the whole page without the class. See [the inspector](#svg-inspector). |

A half gauge: a 2:1 bigbang with `.at-bottom`, and `--o-force: 100cqw` on the gravity spot so the reach is the width instead of the shorter side.

## SVG inspector

With a build that includes `orbit-dev.js`, add `import '@zumer/orbit/dev'` in development alongside the runtime and CSS. The classic script equivalent is `<script defer src="./dist/orbit-dev.js"></script>`. Set `class="dev-orbit"` on an ordinary `o-layout="orbit"` container, a bigbang or a shared ancestor. The core also works without the inspector.

- Hover or focus an item to read its index, angle and radius. Fit layouts include the available size and gaps. When radial placement fails, the guide names the failed constraint. Deliberate switches to native Grid and Flexbox clear the guides.
- Curves show the sampled path. Force layouts show springs. Spatial scenes show local XYZ and screen coordinates. Flat explicit rings highlight the first colliding discs, overlapping labels and overflowing text per gravity spot.
- Remove the class to release the SVG, observers and listeners. The overlay is decorative and ignores input. See [live examples](https://zumerlab.com/orbit/craft/visual-aids.html).

## Gravity spot

Set these on the `.gravity-spot` for the whole system, or on a ring or element for that part. Every `.gravity-spot` resets them to the defaults, so nested systems start with fresh geometry. Fonts, colors and theme variables can still cascade.

| Class or property | Default | What it does |
| --- | --- | --- |
| `--o-force` | `100cqmin` | Reach: the diameter of `orbit-12`. A length fixes the size; `100cqw` reaches the width; `calc(100cqmin * .8)` leaves a margin. |
| `--o-size-ratio` | `1` | Satellite diameter, band thickness or vector length in lanes. Use CSS `height` for vector and side thickness. |
| `--o-range` | `360deg` | How much of the circle the rings use. |
| `--o-from` | `0deg` | Where the range starts, clockwise from the top. |
| `--o-gap` | `1` | Space at each end of sibling arcs. |
| `--o-max` | `100` | Scale for arcs and progress that have no `max` attribute. |
| `--o-progress` | | The value of every ring below: of its `<o-progress>`, its `.satellite.at-value` and its `.vector.at-value`. |
| `--o-ellipse-x` / `--o-ellipse-y` | `1` | Stretch the rings into ellipses. Values below 1 stretch along that axis. Satellites and vectors follow; arcs, progress and sides do not. |
| `.core-1` … `.core-12` | | An empty core N lanes wide; rings sit closer together and `orbit-12` still touches the edge. |
| `.at-top-left` … `.at-bottom-right` | | Moves the rings toward that edge or corner, so they touch the center instead of surrounding it. |
| `.depth` | | Stacks the rings as 3D layers. See https://zumerlab.com/orbit/craft/depth.html |

## Rings

| Class or property | What it does |
| --- | --- |
| `.orbit-0` … `.orbit-24` | With the default spacing, the diameter of `.orbit-N` is N/12 of the reach. Lane 0 is the center. Lane 13 and above extend past the twelfth orbit. |
| `.orbit` | A ring on the next lane, counted in document order among unnumbered rings. Prefer explicit numbers. |
| `.range-0` … `.range-360`, `.from-0` … `.from-360` | Whole-degree classes for `--o-range` and `--o-from`. |
| `.fit-range` | First and last element on the two ends of a partial range. |
| `.ccw` | Counterclockwise, for satellites, vectors, sides, arcs and progress. Arc slots, values and `start` count backwards; each arc band and its text still run clockwise. A progress bar fills counterclockwise from the start of the range, and `.at-value` marks follow it. |
| `hidden` | On an element of the ring: not shown, and its slot goes to the others. `visibility: hidden` and `hidden="until-found"` keep the slot. |
| `o-repeat="60"` | On a vector, satellite, side or arc directly in the ring. Counts the original. Range 1–10,000, including the product along nested branches. Copies omit IDs, except one the copy refers to itself (`for`, ARIA and `o-*` references): it becomes `name-1`, `name-2` and the reference follows. |
| `o-weight="2"` | Positive weight of the gap after a satellite or vector. Default 1. With `.fit-range`, the last gap drops out. |
| `--o-index`, `--o-count`, `--o-fraction` | Runtime outputs per kind on a ring, including manually authored marks. Zero-based index, group size and index divided by (count − 1). A single mark has fraction 0. Placed arcs form their own group. |
| `.shrink-5` … `.shrink-100` (steps of 5) | Moves the ring toward the previous lane by that percentage of a lane. The elements keep their size. |
| `.gooey-fx`, `.gooey-fx-medium`, `.gooey-fx-max` | Blends touching elements into a blob with an SVG filter. Not supported in Safari. |

On a mixed ring the side count determines the angular step when there are sides. Otherwise the largest group of unplaced arcs, satellites or vectors determines it. Put independent scales on separate rings.

## Layout for ordinary children

In Orbit 3, place `o-layout="orbit"` on a semantic container outside a gravity spot. Each direct HTML child is an item. The first item starts at the top. CSS `gap` sets the spacing. `.from-N`, `.range-N`, `.ccw` and `.fit-range` (or `--o-from`, `--o-range`, `--o-direction: -1` and `--o-fit-range: 1`) set the angles as they do on a ring: a partial range gives each item one step from its start, and `.fit-range` puts the first and the last item on its two ends. Each item takes its place from the order it is written in: `.angle-N` belongs to the elements of a ring. One child may take `.at-center`. Use `hidden` or `display: none` to remove a slot. An `[o-link]` line inside the container takes no slot. If items cannot fit, a wrapping flex container keeps them reachable. During radial placement the runtime sets `data-orbit-flow` and uses CSS `translate` on the children.

Switch that same container to `o-layout="flex"` or `o-layout="grid"` with `o-bind` for native Flexbox or Grid. Style tracks and alignment with CSS. On a lane inside a gravity spot, `grid` still means the satellite preset described below.

Use logical padding and margins for RTL. The sweep stays clockwise unless `.ccw` reverses it. Use `class="range-180 from-270 fit-range"` for the upper semicircle with an item at each end. A child with `visibility: hidden` keeps its slot. Leave the positioning and `translate` properties available for the runtime and allow room for focus outlines.

## Declarative layouts

See the [editable examples](https://zumerlab.com/orbit/craft/declarative.html). For independent layers use `.bigbang > .gravity-spot > .orbit-N`. A single scene can use an ordinary container. Time, camera and links operate independently of that choice.

### Layouts and bindings

- Set `o-layout="ring"` for angular spacing, `list` for one column or `grid` for a matrix. Set `o-columns="3"` to override the grid's default of `ceil(sqrt(count))`. Use `sphere`, `cube` or `helix` under `.gravity-spot.depth` for 3D. Change the attribute to reposition the same satellites.
- Add `o-transition="400ms"` to animate satellite transforms. The bare attribute uses 500 ms. Reduced motion skips the transition.
- Bind a button, select or input with `o-bind="pads:o-layout"`. The target must have `id="pads"` in the same document or shadow root. A button sends its value on click and reflects selection with `aria-pressed`. A checkbox toggles attribute presence. Other inputs send their value on input or change. A text or number field is left alone while someone types in it, sends each complete number and shows the target's value again on blur.
- A binding writes one of three things on its target: an `o-*` attribute, a `--o-*` property (`o-bind="gauge:--o-progress"`), or the `value` or `max` of an `<o-arc>` or `<o-progress>` (`o-bind="meter:value"`). A number sent to a property keeps the unit the property has: a range bound to `--o-from` writes `120deg` and shows `120`. Nothing else is writable, and neither are `o-bind`, `o-toggle`, `o-reset`, the `--o-layout-*` properties or the camera properties of an `o-camera` element (bind `o-yaw` instead). A reference that can never work says why in the console when the page loads; a missing ID says so when the control is used, because its target may still arrive.

### Scene layouts

- A container with `o-layout="sphere"`, `cube`, `helix`, `torus` or `cartesian` is a scene. Its direct children face the camera. A bare `i` starts as a round point. Hidden children, scripts, styles, templates, links with `o-link`, `.at-center` and `.at-value` do not take a slot. Use `o-repeat` on a point to create the whole set.
- Set `--o-scene-radius` to a length. It defaults to `40cqmin`. Cartesian points read `o-position="x y z"` in radii, with positive axes right, down and toward the viewer. Z defaults to zero. The origin is the center. Coordinates may extend beyond one radius.
- List shapes in `o-layout="grid cube sphere"` on a scene or a ring. The first supplies the resting transform. Each point exposes `--o-grid`, `--o-cube` and `--o-sphere` for CSS keyframes. These include the scene camera and any billboard rotation. Lists also accept ring, list, helix, cartesian, torus, spiral, logarithmic, superellipse, fibonacci, path and bezier. A single `grid` on an ordinary container still uses native CSS Grid.
- `--o-view-depth` measures the resting shape after camera and layer rotations, clamped from −1 (back) to 1 (front). Use the corresponding shape depth, such as `--o-cube-depth`, in each keyframe when animating opacity. For custom offsets on a compact scene, compose `transform: var(--o-view) translateY(-1rem) var(--o-cube-point) var(--o-face)`. The middle transform is local to the scene.
- A button with `o-reset="view"` restores the authored camera of `#view`. On a timed target without a camera it goes back to the start: the angle of its `o-phase`, or the `o-progress` it was written with, at its first speed. To go to zero instead, bind a button to the cue: `<button o-bind="view:o-progress" value="0">`. A button with `o-toggle="view:o-paused"` toggles the attribute and reflects it in `aria-pressed`. Both resolve IDs in the current document or shadow root.

### Fit

Use `o-layout="fit"` or `.auto-fit` for unequal widths. Orbit measures upright satellite boxes, wraps them inward and switches to a scrollable group if they cannot fit. The gap defaults to 8px. A numeric `o-fit-gap` in CSS pixels overrides `--o-fit-gap`. Leave space for shadows, focus outlines and other rings. The fit calculation excludes `.at-center` and `.at-value`.

```html
<!-- Inside a gravity spot -->
<div class="orbit-10" o-layout="fit" o-fit-gap="12">
  <button class="satellite" type="button">Save draft</button>
  <button class="satellite" type="button">Publish</button>
</div>
```

### Forces

Use `o-layout="force"` on a ring for up to 128 satellites. Set `o-gravity` and `o-repel` from 0 to 20 on the ring. Set `o-mass` from 0.1 to 20 on a satellite. All three default to 1. A satellite with `o-attract="hub"` connects to its sibling with `id="hub"` by a spring. Use `o-pin="-.5 0"` to fix the hub half a radius left of center. Positive X goes right and positive Y goes down. Bare `o-pin` fixes the initial position. Reduced motion applies the final positions immediately. Larger groups fall back to the ring. `.at-center`, `.at-value` and hidden satellites stay out of the field.

### Time

For keyframes, set `o-period="16s" o-progress="0"` on a scene or ring. This leaves rotation to the animation. Use `animation: flight var(--o-time) linear` on the points. The shorthand supplies the duration, negative delay, fill mode and paused state. Orbit drives the delay using `--o-time-progress` (0 to 1) and `--o-time-duration`. An ordinary timed ring without a progress attribute keeps its automatic rotation.

Writing `o-progress` seeks the driver. The value 1 selects the end frame. The attribute stores the last cue. Bind a range with `o-bind="fleet:o-progress"` for live playback in the range's own units. A driver with `o-progress` emits `o-tick` when it paints, with `detail.progress`, `detail.seconds` and `detail.duration` in seconds for the two time values. Reduced motion stops autoplay. A user may explicitly resume a paused driver with a toggle.

A driving ring makes one turn per `o-period` at `o-speed="1"`. Durations accept `ms`, `s`, `m` and `h`, with bare numbers in seconds. A signed speed scales the rate. `o-acceleration=".5"` adds 0.5 to that multiplier per active second. A follower uses the driver's full angle times its signed `o-ratio` plus its own `o-phase`. Use `o-direction="ccw"` to reverse motion. The default is `cw`.

```html
<label><input type="checkbox" o-bind="seconds:o-paused"> Pause</label>
<div class="bigbang" style="width: min(100%, 280px)">
  <div class="gravity-spot">
    <div class="orbit-5" id="seconds" o-period="60s" style="--o-size-ratio: 10">
      <i class="vector"></i>
    </div>
    <div class="orbit-4" o-sync="seconds" o-ratio="1/60" o-phase="90deg" style="--o-size-ratio: 8">
      <i class="vector"></i>
    </div>
  </div>
</div>
```

The example tracks elapsed time from layout. `o-paused` stops a driver and its followers. A paused follower catches up on resume. Hidden pages and reduced motion pause the clock. The CSS `rotate` property turns the entire ring. A tilted ring under `.depth` turns in its own plane and its `.orbit-billboard` and `.orbit-lit` satellites keep facing the viewer. On a flat ring, use `rotate: calc(-1 * var(--o-time-angle))` inside a capsule to keep a label upright.

### Camera

Add [`o-camera`](https://zumerlab.com/orbit/craft/declarative.html#camera) to the bigbang for interactive control of a single 3D projection. Choose either this attribute or [`Orbit.camera()`](#camera-and-coordinates) per universe. Use [Zumly](https://github.com/zumerlab/zumly) for zoom navigation between views.

```html
<div class="bigbang" o-camera o-yaw="-30" o-pitch="18" o-zoom="1.1" o-perspective="900"
     aria-label="Sphere" style="width: min(100%, 300px)">
  <div class="gravity-spot depth">
    <div class="orbit-8 sphere">
      <div class="satellite orbit-lit" o-repeat="48"></div>
    </div>
  </div>
</div>
```

`o-yaw` and `o-pitch` rotate around the Y and X axes. They take degrees as a bare number or any CSS angle: `20`, `20deg` or `.25turn`. In CSS, `--o-yaw` and `--o-pitch` need the unit. Attributes override CSS defaults. Pitch ranges from −89 to 89. `o-zoom` sets the optical scale of the scene, any positive number. A value of `1.1` enlarges it by 10%. By hand the visitor stays within ten times the zoom you set, each way. `o-perspective` sets the viewing distance from 1 to 100,000 CSS pixels, as `900` or `900px`. A value that is not a number says so in the console and the camera keeps its view. Drag or use the arrow keys to rotate, + and − to zoom, and Home to restore the projection defined by the attributes.

The value of `o-camera` names what the visitor changes by hand: `yaw`, `pitch` and `zoom`, several of them, or `none`. Empty means all three. With `o-camera="yaw"` the scene turns only sideways, a vertical swipe scrolls the page and the up and down arrows are left to it. With `none` the camera moves only through its attributes and its bound controls. The value can change while the page runs.

Every change of the view fires a bubbling `o-camera` event on the element, whether a drag, a key, a control, an attribute or a script made it. `event.detail` has `yaw`, `pitch`, `zoom` and `perspective`.

`o-pan-x` and `o-pan-y` name the point the camera looks at, in radii of the universe: 0 is the center and 1 the edge of `orbit-12`, to the right and down. The camera zooms into that point and turns around it. `o-look="moon"` keeps the mark with `id="moon"` in the middle, also while it moves and inside a nested system. Bind buttons with `o-bind="sky:o-look"` to go from one mark to another; an empty value goes back to the pan. With `o-transition` on the camera element the view travels there.

### Paths

Path layouts place direct satellites in DOM order by default. Arcs, progress bands, vectors and sides stay on the ring. Keep `.at-center` and `.at-value` for independent placement. Use `--o-from` to rotate and `.ccw` to mirror. The path determines spacing and ignores `o-weight` and `--o-range`.

| Ring's `o-layout` | Parameters |
| --- | --- |
| `spiral`, `logarithmic` | `o-turns` from 0 to 100, default 2. `o-path-ratio` sets the starting fraction of the radius, default 0 or 0.08 respectively. |
| `fibonacci` | A disk with equal-area bands and golden-angle spacing. |
| `superellipse` | `o-exponent="1"` gives a diamond, 2 a circle and 4 a rounded square. |
| `torus` | Tube radius as a fraction of the ring radius, `o-path-ratio="0.28"` by default. Use `.depth` for Z. |
| `bezier` | Four XY pairs for start, two handles and end, e.g. `o-bezier="0 80 25 -120 75 200 100 0"`. |
| `path` | SVG path data, e.g. `o-path="M0 0 H100 V60 Z"`. Close with `Z` to avoid repeating the first point. |

Orbit fits the longer dimension of an SVG or Bézier curve to the ring diameter and samples equal distances along it. Invalid curves fall back to the ring.

On `path` and `bezier`, set `o-at` on a satellite to place it by distance along the curve. The fraction runs from `0` at the start to `1` at the end. On a closed path these positions coincide. The remaining satellites share the full curve evenly. An empty or invalid value warns and returns the satellite to automatic spacing. To move `<i id="train" class="satellite" o-at="0.62"></i>`, use `<label>Distance <input type="range" min="0" max="1" step="0.01" value="0.62" o-bind="train:o-at"></label>`. See [Place a marker by distance](https://zumerlab.com/orbit/craft/declarative.html#distance).

Add `o-travel` to a timed `path`, `bezier`, `spiral`, `logarithmic` or `superellipse` ring to take its satellites [along the curve](https://zumerlab.com/orbit/craft/declarative.html#travel) while the lane keeps still. One turn of the clock is once around, and `o-period`, `o-sync`, `o-ratio`, `o-phase`, `o-direction` and `o-paused` keep their meaning. Satellites share the lane or start at their `o-at`. At the end they start again. With `o-travel="once"` they show only while they are on the lane.

```html
<!-- Inside a gravity spot -->
<div class="orbit-10" o-layout="path" o-path="M0 60 Q50 -40 100 60" o-travel o-period="6s">
  <i class="satellite" o-repeat="3" style="background: royalblue"></i>
</div>
```

### Canvas

Put `o-render="canvas"` on a flat ring with [hundreds of moving marks](https://zumerlab.com/orbit/craft/declarative.html#canvas). Orbit measures its satellites and vectors once, takes the ring out of the layout and paints it with the camera of its universe. On a `.bigbang` it paints all of its rings. Systems inside its satellites are painted too. The markup and the CSS stay the same.

```html
<!-- Inside a gravity spot -->
<div class="orbit-10" o-render="canvas" o-period="6s" style="--o-trail: 120px; --o-trail-width: 2px">
  <i class="satellite" style="width: 14px; height: 14px; background: teal; color: teal"></i>
</div>
```

These work with or without `o-render`, on flat rings:

| Property | Default | What it does |
| --- | --- | --- |
| `--o-track`, `--o-track-width` | none, `1px` | Color and width of the lane itself, along its curve. The width does not grow with the zoom. |
| `--o-trail`, `--o-trail-width` | `0px`, `1px` | Length and width of the line behind each satellite that the clock moves, in its text color. |
| `--o-zoom-grow` | `1` | How much of the zoom reaches the size of the marks and their trails. 0 keeps their size on screen. |

- It paints the background color, the border and the text of a mark. Shadows, background images, pseudo-elements, transitions and other HTML inside a mark are left out.
- Painted marks take no clicks or focus, and screen readers do not see them. Keep controls and labels that matter on an HTML ring, and give the universe `role="img"` and an `aria-label`.
- A ring in `.depth` or with a 3D layout, `fit` or `force` stays as HTML and says so in the console. Arcs and progress bands go on a ring of their own, without `o-render`.
- `--o-from`, `--o-range`, `--o-direction`, `--o-fit-range`, `opacity`, `clip-path: circle(40px)` and the curve attributes can change in every frame. Other changes measure the marks again. For a change Orbit cannot see, call `Orbit.refresh(ring)`.

### Links

Use unique IDs in one document or shadow root. Targets can live in different universes. Keep dependencies acyclic.

- `o-center="relay"` on a gravity spot moves its origin to the rendered center of `#relay`.
- `o-aim="relay"` on a satellite or vector sets its bearing toward the target, preserving its radius on a circle or ellipse.
- For an arc target such as `<o-arc id="gate" value="25"></o-arc>`, add `o-aim="gate" o-anchor="mid"` to the satellite or vector. It follows the midpoint as the arc changes. A missing or zero-length arc leaves the mark at its ordinary position.
- Place `<span o-link="relay receiver" aria-hidden="true"></span>` before the universes in a shared positioned wrapper. Style the line with `height` and `background`. Inside an `o-layout="orbit"` container the line takes no slot. Lines, aims and centers follow CSS transitions and animations frame by frame, and `element.animate()` within a fifth of a second; call `Orbit.refresh()` right after `animate()` to follow it from the first frame, and after unrelated page changes that shift the endpoints without resizing them.

## Spatial layouts

Use `.bigbang.orbit-camera > .gravity-spot.depth > .orbit-N` for a shared viewpoint. A static stack of layers only needs `.depth`. The [3D inspector](https://zumerlab.com/orbit/demos/spatial.html) shows the controls in action.

| Where | Control | Effect |
| --- | --- | --- |
| Ring | `--o-tilt-x`, `--o-tilt-y`, `--o-tilt-z` | CSS angles such as `35deg`. Tilt the entire ring, including arcs, vectors and satellites. |
| Ring | `.sphere` | Distribute satellites over a sphere with the ring's radius, using a golden-angle step. |
| Ring | `o-layout="cube"` or `.cube` | Fill the smallest cubic grid that fits the satellites. X fills first, then Z, then levels from bottom to top. Extra cells stay empty. Spacing defaults to the ring diameter divided by the number of cells per side. Override it with a length in `--o-cube-step`. |
| Ring | `.helix` | Place satellites from end to end. `--o-turns` defaults to 2. `--o-rise` is a length per turn, by default 75% of the ring radius. |
| Ring, satellite or vector | `data-depth="0"` … `"8"` | Each step moves back by 110 CSS pixels by default. Set `--o-depth-step` on the gravity spot to change it. |
| Ring, satellite or vector | `--o-z` | Override the step with a unitless pixel offset. Positive moves toward the viewer. A mark's offset is relative to its ring or curved surface. |
| Satellite | `.orbit-billboard` | Cancel camera and ring rotations so the capsule faces the viewer. |
| Satellite | `.orbit-lit` | Face the viewer and shade a round marker. Set its color with `--o-material` and the light direction with `--o-light-x`, `--o-light-y` and `--o-light-z`. |

Use one space-separated list to compose several layouts on a ring. The layouts leave `.at-center` and `.at-value` in place. In developer mode, Orbit warns about misplaced depth controls and invalid angles. It skips screen-space collisions in projected systems because separate depths can coincide on screen.

The earlier syntax `class="orbit-7 cube" o-layout="sphere"` still works on a ring. The attribute sets the resting layout. The satellites also expose `--o-cube` alongside `--o-sphere` as transforms. Append `var(--o-face,)` to keep billboards facing the camera. The cube provides centered cell coordinates `--o-cube-x`, `--o-cube-y`, `--o-cube-z`, the zero-based `--o-cube-level` and `--o-cube-edge` (1 on edges and corners, 0 elsewhere).

Use `var(--o-cube-grid)` to spread each vertical stack into a small grid on the XZ plane. For example, each stack of six occupies a 3 × 2 patch, giving 18 columns and 12 rows for 216 satellites. The square spans the ring diameter by default. Set `--o-cube-grid-size` to change its width and depth together.

## Camera and coordinates

`Orbit.camera(bigbang, options)` adds `.orbit-camera` if needed. Set `yaw` and `pitch` in degrees, `zoom` as a multiplier and `perspective` in unitless pixels. The initial values come from the options, then CSS (`--o-yaw`, `--o-pitch`, `--o-zoom`, `--o-perspective`), with defaults of 0°, 0°, 1 and 900. In CSS, use angle units for yaw and pitch.

- Read `camera.state`, call `camera.set({ pitch: 25 })` for a partial change or `camera.reset()` for the initial view. Pass `onChange(state)` in the options to receive updates, or listen for the `o-camera` event on the element.
- Input is enabled by default. Set `interactive: false` for programmatic control, or name what the visitor can change, as in the attribute: `interactive: 'yaw zoom'`. Call `camera.destroy()` on teardown to remove handlers and restore prior settings.
- After `await Orbit.ready()`, `Orbit.position(mark)` reads `{ x, y, z, angle, radius }` from a connected satellite or vector, before ring tilt and camera projection. The origin is the ring center. X increases rightward, Y downward and Z toward the viewer. Radius is the distance in the XY plane.
- `Orbit.project(ring, { x, y, z })` returns viewport `{ clientX, clientY }`. The inverse, `Orbit.pointer(ring, event, { space: 'local', z })`, returns local `{ x, y, angle, radius }`. Both default to Z = 0. The two-argument pointer call measures in screen space.

```js
const point = Orbit.position(mark);
if (point) {
  const screen = Orbit.project(ring, point);
  if (screen) console.log(screen.clientX, screen.clientY);
}
```

For many points at one depth, capture `const plane = Orbit.plane(ring, z)` once and reuse `plane.project({ x, y })` and `plane.pointer(event)`. Capture again after scrolling, resizing or moving the camera or ring. Guard against `null` for unavailable positions and projections, including edge-on planes.

## Satellites

A satellite is a circle one lane across, with no border or background until styled. Content placed in it sits centered and upright.

| Class or property | Default | What it does |
| --- | --- | --- |
| `--o-size-ratio` | `1` | Diameter, in lanes. |
| `.shrink-5` … `.shrink-100` | | Smaller: `shrink-N` is 1 − N/100 lanes. |
| `.grow-1x` … `.grow-12x` | | Bigger: `grow-Nx` is 2N lanes. Decimals work: `grow-1.5x` is 3 lanes, `grow-0.5x` is 1.5 lanes. |
| `.box`, `.rounded-box`, `.circle` | round | Shape. |
| `.inner-orbit`, `.outer-orbit`, `.quarter-inner-orbit`, `.quarter-outer-orbit` | | Moves it in or out from its lane. |
| `--o-alignment` | `0px` | Any offset from the lane, as a length; positive is inward. |
| `.angle-0` … `.angle-360` | | An exact angle, clockwise from the top. Ignores the ring's `--o-from`. |
| `.spin-lock` | | Turns with its angle, so the top of its content points at the center. |
| `.at-center` | | In `orbit-0`: the satellite sits at the center of the system. |
| `.at-value` | | Sits on the value of its ring: of the `<o-progress>` there, or else of `--o-progress`. Follows `.ccw`. |
| `.at-top-left` … `.at-bottom-right` | | Where the content sits inside the satellite. |
| `--o-dir-x` / `--o-dir-y` | read only | Direction from the center to the satellite, from -1 to 1; `y` grows down. Inherited by its content. |
| `.outward`, `.outward-y` | | On the content of a satellite, in a capsule or not: a label just outside the satellite, along its direction, or only above or below. |
| `--o-outward-gap` | `4px` | Space between the satellite and an `.outward` label. |

## Capsules

A capsule is optional: content sits centered and upright in a satellite without one. Add it to turn a label, in a `.satellite.spin-lock`, where the capsule is the part that turns to face the center, and to stack layers: several capsules share the center of their satellite. Orbit places a satellite with its `transform`, so a `scale` or `rotate` of your own goes on a capsule or another element inside it. A capsule is as wide as its satellite and as tall as its content, so text wraps at the satellite's width. Give it a `width` for a wider label. It also works inside a `.side`, where it lies along the side.

| Class | Goes on | What it does |
| --- | --- | --- |
| `.flip` | capsule | Upside down. In a `.spin-lock` satellite, points outward. |
| `.turn-left` / `.turn-right` | capsule | A quarter turn. |
| `.horizontal` | capsule in a side | Stays level instead of following the side. |

## Vectors

A vector is a ray across its ring: one lane long, 1px thick, in the text color. It is centered on its lane, so a vector 2N lanes long on `orbit-N` starts at the center (a needle or clock hand).

| Class or property | Default | What it does |
| --- | --- | --- |
| `--o-size-ratio` | `1` | Length, in lanes. `.grow-*` and `.shrink-*` work as on satellites. |
| `height`, `background` | `1px`, `currentcolor` | Thickness and color. `border-radius` for round ends. |
| `.inner-orbit`, `.outer-orbit`, `.quarter-*-orbit` | | Ends or starts on its lane. |
| `.angle-0` … `.angle-360` | | Points at an exact angle. |
| `.at-value` | | Points at the value of its ring, like a needle: of the `<o-progress>` there, or else of `--o-progress`. Follows `.ccw`. |

A needle is a `.vector.at-value`. Add `transition: --o-value-angle .4s` on its ring and it sweeps to a new value. To point a vector anywhere else, turn its ring with the CSS `rotate` property.

## Sides

A `.side` is a straight line between neighbors on a ring. N sides on a ring close a regular polygon. 1px thick in the text color; `height` and `background` style it. No size classes.

- `.outer-orbit` on every side: the polygon wraps around the ring instead of sitting inside it.
- Sides follow `--o-range`, `--o-from` and `.ccw`; `.angle-N` places one side.
- A side can hold a `.capsule` for a label along its edge.

## Arcs

| Attribute | Default | What it does |
| --- | --- | --- |
| `value` | | Share of the ring's range, out of `max`. Without it, arcs split the range equally. `value="0"` draws nothing and takes no room. |
| `max` | `100` | The value that fills the range. Without it, `--o-max` of the ring or system. |
| `o-repeat="12"` | | Draw 12 equal segments on a separate ring. Omit `value` and `start`. Repeating the same `start` puts all copies at that position. |
| `start` | | Where the arc begins, on the same scale as `value`. A placed arc takes no slot. On a full ring it wraps around. |
| `range` | | `auto` makes the arc as long as its text. |
| `shape` | `none` | `circle` (or `circle-a`), `circle-b`, `bullet`, `arrow`, `slash`, `backslash`, `rounded`, `zigzag`. |
| `text-anchor` | `middle` | `start`, `middle` or `end`. On a `range="auto"` arc, where the arc sits around its angle. |
| `flip` | | Runs the text the other way. `flip="auto"` (or class `flip-auto`) only while the arc's middle is on the lower half. |
| `fit-range` | | Stretches or squeezes the text to the whole arc. Also a class. |
| `interactive` | | Makes the whole band clickable, even where transparent. |
| `hit-width` | `0` | Extra touch area in px on each side of an `interactive` band. |

| Property or class | Default | What it does |
| --- | --- | --- |
| `--o-fill` | `var(--o-gray-light)` | Band color. `transparent` for text only. |
| `--o-stroke` | `var(--o-fill)` | Outline color. |
| `--o-stroke-width` | `1` | Outline width, in px. |
| `color` or `--o-color` | `currentcolor` | Text color. |
| `--o-gap`, `.gap-0` … `.gap-30` | `1` | Space at each end of an arc. Set it on a ring to apply the same gap to all its segments. |
| `.ripple` | | Waves grow out of the band. `--o-ripple-color`, `--o-ripple-duration` (`1.6s`), `--o-ripple-scale` (`1.14`). |
| `--o-size-ratio`, `.grow-*`, `.shrink-*` | `1` | Thickness, in lanes. |
| `.inner-orbit`, `.outer-orbit`, `.quarter-*-orbit` | | Moves the band in or out from its lane. |
| `.angle-0` … `.angle-360` | | Starts the arc at that angle, clockwise from the top also on a `.ccw` ring. A `range="auto"` arc with a `text-anchor` is anchored there (from 2.3.1). |

## Curved text

Text inside an `<o-arc>` is drawn along it. Style it like any text. The font size is in px and is the same on every ring; it does not scale with the layout, so check that it fits at the smallest size.

```html
<div class="bigbang">
  <div class="gravity-spot">
    <div class="orbit-11">
      <o-arc range="auto" text-anchor="middle">Curved title</o-arc>           <!-- centered at the top -->
    </div>
    <div class="orbit-11 from-180">
      <o-arc range="auto" text-anchor="middle" flip>Reads upright below</o-arc> <!-- centered at the bottom -->
    </div>
  </div>
</div>
```

```css
o-arc { --o-fill: transparent; --o-stroke: none; font-size: 13px; letter-spacing: .08em; text-transform: uppercase; }
```

- Text runs clockwise, so on the lower half it reads upside down unless the arc has `flip`. Use `flip="auto"` when arcs come from data or the ring's `--o-from` changes. `flip="auto"` does not see a `rotate` or `transform` on an ancestor.
- A `range="auto"` arc starts at its angle; `text-anchor="middle"` centers it there and `text-anchor="end"` ends it there. The angle can come from `from-N` on the ring, `start` on the arc, or an `.angle-N` class on the arc. In Orbit 2.3.0 and earlier an `.angle-N` arc ignores the anchor and always starts at its angle, so use `from-N` or `start` when the installed version may be that old.
- Consecutive `range="auto"` arcs follow each other: a curved menu.
- Labels over segments: two rings with the same range and start, one with N empty arcs, one with N text arcs. Each label lands over its segment.
- Text longer than its arc is clipped and reported in the console.

## Progress

Directly in a ring, an `<o-progress>` fills the range of that ring. Anywhere else it is [a gauge on its own](#progress-on-its-own).

| Attribute | Default | What it does |
| --- | --- | --- |
| `value` | `0` | Progress, out of `max`. |
| `max` | `100` | The value that fills the ring's range. Without it, `--o-max`. |
| `shape` | `none` | Same endings as arcs. Not applied with `variant="stroke"`. |
| `variant` | | `stroke` draws thin lines with round caps instead of bands. |
| `interactive`, `hit-width` | | As on arcs; the whole track is clickable. |

| Property or class | Default | What it does |
| --- | --- | --- |
| `--o-progress` | | The value, set from CSS. Wins over `value`. |
| `--o-value-angle` | read only | On the ring: the angle of the value from the start of the range. It comes from the `<o-progress>` there, or else from `--o-progress`, `--o-max` and `--o-range`. It is a registered angle, so it can take a `transition`. |
| `--o-fill` | `var(--o-gray-light)` | Bar color. Not used by `variant="stroke"`. |
| `--o-stroke` | `var(--o-fill)` | Bar outline, or the line color with `stroke`. |
| `--o-stroke-width` | `1` (`2` with `stroke`) | Outline or line width, in px. |
| `--o-back-fill` | `transparent` | Track color. Not used by `variant="stroke"`. |
| `--o-back-stroke` | `none` (gray with `stroke`) | Track outline, or the track line color. |
| `--o-back-stroke-width` | `1` | Track outline or line width, in px. |
| `.angle-0` … `.angle-360` | | Starts the bar at that angle instead of the ring's `--o-from`. On its own, use `.from-N`. |

On a `.ccw` ring the bar fills counterclockwise. A slider: `<o-progress interactive hit-width="14" tabindex="0" role="slider" …>` plus a `.satellite.at-value` handle in the same ring; you write the pointer and keyboard handlers.

With `aria-label`, `aria-labelledby` or `title`, a progress has the role `progressbar` and reports its value, minimum (0) and maximum by itself, from `value` or `--o-progress`. Without a name it stays decoration, so the bands of a chart add nothing for a screen reader to stop at. A `role` or an `aria-*` attribute of your own wins, and your role gets the same values.

### Progress on its own

Outside a ring, `<o-progress value="72" aria-label="Upload">72%</o-progress>` is a gauge in a box of its own. Its attributes, colors and `--o-progress` work as above.

| Control | Default | What it does |
| --- | --- | --- |
| `width`, `font-size` | `5em` wide, square | The size of the box. The band lies inside it, outline included. In a box that is not square the gauge is drawn in the middle. `width: 100%` fills a satellite. |
| Content | | Shown upright in the middle, over the band. On a ring the content is not shown. |
| `.range-N`, `.from-N`, `.ccw` | `360deg`, `0deg`, clockwise | Set on the element. The range, start and direction of a system around it lay out that system, not this gauge. |
| `--o-size-ratio` | `1` | Thickness of the band. `1` is a quarter of the radius. |
| `--o-back-fill` | faint, from the text color | The track. |
| `variant="stroke"` | | A thin line along the edge of the box. |

`--o-progress` and `--o-max` reach it from any ancestor, so one property can drive several gauges. It is an ordinary box for layout: an item of an `o-layout="orbit"`, flex or grid container, or inline in a line of text. Before the script runs, and without it, the content shows in the same box.

## Themes and colors

The default theme uses zero-specificity selectors. The cyan theme wraps `.theme-cyan` in `:where()` but its descendant selectors still count toward specificity. The palette (ten hues, seven shades each, as custom properties) is at https://zumerlab.com/orbit/craft/colors.html and the themes at https://zumerlab.com/orbit/craft/themes.html.
