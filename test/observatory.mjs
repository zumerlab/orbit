// Run with the docs server on port 5174, or set PORT to its port.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5174}/demos/observatory.html`);
  await page.evaluate(() => Orbit.ready());
  const sky = page.locator('#system');
  const planets = sky.locator('.planet');
  const text = id => page.locator('#' + id).innerText();
  const position = locator => locator.evaluate(el => {
    const box = el.getBoundingClientRect();
    return [box.x + box.width / 2, box.y + box.height / 2];
  });

  assert.equal(await planets.count(), 4);
  assert.equal(await text('name'), 'Nerea');
  assert.equal(await text('play'), 'Play');
  for (const planet of await planets.all()) {
    await planet.click();
    assert.equal(await text('name'), (await planet.innerText()).trim());
    assert.equal(await planet.getAttribute('aria-pressed'), 'true');
  }

  const selected = planets.last();
  const start = await position(selected);
  await page.locator('#tilt-x').fill('15');
  const tilted = await position(selected);
  assert.ok(Math.abs(tilted[1] - start[1]) > 3, 'tilting a plane moves its planet');
  await page.locator('#z').fill('48');
  assert.notDeepEqual(await position(selected), tilted);
  await page.locator('#next').click();
  assert.equal(await text('name'), 'Ember');
  assert.equal(await page.locator('#z').inputValue(), '0');
  await page.locator('#previous').click();
  assert.equal(await page.locator('#z').inputValue(), '48');
  await page.locator('#reset-orbit').click();
  assert.deepEqual(await position(selected), start);

  const box = await sky.boundingBox();
  await page.mouse.move(box.x + 64, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(box.x + 140, box.y + 140, { steps: 3 });
  await page.mouse.up();
  assert.notEqual(await text('yaw'), '0°');
  assert.notEqual(await text('pitch'), '0°');
  assert.notDeepEqual(await position(selected), start);
  await page.locator('#in').click();
  assert.equal(await text('zoom'), '115%');
  await page.locator('#reset-camera').click();
  assert.equal(await text('zoom'), '100%');
  assert.deepEqual(await position(selected), start);

  const globe = page.locator('.portrait .globe');
  assert.equal(await sky.locator('.planet .globe').count(), 4);
  assert.equal(await globe.locator('.meridian').count(), 4);
  assert.equal(await globe.locator('.parallel').count(), 5);
  const rotation = () => globe.evaluate(el => getComputedStyle(el).getPropertyValue('--spin'));
  const still = await rotation();

  // Movement starts only after a request, even with reduced motion enabled.
  await page.selectOption('#speed', '2');
  await page.locator('#play').click();
  await page.waitForFunction(([x]) => {
    const box = document.querySelector('#system .orbit-12 .planet').getBoundingClientRect();
    return Math.abs(box.x + box.width / 2 - x) > 2;
  }, start);
  await page.locator('#play').click();
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.ready)));
  assert.equal(await rotation(), still, 'reduced motion keeps the globe still');
  const paused = await position(selected);
  await page.waitForTimeout(150);
  assert.deepEqual(await position(selected), paused);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('#play').click();
  await page.waitForFunction(initial =>
    getComputedStyle(document.querySelector('.portrait .globe')).getPropertyValue('--spin') !== initial, still);
  await page.locator('#play').click();
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.ready)));
  const stopped = await rotation();
  await page.waitForTimeout(150);
  assert.equal(await rotation(), stopped, 'pause also stops the spin');

  await page.setViewportSize({ width: 360, height: 780 });
  await page.locator('#labels').uncheck();
  assert.equal(await selected.locator('.tag').evaluate(el => getComputedStyle(el).opacity), '0');
  await page.locator('#next').click();
  assert.equal(await text('name'), 'Ember');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log('Orbital observatory passed');
} finally {
  await browser.close();
}
