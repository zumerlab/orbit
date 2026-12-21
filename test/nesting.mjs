import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.js', import.meta.url), 'utf8');
const browsers = (process.env.BROWSERS || 'chromium').split(',').map(name => name.trim());
const near = (actual, expected, tolerance, message) =>
  assert(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} is not within ${tolerance} of ${expected}`);

// The same system or scene, alone and inside a satellite whose ring turns
// counterclockwise, sits off its lane, lies two steps back and is tilted.
const inner = `<div class="gravity-spot" id="system" style="--o-force:160px">
  <div class="orbit-6" id="lane"><div class="satellite"></div><div class="satellite"></div><div class="satellite"></div>
  <o-arc value="25"></o-arc></div></div>`;
const layers = `<div class="gravity-spot depth" id="system" style="--o-force:160px">
  <div class="orbit-6" id="lane"><div class="satellite"></div></div>
  <div class="orbit-9" id="back" data-depth="1"><div class="satellite"></div></div></div>`;
const scene = `<div id="scene" o-layout="ring sphere" style="width:120px">${'<i></i>'.repeat(6)}</div>`;
const alone = content => `<div class="bigbang" style="width:480px;height:480px">${content}</div>`;
const nested = (content, spot = '') => `<div class="bigbang" style="width:480px;height:480px"><div class="gravity-spot ${spot}">
  <div class="orbit-12 ccw" data-depth="2" style="--o-tilt-x:50deg;--o-tilt-z:20deg">
    <div class="satellite inner-orbit" style="--o-size-ratio:8">${content}</div>
    <div class="satellite outer-orbit"></div>
  </div></div></div>`;

for (const name of browsers) {
  assert(playwright[name], `Unknown browser: ${name}`);
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 }, reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<!doctype html><html><head></head><body style="margin:0"></body></html>');
    await page.addStyleTag({ content: css });
    // Control elapsed time independently of the browser's actual frame rate.
    await page.evaluate(() => {
      window.ms = 0;
      Object.defineProperty(performance, 'now', { value: () => ms });
    });
    await page.addScriptTag({ content: js });
    const ready = () => page.evaluate(() => Orbit.ready());
    const fixture = async markup => {
      await page.evaluate(html => { document.body.innerHTML = html; }, markup);
      await ready();
    };
    const tick = seconds => page.evaluate(dt => {
      ms += dt * 1000;
      return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }, seconds);

    // Where each child of the lane is, from the center of its own system.
    const places = () => page.evaluate(() => {
      const lane = document.getElementById('lane').getBoundingClientRect();
      const center = { x: lane.left + lane.width / 2, y: lane.top + lane.height / 2 };
      return [...document.querySelectorAll('#lane > .satellite')].map(mark => {
        const box = mark.getBoundingClientRect();
        return [box.left + box.width / 2 - center.x, box.top + box.height / 2 - center.y, box.width];
      }).concat([[parseFloat(getComputedStyle(document.querySelector('#lane > o-arc')).rotate) || 0, lane.width, 0]]);
    });
    await fixture(alone(inner));
    const flat = await places();
    near(flat[0][0], 0, .1, 'the first satellite of a system is at the top');
    near(flat[0][1], -40, .1, 'and on its ring');
    await fixture(nested(inner));
    (await places()).forEach((place, i) => place.forEach((value, part) =>
      near(value, flat[i][part], .1, `a system inside a counterclockwise, off-lane satellite keeps its own layout (child ${i})`)));

    // Depth and tilt belong to the layer they are set on.
    const transforms = () => page.evaluate(() => ['lane', 'back'].map(id => getComputedStyle(document.getElementById(id)).transform));
    await fixture(alone(layers));
    const own = await transforms();
    assert.notEqual(own[1], own[0], 'a layer with data-depth moves back');
    await fixture(nested(layers, 'depth'));
    assert.deepEqual(await transforms(), own, 'layers of a nested system do not take the depth or tilt of the layer around them');
    assert.match(await page.locator('.orbit-12').evaluate(el => getComputedStyle(el).transform), /^matrix3d/, 'the outer layer keeps its own');

    // A compact scene is a system too.
    const points = () => page.evaluate(() => [...document.querySelectorAll('#scene > i')].map(point => getComputedStyle(point).transform));
    await fixture(alone(scene));
    const free = await points();
    assert.equal(new Set(free).size, 6, 'the scene places its six points');
    await fixture(nested(scene, 'depth'));
    assert.deepEqual(await points(), free, 'a scene inside a satellite keeps its own layout');
    await page.locator('#scene').evaluate(el => el.style.setProperty('--o-tilt-x', '30deg'));
    assert.notDeepEqual(await points(), free, 'its own tilt still applies');

    // A turning lane spins in its own tilted plane: after one slot, every
    // satellite sits where the next one was. The plane itself stays put.
    await fixture(`<div class="bigbang orbit-camera" style="width:480px;height:480px;--o-yaw:25deg;--o-pitch:-15deg">
      <div class="gravity-spot depth">
        <div class="orbit-10" id="lane" data-depth="1" o-period="4s" style="--o-tilt-x:55deg;--o-tilt-y:10deg;--o-tilt-z:20deg">
          ${'<div class="satellite"></div>'.repeat(3)}
          <div class="satellite orbit-billboard" id="label"><i id="left"></i><i id="right"></i><i id="top"></i><i id="bottom"></i></div>
        </div>
        <div class="orbit-6" id="flat" o-sync="lane"><div class="satellite"></div></div>
      </div></div>
      <style>
        #label { --o-size-ratio: 2; }
        #label i { position: absolute; width: 2px; height: 2px; }
        #left { left: 0; top: calc(50% - 1px); } #right { right: 0; top: calc(50% - 1px); }
        #top { top: 0; left: calc(50% - 1px); } #bottom { bottom: 0; left: calc(50% - 1px); }
      </style>`);
    const snapshot = () => page.evaluate(() => {
      const middle = element => {
        const box = element.getBoundingClientRect();
        return [box.left + box.width / 2, box.top + box.height / 2];
      };
      const lane = document.getElementById('lane');
      const outline = lane.getBoundingClientRect();
      return {
        marks: [...lane.querySelectorAll(':scope > .satellite')].map(middle),
        outline: [outline.left, outline.top, outline.width, outline.height],
        label: ['left', 'right', 'top', 'bottom'].map(id => middle(document.getElementById(id))),
        turn: getComputedStyle(lane).getPropertyValue('--o-time-angle'),
        flat: getComputedStyle(document.getElementById('flat')).rotate,
      };
    });
    const upright = ({ label: [left, right, top, bottom] }, message) => {
      near(right[1] - left[1], 0, .5, `${message}: a billboard stays level`);
      near(bottom[0] - top[0], 0, .5, `${message}: a billboard stays upright`);
      assert(right[0] - left[0] > 20 && bottom[1] - top[1] > 20, `${message}: a billboard faces the viewer`);
    };
    await tick(0);
    const start = await snapshot();
    upright(start, 'at rest');
    assert(start.outline[2] - start.outline[3] > 20, 'the tilted lane is seen at an angle');
    await tick(1);
    const quarter = await snapshot();
    assert.equal(parseFloat(quarter.turn), 90, 'the clock turned the lane a quarter');
    assert.equal(quarter.flat, '90deg', 'a lane without tilt turns as before');
    quarter.outline.forEach((value, i) => near(value, start.outline[i], 1, 'the tilted plane does not swing while its lane turns'));
    quarter.marks.forEach((mark, i) => mark.forEach((value, axis) =>
      near(value, start.marks[(i + 1) % 4][axis], 1, `satellite ${i} moved one slot along the same ellipse`)));
    upright(quarter, 'after a quarter turn');
    await tick(.37);
    upright(await snapshot(), 'between slots');
    assert.match(await page.locator('#lane').evaluate(el => getComputedStyle(el).transitionProperty), /translate/, 'a change of depth still animates');

    assert.deepEqual(errors, [], `${name}: no page errors`);
  } finally {
    await browser.close();
  }
}

console.log(`Nesting passed in ${browsers.join(', ')}: systems and scenes inside satellites, depth layers and turning tilted lanes.`);
