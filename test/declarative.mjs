// Run with npm run docs. These examples must work with only Orbit, HTML and CSS.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: {width: 375, height: 810}, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const url = 'http://127.0.0.1:' + (process.env.PORT || 5174) + '/craft/declarative.html';
  await page.goto(url);
  const figures = page.locator('figure.example');
  assert.equal(await figures.count(), 8);
  assert.equal(await page.locator('figure [data-tab=js], figure [data-js]').count(), 0);
  const ready = frame => frame.locator('body').evaluate(() => window.Orbit.ready());
  async function preview(index) {
    const figure = figures.nth(index);
    const iframe = figure.locator('iframe');
    await iframe.scrollIntoViewIfNeeded();
    const frame = iframe.contentFrame();
    await frame.locator('[data-orbit-ring]').first().waitFor({state:'attached'});
    await ready(frame);
    assert.ok(await frame.locator('body').evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    return frame;
  }
  async function example(index) {
    const frame = await preview(index);
    const figure = figures.nth(index);
    const html = figure.locator('[data-tab=html]');
    await html.tap();
    assert.match(await figure.locator('textarea').inputValue(), /o-(layout|fit-gap|period|camera|link)=?/);
    await html.tap();
    return frame;
  }

  const pads = await example(0);
  await pads.locator('#pads input').nth(1).tap();
  await pads.locator('button[value=grid]').tap();
  await ready(pads);
  assert.equal(await pads.locator('#pads').getAttribute('o-layout'), 'grid');
  assert.ok(await pads.locator('#pads input').nth(1).isChecked());

  const fit = await example(1);
  await fit.locator('[o-bind]').tap();
  await ready(fit);
  assert.notEqual(await fit.locator('#palette').getAttribute('o-fit-gap'), '8');

  const force = await example(2);
  await force.locator('[o-bind]').first().tap();
  await ready(force);
  assert.notEqual(await force.locator('#field').getAttribute('o-repel'), '1.6');
  const time = await example(3);
  await time.locator('button[value="0"]').tap();
  assert.equal(await time.locator('#drive').getAttribute('o-speed'), '0');

  const camera = await example(4);
  const scene = camera.locator('#scene');
  const pitch = camera.locator('input[o-bind="scene:o-pitch"]');
  const initial = await pitch.inputValue();
  await pitch.tap();
  await ready(camera);
  assert.notEqual(await pitch.inputValue(), initial);
  assert.equal(await scene.evaluate(el => el.style.getPropertyValue('--o-pitch')), await pitch.inputValue() + 'deg');
  assert.equal(await scene.locator('.track').count(), 3);

  const paths = await example(5);
  await paths.locator('select').selectOption('path');
  await ready(paths);
  assert.equal(await paths.locator('#lane').getAttribute('o-layout'), 'path');
  assert.equal(await paths.locator('#lane .satellite').count(), 144);
  const links = await example(6);
  await links.locator('select').selectOption('0');
  await links.locator('input[type=range]').tap();
  await ready(links);
  assert.ok(await links.locator('[o-link]').evaluate(el => el.offsetWidth > 0));
  // The trams move along their line, on one canvas, and the camera follows the first one.
  const line = await example(7);
  const tram = line.locator('#tram');
  const place = () => tram.evaluate(el => { const { x, y } = Orbit.position(el); return [x, y]; });
  const start = await place();
  await line.locator('button[value=tram]').tap();
  await page.waitForTimeout(900);
  const now = await place();
  assert.ok(Math.hypot(now[0] - start[0], now[1] - start[1]) > 5);
  assert.equal(await line.locator('canvas').count(), 1);
  const gap = await line.locator('#city').evaluate(el => {
    const { panX, panY } = el[Symbol.for('zumer.orbit.camera.v1')].state;
    const { x, y } = Orbit.position(document.getElementById('tram')), reach = Math.min(el.clientWidth, el.clientHeight) / 2;
    return Math.hypot(panX * reach - x, panY * reach - y);
  });
  assert.ok(gap < 3, 'the camera is ' + gap + 'px from the tram');
  await line.locator('[o-toggle]').tap();
  await ready(line);
  assert.ok(await line.locator('#trams').evaluate(el => el.hasAttribute('o-paused')));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.goto(new URL('depth.html#spatial', url).href);
  const flight = page.locator('figure[data-title="Three formations"] iframe').contentFrame();
  const fleet = flight.locator('#fleet');
  await fleet.waitFor();
  await ready(flight);
  assert.equal(await fleet.locator('i[data-orbit-point]').count(), 216);
  await flight.locator('button[o-toggle]').tap();
  await ready(flight);
  assert.ok(await fleet.evaluate(el => el.hasAttribute('o-paused')));
  const range = flight.locator('input');
  await range.press('Home');
  await ready(flight);
  const z = () => fleet.locator('i').first().evaluate(el => Orbit.position(el).z);
  assert.ok(Math.abs(await z()) < .1);
  await range.tap();
  await ready(flight);
  assert.ok(await z() > 1);
  assert.ok(await flight.locator('body').evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

  await page.setViewportSize({ width: 320, height: 810 });
  await page.goto(new URL('../universe.html', url).href);
  const lanes = await preview(0);
  const diameters = await lanes.locator('.orbit-6, .orbit-12').evaluateAll(rings => rings.map(r => r.getBoundingClientRect().width));
  assert.equal(diameters.length, 2);
  assert.ok(diameters[0] > 0 && Math.abs(2 * diameters[0] - diameters[1]) < 1);
  const tags = await lanes.locator('.tag').all();
  assert.equal(tags.length, 2);
  for (const tag of tags) {
    assert.ok(await tag.evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth;
    }), 'Lane labels should fit in the preview');
  }
  const planets = await preview(5);
  assert.equal(await planets.locator('.outward-y').count(), 6);
  for (const degrees of [0, 30, 90]) {
    await planets.locator('input[type=range]').fill(String(degrees));
    await ready(planets);
    assert.equal(await planets.locator('#planets').evaluate(el => getComputedStyle(el).getPropertyValue('--o-from').trim()), degrees + 'deg');
    const overlaps = await planets.locator('.outward-y').evaluateAll(labels => {
      const obstacles = [...document.querySelectorAll('.dot, .controls')].map(el => el.getBoundingClientRect());
      return labels.filter(el => {
        const r = el.getBoundingClientRect();
        return obstacles.some(o => r.top < o.bottom && r.bottom > o.top && r.left < o.right && r.right > o.left);
      }).map(el => el.textContent);
    });
    assert.deepEqual(overlaps, [], 'Planet labels at ' + degrees + '°');
  }

  await page.goto(new URL('../guide.html', url).href);
  const knob = await preview(6);
  assert.equal(await knob.locator('.ticks .vector').count(), 21);
  await knob.locator('.knob').press('End');
  assert.equal(await knob.locator('.ticks .lit').count(), 21);
  await knob.locator('.knob').press('Home');
  assert.equal(await knob.locator('.ticks .lit').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Declarative examples, mobile controls, universe labels and knob guide passed');
} finally { await browser.close(); }
