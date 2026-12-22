// What is written and does nothing says so in the console, once, with what to write instead.
// The pages of the site write nothing like it, so they are quiet.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const css = await readFile(new URL('../dist/orbit.min.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../dist/orbit.min.js', import.meta.url), 'utf8');
const marks = '<i class="satellite"></i>'.repeat(3);
const system = ({ ring = '', mark = '', spot = '', box = '', inside = `<i class="satellite" ${mark}></i>${marks}`, after = '' }) =>
  `<div class="bigbang" ${box}><div class="gravity-spot" ${spot}><div class="orbit-9" ${ring}>${inside}</div></div></div>${after}`;

const cases = [
  // A typo, or an attribute that is a property.
  [{ ring: 'o-peroid="4s"' }, 'did you mean o-period?'],
  [{ ring: 'style="--o-form: 30deg"' }, 'did you mean --o-from?'],
  [{ ring: 'o-range="90"' }, 'style="--o-range: 90deg"'],
  [{ ring: 'o-layout="spirl"' }, 'Did you mean spiral?'],
  // Something else that it needs.
  [{ ring: 'o-paused' }, 'the ring has no clock. Add o-period="10s"'],
  [{ ring: 'o-path="M0 0H9"' }, 'it needs o-layout="path"'],
  [{ mark: 'o-pin="0 0"' }, 'its ring needs o-layout="force"'],
  [{ box: 'o-zoom="2"' }, 'it needs o-camera on the same element'],
  [{ mark: 'o-anchor="mid"' }, 'it needs o-aim'],
  [{ ring: 'style="--o-trail: 90px"' }, 'Add o-period="10s"'],
  // Another element.
  [{ mark: 'o-period="4s"' }, 'a clock goes on a ring'],
  [{ spot: 'o-camera' }, 'the camera goes on the .bigbang'],
  [{ spot: 'o-layout="grid"' }, 'the layout goes on a ring inside it'],
  [{ box: 'style="--o-force: 100px"' }, 'every .gravity-spot starts over'],
  [{ mark: 'style="--o-track: red"' }, 'it goes on the ring'],
  [{ after: '<div o-bind="a:o-layout">x</div>' }, 'it goes on a <button>, an <input> or a <select>'],
  // A value it cannot read.
  [{ ring: 'o-render="webgl"' }, 'Write o-render="canvas"'],
  [{ ring: 'o-transition="fast"' }, 'needs a time such as 400ms'],
  [{ spot: 'style="--o-from: 30"' }, 'needs a unit: --o-from: 30deg'],
  [{ spot: 'style="--o-force: 50%"' }, '--o-force: 50cqmin'],
  [{ ring: 'style="--o-size-ratio: 20px"' }, 'needs a number without a unit'],
  ['<div class="bigbang"><div class="gravity-spot"><div class="orbit-9 from-400"><i class="satellite"></i></div></div></div>', 'from-N goes from 0 to 360'],
  [{ mark: 'o-aim="nobody"' }, 'there is no element with the ID nobody yet'],
  [{ inside: '<o-arc value="40" shape="star"></o-arc>' }, 'Choose rounded, circle'],
  // Nothing is where it should be.
  [{ inside: '<button>One</button><button>Two</button>' }, 'Add the class: <button class="satellite">'],
  [{ inside: '<i class="sattelite"></i>' }, 'Nothing on <div .orbit-9> is placed'],
  ['<div class="bigbang"><div class="orbit-9"><i class="satellite"></i></div></div>', 'Put a <div class="gravity-spot"> between them'],
  // All of this does something, or is waiting for a control to give it a layout.
  [{ ring: 'o-layout="ring" o-columns="3" o-turns="2"' }, null],
  [{ ring: 'o-period="9s" o-paused o-phase="30deg" o-speed="2" style="--o-trail: 40px"' }, null],
  [{ box: 'o-camera="none" o-zoom="2" o-pan-x=".2" o-transition="400ms"' }, null],
  [{ ring: 'style="--o-from: 30deg; --o-range: 180deg; --o-direction: -1; --mine: 3; --o-mine: 4"' }, null],
  [{ box: 'o-render="canvas"' }, null],
];

for (const name of (process.env.BROWSERS || 'chromium').split(',').map(s => s.trim())) {
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage(), said = [], errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.text().startsWith('[orbit]')) said.push(message.text()); });
    for (const [parts, expected] of cases) {
      said.length = 0;
      await page.goto('about:blank');
      await page.setContent('<!doctype html>' + (typeof parts === 'string' ? parts : system(parts)));
      await page.addStyleTag({ content: css });
      await page.addScriptTag({ content: js });
      await page.evaluate(() => Orbit.ready());
      // A later layout has nothing new to say.
      await page.evaluate(() => { Orbit.refresh(); return Orbit.ready(); });
      const label = JSON.stringify(parts) + ' → ' + said.join(' | ');
      assert.equal(said.length, expected ? 1 : 0, label);
      if (expected) assert(said[0].includes(expected), label);
    }
    assert.deepEqual(errors, []);
    console.log(`${name}: ${cases.length} ways to write something passed`);
  } finally { await browser.close(); }
}
