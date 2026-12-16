(() => {
  const $ = (id) => document.getElementById(id);
  const drawing = $('drawing');
  const scene = $('scene');
  const probe = drawing.querySelector('.probe');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let marks = [], selected, pinned = false, frame, needle;

  // Measure actual CSS geometry, including alignment, weighted spacing and rotation.
  function measure(universe) {
    return [...universe.querySelectorAll('.satellite, .vector')].map((element) => {
      const box = element.getBoundingClientRect();
      const point = Orbit.pointer(universe, {
        clientX: box.left + box.width / 2,
        clientY: box.top + box.height / 2,
      });
      const css = getComputedStyle(element);
      const property = (name) => Number(css.getPropertyValue('--o-' + name));
      const satellite = element.matches('.satellite');
      return {
        element, ...point,
        lane: [...element.parentElement.classList].find((name) => /^orbit-\d+$/.test(name)),
        kind: satellite ? 'Satellite' : 'Vector',
        index: property('index'),
        count: property('count'),
        fraction: property('fraction'),
        size: satellite ? box.width + 8 : 15,
      };
    });
  }

  // Interpolate the probe, never the measured element.
  function pointTo(mark, animate) {
    cancelAnimationFrame(frame);
    const start = performance.now();
    const from = needle || mark;
    function draw(now) {
      const t = !animate || reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 150));
      const angle = Orbit.lerpAngle(from.angle, mark.angle, t);
      const radius = from.radius + (mark.radius - from.radius) * t;
      needle = { angle, radius };
      probe.style.rotate = angle - 90 + 'deg';
      probe.style.width = radius + 'px';
      probe.style.setProperty('--size', mark.size + 'px');
      if (t < 1) frame = requestAnimationFrame(draw);
    }
    draw(start);
  }

  const degrees = (angle) => Number(angle.toFixed(1)) % 360 + '°';
  function select(mark, animate = true) {
    if (!mark || mark === selected) return;
    selected?.element.removeAttribute('data-selected');
    selected = mark;
    mark.element.setAttribute('data-selected', '');
    $('mark').selectedIndex = marks.indexOf(mark);
    $('angle').textContent = degrees(mark.angle);
    $('distance').textContent = mark.radius.toFixed(1) + ' px';
    $('lane').textContent = '.' + mark.lane;
    $('index').textContent = mark.index;
    $('count').textContent = mark.count;
    $('fraction').textContent = Number(mark.fraction.toFixed(4));
    const hub = $('hub');
    if (hub) {
      hub.querySelector('b').textContent = degrees(mark.angle);
      hub.querySelector('span').textContent = mark.kind + ' ' + mark.index;
    }
    pointTo(mark, animate);
  }

  async function refresh(reset = false) {
    const universe = scene.querySelector('.bigbang');
    await Orbit.ready(universe);
    if (!universe.isConnected) return;
    marks = measure(universe);
    probe.style.setProperty('--start', universe.clientWidth * .19 + 'px');
    if (reset) {
      $('mark').replaceChildren(...marks.map(({ kind, index, lane }) =>
        new Option(`${kind} ${index} · ${lane}`)
      ));
    }
    const previous = marks.find((mark) => mark.element === selected?.element);
    select(previous || marks[1] || marks[0], false);
  }

  function pin(on) {
    pinned = on;
    $('pin').setAttribute('aria-pressed', String(on));
    $('pin').querySelector('span').textContent = on ? 'Pinned' : 'Pin';
  }

  async function showExample() {
    const id = $('example').value;
    const bass = id === 'bass';
    pin(false);
    marks = [];
    scene.replaceChildren($(id).content.cloneNode(true));
    const universe = scene.querySelector('.bigbang');
    universe.classList.toggle('dev-orbit', $('guides').checked);
    $('spacing').hidden = bass;
    $('bass-source').hidden = !bass;
    if (bass) {
      await Orbit.ready(universe);
      if (!universe.isConnected) return;
      const spectrum = pieces.find((piece) => piece?.slug === 'spectrum');
      const index = spectrum.periods.indexOf('Bass');
      spectrum.update(scene, index);
      spectrum.setup(scene, index);
    } else {
      universe.querySelector('[o-weight]').setAttribute('o-weight', $('weight').value);
    }
    await refresh(true);
  }

  function inspect(event) {
    const point = Orbit.pointer(drawing, event);
    $('theta').textContent = degrees(point.angle);
    for (const key of ['radius', 'x', 'y']) $(key).textContent = Math.round(point[key]) + 'px';
    if (event.type === 'pointermove' && pinned) return;
    const target = event.target.closest('.satellite, .vector');
    let closest, best = Infinity;
    for (const mark of marks) {
      if (target === mark.element) {
        closest = mark;
        break;
      }
      const distance = Math.hypot(point.x - mark.x, point.y - mark.y);
      if (distance < best) {
        best = distance;
        closest = mark;
      }
    }
    if (event.type === 'click') pin(!pinned || closest !== selected);
    select(closest);
  }

  function step(direction) {
    pin(true);
    select(marks[(marks.indexOf(selected) + direction + marks.length) % marks.length]);
  }

  drawing.addEventListener('pointermove', inspect);
  drawing.addEventListener('click', inspect);
  drawing.addEventListener('keydown', (event) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (direction) step(direction);
    else if (event.key === 'Enter' || event.key === ' ') pin(!pinned);
    else if (event.key === 'Escape') pin(false);
    else return;
    event.preventDefault();
  });
  $('pin').addEventListener('click', () => pin(!pinned));
  $('prev').addEventListener('click', () => step(-1));
  $('next').addEventListener('click', () => step(1));
  $('mark').addEventListener('change', () => {
    pin(true);
    select(marks[$('mark').selectedIndex]);
  });
  function followHash() {
    $('example').value = location.hash === '#bass' ? 'bass' : 'dial';
    showExample();
  }
  window.addEventListener('hashchange', followHash);
  $('example').addEventListener('change', () => {
    location.hash = $('example').value;
  });
  $('guides').addEventListener('change', () => {
    scene.querySelector('.bigbang').classList.toggle('dev-orbit', $('guides').checked);
    refresh();
  });
  $('rotation').addEventListener('input', () => {
    $('rotation-out').value = $('rotation').value + '°';
    scene.style.setProperty('--turn', $('rotation').value + 'deg');
    refresh();
  });
  $('weight').addEventListener('input', () => {
    $('weight-out').value = $('weight').value;
    scene.querySelector('[o-weight]').setAttribute('o-weight', $('weight').value);
    refresh();
  });
  followHash();
  new ResizeObserver(() => refresh()).observe(drawing);
})();
