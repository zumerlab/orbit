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

    // The grains of a slice go to the wells and come back, all of them, and the picture stops.
    const pie = await open('grains.html', { viewport: { width: 390, height: 780 } });
    const lit = selector => pie.evaluate(selector => {
      const arc = document.querySelector(selector), canvas = document.querySelector('#pie canvas'), box = canvas.getBoundingClientRect(), scale = canvas.width / box.width;
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height), ring = arc.parentElement.getBoundingClientRect();
      const inside = (x, y) => Math.hypot(x / scale + box.left - ring.left - ring.width / 2, y / scale + box.top - ring.top - ring.height / 2) < ring.width / 2 * 1.6;
      let count = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 40 && inside(i / 4 % canvas.width, Math.floor(i / 4 / canvas.width))) count++;
      return count;
    }, selector);
    await pie.waitForTimeout(2200);
    const full = await lit('#whole o-arc');
    assert(full > 4000, `${full} pixels of grains in the pie`);
    await pie.getByRole('button', { name: 'Coffee' }).click();
    await pie.waitForTimeout(2200);
    assert.equal(await pie.locator('#say').textContent(), '33% in winter');
    const wells = await lit('#wells o-arc');
    assert(wells > 1500, `${wells} pixels of grains in the wells`);
    await pie.keyboard.press('Escape');
    await pie.waitForTimeout(2200);
    const again = await lit('#whole o-arc');
    assert(Math.abs(again / full - 1) < .05, `${full} pixels before, ${again} after`);
    assert.equal(await pie.evaluate(() => document.documentElement.scrollWidth), 390, 'the pie fits a phone');
    await pie.close();

    // Without motion it opens on the last picture, paused.
    const still = await open('primes.html', { reducedMotion: 'reduce' });
    await still.waitForFunction(() => document.querySelector('#say p.on')?.textContent.includes('280 straight rays'));
    assert.equal(await still.evaluate(() => document.getElementById('clock').hasAttribute('o-paused')), true);
    assert.deepEqual(errors, []);
    console.log(`lab: ${pages.length} experiments, passed in ${name}`);
  } finally {
    await browser.close();
  }
}
