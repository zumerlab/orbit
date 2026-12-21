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
  assert.equal(await figures.count(), 7);
  assert.equal(await page.locator('figure [data-tab=js], figure [data-js]').count(), 0);
  const ready = frame => frame.locator('body').evaluate(() => window.Orbit.ready());
  async function example(index) {
    const figure = figures.nth(index);
    const iframe = figure.locator('iframe');
    await iframe.scrollIntoViewIfNeeded();
    const frame = iframe.contentFrame();
    await frame.locator('[data-orbit-ring]').first().waitFor({state:'attached'});
    await ready(frame);
    assert.ok(await frame.locator('body').evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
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
  assert.deepEqual(errors, []);
  console.log('Eight HTML/CSS examples, mobile controls, state and editable sources passed');
} finally { await browser.close(); }
