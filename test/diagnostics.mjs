import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.js', import.meta.url), 'utf8');
const browsers = (process.env.BROWSERS || 'chromium').split(',').map(name => name.trim());
const label = (text, cls = '') =>
  `<div class="satellite ${cls}"><div class="capsule">${text}</div></div>`;
const ring = (children, lane = 6) => `<div class="orbit-${lane}">${children}</div>`;
const system = (rings, cls = 'dev-orbit') =>
  `<div class="bigbang ${cls}" style="width:360px"><div class="gravity-spot">${rings}</div></div>`;

for (const name of browsers) {
  assert(playwright[name], `Unknown browser: ${name}`);
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage();
    const errors = [], warnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'warning' && message.text().startsWith('[orbit]')) warnings.push(message.text());
    });
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addStyleTag({ content: css + '\n.capsule { font: 16px monospace; white-space: nowrap; }' });
    await page.addScriptTag({ content: js });
    const fixture = async markup => {
      warnings.length = 0;
      await page.evaluate(html => {
        document.body.innerHTML = html;
        return Orbit.ready();
      }, markup);
    };
    const overlap = () => warnings.filter(text => text.includes('overlap'));
    const overflow = () => warnings.filter(text => text.includes('overflow'));

    // One dirty development system must not opt its production siblings in.
    await page.evaluate(() => {
      const rects = Range.prototype.getClientRects;
      window.measured = [];
      Range.prototype.getClientRects = function () {
        measured.push(this.toString());
        return rects.call(this);
      };
    });
    const crowded = ring(label('North', 'angle-0') + label('West', 'angle-0'));
    await fixture(system(crowded, '') + system(ring(label('South'))));
    const measured = await page.evaluate(() => measured);
    assert(measured.includes('South'));
    assert(!measured.includes('North'), 'a production label is never measured');
    assert.deepEqual(warnings, []);
    await page.evaluate(() => {
      document.querySelector('.bigbang').classList.add('dev-orbit');
      return Orbit.ready();
    });
    assert.equal(overlap().length, 1, 'enabling dev mode checks existing labels');
    assert.match(overlap()[0], /North.*orbit-6.*West.*orbit-6/);

    await fixture(system(ring(label('Alpha', 'angle-90')) + ring(label('Beta', 'angle-90'), 7)));
    assert.equal(overlap().length, 1, 'labels can cross between lanes of the same gravity spot');
    await fixture(system(ring(label('<span class="outward">Outside</span>'), 12)));
    assert.equal(overflow().length, 1, 'an outward child is checked against the bigbang');
    assert.match(overflow()[0], /Outside.*orbit-12.*bigbang/);

    await fixture(system(ring(label('A', 'angle-90') + label('B', 'angle-270'), 2)
      .replaceAll('class="capsule"', 'class="capsule" style="width:160px"')));
    assert.deepEqual(warnings, [], 'overlapping empty margins are not overlapping text');

    await fixture(system(ring(label('A', 'angle-90') + label('B', 'angle-270'), 2)));
    assert.deepEqual(warnings, []);
    await page.evaluate(() => {
      document.querySelector('.capsule').textContent = 'A very long station name';
      return Orbit.ready();
    });
    assert.equal(overlap().length, 1, 'text changes recheck the label even when the capsule width stays fixed');

    await fixture(system(ring(label('Dense', 'angle-0').repeat(120), 12)));
    await page.evaluate(() => { Orbit.refresh(); Orbit.refresh(); });
    assert.equal(overlap().length, 1, 'one overlap warning per system across refreshes');
    assert.equal(overflow().length, 1, 'one overflow warning per system across refreshes');

    const hidden = [
      '<span hidden>Hidden</span>',
      '<span style="visibility:hidden">Invisible</span>',
      '<span style="opacity:0"><b>Transparent</b></span>',
    ].map(text => label(text, 'angle-0')).join('');
    await fixture(system(ring(label('Visible', 'angle-0') + hidden)));
    assert.deepEqual(warnings, [], 'hidden content does not cause a collision');

    const nested = '<div class="satellite angle-0"><div class="gravity-spot">' +
      ring(label('Inner'), 0) + '</div></div>';
    await fixture(system(ring(label('Parent', 'angle-0') + nested)));
    assert.deepEqual(warnings, [], 'a nested system is independent of the surrounding labels');
    await fixture(system(ring('<div class="satellite"><div class="capsule">X</div><div class="capsule">Y</div></div>')));
    assert.deepEqual(warnings, [], 'layers in the same satellite can coincide');

    // A label needs no capsule: text directly in a satellite is checked too.
    await fixture(system(ring('<div class="satellite angle-0">North</div><div class="satellite angle-0"><b>West</b></div>')));
    assert.equal(overlap().length, 1, 'labels directly in their satellites are compared');
    assert.match(overlap()[0], /Labels "North" on \.orbit-6 and "West" on \.orbit-6 overlap/);
    await fixture(system(ring('<div class="satellite"><span class="outward">Outside</span></div>', 12)));
    assert.equal(overflow().length, 1, 'an outward label without a capsule is checked against the bigbang');
    assert.match(overflow()[0], /Outside.*orbit-12.*bigbang/);
    await fixture(system(ring(label('Parent', 'angle-0') + '<div class="satellite angle-0"><div class="gravity-spot">' +
      ring('<div class="satellite">Moon</div>', 0) + '</div></div>')));
    assert.deepEqual(warnings, [], 'a nested system with labels of its own stays independent');
    await fixture(system(ring('<div class="satellite angle-0">Planet<div class="gravity-spot">' +
      ring('<div class="satellite">Planet</div>', 0) + '</div></div>' + '<div class="satellite angle-0">Twin</div>')));
    assert.equal(overlap().length, 1, 'a label next to a nested system still counts');
    assert.match(overlap()[0], /Labels "Planet" on \.orbit-6 and "Twin" on \.orbit-6 overlap/);

    const disc = (cls, style = '', content = '') =>
      `<div class="satellite ${cls}" style="background:red;--o-size-ratio:1.6;${style}">${content}</div>`;
    const piles = ring(disc('angle-0').repeat(30)) + ring(disc('angle-90').repeat(10), 7);
    await fixture(system(piles, ''));
    assert.deepEqual(warnings, [], 'disc diagnostics are opt-in');
    await fixture(system(piles));
    await page.evaluate(() => Orbit.refresh());
    assert.equal(overlap().length, 1, 'one disc warning per gravity spot across refreshes');
    assert.match(overlap()[0], /Satellites on .orbit-6 overlap.*--o-size-ratio/);
    await fixture(system(ring(disc('angle-36') + disc('angle-54'))));
    assert.deepEqual(warnings, [], 'diagonally separated discs can have overlapping bounding boxes');
    await fixture(system(ring(disc('angle-0')) + ring(disc('angle-0'), 7)));
    assert.deepEqual(warnings, [], 'only sibling satellite bodies are compared');
    await fixture(system(ring(disc('angle-0') + disc('angle-0', 'background:transparent') +
      disc('angle-0', 'opacity:0') + disc('at-value') + disc('at-center').repeat(2) +
      disc('angle-0', '', '<div class="gravity-spot"></div>'))));
    assert.deepEqual(warnings, [], 'hidden discs, empty containers, nested systems and controls are skipped');
    await fixture(system(ring(disc('angle-0', '', '<div class="capsule">Red</div>').repeat(2))));
    assert.equal(overlap().length, 1, 'labeled discs get only the label warning');
    assert.match(overlap()[0], /Labels/);

    // 3D diagnostics are opt-in. Only controls on direct children belong to this ring.
    const depth = (rings, extra = '') => system(rings, 'dev-orbit ' + extra)
      .replace('class="gravity-spot"', 'class="gravity-spot depth"');
    const shape = (cls, styles = '') =>
      `<div class="orbit-8 ${cls}" style="${styles}">${label('One')}${label('Two')}</div>`;
    await fixture(system(shape('sphere helix', '--o-tilt-x:15px'), ''));
    assert.deepEqual(warnings, [], 'misplaced shapes are quiet outside developer mode');
    for (const cls of ['sphere', 'helix', 'cube']) {
      await fixture(system(shape(cls)));
      assert(warnings.some(message => message.includes('.' + cls) && message.includes('.gravity-spot.depth')));
    }
    await fixture(depth(shape('sphere helix')));
    assert.equal(warnings.filter(message => message.includes('both .sphere and .helix')).length, 1);
    await fixture(depth(shape('helix', '--o-tilt-x:30px')));
    assert(warnings.some(message => /--o-tilt-x.*CSS angle/.test(message)));
    await fixture(system(shape('', '--o-tilt-y:25deg')));
    assert(warnings.some(message => /--o-tilt-y.*depth/.test(message)));
    await fixture(depth(ring('<div class="satellite" style="--o-tilt-z:30deg;--o-z:40px"></div>')));
    assert(warnings.some(message => /satellite to .orbit-6/.test(message)));
    assert(warnings.some(message => /--o-z.*unitless/.test(message)));
    for (const attribute of ['style="--o-z:40"', 'data-depth="2"']) {
      await fixture(system(ring(`<div class="satellite" ${attribute}></div>`.repeat(10))));
      await page.evaluate(() => Orbit.refresh());
      assert.equal(warnings.filter(message => message.includes('outside .gravity-spot.depth')).length, 1);
    }

    await fixture(depth(shape('sphere', '--o-tilt-z:.25turn') + shape('helix', '--o-tilt-y:calc(45deg / 2)') +
      ring('<div class="satellite" style="--o-z:-40"></div><div class="satellite" data-depth="1"></div>') +
      crowded, 'orbit-camera'));
    assert.deepEqual(warnings, [], 'valid 3D controls and intentional projected overlaps are quiet');
    await fixture(depth('<div class="orbit-5" data-depth="2"></div><div class="orbit-7" style="--o-z:20"></div>'));
    assert.deepEqual(warnings, [], 'existing layer stacks do not need a camera or 3D layout class');

    const probe = '<span data-orbit-measure></span>';
    await fixture(system(ring(probe + '<div class="satellite">' + probe + '</div>')));
    assert.deepEqual(warnings, [], 'projection probes are not layout children');

    // A host outside the observed shadow root can enable diagnostics.
    await page.evaluate(({ css, markup }) => {
      const host = document.createElement('div');
      host.className = 'dev-orbit';
      document.body.replaceChildren(host);
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = '<style>' + css + '</style>' + markup;
      Orbit.refresh(root);
    }, { css, markup: system(crowded, '') });
    assert.equal(overlap().length, 1, 'diagnostics follow the host across a shadow boundary');

    // A gravity spot at the top of a shadow root sits in its host.
    warnings.length = 0;
    await page.evaluate(css => {
      const host = document.createElement('div');
      host.className = 'bigbang';
      host.style.width = '300px';
      document.body.replaceChildren(host);
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = '<style>' + css + '</style><div class="gravity-spot"><div class="orbit-6"><div class="satellite"></div></div></div>';
      Orbit.refresh(root);
    }, css);
    assert.deepEqual(warnings, [], 'a .bigbang host holds the system of its shadow root');

    // An o-layout that does nothing where it is says so, once.
    await fixture('<ul o-layout="ring"><li>One</li></ul><ul o-layout="orbti"><li>One</li></ul><ul o-layout="orbit"><li>One</li></ul>' +
      '<ul o-layout="flex"><li>One</li></ul><ul o-layout="grid"><li>One</li></ul><div o-layout="sphere"><i></i></div>' +
      '<div o-layout="grid cube"><i></i></div>' + system('<div class="orbit-6" o-layout="list"><div class="satellite"></div></div>', ''));
    assert.equal(warnings.length, 2, warnings.join('\n'));
    assert(warnings[0].includes('o-layout="ring" does nothing on <ul>') && warnings[0].includes('<div class="orbit" o-layout="ring">'),
      'a lane layout on a plain container names the structure it needs');
    assert(warnings[1].includes('o-layout="orbti" does nothing on <ul>') && !warnings[1].includes('lane') &&
      warnings[1].includes('orbit, flex, grid, sphere, cube, helix, torus or cartesian'), 'a misspelt layout lists the ones a container takes');
    await page.evaluate(() => Orbit.refresh());
    assert.equal(warnings.length, 2, 'the same mistake warns once');
    assert.deepEqual(errors, [], `${name} has no page errors`);
    console.log(`${name}: dev-orbit label, satellite, depth and layout diagnostics passed`);
  } finally {
    await browser.close();
  }
}
