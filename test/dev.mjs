import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const file = name => readFile(new URL('../dist/' + name, import.meta.url), 'utf8');
const css = await file('orbit.css'), js = await file('orbit.js'), dev = await file('orbit-dev.js');
for (const name of (process.env.BROWSERS || 'chromium').split(',')) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 620 }, reducedMotion: 'reduce' });
    const errors = [], warnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.type() === 'warning') warnings.push(msg.text()); });
    page.setDefaultTimeout(3500);
    await page.setContent('<!doctype html><body>');
    await page.addStyleTag({ content: css + `
      .bigbang, #flow {width:300px}
      button.satellite {padding:6px 12px;font:16px monospace}
      #flow button {width:84px;height:40px}
      .satellite {background:steelblue}
    ` });
    await page.addScriptTag({ content: js });
    const fixture = html => page.evaluate(async html => {
      document.body.innerHTML = html;
      await Orbit.ready();
    }, html);
    const settle = () => page.evaluate(async () => {
      await Orbit.ready();
      await new Promise(requestAnimationFrame);
    });
    const guide = type => page.locator('[data-guide="' + type + '"]');
    const host = page.locator('[data-orbit-inspector]');
    const system = (body, attrs = '', spot = '') => '<div class="bigbang dev-orbit" ' + attrs +
      '><div class="gravity-spot ' + spot + '">' + body + '</div></div>';
    const buttons = ['Draft', 'Save', 'Export', 'Cancel'].map(t => '<button class="satellite">' + t + '</button>').join('');
    await fixture(system('<div class="orbit-9" o-layout="fit">' + buttons + '</div>', 'style="width:166px"').replace('dev-orbit', ''));
    const geometry = () => page.locator('button').evaluateAll(nodes => nodes.map(n => {
      const { x, y, width, height } = n.getBoundingClientRect();
      return [x, y, width, height, getComputedStyle(n).position, getComputedStyle(n).backgroundColor];
    }));
    const original = await geometry();
    assert.equal(original[0][4], 'absolute');
    await page.locator('.bigbang').evaluate(el => el.classList.add('dev-orbit'));
    await settle();
    assert.deepEqual(await geometry(), original, 'CSS guides leave fit positions unchanged');
    assert.equal(await host.count(), 0);
    await page.addScriptTag({ content: dev });
    await page.addScriptTag({ content: dev });
    await settle();
    assert.equal(await host.count(), 1);
    assert.equal(await host.getAttribute('aria-hidden'), 'true');
    const guideFonts = () => page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter(face => face.family.includes('Orbit Guides Roboto')).map(face => face.status);
    });
    assert.deepEqual(await guideFonts(), ['loaded'], 'standalone guides include their own Roboto face');
    assert.deepEqual(await geometry(), original, 'SVG cannot trigger wrapping');
    assert.ok(await guide('lane').count());
    await page.locator('button').first().evaluate(el => { el.innerHTML = '<span>Draft</span>'; });
    await settle();
    assert.notEqual(await page.locator('button').first().evaluate(el => getComputedStyle(el).outlineStyle), 'dotted');

    await fixture('<div dir="rtl" id="flow" class="dev-orbit" o-layout="orbit" style="gap:12px;padding:4px 12px">' +
      ['One', 'Two', 'Three', 'Four'].map(t => '<button>' + t + '</button>').join('') + '</div>');
    assert.equal(await guide('lane').count(), 1);
    assert.equal(await guide('bounds').count(), 4);
    const first = page.locator('button').first();
    await first.evaluate(el => { el.style.transform = 'scale(7)'; });
    await settle();
    assert.equal(await guide('item-overflow').count(), 1, 'final painted boxes can exceed the packer bounds');
    assert.equal(await guide('item-overlap').count(), 2);
    await first.evaluate(el => { el.style.transform = ''; });
    await settle();
    assert.equal(await guide('item-overlap').count(), 0);
    await page.locator('button').nth(1).focus();
    assert.match(await guide('readout').textContent(), /orbit.*#1.*90°.*gap 12.*Nearest box  [0-9.]+ px/);
    assert.ok(await guide('readout').evaluate(group => {
      const width = group.querySelector('rect').getBBox().width;
      return [...group.querySelectorAll('text')].every(row =>
        getComputedStyle(row).fontFamily.includes('Orbit Guides Roboto') && row.getComputedTextLength() < width - 8);
    }), 'proportional readouts fit their backgrounds');
    const flow = page.locator('#flow');
    await flow.evaluate(el => { el.style.width = '110px'; });
    await settle();
    assert.match(await guide('reason').textContent(), /Flexbox fallback.*area/);
    assert.equal(await guide('lane').count(), 0);
    await flow.evaluate(el => { el.style.width = '300px'; });
    await settle();
    assert.equal(await guide('reason').count(), 0);
    assert.ok(await page.locator('button').nth(1).evaluate(el => el === document.activeElement));
    await page.locator('button').first().evaluate(el => { el.onclick = () => el.setAttribute('aria-pressed', 'true'); });
    await page.locator('button').first().click();
    assert.equal(await page.locator('button').first().getAttribute('aria-pressed'), 'true');
    await flow.evaluate(el => el.setAttribute('o-layout', 'grid'));
    await settle();
    assert.equal(await host.count(), 0);
    assert.deepEqual(await guideFonts(), [], 'the last inspector releases its font');
    await flow.evaluate(el => { el.setAttribute('o-layout', 'orbit'); el.style.position = 'static'; });
    await settle();
    assert.match(await guide('reason').textContent(), /position: static/);
    await flow.evaluate(el => el.classList.remove('dev-orbit'));
    await settle();
    assert.equal(await host.count(), 0);

    await fixture('<div class="dev-orbit" o-layout="orbit" style="width:310px;gap:6px">' +
      '<button style="width:64px;height:36px">Day</button>'.repeat(14) + '</div>');
    assert.ok(await guide('lane').count() > 1, 'one guide per packed radius');

    await fixture(system('<div class="orbit-8"><div class="satellite angle-0" o-repeat="2"></div></div>'));
    assert.equal(await guide('satellite-overlap').count(), 2);
    assert.ok(warnings.some(w => w.includes('Satellites on .orbit-8 overlap')));
    const label = '<div class="satellite angle-0"><span class="capsule" style="white-space:nowrap">Very long label</span></div>';
    await fixture(system('<div class="orbit-12">' + label.repeat(2) + '</div>'));
    assert.equal(await guide('label-overlap').count(), 2);
    assert.equal(await guide('label-overflow').count(), 1);
    await page.locator('.satellite').last().evaluate(el => el.remove());
    await settle();
    assert.equal(await guide('label-overlap').count(), 0);
    await fixture(system('<div class="orbit-8" o-layout="spiral"><i class="satellite" o-repeat="4"></i></div>'));
    const spiral = await guide('curve').getAttribute('d');
    assert.ok(spiral.split('L').length >= 190);
    await page.locator('.orbit-8').evaluate(el => { el.setAttribute('o-layout', 'path'); el.setAttribute('o-path', 'M0 20 Q40 100 100 20'); });
    await settle();
    assert.notEqual(await guide('curve').getAttribute('d'), spiral);
    await fixture(system('<div class="orbit-8" o-layout="force"><i id="hub" class="satellite"></i><i class="satellite" o-attract="hub"></i></div>'));
    assert.equal(await guide('spring').count(), 1);

    await fixture(system('<div class="orbit-8" o-layout="helix"><i class="satellite orbit-lit" o-repeat="12"></i></div>', 'o-camera', 'depth'));
    assert.equal(await guide('helix').count(), 1);
    const selected = page.locator('.satellite').nth(3);
    await selected.hover();
    assert.match(await guide('readout').textContent(), /helix.*#3.*xyz.*screen/);
    const projection = await guide('radius').getAttribute('d');
    await page.locator('.bigbang').evaluate(el => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key:'ArrowRight', bubbles:true }));
    });
    await page.waitForFunction(before => document.querySelector('[data-orbit-inspector]').shadowRoot
      .querySelector('[data-guide=radius]')?.getAttribute('d') !== before, projection);
    assert.notEqual(await guide('radius').getAttribute('d'), projection);
    assert.equal(await guide('satellite-overlap').count(), 0);

    await fixture('<div id="host" class="dev-orbit"></div>');
    await page.evaluate(async css => {
      const root = document.querySelector('#host').attachShadow({ mode: 'open' });
      root.innerHTML = '<style>' + css + '</style><div o-layout="orbit"><button>Shadow</button></div>';
      Orbit.refresh(root);
      await Orbit.ready(root);
    }, css);
    assert.equal(await host.count(), 1);
    await page.locator('#host').evaluate(el => el.remove());
    await settle();
    assert.equal(await host.count(), 0);
    await page.reload();
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: dev });
    await page.addScriptTag({ content: js });
    await fixture(system('<div class="orbit-8"></div>'));
    assert.equal(await guide('lane').count(), 1, 'inspector can load before the runtime');
    await fixture('');
    assert.equal(await host.count(), 0);
    assert.deepEqual(errors, []);
    // With the development build loaded, structure is checked on the whole
    // page: a mistake needs no class to be found.
    warnings.length = 0;
    await fixture('<div class="bigbang"><div class="gravity-spot range-400"><p id="adrift">Adrift</p>' +
      '<div class="orbit-6 from-365"><div class="orbit-2"></div><b>loose</b><div class="satellite spin-lock"><i>turned</i></div>' +
      '<div class="satellite angle-361"><span>fine</span></div><div class="satellite"><div class="orbit-3"></div></div></div></div></div>' +
      '<ul o-layout="orbit" class="range-400"><li>first</li><li class="angle-90">second</li></ul>');
    await settle();
    for (const pattern of [/<p> is in a \.gravity-spot but not on a ring/, /\.range-400 on <div \.gravity-spot\.range-400> does nothing: range-N goes from 0 to 360/,
      /\.from-365 on <div \.orbit-6\.from-365> does nothing/, /<div \.orbit-2> is inside another ring/, /<b> is not placed by its ring/,
      /<i> sits directly in a \.satellite\.spin-lock/, /<div \.orbit-3> is a ring directly in a \.satellite.*wrap its rings: <div class="gravity-spot">/,
      /\.angle-361 on <div \.satellite\.angle-361> does not place it: angle-N goes from 0 to 360/, /\.range-400 on <ul \.range-400> does nothing: range-N goes from 0 to 360/,
      /\.angle-90 on <li \.angle-90> does not place it: an o-layout="orbit" container places its items in the order they are written/]) {
      assert(warnings.some(text => pattern.test(text)), `the development build warns: ${pattern}`);
    }
    assert.equal(warnings.length, 10, 'and about nothing else');
    assert.equal(await host.count(), 0, 'the inspector and the outlines stay with .dev-orbit');
    assert.equal(await page.locator('#adrift').evaluate(el => getComputedStyle(el).outlineStyle), 'none');
    console.log(name + ': optional inspector, geometry, fallback, guides, projection and release passed');
  } finally { await browser.close(); }
}
