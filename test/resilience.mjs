import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.js', import.meta.url), 'utf8');
const browsers = (process.env.BROWSERS || 'chromium').split(',').map(name => name.trim());

const fixture = `
  <div class="bigbang" id="big" style="width:400px;height:400px">
    <div class="gravity-spot" id="spot">
      <div class="orbit-4" id="ring" style="border:0">
        <div class="satellite chip" id="s1"><div class="capsule" id="capsule">1</div></div>
        <div class="satellite" id="s2"></div>
        <div class="satellite" id="s3"></div>
        <div class="satellite" id="s4"></div>
      </div>
      <div class="orbit-3" id="stack">
        <o-arc id="a1" value="20"></o-arc>
        <o-arc id="a2" value="30"></o-arc>
        <o-arc id="a3" value="10"></o-arc>
        <o-progress id="progress" value="25"></o-progress>
      </div>
      <div class="orbit-2" id="slots">
        <o-arc id="p1"></o-arc>
        <o-arc id="p2"></o-arc>
        <o-arc id="p3"></o-arc>
      </div>
      <div class="orbit-5" id="lines"><div class="vector" id="vector"></div><div class="side" id="side"></div></div>
      <div class="orbit-6" id="spiral" o-layout="spiral">
        <i class="satellite" id="m1"></i><i class="satellite" id="m2"></i><i class="satellite" id="m3"></i><i class="satellite" id="m4"></i>
      </div>
    </div>
  </div>
  <nav o-layout="orbit" id="menu" style="width:300px;height:300px"><button id="b1">One</button><button id="b2">Two</button><button id="b3">Three</button></nav>
  <ul o-layout="flex" id="flex"><li>One</li></ul>
  <ul o-layout="grid" id="grid"><li>One</li></ul>
  <div o-layout="sphere" id="scene" style="width:200px;height:200px"><i id="d1"></i><i id="d2"></i><i id="d3"></i></div>
`;

// Where each element sits on its ring, in degrees clockwise from the top.
function install() {
  const center = element => {
    const box = element.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  };
  window.bearings = (ring, selector) => [...document.querySelectorAll(`${ring} > ${selector}`)]
    .filter(element => element.getClientRects().length)
    .map(element => {
      const origin = center(element.parentElement), own = center(element);
      return Math.round((Math.atan2(own.x - origin.x, origin.y - own.y) * 180 / Math.PI + 360) % 360) % 360;
    });
  window.starts = ring => [...document.querySelectorAll(`${ring} > o-arc`)]
    .filter(arc => arc.getClientRects().length)
    .map(arc => Math.round(parseFloat(getComputedStyle(arc).rotate) || 0));
  window.shown = selector => getComputedStyle(document.querySelector(selector)).display !== 'none';
}

