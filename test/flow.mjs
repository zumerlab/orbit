import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const styles = `
  nav { width: 500px; height: 420px; gap: 16px; grid-template-columns: 1fr 1fr }
  nav > * { box-sizing: border-box; font: 14px/18px monospace; padding: 6px; border: 1px solid }
  nav a { display: inline-block }
  nav input { width: 88px }
`;
const menu = `<nav id="menu" o-layout="orbit">
  <a href="#home">Home</a>
  <input aria-label="Search" value="Start">
  <button>Projects</button>
  <button>Help</button>
  <button class="at-center">Go</button>
</nav>`;

function orbit(items, angles) {
  assert.equal(items.length, angles.length + 1);
  assert(items.every(item => item.position === 'absolute'), 'all controls use radial positioning');
  const center = items.at(-1);
  // WebKit rounds percentage translations of fractional-width controls.
  assert(center.radius < .5, 'the center child stays at the origin');
  for (const [i, expected] of angles.entries()) {
    const { angle, radius } = items[i];
    assert(radius > 0 && Math.abs(radius - items[0].radius) < .5, 'one radius');
    assert(Math.abs((angle - expected + 540) % 360 - 180) < .2, `expected ${expected}°, got ${angle}°`);
  }
  for (const [i, a] of items.entries()) {
    assert(a.inside, 'the control fits in the container');
    for (const b of items.slice(0, i)) {
      const dx = Math.max(a.left - b.right, b.left - a.right, 0);
      const dy = Math.max(a.top - b.bottom, b.top - a.bottom, 0);
      assert(Math.hypot(dx, dy) >= 15.9, 'each pair respects the CSS gap');
    }
  }
}

