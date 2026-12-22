// A ring painted on a canvas (o-render="canvas") looks like the same ring as HTML.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const dots = (n, more = '') => `<i class="satellite" ${more}></i>`.repeat(n);
// A clock at a third of its way. The ring that follows it has come from somewhere, so it leaves a trail.
const beat = '<div class="orbit-2" id="beat" o-period="9s" o-progress=".36" o-paused></div>';
const rings = {
  'a full ring': `<div class="orbit-10">${dots(9)}</div>`,
  'weights on an open range': `<div class="orbit-10 fit-range from-300 range-200">${[1, 3, 2, 5, 1, 1].map(w => `<i class="satellite" o-weight="${w}"></i>`).join('')}</div>`,
  'counterclockwise, moved in': `<div class="orbit-11 ccw range-250" style="--o-alignment: 22px">${dots(7)}</div>`,
  'an ellipse': `<div class="orbit-11" style="--o-ellipse-y: 1.6">${dots(10)}</div>`,
  'ticks and points together': `<div class="orbit-11 fit-range range-180"><i class="vector tick" o-repeat="19"></i>${dots(5)}</div>`,
  'transforms, borders and shapes': `<div class="orbit-9">${dots(2, 'style="--o-transform-custom: translate(14px, -6px) rotate(30deg) scale(1.4, .8)"')}${dots(2, 'style="border: 3px solid #f80; background: none"')}` +
    `<i class="satellite box"></i><i class="satellite rounded-box" style="opacity: .4"></i><i class="satellite spin-lock box" style="height: 8px"></i><i class="satellite" style="width: 40px; border: 2px solid #fff"></i></div>`,
  'part of a border': `<div class="orbit-9">${dots(3, 'style="width: 44px; height: 44px; background: none; border: 3px solid transparent; border-top-color: #f80; border-right-color: #f80; --o-transform-custom: rotate(45deg)"')}` +
    `<i class="satellite box" style="width: 30px; height: 30px; background: #245; border-bottom: 4px solid #9cf"></i></div>`,
  'at the center and at an angle': `<div class="orbit-8"><i class="satellite at-center"></i>${dots(3)}<i class="satellite angle-100"></i></div>`,
  'text': `<div class="orbit-9">${['2', '13', 'Agua', '1999'].map(t => `<i class="satellite text">${t}</i>`).join('')}</div>`,
  'a spiral': `<div class="orbit-11" o-layout="spiral" o-turns="2.5">${dots(24)}</div>`,
  'a disk': `<div class="orbit-11" o-layout="fibonacci">${dots(60)}</div>`,
  'a path': `<div class="orbit-11" o-layout="path" o-path="M0 50 C30 -40 70 140 100 50">${dots(12)}</div>`,
  'turned by a clock': `<div class="orbit-10 range-120" o-period="30s" o-paused o-phase="75deg">${dots(4)}</div>`,
  'inside a satellite': `<div class="orbit-6 from-45"><div class="satellite big" style="background: none"><div class="gravity-spot"><div class="orbit-10" MARK o-period="9s" o-paused o-phase="20deg">${dots(6, 'data-small')}</div></div></div></div>`,
  // A painted ring takes the systems in its satellites along, however they move.
  'systems and all': `<div class="orbit-6 from-20" o-period="30s" o-paused o-phase="50deg">${`<div class="satellite big" style="background: #223"><div class="gravity-spot"><div class="orbit-10" o-period="9s" o-paused o-phase="20deg">${dots(4, 'data-small')}</div></div></div>`.repeat(2)}` +
    `<div class="satellite big" style="background: none; opacity: .5; --o-transform-custom: translate(9px, 4px) rotate(30deg) scale(.7)"><div class="gravity-spot" style="opacity: .8"><div class="orbit-12 range-200 fit-range">${dots(5, 'data-small')}</div></div></div></div>`,
  'marks that travel': `<div class="orbit-11 from-30" o-layout="path" o-path="M0 50 C30 -40 70 140 100 50" o-travel o-period="9s" o-paused o-phase="130deg">${dots(5)}</div>`,
  'marks that travel the other way': `<div class="orbit-11 ccw" style="--o-ellipse-y: 1.4" o-layout="spiral" o-turns="2" o-travel="once" o-direction="ccw" o-period="9s" o-paused o-phase="-80deg">${dots(6)}</div>`,
  // Lines are drawn for a ring that stays as HTML too.
  'the track of a path': `<div class="orbit-11" style="--o-track: #f80; --o-track-width: 3px" o-layout="path" o-path="M0 50 C30 -40 70 140 100 50">${dots(6)}</div>`,
  'the track of an open ring': `<div class="orbit-10 fit-range from-30 range-250" style="--o-track: #0f8; --o-track-width: 2px; --o-alignment: 12px">${dots(6)}</div>`,
  'the track of a spiral': `<div class="orbit-11" style="--o-track: #0f8" o-layout="spiral" o-turns="2.5">${dots(14)}</div>`,
  'trails along a path': `${beat}<div class="orbit-11 from-30" MARK style="color: #fff; --o-trail: 90px; --o-trail-width: 5px; --o-zoom-grow: .4" o-layout="path" o-path="M0 50 C30 -40 70 140 100 50" o-travel o-sync="beat">${dots(3)}</div>`,
  'trails around a ring': `${beat}<div class="orbit-10" MARK style="color: #fff; --o-trail: 90px; --o-trail-width: 5px; opacity: .6" o-sync="beat">${dots(3)}<i class="satellite angle-100"></i></div>`,
  'marks that keep their size': `<div class="orbit-10" style="--o-zoom-grow: 0">${dots(5)}${dots(1, 'style="--o-transform-custom: translate(14px, -6px)"')}</div>`,
  'systems that travel': `<div class="orbit-9" o-layout="superellipse" o-travel o-period="9s" o-paused o-phase="75deg">${`<div class="satellite big" style="background: none"><div class="gravity-spot"><div class="orbit-6">${dots(3, 'data-small')}</div></div></div>`.repeat(3)}</div>`,
  'a background inside its border': `<div class="orbit-9">${['padding-box', 'content-box', 'border-box'].map(clip => `<i class="satellite" style="width: 34px; height: 34px; padding: 4px; border: 5px solid #f808; background-clip: ${clip}"></i>` +
    `<i class="satellite box" style="width: 34px; height: 30px; padding: 2px 6px; border: solid #0f08; border-width: 3px 8px 3px 8px; background-clip: ${clip}"></i>`).join('')}</div>`,
};
const style = `body { margin: 0; background: #0b0d14 } .pair { display: flex; width: 640px }
  .bigbang { width: 320px; height: 320px; overflow: hidden } .bigbang i { font-style: normal }
  [class*="orbit-"] { border: 0 }
  .satellite { width: 16px; height: 16px; background: var(--tone, #7cc7ff) } .satellite:nth-child(3n) { background: oklch(.8 .15 140) }
  .satellite[aria-current] { width: 30px; height: 30px } [data-theme="warm"] .satellite { background: #fa5 }
  @media (prefers-color-scheme: dark) { .satellite:nth-child(4n) { background: #fff } }
  .big { width: 110px; height: 110px } [data-small] { width: 9px; height: 9px }
  .text { width: 40px; height: 40px; background: #2a3350; color: #fff; font: 13px/1 Arial, sans-serif }
  .vector.tick { width: 14px; height: 2px; background: #e8b04a }`;

