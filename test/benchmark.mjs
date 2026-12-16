// Requires the local docs server. Durations vary with the host and display.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/zumerlab.js', route => route.fulfill({ body: '' }));
  await page.route('https://api.github.com/**', route => route.fulfill({ json: {} }));
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5174}/demos/benchmark.html`);
  const run = page.locator('#run');
  const save = page.locator('#save');
  const vectors = page.locator('#fixture .vector');
  await page.evaluate(() => Orbit.ready());
  assert.equal(await vectors.count(), 500);
  await page.locator('[data-count="100"]').click();
  await page.evaluate(() => Orbit.ready());
  assert.equal(await vectors.count(), 100);
  assert.ok(await save.isDisabled());

  await run.click();
  await page.getByRole('button', { name: 'Stop' }).click();
  await page.waitForSelector('#run:not(.running)');
  assert.ok(await save.isDisabled(), 'a partial run cannot be exported');

  await page.locator('#trials').selectOption('3');
  await run.click();
  await page.waitForSelector('#save:enabled', { timeout: 120000 });
  assert.equal(await vectors.count(), 2000);
  assert.equal(await page.locator('td i').count(), 6);

  const download = page.waitForEvent('download');
  await save.click();
  const stream = await (await download).createReadStream();
  let json = '';
  for await (const chunk of stream) json += chunk;
  const { results, environment } = JSON.parse(json);
  assert.deepEqual(results.map(r => r.vectors), [100, 500, 2000]);
  assert.ok(environment.diameter > 0 && environment.userAgent);
  for (const row of results) {
    assert.equal(row.samples.length, 3);
    for (const key of ['first', 'update']) {
      const [min, median, max] = row.samples.map(pair => pair[key]).sort((a, b) => a - b);
      assert.ok(min >= 0 && Number.isFinite(max));
      assert.deepEqual(row[key], { median, min, max });
    }
  }
  assert.deepEqual(errors, []);
  console.log('Benchmark smoke test passed.');
} finally {
  await browser.close();
}
