// Make edits on an inert copy. Orbit only sees the finished drawing.
function drawingTemplate(model, period) {
  const template = document.getElementById('demo-' + model.slug).cloneNode(true);
  model.update?.(template.content, period);
  return template;
}

(async () => {
  'use strict';
  const $ = (s, base = document) => base.querySelector(s);
  const all = (s, base = document) => Array.from(base.querySelectorAll(s));
  const two = (n) => String(n).padStart(2, '0');
  const gallery = $('#gallery'),
    detail = $('#detail');
  const icons = {
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2.5',
    dash: 'M3 3h7v10H3zM14 3h7v6h-7zM3 17h7v4H3zM14 13h7v8h-7z',
    heart:
      'M20.6 5.4a5.55 5.55 0 0 0-7.85 0L12 6.2l-.75-.8a5.55 5.55 0 0 0-7.85 7.85l8.6 8.2 8.6-8.2a5.55 5.55 0 0 0 0-7.85Z',
    grid: 'M3 4q0-1 1-1h5q1 0 1 1v5q0 1-1 1H4q-1 0-1-1ZM14 4q0-1 1-1h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1ZM3 15q0-1 1-1h5q1 0 1 1v5q0 1-1 1H4q-1 0-1-1ZM14 15q0-1 1-1h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1Z',
    list: 'M4 5h.6M4 12h.6M4 19h.6M9 5h12M9 12h12M9 19h12',
    pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    close: 'M5 5l14 14M5 19 19 5',
    expand: 'M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6',
    info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.5',
  };
  const icon = (key) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" class="ui"><path d="${icons[key]}"/></svg>`;
  all('[data-icon]').forEach((span) => (span.outerHTML = icon(span.dataset.icon)));
  const tabs = {
    clocks: 'World clocks',
    dashboards: 'Dashboards',
    favorites: 'Favorites',
  };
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
  const isIndex = !!catalog.directory;
  const pieces = [...(window.pieces || [])];
  // Clocks and dashboards keep their original numeric keys. Page names stay
  // stable even when the examples index is reordered.
  if (isIndex || saved.favorites.some(key => typeof key === 'string')) {
    try {
      pieces.push(...await catalog.entries());
    } catch (error) {
      console.warn('Could not read the examples index', error);
      if (isIndex) return;
    }
  }
  if (isIndex) {
    catalog.directory.hidden = true;
    $('.options').hidden = false;
  }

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
  const cityOf = (id) => (cities.includes(saved.cities[id]) ? saved.cities[id] : pieces[id].city);
  function sync(now = new Date()) {
    if (isIndex) return;
    const short = saved.format === '12';
    const hour = now.getHours();
    const suffix = short ? (hour < 12 ? ' AM' : ' PM') : '';
    $('#now').textContent =
      [short ? hour % 12 || 12 : hour, now.getMinutes(), now.getSeconds()].map(two).join(':') + suffix;
    for (const el of all('[data-kind="clock"]')) {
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
    $('.back').focus();
  };
  const keyOf = id => pieces[id].url ? pieces[id].slug : id;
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
    if (piece.periods && (!Number.isInteger(saved.periods[id]) || !piece.periods[saved.periods[id]]))
      saved.periods[id] = 0;
  }
  const period = (id) =>
    choice('View for ' + pieces[id].name, pieces[id].periods, saved.periods[id] || 0, 'period');
  const panel = '<div class="panel"></div>';
  const object = '<div class="object" aria-hidden="true"></div>';
  function mount(container) {
    const id = Number(container.dataset.id);
    const model = pieces[id];
    if (model.url) return catalog.observe($('.sample', container), model);
    const root = $(model.zone ? '.object' : '.panel', container);
    const period = saved.periods[id] || 0;
    const { content } = drawingTemplate(model, period);
    if (model.setup) {
      // Setup reads individual marks before the fragment joins the document.
      Orbit.repeat(content);
      model.setup(content, period);
    }
    root.replaceChildren(content);
  }
  function tile(id) {
    const piece = pieces[id],
      isClock = !!piece.zone;
    const kind = isClock ? 'clock' : 'dash';
    const expand = `<button class="open" aria-label="Open ${piece.name}" aria-haspopup="dialog"></button>`;
    if (piece.url) return `<article class="tile example-tile" data-id="${id}" style="--surface:${piece.bg}">
      ${expand}<div class="sample" inert aria-hidden="true"></div>
      <div class="legend"><div><h2>${esc(piece.name)}</h2><span>${esc(piece.feature)}</span></div>${favorite(id)}</div>
    </article>`;
    const content = isClock
      ? `${favorite(id)}
      ${object}
      <div class="caption"><div><h2>${piece.name}</h2><span class="location">${icon('pin')}<span data-clock="city"></span></span></div>${readout}</div>`
      : `<div class="dash-head"><h2>${piece.name}</h2><div class="card-tools">
        ${period(id)}${favorite(id)}<button class="square zoom" title="Open ${piece.name}" aria-label="Open ${piece.name}" tabindex="-1">${icon('expand')}</button>
      </div></div>${panel}`;
    return `<article class="tile ${kind}-tile" data-id="${id}" data-kind="${kind}" style="--surface:${piece.bg}">${expand}${content}</article>`;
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
  function render() {
    const [next, section, sample] = location.hash.slice(1).split('/');
    const selected = pieces.findIndex((p) => p.slug === next);
    const period = pieces[selected]?.periods?.findIndex((label) => sampleSlug(label) === sample);
    if (period >= 0) saved.periods[selected] = period;
    const groupName = pieces[selected]?.category || next;
    const category = pieces.some(p => p.category === groupName) ? groupName : 'all';
    tab = isIndex ? category : Object.hasOwn(tabs, next) ? next :
      pieces[selected]?.url ? 'favorites' : pieces[selected]?.periods ? 'dashboards' : 'clocks';
    all(isIndex ? '.example-index a' : '.gallery-tabs a').forEach((link) => {
      if (link.hash === '#' + tab) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    $('h1').textContent = isIndex ? 'Examples' : tabs[tab];
    document.title = $('h1').textContent + ' — Orbit';
    const matches = p => isIndex ? tab === 'all' || p.category === tab :
      tab === 'clocks' ? !!p.zone : !!p.periods;
    const ids = pieces.map((_, i) => i).filter(i => tab === 'favorites' ? marked(i) : matches(pieces[i]));
    const clocks = ids.filter(i => pieces[i].zone);
    const panels = ids.filter(i => pieces[i].periods);
    const pages = ids.filter(i => pieces[i].url);
    shown = [...clocks, ...panels, ...pages];
    document.body.dataset.tab = tab;
    if (!isIndex) {
      $('.instructions').hidden = tab === 'favorites';
      $('#format').hidden = !clocks.length;
      $('#layout').hidden = !shown.length;
      $('.options .sample-note')?.remove();
      if (panels.length && !clocks.length && !pages.length)
        $('.options').insertAdjacentHTML(
          'afterbegin',
          '<span class="sample-note">' + icon('info') + 'Sample data</span>'
        );
    }
    const group = (items, kind, label) => items.length
      ? `<section aria-label="${label}" class="collection ${kind}-set">${items.map(tile).join('')}</section>`
      : '';
    catalog.clear();
    gallery.innerHTML = group(clocks, 'clock', 'Clocks') +
      (clocks.length && panels.length
        ? '<h2 class="separator">Dashboards <small class="sample-note">Sample data</small></h2>' : '') +
      group(panels, 'dash', 'Dashboards') +
      (pages.length && (clocks.length || panels.length) ? '<h2 class="separator">Examples</h2>' : '') +
      group(pages, 'example', 'Examples') ||
      `<div class="empty">${icon('heart')}<h2>No favorites yet</h2><p>Select the heart on a <a href="#clocks">clock</a>, <a href="#dashboards">dashboard</a> or <a href="${at('examples/index.html')}">example</a> to save it here.</p></div>`;
    all('.tile', gallery).forEach(mount);
    applyLayout();
    count();
    sync();
    if (selected !== -1) {
      detailSet = [...shown];
      showDetail(selected);
      if (section === 'source' && !pieces[selected].url) $('details.source', detail).open = true;
    }
  }
  function showDetail(id, trigger) {
    const piece = pieces[id],
      isClock = !!piece.zone;
    const pos = detailSet.indexOf(id);
    history.replaceState(null, '', '#' + piece.slug);
    document.title = piece.name + ' · Orbit';
    detail.dataset.id = id;
    detail.dataset.kind = piece.url ? 'example' : isClock ? 'clock' : 'dash';
    detail.style.setProperty('--surface', piece.bg);
    detail.innerHTML = `<div class="details-top"><h2 id="detailName">${esc(piece.name)}</h2>
      <div class="card-tools">${piece.periods ? period(id) : ''}${favorite(id)}
        <button class="square dismiss" aria-label="Close" title="Close" autofocus>${icon('close')}</button>
      </div></div>
      ${piece.url ? '<div class="live"></div>' : isClock ? object + '<div class="detail-read">' + choice('City for ' + piece.name, cities, cities.indexOf(cityOf(id)), 'city') + readout + '</div>' : panel}
      <p class="detail-copy">${esc(piece.description)}${piece.periods ? ' Sample data.' : ''}</p>
      ${piece.url ? '' : '<details class="source"><summary>Edit source</summary></details>'}
      ${
        detailSet.length > 1
          ? `<div class="detail-nav">
        <button data-step="-1">Previous</button>
        <output>${two(pos + 1)} / ${two(detailSet.length)}</output>
        <button data-step="1">Next</button>
      </div>`
          : ''
      }`;
    if (piece.url) catalog.open($('.live', detail), piece);
    else {
      mount(detail);
      attachEditor(id, piece, isClock);
    }
    if (!detail.open) detail.showModal();
    detail.scrollTop = 0;
    if (!isIndex) sync();
    if (trigger) $(trigger, detail)?.focus();
  }
  function attachEditor(id, piece, isClock) {
    const source = $('details.source', detail);
    function sourceLink() {
      const sample = isClock ? '' : '/' + sampleSlug(piece.periods[saved.periods[id]]);
      const suffix = source.open ? '/source' + sample : '';
      history.replaceState(null, '', '#' + piece.slug + suffix);
    }
    const openSource = () =>
      openEditor(source, id, cityMap.get(cityOf(id)), saved.periods[id] || 0, saved.format === '12');
    source.addEventListener('toggle', () => {
      if (!detail.open || !source.isConnected) return;
      sourceLink();
      $('summary', source).textContent = source.open ? 'Close editor' : 'Edit source';
      if (source.open) openSource();
    });
    // Keep the copied page in sync with the city or sample, preserving local edits.
    source.addEventListener('gallerychange', () => {
      sourceLink();
      const fig = $('figure', source);
      if (!fig) return;
      const reset = () => {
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
    render();
    const hearts = all('.tile .love', gallery);
    (hearts[index] || hearts.at(-1) || $('.empty a', gallery)).focus();
  }
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = +btn.closest('[data-id]')?.dataset.id;
    if (btn.matches('.love')) {
      saved.favorites = marked(id) ? saved.favorites.filter(key => key !== keyOf(id)) : [...saved.favorites, keyOf(id)];
      save();
      count();
      all(`[data-id="${id}"] .love`).forEach((button) => {
        button.setAttribute('aria-pressed', marked(id));
        button.title = favLabel(id);
        button.setAttribute('aria-label', favLabel(id));
      });
      if (tab === 'favorites' && !detail.open) refreshFavorites();
    } else if (btn.matches('.tile .open,.zoom')) {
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
      saved.periods[id] = +select.value;
      all(`[data-id="${id}"]`).forEach((el) => {
        $('select', el).value = select.value;
        const root = $('.panel', el);
        pieces[id].update(root, saved.periods[id]);
        pieces[id].setup?.(root, saved.periods[id]);
      });
    } else {
      saved.cities[id] = cities[+select.value];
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
    delete detail.dataset.id;
    if (tab === 'favorites') refreshFavorites();
  });
  window.addEventListener('hashchange', () => {
    if (detail.open) detail.close();
    render();
    scrollTo(0, 0);
  });
  render();
  if (!isIndex) tick();
})();
