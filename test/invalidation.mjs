import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

// What each kind of change draws again. A change redraws the part of the
// page it reaches, once, and a page that changes things Orbit does not read
// costs nothing.
const css = await readFile(new URL('../dist/orbit.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.js', import.meta.url), 'utf8');
const browsers = (process.env.BROWSERS || 'chromium').split(',').map(name => name.trim());

const fixture = `
  <div id="wrap" style="width:500px;height:320px">
    <div class="bigbang" id="view" style="width:300px;height:300px" o-camera>
      <div class="gravity-spot" id="spot">
        <div class="orbit-2" id="r1"><o-arc id="a1"></o-arc><o-arc id="a2"></o-arc><o-arc id="a3"></o-arc></div>
        <div class="orbit-3" id="r2"><o-arc id="b1" value="10"></o-arc><o-arc id="b2" value="20"></o-arc></div>
        <div class="orbit-4" id="r3"><o-progress id="p1" value="40"></o-progress></div>
      </div>
    </div>
  </div>
  <div class="bigbang" id="other" style="width:200px;height:200px">
    <div class="gravity-spot" id="spot2" style="--o-range: 180deg">
      <div class="orbit-2" id="r9"><o-arc id="z1"></o-arc><o-arc id="z2"></o-arc></div>
    </div>
  </div>
  <div class="bigbang" id="late" style="width:200px;height:200px" hidden>
    <div class="gravity-spot"><div class="orbit-2"><o-arc id="h1"></o-arc></div></div>
  </div>
  <input type="range" id="yaw" min="-180" max="180" value="0" o-bind="view:o-yaw">
  <nav o-layout="orbit" id="menu" style="width:300px;height:300px">
    <div o-layout="sphere" o-period="4s" id="scene" style="width:80px;height:80px"><i></i><i></i><i></i><i></i></div>
    <button id="one">One</button><button id="two">Two</button><button id="three">Three</button>
  </nav>
  <div id="grid">${'<i style="display:inline-block;width:2px;height:2px"></i>'.repeat(200)}</div>
`;
const all = ['a1', 'a2', 'a3', 'b1', 'b2', 'h1', 'p1', 'z1', 'z2'];

