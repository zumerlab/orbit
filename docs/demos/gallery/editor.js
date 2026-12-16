// The site editor and "Copy page" use the same HTML that drives the gallery.
// Include only this example's functions. Each is self-contained and named.
function exampleScript(model, zone, short, movement) {
  const code = ["const drawing = document.querySelector('.drawing');"];
  // Functions declared inside a gallery module have one extra indent.
  const source = (fn) => fn.toString().replace(/^  /gm, '');
  if (model.setup) {
    code.push(source(model.setup));
    code.push('// Expand o-repeat before setup reads individual marks.\nOrbit.repeat(drawing);');
  }

  if (model.zone) {
    if (model.setup) code.push(model.setup.name + '(drawing);');
    if (model.tick) code.push(source(model.tick));
    code.push(movement.trim());
    const display = model.tick ? ', ' + model.tick.name : '';
    code.push(`function tick() {
  updateClock(drawing, ${JSON.stringify(zone)}, new Date(), ${short}${display});
  setTimeout(tick, 1010 - Date.now() % 1000);
}
tick();`);
  } else {
    code.push("const view = document.querySelector('select');");
    const setup = model.setup ? `${model.setup.name}(drawing, view.selectedIndex);` : '';
    if (setup) code.push(setup);
    code.push(source(model.update));
    // The initial values are already in the HTML. Keep them editable.
    code.push(`// Load another sample only when the selection changes.
view.addEventListener('change', () => {
  ${model.update.name}(drawing, view.selectedIndex);${setup ? '\n  ' + setup : ''}
});`);
  }
  return code.join('\n\n');
}

async function openEditor(container, id, zone, period, short) {
  const existing = container.querySelector('figure');
  if (existing) {
    existing.querySelector('.bar')?.scrollIntoView({ block: 'center' });
    return;
  }
  const model = pieces[id];
  const fig = document.createElement('figure');
  fig.className = 'example';
  fig.dataset.title = model.name;
  fig.dataset.height = model.zone ? '400' : '360';
  const summary = container.querySelector('summary');
  summary.textContent = 'Edit source';
  fig.addEventListener('input', () => { fig.dataset.edited = 'true'; }, { once: true });
  container.append(fig);

  const load = async (file) => {
    const response = await fetch(file);
    if (!response.ok) throw new Error(file);
    return response.text();
  };
  const part = (name, text) => {
    const block = document.createElement('script');
    block.type = 'text/plain';
    block.setAttribute('data-' + name, '');
    block.textContent = text;
    fig.append(block);
  };
  try {
    const [styles, movement] = await Promise.all([
      load(model.source + '.css'),
      model.zone ? load('clock.js') : '',
    ]);
    if (!fig.isConnected) return;
    const css = styles
      .replace(/\/\* demo: ([\w-]+) \*\/([\s\S]*?)\/\* demo: end \*\//g, (_, slug, block) =>
        slug === model.slug ? block.trimEnd() : ''
      )
      .replace(/\n(?:[ \t]*\n)+/g, '\n\n')
      .replace(/['"]?\bInter\b['"]?/g, 'system-ui')
      .replace(/['"]?\bMono\b['"]?/g, 'ui-monospace');

    const template = drawingTemplate(model, period);
    const repeats = !!template.content.querySelector('[o-repeat]');
    const html = template.innerHTML.trimEnd();
    const controls = model.zone
      ? ''
      : `
<label class="controls">View
  <select>
${model.periods.map((name, i) => `    <option${period === i ? ' selected' : ''}>${name}</option>`).join('\n')}
  </select>
</label>`;
    part('html', `<div class="drawing" role="group" aria-label="${model.name}">${html}
</div>${controls}`);

    const layout = model.zone
      ? '.drawing { width: min(92%, 100vh - 48px); aspect-ratio: 1; }'
      : `.drawing { width: min(100%, 200vh - 156px); aspect-ratio: 2; container-type: inline-size; }
select { background: var(--panel); color: var(--text); font: inherit; padding: 4px; }`;
    part('css', `body {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 14px;
  padding: 16px;
  background: ${model.bg};
  font: 15px/1.4 system-ui, sans-serif;
}
${layout}

${css.trim()}`);
    part('js', exampleScript(model, zone, short, movement));

    example(fig, id);
    const bar = fig.querySelector('.bar');
    const help = document.createElement('p');
    help.className = 'source-help';
    help.innerHTML = 'Try <a href="../../reference/orbit.html" target="_blank" rel="noopener">orbit-6</a> for half the radius or <code>orbit-12</code> for the edge.' +
      (repeats ? ' Change <a href="../../reference/orbit.html#repeat" target="_blank" rel="noopener"><code>o-repeat</code></a> to set the number of marks.' : '') +
      (model.slug === 'spectrum' ? ' <a href="../inspector.html#bass" target="_blank" rel="noopener">Inspect the Bass bars</a>.' : '');
    bar.before(help);
    bar.querySelector('[data-tab="html"]').click();
    if (container.open) bar.scrollIntoView({ block: 'center' });
  } catch (error) {
    fig.remove();
    summary.textContent = 'Source unavailable. Reopen to retry.';
    console.error('Could not load the Orbit example', error);
  }
}
