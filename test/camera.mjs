import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import * as playwright from 'playwright';
import * as sass from 'sass';

// Build from source without touching dist.
const project = fileURLToPath(new URL('..', import.meta.url));
const css = sass.compile(`${project}/src/orbit.scss`).css;
const built = await build({ absWorkingDir: project, entryPoints: ['src/orbit.js'], bundle: true, write: false, format: 'iife' });
const js = built.outputFiles[0].text;

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(value => value.trim())) {
  assert(playwright[name], `Unknown browser: ${name}`);
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent(`<!doctype html>
      <style>#scene { width: 320px; height: 200px; --o-yaw: .125turn; --o-zoom: calc(1 + .25) }</style>
      <div class="bigbang orbit-camera" id="scene" aria-label="Model" style="--o-pitch: 15deg; touch-action:pan-y">
        <div class="gravity-spot depth">
          <div class="orbit-6"><div class="satellite orbit-billboard" style="--o-z: -35"><div class="capsule"><button>Pick</button></div></div></div>
        </div>
      </div>`);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: js });
    const scene = page.locator('#scene');
    const read = () => page.evaluate(() => handle.state);
    const initial = { yaw: 45, pitch: 15, zoom: 1.25, perspective: 1200 };
    await scene.evaluate(box => {
      window.changes = [];
      window.handle = Orbit.camera(box, {
        perspective: 1200,
        onChange(state) { changes.push({ ...state }); state.pitch = 100; },
      });
      handle.state.yaw = -42;
    });
    assert.deepEqual(await read(), initial, 'CSS defaults, explicit overrides and independent state snapshots');
    assert.equal(await scene.getAttribute('tabindex'), '0');
    assert.equal(await scene.getAttribute('aria-label'), 'Model');
    await page.evaluate(() => handle.set({ pitch: 100, zoom: -1, perspective: Infinity, yaw: NaN }));
    // A zoom has to be positive. Its limits are for the visitor (see camera-pan.mjs), not for the page.
    assert.deepEqual(await read(), { ...initial, pitch: 89 });
    await page.evaluate(() => handle.set({ pitch: 90 }));
    assert.deepEqual(await page.evaluate(() => changes), [{ ...initial, pitch: 89 }],
      'one change notification for a batch, none for a no-op');
    await page.evaluate(() => handle.set({ pitch: -90, zoom: 11, perspective: 0 }));
    assert.deepEqual(await read(), { ...initial, pitch: -89, zoom: 11, perspective: 1 });
    assert.deepEqual(await scene.evaluate(box => ['yaw','pitch','zoom','perspective'].map(key =>
      box.style.getPropertyValue('--o-' + key).trim())), ['45deg','-89deg','11','1']);
    await page.evaluate(() => handle.reset());
    assert.deepEqual(await read(), initial);

    const wheel = (ctrlKey, selector = '#scene') => page.locator(selector).evaluate((target, ctrl) =>
      target.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, ctrlKey: ctrl, cancelable: true, bubbles: true })), ctrlKey);
    assert(await wheel(true), 'the unfocused camera leaves zoom to the browser');
    await scene.focus();
    assert(await wheel(false), 'ordinary scrolling passes through');
    assert.equal(await wheel(true), false, 'Ctrl+wheel zooms the focused camera');
    assert((await read()).zoom > initial.zoom);
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp');
    assert.deepEqual(await read(), { ...initial, yaw: 50, pitch: 20 });
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('+');
    assert((await read()).zoom > initial.zoom);
    await page.keyboard.press('-');
    assert.deepEqual(await read(), initial);

    // Negative Z is intentional. The camera surface must never swallow a rear button.
    const pick = page.locator('button');
    await pick.evaluate(button => button.addEventListener('click', () => { button.textContent = 'OK'; }));
    await pick.click({ timeout: 2000 });
    assert.equal(await pick.textContent(), 'OK');
    await pick.focus();
    await page.keyboard.press('ArrowLeft');
    const button = await pick.boundingBox();
    await page.mouse.move(button.x + button.width / 2, button.y + button.height / 2);
    await page.mouse.down();
    await page.mouse.move(230, 140);
    await page.mouse.up();
    assert.deepEqual(await read(), initial, 'arrow keys and drags on a button belong to the button');
    await page.mouse.move(45, 130);
    await page.mouse.down();
    await page.mouse.move(85, 100);
    await page.mouse.up();
    const rotated = await read();
    assert(rotated.yaw > initial.yaw && rotated.pitch > initial.pitch, 'drag right and up');
    assert(await scene.evaluate(box => box.matches(':focus')), 'pointer activity focuses the keyboard control');
    await page.mouse.move(110, 170);
    assert.deepEqual(await read(), rotated, 'pointerup stops the drag');

    await page.mouse.down();
    await page.mouse.move(125, 160);
    const last = await read();
    await page.evaluate(() => { handle.destroy(); handle.destroy(); handle.reset(); });
    await page.mouse.move(235, 160);
    await page.mouse.up();
    assert.deepEqual(await read(), last, 'destroy during capture releases the pointer and cancels updates');
    assert.deepEqual(await scene.evaluate(box => [
      box.hasAttribute('tabindex'), box.hasAttribute('data-orbit-interactive'), box.classList.contains('orbit-camera'),
      box.style.getPropertyValue('--o-yaw'), box.style.getPropertyValue('--o-pitch').trim(), box.style.touchAction,
    ]), [false, false, true, '', '15deg', 'pan-y'], 'destroy restores the original markup and inline styles');

    await scene.evaluate(box => {
      box.classList.remove('orbit-camera');
      box.tabIndex = 3;
      Orbit.camera(box);
      window.handle = Orbit.camera(box, { interactive: false, yaw: 25 });
      box.focus();
    });
    await page.keyboard.press('ArrowRight');
    assert(await wheel(true));
    assert.deepEqual(await read(), { ...initial, yaw: 25, perspective: 900 }, 'a passive controller replaces the old controls');
    await page.evaluate(() => { handle.set({ yaw: 42 }); });
    assert.equal((await read()).yaw, 42);
    await page.evaluate(() => handle.destroy());
    assert.deepEqual(await scene.evaluate(box => [box.tabIndex, box.classList.contains('orbit-camera')]), [3, false]);
    assert.deepEqual(errors, []);
    console.log(`${name}: camera state, controls, focus, nested buttons and cleanup passed`);
  } finally {
    await browser.close();
  }
}
