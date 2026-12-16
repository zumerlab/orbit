// The gallery runs setup after expanding data-repeat on the dashboard.
(() => {
  function updateTelemetry(root, index) {
    const [speed, rpm, gear, fuel, oil, km, time, delta] = [
      [248, 7640, 6, 68, 94, '1.83', '0:28.541', '−0.214'],
      [162, 6480, 4, 67, 97, '3.51', '1:01.970', '+0.082'],
      [302, 8780, 7, 65, 98, '5.41', '1:33.184', '−0.366'],
    ][index];

    // Use the same 240° sweep for the needle and the progress arc.
    const dial = root.querySelector('.zt-speed');
    const revs = dial.querySelector('o-progress');
    revs.setAttribute('value', rpm / 100);
    revs.style.setProperty('--o-fill', rpm < 8000 ? '#ff6725' : '#ff4332');
    dial.querySelector('.zt-pointer').parentElement.style.rotate = `${240 + 240 * rpm / 10000}deg`;

    dial.setAttribute('aria-label', `${speed} km/h, gear ${gear}, ${rpm} revolutions per minute`);
    dial.querySelector('.zt-reading strong').textContent = speed;
    dial.querySelector('.zt-rpm .capsule').firstChild.textContent = `${rpm} `;
    const shift = dial.querySelector('.zt-gear');
    shift.textContent = gear;
    shift.setAttribute('aria-label', `Gear ${gear}`);

    function setGauge(selector, value, max) {
      const gauge = root.querySelector(selector);
      gauge.querySelector('o-progress').setAttribute('value', (value / max) * 100);
      gauge.querySelector('strong').firstChild.textContent = value;
    }
    setGauge('.zt-gas', fuel, 100);
    setGauge('.zt-heat', oil, 130);

    const stats = root.querySelector('.zt-trackstats');
    stats.setAttribute(
      'aria-label',
      `Distance ${km} km, time ${time}, difference from the previous lap ${delta} seconds`
    );
    const [distance, timer, difference] = stats.children;
    distance.lastChild.textContent = ` ${km} km`;
    timer.lastChild.textContent = ` ${time}`;
    difference.lastChild.textContent = ` ${delta} s`;
    difference.className = delta.startsWith('+') ? 'zt-loss' : 'zt-gain';
  }

  pieces[11] = {
    name: 'Telemetry',
    source: 'tech',
    slug: 'telemetry',
    category: 'Motorsport',
    bg: 'radial-gradient(ellipse at 50% 44%,#2e2727 1%,#19191e 48%,#131418 100%)',
    description:
      'Compare speed, gear and engine revs across three sectors of a lap. The center dial shows thousands of RPM, with the redline at 8,000 RPM.',
    periods: ['Sector 1', 'Sector 2', 'Sector 3'],
    update: updateTelemetry,
  };

  function updateSystem(root, index) {
    const [cpu, temp, ghz, ram, gpu, watts, disk] = [
      [68, 62, 4.2, 22, 49, 116, 615],
      [12, 33, 1.8, 8, 4, 21, 615],
      [81, 75, 4.7, 19, 95, 253, 615],
    ][index];
    const processor = root.querySelector('.zt-processor');
    processor.setAttribute(
      'aria-label',
      `CPU load ${cpu}%, clock speed ${ghz.toFixed(1)} GHz and temperature ${temp} °C`
    );
    processor.querySelector('o-progress').setAttribute('value', cpu);
    processor.querySelector('.zt-cpu-load').firstChild.textContent = cpu;
    processor.querySelector('.zt-cpu-detail').textContent = `${ghz.toFixed(1)}GHz · ${temp}°C`;

    const readings = [
      [`${ram} / 32 GB`, Math.round((100 * ram) / 32)],
      [`${watts} W`, gpu],
      [`${disk} / 1000 GB`, Math.round(disk / 10)],
    ];
    root.querySelectorAll('.zt-resource').forEach((row, n) => {
      const [label, percent] = readings[n];
      row.querySelector('o-progress').setAttribute('value', percent);
      row.querySelector('.zt-resource-info span').textContent = label;
      row.querySelector('.zt-resource-value').firstChild.textContent = percent;
    });
  }

  function setupSystem(root, index) {
    const processor = root.querySelector('.zt-processor');
    const cpu = Number(processor.querySelector('o-progress').getAttribute('value'));
    // Simulate a short CPU history. The newest sample matches the center reading.
    const samples = processor.querySelectorAll('.zt-signal .vector');
    samples.forEach((bar, n) => {
      const load = cpu + 18 * Math.sin(0.27 * n + index) + 12 * Math.cos(0.43 * n - index)
        + 13 * Math.sin(5 * n) + 9 * Math.sin(3 * n);
      const activity = n === samples.length - 1 ? cpu : Math.min(100, Math.max(2, load));
      bar.style.setProperty('--o-size-ratio', (0.11 + activity * 0.028).toFixed(2));
      bar.style.opacity = (0.32 + activity * 0.0068).toFixed(2);
    });
  }

  pieces[14] = {
    name: 'System',
    source: 'tech',
    slug: 'system',
    category: 'Performance',
    bg: 'radial-gradient(circle at 26% 58%,#12373a 0,#0a2028 34%,transparent 59%),linear-gradient(112deg,#101f27,#101921)',
    description:
      'Compare CPU load, memory usage, GPU activity and disk space across workloads. Read the outer bars clockwise to follow recent CPU activity.',
    periods: ['Editing', 'Idle', 'Gaming'],
    update: updateSystem,
    setup: setupSystem,
  };

  function updateSolarPower(root, index) {
    const [hour, solar, home, battery] = [
      [14, 6.8, 2.1, 3.2],
      [8, 1.7, 1.5, 0.2],
      [17, 3.5, 2.4, 0],
    ][index];

    // Map the hours between sunrise and sunset onto the semicircle.
    const daylight = ((hour - 6.5) / (19 - 6.5)) * 100;
    const sky = root.querySelector('.zt-solar');
    sky.classList.remove('zt-hour-8', 'zt-hour-14', 'zt-hour-17');
    sky.classList.add(`zt-hour-${hour}`);
    sky.querySelector('o-progress').setAttribute('value', daylight);

    sky.querySelector('.zt-generated strong').firstChild.textContent = solar.toFixed(1);
    const power = [home, battery, Math.max(0, solar - home - battery)];
    sky.querySelectorAll('.zt-flow strong').forEach((reading, n) => {
      reading.firstChild.textContent = `${power[n].toFixed(1)} `;
    });
  }

  function setupSolarPower(root, index) {
    // Alternate trees on the two slopes, tapering toward the valley.
    root.querySelectorAll('.zt-trees i').forEach((tree, i) => {
      const n = Math.floor(i / 2);
      const [side, gap, height, phase] = i % 2
        ? ['right', 1.5, 16.5, 1.93]
        : ['left', 1.45, 17.2, 2.53];
      tree.style[side] = `${n * gap - 0.8}%`;
      tree.style.height = `${(height - 0.48 * n + Math.sin(n * phase)).toFixed(2)}cqw`;
    });
  }

  pieces[17] = {
    name: 'Solar power',
    source: 'tech',
    slug: 'solar-power',
    category: 'Home',
    bg: 'linear-gradient(180deg,#151e38 0%,#263463 29%,#8e7487 52%,#ffad70 75%,#231d2e 76%)',
    description:
      'See how much solar power the panels generate at three times of day and how much goes to the home, the battery and the grid.',
    periods: ['14:00', '08:00', '17:00'],
    update: updateSolarPower,
    setup: setupSolarPower,
  };
})();
