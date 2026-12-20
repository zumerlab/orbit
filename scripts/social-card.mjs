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
  // Render the editable example itself, without its editor or controls.
  const example = new URL('examples/wireframe.html', docs);
  const source = await readFile(example, 'utf8');
  await page.goto(example.href);
  await page.setContent(`<!doctype html>
    <link rel="stylesheet" href="../assets/site.css">
    <link rel="stylesheet" href="../orbit/orbit.css">
    <script src="../orbit/orbit.js"></script><body></body>`);
  await page.evaluate(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    document.body.innerHTML = doc.querySelector('[data-html]').textContent;
    const style = document.createElement('style');
    style.textContent = doc.querySelector('[data-css]').textContent;
    document.head.append(style);
  }, source);
  await page.addStyleTag({ content: `
    .stage {
      grid-template-rows: 1fr;
      justify-items: end;
      padding: 0 74px;
      background: radial-gradient(ellipse at 76% 50%, #123453, #070d18 66%);
    }
    .stage > .planet { width: 500px; box-shadow: inset 0 0 0 2px #bdeeff; }
    .globe > .orbit-12 { border: 4px solid #c8f5ff; }
    .controls { display: none; }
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
  await page.screenshot({ scale: 'css', path: fileURLToPath(new URL('assets/orbit-social.png', docs)) });
} finally {
  await browser.close();
}
