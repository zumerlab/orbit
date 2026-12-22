// Run against the documentation server. The search finds what it should, and every result leads to its place.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const base = `http://127.0.0.1:${process.env.PORT ?? 5174}/`;
const pages = JSON.parse(await readFile(new URL('../docs/assets/search.json', import.meta.url), 'utf8'));

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const errors = [];
    const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    await context.route('**/zumerlab.js', route => route.fulfill({ body: '' }));
    await context.route('https://api.github.com/**', route => route.fulfill({ json: {} }));
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + 'craft/themes.html');

    const input = page.getByRole('combobox', { name: 'Search the docs' }), options = page.getByRole('option');
    await page.keyboard.press('/');
    await options.first().waitFor();
    assert.equal(await input.inputValue(), '', 'the key that opens it is not written in it');
    const first = async query => { await input.fill(query); return new URL(await options.first().getAttribute('href')).href.replace(base, ''); };
    for (const [query, place] of [
      ['o-travel', 'craft/declarative.html#travel'], ['<o-arc>', 'reference/arc.html'], ['<o-clock>', 'kit/clock.html'], ['knob', 'kit/knob.html'],
      ['install', 'install.html'], ['react', 'frameworks/react.html'], ['paint canvas', 'craft/declarative.html#canvas'], ['Default Theme', 'craft/themes.html#default-theme'],
      ['corsa', 'examples/index.html#corsa'], ['camra', 'craft/declarative.html#camera'],
    ]) assert.equal(await first(query), place, query);
    assert.match(await page.getByRole('dialog').getByRole('status').textContent(), /camra.*camera/);
    await input.fill('xqzw<b>');
    assert.equal(await options.count(), 0);
    assert.match(await page.getByRole('dialog').getByRole('status').textContent(), /Nothing for “xqzw<b>”/);

    // The arrows go around the list, and Enter follows the one they are at.
    await input.fill('camera');
    const active = () => input.getAttribute('aria-activedescendant');
    assert.equal(await active(), 'search-0');
    await input.press('ArrowDown');
    assert.equal(await active(), 'search-1');
    await input.press('ArrowUp');
    await input.press('ArrowUp');
    assert.equal(await active(), `search-${await options.count() - 1}`);
    await first('default theme');
    await input.press('Enter');
    await page.waitForURL('**/craft/themes.html#default-theme');
    assert.equal(await page.locator('dialog.search').evaluate(dialog => dialog.open), false);
    await page.keyboard.press('ControlOrMeta+k');
    await input.waitFor();
    await page.keyboard.press('Escape');
    await input.waitFor({ state: 'hidden' });

    // Every part of the index is in its page, under the same name.
    for (const [path, , , , parts] of pages) {
      if (path.includes('#')) continue;
      const ids = parts.map(([id]) => id).filter(Boolean);
      if (!ids.length || name !== 'chromium') continue;
      await page.goto(base + path, { waitUntil: 'domcontentloaded' });
      // The oldest demos are pages of their own, without the script of the site.
      if (!await page.locator('.search-open').count()) continue;
      const missing = await page.evaluate(ids => ids.filter(id => !document.getElementById(id)), ids);
      assert.deepEqual(missing, [], path);
    }

    const phone = await context.newPage();
    await phone.setViewportSize({ width: 390, height: 780 });
    await phone.goto(base + 'install.html');
    await phone.getByRole('button', { name: 'Search' }).click();
    await phone.getByRole('combobox').fill('from a cdn');
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 390, 'the page fits a phone');
    await phone.getByRole('option').first().click();
    await phone.waitForURL('**/install.html#from-a-cdn');
    const top = await phone.locator('#from-a-cdn').evaluate(heading => heading.getBoundingClientRect().top);
    assert(top > 40 && top < 160, `the heading is at ${top}px`);
    assert.deepEqual(errors, []);
    console.log(`search: ${pages.length} pages, passed in ${name}`);
  } finally { await browser.close(); }
}
