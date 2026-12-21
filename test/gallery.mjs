// Run with npm run docs serving the local gallery.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const gallery = `http://127.0.0.1:${process.env.PORT ?? 5174}/examples/index.html`;
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date('2025-05-17T15:42:20Z'));
  const legacy = new URL('/demos/gallery/index.html', gallery).href;
  await page.goto(legacy + '#spectrum/source/bass');
  await page.waitForURL(gallery + '#spectrum/source/bass');
  await page.locator('#detail .source [data-tab="html"][aria-expanded=true]').waitFor();
  await page.goto(new URL('/demos/index.html', gallery).href);
  await page.waitForURL(gallery + '#all');
  await page.locator('#gallery [data-slug="observatory"]').waitFor();
  await page.goto(gallery + '#demos');
  await page.waitForURL(gallery + '#all');
  assert.equal(await page.locator('a[href="#demos"]').count(), 0);
  const initial = await page.evaluate(() => performance.timeOrigin);
  await page.locator('.gallery-tabs a[href="#clocks"]').click();
  await page.waitForURL(gallery + '#clocks');
  await page.locator('body[data-tab="clocks"]').waitFor();
  assert.equal(await page.evaluate(() => performance.timeOrigin), initial, 'collections share one page');

  const tiles = page.locator('#gallery .tile');
  const detail = page.locator('#detail');
  const clocks = tiles.filter({ has: page.locator('[data-clock="city"]') });
  await clocks.first().waitFor();
  assert.equal(await clocks.count(), 10, 'ten world clocks');
  // All gallery items must have real, editable Orbit markup before scripts run.
  const templates = await page.evaluate(() =>
    window.pieces.map(({ slug }) => {
      const drawing = document.getElementById('demo-' + slug).content;
      const marks = [...drawing.querySelectorAll('[o-repeat]')];
      return !!drawing.querySelector('.bigbang .gravity-spot [class^="orbit-"]') &&
        marks.every((mark) => mark.matches('.satellite, .vector, .side') &&
          [...mark.parentElement.classList].some((name) => /^orbit(-\d+)?$/.test(name)));
    })
  );
  assert.equal(templates.length, 20);
  assert.ok(templates.every(Boolean));

  const first = page.locator('#gallery [data-slug="meridiano"]');
  await first.scrollIntoViewIfNeeded();
  await first.locator('.ax-tick .vector').nth(59).waitFor({state:'attached'});
  await page.evaluate(() => Orbit.ready());
  assert.equal(await first.locator('.ax-tick .vector').count(), 60, 'automatic expansion of minute ticks');
  assert.equal(await first.locator('.ax-major .vector').count(), 12, 'automatic expansion of hour ticks');
  const name = await first.locator('h2').innerText();
  await first.locator('.open').click();
  assert.equal(await detail.locator('#detailName').innerText(), name);
  const time = detail.locator('.readout [data-clock="main"]');
  const local = await time.innerText();
  await detail.locator('[data-select="city"]').selectOption({ label: 'UTC' });
  assert.notEqual(await time.innerText(), local, 'changing the city updates the display');
  assert.equal(await time.innerText(), '15:42');
  assert.equal(await first.locator('[data-clock="city"]').innerText(), 'UTC');

  await detail.locator('.love').click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('orbit-gallery-1')));
  assert.deepEqual(saved.favorites, [0], 'saved IDs survive reordering');
  assert.equal(saved.cities[0], 'UTC');
  await detail.locator('.dismiss').click();
  await page.locator('.gallery-tabs a[href="#favorites"]').click();
  await page.locator('.gallery-tabs a[href="#favorites"][aria-current="page"]').waitFor();
  assert.equal(await tiles.count(), 1, 'only the saved clock is shown');
  assert.equal(await tiles.locator('h2').innerText(), name);
  await tiles.locator('.love').click();
  assert.equal(await tiles.count(), 0);
  assert.ok(await page.locator('.empty a').first().evaluate((a) => a === document.activeElement));

  await page.locator('.gallery-tabs a[href="#dashboards"]').click();
  await page.locator('body[data-tab="dashboards"]').waitFor();
  const dashboards = tiles.filter({ has: page.locator('[data-select="period"]') });
  await dashboards.first().waitFor();
  assert.equal(await dashboards.count(), 10, 'ten dashboards with period selectors');
  const activity = dashboards.filter({ has: page.getByRole('heading', { name: 'Activity' }) });
  await activity.scrollIntoViewIfNeeded();
  const ring = activity.locator('o-progress').first();
  await ring.locator('path').first().waitFor({ state: 'attached' });
  const before = await ring.getAttribute('value');
  await activity.locator('[data-select="period"]').selectOption({ index: 1 });
  assert.notEqual(await ring.getAttribute('value'), before, 'period changes activity data');

  // Exercise a fresh deep link, independent of hash changes on the loaded page.
  await page.goto('about:blank');
  await page.goto(`${gallery}#selene`);
  await detail.waitFor();
  assert.equal(await detail.locator('#detailName').innerText(), 'Selene');
  await page.evaluate(() => Orbit.ready());
  const diamonds = await detail.locator('.ax-numerals .satellite').allTextContents();
  assert.deepEqual(diamonds, ['12', '◆', '◆', '3', '◆', '◆', '6', '◆', '◆', '9', '◆', '◆']);
  const stars = detail.locator('.ax-sky > .satellite');
  assert.equal(await stars.count(), 124, 'setup receives all stars from the detached fragment');
  assert.ok(await stars.evaluateAll((nodes) => nodes.every((star) => star.style.getPropertyValue('--star'))));
  const source = detail.locator('details.source');
  await source.locator('summary').click();
  const code = source.locator('.example textarea');
  await source.locator('[data-tab="html"][aria-expanded="true"]').waitFor();
  assert.equal(await source.locator('[data-tab="html"]').getAttribute('aria-controls'), await source.locator('.example .code').getAttribute('id'));
  assert.match(await code.inputValue(), /class="orbit-10 ax-tick"/);
  await source.frameLocator('.example iframe').locator('.bigbang').first().waitFor();

  const city = detail.locator('[data-select="city"]');
  await city.selectOption({ label: 'UTC' });
  await source.locator('.bar [data-tab="js"]').click();
  assert.match(await code.inputValue(), /updateClock\(drawing, "UTC"/);
  const edited = (await code.inputValue()) + '\n// Edited';
  await code.fill(edited);
  await code.press('Escape');
  assert.ok(await detail.isVisible(), 'Escape closes the editor before the surrounding dialog');
  const js = source.locator('.bar [data-tab="js"]');
  assert.equal(await js.getAttribute('aria-expanded'), 'false');
  assert.ok(await js.evaluate(button => document.activeElement === button));
  await js.press('Enter');
  assert.equal(await code.inputValue(), edited, 'reopening keeps the edited source');
  await city.selectOption({ label: 'London' });
  assert.equal(await code.inputValue(), edited, 'changing cities preserves edited code');
  await source.locator('.reset').click();
  await source.locator('.bar [data-tab="js"]').click();
  assert.match(await code.inputValue(), /updateClock\(drawing, "Europe\/London"/);
  // Open a specific dashboard sample directly in the editor.
  await page.goto(gallery + '#spectrum/source/bass');
  await detail.getByRole('heading', { name: 'Spectrum' }).waitFor();
  await source.locator('[data-tab="html"][aria-expanded="true"]').waitFor();
  const markup = await code.inputValue();
  assert.match(markup, /<option selected>Bass<\/option>/);
  assert.match(markup, /class="orbit-6 na-harmonics"/);
  assert.match(markup, /class="vector" o-repeat="124"/);
  assert.match(markup, /−17\.5/);

  const preview = source.frameLocator('iframe');
  const bars = preview.locator('.na-harmonics .vector');
  await bars.nth(123).waitFor();
  await code.fill(markup.replace('o-repeat="124"', 'o-repeat="48"'));
  await bars.nth(48).waitFor({ state: 'detached' });
  await bars.nth(47).waitFor();
  assert.equal(await bars.count(), 48);
  const colors = await bars.evaluateAll(async (marks) => {
    await Orbit.ready();
    return marks.map((mark) => getComputedStyle(mark).backgroundColor);
  });
  assert.equal(new Set(colors).size, 48, 'each repeated bar gets a distinct hue');
  await preview.locator('select').selectOption({ label: 'Vocals' });
  assert.equal(await preview.locator('[data-loudness]').innerText(), '−19.6');
  assert.equal(await bars.count(), 48, 'switching samples keeps the edited HTML');

  // Intercept "Copy page" without changing the system clipboard.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText(text) { window.copied = text; } },
  }));
  await source.locator('[data-act="copy"]').click();
  await page.waitForFunction(() => window.copied);
  const copied = await page.evaluate(() => window.copied);
  assert.match(copied, /o-repeat="48"/);
  assert.ok(copied.includes('https://zumerlab.com/orbit/orbit/orbit.min.js'));
  assert.ok(copied.includes('https://zumerlab.com/orbit/orbit/orbit.min.css'));
  assert.ok(copied.includes('https://zumerlab.com/orbit/assets/fonts.css'));
  assert.match(copied, /Orbit\.repeat\(drawing\)/);
  assert.doesNotMatch(copied, /repeatMarks|data-repeat/);
  assert.doesNotMatch(copied, /model\.render|drawing\.innerHTML|pieces\[/);

  // The copy can be opened outside the gallery. Serve the version that this
  // checkout will publish, even if the installed npm version is older.
  const standalone = await browser.newPage();
  standalone.on('pageerror', error => errors.push(error.message));
  await standalone.route('https://zumerlab.com/orbit/**', async route => {
    const path = new URL(route.request().url()).pathname.slice('/orbit'.length);
    const response = await standalone.request.get(new URL(path, gallery).href);
    await route.fulfill({ response, headers: { ...response.headers(), 'access-control-allow-origin': '*' } });
  });
  await standalone.setContent(copied);
  await standalone.evaluate(() => Orbit.ready());
  assert.ok(await standalone.evaluate(async () => {
    const fonts = await document.fonts.load('500 15px Roboto');
    return fonts.length > 0 && getComputedStyle(document.querySelector('.drawing')).fontFamily.startsWith('Roboto');
  }), 'copied examples load the site font');
  assert.equal(await standalone.locator('.na-harmonics .vector').count(), 48);
  await standalone.locator('select').selectOption({ label: 'Vocals' });
  assert.notEqual(await standalone.locator('[data-loudness]').innerText(), '−17.5');

  // The home page opens examples in the same gallery as the index.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(new URL('/index.html', gallery).href);
  await page.frameLocator('#showcase iframe.on').locator('#system').waitFor();
  const caption = page.locator('#showcase-link');
  assert.equal(await caption.getAttribute('href'), 'examples/index.html#observatory');
  await page.locator('#showcase .dots button[aria-label="Speedometer"]').click();
  await caption.click();
  await page.locator('#detail[open][data-slug="04-arrow-gauge"]').waitFor();
  assert.deepEqual(errors, []);
  console.log('Gallery smoke test passed.');
} finally {
  await browser.close();
}
