// Orbit site: header, navigation, pager and live examples.
// Every page loads this file with data-root pointing at the site root
// ("" at the top level, "../" one folder down).

const script = document.currentScript;

const ROOT = new URL(script?.dataset.root || './', location.href);
const at = (path) => new URL(path, ROOT).href;

const NAV = [
  ['Start', [
    ['How Orbit thinks', 'universe.html'],
    ['Flexbox, Grid and Orbit', 'layouts.html'],
    ['Install', 'install.html'],
    ['Build a knob', 'guide.html'],
    ['Migrating to Orbit 3', 'migrating.html'],
    ['AI agents', 'agents.html'],
  ]],
  ['Elements', [
    ['Bigbang', 'reference/bigbang.html'],
    ['Gravity spot', 'reference/gravity-spot.html'],
    ['Orbits', 'reference/orbit.html'],
    ['Satellites', 'reference/satellite.html'],
    ['Capsules', 'reference/capsule.html'],
    ['Vectors', 'reference/vector.html'],
    ['Sides', 'reference/side.html'],
    ['Arcs', 'reference/arc.html'],
    ['Progress', 'reference/progress.html'],
  ]],
  ['Craft', [
    ['Declarative layouts', 'craft/declarative.html'],
    ['Depth layers', 'craft/depth.html'],
    ['Themes', 'craft/themes.html'],
    ['Colors', 'craft/colors.html'],
    ['Visual aids', 'craft/visual-aids.html'],
    ['Runtime and resizing', 'craft/runtime.html'],
  ]],
  ['Frameworks', [
    ['React', 'frameworks/react.html'],
    ['Vue', 'frameworks/vue.html'],
    ['Svelte', 'frameworks/svelte.html'],
    ['Angular', 'frameworks/angular.html'],
    ['Astro', 'frameworks/astro.html'],
  ]],
  ['Orbit Kit', [
    ['Overview', 'kit/index.html'],
    ['Shared options', 'kit/options.html'],
    ['Gauge', 'kit/gauge.html'],
    ['Donut', 'kit/donut.html'],
    ['Rings', 'kit/rings.html'],
    ['Knob', 'kit/knob.html'],
    ['Menu', 'kit/menu.html'],
    ['Instrument', 'kit/instrument.html'],
    ['Clock', 'kit/clock.html'],
    ['Compass', 'kit/compass.html'],
    ['Radar', 'kit/radar.html'],
    ['Timer', 'kit/timer.html'],
    ['Status', 'kit/status.html'],
    ['Range', 'kit/range.html'],
    ['Time picker', 'kit/time-picker.html'],
    ['Spinner', 'kit/spinner.html'],
    ['Radar chart', 'kit/radar-chart.html'],
    ['Sunburst', 'kit/sunburst.html'],
    ['Wheel', 'kit/wheel.html'],
    ['Color wheel', 'kit/color-wheel.html'],
  ]],
  ['See it working', [
    ['Examples', 'examples/index.html'],
    ['Inspector', 'demos/inspector.html'],
    ['3D inspector', 'demos/spatial.html'],
    ['Observatory', 'demos/observatory.html'],
    ['Benchmark', 'demos/benchmark.html'],
    ['Use cases', 'use-cases/index.html'],
    ['Lab', 'lab/index.html'],
  ]],
];

// Compare pages the same way whether the server shows /kit/, /kit/index.html,
// /kit/index, /universe.html or /universe.
const bare = (href) => new URL(href).pathname.replace(/(index)?(\.html)?$/, '').replace(/\/$/, '');
const here = bare(location.href);
const isHere = (path) => bare(at(path)) === here;
// Pages that are not in the menu (an example, a demo) mark their section.
const section = (path) => bare(at(path)).replace(/\/[^/]*$/, '');
const inSection = (path) => path.endsWith('index.html') && path.includes('/') && here.startsWith(section(path) + '/');

// The Orbit mark, inline so it takes the accent of the visit.
const MARK = `<svg class="mark" viewBox="0 0 104 104" fill="none" stroke="currentColor" stroke-width="8" aria-hidden="true">
  <path d="M52 9a43 43 0 1 1-43 43"/>
  <path class="mark-inner" d="M52 29a23 23 0 1 0 23 23"/>
  <g class="mark-satellite"><circle cx="21.594" cy="21.594" r="6.5" fill="currentColor" stroke="none"/></g>
</svg>`;

