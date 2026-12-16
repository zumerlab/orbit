// Reuse the site's live editor. Read the same files the gallery uses, keeping
// shared helpers and the selected demo. Copied pages need no gallery runtime.
async function openEditor(container, id, zone, period, short) {
  const existing = container.querySelector('figure');
  if (existing) {
    existing.scrollIntoView({ block: 'nearest' });
    return;
  }
  const model = pieces[id];
  const fig = document.createElement('figure');
  fig.className = 'example';
  fig.dataset.title = model.name;
  fig.dataset.height = model.zone ? '400' : '360';
  const summary = container.querySelector('summary');
  summary.textContent = 'Edit source';
  fig.addEventListener(
    'input',
    () => {
      fig.dataset.edited = 'true';
    },
    { once: true }
  );
  container.append(fig);

  const load = async (file) => {
    const response = await fetch(file);
    if (!response.ok) throw new Error(file);
    const text = await response.text();
    return text
      .replace(/\/\* demo: ([\w-]+) \*\/([\s\S]*?)\/\* demo: end \*\//g, (_, slug, block) =>
        slug === model.slug ? block.trimEnd() : ''
      )
      .replace(/\n(?:[ \t]*\n)+/g, '\n\n');
  };
  const part = (name, text) => {
    const block = document.createElement('script');
    block.type = 'text/plain';
    block.setAttribute('data-' + name, '');
    block.textContent = text;
    fig.append(block);
  };
  try {
    const [js, css, movement] = await Promise.all([
      load(model.source + '.js'),
      load(model.source + '.css'),
      model.zone ? load('clock.js') : '',
    ]);
    if (!fig.isConnected) return;

    const controls = model.zone
      ? ''
      : `
  <label class="controls">View
    <select>${model.periods.map((name, i) => `<option${period === i ? ' selected' : ''}>${name}</option>`).join('')}</select>
  </label>`;
    part(
      'html',
      `<div class="stage">
  <div class="drawing" role="group" aria-label="${model.name}"></div>${controls}
</div>`
    );
    const layout = model.zone
      ? '.drawing { width: min(92%, 100vh - 48px); aspect-ratio: 1; }'
      : `.drawing { width: min(100%, 200vh - 156px); aspect-ratio: 2; container-type: inline-size; }
select { background: var(--panel); color: var(--text); font: inherit; padding: 4px; }`;
    part(
      'css',
      `body { background: ${model.bg}; font: 15px/1.4 system-ui, sans-serif; }
.stage { align-content: center; gap: 14px; }
${layout}

${css
  .trim()
  .replace(/['"]?\bInter\b['"]?/g, 'system-ui')
  .replace(/['"]?\bMono\b['"]?/g, 'ui-monospace')}`
    );

    const mount = model.zone
      ? `drawing.innerHTML = model.render();
function tick() {
  updateClock(drawing, model, ${JSON.stringify(zone)}, new Date(), ${short});
  setTimeout(tick, 1010 - Date.now() % 1000);
}
tick();`
      : `const view = document.querySelector('select');
function draw() {
  drawing.innerHTML = model.render(view.selectedIndex);
}
view.addEventListener('change', draw);
draw();`;
    part(
      'js',
      `// ${model.name}
const pieces = [];
${js.trim()}

${movement.trim()}
const model = pieces[${id}];
const drawing = document.querySelector('.drawing');
${mount}`
    );
    example(fig, id);
    if (container.open && document.activeElement === summary) fig.scrollIntoView({ block: 'nearest' });
  } catch (error) {
    fig.remove();
    summary.textContent = 'Source unavailable. Reopen to retry.';
    console.error('Could not load the Orbit example', error);
  }
}
