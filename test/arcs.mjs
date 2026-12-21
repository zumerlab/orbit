import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.js', import.meta.url), 'utf8');
const browsers = (process.env.BROWSERS || 'chromium').split(',').map(name => name.trim());

// Measure what is painted, in page pixels: where a band is on its ring, how
// thick it is and how much of the circle it covers.
function install() {
  const center = element => {
    const box = element.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  };
  window.radiusOf = element => {
    const ring = center(element.parentElement), own = center(element);
    return Math.hypot(own.x - ring.x, own.y - ring.y);
  };
  window.band = (element, selector) => {
    const path = element.shadowRoot.querySelector(selector || (element.localName === 'o-arc' ? '#orbitShape' : '.progress-bar'));
    const ring = center(element.parentElement);
    const matrix = path.getScreenCTM();
    const total = path.getTotalLength();
    const points = [];
    for (let i = 0; i <= 720; i++) {
      const point = path.getPointAtLength(total * i / 720).matrixTransform(matrix);
      const angle = (Math.atan2(point.x - ring.x, ring.y - point.y) * 180 / Math.PI + 360) % 360;
      points.push({ angle, radius: Math.hypot(point.x - ring.x, point.y - ring.y) });
    }
    const inner = Math.min(...points.map(point => point.radius));
    const outer = Math.max(...points.map(point => point.radius));
    // The covered span starts after the widest empty stretch of the circle.
    const span = list => {
      const angles = list.map(point => point.angle).sort((a, b) => a - b);
      let widest = 360 - angles.at(-1) + angles[0], from = angles[0];
      for (let i = 1; i < angles.length; i++) {
        if (angles[i] - angles[i - 1] > widest) { widest = angles[i] - angles[i - 1]; from = angles[i]; }
      }
      return { from, size: 360 - widest, middle: (from + (360 - widest) / 2) % 360 };
    };
    return { inner, outer, radius: (inner + outer) / 2, thickness: outer - inner, ...span(points),
      outerSpan: span(points.filter(point => outer - point.radius < .5)).size };
  };
  // Relative to the ring: a right-to-left page moves the whole universe.
  window.textBox = element => {
    const box = element.shadowRoot.querySelector('text').getBoundingClientRect();
    const ring = element.parentElement.getBoundingClientRect();
    return [box.left - ring.left, box.top - ring.top, box.width, box.height];
  };
}

