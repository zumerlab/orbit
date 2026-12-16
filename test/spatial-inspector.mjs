// Run with npm run docs serving the local examples.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1240, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(7000);
  const url = `http://127.0.0.1:${process.env.PORT ?? 5174}/demos/spatial.html`;
  await page.goto(url);
  const text = id => page.locator('#' + id).innerText();
  const camera = page.locator('#mount .orbit-camera');
  const marks = camera.locator('.satellite');
  const select = page.locator('#mark');
  const ready = async count => {
    await page.waitForFunction(n => document.querySelectorAll('#mark option').length === n, count);
    assert.equal(await marks.count(), count);
  };
  const verifyProjection = async () => {
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const box = await marks.nth(Number(await select.inputValue())).boundingBox();
    const target = await page.locator('#target').boundingBox();
    for (const [key, size] of [['x', 'width'], ['y', 'height']]) {
      const actual = box[key] + box[size] / 2;
      const projected = target[key] + target[size] / 2;
      assert.ok(Math.abs(actual - projected) < 1, `${key}: ${actual} vs ${projected}`);
    }
  };

  await ready(128);
  await verifyProjection();
  assert.match(await text('snippet'), /o-repeat="128"/);
  const local = await text('local-x');
  const screen = await text('screen-x');
  await camera.press('ArrowRight');
  await verifyProjection();
  assert.notEqual(await text('screen-x'), screen);
  assert.equal(await text('local-x'), local);
  const box = await camera.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const yaw = await text('yaw-out');
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 64, y + 21, { steps: 5 });
  await page.mouse.up();
  assert.notEqual(await text('yaw-out'), yaw);
  assert.match(await text('pointer-x'), /px/);
  await page.click('#reset');
  await verifyProjection();
  assert.equal(await text('screen-x'), screen);

  await page.click('[data-layout="helix"]');
  await ready(72);
  await verifyProjection();
  const height = parseFloat(await text('local-z'));
  await page.click('#next');
  assert.ok(parseFloat(await text('local-z')) > height);
  await page.click('#prev');
  assert.equal(parseFloat(await text('local-z')), height);
  await page.locator('#zoom').press('ArrowLeft');
  await verifyProjection();
  await page.click('[data-lang="css"]');
  assert.match(await text('snippet'), /--o-turns: 2/);
  await page.click('#copy');
  await page.locator('#feedback:not(:empty)').waitFor();
  assert.match(await text('feedback'), /copied|selected/);

  await page.goto(url + '#ring');
  await ready(24);
  assert.equal(await text('local-z'), '30 px');
  await verifyProjection();
  await marks.nth(1).click();
  assert.equal(await select.inputValue(), '1');
  assert.equal(await text('local-z'), '0 px');
  await select.selectOption('12');
  await verifyProjection();
  await page.click('[data-lang="js"]');
  assert.match(await text('snippet'), /Orbit.camera/);

  await page.setViewportSize({ width: 360, height: 780 });
  await page.reload();
  await ready(24);
  await verifyProjection();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  await page.goto(new URL('../craft/depth.html#local', url).href);
  const dial = page.frameLocator('iframe[title="Tilted dial"]');
  const needle = dial.locator('#dial .vector');
  const slider = dial.locator('input');
  const output = dial.locator('output');
  await dial.locator('#dial .satellite').nth(1).click();
  assert.equal(await output.textContent(), '90°');
  await slider.press('End');
  const before = await needle.evaluate(el => parseFloat(el.style.rotate));
  await slider.press('Home');
  assert.equal(await output.textContent(), '0°');
  assert.equal(await needle.evaluate(el => parseFloat(el.style.rotate)), before + 1);
  // Click inside the rim between marks, where reading the screen angle
  // directly would give a different result from the local 45 degrees.
  const point = await dial.locator('#dial').evaluate(el => {
    const offset = el.clientWidth * .23;
    return window.Orbit.project(el, { x: offset, y: -offset });
  });
  const frame = await page.locator('iframe[title="Tilted dial"]').boundingBox();
  await page.mouse.click(frame.x + point.clientX, frame.y + point.clientY);
  assert.ok(Math.abs(parseInt(await output.textContent()) - 45) <= 3);
  assert.deepEqual(errors, []);
  console.log('3D inspector passed');
} finally {
  await browser.close();
}
