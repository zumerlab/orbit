# World clocks and radial dashboards

These examples use the Orbit build served by the documentation site. Choose a clock and change its city, or choose a dashboard and switch between its sample datasets. The clocks use the browser's current time and IANA time zones. All dashboard data lives in the demo files.

Open **Edit source** in any detail view to change the HTML, CSS and JavaScript with a live preview. **Copy page** creates an HTML document that loads Orbit from unpkg. The copied page can run without the gallery. Save your edits before switching examples.

## Run locally

From the repository root, run `npm ci` and `npm run docs`. Open the [examples index](http://127.0.0.1:5174/examples/index.html#demos), [world clocks](http://127.0.0.1:5174/demos/gallery/index.html#clocks) or [dashboards](http://127.0.0.1:5174/demos/gallery/index.html#dashboards). Serve the files over HTTP so the editor can read the demo sources.

With the server running, run `npx playwright install chromium` once and then `node test/gallery.mjs` in a second terminal.

## Demo sources

The links in the first column open individual demos on the documentation site. Use the same fragments on the local gallery URL.

| Demo | JavaScript | CSS |
| --- | --- | --- |
| [Meridiano](https://zumerlab.com/orbit/demos/gallery/#meridiano) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Selene](https://zumerlab.com/orbit/demos/gallery/#selene) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Vector](https://zumerlab.com/orbit/demos/gallery/#vector) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Bauhaus](https://zumerlab.com/orbit/demos/gallery/#bauhaus) | [atelier.js](atelier.js) | [atelier.css](atelier.css) |
| [Atlántico](https://zumerlab.com/orbit/demos/gallery/#atlantico) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Púlsar](https://zumerlab.com/orbit/demos/gallery/#pulsar) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Corsa](https://zumerlab.com/orbit/demos/gallery/#corsa) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Solsticio](https://zumerlab.com/orbit/demos/gallery/#solsticio) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Cumbre](https://zumerlab.com/orbit/demos/gallery/#cumbre) | [modern.js](modern.js) | [modern.css](modern.css) |
| [Áurea](https://zumerlab.com/orbit/demos/gallery/#aurea) | [timepieces.js](timepieces.js) | [timepieces.css](timepieces.css) |
| [Activity](https://zumerlab.com/orbit/demos/gallery/#activity) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [Telemetry](https://zumerlab.com/orbit/demos/gallery/#telemetry) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Daylight](https://zumerlab.com/orbit/demos/gallery/#daylight) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Sleep](https://zumerlab.com/orbit/demos/gallery/#sleep) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [System](https://zumerlab.com/orbit/demos/gallery/#system) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Navigation](https://zumerlab.com/orbit/demos/gallery/#navigation) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Portfolio](https://zumerlab.com/orbit/demos/gallery/#portfolio) | [metrics.js](metrics.js) | [metrics.css](metrics.css) |
| [Solar power](https://zumerlab.com/orbit/demos/gallery/#solar-power) | [tech.js](tech.js) | [tech.css](tech.css) |
| [Spectrum](https://zumerlab.com/orbit/demos/gallery/#spectrum) | [nature.js](nature.js) | [nature.css](nature.css) |
| [Solar system](https://zumerlab.com/orbit/demos/gallery/#solar-system) | [nature.js](nature.js) | [nature.css](nature.css) |

[clock.js](clock.js) drives all ten clocks. [gallery.js](gallery.js) handles navigation, display preferences and favorites. Preferences stay in local storage. Use the left and right arrow keys to navigate an open detail view and Escape to close it.

[editor.js](editor.js) passes the selected example to the [site editor](../../assets/site.js). In the source files, keep code specific to a single example between `/* demo: slug */` and `/* demo: end */`. Shared styles and helpers go outside these blocks. This keeps the live editor and the gallery on the same source.

The gallery uses local copies of [Inter](fonts/Inter-LICENSE) and [IBM Plex Mono](fonts/Mono-LICENSE) under the SIL Open Font License. Copied pages use system fonts.
