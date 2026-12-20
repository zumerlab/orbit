import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const near = (actual, expected, tolerance = .08) =>
  assert(Math.abs(actual - expected) < tolerance, `expected ${expected} ± ${tolerance}, got ${actual}`);

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [], warnings = [];
    page.on('console', message => {
      if (message.type() === 'warning' && message.text().includes('o-at ')) warnings.push(message.text());
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<!doctype html>
      <input type="range" min="0" max="1" step=".001" o-bind="car:o-at">
      <div class="bigbang" style="width:480px"><div class="gravity-spot depth">
        <div class="orbit-10" id="lane" o-layout="spiral" o-turns="1">
          <div class="satellite orbit-lit" o-repeat="5"></div>
          <div class="satellite at-center"></div>
          <div class="vector"></div>
        </div>
        <div class="orbit-6" id="other"><div class="satellite"></div></div>
      </div></div>
      <div class="bigbang" style="width:240px"><div class="gravity-spot">
        <div class="orbit-8" o-layout="torus"><div class="satellite" o-repeat="7"></div></div>
      </div></div>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const points = async (selector = '#lane .orbit-lit') => {
      await page.evaluate(() => Orbit.ready());
      return page.locator(selector).evaluateAll(marks => marks.map(mark => Orbit.position(mark)));
    };
    const change = async (layout, attrs = {}) => {
      await page.locator('#lane').evaluate((ring, attrs) => {
        for (const [key, value] of Object.entries(attrs)) {
          if (value === null) ring.removeAttribute(key);
          else ring.setAttribute(key, value);
        }
      }, { 'o-layout': layout, ...attrs });
      return points();
    };
    const spiral = await points();
    assert.equal(spiral.length, 5);
    for (const [i, point] of spiral.entries()) near(point.radius, i * 50);
    near(spiral[1].x, 50);
    near(spiral[2].y, 100);
    near((await points('#lane .at-center'))[0].radius, 0);
    near((await points('#other .satellite'))[0].radius, 120);
    assert.equal(await page.locator('#lane .vector').evaluate(mark => mark.style.getPropertyValue('--o-path-radius')), '');

    const log = await change('logarithmic', { 'o-path-ratio': .04, 'o-turns': 1.5 });
    near(log[0].radius, 8);
    near(log[2].x, -40);
    near(log[4].y, 200);
    const disk = await change('fibonacci');
    for (const [i, point] of disk.entries()) {
      near(point.angle, i * 137.50776405 % 360);
      near(point.radius, 200 * Math.sqrt((i + .5) / disk.length));
    }
    for (const n of [1, 2, 4]) {
      const shape = await change('superellipse', { 'o-exponent': n });
      for (const { x, y } of shape) near(Math.abs(x / 200) ** n + Math.abs(y / 200) ** n, 1, .001);
    }
    const torus = await change('torus', { 'o-path-ratio': .25 });
    assert(torus.some(p => p.z > 0) && torus.some(p => p.z < 0));
    for (const { radius, z } of torus) near(Math.hypot(radius - 150, z), 50);
    for (const p of await points('.orbit-8 .satellite')) near(p.z, 0, .01);
    await page.locator('#lane .orbit-lit').nth(1).evaluate(mark => mark.style.setProperty('--o-z', 24));
    near((await points())[1].z, torus[1].z + 24);

    // Nonuniform cubic handles still give equal distances along a straight line.
    const cubic = await change('bezier', { 'o-bezier': '30 5, 31 5, 35 5, 230 5' });
    for (const [i, p] of cubic.entries()) {
      near(p.x, i * 100 - 200);
      near(p.y, 0);
    }
    const open = await change('path', { 'o-path': 'M -10 20 h 300 v 100' });
    for (const [i, p] of open.entries()) {
      near(p.x, -200 + Math.min(i, 3) * 400 / 3);
      near(p.y, (i === 4 ? 1 : -1) * 200 / 3);
    }
    // An independent mark sits between samples and takes no slot of its own.
    await page.locator('#lane').evaluate(ring => {
      ring.insertAdjacentHTML('afterbegin', '<div class="satellite" id="car" o-at="0.62"></div>');
    });
    const car = page.locator('#car');
    const position = async () => (await points('#car'))[0];
    near((await position()).x, (400 * .62 - 150) * 4 / 3);
    assert.deepEqual(await points(), open);
    assert.equal(await page.locator('input').inputValue(), '0.62');
    await page.evaluate(() => {
      const sample = SVGPathElement.prototype.getPointAtLength;
      window.calls = 0;
      SVGPathElement.prototype.getPointAtLength = function (t) {
        window.calls++;
        return sample.call(this, t);
      };
    });
    await page.locator('input').fill('0.875');
    await page.waitForFunction(() => Math.abs(Orbit.position(document.querySelector('#car')).y) < .08);
    near((await position()).x, 200);
    assert.equal(await page.evaluate(() => calls), 1, 'moving one marker reuses the other samples');
    await change('bezier');
    near((await position()).x, 150);
    assert.deepEqual(await points(), cubic);
    await car.evaluate(el => el.removeAttribute('o-at'));
    near((await position()).x, -200);
    near((await points())[0].x, -120);
    for (const bad of ['', '2', '-1', 'NaN']) {
      await car.evaluate((el, value) => el.setAttribute('o-at', value), bad);
      near((await position()).x, -200);
      near((await points())[0].x, -120);
    }
    assert.equal(warnings.length, 1);
    await car.evaluate(el => el.setAttribute('o-at', '1'));
    near((await position()).x, 200);
    const closed = await change('path', { 'o-path': 'M0 0H100V100H0Z' });
    near(closed.at(-1).x, -200);
    near(closed.at(-1).y, 120); // Closed paths have no duplicate last point.
    near((await position()).x, -200);
    near((await position()).y, -200);
    await car.evaluate(el => el.setAttribute('o-at', '0'));
    near((await position()).x, -200);
    near((await position()).y, -200);
    await page.locator('.bigbang').first().evaluate(el => el.style.width = '240px');
    near((await points())[0].x, -100);
    await page.locator('#lane .orbit-lit').first().evaluate(mark => mark.setAttribute('o-repeat', '4'));
    const square = await points();
    assert.equal(square.length, 4);
    near(square[1].x, 100);
    near(square[1].y, -100);
    const rotated = await change('path', { style: '--o-from:90deg' });
    near(rotated[1].x, 100);
    near(rotated[1].y, 100);
    near((await position()).x, 100);
    near((await position()).y, -100);
    await change('ring');
    assert.equal(await car.evaluate(el => el.style.getPropertyValue('--o-path-radius')), '');
    await car.evaluate(el => el.remove());

    for (const d of ['M0 0', 'broken', null]) {
      for (const p of await change('path', { 'o-path': d })) near(p.radius, 100);
    }
    assert.equal(await page.locator('[data-orbit-measure]').count(), 0);
    await change('spiral');
    // New repeat copies inherit the source's inline styles. They must
    // return to radial spacing along with the previously measured ones.
    await page.locator('#lane').evaluate(ring => {
      ring.firstElementChild.setAttribute('o-repeat', '6');
      ring.setAttribute('o-layout', 'ring');
    });
    const radial = await points();
    assert.equal(radial.length, 6);
    for (const p of radial) near(p.radius, 100);
    assert.equal(await page.locator('#lane[data-orbit-path]').count(), 0);
    await change('torus');
    await change(null);
    assert.equal(await page.locator('#lane .orbit-lit').first().evaluate(mark => mark.style.getPropertyValue('--o-path-z')), '');
    assert.deepEqual(errors, []);
    console.log(name + ': path geometry, responsive fit, depth, layout switching and cleanup passed');
  } finally {
    await browser.close();
  }
}
