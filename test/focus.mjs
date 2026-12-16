import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<!doctype html>
      <style>
        * { box-sizing: border-box }
        #view { width: 420px; --o-pitch: 5deg; --o-yaw: 12deg; overflow: clip }
        #continent { --o-size-ratio: 7; --o-z: 20 }
        #city { --o-size-ratio: 7 }
        #back, #reset { position: absolute; bottom: 0 }
        #back { left: 0 }
        #reset { right: 0 }
      </style>
      <div class="bigbang" id="view" o-camera o-pitch="18" o-perspective="1200" o-zoom="1">
        <div class="gravity-spot depth">
          <div class="orbit-7" style="--o-from: 36deg">
            <div class="satellite" id="continent">
              <div class="capsule"><button o-focus="2" o-max-zoom="2" id="visit">Visit</button></div>
              <div class="gravity-spot" o-min-zoom="2" id="detail">
                <div class="orbit-6">
                  <div class="satellite" o-focus id="city">
                    <div class="capsule"><button id="other">Edit</button></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <button o-back o-min-zoom="2" id="back">Back</button>
        <button o-reset id="reset">Reset</button>
      </div>
      <button o-bind="view:o-zoom" value="2.5" id="preset">Zoom</button>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const ready = () => page.evaluate(() => Orbit.ready());
    const view = page.locator('#view');
    const property = key => view.evaluate((el, key) => el.style.getPropertyValue('--o-' + key), key);
    const centered = async id => {
      const distance = await page.locator(id).evaluate(node => {
        const center = Orbit.project(node, { x: 0, y: 0 });
        return Orbit.pointer(node.closest('.bigbang'), center).radius;
      });
      assert(distance < 1, `${name}: ${id} is ${distance}px from the center`);
    };
    await ready();
    assert.equal(await property('pitch'), '18deg');
    assert.equal(await property('yaw'), '12deg');
    assert.equal(await property('perspective'), '1200');
    assert(await page.isHidden('#city'));
    assert(await page.isVisible('#visit'));
    await page.click('#visit');
    await ready();
    assert.equal(await property('zoom'), '2');
    assert(await page.isVisible('#city'));
    assert(await page.isHidden('#visit'));
    await centered('#continent');
    await page.click('#other');
    assert.equal(await property('zoom'), '2', 'a nested control does not trigger the outer action');

    // The selected point stays central after a resize, rotation or refresh.
    await view.evaluate(el => { el.style.width = '350px'; Orbit.refresh(el); });
    await view.press('ArrowLeft');
    await ready();
    assert.equal(await property('yaw'), '7deg');
    await centered('#continent');
    assert.equal(await page.getAttribute('#city', 'tabindex'), '0');
    assert.equal(await page.getAttribute('#city', 'role'), 'button');
    await page.press('#city', 'Enter');
    assert.equal(await property('zoom'), '4');
    await centered('#city');
    await page.click('#back');
    assert.equal(await property('zoom'), '2');
    assert(await page.locator('#city').evaluate(el => el.matches(':focus')));
    await centered('#continent');
    await page.keyboard.press('Escape');
    assert.equal(await property('zoom'), '1');
    assert(await page.locator('#visit').evaluate(el => el.matches(':focus')));
    assert.equal(await property('layout-focus-x'), '');
    await page.keyboard.press('Space');
    await page.click('#reset');
    assert.equal(await property('yaw'), '12deg');
    assert.equal(await property('zoom'), '1');
    await page.click('#visit');
    await page.press('#city', 'Space');
    await page.keyboard.press('Home');
    assert.equal(await property('zoom'), '1');
    assert.equal(await page.locator('[data-orbit-focused]').count(), 0);

    await page.click('#preset');
    await ready();
    assert.equal(await property('zoom'), '2.5');
    assert(await page.isVisible('#city'));
    await view.evaluate(el => {
      el.removeAttribute('o-pitch');
      el.setAttribute('o-yaw', '-20');
      el.setAttribute('o-zoom', 'invalid');
      el.querySelector('#detail').removeAttribute('o-min-zoom');
    });
    await ready();
    assert.equal(await property('pitch'), '5deg');
    assert.equal(await property('yaw'), '-20deg');
    assert.equal(await property('zoom'), '1');
    assert(await page.isVisible('#city'));
    await page.click('#visit');
    await page.locator('#continent').evaluate(el => el.remove());
    await ready();
    assert.equal(await property('zoom'), '1', 'removed focus targets release the camera');
    await view.evaluate(el => el.removeAttribute('o-camera'));
    await ready();
    assert.equal(await property('yaw'), '');
    assert.equal(await view.getAttribute('tabindex'), null);
    assert.equal(await page.getAttribute('#back', 'data-orbit-zoom-hidden'), null);

    // Plain gravity spots can zoom too. Removing a shadow host disposes
    // the entire controller and any accessibility attributes it supplied.
    await page.evaluate(() => {
      const host = document.body.appendChild(document.createElement('div'));
      const root = host.attachShadow({ mode: 'open' });
      root.append(document.querySelector('style:nth-last-of-type(1)').cloneNode(true));
      root.innerHTML += `<div class="bigbang" style="width:300px; --o-zoom:1.2" o-camera>
        <div class="gravity-spot"><div class="orbit-6">
          <div class="satellite" o-focus="3"></div>
        </div></div>
      </div>`;
      window.mark = root.querySelector('.satellite');
      Orbit.refresh(root);
      mark.click();
    });
    await centered('.satellite');
    assert.deepEqual(await page.evaluate(async () => {
      const box = mark.closest('.bigbang');
      mark.getRootNode().host.remove();
      await Orbit.ready();
      return [mark.getAttribute('role'), mark.getAttribute('tabindex'), box.style.getPropertyValue('--o-zoom')];
    }), [null, null, '1.2']);
    assert.deepEqual(errors, []);
    console.log(`${name}: declarative camera, semantic zoom and nested focus navigation passed`);
  } finally {
    await browser.close();
  }
}
