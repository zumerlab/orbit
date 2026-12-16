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
  const examples = page.locator('figure.example');
  assert.equal(await examples.count(), 3);
  const [flex, grid, wheel] = [0, 1, 2].map(i => examples.nth(i).frameLocator('iframe'));
  for (const frame of [flex, grid, wheel]) {
    await frame.getByRole('radio').first().waitFor();
    assert.deepEqual(await frame.locator('label').allTextContents(), ['Rose', 'Gold', 'Leaf', 'Mint', 'Blue', 'Plum']);
  }

  // Use the grid with a pointer, then the wheel with the keyboard.
  await grid.getByRole('radio', { name: 'Gold' }).check();
  assert.ok(await wheel.getByRole('radio', { name: 'Gold' }).isChecked());
  await wheel.getByRole('radio', { name: 'Gold' }).press('ArrowRight');
  for (const frame of [flex, grid, wheel]) {
    assert.ok(await frame.getByRole('radio', { name: 'Leaf' }).isChecked());
    assert.match(await frame.locator('output').innerText(), /110°/);
  }

  const orbit = examples.last();
  await orbit.locator('[data-tab="html"]').click();
  assert.match(await orbit.locator('textarea').inputValue(), /class="orbit-9"/);
  await examples.nth(1).locator('[data-tab="css"]').click();
  assert.equal(await page.locator('figure.example.open').count(), 1);
  const css = examples.nth(1).locator('textarea');
  await css.fill((await css.inputValue()).replace('repeat(3, 1fr)', 'repeat(2, 1fr)'));
  await page.waitForFunction(() => {
    const doc = document.querySelectorAll('iframe.preview')[1].contentDocument;
    const grid = doc?.querySelector('.palette');
    return grid && getComputedStyle(grid).gridTemplateColumns.split(' ').length === 2;
  });
  assert.ok(await grid.getByRole('radio', { name: 'Leaf' }).isChecked(), 'choice survived edit');
  await page.setViewportSize({ width: 320, height: 760 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const frame of [flex, grid, wheel]) {
    assert.ok(await frame.locator('body').evaluate(el =>
      el.scrollHeight <= innerHeight && el.scrollWidth <= innerWidth));
  }
  assert.deepEqual(errors, []);
  console.log('Layout comparison passed.');
} finally {
  await browser.close();
}
