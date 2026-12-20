(() => {
  const byId = id => document.getElementById(id);
  const system = byId('system');

  // One camera controls the whole scene. Dragging and keyboard input are built in.
  function readCamera({ yaw, pitch, zoom }) {
    byId('yaw').textContent = Math.round(yaw % 360) + '°';
    byId('pitch').textContent = Math.round(pitch) + '°';
    byId('zoom').value = Math.round(zoom * 100) + '%';
  }
  const camera = Orbit.camera(system, { perspective: 1350, onChange: readCamera });
  readCamera(camera.state);
  byId('reset-camera').onclick = camera.reset;
  byId('in').onclick = () => camera.set({ zoom: camera.state.zoom * 1.15 });
  byId('out').onclick = () => camera.set({ zoom: camera.state.zoom / 1.15 });
  byId('labels').onchange = event => system.classList.toggle('no-labels', !event.target.checked);

  const planets = [...system.querySelectorAll('.planet')];
  const globe = byId('globe').content;
  for (const surface of document.querySelectorAll('.planet .capsule')) {
    surface.append(globe.cloneNode(true));
  }

  const inputs = [...document.querySelectorAll('.sliders input')];
  const target = (planet, input) => input.id === 'z' ? planet : planet.parentElement;
  const variable = input => '--o-' + input.id;
  const unit = input => input.id === 'z' ? '' : 'deg';
  const defaults = planets.map(planet => inputs.map(input =>
    target(planet, input).style.getPropertyValue(variable(input))
  ));
  let current = planets.findIndex(planet => planet.getAttribute('aria-pressed') === 'true');

  function readSlider(input) {
    input.previousElementSibling.value = input.value + (input.id === 'z' ? ' px' : '°');
    const fraction = (input.valueAsNumber - input.min) / (input.max - input.min);
    input.style.setProperty('--fill', fraction * 100 + '%');
  }

  function select(index) {
    current = (index + planets.length) % planets.length;
    const selected = planets[current];
    const ring = selected.parentElement;
    for (const planet of planets) {
      planet.setAttribute('aria-pressed', planet === selected);
      planet.parentElement.classList.toggle('active', planet === selected);
    }
    const two = number => String(number).padStart(2, '0');
    byId('position').textContent = two(current + 1) + ' / ' + two(planets.length);
    byId('name').textContent = selected.textContent.trim();
    byId('classification').textContent = selected.dataset.type;
    byId('lane').textContent = ring.classList[0];
    byId('period').textContent = parseFloat(ring.style.getPropertyValue('--period')) + ' s';

    for (const input of inputs) {
      input.value = parseFloat(target(selected, input).style.getPropertyValue(variable(input)));
      readSlider(input);
    }
  }

  planets.forEach((planet, index) => planet.onclick = () => select(index));
  byId('previous').onclick = () => select(current - 1);
  byId('next').onclick = () => select(current + 1);
  byId('reset-orbit').onclick = () => {
    inputs.forEach((input, i) => {
      target(planets[current], input).style.setProperty(variable(input), defaults[current][i]);
    });
    select(current);
  };
  for (const input of inputs) {
    input.oninput = () => {
      target(planets[current], input).style.setProperty(variable(input), input.value + unit(input));
      readSlider(input);
    };
  }
  select(current);

  // Speed changes preserve the phase of each CSS animation.
  const play = byId('play');
  function setPlaying(playing) {
    system.classList.toggle('running', playing);
    play.toggleAttribute('data-playing', playing);
    play.querySelector('span').textContent = playing ? 'Pause' : 'Play';
  }
  // The homepage takes a short camera tour. Apply only the change in
  // angle so pausing and dragging share the same camera without a jump.
  if (document.documentElement.classList.contains('showcase')) {
    let frame, previous, phase = 0;
    function tour(now) {
      const next = phase + Math.min(100, now - previous) * Math.PI / 4500;
      const delta = Math.sin(next) - Math.sin(phase);
      const { yaw, pitch } = camera.state;
      camera.set({ yaw: yaw + 30 * delta, pitch: pitch + 15 * delta });
      phase = next;
      previous = now;
      frame = requestAnimationFrame(tour);
    }
    system.addEventListener('showcase-playback', event => {
      cancelAnimationFrame(frame);
      setPlaying(event.detail);
      previous = performance.now();
      if (event.detail) frame = requestAnimationFrame(tour);
    });
  }
  play.onclick = () => setPlaying(!system.classList.contains('running'));
  byId('speed').onchange = event => {
    for (const planet of planets) {
      for (const animation of planet.parentElement.getAnimations()) {
        if (animation.animationName === 'revolve') animation.updatePlaybackRate(Number(event.target.value));
      }
    }
  };
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', event => {
    if (event.matches) setPlaying(false);
  });
})();
