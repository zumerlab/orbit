// Read each example from the page that documents it. Keep IDs, timers and styles
// local to its frame so two copies of an instrument can run side by side.
const catalog = (() => {
  const directory = document.querySelector('#directory');
  const base = at('examples/index.html');
  const cache = new Map();
  async function load(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not read ' + url);
    return response.text();
  }
  function parse(text) {
    const template = document.createElement('template');
    template.innerHTML = text;
    return template.content;
  }
  function entries() {
    return [...directory.querySelectorAll('[data-topics]')].map(item => {
      const topics = item.dataset.topics.split(' ');
      if (item.dataset.model) {
        // Existing settings and the editor use the original template index.
        const key = window.pieces.findIndex(model => model.slug === item.dataset.model);
        return {...window.pieces[key], key, topics};
      }
      const link = item.querySelector('a.card');
      const url = new URL(link.getAttribute('href'), base);
      const slug = url.hash.slice(1) || url.pathname.split('/').pop().replace(/\.html$/, '');
      return {
        url: url.href, slug, key: slug, topics,
        name: link.querySelector('strong').textContent,
        feature: link.dataset.feature, keywords: item.dataset.keywords,
        description: link.querySelector('span').textContent,
        bg: '#14191f',
      };
    });
  }

  let demoStyles;
  async function read(piece) {
    if (['observatory', 'inspector', 'spatial', 'benchmark'].includes(piece.slug)) {
      return [await instrumentExample(piece, load, parse)];
    }
    const page = parse(await load(piece.url));
    const figures = [...page.querySelectorAll('figure.example')];
    if (figures.length) return figures.map(fig => {
      const heading = fig.previousElementSibling;
      return {
        ...exampleState(fig), height: Number(fig.dataset.height) || 400,
        label: fig.dataset.title || (heading?.matches('h3') ? heading.textContent : piece.name),
      };
    });

    // The standalone demos keep the drawing and controls in the same <main>.
    const main = page.querySelector('main');
    main.querySelectorAll('.demo-head, :scope > a.back, :scope > a[href*="examples"], .concepts, :scope > header, :scope > footer').forEach(el => el.remove());
    const numbered = main.matches('.demo-page');
    let css = page.querySelector('style').textContent.trim();
    if (numbered) {
      demoStyles ||= load(at('demos/demo.css')).catch(error => { demoStyles = null; throw error; });
      const shared = (await demoStyles).replace(/^@import.*$/m, '').trim();
      css = shared + '\n\n' + css;
      main.querySelectorAll('.notes > :not(.controls, [id])').forEach(el => el.remove());
      css += '\n.embed .notes > ul[id] { display: grid; margin: 0 auto; max-width: 420px; }';
    } else {
      css += '\nbody { overflow: auto; } main { padding: 12px; }';
    }
    return [{
      html: main.outerHTML, css, js: [...page.querySelectorAll('script:not([src])')].at(-1).textContent.trim(),
      body: numbered ? 'embed' : '', dev: !!page.querySelector('script[src$="orbit-dev.js"]'),
      height: numbered ? 510 : 600,
    }];
  }
  function sources(piece) {
    if (!cache.has(piece.url)) cache.set(piece.url, read(piece).catch(error => {
      cache.delete(piece.url);
      throw error;
    }));
    return cache.get(piece.url);
  }

  function preview(target, piece) {
    const frame = document.createElement('iframe');
    frame.title = piece.name;
    frame.tabIndex = -1;
    target.replaceChildren(frame);
    Promise.all([sources(piece), frameReady]).then(([[state]]) => {
      if (!frame.isConnected) return;
      const crop = piece.slug === 'playground' || piece.slug === '00-universe';
      const css = state.css + `
        body { overflow: hidden; }
        .stage { min-height: 100vh; }
        .controls, .embed .notes { display: none !important; }
        .stage:has(> .controls) { grid-template-rows: 1fr; }
        .stage > .bigbang { max-height: 94vh; }
        ${crop ? 'main { padding: 0; } main > :not(.layout, #layout), .panel > :not(.workspace), .workspace > :not(.stage), .layout > :not(.stage) { display: none; } .stage { min-height: 100vh; } .layout, .workspace { display: block; }' : ''}
        ${state.thumbnailCSS || ''}
      `;
      frame.srcdoc = exampleDocument({...state, css});
    }).catch(() => { if (frame.isConnected) target.textContent = 'Preview unavailable'; });
  }
  function edit(source) {
    const bar = source.querySelector('.bar');
    if (!bar) return;
    if (!bar.querySelector('[aria-expanded="true"]')) bar.querySelector('[data-tab="html"]').click();
    bar.scrollIntoView({block: 'center'});
  }
  async function open(container, piece, source) {
    const link = document.createElement('a');
    link.href = piece.url;
    link.textContent = 'Full example';
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = 'Loading example…';
    source.hidden = true;
    container.append(status, link);
    try {
      const states = await sources(piece);
      if (!container.isConnected) return;
      status.remove();
      const block = document.createElement('div');
      container.prepend(block);
      function show(index) {
        const fig = document.createElement('figure');
        fig.className = 'example';
        fig.dataset.title = piece.name;
        fig.dataset.height = states[index].height;
        source.querySelector('figure')?.remove();
        source.append(fig);
        example(fig, 'catalog', {...states[index]});
        // Keep one live preview when the code panel opens or closes.
        block.replaceChildren(fig.querySelector('.preview'));
        source.hidden = false;
        if (source.open) edit(source);
      }
      if (states.length > 1) {
        const select = document.createElement('select');
        select.setAttribute('aria-label', 'Example variant');
        states.forEach((state, i) => {
          const label = i && state.label === states[0].label ? 'Variation' : state.label;
          select.add(new Option(label, i));
        });
        select.onchange = () => show(select.selectedIndex);
        container.prepend(select);
      }
      show(0);
    } catch {
      status.textContent = 'Could not load this example. ';
      const retry = document.createElement('button');
      retry.textContent = 'Retry';
      retry.onclick = () => { container.replaceChildren(); open(container, piece, source); };
      status.append(retry);
    }
  }
  return {directory, entries, preview, open, edit};
})();
