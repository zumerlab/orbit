import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const near = (got, expected) => assert(Math.abs(got - expected) < .001, `Expected ${expected}, got ${got}`);

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    const errors = [], warnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'warning' && message.text().startsWith('[orbit]')) warnings.push(message.text());
    });
    await page.setContent(`<!doctype html><div class="bigbang" style="width:240px"><div class="gravity-spot">
      <div class="orbit-6" id="echo" o-sync="#half" o-phase="15"></div>
      <div class="orbit-8" id="half" o-sync="lead" o-ratio="-1/2" o-phase=".25turn"></div>
      <div class="orbit-10" id="lead" o-period="4000ms" o-phase="30deg">
        <div class="satellite"></div><o-arc value="10"></o-arc>
      </div>
      <div class="orbit-5" id="runner" o-period="60s" o-acceleration=".5" o-direction="ccw"></div>
    </div></div><input type="checkbox" o-bind="lead:o-paused">`);
    await page.addStyleTag({ content: css });
    // Control elapsed time independently of the browser's actual frame rate.
    await page.evaluate(() => {
      window.ms = 0;
      Object.defineProperty(performance, 'now', { value: () => ms });
      window.angle = id => parseFloat(getComputedStyle(document.getElementById(id)).rotate);
    });
    await page.addScriptTag({ content: js });
    const ready = () => page.evaluate(() => Orbit.ready());
    const tick = seconds => page.evaluate(dt => {
      ms += dt * 1000;
      return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }, seconds);
    const read = id => page.evaluate(key => angle(key), id);
    const edit = async (id, attr, value) => {
      await page.evaluate(([key, attr, value]) => {
        const ring = document.getElementById(key);
        if (value === null) ring.removeAttribute(attr);
        else ring.setAttribute(attr, value);
      }, [id, attr, value]);
      await ready();
    };
    await ready();
    await tick(0);
    near(await read('lead'), 30);
    near(await read('half'), 75);
    near(await read('echo'), 90);
    await page.evaluate(() => {
      window.draws = 0;
      document.addEventListener('o-rendered', () => draws++);
    });
    await tick(1);
    near(await read('lead'), 120);
    near(await read('runner'), -7.5);
    await tick(4);
    near(await read('lead'), 480);
    near(await read('half'), -150);
    near(await read('echo'), -135);
    near(await read('runner'), -67.5);
    assert.equal(await page.evaluate(() => draws), 0, 'turning a ring does not redraw its SVG');

    await edit('lead', 'o-speed', '2');
    await tick(.5);
    near(await read('lead'), 570);
    await edit('lead', 'o-direction', 'ccw');
    await tick(.5);
    near(await read('lead'), 480);
    await page.evaluate(() => document.querySelector('input').click());
    await ready();
    await tick(10);
    near(await read('lead'), 480);
    near(await read('half'), -150);
    await edit('lead', 'o-period', '1m');
    await edit('lead', 'o-paused', null);
    await tick(5);
    near(await read('lead'), 420);
    await edit('half', 'o-paused', '');
    await tick(10);
    near(await read('lead'), 300);
    near(await read('half'), -120);
    await edit('half', 'o-paused', 'false');
    near(await read('half'), -60);
    await edit('lead', 'o-phase', '45deg');
    near(await read('lead'), 315);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await tick(0);
    await tick(120);
    near(await read('lead'), 315);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await tick(0);
    await tick(1);
    near(await read('lead'), 303);
    assert.deepEqual(warnings, []);

    await page.evaluate(() => {
      window.host = document.body.appendChild(document.createElement('aside'));
      window.shadow = host.attachShadow({ mode: 'closed' });
      shadow.innerHTML = '<div class="bigbang" style="width:100px"><div class="gravity-spot">' +
        '<div class="orbit-7" id="lead" o-period="1h"></div><div class="orbit-2" o-sync="lead"></div></div></div>';
      Orbit.refresh(shadow);
    });
    await tick(60);
    const shadowAngle = () => page.evaluate(() => shadow.querySelector('.orbit-2').style.getPropertyValue('--o-layout-time'));
    near(parseFloat(await shadowAngle()), 6);
    await page.evaluate(() => host.remove());
    await ready();
    assert.equal(await shadowAngle(), '', 'disconnecting a shadow host disposes its time loop');

    // o-reset takes a clock back to its start: the phase it is written with,
    // at its first speed. It keeps turning from there.
    await page.evaluate(() => {
      for (const id of ['lead', 'runner']) {
        const button = document.body.appendChild(document.createElement('button'));
        button.setAttribute('o-reset', id);
        button.click();
      }
    });
    await ready();
    near(await read('lead'), 45);
    near(await read('runner'), 0);
    await tick(1);
    near(await read('lead'), 33);
    near(await read('runner'), -7.5);
    await edit('lead', 'o-progress', '.5');
    near(await page.evaluate(() => +getComputedStyle(document.getElementById('lead')).getPropertyValue('--o-time-progress')), .5);
    near(await read('half'), 0);
    await tick(1);
    await edit('lead', 'o-progress', '.5');
    near(await read('half'), 0);
    await edit('lead', 'o-progress', null);
    await edit('lead', 'o-period', '0s');
    await edit('half', 'o-sync', 'echo');
    await edit('runner', 'o-sync', 'missing');
    await page.evaluate(() => Orbit.refresh());
    assert.equal(warnings.filter(s => /o-period|o-sync/.test(s)).length, 3,
      'invalid periods, cycles and unresolved ids warn once each');
    near(await read('half'), 90);
    await edit('lead', 'o-period', null);
    assert.equal(await page.evaluate(() => document.querySelector('#lead').style.getPropertyValue('--o-layout-time')), '');
    assert.deepEqual(errors, []);
    console.log(name + ': synchronized time, acceleration, pausing, reduced motion, teardown and diagnostics passed');
  } finally {
    await browser.close();
  }
}
