import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const near = (a, b, epsilon = .01) => assert(Math.abs(a - b) < epsilon, `${a} differs from ${b}`);

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 320, height: 800 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setContent(`<!doctype html><body dir="rtl">
      <div id="scene" o-layout="cartesian" o-camera o-yaw="90" style="width:250px">
        <button o-position=".5 -.3 .2">A long label</button><button o-position="-.5 .2">B</button>
      </div>
      <button o-reset="scene">Home</button>
      <div id="flight" o-layout="grid cube sphere" o-columns="2" o-period="16s" o-progress=".25" o-paused style="width:250px">
        <i o-repeat="8"></i><div class="at-center"></div>
      </div>
      <input type="range" min="0" max="16" step=".01" o-bind="flight:o-progress">
      <button o-toggle="flight:o-paused">Pause</button><button o-reset="flight">Rewind</button>
      <div class="bigbang" style="width:240px"><div class="gravity-spot depth">
        <div class="orbit-8" id="ring" o-layout="grid cube sphere"><i class="satellite" o-repeat="8"></i></div>
      </div></div>`);
    await page.addStyleTag({ content: css + `
      #scene > button { opacity: calc(.5 + var(--o-view-depth) * .5); }
      #flight i { animation: flight var(--o-time) linear; }
      @keyframes flight {
        0%, 100% { transform: var(--o-grid); }
        25%, 75% { transform: var(--o-cube); }
        50% { transform: var(--o-sphere); }
      }` });
    await page.addScriptTag({ content: js });
    const ready = () => page.evaluate(() => Orbit.ready());
    await ready();
    const point = page.locator('#scene button').first();
    const location = locator => locator.evaluate(el => Orbit.position(el));
    const check = async (locator, x, y, z) => {
      const p = await location(locator);
      near(p.x, x);
      near(p.y, y);
      near(p.z, z);
    };
    await check(point, 50, -30, 20);
    await check(page.locator('#scene button').last(), -50, 20, 0);
    near(await point.evaluate(el => +getComputedStyle(el).opacity), .25);
    near(await point.evaluate(el => Number(getComputedStyle(el).getPropertyValue('--o-view-depth'))), -.5);
    await page.locator('#scene').press('ArrowLeft');
    await check(point, 50, -30, 20);
    await page.locator('[o-reset="scene"]').click();
    assert.equal(await page.locator('#scene').evaluate(el => el.style.getPropertyValue('--o-yaw')), '90deg');
    await point.focus();
    await point.evaluate(el => {
      el.setAttribute('o-position', '-.2 .4 .5');
      el.parentElement.style.width = '200px';
      el.parentElement.setAttribute('o-yaw', '23');
      el.parentElement.setAttribute('o-pitch', '-12');
      el.parentElement.style.setProperty('--o-tilt-z', '34deg');
    });
    await ready();
    await check(point, -16, 32, 40);
    const projection = await point.evaluate(el => {
      const box = el.getBoundingClientRect(), style = getComputedStyle(el);
      const projected = Orbit.project(el.parentElement, Orbit.position(el));
      return [projected.clientX - box.left - box.width / 2, projected.clientY - box.top - box.height / 2,
        new DOMMatrixReadOnly(style.transform).m43 / 80 - (style.opacity * 2 - 1)];
    });
    for (const diff of projection) near(diff, 0, .06);
    assert(await point.evaluate(el => document.activeElement === el));

    const fleet = page.locator('#flight i');
    assert.equal(await fleet.count(), 8);
    const first = fleet.first();
    await check(first, -50, 50, -50);
    const range = page.locator('input');
    assert.equal(await range.inputValue(), '4');
    await page.evaluate(() => {
      window.ticks = [];
      document.querySelector('#flight').addEventListener('o-tick', e => ticks.push(e.detail));
    });
    await range.evaluate(el => {
      el.value = 8;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await ready();
    const sphere = await location(first);
    near(sphere.z, 87.5);
    near(Math.hypot(sphere.radius, sphere.z), 100);
    assert.deepEqual(await page.evaluate(() => ticks.at(-1)), { progress: .5, duration: 16, seconds: 8 });
    await range.press('End');
    await ready();
    assert.equal(await range.inputValue(), '16');
    await check(first, -50, -75, 0);
    // o-reset takes the clock back to the cue it was written with, a quarter in.
    await page.locator('[o-reset="flight"]').click();
    await ready();
    assert.equal(await range.inputValue(), '4');
    assert.equal(await page.locator('#flight').getAttribute('o-progress'), '.25');
    const toggle = page.locator('[o-toggle]');
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    await toggle.click();
    await ready();
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    await page.waitForFunction(() => document.querySelector('input').valueAsNumber > 0);
    await toggle.click();
    await ready();
    const stopped = await range.inputValue();
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.equal(await range.inputValue(), stopped);

    const ring = page.locator('#ring i').first();
    await check(ring, -160 / 3, -160 / 3, 0);
    await ring.evaluate(el => { el.style.transform = 'var(--o-cube)'; });
    await check(ring, -40, 40, -40);
    await ring.evaluate(el => { el.style.transform = 'var(--o-sphere)'; });
    near((await location(ring)).z, 70);
    await page.evaluate(() => {
      const scene = document.querySelector('#scene');
      scene.setAttribute('o-layout', 'sphere');
      scene.lastElementChild.hidden = true;
    });
    await ready();
    near((await location(point)).z, 0);
    await first.evaluate(el => el.setAttribute('o-repeat', '27'));
    await ready();
    assert.equal(await fleet.count(), 27);
    // A control cannot affect the scene with the same ID in another root.
    const scoped = await page.evaluate(async stylesheet => {
      const host = document.body.appendChild(document.createElement('div'));
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${stylesheet}</style>
        <div id="flight" o-layout="torus" o-camera o-yaw="15" o-period="8s" o-progress=".5">
          <i class="orbit-lit" o-repeat="12"></i>
        </div>
        <button o-toggle="flight:o-paused">Pause</button>
        <input type="range" o-bind="flight:o-progress">`;
      Orbit.refresh(root);
      await Orbit.ready();
      const scene = root.getElementById('flight');
      const button = root.querySelector('button');
      button.click();
      await Orbit.ready();
      const result = [scene.hasAttribute('o-paused'), button.getAttribute('aria-pressed'),
        root.querySelector('input').value, scene.childElementCount,
        getComputedStyle(scene.firstElementChild).backgroundImage.includes('radial-gradient')];
      host.remove();
      await Orbit.ready();
      return [...result, scene.hasAttribute('data-orbit-scene'), scene.hasAttribute('data-orbit-interactive'),
        scene.style.getPropertyValue('--o-layout-progress'), button.hasAttribute('aria-pressed')];
    }, css);
    assert.deepEqual(scoped, [true, 'true', '50', 12, true, false, false, '', false]);
    assert.equal(await range.inputValue(), stopped);
    await page.evaluate(() => {
      window.detached = document.querySelector('#flight');
      detached.remove();
      document.querySelector('#scene').removeAttribute('o-layout');
    });
    await ready();
    assert(await page.evaluate(() => !detached.querySelector('[data-orbit-point]') &&
      !detached.style.getPropertyValue('--o-layout-progress') &&
      !document.querySelector('#scene').hasAttribute('data-orbit-interactive')));
    assert.deepEqual(errors, []);
    console.log(name, 'scene poses, projection, depth, camera, timing and teardown passed');
  } finally { await browser.close(); }
}
