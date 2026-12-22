# A camera that travels, and rings painted on a canvas

In Orbit since 3.8.0. The [docs](https://zumerlab.com/orbit/craft/declarative.html#canvas) say how to use it. These are the notes of how it was built and measured.

Orbit describes 1,000 marks as easily as 10. The browser does not move them as easily: every mark is a box, and turning the ring resolves the styles of all of them in each frame. The zoom also stopped at 10, and the camera could not leave the center.

[primes.html](primes.html) puts both changes together. Compile first, then open it: the first primes hop along a line, the line winds up, and 26,000 of them end on one ring, seen from 130,000 times farther away.

## The camera

```html
<div class="bigbang" o-camera="none" o-zoom="400" o-pan-x=".43" o-pan-y="-.25">
<div class="bigbang" o-camera="none" o-look="moon" o-transition="700ms">
```

- `o-pan-x` and `o-pan-y` name the point the camera looks at, in radii of the universe: 0 is the center and 1 the edge of `orbit-12`. The camera zooms into that point and turns around it.
- `o-look` keeps a mark in the middle by its ID, also in a nested system and while the clock moves it. With `o-transition` the camera travels to it.
- `o-zoom` takes any positive number. The visitor stays within ten times the zoom the page gives, each way, which is the old range for a scene that starts at 1.

This changes one thing for existing pages: `Orbit.camera(box).set({ zoom: 11 })` used to give 10 and now gives 11.

`o-look` stays in Orbit because it only changes where you look from. What changes what is on screen belongs in Zumly.

## Painted rings

```html
<div class="orbit-12 fit-range" o-render="canvas">
  <i class="satellite" o-weight="1"></i>
  <i class="satellite" o-weight="2"></i>
</div>
```

The markup and the CSS stay as they are. Orbit measures the marks once, takes the ring out of the layout and paints it on one canvas per universe, with the same camera as the HTML around it. `--o-from`, `--o-range`, `--o-direction`, `--o-fit-range`, `opacity`, a `clip-path` circle, `o-turns` and the other curve attributes then move the ring without measuring again. Any other change to the ring, its marks or its universe measures again. For a style written outside the universe, call `Orbit.refresh(ring)`.

A system inside a satellite is painted with it, and needs no `o-render` of its own. When the clock moves the satellite, its system goes along.

Two properties exist only here:

- `--o-zoom-grow`: how much of the zoom reaches the size of the marks. 1 is all of it, as in HTML. 0 keeps them the same size on screen.
- `--o-track` and `--o-track-width`: a color and a width for the lane itself. The line follows its curve, so on a spiral it is the spiral.

## Satellites that travel

```html
<div class="orbit-2" id="count" o-period="9s"></div>
<div class="orbit-12" o-render="canvas" o-layout="path" o-path="M0 0 a.5 .5 0 0 0 0 -1 a.5 .5 0 0 0 0 -1"
     o-travel="once" o-sync="count" style="--o-trail: 200px">
  <i class="satellite" o-at="0"></i>
</div>
```

The clock of a lane turns it. With `o-travel` the lane keeps still, and its satellites go along the curve: one turn of the clock takes them once around. `o-ratio`, `o-phase`, `o-direction` and the rest mean what they always did. It needs a curve, so the layout is `path`, `bezier`, `spiral`, `logarithmic` or `superellipse`. It works as HTML and on a canvas.

- On its own, a satellite that gets to the end starts again. With `once` it shows only while it is on the lane.
- `o-at` is where a satellite starts. Without it, they share the lane.
- `--o-trail` and `--o-trail-width` draw where a satellite comes from, in its text color, fading away behind it. Only on a canvas, also on a ring that turns. Both grow with the zoom as the satellite does.

## Measured

Same markup, 1,000 marks, one frame while the ring winds. Median, 390×750 at 3x, on a machine without a GPU.

| | HTML in 3.7.0 | HTML now | Canvas |
| --- | --- | --- | --- |
| WebKit | 760 ms | 440 ms | 16 ms |
| Chromium | 160 ms | 150 ms | 17 ms |

HTML got faster too, because the rules that count the marks of a ring without JavaScript no longer run on every element of the page. For the same reason the first drawing takes 1.4 s in WebKit here, down from 2.9. The canvas needs that first drawing as well: the marks are boxes until it measures them.

With 168 systems, each with a lane of up to 100 half turns and a satellite that hops along it, a frame takes 17 ms in Chromium. When HTML satellites held those systems it took 44: the camera resolves the styles of everything inside it, also of what is on the canvas.

The script grows from 33.6 to 46.3 KB gzipped.

[test/render.mjs](../../test/render.mjs) draws nineteen rings both ways and compares them pixel by pixel, with the camera in two places and after the changes a page makes later. At most 0.2% of the pixels differ, on text, turned rings and systems inside a satellite. [test/travel.mjs](../../test/travel.mjs) compares fifteen paths with the measures of the browser.

Three things that cost time to find:

- `content-visibility: hidden` saves nothing in WebKit, which keeps resolving the styles under it. `display: none` does.
- One path with thousands of dots takes WebKit seconds to fill. One `fillRect` per dot is the fast way in both engines.
- A `moveTo` before an `arc` makes its stroke four times slower in WebKit. The trails draw one arc at a time.

## Marks as data

26,000 marks are too many to be elements. The demo gives them to its ring as a list, under `Symbol.for('zumer.orbit.marks.v1')`, and they start in half a second. It is an experiment: nothing documents it, no type covers it, and it can go.

## Not there yet

- Arcs and progress bands. They already end up as SVG paths, so they are the next step.
- Depth, 3D layouts, `fit` and `force`. Those lanes stay as HTML, and say so in the console.
- HTML inside a mark, its shadow, its background image, `::before` and `::after`. snapDOM could give them as an image, as long as it does not change in every frame.
- Clicks, focus and screen readers on painted marks, and `o-link` to them. What people read or touch belongs in HTML, on a ring beside the painted one.
- CSS animations and transitions on a painted ring.
