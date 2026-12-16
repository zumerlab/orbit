// Run against the documentation server. The index reuses each published page's source.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';

const base = `http://127.0.0.1:${process.env.PORT ?? 5174}/examples/index.html`;
for (const name of (process.env.BROWSERS || 'chromium').split(',')) {
  const browser = await ({chromium, firefox, webkit})[name].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 810 } });
    const errors = [];
    page.on('pageerror', error => errors.push([page.url(), error.message]));
    await page.route('**/zumerlab.js', route => route.fulfill({ body: '' }));
    await page.route('https://api.github.com/**', route => route.fulfill({ json: {} }));
    page.setDefaultTimeout(8000);
    await page.goto(base);
    const tiles = page.locator('#gallery .tile');
    const detail = page.locator('#detail');
    const preview = detail.frameLocator('.preview');
    await tiles.first().waitFor();
    const total = await tiles.count();
    assert.equal(total, await page.locator('#directory a.card').count() + 20);
    assert.ok(total >= 69);
    const order = await tiles.locator('h2').allTextContents();
    await page.getByRole('button', {name:'List', exact:true}).click();
    await page.locator('#gallery.list').waitFor();
    await page.getByRole('button', {name:'Grid', exact:true}).click();
    await tiles.first().locator('.love').click();
    await page.locator('.clock-tile .love').first().click();
    await page.locator('.dash-tile .love').first().click();
    await page.locator('.gallery-tabs a[href="#favorites"]').click();
    await page.locator('body[data-tab="favorites"]').waitFor();
    assert.equal(await tiles.count(), 3);
    await page.locator('.example-tile .open').click();
    await preview.locator('#head').waitFor();
    await detail.locator('.dismiss').click();
    await page.locator('.clock-tile .love').click();
    await page.locator('.dash-tile .love').click();
    await page.locator('.example-tile .love').click();
    await page.locator('#gallery .empty').waitFor();

    await page.locator('#categories').click();
    await page.locator('#topics a[href="#orbit-3"]').click();
    await page.locator('body[data-tab="orbit-3"]').waitFor();
    await page.locator('#topics').waitFor({state:'hidden'});
    await tiles.first().waitFor();
    assert.equal(await tiles.count(), 6);
    await tiles.first().locator('.open').click();
    await preview.getByRole('button', { name: 'Spiral' }).click();
    await preview.locator('#head[o-layout="spiral"]').waitFor();
    await preview.getByRole('slider').press('Home');
    await preview.locator('#head .satellite:nth-child(55):last-child').waitFor({state:'attached'});
    await detail.locator('summary').click();
    await detail.locator('[data-tab="html"][aria-expanded=true]').waitFor();
    assert.ok(page.url().endsWith('#heliotrope/source'));
    const area = detail.locator('textarea');
    await area.fill((await area.inputValue()).replace('o-repeat="377"', 'o-repeat="100"'));
    await preview.locator('#head .satellite:nth-child(100):last-child').waitFor({state:'attached'});
    await detail.locator('.dismiss').click();

    await page.locator('.gallery-tabs a[href="#all"]').click();
    await tiles.nth(total - 1).waitFor({state:'attached'});
    await tiles.first().locator('.open').click();
    const names = new Set();
    for (let i = 0; i < total; i++) {
      const title = await detail.locator('h2').textContent();
      names.add(title);
      assert.equal(title, order[i], 'Next follows gallery order');
      if (await detail.getAttribute('data-kind') !== 'example') {
        await detail.locator('summary').click();
        await detail.locator('[data-tab="html"][aria-expanded=true]').waitFor();
        assert.match(await area.inputValue(), /bigbang/, title);
        if (i + 1 < total) await detail.locator('[data-step="1"]').click();
        continue;
      }
      await preview.locator('.bigbang, [o-layout]').first().waitFor({state: 'attached'});
      assert.ok(await detail.locator('.live > a').getAttribute('href'));
      await preview.locator('body').evaluate(el => el.ownerDocument.defaultView.Orbit.ready());
      if (title === 'Filament') {
        await preview.getByText('Sphere', {exact:true}).click();
        await preview.locator('#wire[o-layout="sphere"]').waitFor({state:'attached'});
      } else if (title === 'Escapement') {
        await preview.getByLabel('Pause').check();
        await preview.locator('#drive[o-paused]').waitFor({state:'attached'});
      } else if (title === 'Circuit') {
        await preview.locator('#lap').press('End');
        assert.equal(await preview.locator('footer b').innerText(), '100%');
        assert.equal(await preview.locator('#route .past').count(), 140);
      } else if (title === 'Chord wheel') {
        await preview.getByRole('button', {name:'D', exact:true}).click();
        await preview.getByLabel('Chord quality').selectOption({label:'Minor'});
        await preview.getByRole('button', {name:'Grid'}).click();
        assert.match(await preview.locator('output').innerText(), /D.*F.*A/);
        assert.equal(await preview.locator('#notes').getAttribute('o-layout'), 'grid');
      } else if (title === 'Archipelago') {
        await preview.getByLabel('Gravity').press('End');
        assert.equal(await preview.locator('#sea').getAttribute('o-gravity'), '5');
      } else if (title === 'Molecules in 3D') {
        const model = preview.locator('#model');
        const yaw = () => model.evaluate(el => el.style.getPropertyValue('--o-yaw'));
        const initial = await yaw();
        await model.press('ArrowRight');
        assert.notEqual(await yaw(), initial);
        await preview.getByText('Reset view').click();
        assert.equal(await yaw(), initial);
        await preview.getByLabel('Labels').check();
        await model.locator('.capsule').first().waitFor();
        await preview.getByLabel('Hydrogen').uncheck();
        assert.equal(await model.locator('.satellite').count(), 14);
        assert.equal(await model.locator('.rod').count(), 19);
        assert.equal(await preview.locator('output').innerText(), 'C₈H₁₀N₄O₂');
        for (const [molecule, atoms, rods] of [
          ['Methane', 5, 4], ['Water', 3, 2], ['Benzene', 12, 15],
          ['Theobromine', 21, 26], ['Theophylline', 21, 26], ['Caffeine', 24, 29],
        ]) {
          await preview.getByLabel('Molecule', {exact:true}).selectOption(molecule);
          assert.equal(await model.locator('.satellite').count(), atoms, molecule);
          assert.equal(await model.locator('.rod').count(), rods, molecule);
        }
      } else if (title === 'Caffeine and its relatives') {
        await preview.getByLabel('Atom IDs').check();
        assert.equal(await preview.locator('#C5 .atom').textContent(), 'C5');
        await preview.getByLabel('Compound').selectOption('Theobromine');
        assert.equal(await preview.locator('#group1 .atom').textContent(), 'H');
        await preview.getByLabel('Compound').selectOption('Theophylline');
        assert.equal(await preview.locator('#group7 .atom').textContent(), 'H');
        assert.equal(await preview.locator('[o-link].double').count(), 4);
      } else if (title === 'Benzene ring isomers') {
        await preview.getByText('1,3 meta').click();
        await preview.locator('#arm[o-center="c3"]').waitFor({state:'attached'});
        await preview.getByText('Resorcinol').waitFor();
        await preview.getByText('1,4 para').click();
        await preview.locator('#arm[o-center="c4"]').waitFor({state:'attached'});
        await preview.getByText('Hydroquinone').waitFor();
      }
      const counts = {
        'Knob': ['#ticks .vector', 21], 'Half gauge': ['#cells o-arc', 20],
        'Fuel gauge': ['#minor .vector', 17], 'Dashed progress': ['#dashes o-arc', 10],
        'LED knob': ['#leds .satellite', 11], 'Caffeine and its relatives': ['[o-link]', 15],
        'Benzene ring isomers': ['[o-link]', 8],
        'Spending breakdown': ['#legend li', 5], 'Radar': ['#list li', 5],
      };
      if (counts[title]) {
        const [selector, count] = counts[title];
        assert.equal(await preview.locator(selector).count(), count, title);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), title);
      assert.ok(await detail.evaluate(el => el.scrollWidth <= el.clientWidth + 1), title);
      for (const select of await detail.locator('select').all()) {
        await select.selectOption({index: 1});
        await preview.locator('.bigbang, [o-layout]').first().waitFor({state:'attached'});
        if (title === 'Caffeine and its relatives') {
          await preview.locator('.bonds .side').nth(10).waitFor({state:'attached'});
        }
      }
      await detail.locator('summary').click();
      await detail.locator('[data-tab="html"][aria-expanded=true]').waitFor();
      assert.match(await area.inputValue(), /bigbang|o-layout/, title);
      if (i + 1 < total) await detail.locator('[data-step="1"]').click();
    }
    assert.equal(names.size, total);
    assert.deepEqual(errors, []);
    console.log(`${name}: ${total} examples, variants, editor and shared favorites passed`);
  } finally {
    await browser.close();
  }
}
