// o-travel: the clock of a lane takes its marks along the curve. --o-trail: what they leave behind on a canvas.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const near = (actual, expected, tolerance, message = '') =>
  assert(Math.abs(actual - expected) <= tolerance, `${message}: expected ${expected} ± ${tolerance}, got ${actual}`);

// Every command of SVG paths, joined, relative and repeated, with radii that are too small, tilted or 0.
const paths = {
  'a line': 'M0 0 L100 30',
  'corners': 'M-10 20h300v100',
  'a closed square': 'M0 0H100V100H0Z',
  'a relative polygon': 'm5 5 l10 0 0 20 -30 5z',
  'half turns': 'M0 0' + ' a.5 .5 0 0 0 0 -1'.repeat(7),
  'half turns without spaces': 'M0 0' + 'a.5.5 0 000-1'.repeat(7),
  'a tilted ellipse': 'M0 0 A 60 25 30 1 1 80 40',
  'an ellipse and a circle': 'M0 0 A 60 25 30 0 0 80 40 A 20 20 0 0 1 120 10',
  'radii that do not reach': 'M0 0 A 5 5 0 0 1 80 40',
  'a cubic curve': 'M0 50 C30 -40 70 140 100 50',
  'smooth cubic curves': 'M0 50 C30 -40 70 140 100 50 S 170 -30 200 50 s 20 60 50 10',
  'quadratic curves': 'M10 80 Q 52.5 10, 95 80 T 180 80 t 40 -20',
  'two strokes': 'M0 0 L50 0 M80 40 l 0 -60 20 5',
  'exponents and joined numbers': 'M1e1,2.5E1L.5-3.2-7+4',
  'an arc without a radius': 'M0 0A0 5 0 0 1 40 40L80 0',
};

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 700, height: 500 } });
    const errors = [], warnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'warning' && !message.text().includes('willReadFrequently')) warnings.push(message.text()); });
    const show = async (lane, marks = '<i class="satellite"></i>', number = 12) => {
      await page.goto('about:blank');
      await page.setContent(`<!doctype html><div class="bigbang" style="width:400px"><div class="gravity-spot">
        <div class="orbit-2" id="lead" o-period="8s" o-paused></div><div class="orbit-${number}" id="lane" ${lane}>${marks}</div></div></div>`);
      await page.addStyleTag({ content: css + 'body{margin:0;background:#000}#lane{border:0}.satellite{width:10px;height:10px;background:#fff;color:#fff}' });
      await page.addScriptTag({ content: js });
      await page.evaluate(() => Orbit.ready());
    };
    const set = (attributes, selector = '#lane') => page.evaluate(async ([attributes, selector]) => {
      for (const [key, value] of Object.entries(attributes)) {
        if (value === null) document.querySelector(selector).removeAttribute(key);
        else document.querySelector(selector).setAttribute(key, value);
      }
      await Orbit.ready();
    }, [attributes, selector]);
    const places = () => page.evaluate(() => [...document.querySelectorAll('#lane > .satellite')].map(mark => {
      const { x, y } = Orbit.position(mark);
      return { x, y, seen: getComputedStyle(mark).visibility === 'visible' };
    }));

    // The marks are where the browser puts a point at that distance of the path.
    for (const [label, d] of Object.entries(paths)) {
      await show(`o-layout="path" o-path="${d}" o-travel o-period="8s" o-paused`);
      const gap = await page.evaluate(async d => {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.innerHTML = `<path d="${d}"/>`;
        document.body.append(svg);
        const path = svg.firstChild, length = path.getTotalLength(), box = path.getBBox(), scale = Math.max(box.width, box.height) / 2;
        let worst = 0;
        for (let i = 0; i < 13; i++) {
          const t = i / 13 + .004;
          document.getElementById('lane').setAttribute('o-phase', t * 360);
          await Orbit.ready();
          const mark = Orbit.position(document.querySelector('.satellite')), point = path.getPointAtLength(t * length);
          worst = Math.max(worst, Math.hypot(mark.x - (point.x - box.x - box.width / 2) / scale * 200, mark.y - (point.y - box.y - box.height / 2) / scale * 200));
        }
        return worst;
      }, d);
      near(gap, 0, .12, `${name}, ${label}`);
    }

    // Marks share the lane, or start at their o-at. The lane keeps still.
    const line = 'o-layout="path" o-path="M0 0H100"';
    const three = '<i class="satellite"></i>'.repeat(3);
    await show(`${line} o-travel o-sync="lead"`, three);
    assert.deepEqual((await places()).map(p => Math.round(p.x)), [-200, -67, 67], 'the same distance from each mark to the next');
    await set({ 'o-progress': .25 }, '#lead');
    assert.deepEqual((await places()).map(p => Math.round(p.x)), [-100, 33, 167], 'a quarter of a turn is a quarter of the lane');
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('lane')).rotate), 'none');
    await set({ 'o-progress': .5 }, '#lead');
    assert.deepEqual((await places()).map(p => Math.round(p.x)), [0, 133, -133], 'after the end comes the start');
    await set({ 'o-direction': 'ccw' });
    assert.deepEqual((await places()).map(p => Math.round(p.x)), [0, 133, -133], 'half a turn is the same place both ways');
    await set({ 'o-progress': .25 }, '#lead');
    assert.deepEqual((await places()).map(p => Math.round(p.x)), [100, -167, -33], 'and it can go back');
    await set({ 'o-direction': null, 'o-ratio': '1/2' });
    assert.deepEqual((await places()).map(p => Math.round(p.x)), [-150, -17, 117], 'with a gear');

    // once: a mark shows while it is on the lane.
    await show(`${line} o-travel="once" o-sync="lead" o-phase="-90"`, '<i class="satellite" o-at="0"></i><i class="satellite" o-at=".5"></i>');
    const seen = async progress => { await set({ 'o-progress': progress }, '#lead'); return (await places()).map(p => p.seen ? Math.round(p.x) : null); };
    assert.deepEqual(await seen(.1), [null, -60], 'before the start of the lane');
    assert.deepEqual(await seen(.5), [-100, 100]);
    assert.deepEqual(await seen(.9), [60, null], 'after its end');
    assert.deepEqual(await seen(.5), [-100, 100], 'and back');

    // A new curve, a new mark and a new size, with the clock halfway.
    await set({ 'o-path': 'M0 0V100' });
    assert.deepEqual((await places()).map(p => [Math.round(p.x), Math.round(p.y)]), [[0, -100], [0, 100]]);
    await page.evaluate(async () => {
      document.getElementById('lane').insertAdjacentHTML('beforeend', '<i class="satellite" o-at=".25"></i>');
      document.querySelector('.bigbang').style.width = '200px';
      await Orbit.ready();
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      await Orbit.ready();
    });
    assert.deepEqual((await places()).map(p => Math.round(p.y)), [-50, 50, 0]);

    // Without o-travel the lane turns again, and nothing is left on its marks.
    await seen(.9);
    await set({ 'o-travel': null, 'o-phase': null });
    await set({ 'o-progress': .25 }, '#lead');
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('lane')).rotate), '90deg');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#lane > *')].map(mark => mark.hasAttribute('data-orbit-away') || mark.style.cssText.includes('travel'))), [false, false, false]);
    // A ring without a curve has nowhere to go along, and says so.
    await set({ 'o-travel': '', 'o-layout': null });
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('lane')).rotate), '90deg');
    assert(warnings.length === 1 && warnings[0].includes('o-travel needs a clock'), String(warnings));
    warnings.length = 0;

    // The clock moves them by itself, without a new layout in each frame.
    for (const canvas of ['', 'o-render="canvas"']) {
      await show(`${line} ${canvas} o-travel o-period="1s"`);
      const run = await page.evaluate(async () => {
        const mark = document.querySelector('.satellite'), { x } = Orbit.position(mark), read = window.getComputedStyle, search = document.querySelectorAll;
        let work = 0;
        window.getComputedStyle = (...args) => { work++; return read(...args); };
        document.querySelectorAll = function (selector) { work++; return search.call(this, selector); };
        for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame);
        window.getComputedStyle = read;
        delete document.querySelectorAll;
        return [work, Math.abs(Orbit.position(mark).x - x) > 1];
      });
      assert.deepEqual(run, [0, true], canvas || 'HTML');
    }

    // A trail is behind its mark, as long as it says and no longer than the way it has come.
    const trail = async (lane, marks) => {
      await show(`o-render="canvas" style="--o-trail:100px;--o-trail-width:4px" ${lane}`, marks ?? `<i class="satellite"${lane.includes('o-layout') ? ' o-at="0"' : ''}></i>`);
    };
    // How much light there is on the canvas at x, y from the center.
    const light = (x, y) => page.evaluate(([x, y]) => {
      const canvas = document.querySelector('canvas'), scale = canvas.width / canvas.clientWidth;
      return canvas.getContext('2d').getImageData(Math.round(canvas.width / 2 + x * scale), Math.round(canvas.height / 2 + y * scale), 1, 1).data[3];
    }, [x, y]);
    await trail(`${line} o-travel o-sync="lead"`);
    assert.equal(await light(-150, 0), 0, 'nothing behind a mark that has not moved');
    await set({ 'o-progress': .125 }, '#lead');
    assert(await light(-150, 0) > 250 && await light(-190, 0) > 80, 'as far as it has come');
    await set({ 'o-progress': .75 }, '#lead');
    const behind = [await light(80, 0), await light(50, 0), await light(20, 0), await light(-10, 0)];
    assert(behind[0] > behind[1] && behind[1] > behind[2] && behind[2] > 0 && behind[3] === 0, `it fades away behind: ${behind}`);
    assert.equal(await light(120, 0), 0, 'nothing ahead');
    await set({ 'o-direction': 'ccw' });
    assert(await light(-80, 0) > 100 && await light(-120, 0) === 0, 'on the other side when it goes back');
    // The way on from the end of an open lane is its start.
    await set({ 'o-direction': null, 'o-ratio': '1.1' });
    await set({ 'o-progress': 1 }, '#lead');
    assert(await light(-180, 0) > 100 && await light(180, 0) > 0, 'over the end');
    // Around the center on a ring that turns, also on an ellipse.
    await trail('o-sync="lead"', undefined);
    await set({ 'o-progress': .25 }, '#lead');
    assert(await light(200 * Math.sin(1.4), -200 * Math.cos(1.4)) > 80, 'a ring that turns leaves an arc');
    assert.equal(await light(200 * Math.sin(1.75), -200 * Math.cos(1.75)), 0);
    // As faint as its ring.
    await page.evaluate(async () => { document.getElementById('lane').style.opacity = '.4'; await Orbit.ready(); });
    near(await light(200 * Math.sin(1.52), -200 * Math.cos(1.52)), 82, 22, 'a trail on a faded ring');
    // Zoomed in, a trail and its width grow with the mark.
    await trail(`${line} o-travel o-sync="lead"`);
    await page.evaluate(async () => { const box = document.querySelector('.bigbang'); box.setAttribute('o-camera', 'none'); box.setAttribute('o-zoom', '2'); await Orbit.ready(); });
    await set({ 'o-progress': .5 }, '#lead');
    assert(await light(-140, 0) > 0 && await light(-60, 3) > 100, 'twice as long and as wide');

    // The camera looks at a mark that travels inside a painted system, in the frame that it moves.
    await page.goto('about:blank');
    await page.setContent(`<!doctype html><div class="bigbang" id="sky" style="width:400px" o-camera="none" o-look="moon"><div class="gravity-spot">
      <div class="orbit-2" id="lead" o-period="8s" o-paused></div>
      <div class="orbit-8" o-render="canvas" o-sync="lead"><div class="satellite" style="width:100px;height:100px"><div class="gravity-spot">
        <div class="orbit-12" o-layout="path" o-path="M0 0H100V100" o-travel o-sync="lead" o-ratio="2"><i class="satellite" id="moon"></i></div></div></div></div></div></div>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const gaps = await page.evaluate(async () => {
      const box = document.getElementById('sky'), gaps = [];
      for (const progress of [0, .1, .3, .45, .7]) {
        document.getElementById('lead').setAttribute('o-progress', progress);
        await Orbit.ready();
        const { panX, panY } = box[Symbol.for('zumer.orbit.camera.v1')].state;
        // The satellite is 8/12 of the way out, and turns with its ring. The moon goes along a corner, 50px to each side of it.
        const turn = progress * 2 * Math.PI, along = progress * 2 % 1 * 2;
        const [u, v] = [Math.min(1, along) * 100 - 50, Math.max(0, along - 1) * 100 - 50], y = v - 200 * 8 / 12;
        gaps.push(Math.hypot(panX * 200 - (u * Math.cos(turn) - y * Math.sin(turn)), panY * 200 - (u * Math.sin(turn) + y * Math.cos(turn))));
      }
      return Math.max(...gaps);
    });
    near(gaps, 0, .05, `${name}, the camera looks at a moon`);

    assert.deepEqual(errors, []);
    assert.deepEqual(warnings, []);
    console.log(`travel and trails: passed in ${name}`);
  } finally {
    await browser.close();
  }
}