async function checkFallbackFocus(page) {
  const result = await page.evaluate(async css => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + css +
      'nav{width:650px;height:650px;gap:8px;overflow:auto}label{width:110px;height:42px;display:grid;place-items:center}' +
      '</style><nav dir="rtl" o-layout="orbit">' +
      '<label><input type="checkbox">Day</label>'.repeat(16) + '</nav>';
    const menu = root.querySelector('nav');
    const input = menu.lastElementChild.firstElementChild;
    const initialScroll = scrollY;
    const steps = [];
    const sample = async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Orbit.ready(root);
      const outer = menu.getBoundingClientRect();
      const inner = input.parentElement.getBoundingClientRect();
      steps.push({
        radial: menu.hasAttribute('data-orbit-flow'),
        focused: root.activeElement === input,
        visible: inner.top >= outer.top && inner.bottom <= outer.bottom,
        pageMoved: scrollY !== initialScroll
      });
    };
    Orbit.refresh(root);
    input.focus({ preventScroll: true });
    await sample();
    menu.style.width = '260px';
    menu.style.height = '200px';
    await sample();
    menu.scrollTop = 55;
    Orbit.refresh(root);
    await sample();
    const preserved = menu.scrollTop;
    menu.scrollTop = menu.scrollHeight;
    menu.style.width = '155px';
    await sample();
    menu.style.width = menu.style.height = '650px';
    await sample();
    host.remove();
    return { steps, preserved };
  }, css);
  assert.ok(result.steps.every(step => step.focused && !step.pageMoved), 'preserve focus and page scroll');
  assert.deepEqual(result.steps.map(step => step.radial), [true, false, false, false, true]);
  assert.deepEqual(result.steps.map(step => step.visible), [true, true, false, true, true],
    'keep the focused label visible on reflow unless the user scrolled away');
  assert.equal(result.preserved, 55, 'refresh respects manual scrolling away from the active input');
}

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // WebKit on macOS can reserve button traversal for Option+Tab.
    // Determine the native shortcut before Orbit or the fixture is loaded.
    let modifier = '';
    if (name === 'webkit' && process.platform === 'darwin') {
      await page.setContent('<input><button>Next</button><select></select>');
      await page.locator('input').focus();
      await page.keyboard.press('Tab');
      if (await page.evaluate(() => document.activeElement.matches('select'))) modifier = 'Alt+';
    }
    await page.setContent(`<!doctype html>${menu}
      <select o-bind="menu:o-layout">
        <option>orbit</option><option>flex</option><option>grid</option>
      </select>`);
    await page.addStyleTag({ content: css + styles });
    const nav = page.locator('body > nav');
    const ready = () => page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Orbit.ready();
    });
    const read = el => {
      const box = el.getBoundingClientRect();
      return [...el.children].filter(item => item.offsetWidth).map(item => {
        const rect = item.getBoundingClientRect();
        const x = rect.left + rect.width / 2 - box.left - box.width / 2;
        const y = rect.top + rect.height / 2 - box.top - box.height / 2;
        return { ...rect.toJSON(), position: getComputedStyle(item).position,
          angle: Math.atan2(x, -y) * 180 / Math.PI, radius: Math.hypot(x, y),
          inside: rect.left >= box.left && rect.right <= box.right && rect.top >= box.top && rect.bottom <= box.bottom };
      });
    };
    const snapshot = async () => { await ready(); return nav.evaluate(read); };
    const native = async (mode, message) => {
      assert.equal(await nav.evaluate(el => getComputedStyle(el).display), mode, message);
      const items = await nav.evaluate(read);
      assert.equal(items.length, 5, message);
      assert(items.every(item => item.position === 'static'), message);
      return items;
    };
    const full = [0, 90, 180, 270];

    // The CSS alone still leaves a usable menu before the runtime loads.
    const baseline = await native('flex', 'CSS fallback uses normal flow');
    assert(baseline.every((a, i) => a.inside && baseline.slice(0, i).every(b =>
      a.left >= b.right || b.left >= a.right || a.top >= b.bottom || b.top >= a.bottom)));
    await page.addScriptTag({ content: js });
    const first = await snapshot();
    orbit(first, full);
    assert(first[0].width < first[1].width && first[1].width === 88, 'intrinsic and explicit sizes');
    await nav.evaluate(el => { window.original = [...el.children]; });
    await nav.locator('input').fill('Keep me');
    for (const mode of ['flex', 'grid', 'orbit']) {
      await page.selectOption('select', mode);
      await ready();
      if (mode === 'orbit') orbit(await snapshot(), full);
      else await native(mode, 'switch to native ' + mode);
      assert(await nav.evaluate(el => original.every((node, i) => node === el.children[i]) &&
        document.activeElement === original[1] && original[1].value === 'Keep me'), 'preserve focus, nodes and edits');
      await page.keyboard.press(modifier + 'Tab');
      assert(await page.evaluate(() => document.activeElement === original[2]), 'Tab follows DOM order');
      await page.keyboard.press(modifier + 'Shift+Tab');
    }

    // A partial range is split as on a ring: one step for each item from the
    // start, or from end to end with .fit-range.
    await nav.evaluate(el => el.style.cssText = '--o-range:180deg; --o-from:90deg; --o-direction:-1');
    orbit(await snapshot(), [90, 45, 0, 315]);
    await nav.evaluate(el => el.classList.add('fit-range'));
    orbit(await snapshot(), [90, 30, 330, 270]);
    await nav.evaluate(el => el.classList.remove('fit-range'));
    await nav.evaluate(el => el.style.cssText = 'width:112px');
    await ready();
    await native('flex', 'insufficient width falls back to flex');
    assert.equal(await nav.getAttribute('o-layout'), 'orbit');
    await nav.evaluate(el => el.style.width = '500px');
    orbit(await snapshot(), full);

    // The same container can stop fitting solely because a label or gap grows.
    await nav.locator('input').evaluate(el => el.style.width = '460px');
    await ready();
    await native('flex', 'a wider child cannot share the ring with its center');
    await nav.locator('input').evaluate(el => el.style.width = '');
    orbit(await snapshot(), full);
    await nav.evaluate(el => el.style.gap = '210px');
    await ready();
    await native('flex', 'the gap alone can prevent a fit');
    await nav.evaluate(el => el.style.gap = '');
    orbit(await snapshot(), full);

    await nav.locator('button').first().evaluate(el => el.hidden = true);
    orbit(await snapshot(), [0, 120, 240]);
    await nav.locator('a').evaluate(el => el.remove());
    orbit(await snapshot(), [0, 180]);
    assert(await page.evaluate(() => !original[0].style.cssText.includes('--o-layout-')));
    await nav.evaluate(el => el.removeAttribute('o-layout'));
    await ready();
    assert.equal(await page.locator('[style*="--o-layout-"]').count(), 0, 'release authored elements');

    // A flex item needs a stable width after its children leave normal flow.
    // A content-sized container that would collapse keeps its native fallback.
    await page.evaluate(() => {
      const flex = document.body.appendChild(document.createElement('div'));
      flex.style.cssText = 'display:flex;width:350px';
      flex.innerHTML = '<div id="tools" o-layout="orbit"><svg width="32" height="32"></svg>' +
        '<button>Map</button><button>List</button></div>';
    });
    const tools = page.locator('#tools');
    await ready();
    assert.equal(await tools.evaluate(el => el.clientWidth), 350);
    assert.ok(await tools.evaluate(el => {
      const icon = el.firstElementChild.getBoundingClientRect();
      return Math.abs(icon.left + icon.width / 2 - el.getBoundingClientRect().left - 175) < 1;
    }));
    await tools.evaluate(el => el.style.width = 'fit-content');
    await ready();
    await ready();
    assert.equal(await tools.getAttribute('data-orbit-flow'), null);
    assert.ok(await tools.evaluate(el => el.clientWidth > 0));
    await tools.evaluate(el => el.style.width = '');
    await ready();
    assert.equal(await tools.getAttribute('data-orbit-flow'), '');

    // Percentage widths resolve against the padding box in absolute
    // positioning, but the content box in the wrapping fallback.
    await page.evaluate(() => {
      const padded = document.body.appendChild(document.createElement('div'));
      padded.id = 'padded';
      padded.setAttribute('o-layout', 'orbit');
      padded.style.cssText = 'width:300px;height:300px;padding:40px';
      padded.innerHTML = '<button style="width:80%;height:44px">Chapter</button>';
    });
    const padded = page.locator('#padded');
    const stable = async (width, position) => {
      await padded.evaluate((el, w) => { el.style.width = w + 'px'; }, width);
      await ready();
      const frames = await padded.evaluate(async el => {
        const samples = [];
        for (let i = 0; i < 6; i++) {
          await new Promise(resolve => requestAnimationFrame(resolve));
          samples.push(getComputedStyle(el.firstElementChild).position);
        }
        return samples;
      });
      assert.deepEqual(frames, Array(6).fill(position), 'no oscillation at ' + width + 'px');
    };
    await stable(300, 'static');
    await stable(500, 'absolute');
    await stable(300, 'static');

    await padded.evaluate(el => {
      el.style.cssText = 'width:180px;height:180px;gap:calc(10% + 20px)';
      el.innerHTML = '<button style="width:50px;height:50px">Tag</button>'.repeat(4);
    });
    await ready();
    assert.equal(await padded.getAttribute('data-orbit-flow'), null, '38px gap does not fit');
    await padded.evaluate(el => {
      el.style.gap = '8px';
      for (const child of el.children) child.style.margin = '12px';
    });
    await ready();
    assert((await padded.evaluate(read)).every(item => item.inside), 'margins cannot push controls outside');
    await padded.evaluate(el => { el.style.width = el.style.height = '320px'; });
    await ready();
    const spaced = await padded.evaluate(read);
    assert(spaced.every(item => item.inside && item.position === 'absolute'));
    assert(spaced.every(item => Math.abs(item.radius - 122) < .5), 'radius reserves both margins');

    // Mirroring logical padding and margins does not resize any border
    // box. Changing the inherited direction must still move the origin.
    await padded.evaluate(el => {
      el.style.cssText = 'width:340px;height:340px;padding-inline:80px 10px';
      el.innerHTML = '<button style="width:56px;height:36px;margin-inline-start:8px">Go</button>'.repeat(5);
      el.lastElementChild.className = 'at-center';
    });
    const checkCenter = async (x, y) => {
      await ready();
      const center = await padded.evaluate(el => {
        const box = el.getBoundingClientRect();
        const button = el.lastElementChild.getBoundingClientRect();
        return [button.left + button.width / 2 - box.left, button.top + button.height / 2 - box.top];
      });
      assert.deepEqual(center, [x, y], 'center child follows logical padding and margin');
    };
    await checkCenter(209, 170);
    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    await checkCenter(131, 170);
    await padded.evaluate(el => { el.dir = 'ltr'; });
    await checkCenter(209, 170);
    await padded.evaluate(el => el.removeAttribute('dir'));
    await checkCenter(131, 170);
    await page.evaluate(() => { document.body.style.direction = 'ltr'; });
    await checkCenter(209, 170);
    await page.evaluate(() => { document.body.style.writingMode = 'vertical-rl'; });
    await checkCenter(170, 209);
    await page.evaluate(() => {
      document.body.style.removeProperty('writing-mode');
      document.body.style.removeProperty('direction');
      document.documentElement.removeAttribute('dir');
    });

    // Common button styles use relative positioning for icons. Orbit owns
    // placement only while radial mode is active.
    await page.addStyleTag({ content: '.action { position: relative }' });
    await padded.evaluate(el => {
      el.style.cssText = 'width:300px;height:300px;gap:16px';
      el.innerHTML = '<button class="action">Show</button>'.repeat(4) +
        '<button class="action at-center">Home</button>';
    });
    await ready();
    orbit(await padded.evaluate(read), full);
    await padded.evaluate(el => el.setAttribute('o-layout', 'grid'));
    await ready();
    assert((await padded.evaluate(read)).every(item => item.position === 'relative'));
    await padded.evaluate(el => {
      el.setAttribute('o-layout', 'orbit');
      el.firstElementChild.style.position = 'relative';
    });
    await ready();
    assert.equal(await padded.getAttribute('data-orbit-flow'), null, 'an explicit position prevents radial placement');
    assert((await padded.evaluate(read)).every(item => item.inside && item.position === 'relative'));
    await padded.evaluate(el => {
      el.firstElementChild.style.position = '';
      el.style.position = 'static';
    });
    await ready();
    assert.equal(await padded.getAttribute('data-orbit-flow'), null, 'the container must anchor the controls');
    await padded.evaluate(el => el.style.position = '');
    await ready();
    orbit(await padded.evaluate(read), full);

    await page.evaluate(({ css, styles, menu }) => {
      const shadow = document.body.appendChild(document.createElement('section')).attachShadow({ mode: 'open' });
      shadow.innerHTML = `<style>${css}${styles}</style>${menu}`;
      Orbit.refresh(shadow);
    }, { css, styles, menu });
    await ready();
    orbit(await page.locator('section nav').evaluate(read), full);
    await checkFallbackFocus(page);

    // The same classes give the same angles on a container and on a ring.
    const twins = await browser.newPage();
    twins.on('pageerror', error => errors.push(error.message));
    await twins.setContent(`<!doctype html>
      <div class="bigbang" style="width:300px"><div class="gravity-spot"><div class="orbit-6" id="ring">
        <div class="satellite"></div><div class="satellite"></div><div class="satellite"></div><div class="satellite"></div>
      </div></div></div>
      <nav o-layout="orbit" id="box" style="width:300px"><button>A</button><button>B</button><button>C</button><button>D</button></nav>`);
    await twins.addStyleTag({ content: css });
    await twins.addScriptTag({ content: js });
    const bearings = classes => twins.evaluate(async classes => {
      const turn = holder => {
        const box = holder.getBoundingClientRect();
        return [...holder.children].map(item => {
          const rect = item.getBoundingClientRect();
          const x = rect.left + rect.width / 2 - box.left - box.width / 2, y = rect.top + rect.height / 2 - box.top - box.height / 2;
          return Math.round((Math.atan2(x, -y) * 180 / Math.PI + 360) % 360) % 360;
        });
      };
      const ring = document.getElementById('ring'), box = document.getElementById('box');
      ring.className = 'orbit-6 ' + classes;
      box.className = classes;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Orbit.ready();
      return [turn(ring), turn(box)];
    }, classes);
    for (const [classes, expected] of [
      ['', [0, 90, 180, 270]],
      ['range-180 from-270', [270, 315, 0, 45]],
      ['range-180 from-270 fit-range', [270, 330, 30, 90]],
      ['range-240 from-240 ccw', [240, 180, 120, 60]],
      ['range-240 from-240 ccw fit-range', [240, 160, 80, 0]],
    ]) {
      assert.deepEqual(await bearings(classes), [expected, expected], `a ring and a container with "${classes}"`);
    }
    await twins.close();
    assert.deepEqual(errors, []);
    console.log(name + ': semantic orbit, native modes, keyboard order, resizing, ranges, cleanup and shadow root passed');
  } finally {
    await browser.close();
  }
}
