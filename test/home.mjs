// Run with the local docs server. Skip the real seven-second slideshow delay.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/zumerlab.js', route => route.fulfill({ body: '' }));
  await page.route('https://api.github.com/**', route => route.fulfill({ json: {} }));
  await page.clock.install();
  const url = 'http://127.0.0.1:' + (process.env.PORT ?? 5174) + '/';
  await page.goto(url);
  const stage = page.locator('#showcase-screen');
  const active = stage.locator('iframe.on');
  const play = page.getByRole('button', { name: 'Play slideshow' });
  const pause = page.getByRole('button', { name: 'Pause slideshow' });
  const expectStill = async name => {
    await page.clock.fastForward(8000);
    assert.equal(await active.getAttribute('title'), name);
    assert.ok(await play.isVisible());
  };

  const sky = stage.locator('iframe[title="Orbital observatory"]').contentFrame();
  const motion = () => sky.locator('.path, #system .globe').evaluateAll(elements =>
    [...new Set(elements.map(el => getComputedStyle(el).animationPlayState))]);
  await sky.locator('#system.running').waitFor();
  assert.deepEqual(await motion(), ['running']);
  const view = () => sky.locator('#system').evaluate(el =>
    ['--o-yaw', '--o-pitch'].map(key => parseFloat(el.style.getPropertyValue(key))));
  const initial = await view();
  await page.clock.fastForward(500);
  const [yaw, pitch] = await view();
  assert.equal(yaw, initial[0]);
  assert.ok(pitch > initial[1]);
  await pause.click();
  assert.deepEqual(await motion(), ['paused']);
  const paused = await view();
  await page.clock.fastForward(500);
  assert.deepEqual(await view(), paused);
  await play.click();
  assert.deepEqual(await motion(), ['running']);
  assert.ok(await pause.isVisible());
  await page.clock.fastForward(7500);
  assert.equal(await active.getAttribute('title'), 'Speedometer');
  assert.equal(await stage.locator('iframe:not([inert])').count(), 1);
  assert.deepEqual(await motion(), ['paused']);

  // Leaving the frame must not resume rotation.
  await stage.hover();
  await page.mouse.move(0, 0);
  await expectStill('Speedometer');
  await play.click();
  await page.clock.fastForward(7500);
  assert.equal(await active.getAttribute('title'), 'Depth layers');
  await pause.click();
  await expectStill('Depth layers');

  await play.press('Space');
  await page.locator('#showcase-link').focus();
  await page.locator('h1').click();
  await expectStill('Depth layers');
  await play.press('Enter');
  await active.contentFrame().locator('body').dispatchEvent('pointerdown', { pointerType: 'pen' });
  await expectStill('Depth layers');

  await page.setViewportSize({ width: 320, height: 760 });
  await play.tap();
  await stage.tap();
  await expectStill('Depth layers');
  await page.locator('#showcase .dots [aria-label="Radar"]').tap();
  await expectStill('Radar');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  await play.tap();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await play.waitFor();
  await expectStill('Radar');
  await page.reload();
  await expectStill('Orbital observatory');
  assert.deepEqual(await view(), [0, 0]);
  assert.equal(await sky.locator('#system').evaluate(el => el.classList.contains('running')), false);
  await page.locator('[data-view-set="orbit"]').tap();
  await page.locator('.orbit-view .sys-r').waitFor();
  await play.tap();
  await page.clock.fastForward(7500);
  assert.equal(await active.getAttribute('title'), 'Speedometer');
  await pause.tap();
  await expectStill('Speedometer');

  // Both views should take the keyboard straight to the first editable layout.
  const compare = page.getByRole('link', { name: 'Compare layouts', exact: true });
  const heading = page.locator('#first-layout');
  for (const mode of ['orbit', 'page']) {
    if (mode === 'page') await page.goto(url);
    await compare.press('Enter');
    await page.waitForURL('**#first-layout', { timeout: 5000 });
    assert.equal(new URL(page.url()).hash, '#first-layout');
    assert.equal(new URL(page.url()).searchParams.get('view'), mode === 'orbit' ? 'orbit' : null);
    assert.ok(await heading.evaluate(el => document.activeElement === el));
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('.layout-switch button').first().evaluate(el => document.activeElement === el));
  }

  // "What it is for" says each use has a working example. Every name there
  // must open one: a page of the site, a filter of the catalog or one of its
  // pieces. A second page, so the catalog runs on the real clock.
  const uses = await page.locator('.uses a').evaluateAll(links => links.map(a => [a.textContent, a.href]));
  assert.equal(await page.locator('.uses > li').count(), 6);
  assert.ok(uses.length >= 6, 'links to examples: ' + uses.length);
  const visit = await browser.newPage();
  visit.on('pageerror', error => errors.push(error.message));
  await visit.route('**/zumerlab.js', route => route.fulfill({ body: '' }));
  for (const [name, href] of uses) {
    await visit.goto('about:blank');
    const response = await visit.goto(href);
    assert.equal(response.status(), 200, name + ' → ' + href);
    const target = new URL(href).hash.slice(1);
    if (!target) continue;
    // In the catalog a hash names a filter or opens a piece. An unknown one shows everything.
    const landed = await visit.waitForFunction(hash => document.body.dataset.tab === hash
      || document.querySelector('dialog#detail[open] h2')?.textContent, target, { timeout: 5000 }).catch(() => null);
    assert.ok(landed, name + ' opens nothing at ' + href);
  }
  await visit.close();
  assert.deepEqual(errors, []);
  console.log('Home slideshow, first layout navigation and ' + uses.length + ' example links passed.');
} finally {
  await browser.close();
}