const system = (rings, spot = '') => `<div class="bigbang" style="width:480px;height:480px"><div class="gravity-spot ${spot}">${rings}</div></div>`;
const near = (actual, expected, tolerance, message) =>
  assert(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} is not within ${tolerance} of ${expected}`);
const turn = (actual, expected, tolerance, message) =>
  near(((actual - expected) % 360 + 540) % 360 - 180, 0, tolerance, `${message} (${actual}° vs ${expected}°)`);

for (const name of browsers) {
  assert(playwright[name], `Unknown browser: ${name}`);
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<!doctype html><html><head></head><body style="margin:0"></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    await page.evaluate(install);
    const fixture = async markup => {
      await page.evaluate(html => { document.body.innerHTML = html; }, markup);
      await page.evaluate(() => Orbit.ready());
    };

    // Arcs follow .ccw: the same slots, mirrored. Each band still runs clockwise.
    const slots = direction => system(`<div class="orbit-6 range-180 ${direction}">
      <o-arc></o-arc><o-arc></o-arc><o-arc></o-arc>
      <div class="satellite"></div><div class="satellite"></div><div class="satellite"></div></div>`);
    const middles = () => page.evaluate(() => [...document.querySelectorAll('o-arc')].map(arc => band(arc).middle));
    await fixture(slots(''));
    const clockwise = await middles();
    [30, 90, 150].forEach((angle, i) => turn(clockwise[i], angle, .5, `clockwise slot ${i}`));
    await fixture(slots('ccw'));
    const counter = await middles();
    [330, 270, 210].forEach((angle, i) => turn(counter[i], angle, .5, `counterclockwise slot ${i} mirrors the clockwise one`));
    const marks = await page.evaluate(() => [...document.querySelectorAll('.satellite')].map(mark => {
      const ring = mark.parentElement.getBoundingClientRect(), box = mark.getBoundingClientRect();
      return (Math.atan2(box.left + box.width / 2 - ring.left - ring.width / 2, ring.top + ring.height / 2 - box.top - box.height / 2) * 180 / Math.PI + 360) % 360;
    }));
    // Every counterclockwise slot starts on the satellite with its number.
    counter.forEach((middle, i) => turn(middle + 30, marks[i], .5, `slot ${i} starts on its satellite`));

    // Stacked, placed and text-fitted arcs mirror too, anchors included.
    const stacked = direction => system(`<div class="orbit-6 ${direction}">
      <o-arc value="25"></o-arc><o-arc value="10"></o-arc><o-arc start="50" value="20"></o-arc></div>
      <div class="orbit-9 ${direction}"><o-arc style="--o-angle:40deg"></o-arc><o-arc range="auto">Orbit</o-arc>
      <o-arc range="auto" text-anchor="end">Layout</o-arc></div>
      <div class="orbit-12 ${direction}"><o-arc class="angle-90" value="10"></o-arc></div>`);
    const spans = () => page.evaluate(() => [...document.querySelectorAll('o-arc')].map(arc => {
      const { from, size, middle } = band(arc);
      return { from, size, middle };
    }));
    await fixture(stacked(''));
    const forward = await spans();
    turn(forward[0].middle, 45, .5, 'a clockwise value starts at the top');
    turn(forward[1].middle, 108, .5, 'the next value follows it');
    turn(forward[2].middle, 216, .5, 'start places an arc on the scale');
    await fixture(stacked('ccw'));
    const backward = await spans();
    for (const i of [0, 1, 2, 3, 4, 5]) {
      turn(backward[i].middle, 360 - forward[i].middle, .5, `counterclockwise arc ${i} mirrors its clockwise place`);
      near(backward[i].size, forward[i].size, .5, `arc ${i} keeps its size`);
    }
    turn(backward[6].middle, forward[6].middle, .5, 'angle-N stays an absolute, clockwise angle');
    assert.equal(await page.locator('.orbit-6 > o-arc').first().evaluate(arc => arc.style.getPropertyValue('--o-arc-start')), '-90deg',
      'a counterclockwise stack starts each arc where it ends');

    // inner, outer and the quarter classes move a band the way they move a satellite.
    const kinds = ['outer-orbit', 'quarter-outer-orbit', '', 'quarter-inner-orbit', 'inner-orbit'];
    // No border here: a band is drawn inside its ring's border, and this
    // compares centers to a fraction of a pixel.
    await fixture(system(`<div class="orbit-8" style="border:0">${kinds.map(kind => `<o-arc class="${kind}"></o-arc>`).join('')}
      ${kinds.map(kind => `<div class="satellite ${kind}"></div>`).join('')}</div>
      <div class="orbit-8" style="border:0">${kinds.map(kind => `<o-progress class="${kind}" value="50"></o-progress>`).join('')}</div>`));
    const placed = await page.evaluate(() => ({
      arcs: [...document.querySelectorAll('o-arc')].map(arc => band(arc).radius),
      bars: [...document.querySelectorAll('o-progress')].map(bar => band(bar).radius),
      marks: [...document.querySelectorAll('.satellite')].map(radiusOf),
    }));
    kinds.forEach((kind, i) => {
      near(placed.arcs[i], placed.marks[i], .6, `<o-arc class="${kind}"> sits where a satellite with that class does`);
      near(placed.bars[i], placed.marks[i], .6, `<o-progress class="${kind}"> sits where a satellite with that class does`);
    });
    for (const list of [placed.arcs, placed.bars]) {
      for (let i = 1; i < list.length; i++) assert(list[i] < list[i - 1] - 3, 'outer, quarter-outer, default, quarter-inner and inner go inward in that order');
    }

    // core-N: a band is one lane thick, and a gap has the same size on every ring.
    for (const core of ['', 'core-6']) {
      await fixture(system(`<div class="orbit-3"><o-arc value="50"></o-arc><div class="satellite"></div></div>
        <div class="orbit-4"><o-progress value="50"></o-progress></div>
        <div class="orbit-2" style="--o-gap:12">${'<o-arc></o-arc>'.repeat(4)}</div>
        <div class="orbit-8" style="--o-gap:12">${'<o-arc></o-arc>'.repeat(4)}</div>`, core));
      const lanes = await page.evaluate(() => {
        const gap = ring => {
          const arc = band(document.querySelector(`.${ring} > o-arc`));
          return (90 - arc.outerSpan) / 2 * Math.PI / 180 * arc.outer;
        };
        return {
          lane: document.querySelector('.satellite').getBoundingClientRect().width,
          arc: band(document.querySelector('.orbit-3 > o-arc')).thickness,
          bar: band(document.querySelector('o-progress'), '.progress-bg').thickness,
          gaps: [gap('orbit-2'), gap('orbit-8')],
        };
      });
      near(lanes.arc, lanes.lane, 1.5, `an arc is one lane thick in ${core || 'a plain system'}`);
      near(lanes.bar, lanes.lane, 1.5, `a progress is one lane thick in ${core || 'a plain system'}`);
      near(lanes.gaps[0], lanes.gaps[1], .6, `--o-gap is the same size on every ring of ${core || 'a plain system'}`);
      assert(lanes.gaps[0] > 1, 'the gap is measurable');
    }

    // Curved text keeps its place on the arc under direction: rtl.
    const anchors = ['start', 'middle', 'end'];
    const labels = direction => `<div id="page" dir="${direction}">${system(`<div class="orbit-8">
      ${anchors.map(anchor => `<o-arc text-anchor="${anchor}" style="--o-fill:transparent">Orbit</o-arc>`).join('')}</div>`)}</div>`;
    const boxes = () => page.evaluate(() => [...document.querySelectorAll('o-arc')].map(textBox));
    await fixture(labels('ltr'));
    const ltr = await boxes();
    await fixture(labels('rtl'));
    const rtl = await boxes();
    const samePlace = (actual, message) => actual.forEach((box, i) => {
      assert(ltr[i][2] > 8, `text-anchor="${anchors[i]}" draws its text`);
      box.forEach((value, side) => near(value, ltr[i][side], 1, `${message}: text-anchor="${anchors[i]}"`));
    });
    samePlace(rtl, 'dir="rtl" keeps curved text in place');
    await page.locator('#page').evaluate(el => { el.dir = 'ltr'; });
    await page.evaluate(() => Orbit.ready());
    samePlace(await boxes(), 'changing dir redraws the anchor');
    await page.locator('#page').evaluate(el => { el.removeAttribute('dir'); el.style.direction = 'rtl'; });
    await page.evaluate(() => Orbit.ready());
    samePlace(await boxes(), 'direction: rtl from a style keeps curved text in place');

    assert.deepEqual(errors, [], `${name}: no page errors`);
  } finally {
    await browser.close();
  }
}

console.log(`Arcs passed in ${browsers.join(', ')}: counterclockwise rings, lane alignment, core lanes and right-to-left text.`);
