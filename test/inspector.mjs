// Run with npm run docs serving the local examples.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5174}/demos/inspector.html`);
  const dial = page.locator('#scene .bigbang');
  const mark = page.locator('#mark');
  const text = id => page.locator('#' + id).innerText();
  const settle = () => page.evaluate(async () => {
    await Orbit.ready();
    await new Promise(requestAnimationFrame);
  });
  await mark.locator('option').first().waitFor({ state: 'attached' });
  assert.equal(await mark.locator('option').count(), 12 + 60 + 36);
  assert.equal(await text('count'), '12');
  assert.equal(await text('angle'), '55.4°');

  const satellite = dial.locator('.satellite');
  await satellite.nth(3).hover();
  assert.equal(await text('index'), '3');
  assert.equal(await text('fraction'), '0.2727');
  assert.ok(Math.abs(parseFloat(await text('theta')) - 110.8) < 0.5);
  await satellite.nth(3).click();
  await satellite.nth(5).hover();
  assert.equal(await text('index'), '3', 'pin stops hover updates');
  await page.locator('#drawing').press('ArrowRight');
  assert.equal(await text('index'), '4');
  await page.locator('#weight').press('Home');
  await settle();
  assert.equal(await text('angle'), '120°', 'equal weights put satellite 4 at 120°');
  await page.locator('#rotation').press('ArrowRight');
  await settle();
  assert.equal(await text('angle'), '121°');
  await page.locator('#guides').uncheck();
  assert.equal(await dial.evaluate(el => el.classList.contains('dev-orbit')), false);

  await page.selectOption('#example', 'bass');
  await page.waitForFunction(() => document.querySelector('#count').textContent === '124');
  assert.ok(page.url().endsWith('#bass'));
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#count').textContent === '124');
  assert.equal(await page.locator('[data-loudness]').innerText(), '−17.5');
  assert.equal(await mark.locator('option').count(), 124 + 72 + 1);
  await mark.selectOption({ index: 125 });
  assert.equal(await text('count'), '72');
  const radius = parseFloat(await text('distance'));
  await page.setViewportSize({ width: 360, height: 790 });
  await page.waitForFunction(old => parseFloat(document.querySelector('#distance').textContent) < old, radius);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  // Exercise the optional inspector in the actual editable example frames.
  await page.goto(new URL('/craft/visual-aids.html#flow', page.url()).href);
  const days = page.frameLocator('figure[data-dev] iframe').first();
  await days.locator('#days input').first().focus();
  await days.locator('[data-guide="readout"]').waitFor();
  await days.locator('#size').press('Home');
  await days.locator('[data-guide="reason"]').waitFor();
  await days.locator('#guides').uncheck();
  await days.locator('[data-orbit-inspector]').waitFor({ state: 'detached' });
  await days.locator('#size').press('End');
  await days.locator('#guides').check();
  await days.locator('[data-guide="lane"]').first().waitFor();
  assert.ok(await days.locator('#days input').first().isChecked());
  await page.locator('figure[data-dev] iframe').nth(1).scrollIntoViewIfNeeded();
  const scene = page.frameLocator('figure[data-dev] iframe').nth(1);
  await scene.locator('[data-guide="curve"]').waitFor();
  await scene.locator('select').selectOption('helix');
  await scene.locator('[data-guide="helix"]').waitFor();
  await scene.locator('[o-camera]').press('ArrowRight');
  await scene.locator('[o-camera]').press('Home');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log('Orbit inspector passed');
} finally {
  await browser.close();
}
