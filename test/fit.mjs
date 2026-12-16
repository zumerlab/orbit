import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const labels = ['Go', 'Planning', 'Work', 'Finance', 'Chat', 'Travel', 'Research', 'Inbox', 'Design', 'Family', 'Maps', 'People'];
const rows = items => new Set(items.map(p => Math.round(p.radius))).size;

function check(items, gap) {
  for (const [i, a] of items.entries()) {
    assert(a.width > 24 && a.height > 20, 'controls keep their intrinsic sizes');
    assert(a.inside, 'the radial layout stays within the universe');
    for (const b of items.slice(0, i)) {
      const distance = Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom);
      assert(distance >= gap - .25, a.label + ' and ' + b.label + ' need ' + gap + 'px, got ' + distance);
    }
  }
}

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<!doctype html><div class="bigbang" style="width:500px">' +
      '<div class="gravity-spot"><div class="orbit-9 auto-fit">' +
      labels.map((label, i) => i === 3
        ? '<div class="satellite"><div class="capsule"><button>Finance</button></div></div>'
        : '<button class="satellite">' + label + '</button>').join('') +
      '</div></div></div>');
    await page.addStyleTag({ content: css });
    await page.addStyleTag({ content: 'button{font:13px/18px monospace;padding:4px 9px;border:1px solid}' });
    await page.addScriptTag({ content: js });
    const ring = page.locator('.orbit-9');
    const ready = () => page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Orbit.ready();
    });
    const snapshot = async () => {
      await ready();
      return ring.evaluate(el => {
        const box = el.closest('.bigbang').getBoundingClientRect();
        return [...el.querySelectorAll('button')].filter(b => b.offsetWidth).map(button => {
          const rect = button.getBoundingClientRect();
          const x = rect.left + rect.width / 2 - box.left - box.width / 2;
          const y = rect.top + rect.height / 2 - box.top - box.height / 2;
          return { ...rect.toJSON(), label: button.textContent, radius: Math.hypot(x, y),
            angle: Math.atan2(x, -y), inside: rect.left >= box.left && rect.right <= box.right &&
              rect.top >= box.top && rect.bottom <= box.bottom };
        });
      });
    };
    const resize = width => page.locator('.bigbang').evaluate((el, width) => el.style.width = width + 'px', width);
    const large = await snapshot();
    check(large, 8);
    assert.equal(rows(large), 1);
    assert(large[0].width < large[1].width && large[1].angle < large[2].angle - large[1].angle,
      'wider labels receive more angle');
    await ring.evaluate(el => {
      window.original = [...el.children];
      original[1].focus();
    });
    await resize(275);
    const small = await snapshot();
    check(small, 8);
    assert(rows(small) > 1, 'shrink wraps into concentric rows');
    assert.deepEqual(small.map(p => p.label), labels);
    assert(await ring.evaluate(el => original.every((item, i) => item === el.children[i]) &&
      document.activeElement === original[1]), 'reflow preserves the nodes and keyboard focus');

    await resize(105);
    await ready();
    assert(await ring.evaluate(el => getComputedStyle(el).overflow === 'auto' && el.scrollHeight > el.clientHeight),
      'an impossibly small ring has a scrollable fallback');
    await page.locator('button').last().focus();
    assert(await ring.evaluate(el => document.activeElement === el.lastElementChild && el.scrollTop > 0));

    await resize(500);
    await ring.evaluate(el => {
      el.classList.remove('auto-fit');
      el.setAttribute('o-layout', 'fit');
      el.setAttribute('o-fit-gap', '14');
      el.classList.add('ccw');
      el.style.setProperty('--o-from', '.25turn');
    });
    const reversed = await snapshot();
    check(reversed, 14);
    assert.equal(rows(reversed), 1);
    assert(Math.abs(reversed[0].angle - Math.PI / 2) < .001 && reversed[1].angle < reversed[0].angle);
    await ring.evaluate(el => el.firstElementChild.firstChild.data = 'Go somewhere');
    const edited = await snapshot();
    check(edited, 14);
    assert(edited[1].angle < reversed[1].angle, 'text changes redistribute the arc');
    await ring.evaluate(el => el.children[2].style.paddingInline = '36px');
    const resized = await snapshot();
    check(resized, 14);
    assert.notEqual(resized[1].angle, edited[1].angle, 'intrinsic size changes are observed');
    await ring.evaluate(el => {
      el.firstElementChild.remove();
      el.lastElementChild.hidden = true;
      el.removeAttribute('o-fit-gap');
      el.style.setProperty('--o-fit-gap', '1em');
    });
    const less = await snapshot();
    check(less, 16);
    assert.equal(less.length, labels.length - 2);
    assert(await page.evaluate(() => !original[0].style.cssText.includes('--o-layout-fit-')));
    await page.locator('.bigbang').evaluate(el => el.style.height = '360px');
    const wide = await snapshot();
    await resize(360);
    const square = await snapshot();
    check(square, 16);
    assert(wide[0].radius > square[0].radius, 'observe the universe even when the ring diameter is unchanged');
    await ring.evaluate(el => {
      el.classList.add('auto-fit');
      el.setAttribute('o-layout', 'ring');
    });
    await ready();
    assert.equal(await page.locator('[style*="--o-layout-fit-"]').count(), 0,
      'an explicit layout overrides the class');
    await ring.evaluate(el => el.removeAttribute('o-layout'));
    check(await snapshot(), 16);
    await ring.evaluate(el => el.classList.remove('auto-fit'));
    await ready();
    assert.equal(await page.locator('[style*="--o-layout-fit-"]').count(), 0);
    assert.deepEqual(errors, []);
    console.log(name + ': intrinsic sizing, spacing, wrap, scrolling, focus and cleanup passed');
  } finally {
    await browser.close();
  }
}
