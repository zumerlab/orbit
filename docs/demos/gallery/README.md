# World clocks and radial dashboards

These examples use the Orbit build served by the documentation site. Choose a clock and change its city, or choose a dashboard and switch between its sample datasets. The clocks use the browser's current time and IANA time zones. All dashboard data lives in the demo files.

Open **Edit source** in any detail view to change the HTML, CSS and JavaScript with a live preview. **Copy page** creates an HTML document that loads Orbit from unpkg. The copied page can run without the gallery. Save your edits before switching examples.

## Try an edit

Open [Spectrum with the Bass sample](https://zumerlab.com/orbit/demos/gallery/#spectrum/source/bass). The HTML tab opens first. Look for the lane that holds the colored bars.

```html
<div class="orbit-6 na-harmonics">
  <div class="vector" data-repeat="124"></div>
</div>
```

Change `124` to `48` to reduce the number of bars. Change `orbit-6` to `orbit-8` to move them outward. Orbit positions each vector relative to the `.gravity-spot` inside its `.bigbang`. The `data-repeat` shortcut belongs to the demo. The JS tab includes the small `repeatMarks` function that copies a mark, and **Copy page** includes it too.

The editor puts the selected sample's initial values in the HTML. You can edit those values directly. Choosing another sample in the preview updates the readings while keeping the layout. Use the selector above the editor to load different starting values.

## Run locally

From the repository root, run `npm ci` and `npm run docs`. Open the [examples index](http://127.0.0.1:5174/examples/index.html#demos), [world clocks](http://127.0.0.1:5174/demos/gallery/index.html#clocks) or [dashboards](http://127.0.0.1:5174/demos/gallery/index.html#dashboards). Serve the files over HTTP so the editor can read the demo sources.

With the server running, run `npx playwright install chromium` once and then `node test/gallery.mjs` in a second terminal.

## Demo sources

Use **Edit HTML** to open a demo in the live editor. The **Template** column links to the source in this repository. Each `<template>` supplies both the gallery and the editor. To run an example locally, use its URL fragment with the local gallery URL.

| Edit HTML | Template | JavaScript | CSS |
| --- | --- | --- | --- |
| [Meridiano](https://zumerlab.com/orbit/demos/gallery/#meridiano/source) | [HTML](index.html#L61-L121) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Selene](https://zumerlab.com/orbit/demos/gallery/#selene/source) | [HTML](index.html#L123-L244) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Vector](https://zumerlab.com/orbit/demos/gallery/#vector/source) | [HTML](index.html#L246-L323) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Bauhaus](https://zumerlab.com/orbit/demos/gallery/#bauhaus/source) | [HTML](index.html#L325-L372) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Atlántico](https://zumerlab.com/orbit/demos/gallery/#atlantico/source) | [HTML](index.html#L374-L446) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Púlsar](https://zumerlab.com/orbit/demos/gallery/#pulsar/source) | [HTML](index.html#L448-L507) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Corsa](https://zumerlab.com/orbit/demos/gallery/#corsa/source) | [HTML](index.html#L509-L727) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Solsticio](https://zumerlab.com/orbit/demos/gallery/#solsticio/source) | [HTML](index.html#L729-L783) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Cumbre](https://zumerlab.com/orbit/demos/gallery/#cumbre/source) | [HTML](index.html#L785-L854) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Áurea](https://zumerlab.com/orbit/demos/gallery/#aurea/source) | [HTML](index.html#L856-L954) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Activity](https://zumerlab.com/orbit/demos/gallery/#activity/source) | [HTML](index.html#L956-L1031) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [Telemetry](https://zumerlab.com/orbit/demos/gallery/#telemetry/source) | [HTML](index.html#L1033-L1135) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Daylight](https://zumerlab.com/orbit/demos/gallery/#daylight/source) | [HTML](index.html#L1137-L1189) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Sleep](https://zumerlab.com/orbit/demos/gallery/#sleep/source) | [HTML](index.html#L1191-L1291) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [System](https://zumerlab.com/orbit/demos/gallery/#system/source) | [HTML](index.html#L1293-L1391) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Navigation](https://zumerlab.com/orbit/demos/gallery/#navigation/source) | [HTML](index.html#L1393-L1478) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Portfolio](https://zumerlab.com/orbit/demos/gallery/#portfolio/source) | [HTML](index.html#L1480-L1535) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [Solar power](https://zumerlab.com/orbit/demos/gallery/#solar-power/source) | [HTML](index.html#L1537-L1592) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Spectrum](https://zumerlab.com/orbit/demos/gallery/#spectrum/source) | [HTML](index.html#L1594-L1663) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Solar system](https://zumerlab.com/orbit/demos/gallery/#solar-system/source) | [HTML](index.html#L1665-L1715) | [nature.js](nature.js) | [nature.css](nature.css) |

[clock.js](clock.js) drives all ten clocks. [gallery.js](gallery.js) handles navigation, display preferences and favorites. Preferences stay in local storage. Use the left and right arrow keys to navigate an open detail view and Escape to close it.

[editor.js](editor.js) passes the selected example to the [site editor](../../assets/site.js). The editor includes only the selected demo's named functions. Keep each function self-contained so it also runs on a copied page.

- `update(root, index)` writes the selected sample's values into a fresh template or updates existing elements when the selection changes.
- `setup(root, index)` runs after repeated marks exist. Use it to style individual bars or place stars.
- `tick(root, time)` updates clock-specific displays once a second.

In CSS files, put styles specific to one demo between `/* demo: slug */` and `/* demo: end */`. Keep shared rules outside those blocks.

The gallery uses local copies of [Inter](fonts/Inter-LICENSE) and [IBM Plex Mono](fonts/Mono-LICENSE) under the SIL Open Font License. Copied pages use system fonts.
