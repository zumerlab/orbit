// Rebuild the homepage social card with the checked-in demo and fonts.
// Run node scripts/social-card.mjs after npm ci and npx playwright install chromium.
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const docs = new URL('../docs/', import.meta.url);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    deviceScaleFactor: 2, viewport: { width: 1200, height: 630 }, colorScheme: 'dark', reducedMotion: 'reduce',
  });
  // Use the twelve lanes and labels from “How Orbit thinks”.
  const example = new URL('universe.html', docs);
  const source = await readFile(example, 'utf8');
  await page.goto(example.href);
  await page.setContent(`<!doctype html>
    <link rel="stylesheet" href="./assets/site.css">
    <link rel="stylesheet" href="./orbit/orbit.css">
    <script src="./orbit/orbit.js"></script><body></body>`);
  await page.evaluate(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    document.body.innerHTML = doc.querySelector('[data-html]').textContent;
    for (const [lane, step, label] of [[6, 90, 270], [12, 45, 90]]) {
      const ring = document.querySelector('.orbit-' + lane);
      ring.querySelector('.satellite').className = 'satellite angle-' + label;
      for (let angle = 0; angle < 360; angle += step) {
        if (angle === label) continue;
        ring.insertAdjacentHTML('beforeend', `<div class="satellite angle-${angle}"><div class="capsule tile"></div></div>`);
      }
    }
  }, source);
  await page.addStyleTag({ content: `
    body {
      display: grid;
      place-items: center end;
      height: 100vh;
      padding-right: 112px;
      background: radial-gradient(ellipse at 76% 50%, #123453, #070d18 66%);
    }
    .bigbang { width: 460px; aspect-ratio: 1; }
    .gravity-spot > div { border: 1px solid #79c9ff38; }
    .gravity-spot .half, .gravity-spot .edge { border: 3px solid #53ddff; }
    .gravity-spot::before {
      content: ''; position: absolute; width: 24px; aspect-ratio: 1;
      border-radius: 50%; background: white; box-shadow: 0 0 32px #53ddff;
    }
    .tile { width: 36px; aspect-ratio: 1; background: #53ddff; border-radius: 9px; }
    .half .tile { background: white; }
    .gravity-spot .tag {
      width: max-content; height: auto; aspect-ratio: auto; padding: 6px 12px; border-radius: 8px; white-space: nowrap;
      color: #53ddff; background: #0b2037; border: 2px solid currentColor; font: 700 24px/1.2 var(--font);
    }
    .gravity-spot .half .tag { color: white; }
    .promo { position: absolute; inset: 109px auto auto 75px; color: white; }
    .brandline { display: flex; align-items: center; gap: 16px; font: 650 63px/1 var(--font); letter-spacing: -.055em; }
    .brandline svg { margin-left: -5px; width: 73px; height: 73px; color: #53ddff; }
    .message { margin: 53px 0 71px -3px; font: 660 77px/1.02 var(--font); letter-spacing: -.055em; }
    .message span { display: block; color: #53ddff; }
    .options { display: flex; align-items: center; gap: 37px; }
    .options span { display: flex; align-items: center; gap: 12px; font: 500 30px/1 var(--font); color: #b9cdeb; letter-spacing: -.035em; }
    .options span:last-child { color: #53ddff; }
    .options i { width: 36px; height: 36px; gap: 4px; align-items: center; grid-template-columns: 1fr 1fr; }
    .options b { width: 100%; aspect-ratio: 1; background: currentColor; border-radius: 3px; }
    .options [o-layout="flex"] b { width: 6px; height: 22px; border-radius: 2px; }
    .options [o-layout="orbit"] { gap: 0; width: 40px; height: 40px; }
    .options [o-layout="orbit"] b { width: 10px; border-radius: 50%; }
  ` });
  const mark = await readFile(new URL('brand/orbit-mark-light.svg', docs), 'utf8');
  await page.evaluate(async mark => {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="promo">
        <div class="brandline">${mark}Orbit</div>
        <div class="message">Radial layouts<span>for HTML.</span></div>
        <div class="options">
          <span><i o-layout="flex"></i>Flexbox</span>
          <span><i o-layout="grid"></i>Grid</span>
          <span><i o-layout="orbit"></i>Orbit</span>
        </div>
      </div>`);
    for (const icon of document.querySelectorAll('.options i')) icon.innerHTML = '<b></b>'.repeat(4);
    await Orbit.ready();
    await document.fonts.ready;
  }, mark);
  await page.locator('.options [data-orbit-flow]').waitFor({ state: 'visible' });
  for (const [lane, color] of [[6, 'rgb(255, 255, 255)'], [12, 'rgb(83, 221, 255)']]) {
    const label = page.locator(`.orbit-${lane} .tag`);
    if (await label.evaluate(el => getComputedStyle(el).color) !== color) {
      throw new Error(`Unexpected text color on orbit-${lane}`);
    }
  }
  await page.screenshot({ scale: 'css', path: fileURLToPath(new URL('assets/orbit-social.png', docs)) });
} finally {
  await browser.close();
}