// Kit pages point at the kit's repo; the rest at Orbit's.
const REPO = /\/kit\//.test(location.pathname) ? 'zumerlab/orbit-kit' : 'zumerlab/orbit';
const GH_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

// Star counts from the GitHub API, kept for a few hours so the page does not
// spend the visitor's rate limit. Without a count the button still works.
async function starCount(repo) {
  const key = `orbit-stars:${repo}`;
  try {
    const kept = JSON.parse(localStorage.getItem(key) || 'null');
    if (kept && Date.now() - kept.at < 6 * 3600e3) return kept.n;
  } catch { /* storage blocked */ }
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) return null;
    const n = (await res.json()).stargazers_count;
    try { localStorage.setItem(key, JSON.stringify({ n, at: Date.now() })); } catch { /* ignore */ }
    return n;
  } catch { return null; }
}
const shortCount = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}k` : String(n));
function fillStars(root = document) {
  for (const g of root.querySelectorAll('.gh:empty')) g.outerHTML = GH_ICON;
  for (const a of root.querySelectorAll('a[data-repo]')) {
    starCount(a.dataset.repo).then((n) => {
      const b = a.querySelector('b');
      if (n == null || !b) return;
      b.textContent = shortCount(n);
      b.hidden = false;
      a.setAttribute('aria-label', `Star ${a.dataset.repo} on GitHub, ${n} stars`);
    });
  }
}

const SEARCH_ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.8"/><path d="m10.4 10.4 4 4"/></svg>';

// The dialog loads when the page has nothing else to do, and its index the first time someone goes for it.
let dialog, searching;
const loadSearch = () => searching ??= import(at('assets/search.js')).then((module) => (dialog = module.default(ROOT)), () => { searching = null; });
function search(button) {
  const open = () => {
    document.body.classList.remove('nav-open');
    document.querySelector('.menu-toggle')?.setAttribute('aria-expanded', 'false');
    // A phone shows its keyboard only for a focus that comes straight from the tap.
    if (dialog) dialog.open();
    else loadSearch()?.then(() => dialog?.open());
  };
  button.addEventListener('click', open);
  for (const type of ['pointerenter', 'focus']) button.addEventListener(type, () => { loadSearch()?.then(() => dialog?.load()); }, { once: true });
  (window.requestIdleCallback ?? ((run) => setTimeout(run, 1200)))(() => loadSearch());
  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
    const slash = e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey;
    const k = e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey;
    // A dialog of the page, such as an example of the gallery, keeps its keys.
    if (!(slash || k) || e.defaultPrevented || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    open();
  });
}

function header() {
  const head = document.querySelector('[data-site-head]');
  if (!head) return;
  head.className = 'site-head';
  head.innerHTML = `
    <a class="brand" href="${at('index.html')}">${MARK}Orbit</a>
    <nav class="links" aria-label="Site">
      <a href="${at('universe.html')}">Docs</a>
      <a href="${at('kit/index.html')}">Kit</a>
      <a href="${at('examples/index.html')}">Examples</a>
      <a href="${at('lab/index.html')}">Lab</a>
      <a class="star" href="https://github.com/${REPO}" data-repo="${REPO}">${GH_ICON}<span>Star</span><b hidden></b></a>
      <a class="sponsor" href="https://github.com/sponsors/tinchox5">Sponsor</a>
    </nav>
    <button class="search-open" type="button" aria-label="Search" aria-haspopup="dialog" aria-keyshortcuts="/ Control+K Meta+K">${SEARCH_ICON}<span>Search</span><kbd aria-hidden="true">/</kbd></button>
    <button class="menu-toggle" type="button" aria-expanded="false">Menu</button>`;
  // Pages without a side menu (the home page) still get one on small screens.
  if (!document.querySelector('[data-site-nav]')) {
    const extra = document.createElement('nav');
    extra.className = 'site-nav only-small';
    extra.dataset.siteNav = '';
    head.after(extra);
  }
  head.querySelector('.menu-toggle').addEventListener('click', (e) => {
    const open = document.body.classList.toggle('nav-open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });
  search(head.querySelector('.search-open'));
}

// Every heading of a page has an id, so the search and a shared link lead to it.
// scripts/search.mjs gives them the same ones.
function headings() {
  const page = document.querySelector('main');
  if (!page) return;
  for (const el of page.querySelectorAll('h2:not([id]), h3:not([id])')) {
    const base = el.textContent.trim().toLowerCase().normalize('NFKD').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'part';
    let id = base;
    for (let n = 2; document.getElementById(id); n++) id = `${base}-${n}`;
    el.id = id;
    if (location.hash === '#' + id) el.scrollIntoView();
  }
}

function nav() {
  const el = document.querySelector('[data-site-nav]');
  if (!el) return;
  el.setAttribute('aria-label', 'Documentation');
  const exact = NAV.some(([, items]) => items.some(([, path]) => isHere(path)));
  el.innerHTML = NAV.map(([title, items]) => `<h2>${title}</h2><ul>${items.map(([label, path]) =>
    `<li><a href="${at(path)}"${isHere(path) ? ' aria-current="page"' : (!exact && inSection(path) ? ' aria-current="true"' : '')}>${label}</a></li>`).join('')}</ul>`).join('') +
    `<p class="nav-sponsor"><a href="https://github.com/${REPO}">Star on GitHub</a><a href="https://github.com/sponsors/tinchox5">Sponsor Orbit</a><a href="/privacy.html">Privacy</a><span data-cookie-settings hidden><a href="#">Cookie settings</a></span></p>`;
}

function pager() {
  const el = document.querySelector('[data-pager]');
  if (!el) return;
  const flat = NAV.flatMap(([, items]) => items);
  const i = flat.findIndex(([, path]) => isHere(path));
  if (i < 0) return;
  const prev = flat[i - 1], next = flat[i + 1];
  el.className = 'pager';
  el.innerHTML = `${prev ? `<a href="${at(prev[1])}"><small>Previous</small>${prev[0]}</a>` : ''}${next ? `<a class="next" href="${at(next[1])}"><small>Next</small>${next[0]}</a>` : ''}`;
}

// ─── Syntax highlighting ──────────────────────────────────
// A small tokenizer for the three languages of the examples (plus the shell
// and JSON in the guides). Colors come from the accent, see site.css.

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const span = (cls, s) => (s ? `<span class="hl-${cls}">${esc(s)}</span>` : '');

// Runs a list of [class, regex] rules over the text, longest-first by order.
function scan(text, rules) {
  const re = new RegExp(rules.map(([, r]) => `(${r.source})`).join('|'), 'gy');
  let out = '', last = 0, m;
  const any = new RegExp(re.source, 'g');
  while ((m = any.exec(text))) {
    if (m[0] === '') { any.lastIndex++; continue; }
    out += esc(text.slice(last, m.index));
    const i = m.slice(1).findIndex((g) => g !== undefined);
    const cls = rules[i][0];
    out += typeof cls === 'function' ? cls(m[0]) : span(cls, m[0]);
    last = any.lastIndex;
  }
  return out + esc(text.slice(last));
}

const JS_KEYWORDS = 'await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|finally|for|from|function|if|import|in|instanceof|let|new|of|return|static|super|switch|this|throw|try|typeof|var|void|while|yield|async|true|false|null|undefined';

const js = (text) => scan(text, [
  ['comment', /\/\/[^\n]*|\/\*[\s\S]*?\*\//],
  ['string', /`(?:\\[\s\S]|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/],
  ['keyword', new RegExp(`\\b(?:${JS_KEYWORDS})\\b`)],
  ['number', /\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b/],
  ['fn', /\b[A-Za-z_$][\w$]*(?=\s*\()/],
  ['punct', /=>|[{}()[\];,.:?]/],
]);

