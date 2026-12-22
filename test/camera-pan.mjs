// The camera looks at a point (o-pan-x, o-pan-y) or at a mark (o-look), at any zoom.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
    const errors = [], warnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
    await page.setContent(`<!doctype html><style>body { margin: 0 } .bigbang, .scene { width: 300px; height: 300px }</style>
      <div class="bigbang" id="flat" o-camera="none"><div class="gravity-spot">
        <div class="orbit-6"><div class="satellite" id="a"></div><div class="satellite" id="b"></div><div class="satellite" id="c"></div></div>
        <div class="orbit-10" id="lane" o-period="20s" o-paused o-phase="40deg"><div class="satellite" id="planet">
          <div class="gravity-spot"><div class="orbit-12" o-period="5s" o-paused o-phase="70deg"><div class="satellite" id="moon"><b id="flag">m</b></div></div></div>
        </div></div>
      </div></div>
      <div class="bigbang" id="still" o-camera><div class="gravity-spot"><div class="orbit-6"><div class="satellite"></div></div></div></div>
      <div class="scene" id="ball" o-layout="sphere" o-camera="none" o-yaw="25" o-pitch="-15"><i id="s0"></i><i id="s1"></i><i id="s2"></i><i id="s3"></i><i id="s4"></i></div>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    // How far the middle of `mark` is from the middle of `box`, in px.
    const off = (box, mark, attributes = {}) => page.evaluate(async ([box, mark, attributes]) => {
      const universe = document.getElementById(box);
      for (const [key, value] of Object.entries(attributes)) value === null ? universe.removeAttribute(key) : universe.setAttribute(key, value);
      await Orbit.ready();
      const [a, b] = [universe, document.getElementById(mark)].map(el => el.getBoundingClientRect());
      return Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2);
    }, [box, mark, attributes]);
    await page.evaluate(() => Orbit.ready());

    // A camera that does not pan writes nothing about it, and reports nothing.
    assert.deepEqual(await page.evaluate(() => {
      const box = document.getElementById('still');
      return [box.style.getPropertyValue('--o-pan-x'), Object.keys(Orbit.camera(box).state)];
    }), ['', ['yaw', 'pitch', 'zoom', 'perspective']]);

    // The pan is in radii of the universe. The point it names stays in the middle at any zoom and any size.
    const point = await page.evaluate(() => {
      const { x, y } = Orbit.position(document.getElementById('b'));
      return [x / 150, y / 150];
    });
    assert(Math.hypot(...point) > .49 && Math.hypot(...point) < .51, 'orbit-6 is half a radius away');
    assert(await off('flat', 'b') > 70);
    for (const zoom of ['1', '40', '1600']) {
      const px = await off('flat', 'b', { 'o-pan-x': String(point[0]), 'o-pan-y': String(point[1]), 'o-zoom': zoom });
      assert(px < .1, `zoom ${zoom}: ${px}px off`);
    }
    await page.evaluate(() => { document.getElementById('flat').style.width = document.getElementById('flat').style.height = '180px'; });
    assert(await off('flat', 'b', { 'o-zoom': '3' }) < .1, 'the pan follows the size of the universe');
    // It turns around that point too.
    assert(await off('flat', 'b', { 'o-yaw': '50', 'o-pitch': '20', 'o-zoom': '2' }) < .1, 'the camera orbits what it looks at');
    await off('flat', 'b', { 'o-yaw': null, 'o-pitch': null, 'o-pan-x': null, 'o-pan-y': null, 'o-zoom': '2' });
    assert.equal(await page.evaluate(() => document.getElementById('flat').style.getPropertyValue('--o-pan-x')), '0');

    // WebKit rounds the box of a ring that turns, which moves the marks of a
    // small nested system by a fraction of a pixel, before any zoom.
    const nested = 6 * (name === 'webkit' ? .7 : .05);
    // o-look names a mark by its ID, or by something inside it, however deep, and wherever the clock takes it.
    assert(await off('flat', 'c', { 'o-look': 'c' }) < .1);
    assert(await off('flat', 'moon', { 'o-look': '#flag', 'o-zoom': '6' }) < nested, 'a mark of a nested system');
    await page.evaluate(() => { for (const ring of document.querySelectorAll('[o-period]')) ring.removeAttribute('o-paused'); });
    const drift = await page.evaluate(async () => {
      const box = document.getElementById('flat'), moon = document.getElementById('moon'), seen = [], places = new Set();
      for (let i = 0; i < 25; i++) {
        await new Promise(requestAnimationFrame);
        const [a, b] = [box, moon].map(el => el.getBoundingClientRect());
        seen.push(Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2));
        places.add(box.style.getPropertyValue('--o-pan-x'));
      }
      return [Math.max(...seen.slice(2)), places.size];
    });
    assert(drift[0] < nested && drift[1] > 5, `follows a moving mark: ${drift}`);

    // In a scene the mark has depth of its own.
    assert(await off('ball', 's3') > 20);
    assert(await off('ball', 's3', { 'o-look': 's3', 'o-zoom': '2' }) < .2, 'a mark on a sphere');

    // o-transition travels there. Without it the camera jumps.
    const trip = await page.evaluate(async () => {
      const box = document.getElementById('flat'), seen = [];
      box.setAttribute('o-transition', '240ms');
      box.setAttribute('o-look', 'a');
      for (let i = 0; i < 40; i++) {
        await new Promise(requestAnimationFrame);
        seen.push(Number(box.style.getPropertyValue('--o-pan-y')));
      }
      return new Set(seen).size;
    });
    assert(trip > 4, `${trip} steps on the way`);
    assert(await off('flat', 'a') < .1);
    await off('flat', 'a', { 'o-transition': null });
    // The points of a scene take their own transition there, also when the target changes on the way.
    await off('ball', 's0', { 'o-transition': '200ms', 'o-look': 's1' });
    await page.waitForTimeout(60);
    await off('ball', 's0', { 'o-look': 's0' });
    await page.waitForTimeout(700);
    assert(await off('ball', 's0') < .2, 'a scene settles on the last target');

    // An ID that is not there says so, once, and leaves the view on the pan.
    await off('flat', 'b', { 'o-look': 'nowhere' });
    assert.equal(warnings.filter(text => text.includes('o-look="nowhere"')).length, 1);
    await off('flat', 'b', { 'o-look': null });

    // The author zooms as far as needed. The visitor stays within ten times that zoom.
    const zoom = async (attribute, key, presses) => {
      await page.evaluate(async zoom => { document.getElementById('still').setAttribute('o-zoom', zoom); await Orbit.ready(); }, attribute);
      await page.locator('#still').focus();
      for (let i = 0; i < presses; i++) await page.keyboard.press(key);
      return Number(await page.evaluate(() => document.getElementById('still').style.getPropertyValue('--o-zoom')));
    };
    await page.evaluate(() => { document.getElementById('still').removeAttribute('o-camera'); });
    await page.evaluate(async () => { await Orbit.ready(); document.getElementById('still').setAttribute('o-camera', ''); await Orbit.ready(); });
    assert.equal(await zoom('1', '+', 40), 10);
    assert.equal(await zoom('400', '+', 1), 440.00000000000006);
    assert.equal(await zoom('0.001', '-', 40), .0001);
    await page.evaluate(async () => { document.getElementById('still').setAttribute('o-zoom', '-3'); await Orbit.ready(); });
    assert(warnings.some(text => text.includes('o-zoom="-3" is not a positive number')));
    assert.deepEqual(errors, []);
    console.log(`camera pan and look: passed in ${name}`);
  } finally {
    await browser.close();
  }
}
