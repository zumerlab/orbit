import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.js', import.meta.url), 'utf8');
const near = (actual, expected, label) =>
  assert(Math.abs(actual - expected) < 0.12, `${label}: expected ${expected}, got ${actual}`);

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  assert(playwright[name], `Unknown browser: ${name}`);
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<!doctype html>
      <style>
        body { height: 2000px; }
        main { width: 480px; margin: 210px 0 0 90px; perspective: 630px; perspective-origin: 63% 40%; zoom: 1.25; }
        .bigbang { width: 360px; transform: rotateX(35deg) rotateY(-27deg) rotateZ(18deg); }
        #mark { position: absolute; top: 50%; left: 50%; width: 0; height: 0; }
        #flat { position: relative; width: 200px; height: 120px; transform: scale(1.5); }
      </style>
      <main><div class="bigbang">
        <div class="gravity-spot depth outer-perspective" style="--o-perspective:630">
          <div class="orbit-9" data-depth="1"><o-progress value="40"></o-progress><i class="satellite" id="mark"></i></div>
        </div>
      </div></main>
      <div id="flat"></div>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    await page.evaluate(async () => {
      await Orbit.ready();
      scrollTo(0, 150);
      await new Promise(requestAnimationFrame);
      await Orbit.ready();
      window.draws = 0;
      document.addEventListener('o-rendered', () => window.draws++);
    });

    // Compare against independent rendered points, not just a round trip of our own math.
    const ring = page.locator('.orbit-9');
    for (const point of [{ x: 72, y: -96, z: 0 }, { x: -40, y: 64, z: 53 }, { x: -105, y: -70, z: -38 }]) {
      const { projected, actual, local, snapshot, position } = await ring.evaluate((element, point) => {
        const mark = element.querySelector('#mark');
        mark.style.transform = `translate3d(${point.x}px,${point.y}px,${point.z}px)`;
        const rect = mark.getBoundingClientRect();
        const actual = { clientX: rect.left, clientY: rect.top };
        const frame = Orbit.plane(element, point.z);
        return {
          actual,
          position: Orbit.position(mark),
          projected: Orbit.project(element, point),
          local: Orbit.pointer(element, actual, { space: 'local', z: point.z }),
          snapshot: frame.pointer(frame.project(point)),
        };
      }, point);
      for (const axis of ['x', 'y', 'z']) near(position[axis], point[axis], 'local mark ' + axis);
      near(projected.clientX, actual.clientX, 'projected x');
      near(projected.clientY, actual.clientY, 'projected y');
      near(local.x, point.x, 'local x');
      near(local.y, point.y, 'local y');
      near(local.radius, Math.hypot(point.x, point.y), 'local radius');
      near(local.angle, (Math.atan2(point.x, -point.y) * 180 / Math.PI + 360) % 360, 'local angle');
      near(snapshot.x, point.x, 'snapshot x');
      near(snapshot.y, point.y, 'snapshot y');
    }
    await page.evaluate(() => Orbit.ready());
    assert.equal(await page.evaluate(() => window.draws), 0, 'measurements leave Orbit layouts alone');
    assert.equal(await page.locator('[data-orbit-measure]').count(), 0, 'no probes left in the ring');

    const result = await page.locator('#flat').evaluate(element => {
      const frame = Orbit.plane(element);
      const point = { x: 0, y: -40 };
      const projected = frame.project(point);
      const screen = Orbit.pointer(element, projected);
      const center = frame.pointer(frame.project({ x: 0, y: 0 }));
      element.style.transform = 'scale(2)';
      const moved = Orbit.project(element, point);
      return { frozen: Object.isFrozen(frame), projected, screen, center, moved, cached: frame.project(point) };
    });
    near(result.screen.radius, 60, 'default pointer remains in screen pixels');
    near(result.screen.angle, 0, 'default pointer orientation');
    assert.deepEqual(result.center, { angle: 0, radius: 0, x: 0, y: 0 });
    assert.ok(result.frozen);
    assert.deepEqual(result.projected, result.cached, 'snapshot stays valid after a transform change');
    assert.notDeepEqual(result.projected, result.moved, 'a fresh projection measures the new transform');

    for (const transform of ['rotateY(90deg)', 'scaleX(0)', 'rotate(32deg) scaleY(0)']) {
      const values = await page.locator('#flat').evaluate((element, transform) => {
        element.style.transform = transform;
        return [
          Orbit.plane(element),
          Orbit.project(element, { x: 10, y: 20 }),
          Orbit.pointer(element, { clientX: 1, clientY: 2 }, { space: 'local' }),
          element.childElementCount,
        ];
      }, transform);
      assert.deepEqual(values, [null, null, null, 0], transform);
    }
    assert.equal(await page.evaluate(() => Orbit.plane(document.createElement('div'))), null);
    assert.deepEqual(errors, []);
    console.log(`${name}: CSS projection, local picking, snapshots and singular planes passed`);
  } finally {
    await browser.close();
  }
}
