// Builds docs/assets/search.json, what the search of the site looks through:
// every page of docs/ in parts, one for each of its headings.
//   node scripts/search.mjs           write it, after changing docs
//   node scripts/search.mjs --check   fail if it is out of date
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const DOCS = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const read = path => readFileSync(join(DOCS, path), 'utf8');

const files = readdirSync(DOCS, { recursive: true }).map(file => file.split(sep).join('/')).filter(file => file.endsWith('.html')).sort();
const isPage = path => path !== '404.html' && !/http-equiv="refresh"|name="robots" content="noindex"/i.test(read(path));

// The menu of the site gives each page its group, and the order of the ones that match alike.
const menu = read('assets/site.js').match(/const NAV = (\[[\s\S]*?\n\]);/)[1];
const groups = new Map(vm.runInNewContext(menu).flatMap(([title, items]) => items.map(([, path]) => [path, title])));
const groupOf = path => groups.get(path) ?? (/^(examples|demos)\//.test(path) ? 'Examples' : /^use-cases\//.test(path) ? 'Use cases' : /^lab\//.test(path) ? 'Lab' : 'Orbit');

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', middot: '·', rarr: '→', larr: '←', times: '×', deg: '°', minus: '−' };
const decode = text => text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, name) => name[0] !== '#' ? entities[name] ?? whole
  : String.fromCodePoint(/^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10)));
// A card has its name and what it says one after the other.
const plain = html => decode(html.replace(/<\/strong>\s*<span>/gi, ': ').replace(/<\/?(?:a|b|code|em|i|small|span|strong|sub|sup|kbd|abbr)\b[^>]*>/gi, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const without = (html, tag) => html.replace(new RegExp(`<(${tag})\\b[\\s\\S]*?</\\1>`, 'gi'), ' ');

// The id that site.js gives to a heading that has none. Both have to agree.
const slug = text => text.toLowerCase().normalize('NFKD').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'part';

function partsOf(html, taken) {
  const parts = [{ id: '', heading: '', html: '' }];
  let last = 0;
  for (const match of html.matchAll(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi)) {
    parts.at(-1).html = html.slice(last, match.index);
    last = match.index + match[0].length;
    const heading = plain(match[3]);
    let id = match[2].match(/\bid="([^"]+)"/)?.[1];
    if (!id) {
      const base = slug(heading);
      id = base;
      for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
      taken.add(id);
    }
    parts.push({ id, heading, html: '' });
  }
  parts.at(-1).html = html.slice(last);
  return parts;
}

// The gallery knows other words for its examples, and has some that are not pages.
const gallery = read('examples/index.html');
const keywords = new Map(), models = [];
for (const [, item, content] of gallery.matchAll(/<li (data-topics=[^>]*)>([\s\S]*?)<\/li>/g)) {
  const more = [item.match(/data-topics="([^"]*)"/)[1], item.match(/data-keywords="([^"]*)"/)?.[1], content.match(/data-feature="([^"]*)"/)?.[1]].filter(Boolean).join(' ');
  const href = content.match(/<a class="card" href="([^"#]+)/)?.[1], model = item.match(/data-model="([^"]*)"/)?.[1];
  if (href) keywords.set(posix.normalize('examples/' + href), decode(more));
  if (model) models.push({ model, more });
}

const pages = files.filter(isPage).map(path => {
  const html = read(path);
  const taken = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  const title = decode(html.match(/<title>([\s\S]*?)<\/title>/i)[1]).replace(/ · Orbit(?: Lab)?$/, '').trim();
  const description = decode(html.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? '');
  let body = html.slice(html.search(/<main\b/i), html.lastIndexOf('</main>'));
  for (const tag of ['script', 'style', 'template', 'svg', 'nav', 'textarea', 'select']) body = without(body, tag);
  const parts = partsOf(body.replace(/<!--[\s\S]*?-->/g, '').replace(/<h1\b[\s\S]*?<\/h1>/i, ''), taken);
  const shown = /^(?:examples|demos|lab)\//.test(path);
  // Before its first heading, an example has the example itself: names of controls and numbers.
  const intro = shown ? '' : plain(parts[0].html);
  return { path, title: path === 'index.html' ? 'Orbit' : title, group: groupOf(path), more: keywords.get(path) ?? '', parts: [
    ['', '', intro || description],
    // Where to go next is not something to find.
    ...parts.slice(1).filter(({ heading }) => heading !== 'Next').map(({ id, heading, html }) => [id, heading, plain(html)]),
  ] };
});

// Those examples are described in the script that draws them.
const context = vm.createContext({ pieces: [] });
context.window = context;
const order = [...gallery.matchAll(/<script[^>]*src="\.\.\/(demos\/gallery\/[^"]+)"/g)].map(match => match[1]);
for (const file of order) {
  if (/(gallery|editor|clock)\.js$/.test(file)) continue;
  vm.runInContext(read(file), context, { filename: file });
}
for (const { model, more } of models) {
  const piece = context.pieces.find(piece => piece?.slug === model);
  if (!piece) throw new Error(`The gallery has no piece called ${model}`);
  pages.push({ path: `examples/index.html#${model}`, title: piece.name, group: 'Examples', more: [more, piece.keywords].flat().filter(Boolean).join(' '),
    parts: [['', '', [piece.feature, piece.description].filter(Boolean).join('. ')]] });
}

const rank = [...groups.keys()], place = path => rank.includes(path) ? rank.indexOf(path) : rank.length;
pages.sort((a, b) => place(a.path) - place(b.path) || (a.path < b.path ? -1 : 1));
const text = `[\n${pages.map(({ path, title, group, more, parts }) => JSON.stringify([path, title, group, more, parts])).join(',\n')}\n]\n`;
const out = 'assets/search.json';
if (process.argv.includes('--check')) {
  let now = '';
  try { now = read(out); } catch { /* It was never written. */ }
  if (now !== text) {
    console.error(`Out of date: docs/${out}. Run node scripts/search.mjs`);
    process.exit(1);
  }
} else writeFileSync(join(DOCS, out), text);
console.log(`search.json: ${pages.length} pages, ${pages.reduce((sum, { parts }) => sum + parts.length, 0)} parts, ${Math.round(text.length / 1024)} KB`);
