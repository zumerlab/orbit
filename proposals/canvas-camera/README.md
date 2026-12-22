# A camera that travels, and rings painted on a canvas

In `main`, after 3.7.0. No release has it yet, and the names can still change.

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
- `--o-track` and `--o-track-width`: a color and a width for the lane itself. The line follows its marks, so on a spiral it is the spiral.

## Measured

Same markup, 1,000 marks, one frame while the ring winds. Median, 390×750 at 3x, on a machine without a GPU.

| | HTML in 3.7.0 | HTML now | Canvas |
| --- | --- | --- | --- |
| WebKit | 760 ms | 440 ms | 16 ms |
| Chromium | 160 ms | 150 ms | 17 ms |

HTML got faster too, because the rules that count the marks of a ring without JavaScript no longer run on every element of the page. For the same reason the first drawing takes 1.4 s in WebKit here, down from 2.9. The canvas needs that first drawing as well: the marks are boxes until it measures them.

The script grows from 33.6 to 42.2 KB gzipped.

[test/render.mjs](../../test/render.mjs) draws sixteen rings both ways and compares them pixel by pixel, with the camera in two places and after the changes a page makes later. At most 0.2% of the pixels differ, on text, turned rings and systems inside a satellite.

Two things that cost time to find:

- `content-visibility: hidden` saves nothing in WebKit, which keeps resolving the styles under it. `display: none` does.
- One path with thousands of dots takes WebKit seconds to fill. One `fillRect` per dot is the fast way in both engines.

## Marks as data

26,000 marks are too many to be elements. The demo gives them to its ring as a list, under `Symbol.for('zumer.orbit.marks.v1')`, and they start in half a second. It is an experiment: nothing documents it, no type covers it, and it can go.

## Not there yet

- Arcs and progress bands. They already end up as SVG paths, so they are the next step.
- Depth, 3D layouts, `fit` and `force`. Those lanes stay as HTML, and say so in the console.
- HTML inside a mark, its shadow, its background image, `::before` and `::after`. snapDOM could give them as an image, as long as it does not change in every frame.
- Clicks, focus and screen readers on painted marks, and `o-link` to them. What people read or touch belongs in HTML, on a ring beside the painted one.
- CSS animations and transitions on a painted ring.
