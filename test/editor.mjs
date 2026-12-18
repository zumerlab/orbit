// Run against the docs server. Keep the clipboard and CodePen local to the test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';

const base = 'http://127.0.0.1:' + (process.env.PORT || 5174);
for (const name of (process.env.BROWSERS || 'chromium').split(',')) {
  const browser = await ({ chromium, firefox, webkit })[name].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/zumerlab.js', route => route.fulfill({ body: '' }));
    await page.route('https://api.github.com/**', route => route.fulfill({ json: {} }));
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText(value) { window.copied = value; } }, configurable: true });
      HTMLFormElement.prototype.submit = function () {
        window.submitted = { action: this.action, data: JSON.parse(new FormData(this).get('data')) };
      };
    });
    await page.goto(base + '/');
    for (const prop of ['og:image', 'twitter:image']) {
      const tag = await page.locator('meta[property="' + prop + '"],meta[name="' + prop + '"]').getAttribute('content');
      assert.equal(tag, 'https://zumerlab.com/orbit/assets/orbit-social.png');
    }
    const png = readFileSync(new URL('../docs/assets/orbit-social.png', import.meta.url));
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    assert.equal(await page.locator('meta[name="twitter:card"]').getAttribute('content'), 'summary_large_image');

    const fig = page.locator('figure.example').first();
    const frame = fig.frameLocator('iframe');
    const code = fig.locator('.code textarea');
    const act = action => fig.locator('[data-act="' + action + '"]');
    const original = await code.inputValue();
    assert.ok(await code.isVisible());
    assert.match(original, /^<nav o-layout="orbit"/);
    await fig.scrollIntoViewIfNeeded();
    const links = frame.locator('nav a');
    await frame.locator('nav[data-orbit-flow]').waitFor();
    assert.equal(await links.count(), 4);
    await links.first().evaluate(el => { window.firstLink = el; });
    for (const mode of ['flex', 'grid', 'orbit']) {
      await fig.locator('button[value="' + mode + '"]').press('Enter');
      await frame.locator('nav[o-layout="' + mode + '"]').waitFor();
      assert.ok(await links.first().evaluate(el => el === window.firstLink));
      assert.equal(await code.inputValue(), original.replace('"orbit"', '"' + mode + '"'));
    }
    await links.first().click();
    const edit = original.replace('Work', 'Café ☕');
    await code.fill(edit);
    await page.reload();
    await fig.scrollIntoViewIfNeeded();
    await frame.getByText('Café ☕').waitFor();
    assert.equal(await code.inputValue(), edit);
    await act('pen').click();
    const pen = await page.evaluate(() => window.submitted);
    assert.equal(pen.action, 'https://codepen.io/pen/define');
    assert.equal(pen.data.html, edit);
    assert.match(pen.data.js_external, /orbit\.min\.js/);
    assert.match(pen.data.css, /o-layout/);
    await act('share').click();
    await page.waitForFunction(() => window.copied);
    const link = await page.evaluate(() => window.copied);
    assert.ok(link.startsWith(base + '/playground.html#'));
    const saved = await page.evaluate(url => readSharedExample(new URL(url).hash), link);
    assert.deepEqual([saved.html, saved.height], [edit, 320]);
    assert.match(saved.css, /o-layout/);
    assert.equal(saved.js, '');
    await act('reset').click();
    await page.reload();
    assert.equal(await code.inputValue(), original);

    await page.goto(link);
    assert.equal(await code.inputValue(), edit);
    assert.equal(await fig.locator('iframe').getAttribute('srcdoc'), null);
    await act('run').click();
    await frame.getByText('Café ☕').waitFor();
    assert.equal(await fig.locator('iframe').getAttribute('sandbox'), 'allow-scripts');
    assert.equal(await frame.locator('body').evaluate(() => self.origin), 'null');
    await links.first().click();
    await frame.getByText('Café ☕').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto(base + '/playground.html#v1=invalid');
    await page.getByText('This link is incomplete', { exact: false }).waitFor();
    assert.equal(await page.locator('iframe').count(), 0);

    await page.goto(base + '/kit/status.html');
    await fig.locator('[data-tab="html"]').click();
    const data = await code.inputValue();
    await code.fill(data.replace('}', ''));
    await fig.getByText(/<o-status> invalid JSON in "data"/).waitFor();
    await frame.getByText('no items', { exact: true }).waitFor();
    await act('reset').click();
    await fig.locator('.example-error').waitFor({ state: 'hidden' });
    await frame.locator('.ok-status-seg').first().waitFor();
    await act('pen').click();
    assert.match(await page.evaluate(() => window.submitted.data.html), /type="module".*orbit-kit\.js/);
    await act('share').click();
    await page.waitForFunction(() => window.copied);
    await page.goto(await page.evaluate(() => window.copied));
    await act('run').click();
    await frame.locator('.ok-status-seg').first().waitFor();
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: null }));
    await act('copy').click();
    await fig.locator('.manual-copy').waitFor();
    assert.ok((await fig.locator('.manual-copy').inputValue()).includes(data));

    // Include executable examples, nested pages, blocked storage and clipboard.
    await page.goto(base + '/');
    const dial = page.locator('figure.example').nth(1);
    await dial.locator('[data-tab=js]').click();
    const script = dial.locator('.code textarea');
    const source = (await script.inputValue()) + '\ndocument.body.dataset.ran = "yes";';
    await page.evaluate(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('Unavailable'); } });
      Object.defineProperty(navigator, 'clipboard', { value: null });
    });
    await script.fill(source);
    await dial.getByText('Not saved', { exact: true }).waitFor();
    await dial.locator('[data-act=share]').click();
    await dial.locator('.manual-copy').waitFor();
    await page.goto(await dial.locator('.manual-copy').inputValue());
    assert.equal(await fig.locator('iframe').getAttribute('srcdoc'), null);
    await fig.locator('[data-tab=js]').click();
    assert.equal(await code.inputValue(), source);
    await act('run').click();
    await frame.locator('body[data-ran=yes]').waitFor();
    assert.ok(await page.evaluate(() => !document.body.dataset.ran));
    assert.deepEqual(errors, []);
    console.log(name + ': social metadata, layout switch, drafts, reset, share, Kit errors and Pen export passed');
  } finally {
    await browser.close();
  }
}
