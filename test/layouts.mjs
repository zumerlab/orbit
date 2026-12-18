// Run with the local docs server. Exercise all three previews and the site editor.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/zumerlab.js', route => route.fulfill({ body: '' }));
  await page.route('https://api.github.com/**', route => route.fulfill({ json: {} }));
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5174}/layouts.html`);
  const demo = page.locator('figure[data-title="Weekly schedule"]');
  assert.equal(await demo.locator('[data-js], [data-tab=js]').count(), 0);
  const week = demo.frameLocator('iframe');
  const schedule = week.locator('#week');
  await week.locator('[data-orbit-flow]').waitFor();
  assert.equal(await schedule.locator(':scope > label').count(), 7);
  await week.getByRole('checkbox', { name: 'Tue' }).check();
  for (const mode of ['flex', 'grid', 'orbit']) {
    await week.locator('button[value="' + mode + '"]').click();
    await schedule.evaluate(() => Orbit.ready());
    assert.equal(await schedule.getAttribute('o-layout'), mode);
    assert.ok(await week.getByRole('checkbox', { name: 'Tue' }).isChecked());
    if (mode === 'orbit') assert.ok(await schedule.evaluate(el => el.hasAttribute('data-orbit-flow')));
    else assert.equal(await schedule.evaluate(el => getComputedStyle(el).display), mode);
  }
  // Each example has a separate editor. Its language buttons toggle the
  // same panel and expose which source is open to assistive technology.
  const ids = await page.locator('figure.example .code').evaluateAll(nodes => nodes.map(node => node.id));
  assert.ok(ids.every(Boolean) && new Set(ids).size === ids.length);
  const html = demo.getByRole('button', { name: 'HTML', exact: true });
  const stylesheet = demo.getByRole('button', { name: 'CSS', exact: true });
  const editor = demo.locator('textarea');
  for (const button of [html, stylesheet]) {
    assert.equal(await button.getAttribute('aria-controls'), ids[0]);
    assert.equal(await button.getAttribute('aria-expanded'), 'false');
  }
  await html.press('Enter');
  assert.equal(await html.getAttribute('aria-expanded'), 'true');
  const original = await editor.inputValue();
  assert.match(original, /id="week" o-layout="orbit"/);
  // Tab and Shift+Tab leave the editor without modifying the example.
  for (const key of ['Tab', 'Shift+Tab']) {
    await editor.press(key);
    assert.ok(await editor.evaluate(el => document.activeElement !== el));
    assert.equal(await editor.inputValue(), original);
  }
  await stylesheet.press('Space');
  assert.equal(await html.getAttribute('aria-expanded'), 'false');
  assert.equal(await stylesheet.getAttribute('aria-expanded'), 'true');
  assert.equal(await editor.getAttribute('aria-label'), 'Weekly schedule · CSS');
  await stylesheet.press('Enter');
  assert.equal(await stylesheet.getAttribute('aria-expanded'), 'false');
  assert.ok(await editor.isHidden());
  const examples = page.locator('.comparison figure.example');
  assert.equal(await examples.count(), 3);
  const [flex, grid, wheel] = [0, 1, 2].map(i => examples.nth(i).frameLocator('iframe'));
  for (const frame of [flex, grid, wheel]) {
    await frame.getByRole('radio').first().waitFor();
    assert.deepEqual(await frame.locator('label').allTextContents(), ['Rose', 'Gold', 'Leaf', 'Mint', 'Blue', 'Plum']);
  }

  // Use the grid with a pointer, then the wheel with the keyboard.
  await grid.getByRole('radio', { name: 'Gold' }).check();
  await wheel.locator('input[value="50"]:checked').waitFor({ state: 'attached' });
  await wheel.getByRole('radio', { name: 'Gold' }).press('ArrowRight');
  for (const frame of [flex, grid, wheel]) {
    await frame.locator('input[value="110"]:checked').waitFor({ state: 'attached' });
    assert.match(await frame.locator('output').innerText(), /110°/);
  }

  const orbit = examples.last();
  await orbit.locator('[data-tab="html"]').click();
  assert.match(await orbit.locator('textarea').inputValue(), /class="orbit-9"/);
  await examples.nth(1).locator('[data-tab="css"]').click();
  assert.equal(await page.locator('figure.example.open').count(), 1);
  const css = examples.nth(1).locator('textarea');
  const paletteFrame = await grid.locator('body').elementHandle().then(el => el.ownerFrame());
  const refreshed = page.waitForEvent('framenavigated', f => f === paletteFrame);
  await css.fill((await css.inputValue()).replace('repeat(3, 1fr)', 'repeat(2, 1fr)'));
  await refreshed;
  assert.equal(await grid.locator('.palette').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 2);
  await grid.locator('input[value="110"]:checked').waitFor({ state: 'attached' });
  assert.ok(await grid.getByRole('radio', { name: 'Leaf' }).isChecked(), 'choice survived edit');
  await page.setViewportSize({ width: 320, height: 760 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const frame of [week, flex, grid, wheel]) {
    // A sandboxed frame outside the viewport can defer its resize callback.
    await frame.owner().scrollIntoViewIfNeeded();
    await frame.locator('body').evaluate(() => Orbit.ready());
    assert.ok(await frame.locator('body').evaluate(el =>
      el.scrollHeight <= innerHeight && el.scrollWidth <= innerWidth));
  }
  assert.deepEqual(errors, []);
  console.log('Layout comparison passed.');
} finally {
  await browser.close();
}
