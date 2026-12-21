import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const near = (actual, expected, tolerance = .1) =>
  assert(Math.abs(actual - expected) < tolerance, `expected ${expected} ± ${tolerance}, got ${actual}`);

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage();
    const errors = [], warnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.type() === 'warning') warnings.push(msg.text()); });
    await page.setContent(`<!doctype html>
      <main style="display:flex;position:relative;gap:80px;border:4px solid">
        <span id="line" o-link="#point bearing"></span>
        <div class="bigbang" style="width:240px">
          <div class="gravity-spot" id="follower" o-center="point">
            <div class="orbit-0"><div id="dot" class="satellite at-center"></div></div>
          </div>
          <div class="gravity-spot">
            <div class="orbit-9 from-315" id="driver">
              <div class="satellite" id="point"></div>
            </div>
          </div>
        </div>
        <div class="bigbang" id="remote" style="width:240px">
          <div class="gravity-spot" id="receiver">
            <div class="orbit-8 from-35 ccw" id="compass">
              <div id="bearing" class="satellite" o-aim="#dot"></div>
              <div id="needle" class="vector" o-aim="point"></div>
            </div>
          </div>
        </div>
      </main>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const ready = () => page.evaluate(() => Orbit.ready());
    await ready();

    const check = async () => {
      const [gap, angle, vector, start, end] = await page.evaluate(() => {
        const center = id => {
          const box = document.getElementById(id).getBoundingClientRect();
          return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
        };
        const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        const p = center('point'), origin = center('receiver'), b = center('bearing');
        const direction = pos => Math.atan2(pos.y - origin.y, pos.x - origin.x);
        const diff = pos => Orbit.angleDelta(direction(p) * 180 / Math.PI, direction(pos) * 180 / Math.PI);
        const line = document.getElementById('line');
        const angle = parseFloat(line.style.getPropertyValue('--o-layout-link-angle')) * Math.PI / 180;
        const length = parseFloat(getComputedStyle(line).width);
        const ends = [-.5, .5].map(f => ({
          x: center('line').x + f * length * Math.cos(angle),
          y: center('line').y + f * length * Math.sin(angle),
        }));
        return [dist(p, center('dot')), diff(b), diff(center('needle')), dist(p, ends[0]), dist(b, ends[1])];
      });
      for (const value of [gap, angle, vector, start, end]) near(value, 0);
    };
    await check();
    await page.evaluate(() => {
      document.getElementById('remote').style.width = '320px';
      document.getElementById('compass').style.rotate = '23deg';
      document.getElementById('driver').className = 'orbit-9 from-215';
    });
    await ready();
    await check();

    // A ring moves even when no structural mutations reach the scheduler.
    const frame = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    await page.locator('#driver').evaluate(node => node.style.transform = 'translate(36px, 8px)');
    await frame();
    await check();
    await page.locator('#driver').evaluate(node => node.setAttribute('o-period', '3s'));
    await ready();
    const first = await page.locator('#point').boundingBox();
    await frame();
    const last = await page.locator('#point').boundingBox();
    assert.notDeepEqual(first, last);
    await check();

    await page.evaluate(() => {
      document.getElementById('driver').removeAttribute('o-period');
      document.getElementById('point').id = 'gone';
    });
    await ready();
    assert.equal(await page.locator('#line').evaluate(el => el.getBoundingClientRect().width), 0);
    assert.equal(await page.locator('#follower').evaluate(el => el.style.getPropertyValue('--o-layout-center-x')), '');
    await page.locator('#gone').evaluate(node => node.id = 'point');
    await ready();
    await check();

    await page.evaluate(() => {
      document.getElementById('follower').setAttribute('o-center', 'bearing');
    });
    await ready();
    assert.ok(warnings.some(msg => msg.includes('Circular Orbit relationship')));
    assert.equal(await page.locator('[data-orbit-aimed]').count(), 1, 'independent vector still active');
    await page.locator('#follower').evaluate(node => node.setAttribute('o-center', 'point'));
    await ready();
    await check();

    // element.animate() fires no event when it starts. The line follows it
    // all the same, and costs no frames once the animation has ended.
    const wait = ms => page.evaluate(ms => new Promise(done => setTimeout(done, ms)), ms);
    await page.locator('#driver').evaluate(node => {
      window.flight = node.animate([{ translate: '0px 0px' }, { translate: '40px 24px' }], { duration: 900, fill: 'forwards' });
    });
    await wait(450);
    assert.equal(await page.evaluate(() => flight.playState), 'running');
    await check();
    await page.evaluate(() => flight.finished);
    await frame();
    await check();
    assert.equal(await page.evaluate(async () => {
      const request = window.requestAnimationFrame;
      let frames = 0;
      window.requestAnimationFrame = callback => { frames++; return request.call(window, callback); };
      await new Promise(done => setTimeout(done, 700));
      window.requestAnimationFrame = request;
      return frames;
    }), 0, 'an animation that has ended asks for no frames');
    // A paused animation that a script moves, and one that is cancelled.
    await page.evaluate(() => { flight.currentTime = 300; flight.pause(); });
    await wait(350);
    await check();
    await page.evaluate(() => flight.cancel());
    await wait(350);
    await check();

    // The source may be an ordinary DOM element, even one inserted later.
    await page.locator('#follower').evaluate(el => el.setAttribute('o-center', 'anchor'));
    await ready();
    await page.evaluate(() => {
      const anchor = document.createElement('span');
      anchor.id = 'anchor';
      anchor.style.cssText = 'position:absolute; left:115px; top:175px';
      document.body.append(anchor);
    });
    await ready();
    const dot = await page.locator('#dot').boundingBox();
    near(dot.x + dot.width / 2, 115);
    near(dot.y + dot.height / 2, 175);
    await page.locator('#anchor').evaluate(el => el.remove());
    await ready();
    assert.equal(await page.locator('#follower').evaluate(el => el.style.getPropertyValue('--o-layout-center-x')), '');
    await page.locator('#follower').evaluate(el => el.setAttribute('o-center', 'point'));
    await ready();
    await check();

    // IDs resolve in this tree only, even with an identically named document ID.
    await page.evaluate(css => {
      const host = document.createElement('section');
      document.body.append(host);
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${css}</style>
        <div class="bigbang" style="width:180px"><div class="gravity-spot">
          <div class="orbit-6"><div class="satellite angle-90" id="point"></div></div>
          <div class="orbit-9"><div id="shadow-aim" class="satellite" o-aim="point"></div></div>
        </div></div>`;
      Orbit.refresh(root);
    }, css);
    near(await page.locator('#shadow-aim').evaluate(el => Orbit.position(el).angle), 90);
    await page.locator('section').evaluate(el => el.remove());
    await page.evaluate(() => {
      for (const attr of ['o-center', 'o-aim', 'o-link']) {
        for (const el of document.querySelectorAll('[' + attr + ']')) el.removeAttribute(attr);
      }
    });
    await ready();
    assert.equal(await page.locator('[data-orbit-aimed], [style*="--o-layout-aim"], [style*="--o-layout-center-"], [style*="--o-layout-link-"]').count(), 0);
    // A sector's midpoint moves independently of its full-ring host box.
    await page.evaluate(() => {
      document.body.innerHTML = `<div class="bigbang" style="width:384px">
        <div class="gravity-spot">
          <div class="orbit-7" id="slices">
            <o-arc value="25" id="first"></o-arc><o-arc value="50" id="second"></o-arc>
          </div>
          <div class="orbit-10">
            <button id="share" class="satellite" o-aim="first" o-anchor="mid">Share</button>
            <i id="arrow" class="vector" o-aim="#second" o-anchor="mid"></i>
          </div>
        </div>
      </div>`;
    });
    const angle = id => page.locator('#' + id).evaluate(el => Orbit.position(el).angle);
    const share = page.locator('#share');
    await ready();
    await share.focus();
    near(await angle('share'), 45);
    near(await angle('arrow'), 180);
    await page.locator('#first').evaluate(el => { el.value = 50; });
    await ready();
    near(await angle('share'), 90);
    near(await angle('arrow'), 270);
    assert.equal(await share.evaluate(el => el === document.activeElement), true);
    // The stack, the authored start and the CSS rotation all affect the bearing.
    await page.locator('#slices').evaluate(el => {
      el.prepend(el.lastElementChild);
      el.style.rotate = '12deg';
      el.firstElementChild.setAttribute('start', '10');
    });
    await ready();
    near(await angle('share'), 102);
    near(await angle('arrow'), 138);
    await page.locator('#second').evaluate(el => el.removeAttribute('start'));
    await ready();
    near(await angle('share'), 282);
    near(await angle('arrow'), 102);
    await page.locator('#first').evaluate(el => { el.value = 0; });
    await ready();
    assert.equal(await share.getAttribute('data-orbit-aimed'), null);
    await share.evaluate(el => el.setAttribute('o-aim', 'second'));
    await ready();
    near(await angle('share'), 102);
    // On a fractional radius a browser can snap the rotated box to a
    // subpixel. Compare with its painted arc rather than the nominal angle.
    const miss = await share.evaluate(async el => {
      el.closest('.bigbang').style.width = '320px';
      await Orbit.ready();
      const path = document.getElementById('second').shadowRoot.querySelector('#orbitPath');
      const point = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM());
      const box = el.parentElement.getBoundingClientRect();
      const x = point.x - box.left - box.width / 2, y = point.y - box.top - box.height / 2;
      const mark = Orbit.position(el);
      return Math.abs(x * mark.y - y * mark.x) / mark.radius;
    });
    assert(miss < .1, 'bearing missed the visible midpoint by ' + miss + 'px');
    await page.locator('#second').evaluate(el => el.remove());
    await ready();
    assert.equal(await share.getAttribute('data-orbit-aimed'), null);
    assert.equal(await share.evaluate(el => el.style.getPropertyValue('--o-layout-aim')), '');

    // A line between two items of a plain container is not an item itself.
    await page.evaluate(() => {
      document.body.innerHTML = `<nav o-layout="orbit" id="menu" style="width:300px;height:300px">
        <span id="wire" o-link="one two" aria-hidden="true"></span>
        <button id="one">One</button><button id="two">Two</button><button id="three">Three</button>
      </nav>`;
    });
    // Drawing the line gives it a size. Let the container notice.
    for (let i = 0; i < 3; i++) {
      await ready();
      await frame();
    }
    const menu = await page.evaluate(() => {
      const center = element => {
        const box = element.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      };
      const nav = document.getElementById('menu'), origin = center(nav);
      const one = center(document.getElementById('one')), two = center(document.getElementById('two'));
      const wire = document.getElementById('wire');
      return {
        bearings: [...nav.querySelectorAll('button')].map(button => {
          const point = center(button);
          return Math.round((Math.atan2(point.x - origin.x, origin.y - point.y) * 180 / Math.PI + 360) % 360) % 360;
        }),
        placed: wire.style.getPropertyValue('--o-layout-fit-angle'),
        length: parseFloat(getComputedStyle(wire).width) - Math.hypot(two.x - one.x, two.y - one.y),
      };
    });
    assert.deepEqual(menu.bearings, [0, 120, 240], 'three items share the circle');
    assert.equal(menu.placed, '', 'the line takes no place among them');
    near(menu.length, 0, .5);
    assert.deepEqual(errors, []);
    console.log(name + ': moving centers, bearings, animations and connectors passed');
  } finally {
    await browser.close();
  }
}
