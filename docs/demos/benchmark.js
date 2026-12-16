// Each pair measures a fresh mount followed by one update to the same rings.
(() => {
  const byId = id => document.getElementById(id);
  const fixture = byId('fixture');
  const scene = byId('scene');
  const run = byId('run');
  const save = byId('save');
  const trials = byId('trials');
  const status = byId('status');
  const progress = byId('progress');
  const previews = [...document.querySelectorAll('button[data-count]')];
  const sizes = previews.map(button => Number(button.dataset.count));
  const lanes = scene.content.querySelectorAll('[o-repeat]').length;
  const angle = 13;
  const format = count => count.toLocaleString('en-US');
  let active = null;
  let report = null;

  function environment() {
    return {
      userAgent: navigator.userAgent,
      logicalCores: navigator.hardwareConcurrency || null,
      viewport: [innerWidth, innerHeight],
      pixelRatio: devicePixelRatio,
      diameter: fixture.clientWidth,
      runtime: document.querySelector('script[src$="/orbit.js"]').src,
    };
  }

  function showEnvironment(env = environment()) {
    const browser = env.userAgent.match(/(?:Edg|Firefox|FxiOS|Chrome|CriOS|Version)\/[\d.]+/g)?.at(-1);
    byId('browser').textContent = browser ? browser.replace('Version/', 'Safari/').replace('/', ' ') : 'Unknown';
    byId('viewport').textContent = env.viewport.join(' × ') + ' px';
    byId('diameter').textContent = env.diameter + ' px';
    byId('scale').textContent = env.pixelRatio + '×';
    byId('cores').textContent = env.logicalCores || 'Unknown';
  }

  function selectSize(size) {
    byId('count').textContent = format(size);
    byId('caption').textContent = lanes + ' rings × ' + size / lanes + ' vectors';
    fixture.classList.toggle('dense', size > 500);
    for (const button of previews) button.setAttribute('aria-pressed', Number(button.dataset.count) === size);
  }

  function prepare(size) {
    const tree = scene.content.cloneNode(true);
    const rings = [...tree.querySelector('.gravity-spot').children];
    rings.forEach((ring, i) => {
      ring.firstElementChild.setAttribute('o-repeat', size / lanes);
      ring.style.setProperty('--o-from', i + 'deg');
    });
    return { tree, rings };
  }

  function preview(size) {
    selectSize(size);
    fixture.replaceChildren(prepare(size).tree);
  }

  // Start both operations at a frame boundary. A geometry read after ready()
  // includes deferred CSS layout and transforms in the elapsed wall time.
  async function measure(change, lastRing, signal) {
    await new Promise(resolve => requestAnimationFrame(resolve));
    signal.throwIfAborted();
    const start = performance.now();
    change();
    await Orbit.ready();
    lastRing.lastElementChild.getBoundingClientRect();
    return performance.now() - start;
  }

  async function pair(size, signal) {
    const { tree, rings } = prepare(size);
    const last = rings.at(-1);
    const first = await measure(() => fixture.replaceChildren(tree), last, signal);
    if (rings.some(ring => ring.childElementCount !== size / lanes)) {
      throw new Error('Orbit did not expand the requested vector count.');
    }
    const update = await measure(() => {
      rings.forEach((ring, i) => ring.style.setProperty('--o-from', i + angle + 'deg'));
    }, last, signal);
    signal.throwIfAborted();
    return { first, update };
  }

  function stats(samples, key) {
    const values = samples.map(s => s[key]).sort((a, b) => a - b);
    const mid = Math.floor(values.length / 2);
    const median = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
    return { median, min: values[0], max: values.at(-1) };
  }

  function draw(results) {
    const scale = Math.max(1, ...results.flatMap(row => [row.first.median, row.update.median]));
    previews.forEach((button, i) => {
      const row = button.closest('tr');
      ['first', 'update'].forEach((key, column) => {
        const cell = row.cells[column + 1];
        const stat = results[i]?.[key];
        cell.textContent = stat ? stat.median.toFixed(1) : '—';
        if (!stat) return;
        const range = document.createElement('small');
        range.textContent = stat.min.toFixed(1) + '–' + stat.max.toFixed(1);
        const bar = document.createElement('i');
        bar.style.setProperty('--percent', stat.median / scale * 100 + '%');
        cell.append(range, bar);
      });
    });
  }

  function setRunning(running) {
    trials.disabled = running;
    save.disabled = !report;
    for (const button of previews) button.disabled = running;
    run.textContent = running ? 'Stop' : 'Run benchmark';
    run.classList.toggle('running', running);
    progress.hidden = !running;
  }

  async function benchmark() {
    const count = Number(trials.value);
    const results = [];
    const data = {
      started: new Date().toISOString(), environment: environment(), units: 'ms',
      rings: lanes, updateDegrees: angle, warmupsPerSize: 1, trialsPerSize: count, results,
    };
    showEnvironment(data.environment);
    report = null;
    active = new AbortController();
    const { signal } = active;
    progress.max = sizes.length * count;
    progress.value = 0;
    draw(results);
    setRunning(true);
    try {
      await document.fonts.ready;
      for (const size of sizes) {
        selectSize(size);
        status.textContent = 'Warming up ' + format(size) + ' vectors…';
        await pair(size, signal);
        const samples = [];
        for (let i = 1; i <= count; i++) {
          status.textContent = format(size) + ' vectors · trial ' + i + ' of ' + count;
          samples.push(await pair(size, signal));
          progress.value++;
        }
        results.push({ vectors: size, samples, first: stats(samples, 'first'), update: stats(samples, 'update') });
        draw(results);
      }
      report = data;
      status.textContent = 'Complete · ' + count + ' trials per size';
    } catch (error) {
      status.textContent = signal.aborted ? signal.reason : 'Run failed. Check that Orbit loaded and try again.';
      if (!signal.aborted) console.error(error);
    } finally {
      active = null;
      setRunning(false);
    }
  }

  run.addEventListener('click', () => {
    if (active) active.abort('Stopped. Only completed sizes are shown.');
    else benchmark();
  });
  previews.forEach(button => button.addEventListener('click', () => preview(Number(button.dataset.count))));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) active?.abort('Stopped because the tab was hidden. Run again with this tab visible.');
  });
  window.addEventListener('resize', () => {
    active?.abort('Window resized. Run again at this size.');
    // Retain the viewport associated with a completed measurement.
    if (!report && !active) showEnvironment();
  });
  save.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'orbit-benchmark.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  showEnvironment();
  if (window.Orbit?.ready) {
    preview(500);
    run.disabled = false;
  } else {
    status.textContent = 'Orbit could not load. Reload the page to try again.';
  }
})();
