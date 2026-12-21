import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as playwright from 'playwright';

const files = {
  '/orbit.css': ['text/css', await readFile(new URL('../dist/orbit.css', import.meta.url), 'utf8')],
  '/orbit.js': ['text/javascript', await readFile(new URL('../dist/orbit.js', import.meta.url), 'utf8')],
  '/orbit-dev.js': ['text/javascript', await readFile(new URL('../dist/orbit-dev.js', import.meta.url), 'utf8')],
  '/page.css': ['text/css', `
    .bigbang { width: 400px; height: 400px; }
    #menu { width: 300px; height: 300px; }
    #arc { --o-fill: rgb(10, 20, 30); }
    #progress { --o-fill: rgb(40, 50, 60); }
  `],
  // The page reports every blocked style, script or HTML string.
  '/page.js': ['text/javascript', `
    window.blocked = [];
    document.addEventListener('securitypolicyviolation', event => blocked.push(event.violatedDirective));
  `],
  '/': ['text/html', `<!doctype html>
    <html>
      <head>
        <link rel="stylesheet" href="/orbit.css">
        <link rel="stylesheet" href="/page.css">
        <script src="/page.js"></script>
        <script src="/orbit.js"></script>
        <script src="/orbit-dev.js"></script>
      </head>
      <body>
        <div class="bigbang dev-orbit" id="view" o-camera>
          <div class="gravity-spot">
            <div class="orbit-3" id="gauge">
              <o-progress id="progress" value="50"></o-progress>
              <o-progress id="thin" variant="stroke" value="50"></o-progress>
            </div>
            <div class="orbit-4">
              <o-arc id="arc" interactive>Arc</o-arc>
              <o-arc id="wave" class="ripple">Wave</o-arc>
            </div>
            <div class="orbit-5" id="lane" o-period="20s"><i class="satellite" o-repeat="3"></i></div>
          </div>
        </div>
        <nav o-layout="orbit" id="menu"><button>One</button><button>Two</button><button>Three</button></nav>
        <span o-link="arc progress" aria-hidden="true"></span>
        <input type="range" id="turn" min="0" max="1" step="0.1" value="0" o-bind="lane:o-progress">
      </body>
    </html>`],
};

// No inline style, no HTML string and nothing from another origin.
const policy = "default-src 'none'; script-src 'self'; style-src 'self'; require-trusted-types-for 'script'; trusted-types 'none'";
const browsers = (process.env.BROWSERS || 'chromium').split(',').map(name => name.trim());

for (const name of browsers) {
  assert(playwright[name], `Unknown browser: ${name}`);
  const browser = await playwright[name].launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://orbit.test/**', route => {
      const file = files[new URL(route.request().url()).pathname];
      if (!file) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: file[0], body: file[1], headers: { 'Content-Security-Policy': policy } });
    });
    await page.goto('https://orbit.test/');
    assert.equal(await page.evaluate(() => typeof window.Orbit), 'object', 'Orbit loads on a page that requires Trusted Types');
    await page.evaluate(() => Orbit.ready());

    const painted = await page.evaluate(() => {
      const style = (host, selector) => getComputedStyle(document.querySelector(host).shadowRoot.querySelector(selector));
      return {
        arc: [style('#arc', '#orbitShape').fill, style('#arc', 'svg').position, style('#arc', '#orbitHit').pointerEvents,
          style('#arc', '#orbitPath').fill, style('#arc', '#orbitWave').display],
        wave: [style('#wave', '#orbitWave').display, style('#wave', '#orbitWave').animationName, style('#wave', '#orbitShape').pointerEvents],
        progress: [style('#progress', '.progress-bar').fill, style('#progress', '.progress-bar').strokeLinejoin,
          style('#progress', 'svg').position],
        thin: [style('#thin', '.progress-bar').fill, style('#thin', '.progress-bar').strokeLinecap, style('#thin', '.progress-bar').strokeWidth],
        drawn: ['#arc', '#wave'].map(host => document.querySelector(host).shadowRoot.querySelector('#orbitShape').getTotalLength() > 0),
        text: document.querySelector('#arc').shadowRoot.querySelector('textPath').textContent,
      };
    });
    assert.deepEqual(painted.arc, ['rgb(10, 20, 30)', 'absolute', 'stroke', 'none', 'none'], 'an arc keeps its own styles without an inline <style>');
    assert.deepEqual(painted.wave, ['inline', 'orbit-ripple', 'none'], 'a ripple animates and lets clicks through');
    assert.deepEqual(painted.progress, ['rgb(40, 50, 60)', 'round', 'absolute'], 'a progress band keeps its own styles');
    assert.deepEqual(painted.thin, ['none', 'round', '2px'], 'the stroke variant keeps its own styles');
    assert.deepEqual(painted.drawn, [true, true], 'bands are drawn');
    assert.equal(painted.text, 'Arc', 'curved text is drawn');

    // The rest of the runtime writes positions through the CSSOM, which the policy allows.
    await page.evaluate(async () => {
      const range = document.querySelector('#turn');
      range.value = '0.5';
      range.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('#view').setAttribute('o-yaw', '30');
      await Orbit.ready();
    });
    const layout = await page.evaluate(() => ({
      menu: [...document.querySelectorAll('#menu > button')].map(button => button.getBoundingClientRect().top).map(Math.round),
      copies: document.querySelectorAll('#lane > .satellite').length,
      cue: document.querySelector('#lane').getAttribute('o-progress'),
      link: document.querySelector('[o-link]').getBoundingClientRect().width > 0,
      guides: [...document.querySelectorAll('[data-orbit-inspector]')].map(layer => getComputedStyle(layer).position),
      arcs: [...document.querySelectorAll('o-arc, o-progress')].map(element => element.shadowRoot.querySelectorAll('style').length),
    }));
    assert.equal(new Set(layout.menu).size > 1, true, 'a plain container is laid out on a circle');
    assert.equal(layout.copies, 3, 'o-repeat makes its copies');
    assert.equal(layout.cue, '0.5', 'a bound control writes its attribute');
    assert.equal(layout.link, true, 'a link is drawn between its endpoints');
    assert.deepEqual(layout.guides, ['fixed'], 'dev-orbit draws its guides');
    assert.deepEqual(layout.arcs, [0, 0, 0, 0], 'no <style> element is added to a shadow root');

    assert.deepEqual(await page.evaluate(() => blocked), [], 'nothing Orbit does is blocked by the policy');
    assert.deepEqual(errors, [], 'no errors under a strict Content-Security-Policy');
    console.log(`${name}: strict Content-Security-Policy and Trusted Types passed`);
  } finally {
    await browser.close();
  }
}