// Chromium sets a line of text half a pixel lower than its canvas does, and
// rounds the boxes inside another box. WebKit rounds the box of a ring that turns.
// Firefox rounds the place of every mark, so there the limit is higher for all.
const LOOSE = { text: .002, 'turned by a clock': .0015, 'inside a satellite': .003, 'systems and all': .004, 'systems that travel': .002, 'trails around a ring': .0015 };

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 700, height: 420 }, deviceScaleFactor: 2 });
    const errors = [], warnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
    // The share of pixels that differ by more than an antialiased edge.
    const compare = async (label, limit = Math.max(LOOSE[label.split(',')[0]] ?? .0006, name === 'firefox' ? .002 : 0)) => {
      await page.evaluate(() => Orbit.ready());
      const shot = async id => (await page.locator(id).screenshot()).toString('base64');
      const [a, b] = [await shot('#html'), await shot('#canvas')];
      const result = await page.evaluate(async ([a, b]) => {
        const [one, two] = await Promise.all([a, b].map(async data => {
          const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
          const c = new OffscreenCanvas(image.width, image.height).getContext('2d');
          c.drawImage(image, 0, 0);
          return c.getImageData(0, 0, image.width, image.height).data;
        }));
        let different = 0, painted = 0;
        for (let i = 0; i < one.length; i += 4) {
          const gap = Math.max(...[0, 1, 2].map(k => Math.abs(one[i + k] - two[i + k])));
          if (gap > 90) different++;
          if (one[i] + one[i + 1] + one[i + 2] > 120) painted++;
        }
        return { different: different / (one.length / 4), painted: painted / (one.length / 4) };
      }, [a, b]);
      if (process.env.SHOTS) for (const [side, data] of [['html', a], ['canvas', b]]) await writeFile(`${process.env.SHOTS}/${name}-${label.replace(/\W+/g, '-')}-${side}.png`, Buffer.from(data, 'base64'));
      assert(result.painted > .001, `${label}: nothing on screen`);
      assert(result.different < limit, `${name}, ${label}: ${(result.different * 100).toFixed(3)}% of the pixels differ`);
      return result.different;
    };
    const show = async markup => {
      // A document of its own: the runtime of the case before stays behind.
      await page.goto('about:blank');
      await page.setContent(`<!doctype html><div class="pair"><div class="bigbang" id="html" o-camera="none"><div class="gravity-spot">${markup.replace(' MARK', '')}</div></div>` +
        `<div class="bigbang" id="canvas" o-camera="none"><div class="gravity-spot">${markup.includes(' MARK') ? markup.replace(' MARK', ' o-render="canvas"') : markup.replace(/^<div /, '<div o-render="canvas" ')}</div></div></div>`);
      await page.addStyleTag({ content: css });
      await page.addStyleTag({ content: style });
      await page.addScriptTag({ content: js });
      await page.evaluate(() => Orbit.ready());
    };
    const both = (attribute, value, selector = '') => page.evaluate(([attribute, value, selector]) => {
      for (const id of ['#html', '#canvas']) {
        const target = selector ? document.querySelector(id + ' ' + selector) : document.querySelector(id);
        if (attribute.startsWith('--') || ['opacity', 'clip-path'].includes(attribute)) target.style.setProperty(attribute, value);
        else target.setAttribute(attribute, value);
      }
    }, [attribute, value, selector]);

    let worst = 0;
    for (const [label, markup] of Object.entries(rings)) {
      await show(markup);
      assert.equal(await page.evaluate(() => document.querySelectorAll('#canvas canvas').length), 1, label);
      worst = Math.max(worst, await compare(label));
      await both('o-zoom', '1.45');
      await both('o-pan-x', '.18');
      await both('o-pan-y', '-.12');
      worst = Math.max(worst, await compare(label + ', zoomed'));
    }

    // Moving a ring does not measure its marks again.
    await show(rings['a full ring']);
    const measured = await page.evaluate(async () => {
      const ring = document.querySelector('#canvas [o-render]');
      const read = window.getComputedStyle;
      let count = 0;
      window.getComputedStyle = (element, ...rest) => { if (element.classList?.contains('satellite')) count++; return read(element, ...rest); };
      for (const range of ['100deg', '200deg', '90deg']) { ring.style.setProperty('--o-range', range); await Orbit.ready(); }
      const moved = count;
      ring.children[0].style.width = '30px';
      ring.children[0].setAttribute('o-weight', '2');
      await Orbit.ready();
      window.getComputedStyle = read;
      return [moved, count > 0];
    });
    assert.deepEqual(measured, [0, true]);
    await show(rings['a full ring']);
    for (const [property, value] of [['--o-range', '130deg'], ['--o-from', '200deg'], ['--o-fit-range', '1'], ['opacity', '.5'], ['clip-path', 'circle(133px)']]) await both(property, value, '[class*="orbit-"]');
    await compare('after moving');
    await show(rings['a spiral']);
    await both('o-turns', '1.2', '[class*="orbit-"]');
    await compare('after unwinding');
    await both('o-layout', 'fibonacci', '[class*="orbit-"]');
    await compare('from a spiral to a disk');
    // A new size, a new mark and a hidden one do.
    await page.evaluate(() => {
      for (const id of ['html', 'canvas']) {
        const box = document.getElementById(id);
        box.style.width = box.style.height = '250px';
        const ring = box.querySelector('[class*="orbit-"]');
        ring.append(ring.children[1].cloneNode());
        ring.children[4].hidden = true;
      }
    });
    await page.waitForTimeout(80);
    await compare('after a resize');

    // A canvas does not restyle itself: whatever changes how HTML looks, measures again.
    const nested = `<div class="orbit-6 from-45"><div class="satellite big" style="background: none"><div class="gravity-spot"><div class="orbit-10" MARK>${dots(6, 'data-small')}</div></div></div></div>`;
    const changes = {
      'a mark by its style': ring => { ring.children[1].style.background = '#f33'; },
      'a mark by an attribute': ring => { ring.children[1].setAttribute('aria-current', 'true'); },
      'a color the marks inherit': ring => { ring.closest('.bigbang').style.setProperty('--tone', '#f6c'); },
      'a theme on the page': () => { document.documentElement.dataset.theme = 'warm'; },
      'a ring that was hidden': async ring => { ring.hidden = true; await Orbit.ready(); ring.hidden = false; },
      'the colors of the system': null,
    };
    const change = (act, pick) => page.evaluate(async ([act, pick]) => {
      const run = (0, eval)(act);
      for (const id of ['#html', '#canvas']) await run(document.querySelector(id + ' ' + pick));
    }, [String(act), pick]);
    for (const [label, act] of Object.entries(changes)) {
      await show(rings['a full ring']);
      if (act) await change(act, '[class*="orbit-"]');
      else {
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.waitForTimeout(50);
      }
      await compare('after ' + label);
      await page.emulateMedia({ colorScheme: 'light' });
    }
    // WebKit does not fade a gravity spot with a camera, so fade what holds a nested one.
    await show(nested);
    await change(ring => { ring.closest('.satellite').style.opacity = '.4'; }, '.orbit-10');
    await compare('inside a satellite, faded');
    // Hidden, on the ring or further up, there is nothing left of it.
    for (const [markup, act] of [[rings['a full ring'], ring => { ring.hidden = true; }], [nested, ring => { ring.parentElement.hidden = true; }]]) {
      await show(markup);
      await change(act, '.orbit-10');
      await page.evaluate(() => Orbit.ready());
      assert.equal(await page.evaluate(() => {
        const canvas = document.querySelector('#canvas canvas');
        return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(Boolean);
      }), false, 'a hidden ring is still painted');
    }
    // What holds painted systems fades them, and they are not measured again. Neither are they for a plain opacity of their own.
    await show(rings['systems and all']);
    const styles = await page.evaluate(async () => {
      const read = window.getComputedStyle, marks = new Set(), rings = new Set();
      window.getComputedStyle = (element, ...rest) => {
        if (element.matches?.('#canvas .satellite')) marks.add(element);
        if (element.matches?.('#canvas .orbit-10, #canvas .orbit-6')) rings.add(element);
        return read(element, ...rest);
      };
      for (const id of ['#html', '#canvas']) document.querySelector(id + ' .satellite:nth-child(3) .gravity-spot').style.opacity = '.4';
      await Orbit.ready();
      await new Promise(requestAnimationFrame);
      const held = marks.size;
      for (const id of ['#html', '#canvas']) for (const lane of document.querySelectorAll(id + ' .orbit-10')) lane.style.opacity = '.6';
      await Orbit.ready();
      window.getComputedStyle = read;
      return [held, marks.size, rings.size];
    });
    assert.deepEqual(styles, [0, 0, 0]);
    await compare('systems and all, faded');
    // A mark that joins the ring outside, or a new style on one of them, takes its system along.
    await page.evaluate(async () => {
      for (const id of ['#html', '#canvas']) {
        const ring = document.querySelector(id + ' .orbit-6');
        ring.prepend(ring.children[1].cloneNode(true));
        ring.children[2].style.opacity = '.5';
      }
      await Orbit.ready();
    });
    await compare('systems and all, with one more');

    // Outside the edge of a universe that does not cut it, also when what reaches out is a system.
    await show(`<div class="orbit-12 from-90"><div class="satellite big" style="background: none"><div class="gravity-spot"><div class="orbit-12">${dots(8, 'data-small')}</div></div></div></div>`);
    await page.evaluate(() => { document.querySelector('#canvas').style.cssText = 'overflow: visible; width: 160px; height: 160px; flex: none'; });
    await page.waitForTimeout(80);
    // The ring reaches 80px, the system in its satellite 55 more and half a mark another 4.5.
    assert.equal(await page.evaluate(() => document.querySelector('canvas').clientWidth), 280);

    // The camera and the styles of its universe that no mark inherits do not measure again.
    await show(rings['a full ring']);
    assert.equal(await page.evaluate(async () => {
      const box = document.getElementById('canvas'), read = window.getComputedStyle;
      let count = 0;
      window.getComputedStyle = (element, ...rest) => { if (element.classList?.contains('satellite')) count++; return read(element, ...rest); };
      box.setAttribute('o-zoom', '2');
      box.style.transform = 'rotate(5deg)';
      document.documentElement.style.setProperty('--scroll', '40');
      await Orbit.ready();
      window.getComputedStyle = read;
      return count;
    }), 0);
    // It is not a mistake of the author under .dev-orbit.
    await page.evaluate(async () => { document.getElementById('canvas').classList.add('dev-orbit'); await Orbit.ready(); });
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('canvas')).outlineStyle), 'none');

    // A painted mark still tells its position, and the camera can look at it.
    await show(rings['a full ring']);
    const place = await page.evaluate(async () => {
      const [a, b] = ['html', 'canvas'].map(id => Orbit.position(document.querySelector(`#${id} .satellite:nth-child(4)`)));
      document.querySelector('#canvas .satellite:nth-child(4)').id = 'four';
      document.getElementById('canvas').setAttribute('o-look', 'four');
      await Orbit.ready();
      const { panX, panY } = document.getElementById('canvas')[Symbol.for('zumer.orbit.camera.v1')].state;
      return [Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(panX * 160 - a.x, panY * 160 - a.y)];
    });
    assert(place[0] < .02 && place[1] < .02, `position and look: ${place}`);

    // In the same frame, also while the ring moves under the camera.
    const behind = await page.evaluate(async () => {
      const ring = document.querySelector('#canvas [o-render]'), mark = document.getElementById('four');
      const gaps = [];
      for (let i = 0; i < 6; i++) {
        ring.style.setProperty('--o-range', 200 + 20 * i + 'deg');
        await Orbit.ready();
        const { panX, panY } = document.getElementById('canvas')[Symbol.for('zumer.orbit.camera.v1')].state;
        const { x, y } = Orbit.position(mark);
        gaps.push(Math.hypot(panX * 160 - x, panY * 160 - y));
      }
      return Math.max(...gaps);
    });
    assert(behind < .02, `the camera is ${behind}px behind`);

    // Turned off, the ring is HTML again and nothing is left behind.
    await page.evaluate(async () => { document.querySelector('#canvas [o-render]').removeAttribute('o-render'); document.getElementById('canvas').removeAttribute('o-look'); await Orbit.ready(); });
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('canvas').length, document.querySelectorAll('[data-orbit-painted]').length]), [0, 0]);

    // Hundreds of plain dots go to the canvas as one picture, and it looks the same.
    await show(`<div class="orbit-11" o-layout="fibonacci">${dots(900, 'style="width: 8px; height: 8px"')}</div>`);
    assert.equal(await page.evaluate(async () => {
      const { prototype } = CanvasRenderingContext2D, { fill, fillRect, drawImage } = prototype, calls = { orders: 0, pictures: 0 };
      prototype.fill = function (...a) { calls.orders++; return fill.apply(this, a); };
      prototype.fillRect = function (...a) { calls.orders++; return fillRect.apply(this, a); };
      prototype.drawImage = function (...a) { calls.pictures++; return drawImage.apply(this, a); };
      document.querySelector('#canvas [o-render]').style.setProperty('--o-from', '1deg');
      await Orbit.ready();
      Object.assign(prototype, { fill, fillRect, drawImage });
      return `${calls.orders} ${calls.pictures}`;
    }), '0 1');
    await both('--o-from', '12deg', '[class*="orbit-"]');
    // Firefox moves each of its 900 boxes to a whole pixel.
    const loose = name === 'firefox' ? .16 : .004;
    await compare('many dots', loose);
    await both('opacity', '.5', '[class*="orbit-"]');
    await both('clip-path', 'circle(90px)', '[class*="orbit-"]');
    await compare('many dots, cut and faded', loose);
    // Few of them in view: they are painted one by one again.
    await both('o-zoom', '6');
    await compare('many dots, from close', loose);

    // Marks as data, the experiment of proposals/canvas-camera: thousands of them, and no elements.
    const many = await page.evaluate(async () => {
      const ring = document.querySelector('#canvas [class*="orbit-"]');
      ring.replaceChildren();
      ring.setAttribute('o-render', 'canvas');
      ring[Symbol.for('zumer.orbit.marks.v1')] = Array.from({ length: 20000 }, (_, i) => ({ radius: i / 20000, size: 2, color: '#fff' }));
      Orbit.refresh(ring);
      const canvas = document.querySelector('#canvas canvas');
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      let lit = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 100) lit++;
      return [ring.children.length, lit / (data.length / 4)];
    });
    assert(many[0] === 0 && many[1] > .005, `marks as data: ${many}`);
    assert.deepEqual(warnings, []);
    // A slider moves a paused clock: the canvas follows it. A clock that turns nothing on the canvas paints nothing.
    await show(rings['a full ring']);
    await page.evaluate(() => {
      for (const id of ['html', 'canvas']) {
        const ring = document.querySelector(`#${id} [class*="orbit-"]`);
        ring.insertAdjacentHTML('beforebegin', `<div class="orbit-2" id="${id}-clock" o-period="10s" o-progress="0" o-paused></div><div class="orbit-3" id="${id}-other" o-period="10s" o-progress="0" o-paused></div>`);
        ring.setAttribute('o-sync', id + '-clock');
      }
    });
    await compare('a clock at its start');
    assert.equal(await page.evaluate(async () => {
      const { prototype } = CanvasRenderingContext2D, { clearRect } = prototype;
      let times = 0;
      prototype.clearRect = function (...rect) { times++; clearRect.apply(this, rect); };
      const seek = async (clock, progress) => {
        for (const id of ['html', 'canvas']) document.getElementById(`${id}-${clock}`).setAttribute('o-progress', progress);
        await Orbit.ready();
      };
      await seek('other', .5);
      const idle = times;
      await seek('clock', .3);
      prototype.clearRect = clearRect;
      return `${idle} ${times}`;
    }), '0 1', 'the canvas paints when its clock moves, once');
    await compare('a clock moved by hand', .004);
    // A canvas that fails tells the page. Orbit goes on, and paints it again with the next change.
    await show(rings.text);
    assert(await page.evaluate(async () => {
      const { prototype } = CanvasRenderingContext2D, { fillText } = prototype, ring = document.querySelector('#canvas [o-render]');
      let told = 0;
      const listen = event => { told++; event.preventDefault(); };
      addEventListener('error', listen);
      prototype.fillText = () => { throw new Error('no text today'); };
      ring.style.clipPath = 'circle(90px)';
      await Orbit.ready();
      prototype.fillText = fillText;
      removeEventListener('error', listen);
      ring.style.clipPath = '';
      await Orbit.ready();
      return told;
    }) > 0, 'an error on the canvas went unnoticed');
    await compare('text, after an error');

    // On a screen with three pixels for each px, a lot in motion takes two. When it stops it is sharp again.
    const phone = await browser.newPage({ viewport: { width: 390, height: 600 }, deviceScaleFactor: 3 });
    await phone.setContent(`<!doctype html><div class="bigbang" style="width: 300px; height: 300px"><div class="gravity-spot"><div class="orbit-11" o-render="canvas" o-period="9s" style="--o-trail: 40px">${dots(300)}</div></div></div>`);
    await phone.addStyleTag({ content: css });
    await phone.addScriptTag({ content: js });
    const sharp = scale => phone.waitForFunction(scale => { const canvas = document.querySelector('canvas'); return !!canvas && canvas.width === Math.round(canvas.clientWidth * scale); }, scale, { timeout: 5000 });
    await sharp(2);
    await phone.evaluate(() => document.querySelector('[o-period]').setAttribute('o-paused', ''));
    await sharp(3);
    await phone.close();

    // What a canvas cannot show stays as HTML, and says so.
    for (const layout of ['sphere grid', 'fit', 'force']) {
      warnings.length = 0;
      await show(`<div class="orbit-9" o-layout="${layout}">${dots(2)}</div>`);
      assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('canvas').length, getComputedStyle(document.querySelector('#canvas [o-render]')).display]), [0, 'flex'], layout);
      assert(warnings.length === 1 && warnings[0].includes('stays as HTML'), String(warnings));
    }
    warnings.length = 0;
    await show(`<div class="orbit-9">${dots(5, 'style="box-shadow: 0 0 9px #fff"')}</div>`);
    assert(warnings.length === 1 && warnings[0].includes('not its box-shadow'), String(warnings));
    assert.deepEqual(errors, []);
    console.log(`canvas render: passed in ${name}, at most ${(worst * 100).toFixed(3)}% of the pixels differ`);
  } finally {
    await browser.close();
  }
}
