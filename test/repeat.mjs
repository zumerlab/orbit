import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.js', import.meta.url), 'utf8');

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(value => value.trim())) {
  assert(playwright[name], `Unknown browser: ${name}`);
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage();
    const errors = [], warnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'warning' && message.text().includes('o-repeat')) warnings.push(message.text());
    });
    await page.setContent(`<!doctype html><div class="bigbang" style="width:300px"><div class="gravity-spot">
      <div class="orbit-10">
        <i id="tick" class="vector" o-repeat="72"></i>
        <div class="satellite" o-repeat="4"><div class="capsule" id="label">N</div></div>
      </div>
      <div class="orbit"><div class="side" o-repeat="6"></div></div>
      <div class="orbit-8 range-180" id="segments"><o-arc id="segment" o-repeat="4">A</o-arc></div>
    </div></div>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const ready = () => page.evaluate(() => Orbit.ready());
    const count = selector => page.locator(selector).count();
    await ready();
    assert.equal(await count('.vector'), 72, 'includes the source and exceeds the static fallback');
    assert.equal(await count('.satellite .capsule'), 4, 'copies carry their content');
    assert.equal(await count('.side'), 6, 'sides work on an automatically numbered ring');
    assert.equal(await count('[o-repeat]'), 4, 'copies do not start their own groups');
    assert.equal(await count('#tick, #label, #segment'), 3, 'root and descendant IDs stay unique');
    assert.equal(await page.locator('.vector').last().evaluate(node => node.style.getPropertyValue('--o-layout-index')), '71');

    await page.evaluate(() => {
      window.source = document.querySelector('#tick');
      window.second = source.nextElementSibling;
      second.style.color = 'red';
      Orbit.repeat();
      Orbit.refresh();
    });
    await page.addScriptTag({ content: js });
    await ready();
    assert(await page.evaluate(() => source.nextElementSibling === second && second.style.color === 'red'),
      'repeated calls and repeated imports keep customized copies');
    await page.evaluate(() => source.setAttribute('o-repeat', '2'));
    await ready();
    assert.equal(await count('.vector'), 2, 'a smaller count removes excess copies');
    await page.evaluate(() => source.setAttribute('o-repeat', '5'));
    await ready();
    assert.equal(await count('.vector'), 5, 'a larger count fills in missing copies');
    assert(await page.evaluate(() => source.nextElementSibling === second), 'the first copy survives resizing');

    await page.evaluate(() => source.insertAdjacentHTML('afterend', '<i class="vector added" o-repeat="3"></i>'));
    await ready();
    assert.equal(await count('.vector'), 8, 'a second group can be inserted between existing nodes');
    assert(await page.evaluate(() => source.nextElementSibling === second), 'copies remain adjacent to the source');
    await page.evaluate(() => source.removeAttribute('o-repeat'));
    await ready();
    assert.equal(await count('.vector'), 4, 'removing the attribute keeps the original and the other group');
    await page.evaluate(() => document.querySelector('.added[o-repeat]').remove());
    await ready();
    assert.equal(await count('.vector'), 1, 'removing a source also removes its copies');
    await page.evaluate(() => source.setAttribute('o-repeat', '3'));
    await ready();
    assert.equal(await count('.vector'), 3, 'adding the attribute to an existing item triggers expansion');

    // Each custom element must draw its own SVG and share the authored range.
    const segments = page.locator('#segments > o-arc');
    const checkSegments = async total => {
      await ready();
      const cells = await segments.evaluateAll(arcs => arcs.map(arc => ({
        angle: arc.getAttributes().arcAngle,
        turn: parseFloat(getComputedStyle(arc).rotate),
        label: arc.shadowRoot.querySelector('textPath').textContent,
        painted: !!arc.shadowRoot.querySelector('#orbitShape').getAttribute('d'),
      })));
      assert.equal(cells.length, total);
      cells.forEach((cell, i) => assert.deepEqual(cell, {
        angle: 180 / total, turn: i * 180 / total, label: 'A', painted: true,
      }));
    };
    await checkSegments(4);
    await segments.first().evaluate(arc => arc.setAttribute('o-repeat', '6'));
    await checkSegments(6);
    await segments.first().evaluate(arc => arc.setAttribute('o-repeat', '2'));
    await checkSegments(2);
    await segments.first().evaluate(arc => arc.removeAttribute('o-repeat'));
    await checkSegments(1);
    await segments.first().evaluate(arc => arc.setAttribute('o-repeat', '3'));
    await checkSegments(3);
    await segments.first().evaluate(arc => arc.remove());
    await ready();
    assert.equal(await segments.count(), 0, 'removing the source clears its repeated arcs');

    const nested = await page.evaluate(() => {
      const template = document.createElement('template');
      template.innerHTML = `<div class="orbit-6"><div class="satellite" o-repeat="2">
        <div class="gravity-spot"><div class="orbit-2"><i class="vector" o-repeat="3"></i></div></div>
      </div></div>`;
      const fragment = template.content;
      Orbit.repeat(fragment);
      const totals = [fragment.querySelectorAll('.vector').length];
      fragment.querySelector('.satellite').setAttribute('o-repeat', '4');
      Orbit.repeat(fragment);
      totals.push(fragment.querySelectorAll('.vector').length);
      const copy = fragment.cloneNode(true);
      Orbit.repeat(copy);
      totals.push(copy.querySelectorAll('.vector').length);
      return totals;
    });
    assert.deepEqual(nested, [6, 12, 12], 'detached and cloned fragments each expand nested systems exactly once');

    await page.evaluate(styles => {
      const host = document.createElement('section');
      document.body.append(host);
      window.shadow = host.attachShadow({ mode: 'closed' });
      shadow.innerHTML = `<style>${styles}</style><div class="bigbang" style="width:200px"><div class="gravity-spot">
        <div class="orbit-9"><i class="vector" o-repeat="4"></i></div>
      </div></div>`;
      Orbit.refresh(shadow);
    }, css);
    assert.equal(await page.evaluate(() => shadow.querySelectorAll('.vector').length), 4);
    await page.evaluate(() => shadow.querySelector('.vector').setAttribute('o-repeat', '8'));
    await ready();
    assert.equal(await page.evaluate(() => shadow.querySelectorAll('.vector').length), 8, 'registered shadow roots observe count changes');
    assert.deepEqual(warnings, [], 'valid input produces no repeat warnings');

    const invalid = await page.evaluate(() => {
      const template = document.createElement('template');
      template.innerHTML = `<div class="orbit-4">
        ${['', '0', '-1', '2.5', '3x', '10001'].map(n => `<i class="vector" o-repeat="${n}"></i>`).join('')}
        <o-progress o-repeat="2"></o-progress>
      </div><i class="side" o-repeat="3"></i>`;
      Orbit.repeat(template.content);
      Orbit.repeat(template.content);
      return template.content.querySelectorAll('[data-orbit-copy]').length;
    });
    assert.equal(invalid, 0, 'invalid counts, elements and placements leave the source alone');
    assert.equal(warnings.length, 8, 'each invalid item warns only once');

    const total = await page.evaluate(() => {
      const template = document.createElement('template');
      template.innerHTML = `<div class="orbit-4"><div class="satellite" o-repeat="3">
        <div class="gravity-spot"><div class="orbit-2"><i class="vector" o-repeat="4000"></i></div></div>
      </div></div>`;
      Orbit.repeat(template.content);
      return template.content.querySelectorAll('.vector').length;
    });
    assert.equal(total, 3, 'nested repeats cannot multiply past the limit');
    assert.equal(warnings.length, 9, 'a nested limit warning is not duplicated on every copy');

    // Inside a copy, a label keeps its own field and a control its own
    // target. A reference to the rest of the page stays as written.
    const linked = await page.evaluate(async () => {
      document.body.innerHTML = `<p id="help">Shared help</p><div class="bigbang" style="width:300px"><div class="gravity-spot">
        <div class="orbit-6" id="lane">
          <div class="satellite" id="card" o-repeat="3" aria-labelledby="title">
            <b id="title">Level</b>
            <label for="level">Level</label><input id="level" aria-describedby="hint help">
            <small id="hint">From 0 to 10</small><em id="mark">note</em>
            <div class="bigbang" id="view" o-camera><div class="gravity-spot"><div class="orbit-2"><i class="satellite" o-repeat="2">
              <label for="inner">Inner</label><input id="inner">
            </i></div></div></div>
            <button o-reset="#view">Reset</button><button o-toggle="view:o-paused">Pause</button><button o-bind="lane:o-layout" value="list">List</button>
          </div>
        </div>
      </div></div>`;
      await Orbit.ready();
      const cards = [...document.querySelectorAll('#lane > .satellite')];
      const ids = [...document.querySelectorAll('[id]')].map(element => element.id);
      return {
        unique: new Set(ids).size === ids.length,
        cards: cards.map(card => {
          const input = card.querySelector(':scope > input'), label = card.querySelector(':scope > label');
          const [hint, help] = input.getAttribute('aria-describedby').split(' ');
          const view = card.querySelector(':scope > .bigbang');
          const inner = [...card.querySelectorAll('.orbit-2 > .satellite')];
          return {
            label: label.control === input,
            title: card.querySelector('#' + CSS.escape(card.getAttribute('aria-labelledby'))) === card.querySelector('b'),
            hint: card.querySelector('#' + CSS.escape(hint)) === card.querySelector('small'),
            help,
            reset: card.querySelector('[o-reset]').getAttribute('o-reset') === '#' + view.id,
            toggle: card.querySelector('[o-toggle]').getAttribute('o-toggle') === view.id + ':o-paused',
            bind: card.querySelector('[o-bind]').getAttribute('o-bind'),
            mark: card.querySelector('em').id,
            inner: inner.length === 2 && inner.every(item => item.querySelector('label').control === item.querySelector('input')),
          };
        }),
        original: ['card', 'title', 'level', 'hint', 'mark', 'view', 'inner'].map(id => !!document.getElementById(id)),
      };
    });
    assert.equal(linked.unique, true, 'no ID appears twice');
    assert.equal(linked.cards.length, 3);
    for (const [index, card] of linked.cards.entries()) {
      assert.deepEqual({ ...card, mark: undefined }, { label: true, title: true, hint: true, help: 'help', reset: true, toggle: true,
        bind: 'lane:o-layout', mark: undefined, inner: true }, `copy ${index} refers to its own elements`);
    }
    assert.deepEqual(linked.cards.map(card => card.mark), ['mark', '', ''], 'an ID that nothing in the copy uses is not repeated');
    assert.deepEqual(linked.original, [true, true, true, true, true, true, true], 'the original keeps its IDs');
    assert.deepEqual(errors, []);
    console.log(`${name}: o-repeat expansion, updates, references, fragments, shadow roots and diagnostics passed`);
  } finally {
    await browser.close();
  }
}
