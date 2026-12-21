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
    // o-camera names what the visitor changes by hand: yaw, pitch and zoom,
    // all three when it names none. A camera that only turns sideways leaves
    // the other keys, and the vertical swipe, to the page.
    const hands = await browser.newPage();
    hands.on('pageerror', error => errors.push(error.message));
    hands.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
    await hands.setContent(`<!doctype html>
      <div class="bigbang" id="side" style="width:300px" o-camera="yaw">
        <div class="gravity-spot depth"><div class="orbit-6"><div class="satellite"></div></div></div>
      </div>
      <div class="bigbang" id="script" style="width:300px; touch-action:pan-x">
        <div class="gravity-spot depth"><div class="orbit-6"><div class="satellite"></div></div></div>
      </div>
      <input type="range" id="tilt" min="-89" max="89" o-bind="side:o-pitch">`);
    await hands.addStyleTag({ content: css });
    await hands.addScriptTag({ content: js });
    const settled = () => hands.evaluate(() => Orbit.ready());
    await settled();
    const side = hands.locator('#side');
    const pose = () => side.evaluate(el => ['yaw', 'pitch', 'zoom'].map(key => el.style.getPropertyValue('--o-' + key)));
    const given = () => side.evaluate(el => [el.style.touchAction, el.getAttribute('tabindex'), el.getAttribute('role'),
      el.getAttribute('aria-description'), el.hasAttribute('data-orbit-interactive')]);
    const mode = async value => {
      await side.evaluate((el, value) => el.setAttribute('o-camera', value), value);
      await settled();
      return given();
    };
    const drag = async (dx, dy) => {
      const box = await side.boundingBox();
      await hands.mouse.move(box.x + 150, box.y + 150);
      await hands.mouse.down();
      await hands.mouse.move(box.x + 150 + dx, box.y + 150 + dy);
      await hands.mouse.up();
    };
    await hands.evaluate(() => {
      window.views = [];
      window.keys = [];
      document.addEventListener('o-camera', e => views.push([e.target.id, ...['yaw', 'pitch', 'zoom', 'perspective'].map(key => e.detail[key])]));
      document.addEventListener('keydown', e => keys.push([e.key, e.defaultPrevented]));
    });
    assert.deepEqual(await given(), ['pan-y pinch-zoom', '0', 'group', 'Use the left and right arrow keys to rotate, and Home to reset.', true]);
    await drag(60, 40);
    assert.deepEqual(await pose(), ['36deg', '0deg', '1'], 'the drag turns the axis the camera names');
    await drag(0, 60);
    assert.deepEqual(await pose(), ['36deg', '0deg', '1']);
    for (const key of ['ArrowUp', '+', 'ArrowRight']) await side.press(key);
    assert.deepEqual(await pose(), ['41deg', '0deg', '1']);
    assert.deepEqual(await hands.evaluate(() => keys), [['ArrowUp', false], ['+', false], ['ArrowRight', true]], 'the other keys stay with the page');
    // A control moves what the hand does not.
    await hands.locator('#tilt').fill('20');
    await settled();
    assert.deepEqual(await pose(), ['41deg', '20deg', '1']);
    // Each change of the view is told once, on the universe, whatever made it.
    await side.evaluate(el => el.setAttribute('o-zoom', '2'));
    await settled();
    await side.press('Home');
    assert.deepEqual(await hands.evaluate(() => views),
      [['side', 36, 0, 1, 900], ['side', 41, 0, 1, 900], ['side', 41, 20, 1, 900], ['side', 41, 20, 2, 900], ['side', 0, 20, 2, 900]]);
    assert.deepEqual(await mode('pitch zoom'), ['pan-x pinch-zoom', '0', 'group',
      'Use the up and down arrow keys to rotate, plus and minus to zoom, and Home to reset.', true]);
    await drag(60, -50);
    assert.deepEqual(await pose(), ['0deg', '50deg', '2']);
    assert.deepEqual(await mode('zoom'), ['', '0', 'group', 'Use plus and minus to zoom, and Home to reset.', false]);
    await side.press('-');
    assert.equal(Number((await pose())[2]).toFixed(2), '1.82');
    // With "none" the camera moves through its attributes and controls only.
    assert.deepEqual(await mode('none'), ['', null, null, null, false]);
    await drag(60, 40);
    await hands.locator('#tilt').fill('-10');
    await settled();
    assert.deepEqual((await pose()).slice(0, 2), ['0deg', '-10deg']);
    assert.deepEqual(await mode(''), ['pinch-zoom', '0', 'group', 'Use the arrow keys to rotate, plus and minus to zoom, and Home to reset.', true]);
    const known = warnings.length;
    assert.deepEqual(await mode('horizontal'), await mode(''), 'an unknown word changes nothing');
    assert.equal(warnings.length, known + 1);
    assert.match(warnings.at(-1), /"horizontal" is not a camera option.*o-camera="yaw", "pitch", "zoom"/);
    // The same choice from a script, which tells its changes too.
    assert.deepEqual(await hands.evaluate(() => {
      const box = document.getElementById('script');
      views.length = 0;
      const camera = Orbit.camera(box, { interactive: 'yaw' });
      const live = [box.style.touchAction, box.getAttribute('aria-description')];
      camera.set({ pitch: 12 });
      camera.destroy();
      return [live, views, box.style.touchAction, box.hasAttribute('tabindex')];
    }), [['pan-y pinch-zoom', 'Use the left and right arrow keys to rotate, and Home to reset.'], [['script', 0, 12, 1, 900]], 'pan-x', false]);
    await hands.close();

    // On a touch screen, a finger that starts on a camera that only turns
    // sideways still scrolls the page, and a sideways one turns the camera.
    if (name === 'chromium') {
      const context = await browser.newContext({ ...playwright.devices['Pixel 7'] });
      const phone = await context.newPage();
      phone.on('pageerror', error => errors.push(error.message));
      await phone.setContent(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
        <style>body { margin: 0 }</style>
        <div class="bigbang" id="both" style="height:220px" o-camera>
          <div class="gravity-spot depth"><div class="orbit-6"><div class="satellite"></div></div></div>
        </div>
        <div class="bigbang" id="sideways" style="height:220px" o-camera="yaw">
          <div class="gravity-spot depth"><div class="orbit-6"><div class="satellite"></div></div></div>
        </div>
        <div style="height:3000px"></div>`);
      await phone.addStyleTag({ content: css });
      await phone.addScriptTag({ content: js });
      await phone.evaluate(() => Orbit.ready());
      const client = await context.newCDPSession(phone);
      const swipe = async (id, dx, dy) => {
        await phone.evaluate(() => scrollTo(0, 0));
        await phone.waitForTimeout(100);
        const from = await phone.evaluate(id => {
          const box = document.getElementById(id).getBoundingClientRect();
          return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) };
        }, id);
        const finger = step => [{ x: from.x + dx * step / 12, y: from.y + dy * step / 12, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: finger(0) });
        for (let step = 1; step <= 12; step++) {
          await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: finger(step) });
          await phone.waitForTimeout(16);
        }
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await phone.waitForTimeout(300);
        return phone.evaluate(id => {
          const box = document.getElementById(id);
          return [Math.round(scrollY) > 50, box.style.getPropertyValue('--o-yaw') !== '0deg', box.style.getPropertyValue('--o-pitch') !== '0deg'];
        }, id);
      };
      assert.deepEqual(await swipe('both', 0, -100), [false, false, true], 'a camera that tilts keeps the vertical swipe');
      assert.deepEqual(await swipe('sideways', 0, -100), [true, false, false], 'a camera that only turns sideways lets the page scroll');
      assert.deepEqual(await swipe('sideways', -100, 0), [false, true, false], 'and turns with a sideways swipe');
      await context.close();
    }
    assert.deepEqual(errors, []);
    console.log(name + ': declarative projection, native navigation triggers, controls, hands, touch and cleanup passed');
  } finally { await browser.close(); }
}
