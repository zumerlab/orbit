import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage();
    const errors = [], warnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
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

    // A class binding, a style binding or a morph of the DOM back to its HTML
    // takes away what the camera wrote on its universe. The next frame gives
    // it back, with the view the visitor left.
    const view = () => scene.evaluate(el => [
      el.classList.contains('orbit-camera'), getComputedStyle(el.firstElementChild).transform !== 'none',
      ...['yaw', 'pitch', 'zoom', 'perspective'].map(key => el.style.getPropertyValue('--o-' + key)),
      el.style.touchAction, el.getAttribute('tabindex'), el.getAttribute('role'), el.getAttribute('aria-label'),
      el.hasAttribute('aria-description'), el.hasAttribute('data-orbit-interactive'),
    ]);
    await scene.press('ArrowRight');
    const turned = [true, true, '17deg', '19deg', '1.1', '1200', 'pinch-zoom', '0', 'group', '3D view', true, true];
    assert.deepEqual(await view(), turned);
    await scene.evaluate(el => { el.className = 'bigbang night'; });
    await ready();
    assert.deepEqual(await view(), turned, 'a rewritten class keeps the projection');
    await scene.evaluate(el => {
      el.setAttribute('style', 'width:360px; --o-pitch:5deg; --o-yaw:12deg');
      for (const name of ['tabindex', 'role', 'aria-label', 'aria-description', 'data-orbit-interactive']) el.removeAttribute(name);
    });
    await ready();
    assert.deepEqual(await view(), turned, 'the authored HTML written again keeps the view and the keyboard');
    await scene.press('ArrowRight');
    assert.equal(await read('yaw'), '22deg', 'the next turn starts from the view on screen');
    // What the page sets to a value of its own stays as the page left it.
    await scene.evaluate(el => {
      el.tabIndex = -1;
      el.style.setProperty('--o-zoom', '2');
    });
    await ready();
    assert.deepEqual(await scene.evaluate(el => [el.getAttribute('tabindex'), el.style.getPropertyValue('--o-zoom')]), ['-1', '2']);
    await scene.evaluate(el => {
      el.removeAttribute('tabindex');
      el.style.removeProperty('--o-zoom');
    });
    await ready();
    assert.deepEqual(await view(), turned.map((value, i) => i === 2 ? '22deg' : value), 'and comes back once the page lets go');
    await scene.press('Home');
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
    assert.deepEqual(warnings, ['[orbit] o-zoom="invalid" is not a number, so the camera keeps its zoom.']);
    // Yaw and pitch are angles: degrees as a bare number, or any CSS angle.
    for (const [written, degrees] of [['30deg', '30deg'], ['.05turn', '18deg'], ['calc(10deg + 5deg)', '15deg'], ['-45', '-45deg']]) {
      await scene.evaluate((el, value) => el.setAttribute('o-yaw', value), written);
      await ready();
      assert.equal(await read('yaw'), degrees, `o-yaw="${written}"`);
    }
    await scene.evaluate(el => {
      el.setAttribute('o-yaw', 'left');
      el.setAttribute('o-perspective', '800px');
    });
    await ready();
    assert.equal(await read('yaw'), '12deg', 'a word is no angle: the camera keeps the yaw of its CSS');
    assert.equal(await read('perspective'), '800');
    assert.match(warnings.at(-1), /o-yaw="left" is not an angle.*o-yaw="20", "20deg" or "\.05turn"/);
    assert.equal(warnings.length, 2);
    await scene.evaluate(el => {
      el.setAttribute('o-yaw', '-20');
      el.removeAttribute('o-perspective');
    });
    await ready();
    await scene.evaluate(el => el.removeAttribute('o-camera'));
    await ready();
    assert.equal(await read('yaw'), '12deg');
    assert.equal(await read('zoom'), '');
    assert.equal(await scene.getAttribute('tabindex'), null);

    // When the camera itself is a shadow host, the browser retargets key
    // events from the editor to the camera outside the shadow tree.
    await page.evaluate(() => {
      const box = document.body.appendChild(document.createElement('div'));
      box.id = 'viewer';
      box.className = 'bigbang';
      box.setAttribute('o-camera', '');
      box.attachShadow({ mode: 'open' }).innerHTML = '<input type="range" value="42">';
    });
    await ready();
    const viewer = page.locator('#viewer');
    const range = viewer.locator('input');
    await viewer.press('ArrowRight');
    await range.press('ArrowLeft');
    assert.equal(await range.inputValue(), '41');
    assert.equal(await viewer.evaluate(el => el.style.getPropertyValue('--o-yaw')), '5deg');

    // Preserve changes made by the host application while the camera was live.
    await viewer.evaluate(el => {
      el.tabIndex = -1;
      el.setAttribute('aria-label', 'Sky map');
      el.setAttribute('role', 'region');
      el.style.setProperty('touch-action', 'pan-x', 'important');
      el.style.setProperty('--o-yaw', '70deg');
      el.removeAttribute('o-camera');
    });
    await ready();
    assert.deepEqual(await viewer.evaluate(el => [
      el.getAttribute('tabindex'), el.getAttribute('aria-label'), el.getAttribute('role'),
      el.hasAttribute('aria-description'), el.hasAttribute('data-orbit-interactive'),
      el.style.touchAction, el.style.getPropertyPriority('touch-action'), el.style.getPropertyValue('--o-yaw'),
    ]), ['-1', 'Sky map', 'region', false, false, 'pan-x', 'important', '70deg']);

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
      const detached = [Math.round(ratio), box.getAttribute('tabindex'), box.style.getPropertyValue('--o-zoom'),
        box.style.getPropertyValue('--o-yaw')];
      // A tree without an Orbit custom element registers on each connection.
      document.body.append(host);
      Orbit.refresh(root);
      box.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      return [detached, box.tabIndex, box.style.getPropertyValue('--o-yaw')];
    }, css), [[150, null, '1.2', ''], 0, '-5deg']);
    assert.deepEqual(errors, []);
    console.log(name + ': declarative projection, native navigation triggers, controls and cleanup passed');
  } finally { await browser.close(); }
}
