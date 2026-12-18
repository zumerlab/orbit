// Run with the local docs server. Skip the real seven-second slideshow delay.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/zumerlab.js', route => route.fulfill({ body: '' }));
  await page.route('https://api.github.com/**', route => route.fulfill({ json: {} }));
  await page.clock.install();
  await page.goto('http://127.0.0.1:' + (process.env.PORT ?? 5174) + '/');
  const stage = page.locator('#showcase-screen');
  const active = stage.locator('iframe.on');
  const play = page.getByRole('button', { name: 'Play slideshow' });
  const pause = page.getByRole('button', { name: 'Pause slideshow' });
  const expectStill = async name => {
    await page.clock.fastForward(8000);
    assert.equal(await active.getAttribute('title'), name);
    assert.ok(await play.isVisible());
  };

  await active.contentFrame().locator('#system').waitFor();
  assert.ok(await pause.isVisible());
  await page.clock.fastForward(7500);
  assert.equal(await active.getAttribute('title'), 'Speedometer');
  assert.equal(await stage.locator('iframe:not([inert])').count(), 1);

  // Leaving the frame must not resume rotation.
  await stage.hover();
  await page.mouse.move(0, 0);
  await expectStill('Speedometer');
  await play.click();
  await page.clock.fastForward(7500);
  assert.equal(await active.getAttribute('title'), 'Depth layers');
  await pause.click();
  await expectStill('Depth layers');

  await play.press('Space');
  await page.locator('#showcase-link').focus();
  await page.locator('h1').click();
  await expectStill('Depth layers');
  await play.press('Enter');
  await active.contentFrame().locator('body').dispatchEvent('pointerdown', { pointerType: 'pen' });
  await expectStill('Depth layers');

  await page.setViewportSize({ width: 320, height: 760 });
  await play.tap();
  await stage.tap();
  await expectStill('Depth layers');
  await page.locator('#showcase .dots [aria-label="Radar"]').tap();
  await expectStill('Radar');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  await play.tap();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await play.waitFor();
  await expectStill('Radar');
  await page.reload();
  await expectStill('Orbital observatory');
  await page.locator('[data-view-set="orbit"]').tap();
  await page.locator('.orbit-view .sys-r').waitFor();
  await play.tap();
  await page.clock.fastForward(7500);
  assert.equal(await active.getAttribute('title'), 'Speedometer');
  await pause.tap();
  await expectStill('Speedometer');
  assert.deepEqual(errors, []);
  console.log('Home slideshow passed.');
} finally {
  await browser.close();
}
