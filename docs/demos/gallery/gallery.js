// Make edits on an inert copy. Orbit only sees the finished drawing.
function drawingTemplate(model, period) {
  const template = document.getElementById('demo-' + model.slug).cloneNode(true);
  model.update?.(template.content, period);
  return template;
}

(() => {
  'use strict';
  const $ = (s, base = document) => base.querySelector(s);
  const all = (s, base = document) => Array.from(base.querySelectorAll(s));
  const two = (n) => String(n).padStart(2, '0');
  const gallery = $('#gallery'),
    detail = $('#detail');
  const icons = {
    heart:
      'M20.6 5.4a5.55 5.55 0 0 0-7.85 0L12 6.2l-.75-.8a5.55 5.55 0 0 0-7.85 7.85l8.6 8.2 8.6-8.2a5.55 5.55 0 0 0 0-7.85Z',
    grid: 'M3 4q0-1 1-1h5q1 0 1 1v5q0 1-1 1H4q-1 0-1-1ZM14 4q0-1 1-1h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1ZM3 15q0-1 1-1h5q1 0 1 1v5q0 1-1 1H4q-1 0-1-1ZM14 15q0-1 1-1h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1Z',
    list: 'M4 5h.6M4 12h.6M4 19h.6M9 5h12M9 12h12M9 19h12',
    close: 'M5 5l14 14M5 19 19 5',
  };
  const icon = (key) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" class="ui"><path d="${icons[key]}"/></svg>`;
  all('[data-icon]').forEach((span) => (span.outerHTML = icon(span.dataset.icon)));
  const links = all('.gallery-tabs a');
  const filters = new Set(links.map(link => link.hash.slice(1)));
  const search = $('#search');
  const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\borbit[ -]3\b/g, 'orbit3');
  // Keep previously shared filters working without exposing two taxonomies.
  const aliases = { demos: 'all', more: 'all', watches: 'clocks', calendar: 'clocks',
    mandalas: 'patterns', knobs: 'controls', progress: 'gauges' };
  const oldQueries = { 'orbit-3': 'Orbit 3', molecules: 'molecules' };
  let tab, shown, detailSet;
  const saved = { favorites: [], format: '24', layout: 'grid', cities: {}, periods: {} };
  try {
    Object.assign(saved, JSON.parse(localStorage.getItem('orbit-gallery-1')));
  } catch {}
  // A previous version or cleared preferences may leave a partial record.
  if (!Array.isArray(saved.favorites)) saved.favorites = [];
  for (const key of ['cities', 'periods']) {
    if (!saved[key] || typeof saved[key] !== 'object') saved[key] = {};
  }
  const save = () => {
    try {
      localStorage.setItem('orbit-gallery-1', JSON.stringify(saved));
    } catch {}
  };
  const pieces = catalog.entries();
  const keyOf = id => pieces[id].key;
  const searchIndex = pieces.map(p => normalize([
    p.name, p.feature, p.description, p.city, p.category, p.topics.join(' '),
    p.keywords, p.url?.includes('/orbit-3/') ? 'Orbit 3' : '',
  ].join(' ')));
  catalog.directory.hidden = true;
  $('.gallery-tabs').hidden = $('.options').hidden = false;

  const cityMap = new Map(pieces.filter((p) => p.zone).map((p) => [p.city, p.zone]));
  Object.entries({
    Berlin: 'Europe/Berlin',
    Copenhagen: 'Europe/Copenhagen',
    Toronto: 'America/Toronto',
    Amsterdam: 'Europe/Amsterdam',
    Auckland: 'Pacific/Auckland',
    Bangkok: 'Asia/Bangkok',
    Bogotá: 'America/Bogota',
    Caracas: 'America/Caracas',
    Chicago: 'America/Chicago',
    'Mexico City': 'America/Mexico_City',
    Dubai: 'Asia/Dubai',
    Cairo: 'Africa/Cairo',
    'Hong Kong': 'Asia/Hong_Kong',
    Honolulu: 'Pacific/Honolulu',
    'La Paz': 'America/La_Paz',
    Lima: 'America/Lima',
    London: 'Europe/London',
    'Los Angeles': 'America/Los_Angeles',
    Madrid: 'Europe/Madrid',
    Melbourne: 'Australia/Melbourne',
    Montevideo: 'America/Montevideo',
    'New Delhi': 'Asia/Kolkata',
    Paris: 'Europe/Paris',
    Beijing: 'Asia/Shanghai',
    Quito: 'America/Guayaquil',
    'Rio de Janeiro': 'America/Sao_Paulo',
    Santiago: 'America/Santiago',
    Seoul: 'Asia/Seoul',
    Singapore: 'Asia/Singapore',
    Sydney: 'Australia/Sydney',
    Vancouver: 'America/Vancouver',
    UTC: 'UTC',
  }).forEach(([name, zone]) => cityMap.set(name, zone));
  const cities = ['Local time', ...[...cityMap.keys()].sort((a, b) => a.localeCompare(b, 'en'))];
  const cityOf = (id) => (cities.includes(saved.cities[keyOf(id)]) ? saved.cities[keyOf(id)] : pieces[id].city);
  function sync(now = new Date()) {
    const short = saved.format === '12';
    for (const el of all('[data-kind="clock"]')) {
      if (!$('.object', el).firstElementChild) continue;
      const id = +el.dataset.id;
      const city = cityOf(id);
      const label = $('[data-clock="city"]', el);
      if (label && label.textContent !== city) label.textContent = city;
      updateClock(el, cityMap.get(city), now, short, pieces[id].tick);
    }
  }
  function tick() {
    if (!document.hidden) sync();
    setTimeout(tick, 1010 - (Date.now() % 1000));
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sync();
  });
  if ($('#up')) $('#up').onclick = (e) => {
    e.preventDefault();
    scrollTo(0, 0);
    $('.gallery-tabs a').focus();
  };
  const marked = id => saved.favorites.includes(keyOf(id));
  const favLabel = (id) =>
    marked(id) ? 'Remove ' + pieces[id].name + ' from favorites' : 'Add ' + pieces[id].name + ' to favorites';
  function favorite(id) {
    return `<button class="love square" aria-label="${favLabel(id)}" title="${favLabel(id)}" aria-pressed="${marked(id)}">${icon('heart')}</button>`;
  }
  function count() {
    $('#count').textContent = saved.favorites.length;
    $('#count').hidden = !saved.favorites.length;
  }
  const readout =
    '<time class="readout"><span data-clock="main"></span><span class="secs" data-clock="secs"></span><sup data-clock="suffix"></sup></time>';
  function choice(title, opts, current, kind) {
    return `<label class="choice"><select aria-label="${title}" data-select="${kind}">${opts.map((v, i) => `<option value="${i}" ${current === i ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`;
  }
  for (const [id, piece] of pieces.entries()) {
    if (piece.periods && (!Number.isInteger(saved.periods[keyOf(id)]) || !piece.periods[saved.periods[keyOf(id)]]))
      saved.periods[keyOf(id)] = 0;
  }
  const period = (id) =>
    choice('View for ' + pieces[id].name, pieces[id].periods, saved.periods[keyOf(id)] || 0, 'period');
  const panel = '<div class="panel"></div>';
  const object = '<div class="object" aria-hidden="true"></div>';
  function mount(container) {
    const id = Number(container.dataset.id);
    const model = pieces[id];
    if (model.url) return catalog.preview($('.sample', container), model);
    const root = $(model.zone ? '.object' : '.panel', container);
    const period = saved.periods[keyOf(id)] || 0;
    const { content } = drawingTemplate(model, period);
    if (model.setup) {
      // Setup reads individual marks before the fragment joins the document.
      Orbit.repeat(content);
      model.setup(content, period);
    }
    root.replaceChildren(content);
  }
  // The combined view can contain thousands of marks. Keep only nearby
  // previews mounted. The tile itself holds its size and keyboard position.
  const previews = new IntersectionObserver(entries => {
    let clocks = false;
    for (const {target, isIntersecting} of entries) {
      if (!target.isConnected) continue;
      if (isIntersecting) {
        mount(target);
        if (target.dataset.kind === 'clock') clocks = true;
      } else {
        $('.sample, .object, .panel', target).replaceChildren();
      }
    }
    if (clocks) sync();
  }, {rootMargin: '240px'});
  const isWide = piece => !!piece.periods || piece.slug === 'observatory';
  function tile(id) {
    const piece = pieces[id];
    const kind = piece.zone ? 'clock' : piece.periods ? 'dash' : 'example';
    const artwork = piece.url ? '<div class="sample" inert></div>' : piece.zone ? object : panel;
    const caption = piece.zone ? '<span data-clock="city"></span>' + readout :
      esc(piece.feature || piece.category);
    return `<article class="tile ${kind}-tile${isWide(piece) ? ' wide' : ''}" data-id="${id}" data-kind="${kind}" data-slug="${piece.slug}" style="--surface:${piece.bg}">
      <button class="open" aria-label="Open ${esc(piece.name)}" aria-haspopup="dialog"></button>
      <div class="art" aria-hidden="true">${artwork}</div>
      <div class="legend">
        <div><h2>${esc(piece.name)}</h2><div class="subtitle">${caption}</div></div>
        <div class="card-tools">${piece.periods ? period(id) : ''}${favorite(id)}</div>
      </div>
    </article>`;
  }
  function applyLayout() {
    gallery.classList.toggle('list', saved.layout === 'list');
    all('.segment button').forEach((btn) =>
      btn.setAttribute('aria-pressed', saved[btn.parentElement.id] === btn.dataset.mode)
    );
  }
  all('.segment button').forEach(
    (btn) =>
      (btn.onclick = () => {
        saved[btn.parentElement.id] = btn.dataset.mode;
        applyLayout();
        sync();
        save();
      })
  );
  // A link like #spectrum/source/bass opens the exact code someone is reading.
  const sampleSlug = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  function filter() {
    const terms = normalize(search.value).trim().split(/\s+/);
    // Pair smaller pieces after filtering so a wide one never leaves a gap.
    // Keep the visual order, keyboard order and Previous/Next in sync.
    shown = [];
    let pending;
    pieces.forEach((piece, id) => {
      const included = tab === 'favorites' ? marked(id) : tab === 'all' || piece.topics.includes(tab);
      if (!included || !terms.every(term => searchIndex[id].includes(term))) return;
      if (isWide(piece)) shown.push(id);
      else if (pending === undefined) pending = id;
      else {
        shown.push(pending, id);
        pending = undefined;
      }
    });
    if (pending !== undefined) shown.push(pending);
    previews.disconnect();
    $('#format').hidden = tab !== 'clocks';
    gallery.innerHTML = shown.map(tile).join('') || (search.value.trim()
      ? '<div class="empty"><h2>No matches</h2><button id="clear">Clear search</button></div>'
      : `<div class="empty">${icon('heart')}<h2>No favorites yet</h2><p>Use the heart on an <a href="#all">example</a> to save it here.</p></div>`);
    all('.tile', gallery).forEach(tile => previews.observe(tile));
    applyLayout();
    count();
  }
  search.oninput = filter;
  for (const link of links) {
    link.addEventListener('click', () => {
      if (link.hash === location.hash && search.value) {
        search.value = '';
        filter();
      }
    });
  }
  function render() {
    const [next, section, sample] = location.hash.slice(1).split('/');
    const selected = pieces.findIndex(p => p.slug === next);
    const period = pieces[selected]?.periods?.findIndex(label => sampleSlug(label) === sample);
    if (period >= 0) saved.periods[keyOf(selected)] = period;
    tab = filters.has(next) ? next : Object.hasOwn(aliases, next) ? aliases[next] : 'all';
    if (Object.hasOwn(aliases, next)) history.replaceState(null, '', '#' + tab);
    search.value = Object.hasOwn(oldQueries, next) ? oldQueries[next] : '';
    for (const link of links) {
      if (link.hash === '#' + tab) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    document.title = 'Examples · Orbit';
    document.body.dataset.tab = tab;
    filter();
    if (selected !== -1) {
      detailSet = [...shown];
      showDetail(selected);
      if (section === 'source') $('details.source', detail).open = true;
    }
  }
  function showDetail(id, trigger) {
    const piece = pieces[id],
      isClock = !!piece.zone;
    const pos = detailSet.indexOf(id);
    history.replaceState(null, '', '#' + piece.slug);
    document.title = piece.name + ' · Orbit';
    detail.dataset.id = id;
    detail.dataset.slug = piece.slug;
    detail.dataset.kind = piece.url ? 'example' : isClock ? 'clock' : 'dash';
    detail.style.setProperty('--surface', piece.bg);
    detail.innerHTML = `<div class="details-top"><h2 id="detailName">${esc(piece.name)}</h2>
      <div class="card-tools">${piece.periods ? period(id) : ''}${favorite(id)}
        <button class="square dismiss" aria-label="Close" title="Close" autofocus>${icon('close')}</button>
      </div></div>
      ${piece.url ? '<div class="live"></div>' : isClock ? object + '<div class="detail-read">' + choice('City for ' + piece.name, cities, cities.indexOf(cityOf(id)), 'city') + readout + '</div>' : panel}
      <p class="detail-copy">${esc(piece.description)}${piece.periods ? ' Sample data.' : ''}</p>
      <details class="source"><summary>Edit source</summary></details>
      ${
        detailSet.length > 1
          ? `<div class="detail-nav">
        <button data-step="-1">Previous</button>
        <output>${two(pos + 1)} / ${two(detailSet.length)}</output>
        <button data-step="1">Next</button>
      </div>`
          : ''
      }`;
    if (piece.url) catalog.open($('.live', detail), piece, $('details.source', detail));
    else mount(detail);
    attachEditor(id, piece);
    if (!detail.open) detail.showModal();
    detail.scrollTop = 0;
    sync();
    if (trigger) $(trigger, detail)?.focus();
  }
  function attachEditor(id, piece) {
    const source = $('details.source', detail);
    function sourceLink() {
      const sample = !piece.periods ? '' : '/' + sampleSlug(piece.periods[saved.periods[keyOf(id)]]);
      const suffix = source.open ? '/source' + sample : '';
      history.replaceState(null, '', '#' + piece.slug + suffix);
    }
    const openSource = () =>
      openEditor(source, piece.key, cityMap.get(cityOf(id)), saved.periods[keyOf(id)] || 0, saved.format === '12');
    source.addEventListener('toggle', () => {
      if (!detail.open || !source.isConnected) return;
      sourceLink();
      $('summary', source).textContent = source.open ? 'Close editor' : 'Edit source';
      if (source.open) {
        if (piece.url) catalog.edit(source);
        else openSource();
      }
    });
    if (piece.url) return;
    // Keep the copied page in sync with the city or sample, preserving local edits.
    source.addEventListener('gallerychange', () => {
      sourceLink();
      const fig = $('figure', source);
      if (!fig) return;
      const reset = () => {
        $('button[data-act=reset]', fig)?.click();
        $('.edited', source)?.remove();
        fig.remove();
        if (source.open) openSource();
      };
      if (!fig.dataset.edited) reset();
      else if (!$('.edited', source)) {
        fig.insertAdjacentHTML(
          'beforebegin',
          '<p class="edited">Your edits use the previous selection. <button class="reset">Discard edits and load the current selection</button></p>'
        );
        $('.reset', source).onclick = reset;
      }
    });
  }
  function step(dir) {
    const n = detailSet.length;
    const index = (detailSet.indexOf(+detail.dataset.id) + dir + n) % n;
    if (n > 1) showDetail(detailSet[index], `[data-step="${dir}"]`);
  }
  function refreshFavorites() {
    const index = shown.findIndex((id) => !marked(id));
    if (index < 0) return;
    filter();
    const hearts = all('.tile .love', gallery);
    (hearts[index] || hearts.at(-1) || $('.empty a, .empty button', gallery)).focus();
  }
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = +btn.closest('[data-id]')?.dataset.id;
    if (btn.id === 'clear') {
      search.value = '';
      search.focus();
      filter();
    } else if (btn.matches('.love')) {
      saved.favorites = marked(id) ? saved.favorites.filter(key => key !== keyOf(id)) : [...saved.favorites, keyOf(id)];
      save();
      count();
      all(`[data-id="${id}"] .love`).forEach((button) => {
        button.setAttribute('aria-pressed', marked(id));
        button.title = favLabel(id);
        button.setAttribute('aria-label', favLabel(id));
      });
      if (tab === 'favorites' && !detail.open) refreshFavorites();
    } else if (btn.matches('.tile .open')) {
      detailSet = [...shown];
      showDetail(id);
    } else if (btn.matches('.dismiss')) detail.close();
    else if (btn.hasAttribute('data-step')) step(+btn.dataset.step);
  });
  document.addEventListener('change', (e) => {
    const select = e.target;
    if (!select.dataset.select) return;
    const id = +select.closest('[data-id]').dataset.id;
    if (select.dataset.select === 'period') {
      saved.periods[keyOf(id)] = +select.value;
      all(`[data-id="${id}"]`).forEach((el) => {
        $('select', el).value = select.value;
        const root = $('.panel', el);
        if (!root.firstElementChild) return;
        pieces[id].update(root, saved.periods[keyOf(id)]);
        pieces[id].setup?.(root, saved.periods[keyOf(id)]);
      });
    } else {
      saved.cities[keyOf(id)] = cities[+select.value];
      sync();
    }
    if (detail.contains(select)) $('details.source', detail).dispatchEvent(new Event('gallerychange'));
    save();
  });
  detail.addEventListener('click', (e) => {
    if (e.target !== detail) return;
    const r = detail.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      detail.close();
  });
  detail.addEventListener('keydown', (e) => {
    if (e.target.closest('select,.source,.live')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  detail.addEventListener('close', () => {
    if (detail.open) return;
    if (location.hash.split('/')[0] === '#' + pieces[detail.dataset.id]?.slug) {
      history.replaceState(null, '', '#' + tab);
      document.title = $('h1').textContent + ' · Orbit';
    }
    detail.replaceChildren();
    delete detail.dataset.kind;
    delete detail.dataset.slug;
    delete detail.dataset.id;
    if (tab === 'favorites') refreshFavorites();
  });
  window.addEventListener('hashchange', () => {
    if (detail.open) detail.close();
    render();
    scrollTo(0, 0);
  });
  render();
  tick();
})();
