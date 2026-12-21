import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const near = (x, y) => assert(Math.abs(x - y) < .1, `expected ${y}, got ${x}`);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const spread = points => points.reduce((sum, p) => sum + p.radius, 0) / points.length;

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(value => value.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<!doctype html>
      <div class="bigbang" style="width:360px">
        <div class="gravity-spot">
          <div class="orbit-10" id="field" o-layout="force" o-repel=".3">
            <div class="satellite" id="star" o-pin="-.55 0" o-mass="6"></div>
            <div class="satellite" id="moon" o-attract="star"></div>
            <div class="satellite" o-repeat="8"></div>
          </div>
          <div class="orbit-8" id="swarm" o-layout="force">
            <div class="satellite" o-repeat="14"></div>
          </div>
        </div>
      </div>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const ready = () => page.evaluate(() => Orbit.ready());
    const points = async id => {
      await ready();
      return page.locator(id + ' > .satellite').evaluateAll(items => items.map(el => Orbit.position(el)));
    };
    const change = (selector, key, value) => page.locator(selector).evaluate(
      (el, [k, v]) => v === null ? el.removeAttribute(k) : el.setAttribute(k, v), [key, value]);

    const original = await points('#field');
    assert.equal(original.length, 10);
    near(original[0].x, -82.5);
    near(original[0].y, 0);
    assert(distance(original[0], original[1]) < 45, 'attraction draws the moon toward the pinned star');
    await page.evaluate(() => Orbit.refresh());
    assert.deepEqual(await points('#field'), original, 'unrelated refreshes leave the equilibrium alone');
    await change('#star', 'o-pin', '.55 0');
    const moved = await points('#field');
    near(moved[0].x, 82.5);
    assert(moved[1].x > 25, 'the moon follows its target');
    await change('#star', 'o-mass', '.1');
    assert((await points('#field'))[1].x < moved[1].x, 'a lighter star attracts less strongly');

    const group = await points('#swarm');
    for (const [i, a] of group.entries()) {
      assert(a.radius <= 112.6, 'discs stay inside the ring');
      for (const b of group.slice(0, i)) assert(distance(a, b) >= 14.9, 'discs clear each other');
    }
    await change('#swarm', 'o-repel', '4');
    const repelled = await points('#swarm');
    assert(spread(repelled) > spread(group), 'repulsion spreads the swarm');
    await change('#swarm', 'o-gravity', '10');
    assert(spread(await points('#swarm')) < spread(repelled), 'gravity draws bodies inward');
    await page.locator('.bigbang').evaluate(el => { el.style.width = '240px'; });
    near((await points('#field'))[0].x, 55);
    await change('#swarm', 'o-layout', null);
    for (const p of await points('#swarm')) near(p.radius, 80);
    assert.equal(await page.locator('#swarm [style*="--o-layout-force"]').count(), 0);

    // The center, the value marker and a hidden satellite are not bodies.
    await page.locator('#field').evaluate(field => field.insertAdjacentHTML('beforeend',
      '<div class="satellite at-center" id="hub"></div><div class="satellite at-value" id="knob"></div><div class="satellite" id="ghost" hidden></div>'));
    const still = await points('#field');
    const bodies = await page.locator('#field').evaluate(field => {
      const origin = field.getBoundingClientRect(), box = field.querySelector('#hub').getBoundingClientRect();
      return {
        hub: [box.left + box.width / 2 - origin.left - origin.width / 2, box.top + box.height / 2 - origin.top - origin.height / 2],
        written: ['hub', 'knob', 'ghost'].map(id => field.querySelector('#' + id).style.getPropertyValue('--o-layout-force-x')),
      };
    });
    near(bodies.hub[0], 0);
    near(bodies.hub[1], 0);
    assert.deepEqual(bodies.written, ['', '', ''], 'only the satellites that move get coordinates');
    assert.equal(still.length, 13);
    await page.locator('#hub, #knob, #ghost').evaluateAll(items => items.forEach(item => item.remove()));

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await change('#swarm', 'o-layout', 'force');
    const start = await points('#swarm');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.notDeepEqual(await points('#swarm'), start, 'normal motion advances over frames');
    await page.evaluate(() => {
      window.removed = document.getElementById('swarm');
      removed.remove();
    });
    await ready();
    assert.equal(await page.evaluate(() => removed.querySelectorAll('[style*="--o-layout-force"]').length), 0,
      'detaching a moving field stops the simulation and clears its offsets');
    assert.deepEqual(errors, []);
    console.log(`${name}: attraction, repulsion, mass, pins, collisions, motion preferences and cleanup passed`);
  } finally {
    await browser.close();
  }
}
