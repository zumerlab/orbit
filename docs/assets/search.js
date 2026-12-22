// The search of the site. site.js loads it the first time it opens, and it
// loads search.json: [path, title, group, more words, [[id, heading, text]]].
// scripts/search.mjs writes that file.

const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const letter = (c) => c !== undefined && /[a-z0-9]/.test(c);

// Where a word is in a text: 3 for all of a word, 2 for its start, 1 inside another.
// "path" is a whole word in "o-path", and less of one than in "a path".
function find(text, word) {
  let best = 0, place = -1, times = 0;
  for (let i = text.indexOf(word); i >= 0 && times < 40; i = text.indexOf(word, i + 1)) {
    times++;
    const starts = !letter(text[i - 1]), ends = !letter(text[i + word.length]) && text[i + word.length] !== '-';
    const how = starts ? (ends ? 3 : 2) - (text[i - 1] === '-' && letter(text[i - 2]) ? .5 : 0) : 1;
    if (how > best) [best, place] = [how, i];
  }
  return { best, place, times };
}

// What someone types around a name in the docs: <o-arc>, .depth, o-look="moon".
const wordsOf = (query) => plain(query).split(/[\s,;]+/).map((word) => word.replace(/^[<.#"'([/]+|=.*$|[>"')\]:]+$/g, '')).filter(Boolean).slice(0, 8);

const LESS = { 'See it working': .7, Examples: .7, 'Use cases': .6, Lab: .8, Orbit: .8 };

const NAMED = ['Elements', 'Orbit Kit'];

function prepare(pages) {
  return pages.flatMap(([path, title, group, more, parts]) => parts.map(([id, heading, text], i) => ({
    url: id ? `${path}#${id}` : path, path, title, group, heading, text, first: i === 0,
    in: { heading: plain(heading), title: plain(title), more: i ? '' : plain(more), text: plain(text) },
  })));
}

function look(entries, words) {
  const whole = words.join(' '), found = [];
  entries.forEach((entry, order) => {
    let score = 0;
    for (const word of words) {
      const heading = find(entry.in.heading, word), title = find(entry.in.title, word), more = find(entry.in.more, word), text = find(entry.in.text, word);
      const points = heading.best * 20 + title.best * (entry.first ? 24 : 6) + more.best * 6 + text.best * 4 + Math.min(text.times, 5);
      // Two letters inside a longer word say nothing.
      if (!points || word.length < 3 && Math.max(heading.best, title.best, more.best, text.best) < 2) return;
      score += points;
    }
    // The page of an element names it before anything else.
    if (entry.first && NAMED.includes(entry.group) && find(entry.in.text, whole).best === 3 && entry.in.text.indexOf(whole) < 60) score += 60;
    if (entry.first && entry.in.title === whole) score += 90;
    else if (entry.in.heading === whole) score += 50;
    else if (words.length > 1 && (entry.in.heading.includes(whole) || entry.in.text.includes(whole))) score += 25;
    found.push({ entry, score: score * (LESS[entry.group] ?? 1), order });
  });
  found.sort((a, b) => b.score - a.score || a.order - b.order);
  // A page does not take the whole list.
  const times = new Map();
  return found.filter(({ entry: { path } }) => times.set(path, (times.get(path) ?? 0) + 1).get(path) <= 3).slice(0, 14).map(({ entry }) => entry);
}

// One letter more, less or changed, or two that swapped places. Long words can have two mistakes.
function apart(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before = [], last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    [before, last] = [last, row];
  }
  return last[b.length];
}

let vocabulary;
function closest(entries, word) {
  if (word.length < 4) return word;
  if (!vocabulary) {
    vocabulary = new Map();
    for (const { in: parts } of entries) for (const text of Object.values(parts)) for (const known of text.match(/[a-z][a-z0-9-]{2,}[a-z0-9]/g) ?? []) vocabulary.set(known, (vocabulary.get(known) ?? 0) + 1);
  }
  if ([...vocabulary.keys()].some((known) => known.includes(word))) return word;
  const most = word.length > 7 ? 2 : 1;
  let best = word, score = Infinity;
  for (const [known, times] of vocabulary) {
    const gap = apart(word, known, most);
    if (gap <= most && gap - Math.min(times, 99) / 100 < score) [best, score] = [known, gap - Math.min(times, 99) / 100];
  }
  return best;
}

const mark = (text, words) => {
  const flat = plain(text), on = new Uint8Array(text.length);
  // Accents aside, both have the same letters in the same places.
  if (flat.length === text.length) for (const word of words) for (let i = flat.indexOf(word); i >= 0; i = flat.indexOf(word, i + 1)) if (word.length > 2 || !letter(flat[i - 1])) on.fill(1, i, i + word.length);
  let out = '';
  for (let i = 0; i < text.length;) {
    let end = i;
    while (end < text.length && on[end] === on[i]) end++;
    out += on[i] ? `<mark>${escape(text.slice(i, end))}</mark>` : escape(text.slice(i, end));
    i = end;
  }
  return out;
};

function extract(entry, words) {
  const places = words.map((word) => find(entry.in.text, word)).filter(({ place }) => place >= 0).sort((a, b) => b.best - a.best);
  const place = places[0]?.place ?? 0;
  let from = place < 70 ? 0 : entry.text.lastIndexOf(' ', place - 45) + 1, to = Math.min(entry.text.length, from + 150);
  if (to < entry.text.length) to = Math.max(place, entry.text.lastIndexOf(' ', to));
  return `${from ? '…' : ''}${mark(entry.text.slice(from, to), words)}${to < entry.text.length ? '…' : ''}`;
}

const START = ['install.html', 'layouts.html', 'guide.html', 'craft/declarative.html', 'kit/index.html', 'examples/index.html'];

export default function setup(root) {
  const dialog = document.createElement('dialog');
  dialog.className = 'search';
  dialog.setAttribute('aria-label', 'Search');
  dialog.innerHTML = `<form method="dialog">
      ${document.querySelector('.search-open svg').outerHTML}
      <input type="search" role="combobox" placeholder="Search the docs" aria-label="Search the docs" aria-controls="search-results" aria-expanded="false" aria-autocomplete="list"
        autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go">
      <button type="button">Close</button>
    </form>
    <p role="status"></p>
    <div role="listbox" id="search-results" aria-label="Results"></div>`;
  document.body.append(dialog);
  const input = dialog.querySelector('input'), list = dialog.querySelector('[role="listbox"]'), status = dialog.querySelector('p');
  let entries = null, chosen = -1;

  const choose = (index, scroll = true) => {
    const options = list.children;
    if (!options.length) { chosen = -1; input.removeAttribute('aria-activedescendant'); return; }
    options[chosen]?.setAttribute('aria-selected', 'false');
    chosen = (index + options.length) % options.length;
    options[chosen].setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', options[chosen].id);
    if (scroll) options[chosen].scrollIntoView({ block: 'nearest' });
  };
  function show() {
    if (!entries) return;
    let words = wordsOf(input.value), results = words.length ? look(entries, words) : START.map((path) => entries.find((entry) => entry.path === path)).filter(Boolean);
    status.textContent = '';
    if (words.length && !results.length) {
      const typed = words.join(' ');
      words = words.map((word) => closest(entries, word));
      results = look(entries, words);
      status.textContent = results.length ? `Nothing for “${typed}”. These are for “${words.join(' ')}”.` : `Nothing for “${input.value.trim()}”.`;
    }
    list.innerHTML = results.map((entry, i) => `<a role="option" id="search-${i}" tabindex="-1" aria-selected="false" href="${escape(new URL(entry.url, root).href)}">` +
      `<strong><span>${mark(entry.heading || entry.title, words)}</span><small>${escape(entry.heading ? entry.title : entry.group)}</small></strong>` +
      `<span>${extract(entry, words)}</span></a>`).join('');
    input.setAttribute('aria-expanded', String(results.length > 0));
    list.scrollTop = 0;
    chosen = -1;
    choose(0);
  }
  input.addEventListener('input', show);
  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) { e.preventDefault(); choose(chosen + step); }
    // A search field takes the first Escape to clear its text. Here one is enough to leave.
    if (e.key === 'Escape') { e.preventDefault(); dialog.close(); }
    // A new tab with the keys that open one for a link.
    if (e.key === 'Enter') {
      e.preventDefault();
      list.children[chosen]?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey }));
    }
  });
  list.addEventListener('pointermove', (e) => {
    const option = e.target.closest('[role="option"]');
    if (option && option !== list.children[chosen]) choose([...list.children].indexOf(option), false);
  });
  list.addEventListener('click', (e) => {
    // On this page, only the part changes: get out of its way.
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.target.closest('a')) dialog.close();
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  let loading;
  const load = () => loading ??= fetch(new URL('assets/search.json', root)).then(async (response) => {
    if (!response.ok) throw new Error(response.status);
    entries = prepare(await response.json());
    show();
  }).catch(() => {
    loading = null;
    status.textContent = 'The search could not load. Close it and try again.';
  });
  return {
    load,
    open() {
      if (!dialog.open) dialog.showModal();
      input.focus();
      input.select();
      if (!entries) status.textContent = 'Loading…';
      load();
    },
  };
}