for (const name of browsers) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<!doctype html><html><head><title>Start</title><style>${css}</style></head><body>${fixture}</body></html>`);
    await page.evaluate(() => {
      window.drawn = [];
      document.addEventListener('o-rendered', event => drawn.push(event.target.id));
      window.frames = async (count = 2) => {
        for (let i = 0; i < count; i++) await new Promise(resolve => requestAnimationFrame(resolve));
      };
      // The elements one change draws, in order of their IDs.
      window.change = async work => {
        await Orbit.ready();
        await frames();
        drawn.length = 0;
        await work();
        await Orbit.ready();
        await frames();
        return [...drawn].sort();
      };
      // The angle an arc is drawn with, from the two ends of its text line
      // (half a degree inside each end of the band).
      window.angle = id => {
        const line = document.getElementById(id).shadowRoot.querySelector('#orbitPath').getAttribute('d');
        const points = line.match(/-?\d*\.?\d+(?:e-?\d+)?/g).map(Number);
        const turn = (x, y) => Math.atan2(y - 50, x - 50) * 180 / Math.PI;
        const span = turn(...points.slice(-2)) - turn(points[0], points[1]);
        return Math.round(((span % 360) + 360) % 360 + 1);
      };
      window.path = id => document.getElementById(id).shadowRoot.querySelector('#orbitShape').getAttribute('d');
    });
    await page.addScriptTag({ content: js });
    await page.evaluate(async () => { await Orbit.ready(); await frames(3); await Orbit.ready(); });
    const change = work => page.evaluate(`change(${work})`);

    // Loading draws each element once. The first size the browser reports
    // for a new element is the one it was drawn at.
    assert.deepEqual(await page.evaluate(() => [...drawn].sort()), all, 'each arc and progress is drawn once when the page loads');

    // The head of a page changes all the time: a title, a meta, a script.
    assert.deepEqual(await change(`() => {
      document.title = 'Tick';
      document.head.append(document.createElement('meta'), document.createElement('script'));
    }`), [], 'a title, a meta or a script in the head draws nothing');
    // Its stylesheets do change the drawing.
    assert.deepEqual(await change(`() => {
      const style = document.createElement('style');
      style.id = 'rules';
      style.textContent = '#r1 { --o-range: 180deg; }';
      document.head.append(style);
    }`), all, 'a new stylesheet draws the page again');
    assert.equal(await page.evaluate(() => angle('a1')), 60, 'with its rules');
    await change(`() => { document.getElementById('rules').textContent = '#r1 { --o-range: 90deg; }'; }`);
    assert.equal(await page.evaluate(() => angle('a1')), 30, 'new text in a stylesheet is followed');
    await change(`() => { document.getElementById('rules').media = 'not all'; }`);
    assert.equal(await page.evaluate(() => angle('a1')), 120, 'and so is switching it off with media');
    await change(`() => { document.getElementById('rules').remove(); }`);

    // A class reaches the element and what is inside it.
    assert.deepEqual(await change(`() => { r1.classList.add('is-active'); }`), ['a1', 'a2', 'a3'], 'a state class on a ring draws that ring');
    assert.deepEqual(await change(`() => { view.classList.add('is-open'); }`), ['a1', 'a2', 'a3', 'b1', 'b2', 'p1'], 'a class on a universe draws that universe');
    assert.deepEqual(await change(`() => { document.body.classList.add('dark'); }`), all, 'a class on the body draws everything in it');

    // Adding and removing elements.
    assert.deepEqual(await change(`() => {
      const arc = document.createElement('o-arc');
      arc.id = 'b3';
      arc.setAttribute('value', '5');
      r2.append(arc);
    }`), ['b1', 'b2', 'b3'], 'a new arc draws its ring, each arc once');
    assert.deepEqual(await change(`() => { b3.remove(); }`), ['b1', 'b2'], 'removing it draws what stays in the ring');
    assert.deepEqual(await change(`() => {
      const button = document.createElement('button');
      button.id = 'flat';
      button.setAttribute('o-bind', 'view:o-pitch');
      button.value = '30';
      document.body.append(button);
    }`), [], 'a new control draws nothing');
    await page.locator('#flat').click();
    assert.equal(await page.evaluate(() => Orbit.ready().then(() => view.style.getPropertyValue('--o-pitch'))), '30deg', 'and it works');
    assert.deepEqual(await change(`() => {
      const ring = document.createElement('div');
      ring.className = 'orbit-5';
      ring.id = 'r5';
      ring.innerHTML = '<o-arc id="e1"></o-arc>';
      spot.append(ring);
    }`), ['e1'], 'a new ring draws its own arcs');
    assert.deepEqual(await change(`() => { r5.remove(); }`), [], 'and takes them with it');
    // A ring that moves is drawn where it lands: this system is half a turn.
    assert.deepEqual(await change(`() => { spot2.append(r1); }`), ['a1', 'a2', 'a3'], 'a ring that moves to another system is drawn again');
    assert.equal(await page.evaluate(() => angle('a1')), 60, 'with what it inherits there');
    await change(`() => { spot.prepend(r1); }`);
    assert.equal(await page.evaluate(() => angle('a1')), 120, 'and back');

    // The camera changes the projection, not the drawing.
    assert.deepEqual(await change(`() => { view.setAttribute('o-yaw', '25'); }`), [], 'a camera attribute draws nothing');
    assert.equal(await page.evaluate(() => view.style.getPropertyValue('--o-yaw')), '25deg', 'and turns the camera');
    assert.deepEqual(await change(`() => {
      yaw.value = '40';
      yaw.dispatchEvent(new Event('input', { bubbles: true }));
    }`), [], 'nor does a control bound to the camera');
    assert.equal(await page.evaluate(() => view.style.getPropertyValue('--o-yaw')), '40deg', 'which turns it too');
    assert.deepEqual(await change(`() => { view.removeAttribute('o-yaw'); }`), [], 'removing the attribute draws nothing');
    assert.equal(await page.evaluate(() => view.style.getPropertyValue('--o-yaw')), '0deg', 'and brings the authored view back');

    // Orbit.refresh(element) is for that element.
    assert.deepEqual(await change(`() => { Orbit.refresh(r1); }`), ['a1', 'a2', 'a3'], 'Orbit.refresh(ring) draws that ring');
    assert.deepEqual(await change(`() => { Orbit.refresh(view); }`), ['a1', 'a2', 'a3', 'b1', 'b2', 'p1'], 'Orbit.refresh(universe) draws that universe');
    assert.deepEqual(await change(`() => { Orbit.refresh(); }`), all, 'Orbit.refresh() draws the page');
    // A change made just before is part of the same drawing, wherever it is.
    const early = await page.evaluate(() => {
      const before = path('b1');
      b1.setAttribute('value', '50');
      Orbit.refresh(r1);
      return { before, after: path('b1') };
    });
    assert.notEqual(early.after, early.before, 'Orbit.refresh() also draws the changes the page has just made elsewhere');
    await page.evaluate(() => b1.setAttribute('value', '10'));

    // Inline styles: Orbit reads --o-* and the font. The rest is the page's.
    assert.deepEqual(await change(`() => {
      for (const item of grid.children) item.style.transform = 'translate(1px, 0)';
      view.style.transform = 'translateX(1px)';
      a1.style.opacity = '.5';
    }`), [], 'a transform or an opacity draws nothing');
    assert.deepEqual(await change(`() => { r2.style.setProperty('--o-range', '120deg'); }`), ['b1', 'b2'], 'an inline --o-range draws its ring');
    await change(`() => { r2.style.removeProperty('--o-range'); }`);
    // The stylesheet paints a color. The band takes it with no new drawing.
    const colors = `[[a1, '--o-fill'], [r2, '--o-stroke'], [p1, '--o-back-fill'], [spot2, '--o-color'], [view, '--o-back-stroke']]`;
    assert.deepEqual(await change(`() => { for (const [element, name] of ${colors}) element.style.setProperty(name, 'rgb(255, 0, 0)'); }`), [],
      'an inline color draws nothing');
    // The default theme eases the color in.
    await page.waitForFunction(() => getComputedStyle(a1.shadowRoot.querySelector('#orbitShape')).fill === 'rgb(255, 0, 0)', null, { timeout: 5000 })
      .catch(() => assert.fail('the band shows the new color'));
    assert.deepEqual(await change(`() => { a1.style.setProperty('--o-stroke-width', '4'); }`), ['a1', 'a2', 'a3'],
      'the width of an outline changes the band, so it draws its ring');
    await change(`() => {
      for (const [element, name] of ${colors}) element.style.removeProperty(name);
      a1.style.removeProperty('--o-stroke-width');
    }`);

    // A size report is a change only when the size is new.
    const shown = await change(`() => { late.hidden = false; }`);
    assert.deepEqual(shown, ['h1'], 'an element that gets its first size is drawn');
    assert(await page.evaluate(() => path('h1').length > 20), 'at that size');
    const resized = await page.evaluate(async () => {
      const before = path('z1');
      const ids = await change(() => { other.style.width = other.style.height = '260px'; });
      return { ids, changed: path('z1') !== before };
    });
    assert.deepEqual(resized, { ids: ['z1', 'z2'], changed: true }, 'a universe that changes size draws its arcs at the new size');

    // An orbit container packs its items again when one of them changes, but
    // not for what Orbit writes on them: the clock of a scene, a camera.
    const idle = await page.evaluate(async () => {
      await Orbit.ready();
      await frames();
      const real = window.getComputedStyle;
      let reads = 0;
      window.getComputedStyle = function (...args) { reads++; return real.apply(this, args); };
      const start = scene.style.getPropertyValue('--o-layout-time');
      await new Promise(resolve => setTimeout(resolve, 400));
      window.getComputedStyle = real;
      return { reads, moved: scene.style.getPropertyValue('--o-layout-time') !== start };
    });
    assert(idle.moved, 'the scene inside the container is turning');
    assert.equal(idle.reads, 0, 'and the container is not packed again on every frame');
    const packed = await page.evaluate(async () => {
      // The margin box of an item is centered on its point.
      const before = two.style.getPropertyValue('--o-layout-fit-cx');
      two.style.marginLeft = '60px';
      await Orbit.ready();
      await frames();
      const after = two.style.getPropertyValue('--o-layout-fit-cx');
      two.style.marginLeft = '';
      return { before, after };
    });
    assert.notEqual(packed.after, packed.before, 'a margin on an item still packs the container again');

    // Orbit.resize() draws when the scale changes, not on every report.
    const scaled = await page.evaluate(async () => {
      spot.style.setProperty('--o-force', '200px');
      const stop = Orbit.resize(wrap);
      const ratio = spot.style.getPropertyValue('--o-force-ratio');
      const taller = await change(() => { wrap.style.height = '360px'; });
      const wider = await change(() => { wrap.style.width = '600px'; });
      stop();
      return { ratio, taller, wider: wider.length, next: spot.style.getPropertyValue('--o-force-ratio') };
    });
    assert.equal(scaled.ratio, '1', 'Orbit.resize() scales a fixed system with its container');
    assert.deepEqual(scaled.taller, [], 'a container that only grows taller draws nothing');
    assert(scaled.wider >= 6 && scaled.next === '1.2', 'a wider one scales and draws the system');

    // What a clock writes on its lane on every frame is no loss to recover
    // from: it starts no search for rings and draws nothing. A lane that
    // something outside strips of its marks is found again, once.
    const searches = await page.evaluate(async () => {
      const search = document.querySelectorAll;
      let rings = 0;
      document.querySelectorAll = function (selector) {
        if (selector === '.gravity-spot > *') rings++;
        return search.call(this, selector);
      };
      await Orbit.ready();
      await frames(8);
      const ticking = [rings, scene.style.getPropertyValue('--o-layout-time') !== ''];
      r1.removeAttribute('data-orbit-ring');
      r1.setAttribute('style', '');
      await Orbit.ready();
      await frames(4);
      delete document.querySelectorAll;
      return { ticking, stripped: rings, marked: r1.hasAttribute('data-orbit-ring') && r1.style.getPropertyValue('--o-layout-number') !== '' };
    });
    assert.deepEqual(searches, { ticking: [0, true], stripped: 1, marked: true });
    await page.close();

    // A page with nothing of Orbit's in it is not watched for styles or text.
    const quiet = await browser.newPage();
    quiet.on('pageerror', error => errors.push(error.message));
    await quiet.setContent(`<!doctype html><html><head><style>${css}</style></head><body><div id="grid">${'<i>·</i>'.repeat(50)}</div><div id="place"></div></body></html>`);
    await quiet.evaluate(() => {
      // Count what reaches Orbit's observers.
      window.seen = 0;
      const Real = window.MutationObserver;
      window.MutationObserver = class extends Real {
        constructor(callback) { super((records, observer) => { seen += records.length; callback(records, observer); }); }
      };
      window.frames = async (count = 2) => {
        for (let i = 0; i < count; i++) await new Promise(resolve => requestAnimationFrame(resolve));
      };
      window.busy = async () => {
        await Orbit.ready();
        await frames();
        seen = 0;
        for (const item of grid.children) {
          item.style.transform = 'translate(2px, 0)';
          item.firstChild.data += '·';
          item.title = 'moved';
        }
        await frames();
        return seen;
      };
    });
    await quiet.addScriptTag({ content: js });
    assert.equal(await quiet.evaluate(() => busy()), 0, 'a page without Orbit elements pays nothing for its own styles, attributes and text');
    const woke = await quiet.evaluate(async () => {
      place.innerHTML = '<div class="bigbang" style="width:200px;height:200px"><div class="gravity-spot"><div class="orbit-2" id="ring"><o-arc id="arc"></o-arc></div></div></div>';
      await Orbit.ready();
      await frames();
      const drawn = arc.shadowRoot.querySelector('#orbitShape').getAttribute('d').length > 20;
      ring.style.setProperty('--o-range', '180deg');
      await Orbit.ready();
      await frames();
      // Half a turn ends at the bottom of the ring.
      const [x, y] = arc.shadowRoot.querySelector('#orbitPath').getAttribute('d').match(/-?\d*\.?\d+/g).slice(-2).map(Number);
      return { drawn, half: Math.abs(x - 50) < 1 && y > 99, seen: await busy() };
    });
    assert(woke.drawn, 'the first Orbit element on such a page is drawn');
    assert.equal(woke.half, true, 'and from then on its inline properties are followed');
    assert(woke.seen > 0, 'while the page is watched in full');
    const asleep = await quiet.evaluate(async () => {
      place.replaceChildren();
      await Orbit.ready();
      await frames();
      return busy();
    });
    assert.equal(asleep, 0, 'once the last Orbit element is gone the page costs nothing again');
    await quiet.close();

    assert.deepEqual(errors, [], `${name} has no browser errors`);
    console.log(`${name}: one draw per change, scoped refresh, stylesheets, camera, size reports, containers and idle pages passed`);
  } finally { await browser.close(); }
}
