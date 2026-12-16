# Orbit examples, world clocks and radial dashboards

The [examples gallery](../../examples/index.html) combines demos, clocks, dashboards and all other examples in one view. The original clock and dashboard IDs remain numeric. The other examples use stable URL slugs. The index keeps its links in HTML so the pages are still reachable without the gallery script.

To add a drawing, link its page from the appropriate list in `#directory` in the index. Use a unique file name and a short `data-feature` description. [catalog.js](../../examples/catalog.js) reads the page's editable figures, including variants. Standalone demos provide a main element, inline styles and a final script. The HTML editor, preview and page copy all read the same source. Only nearby previews stay mounted.

The [Orbit 3 collection](../../examples/index.html#orbit-3) includes layouts for seeds, a bead sculpture, a mechanical dial, a race circuit, a chord wheel and a force diagram.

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

## Demo sources

Use **Edit HTML** to open a demo in the live editor. The **Template** column links to the source in this repository. Each `<template>` supplies both the gallery and the editor. To run an example locally, use its URL fragment with the local gallery URL.

| Edit HTML | Template | JavaScript | CSS |
| --- | --- | --- | --- |
| [Meridiano](https://zumerlab.com/orbit/examples/#meridiano/source) | [HTML](../../examples/index.html#L158-L218) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Selene](https://zumerlab.com/orbit/examples/#selene/source) | [HTML](../../examples/index.html#L220-L341) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Vector](https://zumerlab.com/orbit/examples/#vector/source) | [HTML](../../examples/index.html#L343-L420) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Bauhaus](https://zumerlab.com/orbit/examples/#bauhaus/source) | [HTML](../../examples/index.html#L422-L469) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Atlántico](https://zumerlab.com/orbit/examples/#atlantico/source) | [HTML](../../examples/index.html#L471-L543) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Púlsar](https://zumerlab.com/orbit/examples/#pulsar/source) | [HTML](../../examples/index.html#L545-L604) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Corsa](https://zumerlab.com/orbit/examples/#corsa/source) | [HTML](../../examples/index.html#L606-L824) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Solsticio](https://zumerlab.com/orbit/examples/#solsticio/source) | [HTML](../../examples/index.html#L826-L880) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Cumbre](https://zumerlab.com/orbit/examples/#cumbre/source) | [HTML](../../examples/index.html#L882-L954) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Áurea](https://zumerlab.com/orbit/examples/#aurea/source) | [HTML](../../examples/index.html#L956-L1054) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Activity](https://zumerlab.com/orbit/examples/#activity/source) | [HTML](../../examples/index.html#L1056-L1131) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [Telemetry](https://zumerlab.com/orbit/examples/#telemetry/source) | [HTML](../../examples/index.html#L1133-L1235) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Daylight](https://zumerlab.com/orbit/examples/#daylight/source) | [HTML](../../examples/index.html#L1237-L1289) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Sleep](https://zumerlab.com/orbit/examples/#sleep/source) | [HTML](../../examples/index.html#L1291-L1391) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [System](https://zumerlab.com/orbit/examples/#system/source) | [HTML](../../examples/index.html#L1393-L1491) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Navigation](https://zumerlab.com/orbit/examples/#navigation/source) | [HTML](../../examples/index.html#L1493-L1578) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Portfolio](https://zumerlab.com/orbit/examples/#portfolio/source) | [HTML](../../examples/index.html#L1580-L1635) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [Solar power](https://zumerlab.com/orbit/examples/#solar-power/source) | [HTML](../../examples/index.html#L1637-L1697) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Spectrum](https://zumerlab.com/orbit/examples/#spectrum/source) | [HTML](../../examples/index.html#L1699-L1768) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Solar system](https://zumerlab.com/orbit/examples/#solar-system/source) | [HTML](../../examples/index.html#L1770-L1826) | [nature.js](nature.js) | [nature.css](nature.css) |

[clock.js](clock.js) drives all ten clocks. [gallery.js](gallery.js) handles navigation, display preferences and favorites. Preferences stay in local storage. Use the left and right arrow keys to navigate an open detail view and Escape to close it.

[editor.js](editor.js) passes the selected example to the [site editor](../../assets/site.js). The editor includes only the selected demo's named functions. Keep each function self-contained so it also runs on a copied page.

- `update(root, index)` writes the selected sample's values into a fresh template or updates existing elements when the selection changes.
- `setup(root, index)` runs after repeated marks exist. Use it to style individual bars or place stars. The gallery calls `Orbit.repeat(content)` before setup so these functions can read all marks in the detached fragment.
- `tick(root, time)` updates clock-specific displays once a second.

In CSS files, put styles specific to one demo between `/* demo: slug */` and `/* demo: end */`. Keep shared rules outside those blocks.

The gallery uses [Roboto and Roboto Mono](../../assets/fonts.css). Copied pages load the same fonts from the Orbit site.
