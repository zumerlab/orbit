(() => {
  function updateDaylight(root, index) {
    const [time, elapsed, temp, humidity, wind, uv, sky] = [
      ['09:24', 22, 21, 48, 8, 3, 'Clear'],
      ['13:30', 52, 29, 32, 14, 9, 'Sunny'],
      ['17:36', 82, 26, 41, 10, 2, 'Partly cloudy'],
    ][index];

    const weather = root.querySelector('.na-weather');
    weather.classList.remove('na-hour-0', 'na-hour-1', 'na-hour-2');
    weather.classList.add('na-hour-' + index);
    root.querySelector('.na-temp').firstChild.textContent = temp;
    root.querySelector('.na-state').textContent = sky;
    const readings = [wind + ' km/h', humidity + '%', uv];
    root.querySelectorAll('.na-metric').forEach((label, i) => {
      label.textContent = readings[i];
    });

    // The at-value satellite follows the progress automatically.
    root.querySelector('.na-sky o-progress').setAttribute('value', elapsed);
    root.querySelector('.na-sol-time .capsule').textContent = time;
    root.querySelector('.na-sky').setAttribute('aria-label', `Local time ${time}. Daylight elapsed ${elapsed}%`);
  }

  pieces[12] = {
    name: 'Daylight',
    source: 'nature',
    slug: 'daylight',
    category: 'Weather',
    description:
      'The arc traces the Sun’s path from sunrise to sunset in Mendoza. Compare the weather at three times of day.',
    bg: 'linear-gradient(130deg,#1d2940 0%,#1e2740 60%,#343451)',
    periods: ['Morning', 'Midday', 'Afternoon'],
    update: updateDaylight,
  };

  function updateNavigation(root, index) {
    const [heading, cardinal, windBearing, wind, speed, waves] = [
      [22, 'NNE', 102, '14.3', '8.4', '1.3'],
      [109, 'ESE', 172, '12.6', '7.2', '0.8'],
      [293, 'WNW', 226, '16.8', '9.1', '1.6'],
    ][index];
    const degrees = (angle) => String(angle).padStart(3, '0') + '°';

    // The wind marker has an absolute angle. Center the arc on that angle.
    const windRing = root.querySelector('.na-wind');
    const arcWidth = Number(windRing.querySelector('o-arc').getAttribute('value'));
    windRing.style.setProperty('--o-from', windBearing - arcWidth / 2 + 'deg');
    windRing.querySelector('.vector').className = 'vector angle-' + windBearing;
    root.querySelector('.na-track-heading .satellite').className = 'satellite angle-' + heading;
    root.querySelector('.na-needle').style.rotate = heading + 'deg';

    const label = root.querySelector('.na-hdg');
    label.firstChild.textContent = degrees(heading);
    label.querySelector('span').textContent = cardinal;
    const rows = root.querySelectorAll('.na-navrow');
    rows[1].querySelector('div').textContent = 'Wind ' + degrees(windBearing);
    [speed, wind, waves].forEach((value, i) => {
      rows[i].querySelector('strong').textContent = value;
    });
    root.querySelector('.na-compass').setAttribute(
      'aria-label',
      `Heading ${degrees(heading)} ${cardinal}. Wind from ${degrees(windBearing)}`
    );
  }

  pieces[15] = {
    name: 'Navigation',
    source: 'nature',
    slug: 'navigation',
    category: 'Sailing',
    description:
      'The needle shows the boat’s true heading. The blue arc shows where the wind is coming from.',
    bg: 'radial-gradient(ellipse at 26% 55%,#173d4a,#102832 46%,#0e202a 85%)',
    periods: ['Leg 1', 'Leg 2', 'Leg 3'],
    update: updateNavigation,
  };

  function updateSpectrum(root, index) {
    // Sample loudness (LUFS) and left/right peaks (dBFS).
    const [loudness, left, right] = [
      ['−14.2', -4.5, -2.1],   // Mix
      ['−19.6', -13.1, -10.8], // Vocals
      ['−17.5', -7.2, -7.6],   // Bass
    ][index];

    root.querySelector('[data-loudness]').textContent = loudness;
    root.querySelector('.na-spectrum').setAttribute('aria-label', 'Integrated loudness ' + loudness + ' LUFS');

    root.querySelectorAll('.na-channel').forEach((channel, i) => {
      const peak = [left, right][i];
      const value = '−' + Math.abs(peak).toFixed(1);
      const label = channel.querySelector('.na-channel-name').textContent;
      channel.querySelector('[data-peak]').textContent = value;
      channel.querySelector('.na-vu').setAttribute('aria-label', label + ' ' + value + ' dBFS');
    });
  }

  function paintSpectrum(root, index) {
    // Orbit spaces the vectors. Only their length and color vary.
    const bars = root.querySelectorAll('.na-harmonics .vector');
    bars.forEach((bar, i) => {
      const turn = i / bars.length;
      const phase = turn * 2 * Math.PI;
      const amplitude = 0.55 + 0.25 * Math.sin(phase * (3 + index) + 1)
        + 0.19 * Math.cos(phase * 7 - index) + 0.14 * Math.sin(phase * 15);
      const noise = 0.36 + 0.64 * Math.cos((i + 3) * (29 + index) * 137.13) ** 2;
      const length = 0.68 + Math.min(4.52, Math.max(0.09, amplitude * noise) * 6);
      const hue = (187 + Math.round(turn * 360)) % 360;
      bar.style.setProperty('--o-size-ratio', length.toFixed(2));
      bar.style.setProperty('--o-alignment', (-length * 100 / 48).toFixed(2) + 'cqw');
      bar.style.setProperty('--na-tone', 'hsl(' + hue + ' 94% 66%)');
    });

    // Each meter covers −30 through 0 dBFS.
    root.querySelectorAll('.na-channel').forEach((channel) => {
      const peak = Number(channel.querySelector('[data-peak]').textContent.replace('−', '-'));
      const marks = channel.querySelectorAll('.na-peaks .vector');
      const level = Math.round((peak + 30) / 30 * (marks.length - 1));
      marks.forEach((mark, j) => mark.classList.toggle('na-dim', j > level));
    });
  }

  pieces[18] = {
    name: 'Spectrum',
    source: 'nature',
    slug: 'spectrum',
    category: 'Audio',
    description:
      'The ring shows the frequency spectrum. The meters on either side show each channel’s peak level in decibels relative to full scale.',
    bg: 'radial-gradient(ellipse at 50% 60%,#282037 0%,#191821 57%,#15141c)',
    periods: ['Mix', 'Vocals', 'Bass'],
    setup: paintSpectrum,
    update: updateSpectrum,
  };

  function setupStars(root) {
    root.querySelectorAll('.na-dust i').forEach((star, i) => {
      star.style.left = ((i * 79) % 99) + '%';
      star.style.top = ((i * i * 11) % 97) + '%';
      star.style.opacity = 0.08 + (i % 7) * 0.09;
    });
  }

  function updateSolarSystem(root, index) {
    const [planet, dist, radius, year, vel, moons, tone] = [
      ['Mars', '227.9', '3,390', '687', '24.1', '2', '#ff926e'],
      ['Earth', '149.6', '6,371', '365.3', '29.8', '1', '#6ed9ff'],
      ['Venus', '108.2', '6,052', '224.7', '35.0', '0', '#ffd18d'],
      ['Mercury', '57.9', '2,440', '88', '47.4', '0', '#dbd4c3'],
    ][index];

    // Move one trail between lanes. Read the planet angle from its satellite.
    const tracks = root.querySelectorAll('.na-track');
    const selected = tracks[index];
    const trail = root.querySelector('.na-track o-arc');
    const position = selected.querySelector('.na-planet').className.match(/angle-(\d+)/);
    const angle = position ? Number(position[1]) : 0;
    const length = Number(trail.getAttribute('value'));
    trail.className = 'angle-' + ((angle - length + 360) % 360);
    if (trail.parentElement !== selected) selected.prepend(trail);
    tracks.forEach((track) => track.classList.toggle('na-selected', track === selected));

    root.querySelector('.na-astro').style.setProperty('--na-accent', tone);
    root.querySelector('.na-planets').setAttribute('aria-label', 'Orbit of ' + planet);
    root.querySelector('.na-detail').setAttribute('aria-label', planet);
    root.querySelector('.na-detail .na-planet').className = 'satellite at-center na-planet na-p' + index;
    root.querySelector('.na-order').textContent = 'Planet 0' + (4 - index);
    root.querySelector('.na-planet-title').textContent = planet;
    const values = [dist + ' M km', radius + ' km', year + ' days', vel + ' km/s', moons];
    root.querySelectorAll('.na-data-line strong').forEach((label, i) => {
      label.textContent = values[i];
    });
  }

  pieces[19] = {
    name: 'Solar system',
    source: 'nature',
    slug: 'solar-system',
    category: 'Astronomy',
    description:
      'Compare the four inner planets and their orbits around the Sun. Sizes and distances are schematic.',
    bg: 'radial-gradient(ellipse at 24% 83%,#2b2642 0%,#1a1c32 47%,#121522 84%)',
    periods: ['Mars', 'Earth', 'Venus', 'Mercury'],
    setup: setupStars,
    update: updateSolarSystem,
  };
})();
