// Graphic elements are Orbit lanes, vectors, satellite labels and progress arcs.
(() => {
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const sat = (content, cls = '') =>
    `<div class="satellite ${cls}"><div class="capsule">${content}</div></div>`;
  const center = (content) =>
    `<div class="orbit-0" style="--o-size-ratio:16">${sat(content, 'at-center')}</div>`;
  const vectors = (n, cls) => repeat(n, (i) => `<div class="vector ${cls?.(i) || ''}"></div>`);
  const progress = (v, color, track, shape = '') =>
    `<o-progress value="${v}" shape="${shape}" style="--o-fill:${color};--o-back-fill:${track}"></o-progress>`;
  const number = (n) => n.toFixed(1);
  const icons = {
    gas: 'M3 21h12M5 21V5c0-1 1-2 2-2h5c1 0 2 1 2 2v16M5 10h9m0 3h1.5c1 0 2 .5 2 2v2.5a1.75 1.75 0 0 0 3.5 0V8l-4-4m4 6h-2l-1-2 1-2',
    heat: 'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 9v8m-1 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0M18 6h2m-2 4h2',
    flag: 'M4 22V4c6-5 10 4 17 0v10c-7 4-11-5-17 0',
    timer: 'M12 6a8 8 0 1 1-.01 0ZM9 2h6m-3 0v4m0 4v4l2 2M18 8l2-2',
    track: 'M3 16C2 14 2 10 5 7q4-4 10-2l4 1q3 1 2 4-1 3-7 3-3 0-4 4Q7 23 3 16ZM6 4l3 5',
    cpu: 'M6 4h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2V6q0-2 2-2ZM9 9h6v6H9ZM8 2v2m4-2v2m4-2v2M8 20v2m4-2v2m4-2v2M2 8h2m-2 4h2m-2 4h2M20 8h2m-2 4h2m-2 4h2',
    ram: 'M2 6h20v11H2zM6 10v3m4-3v3m4-3v3m4-3v3M5 17v2m4-2v2m6-2v2m4-2v2',
    gpu: 'M2 5h20v13H2zM6 18v2h9v-2M6 9h2m-2 5h2m10-2.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    ssd: 'M2 14l3-9h14l3 9v6H2ZM2 14h20M6 17h1m3 0h1',
    dawn: 'M2 17h20m-17 4h14M7 17a5 5 0 0 1 10 0M12 9V2m-3 3 3-3 3 3M5 10 3 8m16 2 2-2',
    dusk: 'M2 17h20m-17 4h14M7 17a5 5 0 0 1 10 0M12 2v7m-3-3 3 3 3-3M5 10 3 8m16 2 2-2',
    home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3ZM1 12l2-2m18 0 2 2',
    battery: 'M2 6h17v12H2ZM22 10v4M6 10v4m3-4v4m3-4v4',
    grid: 'M3 22 12 2l9 20M6 8h12M3 14h18M8 14l11 7M16 14 5 21M9 8l7 6M15 8l-7 6',
    solar: 'M4 11h16l2 9H2zM3 15h18M9 11l-1 9m7-9 1 9M8 8a4 4 0 0 1 8 0M4 8h1M12 1v1M6 3l1 1m11-1-1 1m2 4h1',
  };
  const icon = (name) =>
    `<svg class="zt-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;

  /* demo: telemetry */
  function raceDial(kind, label, value, unit, percent, color) {
    return `<div class="bigbang zt-dial zt-${kind}" style="--zt-accent:${color}"><div class="gravity-spot range-255" style="--o-from:232.5deg">
      <div class="orbit-11 fit-range zt-side-ticks">${vectors(31)}</div>
      <div class="orbit-9 shrink-20" style="--o-size-ratio:1.2">${progress(percent, color, '#414249', 'rounded')}</div>
      ${center(`${icon(kind)}<strong>${value}<small>${unit}</small></strong>`)}
      <div class="orbit-8 zt-dial-label">${sat(label, 'angle-180')}</div>
    </div></div>`;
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
    render(i = 0) {
      const [speed, rpm, gear, fuel, oil, km, time, delta] = [
        [248, 7640, 6, 68, 94, '1.83', '0:28.541', '−0.214'],
        [162, 6480, 4, 67, 97, '3.51', '1:01.970', '+0.082'],
        [302, 8780, 7, 65, 98, '5.41', '1:33.184', '−0.366'],
      ][i];
      return `<div class="zt zt-race">
        ${raceDial('gas', 'Fuel', fuel, '%', fuel, '#ff8d48')}
        <div class="bigbang zt-speed" role="img" aria-label="${speed} km/h, gear ${gear}, ${rpm} revolutions per minute"><div class="gravity-spot range-240 from-240">
          <div class="orbit-11 shrink-5 gap-0 zt-limits" style="--o-size-ratio:1.4">
            <o-arc value="80" style="--o-fill:#3e3c40"></o-arc>
            <o-arc value="20" style="--o-fill:#782937"></o-arc>
          </div>
          <div class="orbit-11 shrink-5" style="--o-size-ratio:1.4">
            ${progress(rpm / 100, rpm < 8000 ? '#ff6725' : '#ff4332', 'transparent')}
          </div>
          <div class="orbit-11 shrink-5 zt-cuts fit-range">${vectors(51, (i) => (i % 5 ? '' : 'zt-major'))}</div>
          <div class="orbit-10 shrink-80 fit-range zt-revs">${vectors(51, (i) => (i % 5 ? '' : 'zt-major'))}</div>
          <div class="orbit-8 shrink-40 fit-range zt-digits" style="--o-size-ratio:2">${repeat(11, (n) => sat(n))}</div>
          <div class="orbit-11 shrink-45" style="rotate:${240 + 0.024 * rpm}deg;--o-from:0deg"><div class="vector zt-pointer"></div></div>
          ${center(`<div class="zt-reading"><div class="zt-gear" aria-label="Gear ${gear}">${gear}</div><strong>${speed}</strong><span>km/h</span></div>`)}
          <div class="orbit-6 shrink-5 zt-rpm">${sat(`${rpm} <span>RPM</span>`, 'angle-180')}</div>
        </div></div>
        ${raceDial('heat', 'Oil temp', oil, '°C', (oil / 130) * 100, '#f1f2f3')}
        <div class="zt-trackstats" role="img" aria-label="Distance ${km} km, time ${time}, difference from the previous lap ${delta} seconds">
          <div>${icon('track')} ${km} km</div>
          <div>${icon('timer')} ${time}</div>
          <div class="${delta.startsWith('+') ? 'zt-loss' : 'zt-gain'}">${icon('flag')} ${delta} s</div>
        </div>
      </div>`;
    },
  };
  /* demo: end */

  /* demo: system */
  function systemRow(id, subtitle, value, color) {
    return `<div class="zt-resource" style="--zt-accent:${color}">
      <div class="bigbang zt-resource-dial"><div class="gravity-spot">
        <div class="orbit-10" style="--o-size-ratio:1.9">${progress(value, color, '#29414a', 'rounded')}</div>
        ${center(icon(id))}
      </div></div>
      <div class="zt-resource-info"><b>${id.toUpperCase()}</b><span>${subtitle}</span></div>
      <div class="zt-resource-value">${value}<small>%</small></div>
    </div>`;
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
    render(i = 0) {
      const [cpu, temp, ghz, ram, gpu, watts, disk] = [
        [68, 62, 4.2, 22, 49, 116, 615],
        [12, 33, 1.8, 8, 4, 21, 615],
        [81, 75, 4.7, 19, 95, 253, 615],
      ][i];
      const signal = repeat(120, (n) => {
        const activity =
          n === 119
            ? cpu
            : Math.min(
                100,
                Math.max(
                  2,
                  cpu +
                    18 * Math.sin(0.27 * n + i) +
                    12 * Math.cos(0.43 * n - i) +
                    13 * Math.sin(5 * n) +
                    9 * Math.sin(3 * n)
                )
              );
        return `<div class="vector outer-orbit" style="--o-size-ratio:${(0.11 + activity * 0.028).toFixed(2)};opacity:${(0.32 + activity * 0.0068).toFixed(2)}"></div>`;
      });
      return `<div class="zt zt-system">
        <div class="bigbang zt-processor" role="img" aria-label="CPU load ${cpu}%, clock speed ${number(ghz)} GHz and temperature ${temp} °C"><div class="gravity-spot">
          <div class="orbit-12 zt-grid"></div><div class="orbit-11 zt-grid"></div><div class="orbit-10 zt-grid"></div>
          <div class="orbit-9 zt-signal">${signal}</div>
          <div class="orbit-8 zt-processor-load" style="--o-size-ratio:.45">
            ${progress(cpu, '#77ffe2', '#254953', 'rounded')}
            ${sat('', 'at-value')}
          </div>
          <div class="orbit-7 zt-grid"></div>
          ${center(`<div class="zt-cpu-label">${icon('cpu')} CPU</div><div class="zt-cpu-load">${cpu}<span>%</span></div>
          <div class="zt-cpu-detail">${number(ghz)}GHz · ${temp}°C</div>`)}
        </div></div>
        <div class="zt-resources">
          ${systemRow('ram', `${ram} / 32 GB`, Math.round((100 * ram) / 32), '#78ffe1')}
          ${systemRow('gpu', `${watts} W`, gpu, '#71d2ff')}
          ${systemRow('ssd', `${disk} / 1000 GB`, Math.round(disk / 10), '#bcaeff')}
        </div>
      </div>`;
    },
  };
  /* demo: end */

  /* demo: solar-power */
  pieces[17] = {
    name: 'Solar power',
    source: 'tech',
    slug: 'solar-power',
    category: 'Home',
    bg: 'linear-gradient(180deg,#151e38 0%,#263463 29%,#8e7487 52%,#ffad70 75%,#231d2e 76%)',
    description:
      'See how much solar power the panels generate at three times of day and how much goes to the home, the battery and the grid.',
    periods: ['14:00', '08:00', '17:00'],
    render(i = 0) {
      const [hour, solar, home, battery] = [
        [14, 6.8, 2.1, 3.2],
        [8, 1.7, 1.5, 0.2],
        [17, 3.5, 2.4, 0],
      ][i];
      const portion = ((hour * 60 - 390) / 750) * 100;
      function output(name, label, value) {
        return `<div>${icon(name)}<span>${label}</span><strong>${number(value)} <small>kW</small></strong></div>`;
      }
      return `<div class="zt zt-solar zt-hour-${hour}">
        <div class="zt-stars" aria-hidden="true"></div>
        <div class="zt-peaks" aria-hidden="true"></div>
        <div class="zt-trees" aria-hidden="true">
          ${repeat(
            24,
            (
              n
            ) => `<i style="left:${n * 1.45 - 0.8}%;height:${(17.2 - 0.48 * n + Math.sin(n * 2.53)).toFixed(2)}cqw"></i>
            <i style="right:${n * 1.5 - 0.8}%;height:${(16.5 - 0.48 * n + Math.sin(n * 1.93)).toFixed(2)}cqw"></i>`
          )}
        </div>
        <div class="zt-ridge" aria-hidden="true"></div>
        <div class="bigbang at-bottom zt-sun"><div class="gravity-spot from-270 range-180" style="--o-force:100cqw">
          <div class="orbit-11" style="--o-size-ratio:0.13">
            ${progress(portion, '#ffedb6', '#fff5e788')}
            ${sat('', 'at-value zt-sundisc')}
          </div>
          <div class="orbit-10 zt-hours fit-range">${vectors(51, (i) => (i % 4 ? '' : 'zt-hour'))}</div>
          ${center(`<div class="zt-generated"><div>${icon('solar')} Solar output</div>
          <strong>${number(solar)}<small> kW</small></strong></div>`)}
        </div></div>
        <div class="zt-suntimes" role="img" aria-label="Sunrise at 06:30 and sunset at 19:00"><div>${icon('dawn')}06:30</div><div>${icon('dusk')}19:00</div></div>
        <div class="zt-flow">${output('home', 'Home use', home)}${output('battery', 'Charging', battery)}${output('grid', 'To grid', Math.max(0, solar - home - battery))}</div>
      </div>`;
    },
  };
  /* demo: end */
})();