const cssValue = (text) => scan(text, [
  ['comment', /\/\*[\s\S]*?\*\//],
  ['string', /'[^'\n]*'|"[^"\n]*"/],
  ['var', /--[\w-]+/],
  ['number', /-?\d*\.?\d+(?:deg|turn|px|rem|em|%|ms|s|vh|vw|cqmin|cqw|cqh|fr)?\b/],
  ['fn', /\b[a-z-]+(?=\()/],
  ['punct', /[(),]/],
]);

function css(text) {
  // Declarations inside braces; selectors and at-rules outside.
  let out = '', depth = 0, i = 0;
  const parts = text.split(/(\/\*[\s\S]*?\*\/|[{}])/);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('/*')) { out += span('comment', part); continue; }
    if (part === '{') { depth++; out += span('punct', part); continue; }
    if (part === '}') { depth = Math.max(0, depth - 1); out += span('punct', part); continue; }
    if (depth === 0 || /^\s*[^:;]*\{/.test(part)) {
      out += scan(part, [['at', /@[\w-]+/], ['selector', /[^\s,@][^,{]*?(?=\s*(?:,|$))/]]);
    } else {
      // property: value; pairs, but a nested rule (@media) has selectors inside.
      out += part.split(/(;)/).map((decl) => {
        if (decl === ';') return span('punct', decl);
        const m = decl.match(/^(\s*)([\w-]+)(\s*:)([\s\S]*)$/);
        if (!m) return scan(decl, [['selector', /[^\s][^,]*?(?=\s*(?:,|$))/]]);
        return esc(m[1]) + span(m[2].startsWith('--') ? 'var' : 'prop', m[2]) + span('punct', m[3]) + cssValue(m[4]);
      }).join('');
    }
    i++;
  }
  return out;
}

function html(text) {
  let out = '', last = 0, m;
  const re = /<!--[\s\S]*?-->|<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>|<\/?[a-zA-Z][\w-]*(?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*\s*\/?>/g;
  const tag = (t) => {
    const mm = t.match(/^(<\/?)([\w-]+)([\s\S]*?)(\/?>)$/);
    if (!mm) return esc(t);
    const attrs = mm[3].replace(/([^\s=]+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+))?|(\s+)/g, (a, name, eq, val, ws) => {
      if (ws) return ws;
      if (!name) return esc(a);
      let v = '';
      if (val !== undefined) {
        const inner = val.replace(/^["']|["']$/g, '');
        v = span('punct', eq) + (name === 'style'
          ? span('string', val[0]) + cssValue(inner) + span('string', val.at(-1))
          : span('string', val));
      }
      return span('attr', name) + v;
    });
    return span('punct', mm[1]) + span('tag', mm[2]) + attrs + span('punct', mm[4]);
  };
  while ((m = re.exec(text))) {
    out += esc(text.slice(last, m.index));
    if (m[0].startsWith('<!--')) out += span('comment', m[0]);
    else if (m[1]) {
      const open = m[0].slice(0, m[0].indexOf('>') + 1);
      out += tag(open) + (m[1] === 'style' ? css(m[3]) : js(m[3])) + tag(`</${m[1]}>`);
    } else out += tag(m[0]);
    last = re.lastIndex;
  }
  return out + esc(text.slice(last));
}

const sh = (text) => scan(text, [
  ['comment', /#[^\n]*/],
  ['string', /'[^'\n]*'|"[^"\n]*"/],
  ['keyword', /^(?:npm|npx|pnpm|yarn|node|cd|git)\b/m],
]);

const json = (text) => scan(text, [
  ['attr', /"(?:\\.|[^"\\])*"(?=\s*:)/],
  ['string', /"(?:\\.|[^"\\])*"/],
  ['number', /-?\d+(?:\.\d+)?/],
  ['keyword', /\b(?:true|false|null)\b/],
  ['punct', /[{}[\],:]/],
]);

const LANGS = { html, xml: html, vue: html, svelte: html, astro: html, css, js, javascript: js, ts: js, jsx: js, tsx: js, mjs: js, sh, bash: sh, shell: sh, json };

function guess(text) {
  const t = text.trim();
  if (/^</.test(t)) return 'html';
  if (/^(npm|npx|pnpm|yarn|node|git|cd)\b/.test(t)) return 'sh';
  if (/^[{[]/.test(t) && /"\s*:/.test(t)) return 'json';
  if (/^(import|export|const|let|var|function|document|window|\/\/)/m.test(t) && !/^[.#:\w-][^{]*\{\s*[\w-]+\s*:/m.test(t)) return 'js';
  if (/[.#:\w-][^{]*\{[^}]*:[^}]*;?\s*\}/.test(t) || /^\s*--[\w-]+\s*:/m.test(t)) return 'css';
  return 'js';
}

function highlight(text, lang) {
  const fn = LANGS[lang] || LANGS[guess(text)];
  try { return fn(text); } catch { return esc(text); }
}

function highlightBlocks(root = document) {
  for (const code of root.querySelectorAll('pre > code:not([data-hl])')) {
    const lang = (code.className.match(/language-(\w+)/) || [])[1];
    code.innerHTML = highlight(code.textContent, lang);
    code.dataset.hl = '';
  }
}

// ─── Live examples ─────────────────────────────────────────
// <figure class="example" data-height="300" [data-kit] [data-light]>
//   <template data-html>…</template> <template data-css>…</template> <template data-js>…</template>
// </figure>

const dedent = (text) => {
  const lines = text.replace(/^\n+|\s+$/g, '').split('\n');
  const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(pad)).join('\n');
};

// Every example shares the demos' look: assets/frame.css, inlined so that
// "Copy page" gives a page that works on its own.
let frameCSS = '';
const frameReady = fetch(at('assets/frame.css')).then((r) => (r.ok ? r.text() : '')).then((t) => { frameCSS = t; }, () => {});

// The accent of this visit (assets/accent.js) reaches the examples too.
const accentCSS = () => {
  const vars = window.OrbitAccent?.vars;
  return vars ? `\n:root { ${Object.entries(vars).map(([k, v]) => `${k}: ${v};`).join(' ')} }` : '';
};

function exampleDocument({ html = '', css = '', js = '', kit = false, dev = false, light = false, body = '' }, standalone = false, bridge = null) {
  // Copied examples need the same Orbit and Kit builds as the editor, including
  // features that are live on the docs site before the next npm release.
  const build = standalone ? 'https://zumerlab.com/orbit/orbit/' : at('orbit/');
  const fonts = standalone ? 'https://zumerlab.com/orbit/assets/fonts.css' : at('assets/fonts.css');
  const css1 = build + 'orbit.min.css';
  const js1 = build + 'orbit.min.js';
  const kitSrc = standalone ? 'https://zumerlab.com/orbit/kit/src/orbit-kit.js' : at('kit/src/orbit-kit.js');
  const classes = [light ? 'light' : '', body].filter(Boolean).join(' ');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="${fonts}">
  <link rel="stylesheet" href="${css1}">
  <script src="${js1}"><\/script>${dev ? `\n  <script src="${build}orbit-dev.js"><\/script>` : ''}${kit ? `\n  <script type="module" src="${kitSrc}"><\/script>` : ''}
  <style>
${frameCSS.trim()}${accentCSS()}
  </style>
  <style>
${css}
  </style>
${bridge ? `<script>(${bridge})();<\/script>` : ''}
</head>
<body${classes ? ` class="${classes}"` : ''}>
${html}
${js ? `<script>\n${js}\n<\/script>` : ''}
</body>
</html>`;
}

function exampleState(fig) {
  // Code lives in <script type="text/plain" data-html|data-css|data-js>, or in a
  // <template> for HTML. Plain-text scripts keep characters like ">" as written.
  const part = (name) => {
    const t = fig.querySelector(`[data-${name}]`);
    if (!t) return '';
    return dedent(t.tagName === 'TEMPLATE' && name === 'html' ? t.innerHTML : (t.content ? t.content.textContent : t.textContent));
  };
  return {
    html: part('html'), css: part('css'), js: part('js'),
    dev: fig.hasAttribute('data-dev'), kit: fig.hasAttribute('data-kit'), light: fig.hasAttribute('data-light'), body: fig.dataset.body || '',
  };
}

// Local edits belong to this exact source, including a gallery variant or a
// clock's time zone. Never restore a draft over a different published example.
const languages = ['html', 'css', 'js'];
function draftKey(id, original) {
  const source = JSON.stringify(original);
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
  return 'orbit-draft:' + here + ':' + id + ':' + (hash >>> 0);
}

function sourceFields(state) {
  return Object.fromEntries(languages.map(k => [k, state[k] || '']));
}

// Share only the source and its rendering options. The fragment never goes
// to a server. Limit both the URL and the expanded text from an unknown link.
const shareLimit = 256 * 1024;
async function shareExample(state, height) {
  if (!languages.some(k => state[k]?.trim())) throw new Error('Add code before sharing.');
  const { kit, dev, light, body } = state;
  const json = JSON.stringify({ ...sourceFields(state), kit, dev, light, body, height });
  const blob = new Blob([json]);
  if (blob.size > shareLimit) throw new Error('Example too large. Use Copy page instead.');
  let fragment = 'text=' + encodeURIComponent(json);
  if (typeof CompressionStream === 'function') {
    const compressed = blob.stream().pipeThrough(new CompressionStream('deflate'));
    const bytes = new Uint8Array(await new Response(compressed).arrayBuffer());
    if (bytes.length < 48000) {
      const base64 = btoa(String.fromCharCode(...bytes));
      fragment = 'v1=' + base64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
    }
  }
  if (fragment.length > 64000) throw new Error('Link too long. Use Copy page instead.');
  return at('playground.html') + '#' + fragment;
}

async function readSharedExample(hash) {
  if (hash.length > 64001) throw new Error('Link too long');
  let json;
  if (hash.startsWith('#v1=')) {
    const base64 = hash.slice(4).replaceAll('-', '+').replaceAll('_', '/');
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
    const reader = stream.getReader(), chunks = [];
    let length = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > shareLimit) {
        await reader.cancel();
        throw new Error('Example too large');
      }
      chunks.push(value);
    }
    json = await new Blob(chunks).text();
  } else if (hash.startsWith('#text=')) {
    json = decodeURIComponent(hash.slice(6));
  } else throw new Error('Missing example');
  const data = JSON.parse(json);
  if (!languages.every(k => typeof data?.[k] === 'string') || !languages.some(k => data[k].trim())) throw new Error('Invalid example');
  return {
    ...sourceFields(data), kit: data.kit === true, dev: data.dev === true, light: data.light === true,
    body: data.body === 'embed' ? 'embed' : '',
    height: Number.isInteger(data.height) ? Math.max(120, Math.min(900, data.height)) : 360,
  };
}

// Use the same published assets as Copy page. Only submit on a direct click.
function openPen(state, title) {
  const base = 'https://zumerlab.com/orbit/';
  const resources = [base + 'orbit/orbit.min.js'];
  if (state.dev) resources.push(base + 'orbit/orbit-dev.js');
  const kitTag = state.kit ? `<script type="module" src="https://zumerlab.com/orbit/kit/src/orbit-kit.js"><\/script>\n` : '';
  const classes = [state.light && 'light', state.body].filter(Boolean);
  const form = document.createElement('form');
  Object.assign(form, { method: 'post', action: 'https://codepen.io/pen/define', target: '_blank', rel: 'noopener noreferrer' });
  const input = document.createElement('input');
  input.type = 'hidden';
  input.name = 'data';
  input.value = JSON.stringify({
    title: 'Orbit · ' + title,
    html: kitTag + state.html, css: frameCSS + accentCSS() + '\n' + state.css,
    js: (classes.length ? 'document.body.className = ' + JSON.stringify(classes.join(' ')) + ';\n' : '') + state.js,
    css_external: base + 'assets/fonts.css;' + base + 'orbit/orbit.min.css',
    js_external: resources.join(';'),
  });
  form.append(input);
  document.body.append(form);
  form.submit();
  form.remove();
}

// Parse in an inert template. A syntax error is different from an empty data set.
function kitError(source) {
  const template = document.createElement('template');
  template.innerHTML = source;
  for (const el of template.content.querySelectorAll('[data]')) {
    const raw = el.getAttribute('data');
    if (!el.localName.startsWith('o-') || !raw.trim()) continue;
    try { JSON.parse(raw); }
    catch (error) { return '<' + el.localName + '> invalid JSON in "data": ' + error.message; }
  }
  return '';
}

// Keep editor controls out of copied pages, shared source and Pens.
// Sandboxed previews have opaque origins. Only exchange the selected mode.
function layoutPreview() {
  addEventListener('message', e => {
    if (e.source !== parent || !['flex', 'grid', 'orbit'].includes(e.data)) return;
    document.querySelector('nav[o-layout]')?.setAttribute('o-layout', e.data);
  });
  document.addEventListener('click', e => {
    if (e.target.closest('nav[o-layout] a[href^="#"]')) e.preventDefault();
  });
}

function layoutSwitch(frame, state, changed) {
  const group = document.createElement('div');
  group.className = 'layout-switch';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Choose a layout');
  const layout = /(<nav\b[^>]*?\so-layout\s*=\s*["'])(orbit|grid|flex)(?=["'])/i;
  function reflect() {
    const mode = state.html.match(layout)?.[2];
    for (const button of group.children) {
      button.disabled = !mode;
      button.setAttribute('aria-pressed', String(mode === button.value));
    }
    if (mode) frame.contentWindow?.postMessage(mode, '*');
  }
  for (const name of ['Flexbox', 'Grid', 'Orbit']) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.value = name === 'Flexbox' ? 'flex' : name.toLowerCase();
    b.onclick = () => {
      state.html = state.html.replace(layout, '$1' + b.value);
      changed();
    };
    group.append(b);
  }
  frame.before(group);
  frame.addEventListener('load', reflect);
  return reflect;
}

async function copyExample(button, value, manual) {
  const label = button.dataset.label ||= button.textContent;
  button.disabled = true;
  try {
    // Safari requires clipboard access before asynchronous compression finishes.
    if (window.ClipboardItem && navigator.clipboard?.write) {
      const blob = value.then(text => new Blob([text], { type: 'text/plain' }));
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
    } else await navigator.clipboard.writeText(await value);
    button.textContent = button.dataset.act === 'share' ? 'Link copied' : 'Copied';
  } catch {
    try {
      manual.value = await value;
      button.parentNode.append(manual);
      manual.hidden = false;
      manual.focus();
      manual.select();
      button.textContent = 'Copy manually';
    } catch (error) {
      button.textContent = error.message;
    }
  } finally {
    button.disabled = false;
    setTimeout(() => { button.textContent = label; }, 2200);
  }
}

function example(fig, n, initial = exampleState(fig)) {
  const shared = fig.hasAttribute('data-shared');
  const switches = fig.hasAttribute('data-layout-switch');
  const original = sourceFields(initial);
  const state = { ...initial, ...original };
  const tabs = languages.filter(k => state[k]);
  const key = shared ? null : draftKey(n, original);
  if (key) {
    try {
      const draft = JSON.parse(localStorage.getItem(key));
      for (const k of tabs) if (typeof draft?.[k] === 'string') state[k] = draft[k];
    } catch { /* The reader may have blocked storage. */ }
  }
  const frame = document.createElement('iframe');
  frame.className = 'preview';
  frame.title = fig.dataset.title || 'Example ' + (n + 1);
  frame.loading = 'lazy';
  frame.setAttribute('sandbox', 'allow-scripts');
  const height = parseInt(fig.dataset.height || '300', 10);
  frame.style.height = height + 'px';
  frame.style.background = state.light ? '#f6f7f9' : '#0c0f13';
  frame.hidden = shared;
  const bar = document.createElement('div');
  bar.className = 'bar';
  if (shared) bar.innerHTML = '<button type="button" data-act="run">Run example</button>';
  for (const k of tabs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tab = k;
    b.textContent = k.toUpperCase();
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-controls', 'example-code-' + n);
    bar.append(b);
  }
  bar.insertAdjacentHTML('beforeend', '<span class="spacer"></span>' +
    '<button type="button" data-act="copy">Copy page</button>' +
    '<button type="button" data-act="share">Share</button>');
  const toggles = bar.querySelectorAll('[data-tab]');
  const code = document.createElement('div');
  code.className = 'code';
  code.id = 'example-code-' + n;
  const tools = document.createElement('div');
  tools.className = 'bar editor-tools';
  tools.innerHTML = '<span role="status"></span><span class="spacer"></span>' +
    '<button type="button" data-act="reset">Reset</button>' +
    '<button type="button" data-act="pen">Open in CodePen <span aria-hidden="true">↗&#xfe0e;</span></button>';
  const status = tools.firstElementChild;
  const reset = tools.querySelector('[data-act=reset]');
  const problem = document.createElement('div');
  problem.className = 'example-error';
  problem.setAttribute('role', 'status');
  const manual = document.createElement('textarea');
  manual.readOnly = true;
  manual.hidden = true;
  manual.className = 'manual-copy';
  manual.setAttribute('aria-label', 'Copy manually');
  const palette = fig.closest('.comparison') && window.palettePreview;
  const extra = switches || shared ? layoutPreview : palette;
  const render = () => {
    if (state.kit) problem.textContent = kitError(state.html);
    if (frame.hidden) return;
    frameReady.then(() => {
      if (frame.isConnected) frame.srcdoc = exampleDocument(state, false, extra);
    });
  };

  // The textarea is transparent over a highlighted copy of its text.
  const shade = document.createElement('pre');
  shade.className = 'hl';
  shade.setAttribute('aria-hidden', 'true');
  const area = document.createElement('textarea');
  area.spellcheck = false;
  area.setAttribute('autocapitalize', 'off');
  area.setAttribute('autocomplete', 'off');
  code.append(shade, area);
  const paint = () => {
    shade.innerHTML = highlight(area.value, tab) + '\n ';
    shade.scrollTop = area.scrollTop;
    shade.scrollLeft = area.scrollLeft;
  };
  area.addEventListener('scroll', () => { shade.scrollTop = area.scrollTop; shade.scrollLeft = area.scrollLeft; });
  let tab = null;
  function openTab(k) {
    tab = k;
    fig.classList.toggle('open', !!tab);
    for (const toggle of toggles) toggle.setAttribute('aria-expanded', String(toggle.dataset.tab === tab));
    if (!tab) return;
    area.setAttribute('aria-label', frame.title + ' · ' + tab.toUpperCase());
    area.value = state[tab];
    area.style.height = 'auto';
    area.style.height = Math.min(520, Math.max(180, area.scrollHeight + 4)) + 'px';
    paint();
  }
  let timer, paintFrame, reflect;
  function changed(save = true) {
    manual.hidden = true;
    reflect?.();
    const dirty = tabs.some(k => state[k] !== original[k]);
    reset.disabled = !dirty;
    if (dirty) fig.dataset.edited = 'true';
    else delete fig.dataset.edited;
    status.textContent = dirty ? (shared ? 'Edited' : 'Saved locally') : '';
    if (!save || !key) return;
    try {
      if (dirty) localStorage.setItem(key, JSON.stringify(sourceFields(state)));
      else localStorage.removeItem(key);
    } catch {
      status.textContent = dirty ? 'Not saved' : 'Storage unavailable';
    }
  }
  bar.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    manual.hidden = true;
    if (b.dataset.tab) openTab(b.dataset.tab === tab ? null : b.dataset.tab);
    if (b.dataset.act === 'copy') copyExample(b, frameReady.then(() => exampleDocument(state, true)), manual);
    if (b.dataset.act === 'share') copyExample(b, shareExample(state, height), manual);
    if (b.dataset.act === 'run') {
      frame.hidden = false;
      b.remove();
      render();
    }
  });
  const pen = tools.querySelector('[data-act=pen]');
  pen.disabled = true;
  frameReady.then(() => { pen.disabled = false; });
  pen.onclick = () => openPen(state, frame.title);
  reset.onclick = () => {
    clearTimeout(timer);
    Object.assign(state, original);
    if (tab) openTab(tab);
    changed();
    render();
  };
  // Return to the opener even when the editor is the last control in a
  // document. In the gallery, leave the surrounding dialog open.
  area.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
    const opener = bar.querySelector('[data-tab][aria-expanded="true"]');
    if (!opener) return;
    event.preventDefault();
    opener.click();
    opener.focus();
  });
  area.addEventListener('input', () => {
    if (!tab) return;
    state[tab] = area.value;
    changed();
    if (!paintFrame) paintFrame = requestAnimationFrame(() => {
      paintFrame = null;
      if (tab && fig.isConnected) paint();
    });
    clearTimeout(timer);
    timer = setTimeout(render, 300);
  });
  const cap = fig.querySelector('figcaption');
  for (const part of [frame, bar, problem, code, tools]) fig.insertBefore(part, cap);
  if (switches) reflect = layoutSwitch(frame, state, () => {
    if (tab === 'html') openTab(tab);
    changed();
  });
  if (shared || switches) openTab(tabs[0]);
  changed(false);
  render();
}

header();
nav();
pager();
headings();
document.querySelectorAll('figure.example').forEach((fig, index) => example(fig, index));
highlightBlocks();
fillStars();