for (const name of browsers) {
  assert(playwright[name], `Unknown browser: ${name}`);
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<!doctype html><html><head></head><body>${fixture}</body></html>`);
    await page.addStyleTag({ content: css });
    // A page's own display rule on a satellite must not defeat hidden.
    await page.addStyleTag({ content: '.chip { display: grid; } .shown[hidden] { display: block; }' });
    await page.addScriptTag({ content: js });
    await page.evaluate(install);
    const ready = () => page.evaluate(() => Orbit.ready());
    const set = (selector, value) => page.evaluate(([selector, value]) => {
      const element = document.querySelector(selector);
      if (value === null) element.removeAttribute('hidden');
      else element.setAttribute('hidden', value);
    }, [selector, value]);
    await ready();

    // hidden hides every box Orbit styles.
    const boxes = ['#big', '#spot', '#ring', '#s1', '#capsule', '#vector', '#side', '#a1', '#progress', '#menu', '#flex', '#grid', '#scene'];
    for (const selector of boxes) {
      assert.equal(await page.evaluate(selector => shown(selector), selector), true, `${selector} shows at first`);
      await set(selector, '');
      assert.equal(await page.evaluate(selector => shown(selector), selector), false, `${selector} hides with hidden`);
      await set(selector, 'until-found');
      assert.equal(await page.evaluate(selector => shown(selector), selector), true, `${selector} keeps its box with hidden="until-found"`);
      await set(selector, null);
    }
    await page.evaluate(() => { s1.setAttribute('hidden', ''); s1.classList.add('shown'); });
    assert.equal(await page.evaluate(() => shown('#s1')), true, 'a page can still show a hidden element with its own [hidden] rule');
    await page.evaluate(() => { s1.removeAttribute('hidden'); s1.classList.remove('shown'); });
    await ready();

    // A hidden child gives its slot to its siblings, and takes it back.
    assert.deepEqual(await page.evaluate(() => bearings('#ring', '.satellite')), [0, 90, 180, 270]);
    await set('#s2', '');
    await ready();
    assert.deepEqual(await page.evaluate(() => bearings('#ring', '.satellite')), [0, 120, 240], 'three satellites share the ring while one is hidden');
    await set('#s2', 'until-found');
    await ready();
    assert.deepEqual(await page.evaluate(() => bearings('#ring', '.satellite')), [0, 90, 180, 270], 'hidden="until-found" keeps its slot');
    await set('#s2', null);
    await ready();
    assert.deepEqual(await page.evaluate(() => bearings('#ring', '.satellite')), [0, 90, 180, 270], 'the slot comes back');

    // Arcs with a value follow each other: a hidden one leaves no hole.
    assert.deepEqual(await page.evaluate(() => starts('#stack')), [0, 72, 180]);
    await set('#a2', '');
    await ready();
    assert.deepEqual(await page.evaluate(() => starts('#stack')), [0, 72], 'the next arc starts where the hidden one would');
    await set('#a2', null);
    await ready();
    assert.deepEqual(await page.evaluate(() => starts('#stack')), [0, 72, 180]);
    // Plain arcs share the ring in equal slots.
    assert.deepEqual(await page.evaluate(() => starts('#slots')), [0, 120, 240]);
    await set('#p2', '');
    await ready();
    assert.deepEqual(await page.evaluate(() => starts('#slots')), [0, 180], 'two plain arcs share the ring while one is hidden');
    assert.equal(await page.evaluate(() => Math.round(p1.shadowRoot.querySelector('#orbitShape').getTotalLength()) >
      Math.round(a1.shadowRoot.querySelector('#orbitShape').getTotalLength())), true);
    await set('#p2', null);
    await ready();

    // Points of a curve and of a scene, and the items of a plain container.
    const spiral = () => page.evaluate(() => [...document.querySelectorAll('#spiral > .satellite')]
      .map(mark => mark.style.getPropertyValue('--o-path-angle')));
    const whole = await spiral();
    assert.equal(whole.filter(Boolean).length, 4);
    await set('#m2', '');
    await ready();
    const fewer = await spiral();
    assert.deepEqual([!!fewer[0], fewer[1], !!fewer[2], !!fewer[3]], [true, '', true, true], 'a hidden satellite takes no point of the curve');
    assert.notEqual(fewer[2], whole[2], 'the points that show share the whole curve');
    await set('#m2', null);
    await set('#d2', '');
    await set('#b2', '');
    await ready();
    assert.equal(await page.evaluate(() => document.querySelectorAll('#scene > [data-orbit-point]').length), 2, 'a hidden child takes no point of a scene');
    assert.deepEqual(await page.evaluate(() => bearings('#menu', 'button')), [0, 180], 'a hidden item takes no place on a plain container');
    await set('#d2', 'until-found');
    await ready();
    assert.equal(await page.evaluate(() => document.querySelectorAll('#scene > [data-orbit-point]').length), 3, 'hidden="until-found" keeps its point of a scene');
    await set('#d2', null);
    await set('#b2', null);
    await ready();
    assert.deepEqual(errors, [], 'no errors while hiding and showing');

    // What a ring writes on a child goes when the child is hidden or leaves,
    // and when the ring is no longer one.
    const slot = selector => page.evaluate(selector => {
      const style = document.querySelector(selector).style;
      return ['--o-layout-index', '--o-index', '--o-count', '--o-fraction'].map(name => style.getPropertyValue(name)).join(' ');
    }, selector);
    assert.equal(await slot('#s3'), '2 2 4 0.6666666666666666');
    await set('#s3', '');
    await ready();
    assert.equal(await slot('#s3'), '   ', 'a hidden child keeps nothing of its slot');
    await set('#s3', null);
    await page.evaluate(() => { document.body.append(s4); lines.append(s2); });
    await ready();
    assert.equal(await slot('#s4'), '   ', 'a child that leaves its ring keeps nothing of its slot');
    assert.equal(await slot('#s2'), '0 0 1 0', 'a child that moves to another ring takes a slot there');
    await page.evaluate(() => { ring.append(s2, s4); ring.className = 'former'; });
    await ready();
    assert.deepEqual(await Promise.all(['#s1', '#s2', '#s3', '#s4'].map(slot)), ['   ', '   ', '   ', '   '],
      'the children of a former ring keep nothing of their slots');
    await page.evaluate(() => { ring.className = 'orbit-4'; });
    await ready();
    assert.deepEqual(await page.evaluate(() => bearings('#ring', '.satellite')), [0, 90, 180, 270]);

    // What an arc or a progress band writes for its place on a ring goes with
    // the ring too, and neither writes on a parent that is not one.
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend',
      '<div class="bigbang" style="width:200px"><div class="gravity-spot"><div class="orbit-6" id="owned">' +
      '<o-arc id="owned-arc" value="20"></o-arc><o-progress id="owned-bar" value="30"></o-progress></div></div></div><div id="bystander"></div>'));
    await ready();
    const written = () => page.evaluate(() => ({
      ring: owned.style.getPropertyValue('--o-value-angle'),
      arc: ['--o-arc-start', '--o_stack'].map(name => document.getElementById('owned-arc').style.getPropertyValue(name)).join(' '),
      bystander: bystander.getAttribute('style'),
    }));
    const placed = { ring: '108deg', arc: '0deg 72', bystander: null };
    const nothing = { ring: '', arc: ' ', bystander: null };
    assert.deepEqual(await written(), placed);
    await page.evaluate(() => { owned.className = 'former'; });
    await ready();
    assert.deepEqual(await written(), nothing, 'a former ring and its arcs keep nothing of their places on it');
    await page.evaluate(() => { owned.className = 'orbit-6'; });
    await ready();
    assert.deepEqual(await written(), placed, 'they are written again when the ring is back');
    await page.evaluate(() => bystander.append(document.getElementById('owned-arc'), document.getElementById('owned-bar')));
    await ready();
    assert.deepEqual(await written(), nothing, 'an arc and a progress band write nothing outside a ring');
    assert.deepEqual(errors, [], 'no errors while a ring comes and goes');

    // One element that fails to draw leaves the rest of the page drawn, and
    // the batch ends: Orbit.ready() resolves.
    const failed = await page.evaluate(async () => {
      const length = arc => Math.round(arc.shadowRoot.querySelector('#orbitShape').getTotalLength());
      const before = length(a3);
      a2.update = () => { throw new Error('This arc cannot draw'); };
      a3.setAttribute('value', '40');
      const settled = await Promise.race([Orbit.ready().then(() => 'ready'), new Promise(resolve => setTimeout(resolve, 2000, 'pending'))]);
      const drawn = length(a3) > before;
      let thrown = false;
      try { Orbit.refresh(); } catch (error) { thrown = true; }
      delete a2.update;
      a2.setAttribute('value', '10');
      await Orbit.ready();
      return { settled, drawn, thrown, after: starts('#stack') };
    });
    assert.equal(failed.settled, 'ready', 'Orbit.ready() resolves after an element fails to draw');
    assert.equal(failed.drawn, true, 'the other arcs of the ring are drawn');
    assert.equal(failed.thrown, false, 'Orbit.refresh() draws what it can');
    assert.deepEqual(failed.after, [0, 72, 108], 'the next change draws the ring again');
    assert.equal(errors.length >= 2 && errors.every(message => message.includes('This arc cannot draw')), true,
      `the failure is reported like an uncaught error (${JSON.stringify(errors)})`);
    await page.close();

    // A morph (htmx, Turbo, LiveView, Livewire) sets the live DOM back to the
    // HTML of the server: every element stays, without the attributes and the
    // inline styles Orbit wrote on it, and without the copies of a repeat.
    // The next frame gives them all back, and nothing moves.
    const morphed = await browser.newPage({ viewport: { width: 900, height: 1200 } });
    morphed.on('pageerror', error => errors.push(error.message));
    await morphed.setContent(`<!doctype html><html><head><style>${css}</style><style>body { margin: 0 }</style></head><body><div id="app">
      <div class="bigbang" id="sky" style="width:320px;height:320px">
        <div class="gravity-spot">
          <div class="orbit-3" id="ring" style="border:0"><div class="satellite" id="s1"></div><div class="satellite" o-repeat="3"></div></div>
          <div class="orbit-5" id="held" o-period="8s" o-phase="45deg" o-paused><div class="satellite" id="h1"></div></div>
          <div class="orbit-7" id="turning" o-period="2s"><div class="satellite" id="t1"></div></div>
          <div class="orbit-9" id="field" o-layout="force"><div class="satellite" id="f1"></div><div class="satellite" id="f2"></div><div class="satellite" id="f3"></div></div>
          <div class="orbit-11" id="band"><o-arc id="arc1" value="30"></o-arc><o-arc id="arc2" value="20"></o-arc></div>
          <div class="orbit-12" id="dial"><o-progress id="bar" value="40"></o-progress><div class="satellite at-value" id="knob"></div></div>
          <span id="wire" o-link="s1 h1"></span>
        </div>
      </div>
      <nav o-layout="orbit" id="menu" style="width:300px;height:300px"><button id="b1">One</button><button id="b2">Two</button><button id="b3">Three</button></nav>
      <div o-layout="sphere" id="cloud" style="width:200px;height:200px"><i id="d1"></i><i id="d2"></i><i id="d3"></i></div>
    </div></body></html>`);
    await morphed.evaluate(() => {
      // The HTML of the server: each element with the attributes it came with.
      window.authored = new Map([...document.querySelectorAll('#app *')].map(element =>
        [element, element.getAttributeNames().map(name => [name, element.getAttribute(name)])]));
      window.morph = () => {
        for (const element of [...document.querySelectorAll('#app *')]) {
          const attributes = authored.get(element);
          if (!attributes) { element.remove(); continue; }
          for (const name of element.getAttributeNames()) if (!attributes.some(([own]) => own === name)) element.removeAttribute(name);
          for (const [name, value] of attributes) if (element.getAttribute(name) !== value) element.setAttribute(name, value);
        }
      };
      const place = element => {
        const box = element.getBoundingClientRect();
        return `${Math.round(box.left + box.width / 2)},${Math.round(box.top + box.height / 2)}`;
      };
      // Where everything is, but the lane that is turning.
      window.places = () => Object.fromEntries([...document.querySelectorAll('#app .satellite, #app button, #app i, #app o-arc, #wire')]
        .filter(element => element.id !== 't1').map((element, index) => [element.id || 'copy' + index, place(element) +
          (element.localName === 'o-arc' ? ' ' + getComputedStyle(element).rotate : '') + (element.id === 'wire' ? ' ' + Math.round(element.getBoundingClientRect().width) : '')]));
      window.marks = () => [ring, held, turning, field, band, dial].every(lane => lane.hasAttribute('data-orbit-ring') && lane.style.getPropertyValue('--o-layout-number')) &&
        menu.hasAttribute('data-orbit-flow') && cloud.hasAttribute('data-orbit-scene');
      window.turn = () => place(t1);
    });
    await morphed.addScriptTag({ content: js });
    // The force layout comes to rest before the places are compared.
    await morphed.evaluate(() => Orbit.ready());
    await morphed.waitForTimeout(1500);
    const before = await morphed.evaluate(() => ({ places: places(), marks: marks(), copies: document.querySelectorAll('#ring > .satellite').length }));
    assert.equal(before.marks, true);
    assert.equal(before.copies, 4, 'one satellite and three of a repeat');
    const after = await morphed.evaluate(async () => {
      morph();
      const bare = { marks: marks(), copies: document.querySelectorAll('#ring > .satellite').length, style: held.getAttribute('style') };
      await Orbit.ready();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Orbit.ready();
      const from = turn();
      await new Promise(resolve => setTimeout(resolve, 300));
      return { bare, places: places(), marks: marks(), copies: document.querySelectorAll('#ring > .satellite').length, moved: turn() !== from };
    });
    assert.deepEqual(after.bare, { marks: false, copies: 2, style: null }, 'the morph takes away what Orbit wrote');
    assert.equal(after.marks, true, 'rings, the container and the scene are marked again');
    assert.equal(after.copies, 4, 'the repeat has its copies again');
    assert.deepEqual(after.places, before.places, 'everything is where it was: slots, the paused clock, forces, arcs, the knob, the line, items and points');
    assert.equal(after.moved, true, 'the lane that was turning still turns');
    assert.deepEqual(errors.filter(message => !message.includes('This arc cannot draw')), []);
    await morphed.close();

    // Without the runtime the stylesheet counts the children that show.
    const still = await browser.newPage({ viewport: { width: 900, height: 900 } });
    await still.setContent(`<!doctype html><html><head></head><body>
      <div class="bigbang" style="width:400px;height:400px"><div class="gravity-spot">
        <div class="orbit-4" id="ring" style="border:0">
          <div class="satellite"></div><div class="satellite" hidden></div><div class="satellite"></div><div class="satellite"></div>
        </div>
        <div class="orbit-2" id="slots"><o-arc></o-arc><o-arc hidden></o-arc><o-arc></o-arc></div>
      </div></div></body></html>`);
    await still.addStyleTag({ content: css });
    await still.evaluate(install);
    assert.deepEqual(await still.evaluate(() => bearings('#ring', '.satellite')), [0, 120, 240], 'the stylesheet alone skips a hidden satellite');
    assert.deepEqual(await still.evaluate(() => starts('#slots')), [0, 180], 'the stylesheet alone skips a hidden arc');
    console.log(`${name}: hidden boxes, freed and released slots, failed draws and a morph of the page passed`);
  } finally {
    await browser.close();
  }
}
