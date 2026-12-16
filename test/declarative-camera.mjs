import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<!doctype html>
      <div class="bigbang" id="scene" style="width:360px; --o-pitch:5deg; --o-yaw:12deg"
           o-camera o-pitch="18" o-perspective="1200" o-zoom="1.1">
        <div class="gravity-spot depth">
          <div class="orbit-6">
            <div class="satellite orbit-billboard">
              <div class="capsule"><button type="button" class="zoom-me" data-to="detail">Details</button></div>
            </div>
          </div>
        </div>
      </div>
      <input type="range" min="-89" max="89" o-bind="scene:o-pitch">
      <button o-bind="scene:o-pitch" value="18" id="preset">18 degrees</button>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const ready = () => page.evaluate(() => Orbit.ready());
    const scene = page.locator('#scene');
    const slider = page.locator('input');
    const read = key => scene.evaluate((el, key) => el.style.getPropertyValue('--o-' + key), key);
    await ready();
    assert.equal(await read('yaw'), '12deg');
    assert.equal(await read('pitch'), '18deg');
    assert.equal(await read('perspective'), '1200');
    assert.equal(await read('zoom'), '1.1');
    assert.equal(await slider.inputValue(), '18');

    // A navigation trigger belongs to the host application. Orbit must
    // leave the click, the view and the contents of the ring untouched.
    await page.evaluate(() => {
      document.addEventListener('click', e => {
        if (e.target.matches('.zoom-me')) window.trigger = [e.target.dataset.to, e.defaultPrevented];
      });
    });
    await page.click('.zoom-me');
    assert.deepEqual(await page.evaluate(() => window.trigger), ['detail', false]);
    assert.equal(await read('zoom'), '1.1');

    const { x, y } = await scene.boundingBox();
    await page.mouse.move(x + 20, y + 20);
    await page.mouse.down();
    await page.mouse.move(x + 20, y + 40);
    await page.mouse.up();
    assert.notEqual(await slider.inputValue(), '18');
    assert.equal(await read('pitch'), await slider.inputValue() + 'deg');
    await scene.press('Home');
    await scene.press('ArrowUp');
    assert.equal(await slider.inputValue(), '23');
    await page.click('#preset');
    assert.equal(await read('pitch'), '18deg');
    await scene.press('ArrowLeft');
    await slider.press('ArrowRight');
    await ready();
    assert.equal(await read('pitch'), '19deg');
    assert.equal(await read('yaw'), '7deg', 'editing one axis preserves the other');
    await scene.press('+');
    assert.ok(Number(await read('zoom')) > 1.1);
    await scene.press('Home');
    assert.equal(await read('zoom'), '1.1');
    assert.equal(await read('pitch'), '19deg');
    assert.equal(await read('yaw'), '12deg');
    await scene.evaluate(el => {
      el.removeAttribute('o-pitch');
      el.setAttribute('o-yaw', '-20');
      el.setAttribute('o-zoom', 'invalid');
    });
    await ready();
    assert.equal(await read('pitch'), '5deg');
    assert.equal(await read('yaw'), '-20deg');
    assert.equal(await read('zoom'), '1');
    await scene.evaluate(el => el.removeAttribute('o-camera'));
    await ready();
    assert.equal(await read('yaw'), '12deg');
    assert.equal(await read('zoom'), '');
    assert.equal(await scene.getAttribute('tabindex'), null);

    // Flat rings can be projected too. Teardown restores a shadow host's
    // original CSS and leaves no keyboard handlers on its former camera.
    assert.deepEqual(await page.evaluate(async css => {
      const host = document.body.appendChild(document.createElement('div'));
      const root = host.attachShadow({mode: 'open'});
      root.innerHTML = '<style>' + css + '</style><div class="bigbang" o-camera o-zoom="1.5" ' +
        'style="width:200px; --o-zoom:1.2"><div class="gravity-spot"><div class="orbit-6"></div></div></div>';
      Orbit.refresh(root);
      const box = root.querySelector('.bigbang');
      const ratio = root.querySelector('.orbit-6').getBoundingClientRect().width;
      host.remove();
      await Orbit.ready();
      box.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      return [Math.round(ratio), box.getAttribute('tabindex'), box.style.getPropertyValue('--o-zoom'),
        box.style.getPropertyValue('--o-yaw')];
    }, css), [150, null, '1.2', '']);
    assert.deepEqual(errors, []);
    console.log(name + ': declarative projection, native navigation triggers, controls and cleanup passed');
  } finally { await browser.close(); }
}
