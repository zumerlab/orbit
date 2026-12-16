import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(name => name.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage();
    const warnings = [], errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.type() === 'warning' && msg.text().includes('o-weight')) warnings.push(msg.text()); });
    await page.setContent(`<!doctype html>
      <style>.capsule { opacity: var(--o-fraction) }</style>
      <div class="bigbang" style="width:400px"><div class="gravity-spot">
        <div class="orbit-10" id="dial">
          <div class="satellite"><div class="capsule"></div></div>
          <div class="satellite" o-weight="2"><div class="capsule"></div></div>
          <div class="satellite"><div class="capsule"></div></div>
          <div class="satellite" o-weight="2"><div class="capsule"></div></div>
          <i class="vector" o-weight=".5"></i><i class="vector" o-repeat="4"></i>
        </div>
        <div class="orbit-7" id="other">
          <i class="side" o-repeat="4"></i>
          <o-arc></o-arc><o-arc start="40" value="10"></o-arc><o-arc></o-arc>
          <o-progress value="50"></o-progress>
        </div>
      </div></div>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const ready = () => page.evaluate(() => Orbit.ready());
    const dial = page.locator('#dial');
    const read = selector => page.locator(selector).evaluateAll(items =>
      items.map(item => ['index', 'count', 'fraction'].map(prop => {
        const raw = getComputedStyle(item).getPropertyValue('--o-' + prop);
        return raw ? Number(raw) : null;
      })));
    // Measure positions in the browser. This catches errors in the actual CSS
    // transform even when the declared custom properties look correct.
    async function checkAngles(selector, expected) {
      await ready();
      const actual = await page.locator(selector).evaluateAll(items => items.map(item => {
        const { left, top, width, height } = item.getBoundingClientRect();
        return Orbit.pointer(item.parentElement, { clientX: left + width / 2, clientY: top + height / 2 }).angle;
      }));
      assert.equal(actual.length, expected.length);
      for (const [i, angle] of actual.entries()) {
        assert.ok(Math.abs((angle - expected[i] + 540) % 360 - 180) < .15,
          `${name} ${selector}[${i}]: got ${angle}°, expected ${expected[i]}°`);
      }
    }
    await checkAngles('.satellite', [0, 60, 180, 240]);
    await checkAngles('.vector', [0, 40, 120, 200, 280]);
    assert.deepEqual(await read('.capsule'), [[0, 4, 0], [1, 4, 1/3], [2, 4, 2/3], [3, 4, 1]]);
    assert.deepEqual(await read('.vector:last-child'), [[4, 5, 1]]);
    assert.deepEqual(await read('.side:first-child'), [[0, 4, 0]], 'sides expose a zero-based index');
    assert.deepEqual(await read('o-arc'), [[0, 2, 0], [0, 1, 0], [1, 2, 1]]);
    assert.deepEqual(await read('o-progress'), [[0, 1, 0]]);
    assert.equal(await page.locator('.capsule').last().evaluate(el => getComputedStyle(el).opacity), '1');

    await dial.evaluate(el => el.classList.add('range-180', 'from-270', 'fit-range', 'ccw'));
    await checkAngles('.satellite', [270, 225, 135, 90]);
    await checkAngles('.vector', [270, 270 - 180/7, 270 - 540/7, 270 - 900/7, 90]);
    await dial.evaluate(el => {
      el.className = 'orbit-10';
      el.querySelectorAll('[o-weight]').forEach(item => item.removeAttribute('o-weight'));
    });
    await checkAngles('.satellite', [0, 72, 144, 216]); // back to the shared five-slot step
    await dial.evaluate(el => {
      el.querySelector('.vector[o-repeat]').setAttribute('o-repeat', '2');
      el.firstElementChild.setAttribute('o-weight', '3');
    });
    await checkAngles('.satellite', [0, 180, 240, 300]);
    assert.deepEqual(await read('.vector'), [[0, 3, 0], [1, 3, .5], [2, 3, 1]]);
    await dial.evaluate(el => {
      el.firstElementChild.setAttribute('o-weight', '0');
      el.querySelector('.satellite:nth-child(2)').classList.add('angle-42');
    });
    await checkAngles('.satellite', [0, 42, 180, 270]);
    await page.evaluate(() => Orbit.refresh());
    assert.equal(warnings.length, 1, 'invalid weight falls back to one and warns once');
    await dial.evaluate(el => {
      el.prepend(el.querySelectorAll('.satellite')[3]);
      el.children[1].remove();
    });
    await checkAngles('.satellite', [0, 42, 240]);
    assert.deepEqual(await read('.satellite'), [[0, 3, 0], [1, 3, .5], [2, 3, 1]]);
    assert.deepEqual(errors, []);
    console.log(name + ': weighted gaps, public indices and responsive angles passed');
  } finally {
    await browser.close();
  }
}
