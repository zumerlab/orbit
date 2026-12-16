# Orbit examples

The [gallery](../../examples/index.html) opens with the [orbital observatory](../../examples/index.html#observatory). All examples share one search box, topic filters, favorites and detail navigation. Each example appears once in the full gallery and can match several topics.

To add an example, place a single list item in `#directory` in the index. Order the items as you want readers to encounter them. The gallery pairs small previews to fit them around wider ones. Set `data-topics` to a space-separated list of filter names and use `data-keywords` for search terms absent from the title and description.

- For a standalone page, add an `a.card` with a short `data-feature` caption. Its URL supplies the permanent example ID and works without JavaScript. [catalog.js](../../examples/catalog.js) reads the editable figures and variants. [instruments.js](../../examples/instruments.js) brings in external files for the observatory, inspectors and benchmark.
- For a clock or dashboard template, set `data-model` to its slug and keep the list item hidden. Preserve its original index in `window.pieces` so saved favorites, cities and samples survive changes to the gallery order.

The [Orbit 3 search](../../examples/index.html#orbit-3) finds sunflower seeds, a bead sculpture, a mechanical dial, a race circuit, a chord wheel and a force diagram.

These examples use the Orbit build served by the documentation site. Choose a clock and change its city, or choose a dashboard and switch between its sample datasets. The clocks use the browser's current time and IANA time zones. All dashboard data lives in the demo files.

Open **Edit source** in any detail view to change the HTML, CSS and JavaScript with a live preview. **Copy page** creates an HTML document that loads the Orbit runtime and CSS from the documentation site. The copied page can run without the gallery. Save your edits before switching examples.

## Try an edit

Open [Spectrum with the Bass sample](https://zumerlab.com/orbit/examples/#spectrum/source/bass). The HTML tab opens first. Look for the lane that holds the colored bars. In the [inspector](https://zumerlab.com/orbit/demos/inspector.html#bass), select a bar to read its exact angle, radius and CSS values.

```html
<div class="orbit-6 na-harmonics">
  <div class="vector" o-repeat="124"></div>
</div>
```

Change `124` to `48` to reduce the number of bars. Change `orbit-6` to `orbit-8` to move them outward. Orbit positions each vector relative to the `.gravity-spot` inside its `.bigbang`. Orbit expands `o-repeat` automatically. Each vector gets a zero-based `--o-index` and the group size in `--o-count`. Spectrum uses their ratio to distribute the hues evenly around the ring.

The editor puts the selected sample's initial values in the HTML. You can edit those values directly. Choosing another sample in the preview updates the readings while keeping the layout. Use the selector above the editor to load different starting values.

## Run locally

From the repository root, run `npm ci` and `npm run docs`. Open the [examples index](http://127.0.0.1:5174/examples/index.html#all), [world clocks](http://127.0.0.1:5174/examples/index.html#clocks) or [dashboards](http://127.0.0.1:5174/examples/index.html#dashboards). Serve the files over HTTP so the editor can read the demo sources.

With the server running, run `npx playwright install chromium` once and then `npm run test:demos` in a second terminal. It checks the gallery, the [inspector](http://127.0.0.1:5174/demos/inspector.html#bass) and the [benchmark](http://127.0.0.1:5174/demos/benchmark.html).

## Clock and dashboard templates

Use the **Edit HTML** links to open an example in the live editor. The **Template** column links to the source in this repository. Each `<template>` supplies both the gallery and the editor. To run an example locally, use its URL fragment with the local gallery URL.

| Edit HTML | Template | JavaScript | CSS |
| --- | --- | --- | --- |
| [Meridiano](https://zumerlab.com/orbit/examples/#meridiano/source) | [HTML](../../examples/index.html#L150-L210) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Selene](https://zumerlab.com/orbit/examples/#selene/source) | [HTML](../../examples/index.html#L212-L333) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Vector](https://zumerlab.com/orbit/examples/#vector/source) | [HTML](../../examples/index.html#L335-L412) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Bauhaus](https://zumerlab.com/orbit/examples/#bauhaus/source) | [HTML](../../examples/index.html#L414-L461) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Atlántico](https://zumerlab.com/orbit/examples/#atlantico/source) | [HTML](../../examples/index.html#L463-L535) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Púlsar](https://zumerlab.com/orbit/examples/#pulsar/source) | [HTML](../../examples/index.html#L537-L596) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Corsa](https://zumerlab.com/orbit/examples/#corsa/source) | [HTML](../../examples/index.html#L598-L816) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Solsticio](https://zumerlab.com/orbit/examples/#solsticio/source) | [HTML](../../examples/index.html#L818-L872) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Cumbre](https://zumerlab.com/orbit/examples/#cumbre/source) | [HTML](../../examples/index.html#L874-L946) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Áurea](https://zumerlab.com/orbit/examples/#aurea/source) | [HTML](../../examples/index.html#L948-L1046) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Activity](https://zumerlab.com/orbit/examples/#activity/source) | [HTML](../../examples/index.html#L1048-L1123) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [Telemetry](https://zumerlab.com/orbit/examples/#telemetry/source) | [HTML](../../examples/index.html#L1125-L1227) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Daylight](https://zumerlab.com/orbit/examples/#daylight/source) | [HTML](../../examples/index.html#L1229-L1281) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Sleep](https://zumerlab.com/orbit/examples/#sleep/source) | [HTML](../../examples/index.html#L1283-L1383) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [System](https://zumerlab.com/orbit/examples/#system/source) | [HTML](../../examples/index.html#L1385-L1483) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Navigation](https://zumerlab.com/orbit/examples/#navigation/source) | [HTML](../../examples/index.html#L1485-L1570) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Portfolio](https://zumerlab.com/orbit/examples/#portfolio/source) | [HTML](../../examples/index.html#L1572-L1627) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [Solar power](https://zumerlab.com/orbit/examples/#solar-power/source) | [HTML](../../examples/index.html#L1629-L1689) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Spectrum](https://zumerlab.com/orbit/examples/#spectrum/source) | [HTML](../../examples/index.html#L1691-L1760) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Solar system](https://zumerlab.com/orbit/examples/#solar-system/source) | [HTML](../../examples/index.html#L1762-L1818) | [nature.js](nature.js) | [nature.css](nature.css) |

[clock.js](clock.js) drives all ten clocks. [gallery.js](gallery.js) handles navigation, display preferences and favorites. Preferences stay in local storage. Use the left and right arrow keys to navigate an open detail view and Escape to close it.

[editor.js](editor.js) passes the selected example to the [site editor](../../assets/site.js). The editor includes only the selected example's named functions. Keep each function self-contained so it also runs on a copied page.

- `update(root, index)` writes the selected sample's values into a fresh template or updates existing elements when the selection changes.
- `setup(root, index)` runs after repeated marks exist. Use it to style individual bars or place stars. The gallery calls `Orbit.repeat(content)` before setup so these functions can read all marks in the detached fragment.
- `tick(root, time)` updates clock-specific displays once a second.

In CSS files, put styles specific to one example between `/* demo: slug */` and `/* demo: end */`. Keep shared rules outside those blocks.

The gallery uses [Roboto and Roboto Mono](../../assets/fonts.css). Copied pages load the same fonts from the Orbit site.
