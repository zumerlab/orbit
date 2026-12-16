(() => {
  const $ = id => document.getElementById(id);
  const stage = document.querySelector('.stage');
  const target = $('target');
  const layouts = {
    sphere: {
      title: 'Fibonacci sphere',
      description: 'The 128 satellites span equal steps in Z. Each point turns about 137.5° from the last. Step through the points to follow the path from one pole to the other.',
      camera: { yaw: -24, pitch: 16, zoom: 1.1, perspective: 900 },
      initial: 12,
    },
    helix: {
      title: 'Two turns',
      description: 'Each turn rises by 23% of the universe’s width. Step through the helix to see Z increase as the radius stays constant. Change the pitch to look down its axis.',
      camera: { yaw: 10, pitch: -62, zoom: 1.08, perspective: 1000 },
      initial: 40,
    },
    ring: {
      title: 'Weighted ring',
      description: 'The gold satellite sits 30 pixels above the tilted ring. Its weight of 4 leaves a gap four times as wide as the others. Compare it with the next point.',
      camera: { yaw: -12, pitch: 11, zoom: 1.03, perspective: 900 },
      initial: 0,
    },
  };
  let layout, camera, box, ring, satellites = [], current, pointer, frame;
  let language = 'html';

  function format(value, angle = false) {
    if (!Number.isFinite(value)) return '—';
    const rounded = Math.round(value * 10) / 10;
    return angle ? rounded % 360 + '°' : rounded + ' px';
  }

  // All screen readings use the universe center as their origin.
  function readPosition() {
    if (!current) return;
    const local = Orbit.position(current);
    if (!local) return;
    const projected = Orbit.project(ring, local);
    const screen = projected && Orbit.pointer(box, projected);
    const bounds = stage.getBoundingClientRect();
    const x = projected && projected.clientX - bounds.left;
    const y = projected && projected.clientY - bounds.top;
    const diameter = current.getBoundingClientRect().width;

    for (const key of ['x', 'y', 'z', 'angle', 'radius']) {
      $('local-' + key).textContent = format(local[key], key === 'angle');
      if (key !== 'z') $('screen-' + key).textContent = format(screen?.[key], key === 'angle');
    }
    target.hidden = !projected || x < 0 || x > bounds.width || y < 0 || y > bounds.height;
    $('visibility').hidden = !target.hidden;
    $('visibility').textContent = projected ? 'Outside the view' : 'Projection unavailable';
    if (projected) {
      target.style.left = x + 'px';
      target.style.top = y + 'px';
      target.style.width = Math.max(23, diameter + 10) + 'px';
      target.classList.toggle('flip', x > bounds.width - 90);
    }
    $('depth').textContent = 'Z = ' + format(local.z);
    readPointer(local.z);
  }

  function readPointer(z) {
    // Intersect the pointer ray with the selected satellite's local Z plane.
    const hit = pointer && Orbit.pointer(ring, pointer, { space: 'local', z });
    $('pointer-x').textContent = format(hit?.x);
    $('pointer-y').textContent = format(hit?.y);
  }

  function select(index) {
    if (!satellites.length) return;
    index = (index + satellites.length) % satellites.length;
    current = satellites[index];
    $('mark').selectedIndex = index;
    target.querySelector('span').textContent = '#' + index;
    readPosition();
  }

  function syncCamera(state) {
    const values = {
      yaw: Orbit.angleDelta(0, state.yaw),
      pitch: state.pitch,
      zoom: state.zoom,
      perspective: state.perspective,
    };
    for (const [key, value] of Object.entries(values)) {
      $(key).value = value;
      $(key + '-out').value = key === 'zoom' ? value.toFixed(2) + '×' : format(value, key !== 'perspective');
    }
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      readPosition();
      if (language === 'js') showCode();
    });
  }

  async function showLayout() {
    const name = location.hash.slice(1);
    layout = Object.hasOwn(layouts, name) ? name : 'sphere';
    const view = layouts[layout];
    document.querySelectorAll('[data-layout]').forEach(link => {
      if (link.dataset.layout === layout) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    $('layout-title').textContent = view.title;
    $('layout-description').textContent = view.description;
    camera?.destroy();
    current = pointer = null;
    satellites = [];
    target.hidden = true;
    $('mount').replaceChildren($(layout + '-layout').content.cloneNode(true));
    const universe = $('mount').querySelector('.bigbang');
    universe.setAttribute('aria-describedby', 'instructions');
    camera = Orbit.camera(universe, { ...view.camera, onChange: syncCamera });
    await Orbit.ready(universe);
    if (!universe.isConnected) return;
    box = universe;
    satellites = Array.from(box.querySelectorAll('.satellite'));
    ring = satellites[0].parentElement;
    $('mark').replaceChildren(...satellites.map((_, i) => new Option('Satellite ' + i, i)));
    $('total').textContent = satellites.length + ' points';
    select(view.initial);
    syncCamera(camera.state);
    showCode();
  }

  function codeFor(lang) {
    if (lang === 'html') return dedent($(layout + '-layout').innerHTML);
    if (lang === 'css') return ['shared', layout].map(name => dedent($(name + '-css').textContent)).join('\n\n');
    const { yaw, pitch, zoom, perspective } = camera.state;
    return `const scene = document.querySelector('.constellation');
Orbit.camera(scene, {
  yaw: ${Number(yaw.toFixed(2))},
  pitch: ${Number(pitch.toFixed(2))},
  zoom: ${Number(zoom.toFixed(3))},
  perspective: ${perspective},
});`;
  }

  function showCode() {
    // Share the site's syntax highlighting and indentation helpers.
    $('snippet').innerHTML = highlight(codeFor(language), language);
    $('copy').textContent = 'Copy ' + language.toUpperCase();
    $('feedback').textContent = '';
  }

  document.querySelectorAll('[data-lang]').forEach(button => {
    button.addEventListener('click', () => {
      language = button.dataset.lang;
      for (const tab of document.querySelectorAll('[data-lang]')) {
        tab.setAttribute('aria-pressed', String(tab === button));
      }
      showCode();
    });
  });
  $('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(codeFor(language));
      $('feedback').textContent = language.toUpperCase() + ' copied.';
    } catch {
      getSelection().selectAllChildren($('snippet'));
      $('feedback').textContent = 'Code selected. Use your browser’s Copy command.';
    }
  });

  $('mount').addEventListener('click', event => {
    const mark = event.target.closest('.satellite');
    if (mark) select(satellites.indexOf(mark));
  });
  $('mount').addEventListener('pointermove', event => {
    pointer = event;
    if (current && !event.buttons) readPointer(Orbit.position(current)?.z);
  });
  $('mount').addEventListener('pointerleave', () => {
    pointer = null;
    readPointer();
  });
  $('prev').addEventListener('click', () => select($('mark').selectedIndex - 1));
  $('next').addEventListener('click', () => select($('mark').selectedIndex + 1));
  $('mark').addEventListener('change', () => select($('mark').selectedIndex));
  $('reset').addEventListener('click', () => camera.reset());
  for (const slider of document.querySelectorAll('.controls input')) {
    slider.addEventListener('input', () => camera.set({ [slider.id]: slider.valueAsNumber }));
  }
  new ResizeObserver(readPosition).observe(stage);
  window.addEventListener('hashchange', () => {
    if (location.hash !== '#source') showLayout();
  });
  showLayout();
})();
