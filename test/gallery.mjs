// Run with npm run docs serving the local gallery.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const gallery = `http://127.0.0.1:${process.env.PORT ?? 5174}/demos/gallery/index.html`;
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date('2025-05-17T15:42:20Z'));
  await page.goto(new URL('/examples/index.html#demos', gallery).href);
  const cards = page.locator('a.card[href*="demos/gallery/"]');
  assert.equal(await cards.count(), 2);
  await cards.filter({ hasText: 'World clocks' }).click();
  await page.waitForURL(gallery + '#clocks');

  const tiles = page.locator('#gallery .tile');
  const detail = page.locator('#detail');
  const clocks = tiles.filter({ has: page.locator('[data-clock="city"]') });
  await clocks.first().waitFor();
  assert.equal(await clocks.count(), 10, 'ten world clocks');
  const first = clocks.first();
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
  await detail.locator('.dismiss').click();
  await page.locator('.gallery-tabs a[href="#favorites"]').click();
  await page.locator('.gallery-tabs a[href="#favorites"][aria-current="page"]').waitFor();
  assert.equal(await tiles.count(), 1, 'only the saved clock is shown');
  assert.equal(await tiles.locator('h2').innerText(), name);
  await tiles.locator('.love').click();
  assert.equal(await tiles.count(), 0);
  assert.ok(await page.locator('.empty a').first().evaluate((a) => a === document.activeElement));

  await page.locator('.gallery-tabs a[href="#dashboards"]').click();
  const dashboards = tiles.filter({ has: page.locator('[data-select="period"]') });
  await dashboards.first().waitFor();
  assert.equal(await dashboards.count(), 10, 'ten dashboards with period selectors');
  const activity = dashboards.filter({ has: page.getByRole('heading', { name: 'Activity' }) });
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
  const source = detail.locator('details.source');
  await source.locator('summary').click();
  await source.locator('.example .bar [data-tab="js"]').click();
  assert.match(await source.locator('.example textarea').inputValue(), /gravity-spot|orbit-|bigbang/);
  await source.frameLocator('.example iframe').locator('.bigbang').first().waitFor();

  const city = detail.locator('[data-select="city"]');
  const code = source.locator('.example textarea');
  await city.selectOption({ label: 'UTC' });
  await source.locator('.bar [data-tab="js"]').click();
  assert.match(await code.inputValue(), /updateClock\(drawing, model, "UTC"/);
  const edited = (await code.inputValue()) + '\n// Edited';
  await code.fill(edited);
  await city.selectOption({ label: 'London' });
  assert.equal(await code.inputValue(), edited, 'changing cities preserves edited code');
  await source.locator('.reset').click();
  await source.locator('.bar [data-tab="js"]').click();
  assert.match(await code.inputValue(), /updateClock\(drawing, model, "Europe\/London"/);
  assert.deepEqual(errors, []);
  console.log('Gallery smoke test passed.');
} finally {
  await browser.close();
}
