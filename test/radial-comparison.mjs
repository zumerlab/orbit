// Measure rendered centers independently of captions and implementation variables.
import assert from 'node:assert/strict';
import * as playwright from 'playwright';

const fixture = file => new URL('../proposals/radial-layout/' + file, import.meta.url).href;
const four = [0, 90, 180, 270];
const three = [0, 120, 240];
const hole = [0, 180, 270];

async function measure(page, selector) {
  return page.locator(selector).evaluate(container => {
    const box = container.getBoundingClientRect();
    const items = Array.from(container.querySelectorAll('button')).filter(item => item.offsetWidth);
    const centers = items.map(item => {
      const r = item.getBoundingClientRect();
      const x = r.left + r.width / 2 - box.left - box.width / 2;
      const y = r.top + r.height / 2 - box.top - box.height / 2;
      return { angle: Math.round(360 + Math.atan2(x, -y) * 180 / Math.PI) % 360, radius: Math.hypot(x, y) };
    });
    return { width: box.width, angles: centers.map(p => p.angle), radii: centers.map(p => p.radius) };
  });
}

async function checkOrbit(page) {
  await page.goto(fixture('comparison.html'));
  const supported = !(await page.locator('#unsupported').isVisible());
  for (const width of [320, 1024]) {
    await page.setViewportSize({ width, height: 830 });
    for (const hide of [false, true, false]) {
      await page.locator('#hide-b').setChecked(hide);
      await page.evaluate(async () => {
        // Wait for ResizeObserver to report the :has() change.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await Orbit.ready();
      });
      if (supported) assert.deepEqual((await measure(page, '#css')).angles, hide ? hole : four);
      assert.deepEqual((await measure(page, '#orbit')).angles, hide ? three : four);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
  }
  return supported;
}

async function checkExperiment(page) {
  // macOS WebKit can reserve button traversal for Option+Tab.
  await page.setContent('<input><button>Next</button><select></select>');
  await page.locator('input').focus();
  await page.keyboard.press('Tab');
  const tab = await page.evaluate(() => document.activeElement.matches('select')) ? 'Alt+Tab' : 'Tab';
  await page.goto(fixture('experiment.html'));
  const supported = await page.locator('#css').isVisible();
  for (const width of [320, 1024]) {
    await page.setViewportSize({ width, height: 830 });
    for (const state of ['visible', 'none', 'removed', 'hidden', 'visible']) {
      await page.selectOption('#state', state);
      for (const pointer of [false, true]) {
        await page.locator('#pointer').setChecked(pointer);
        for (const wide of [true, false]) {
          await page.locator('#wide').setChecked(wide);
          // visibility:hidden still produces a measurable box. Removing an
          // element changes both counts. The pointer adds only an element.
          const model = await measure(page, '#model');
          assert.deepEqual(model.angles, ['none', 'removed'].includes(state) ? three : four);
          for (const r of model.radii) assert.ok(Math.abs(r - (model.width / 2 - (wide ? 50 : 22))) < .1);
          if (supported) {
            const css = await measure(page, '#css');
            const normal = state === 'none' ? hole : state === 'removed' ? three : four;
            const withPointer = state === 'none' ? [0, 144, 216] : state === 'removed' ? [0, 90, 180] : [0, 72, 144, 216];
            assert.deepEqual(css.angles, pointer ? withPointer : normal);
            for (const r of css.radii) assert.ok(Math.abs(r - (css.width / 2 - 22)) < .1);
          }
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
      }
    }
  }
  // Mark the existing C button, skip invisible B and preserve the selection.
  await page.selectOption('#state', 'hidden');
  await page.focus('#model button[data-key=A]');
  await page.keyboard.press(tab);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.key), 'C');
  await page.keyboard.press('Space');
  await page.selectOption('#state', 'none');
  assert.equal(await page.locator('#model [data-key=C]').getAttribute('aria-pressed'), 'true');
  return supported;
}

async function checkGeometry(page) {
  const sample = (count, start, sweep, wide = false) => page.evaluate(({ count, start, sweep, wide }) => {
    const sizes = Array.from({ length: count }, (_, i) => ({ width: wide && i === 1 ? 100 : 20, height: 20 }));
    const { radius, points } = distribute(200, 160, sizes, start, sweep);
    return { radius, centers: points.map(({ x, y }) => [Math.round(x), Math.round(y)]) };
  }, { count, start, sweep, wide });
  assert.deepEqual((await sample(0)).centers, []);
  assert.deepEqual((await sample(1, 90, -180)).centers, [[170, 80]]);
  assert.deepEqual(await sample(4), { radius: 70, centers: [[100, 10], [170, 80], [100, 150], [30, 80]] });
  assert.deepEqual(await sample(4, 0, 360, true), { radius: 50, centers: [[100, 30], [150, 80], [100, 130], [50, 80]] });
  assert.deepEqual((await sample(3, 90, -180)).centers, [[170, 80], [100, 10], [30, 80]]);
  assert.deepEqual((await sample(4, 0, -360)).centers, [[100, 10], [30, 80], [100, 150], [170, 80]]);
  assert.equal(new Set((await sample(12)).centers.map(String)).size, 12);
  const overlap = await page.evaluate(() => {
    const { points: [a, b] } = distribute(100, 100, Array(4).fill({ width: 44, height: 44 }));
    return [44 - Math.abs(a.x - b.x), 44 - Math.abs(a.y - b.y)];
  });
  assert.deepEqual(overlap, [16, 16]);
}

async function checkRays(page) {
  if (!await page.evaluate(() => CSS.supports('offset-path', 'ray(90deg closest-side contain at center)'))) return false;
  await page.goto('about:blank');
  await page.setContent(`<!doctype html><style>
    #rays { position: relative; display: grid; place-items: center; width: 200px; height: 160px; }
    button {
      grid-area: 1 / 1; box-sizing: border-box; width: 20px; height: 20px; margin: 0; padding: 0;
      offset-path: ray(var(--a) closest-side contain at center);
      offset-anchor: center; offset-distance: 100%; offset-rotate: 0deg;
    }
  </style><div id="rays">
    <button style="--a:0deg">N</button><button style="--a:90deg">E</button>
    <button style="--a:180deg">S</button><button style="--a:270deg">W</button>
  </div>`);
  for (const width of [20, 100, 20]) {
    await page.locator('button').nth(1).evaluate((el, w) => { el.style.width = w + 'px'; }, width);
    const { angles, radii } = await measure(page, '#rays');
    assert.deepEqual(angles, four);
    assert.deepEqual(radii.map(Math.round), [70, width === 100 ? 30 : 70, 70, 70]);
  }
  return true;
}

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Keep file: documents available even on engines whose offline mode blocks them.
    await page.route(/^https?:/, route => {
      errors.push('Unexpected request ' + route.request().url());
      return route.abort();
    });
    const orbitCSS = await checkOrbit(page);
    const modelCSS = await checkExperiment(page);
    await checkGeometry(page);
    const rays = await checkRays(page);
    assert.deepEqual(errors, []);
    const result = ok => ok ? 'passed' : 'skipped (unsupported)';
    console.log(name, browser.version(), 'Orbit and model passed, CSS sibling baselines', result(orbitCSS && modelCSS), 'ray containment', result(rays));
  } finally { await browser.close(); }
}
