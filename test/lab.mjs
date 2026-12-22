// Run against the documentation server. Every experiment of the Lab opens, runs and says nothing in the console.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import * as playwright from 'playwright';

const base = `http://127.0.0.1:${process.env.PORT ?? 5174}/lab/`;
const pages = readdirSync(new URL('../docs/lab/', import.meta.url)).filter(file => file.endsWith('.html') && file !== 'index.html');

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const errors = [];
    const open = async (url, options) => {
      const page = await browser.newPage(options);
      page.on('pageerror', error => errors.push(url + ': ' + error.message));
      page.on('console', message => { if (['warning', 'error'].includes(message.type()) && !/willReadFrequently|downloadable font/.test(message.text())) errors.push(url + ': ' + message.text()); });
      await page.route('**/zumerlab.js', route => route.fulfill({ body: '' }));
      await page.route('https://api.github.com/**', route => route.fulfill({ json: {} }));
      await page.goto(base + url);
      return page;
    };

    // Each page has a card, with a picture that loads, and each card leads to a page.
    const index = await open('', { viewport: { width: 390, height: 844 } });
    const cards = await index.locator('.cards a').evaluateAll(links => links.map(link => link.getAttribute('href')));
    assert.deepEqual(cards.sort(), pages.sort());
    await index.locator('.cards').scrollIntoViewIfNeeded();
    await index.waitForFunction(() => [...document.querySelectorAll('.cards img')].every(image => image.naturalWidth > 0));
    assert.equal(await index.evaluate(() => document.documentElement.scrollWidth), 390, 'the page fits a phone');
    await index.close();

    // The example of the page runs as it is written, with the build of the Lab.
    const copy = await open('');
    const example = await copy.locator('pre code').textContent();
    await copy.goto('about:blank');
    await copy.route('https://zumerlab.com/orbit/lab/**', async route => {
      const response = await copy.request.get(route.request().url().replace('https://zumerlab.com/orbit/lab/', base));
      await route.fulfill({ response });
    });
    await copy.setContent('<!doctype html>' + example);
    await copy.waitForFunction(() => {
      const canvas = document.querySelector('canvas');
      return canvas && canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data.filter((value, i) => i % 4 === 3 && value).length > 400;
    });
    await copy.close();

    for (const viewport of [{ width: 390, height: 844 }, { width: 1200, height: 700 }]) {
      const primes = await open('primes.html', { viewport });
      const clock = primes.locator('#clock');
      await primes.waitForFunction(() => document.getElementById('clock').getAttribute('o-paused') === null && t > .3);
      await primes.locator('#play').click();
      const at = async second => { await clock.evaluate((ring, second) => ring.setAttribute('o-progress', second / 56), second); await primes.waitForTimeout(120); };
      // Every prime that the count has reached is in its hop: half a turn as wide as itself, at 14px for each number.
      await at(9);
      const [hopping, worst] = await primes.evaluate(() => {
        const v = reached(9), seen = [...document.querySelectorAll('#hops .orbit-12 > *')].map((mark, i) => [mark, runners[i].n]).filter(([, n]) => n <= v);
        return [seen.length, Math.max(...seen.map(([mark, n]) => Math.abs(Orbit.position(mark).x + 14 * n / 4 - 14 * n / 2 * Math.sin(Math.PI * (v / n % 1))) / n))];
      });
      assert(hopping === 30 && worst < .02, `${hopping} primes hop, ${worst}px away for each number`);
      await primes.getByRole('button', { name: '13' }).click();
      await primes.waitForTimeout(900);
      const { panX, panY } = await primes.evaluate(() => document.getElementById('sky')[Symbol.for('zumer.orbit.camera.v1')].state);
      const straight = viewport.width < viewport.height;
      assert(Math.abs((straight ? -panY : panX) * 300000 - 13) < .1, `the camera looks at the 13: ${panX * 300000}, ${panY * 300000}`);
      await at(48);
      assert(await primes.locator('#say p.on').textContent().then(text => text.includes('280 straight rays')));
      await primes.close();
    }

    // Without motion it opens on the last picture, paused.
    const still = await open('primes.html', { reducedMotion: 'reduce' });
    await still.waitForFunction(() => document.querySelector('#say p.on')?.textContent.includes('280 straight rays'));
    assert.equal(await still.evaluate(() => document.getElementById('clock').hasAttribute('o-paused')), true);
    assert.deepEqual(errors, []);
    console.log(`lab: ${pages.length} experiment, passed in ${name}`);
  } finally {
    await browser.close();
  }
}
