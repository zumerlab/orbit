// Inline the full-page examples’ external styles, scripts and templates for Copy page.
async function instrumentExample(piece, load, parse) {
  const name = piece.slug;
  const [markup, styles, script] = await Promise.all([
    load(piece.url), load(at('demos/' + name + '.css')), load(at('demos/' + name + '.js')),
  ]);
  const page = parse(markup);
  const main = page.querySelector('main');
  main.querySelectorAll(':scope > nav, h1, .help').forEach(el => el.remove());
  let css = styles;
  let js = script;
  if (name === 'observatory') {
    main.querySelector('.back').remove();
    const keys = main.querySelector('#keys');
    keys.hidden = true;
    main.querySelector('.guide').replaceWith(keys);
    return {
      html: main.outerHTML, css, js, body: 'embed', height: 630,
      thumbnailCSS: `
        .observatory .intro, .embed .console aside, .sky > :not(#system), .tag { display: none; }
        .embed .observatory .console { display: block; }
        .embed .observatory .sky { height: 100vh; }
        #system { top: -5%; perspective: 2000px; }
        @media (min-aspect-ratio: 3/2) {
          #system { --o-pitch: 8deg; --o-yaw: -5deg; }
        }
        #system .depth { --o-force: min(90cqw, 158cqh); }
        #system .planet { filter: brightness(1.35); }
        .path o-arc { --o-size-ratio: .13; --o-fill: #b1d2f8ad; }
      `,
    };
  }
  const canonical = page.querySelector('link[rel="canonical"]').getAttribute('href');
  for (const link of main.querySelectorAll('a:not([href^="#"])')) {
    link.href = new URL(link.getAttribute('href'), canonical);
    link.target = '_blank';
    link.rel = 'noopener';
  }

  if (name === 'inspector') {
    // Only Spectrum is used by the inspector's second drawing.
    const spectrum = window.pieces.find(model => model?.slug === 'spectrum');
    const nature = await load(at('demos/gallery/nature.css'));
    css += '\n' + nature.split('/* demo: spectrum */')[1].split('/* demo: end */')[0];
    js = `const pieces = [{
  slug: 'spectrum', periods: ${JSON.stringify(spectrum.periods)},
  update: ${spectrum.update},
  setup: ${spectrum.setup}
}];\n\n` + js;
  } else if (name === 'spatial') {
    css = await load(at('demos/inspector.css')) + '\n' + styles;
    // In a srcdoc frame, relative links resolve against the parent page.
    js = `const dedent = ${dedent};
document.querySelectorAll('[data-layout]').forEach(link => {
  link.onclick = event => {
    event.preventDefault();
    location.hash = link.dataset.layout;
  };
});
` + js.replace(
      "innerHTML = highlight(codeFor(language), language)", "textContent = codeFor(language)"
    );
  } else {
    // The gallery uses the minified build, including on downloaded pages.
    js = js.replace('/orbit.js', '/orbit.min.js');
  }

  css += `
body { overflow: auto; --soft: #c3ccd6; --line-2: #354150; --accent-ink: var(--accent); }
main, .inspector { padding: 0; }
a { color: var(--accent); }
#instructions, .intro, .explanation, #source, .notes { margin: 12px 16px; }
.workbench { margin: 0; }
.workbench .stage { min-height: 0; }
.properties dt { font-variant-ligatures: none; }
#mark { padding-inline: 4px; font-size: 13px; }
.controls { display: block; }
.spatial table { width: 100%; border-collapse: collapse; text-align: left; }
#source pre { padding: 10px; overflow: auto; }
#run { background: var(--accent); color: #0c1118; font-weight: 600; }
@media (min-width: 690px) {
  .bench { grid-template-columns: minmax(0, 44fr) minmax(0, 56fr); }
  .bench .dial { width: min(100%, 354px); }
}
@media (max-width: 480px) {
  .actions, .source-bar { flex-wrap: wrap; }
  .navigation { grid-template-columns: 1fr 1fr; }
  #mark { grid-column: 1 / -1; grid-row: 1; }
}`;
  const thumbnailCSS = `
    #instructions, .intro, .notes, .explanation, #source, .results, figcaption,
    .workbench aside, .tools, .pointer, .plane { display: none !important; }
    main .bench, main .workbench, .spatial .workbench, .preview { display: block; border: 0; }
    .board, .workbench .stage, .bench figure { height: 100vh; padding: 0; }
    #drawing, #mount, .bench .dial { width: min(90vw, 88vh); }
  `;
  return {
    // Keep the named scene styles that the 3D inspector reads to build snippets.
    html: [main, ...page.querySelectorAll('style[id], template')].map(el => el.outerHTML).join('\n\n'),
    css, js, height: name === 'spatial' ? 710 : 670, thumbnailCSS,
  };
}
