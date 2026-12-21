import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
for (const name of (process.env.BROWSERS || 'chromium').split(',')) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<!doctype html><button id="grid" o-bind="items:o-layout" value="grid"><b>Grid</b></button>
      <select id="layout" o-bind="#items:o-layout">
        <option>list</option><option>grid</option><option>ring</option><option>sphere</option><option>cube</option><option>helix</option>
      </select>
      <input id="columns" type="range" min="1" max="6" o-bind="items:o-columns">
      <input id="pause" type="checkbox" o-bind="items:o-paused">
      <button id="bad" o-bind="items:title" value="no">Test</button>
      <div class="bigbang" style="width:480px"><div class="gravity-spot depth">
        <div class="orbit-10" id="items" o-layout="list" o-transition="620ms" o-columns="3">
          <input type="checkbox" class="satellite" o-repeat="5">
        </div>
      </div></div>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const settle = () => page.evaluate(() => Orbit.ready());
    const marks = page.locator('.satellite');
    const ring = page.locator('.orbit-10#items');
    const positions = () => marks.evaluateAll(nodes => nodes.map(el => {
      const {x,y,z} = Orbit.position(el);
      return [x,y,z].map(Math.round);
    }));
    await settle();
    assert.deepEqual(await positions(), [-160,-80,0,80,160].map(y => [0,y,0]));
    await marks.nth(1).check();
    await marks.nth(1).evaluate(el => { window.original = el; el.dataset.test = 'preserved'; });
    await page.click('#grid b');
    await settle();
    assert.deepEqual(await positions(), [[-133,-100,0],[0,-100,0],[133,-100,0],[-67,100,0],[67,100,0]]);
    assert.equal(await page.locator('#layout').inputValue(), 'grid');
    assert.equal(await page.locator('#grid').getAttribute('aria-pressed'), 'true');
    await page.locator('#columns').press('End');
    await settle();
    assert.equal(await ring.getAttribute('o-columns'), '6');
    assert.deepEqual(await positions(), [-160,-80,0,80,160].map(x => [x,0,0]));
    for (const shape of ['helix','sphere','cube','ring']) {
      await page.selectOption('#layout', shape);
      await settle();
      const points = await positions();
      if (shape === 'ring') assert.ok(points.every(([x,y,z]) => !z && Math.abs(Math.hypot(x,y)-200)<1));
      else assert.ok(points.some(point => point[2] > 0) && points.some(point => point[2] < 0));
      assert.ok(await marks.nth(1).evaluate(el => el === window.original && el.checked && el.dataset.test === 'preserved'));
    }
    assert.equal(await marks.first().evaluate(el => getComputedStyle(el).transitionDuration), '0s');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.click('#grid');
    await settle();
    assert.ok(await marks.first().evaluate(el => Math.abs(parseFloat(getComputedStyle(el).transitionDuration) - .62) < .001));
    await page.check('#pause');
    assert.equal(await ring.getAttribute('o-paused'), '');
    await page.uncheck('#pause');
    assert.equal(await ring.getAttribute('o-paused'), null);
    await page.click('#bad');
    assert.equal(await ring.getAttribute('title'), null);
    assert.deepEqual(await page.evaluate(async () => {
      const host = document.body.appendChild(document.createElement('section'));
      const shadow = host.attachShadow({mode:'open'});
      shadow.innerHTML = '<button value="ring" o-bind="items:o-layout">Ring</button><div id="items"></div>';
      Orbit.refresh(shadow);
      const button = shadow.querySelector('button');
      button.click();
      await Orbit.ready();
      const pressed = button.getAttribute('aria-pressed');
      host.remove();
      await Orbit.ready();
      return [shadow.getElementById('items').getAttribute('o-layout'), pressed, button.getAttribute('aria-pressed')];
    }), ['ring', 'true', null]);
    assert.equal(await ring.getAttribute('o-layout'), 'grid');
    // Bindings can change independently of layout. Do not call Orbit.ready()
    // here, since that would manually schedule a control sync.
    const buttons = await page.evaluate(async () => {
      const wait = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const button = document.getElementById('grid');
      const target = document.getElementById('items');
      const custom = document.createElement('button');
      custom.setAttribute('aria-pressed', 'mixed');
      custom.setAttribute('o-bind', 'items:o-layout');
      custom.value = 'grid';
      document.body.append(custom);
      const states = [];
      const sample = async () => {
        await wait();
        states.push([button, custom].map(el => el.getAttribute('aria-pressed')));
      };
      await sample();
      button.value = 'list';
      await sample();
      target.id = 'renamed';
      await sample();
      target.id = 'items';
      await sample();
      button.removeAttribute('o-bind');
      custom.remove();
      await sample();
      return states;
    });
    assert.deepEqual(buttons, [
      ['true', 'true'], ['false', 'true'], [null, 'mixed'], ['false', 'true'], [null, 'mixed']
    ], 'pressed state follows the current value and is released when a binding disappears');

    // Typing in a bound field: the target must not write over a half-typed
    // value, and a playing lane must not write over a cue being typed.
    const typing = await browser.newPage({ reducedMotion: 'no-preference' });
    typing.on('pageerror', error => errors.push(error.message));
    await typing.setContent(`<!doctype html><input id="yaw" type="number" o-bind="scene:o-yaw">
      <input id="mirror" type="number" o-bind="scene:o-yaw">
      <input id="cue" type="number" step="any" o-bind="lane:o-progress"><input id="scrub" type="range" o-bind="lane:o-progress">
      <div id="scene" class="bigbang" o-camera style="width:240px"><div class="gravity-spot depth">
        <div class="orbit-6" id="lane" o-period="20s" o-progress="0"><div class="satellite"></div></div>
      </div></div>`);
    await typing.addStyleTag({ content: css });
    await typing.evaluate(() => {
      window.ms = 0;
      Object.defineProperty(performance, 'now', { value: () => ms });
    });
    await typing.addScriptTag({ content: js });
    const frames = seconds => typing.evaluate(dt => {
      ms += dt * 1000;
      return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }, seconds);
    const field = id => typing.locator('#' + id).inputValue();
    await typing.evaluate(() => Orbit.ready());
    await frames(0);
    assert.equal(await field('yaw'), '0', 'a bound field shows the camera');
    await typing.locator('#yaw').focus();
    await typing.locator('#yaw').evaluate(el => el.select());
    // Let each keystroke reach the target before the clock moves on.
    const press = async (key, seconds) => {
      await typing.keyboard.press(key);
      await frames(0);
      await frames(seconds);
    };
    for (const key of ['Minus', '4', '5']) await press(key, .1);
    assert.equal(await field('yaw'), '-45', 'a negative number can be typed');
    assert.equal(await typing.locator('#scene').getAttribute('o-yaw'), '-45', 'and it reaches the target');
    assert.equal(await field('mirror'), '-45', 'another field bound to the same target follows');
    await typing.keyboard.press('End');
    await press('Minus', .1);
    assert.equal(await typing.locator('#scene').getAttribute('o-yaw'), '-45', 'text that is not a number is not sent');
    await press('Tab', .1);
    assert.equal(await field('yaw'), '-45', 'leaving an unfinished number shows the target again');

    await typing.locator('#cue').focus();
    await typing.locator('#cue').evaluate(el => el.select());
    const playing = () => typing.locator('#lane').evaluate(el => Number(getComputedStyle(el).getPropertyValue('--o-time-progress')));
    await press('0', .5);
    await press('Period', .5);
    assert(Math.abs(await playing() - .05) < .001, 'a keystroke that leaves the number as it was is not a new cue');
    await press('5', .5);
    assert.equal(await field('cue'), '0.5', 'a playing lane does not write over a cue being typed');
    assert(Math.abs(await playing() - .525) < .001, 'the lane jumped to the cue and kept playing');
    assert(Math.abs(Number(await field('scrub')) - 52.5) < .6, 'a range bound to the same lane still follows it');
    await press('Tab', 1);
    assert(Math.abs(await playing() - .575) < .001, 'leaving the field does not send the cue again');
    assert(Math.abs(Number(await field('cue')) - .575) < .001, 'and the field follows the lane again');
    await typing.close();
    assert.deepEqual(errors, []);
    console.log(name + ': declarative layout changes, native controls, typing, shared state, shadow scoping and reduced motion passed');
  } finally { await browser.close(); }
}
