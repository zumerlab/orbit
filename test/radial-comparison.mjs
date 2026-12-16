// Independent reproducer. Measure the rendered boxes rather than the captions.
import assert from 'node:assert/strict';
import * as playwright from 'playwright';

const source = new URL('../proposals/radial-layout/comparison.html', import.meta.url);
for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage();
    await page.goto(source.href);
    const supported = !(await page.locator('#unsupported').isVisible());
    const bearings = id => page.locator(id).evaluate(container => {
      const box = container.getBoundingClientRect();
      return Array.from(container.children).filter(item => item.offsetWidth).map(item => {
        const r = item.getBoundingClientRect();
        const x = r.left + r.width / 2 - box.left - box.width / 2;
        const y = r.top + r.height / 2 - box.top - box.height / 2;
        return Math.round(360 + Math.atan2(x, -y) * 180 / Math.PI) % 360;
      });
    });
    for (const width of [320, 1024]) {
      await page.setViewportSize({ width, height: 830 });
      for (const hide of [false, true, false]) {
        await page.locator('#hide-b').setChecked(hide);
        // The checkbox changes a :has() rule. Let the resize observer report
        // that B stopped generating a box before waiting for the layout.
        await page.evaluate(async () => {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          await Orbit.ready();
        });
        const four = [0, 90, 180, 270];
        if (supported) assert.deepEqual(await bearings('#css'), hide ? [0, 180, 270] : four);
        assert.deepEqual(await bearings('#orbit'), hide ? [0, 120, 240] : four);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
    }
    console.log(name + ': radial redistribution passed, CSS sibling functions supported = ' + supported);
  } finally { await browser.close(); }
}
