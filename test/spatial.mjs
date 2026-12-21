import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

// Exercise the minified bundles that power the documentation editor.
const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const near = (actual, expected, tolerance = .05) =>
  assert(Math.abs(actual - expected) < tolerance, `expected ${expected} ± ${tolerance}, got ${actual}`);

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<!doctype html>
      <div class="bigbang orbit-camera" style="width:480px; --o-yaw:12deg; --o-pitch:24deg">
        <div class="gravity-spot depth">
          <div class="orbit-8 sphere"><div class="satellite orbit-lit" o-repeat="45"></div></div>
          <div class="orbit-6 helix" style="--o-tilt-x:45deg; --o-tilt-y:13deg; --o-tilt-z:6deg; --o-rise:100px">
            <div class="satellite orbit-billboard" o-repeat="9"></div>
          </div>
          <div class="orbit-10" data-depth="2">
            <div class="satellite" style="--o-z:20" o-weight="3"></div>
            <div class="satellite" data-depth="1"></div>
            <div class="satellite"></div>
            <div class="vector" style="--o-z:-32"></div>
          </div>
          <div class="orbit-4 helix ccw"><div class="satellite"></div></div>
          <div class="orbit-9" o-layout="cube"><i class="satellite" o-repeat="27"></i></div>
          <div class="orbit-3"><o-arc value="40"></o-arc></div>
        </div>
      </div>
      <div class="bigbang" style="width:240px"><div class="gravity-spot">
        <div class="orbit-8"><div class="satellite sphere" style="--o-z:80"></div></div>
      </div></div>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const ready = () => page.evaluate(() => Orbit.ready());
    const points = selector => page.locator(selector).evaluateAll(items => items.map(item => Orbit.position(item)));
    await ready();
    const sphere = await points('.orbit-8.sphere > .satellite');
    assert.equal(sphere.length, 45);
    for (const [i, p] of sphere.entries()) {
      near(Math.hypot(p.x, p.y, p.z), 160);
      near(p.z, 160 * (1 - (2 * i + 1) / sphere.length));
      near(p.angle, (i * 137.50776405) % 360);
    }
    const lit = page.locator('.orbit-8 .orbit-lit').first();
    const paint = () => lit.evaluate(item => getComputedStyle(item).backgroundImage);
    const before = await paint();
    assert.match(before, /radial-gradient/);
    await lit.evaluate(item => item.style.setProperty('--o-light-y', '.85'));
    assert.notEqual(await paint(), before, 'the material responds to a changed light');
    const helix = await points('.orbit-6 .satellite');
    for (const [i, p] of helix.entries()) {
      near(p.z, -100 + i * 25);
      near(p.radius, 120);
      near((p.angle + .01) % 360, (i * 90) % 360);
    }
    near((await points('.orbit-4 .satellite'))[0].z, 0);
    const cube = page.locator('.orbit-9');
    const cells = () => points('.orbit-9 > .satellite');
    const lattice = await cells();
    assert.equal(lattice.length, 27);
    for (const [i, p] of lattice.entries()) {
      near(p.x, (i % 3 - 1) * 120);
      near(p.z, (Math.floor(i / 3) % 3 - 1) * 120);
      near(p.y, (1 - Math.floor(i / 9)) * 120);
    }
    const lane = await points('.orbit-10 > *');
    assert.deepEqual(lane.map(p => p.z), [20, -110, 0, -32], 'item Z is local to the layer');
    near(lane[1].angle, 216);
    near((await points('.satellite.sphere'))[0].z, 0, .01);
    assert.equal(await page.evaluate(() => Orbit.position(document.body)), null);

    // Independently compare projection against real CSS centers. The marks
    // face the camera, so the center of their screen box is their projection.
    const checkProjection = () => page.evaluate(() => {
      const items = [...document.querySelectorAll('.orbit-lit, .orbit-billboard')];
      return [items[3], items[22], items[40], items[46], items.at(-1)].map(item => {
        const ring = item.parentElement;
        const point = Orbit.position(item);
        const projected = Orbit.project(ring, point);
        const rect = item.getBoundingClientRect();
        const clientX = rect.left + rect.width / 2, clientY = rect.top + rect.height / 2;
        const local = Orbit.pointer(ring, { clientX, clientY }, { space: 'local', z: point.z });
        return [Math.hypot(projected.clientX - clientX, projected.clientY - clientY),
          Math.hypot(local.x - point.x, local.y - point.y)];
      });
    });
    for (const [screen, local] of await checkProjection()) {
      near(screen, 0, .15);
      near(local, 0, .3);
    }
    await page.evaluate(() => { window.controller = Orbit.camera(document.querySelector('.orbit-camera')); });
    await ready();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.evaluate(() => {
      window.draws = 0;
      document.addEventListener('o-rendered', () => draws++);
      controller.set({ pitch: -15, yaw: 39, zoom: 1.15, perspective: 1200 });
    });
    for (const [screen, local] of await checkProjection()) {
      near(screen, 0, .15);
      near(local, 0, .3);
    }
    await ready();
    assert.equal(await page.evaluate(() => draws), 0, 'changing the viewpoint and reading planes leaves arcs alone');
    assert.equal(await page.locator('[data-orbit-measure]').count(), 0);
    assert.deepEqual(await points('.orbit-6 .satellite'), helix, 'the camera leaves local coordinates unchanged');

    await page.evaluate(() => {
      document.querySelector('.orbit-camera').style.width = '240px';
      document.querySelector('.orbit-8.sphere .satellite').setAttribute('o-repeat', '7');
      document.querySelector('.orbit-6').style.setProperty('--o-turns', '1.5');
    });
    await ready();
    const resized = await points('.orbit-8.sphere .satellite');
    assert.equal(resized.length, 7);
    for (const p of resized) near(Math.hypot(p.x, p.y, p.z), 80);
    const last = (await points('.orbit-6 .satellite')).at(-1);
    near(last.z, 75);
    near(last.radius, 60);
    near(last.angle, 180);
    near((await cells())[0].x, -60);

    // The swarm uses three formations on the same satellites, without a layout
    // switch at each keyframe. The attribute still controls the resting pose.
    await cube.evaluate(ring => {
      ring.classList.add('cube');
      ring.setAttribute('o-layout', 'sphere');
      ring.style.setProperty('--o-cube-step', '10px');
      ring.firstElementChild.setAttribute('o-repeat', '216');
    });
    await ready();
    const resting = await cells();
    for (const p of resting) near(Math.hypot(p.x, p.y, p.z), 90);
    await page.addStyleTag({ content: '.orbit-9 > i { transform: var(--o-sphere) }' });
    assert.deepEqual(await cells(), resting);
    await page.addStyleTag({ content: '.orbit-9 > i { transform: var(--o-cube); opacity: var(--o-cube-edge) }' });
    const drones = await cells();
    assert.equal(new Set(drones.map(p => [p.x, p.y, p.z].join())).size, 216);
    near(drones[0].x, -25);
    near(drones.at(-1).y, -25);
    assert.equal(await cube.locator('i').evaluateAll(items =>
      items.filter(item => getComputedStyle(item).opacity === '1').length), 56);
    // An unfolded column occupies a 3 by 2 patch directly below it.
    await page.addStyleTag({ content: '.orbit-9 > i { transform: var(--o-cube-grid) }' });
    const floor = await cells();
    assert.equal(new Set(floor.map(p => p.x)).size, 18);
    assert.equal(new Set(floor.map(p => p.z)).size, 12);
    for (const [i, p] of floor.entries()) {
      near(p.x, drones[i].x * 3 + (Math.floor(i / 36) % 3 - 1) * 10);
      near(p.z, drones[i].z * 3 + (Math.floor(i / 108) - .5) * 15);
      near(p.y, 0);
    }
    await cube.evaluate(ring => ring.style.setProperty('--o-cube-grid-size', '90px'));
    near((await cells())[0].x, floor[0].x / 2);
    await cube.evaluate(ring => ring.classList.remove('cube'));
    await ready();
    assert.equal(await page.locator('[style*="--o-layout-cube-"]').count(), 0);

    // A cube root is not exact in every engine: WebKit gives 6.000000000000001
    // for 216. A swarm of 216 is still six on a side, not seven with a level
    // left half empty. Round the root off by one step in each direction.
    for (const drift of [1 + Number.EPSILON, 1 - Number.EPSILON, 1]) {
      const rough = await browser.newPage({ reducedMotion: 'reduce' });
      rough.on('pageerror', error => errors.push(error.message));
      await rough.setContent(`<!doctype html><div class="bigbang" style="width:480px"><div class="gravity-spot depth">${
        [1, 2, 8, 9, 27, 28, 64, 125, 215, 216, 217, 1000].map(count =>
          `<div class="orbit-9" o-layout="cube"><i class="satellite" o-repeat="${count}"></i></div>`).join('')
      }</div></div>`);
      await rough.addStyleTag({ content: css });
      await rough.evaluate(drift => {
        const cbrt = Math.cbrt;
        Math.cbrt = value => cbrt(value) * drift;
      }, drift);
      await rough.addScriptTag({ content: js });
      await rough.evaluate(() => window.Orbit.ready());
      const cubes = await rough.locator('.orbit-9').evaluateAll(rings => rings.map(ring => {
        const levels = [...ring.querySelectorAll('i')].map(mark => Number(mark.style.getPropertyValue('--o-layout-cube-level')));
        return [Number(ring.style.getPropertyValue('--o-layout-cube-side')), Math.max(...levels) + 1];
      }));
      assert.deepEqual(cubes, [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [4, 2], [4, 4], [5, 5], [6, 6], [6, 6], [7, 5], [10, 10]],
        `the side of a cube and its levels, with a cube root off by ${drift - 1}`);
      await rough.close();
    }
    assert.deepEqual(errors, []);
    console.log(name + ': sphere, cube, helix, independent depths, tilt, lighting and camera projection passed');
  } finally {
    await browser.close();
  }
}
