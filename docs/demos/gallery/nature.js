(() => {
  const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const ring = (n, content, cls = '', style = '') =>
    `<div class="orbit-${n} ${cls}" style="${style}">${content}</div>`;
  const vector = (cls = '', style = '') => `<div class="vector ${cls}" style="${style}"></div>`;
  const satellite = (content, cls = '', style = '') =>
    `<div class="satellite ${cls}" style="${style}"><div class="capsule">${content}</div></div>`;
  const center = (content, cls = '', size = 12) =>
    ring(0, satellite(content, 'at-center ' + cls), '', '--o-size-ratio:' + size);
  const universe = (cls, content, label) =>
    `<div class="bigbang ${cls}" role="img" aria-label="${label}"><div class="gravity-spot">${content}</div></div>`;
  const paths = {
    place: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0M14.4 10a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 1 1 4.8 0',
    wind: 'M2 8h9a3 3 0 1 0-3-3M5 12h14a3 3 0 1 0-3-3M2 16h12a3 3 0 1 1-3 3',
    sail: 'M2 17h20l-4 4H6ZM5 14l8-12v12ZM16 14V7l4 7Z',
    waves: 'M2 7q2-2 5 0t5 0 5 0 5 0M2 12q2-2 5 0t5 0 5 0 5 0M2 17q2-2 5 0t5 0 5 0 5 0',
    drop: 'M12 2C10 5 5 10 5 15a7 7 0 1 0 14 0C19 10 14 5 12 2M9 15a3 3 0 0 0 3 3',
    sun: 'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5',
    up: 'M2 17h20M5 20h14M7 17a5 5 0 0 1 10 0M12 9V2M9 5l3-3 3 3M5 13l-2-2M19 13l2-2',
    down: 'M2 17h20M5 20h14M7 17a5 5 0 0 1 10 0M12 9V2M9 6l3 3 3-3M5 13l-2-2M19 13l2-2',
    wave: 'M2 11v2M6 7v10M10 2v20M14 5v14M18 9v6M22 11v2',
  };
  const icon = (name) =>
    `<svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`;

  /* demo: daylight */
  pieces[12] = {
    name: 'Daylight',
    source: 'nature',
    slug: 'daylight',
    category: 'Weather',
    description:
      'The arc traces the Sun’s path from sunrise to sunset in Mendoza. Compare the weather at three times of day.',
    bg: 'linear-gradient(130deg,#1d2940 0%,#1e2740 60%,#343451)',
    periods: ['Morning', 'Midday', 'Afternoon'],
    render(i = 0) {
      const [time, pos, temp, humidity, wind, uv, sky] = [
        ['09:24', 22, 21, 48, 8, 3, 'Clear'],
        ['13:30', 52, 29, 32, 14, 9, 'Sunny'],
        ['17:36', 82, 26, 41, 10, 2, 'Partly cloudy'],
      ][i];
      const meter = universe(
        'na-sky at-bottom',
        ring(
          12,
          times(37, (k) => vector(k % 3 ? '' : 'na-long')),
          'range-180 from-270 fit-range na-sky-marks'
        ) +
          ring(
            11,
            `<o-progress value="${pos}"></o-progress>` + satellite('', 'at-value na-sun'),
            'range-180 from-270'
          ) +
          ring(11, satellite('', 'angle-90') + satellite('', 'angle-270'), 'na-horizon') +
          ring(4, satellite(time, 'angle-0'), 'na-sol-time'),
        'Local time ' + time + '. Daylight elapsed ' + pos + '%'
      );
      return `<div class="na-panel na-weather na-hour-${i}">
        <div class="na-alps" aria-hidden="true"></div>
        <div class="na-heat">
          <div class="na-location">${icon('place')}Mendoza</div>
          <div class="na-temp">${temp}<span>°C</span></div>
          <div class="na-state">${sky}</div>
        </div>
        <div class="na-skybox">
          ${meter}
          <div class="na-ends"><span>${icon('up')}06:24</span><span>${icon('down')}20:04</span></div>
        </div>
        <div class="na-weatherfoot">
          ${[
            ['wind', 'Wind', wind + ' km/h'],
            ['drop', 'Humidity', humidity + '%'],
            ['sun', 'UV index', uv],
          ]
            .map(
              ([ic, title, val]) =>
                `<div>${icon(ic)}<div><div class="na-label">${title}</div><div class="na-metric">${val}</div></div></div>`
            )
            .join('')}
        </div>
      </div>`;
    },
  };
  /* demo: end */

  /* demo: navigation */
  pieces[15] = {
    name: 'Navigation',
    source: 'nature',
    slug: 'navigation',
    category: 'Sailing',
    description:
      'The needle shows the boat’s true heading. The blue arc shows where the wind is coming from.',
    bg: 'radial-gradient(ellipse at 26% 55%,#173d4a,#102832 46%,#0e202a 85%)',
    periods: ['Leg 1', 'Leg 2', 'Leg 3'],
    render(i = 0) {
      const [heading, cardinal, windBearing, wind, speed, waves] = [
        [22, 'NNE', 102, '14.3', '8.4', '1.3'],
        [109, 'ESE', 172, '12.6', '7.2', '0.8'],
        [293, 'WNW', 226, '16.8', '9.1', '1.6'],
      ][i];
      const az = (angle) => String(angle).padStart(3, '0') + '°';
      const axes = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      const compass = universe(
        'na-compass',
        ring(12, '', 'na-edge') +
          ring(
            11,
            times(120, (k) =>
              vector(k % 5 === 0 ? 'na-major' : '', '--o-size-ratio:' + (k % 5 === 0 ? 1.2 : 0.56))
            ),
            'na-degrees'
          ) +
          ring(
            9,
            times(24, (k) => (k % 6 ? satellite(15 * k, 'angle-' + 15 * k) : '')),
            'na-azimuth'
          ) +
          ring(
            6,
            times(8, (k) => satellite(axes[k], k % 2 === 1 ? 'na-small' : '')),
            'na-axes'
          ) +
          ring(
            2,
            times(8, (k) => vector(k % 2 ? 'na-little' : '')),
            'na-rose'
          ) +
          ring(
            12,
            `<o-arc value="26" max="360" shape="rounded"></o-arc>` + vector('angle-' + windBearing),
            'na-wind',
            '--o-from:' + (windBearing - 13) + 'deg'
          ) +
          ring(12, satellite('', 'angle-' + heading), 'na-track-heading') +
          ring(
            4,
            vector('na-needle-tip') + vector('na-needle-tail'),
            'na-needle',
            'rotate:' + heading + 'deg'
          ) +
          center('', 'na-pin', 1.7),
        'Heading ' + az(heading) + ' ' + cardinal + '. Wind from ' + az(windBearing)
      );
      return `<div class="na-panel na-nav">${compass}
        <div class="na-chart">
          <div class="na-course">True heading</div>
          <div class="na-hdg">${az(heading)}<span>${cardinal}</span></div>
          ${[
            ['sail', 'Speed', speed, 'kn'],
            ['wind', 'Wind ' + az(windBearing), wind, 'kn'],
            ['waves', 'Waves', waves, 'm'],
          ]
            .map(
              ([ic, title, val, unit]) =>
                `<div class="na-navrow">${icon(ic)}<div>${title}</div><strong>${val}</strong><span>${unit}</span></div>`
            )
            .join('')}
        </div>
      </div>`;
    },
  };
  /* demo: end */

  /* demo: spectrum */
  pieces[18] = {
    name: 'Spectrum',
    source: 'nature',
    slug: 'spectrum',
    category: 'Audio',
    description:
      'The ring shows the frequency spectrum. The meters on either side show each channel’s peak level in decibels relative to full scale.',
    bg: 'radial-gradient(ellipse at 50% 60%,#282037 0%,#191821 57%,#15141c)',
    periods: ['Mix', 'Vocals', 'Bass'],
    render(i = 0) {
      const [lufs, left, right] = [
        ['14.2', -4.5, -2.1],
        ['19.6', -13.1, -10.8],
        ['17.5', -7.2, -7.6],
      ][i];
      const channels = ['Left', 'Right'];
      const gauge = (c, db) => {
        const val = '−' + Math.abs(db).toFixed(1);
        const level = Math.round((db + 30) * 1.5);
        const bars = times(46, (k) =>
          vector(
            k > level ? 'na-dim' : '',
            '--na-tone:' + (k < 32 ? '#52ecb2' : k < 39 ? '#f2c963' : '#ff677b')
          )
        );
        return `<div class="na-channel">
          ${universe(
            'na-vu',
            ring(11, bars, 'na-peaks range-215 from-252 fit-range') +
              ring(8, vector('angle-252') + vector('angle-107'), 'na-end') +
              center(`<div>${val}</div><span>dBFS</span>`, 'na-db', 14),
            channels[c] + ' ' + val + ' dBFS'
          )}
          <div class="na-channel-name">${channels[c]}</div>
        </div>`;
      };
      const spectrum = times(124, (k) => {
        const phase = (k * 2 * Math.PI) / 124;
        const amplitude =
          0.55 +
          0.25 * Math.sin(phase * (3 + i) + 1) +
          0.19 * Math.cos(phase * 7 - i) +
          0.14 * Math.sin(phase * 15);
        const noise = 0.36 + 0.64 * Math.pow(Math.cos((k + 3) * (29 + i) * 137.13), 2);
        const len = 0.68 + Math.min(4.52, Math.max(0.09, amplitude * noise) * 6);
        const hue = (187 + Math.round((k * 360) / 124)) % 360;
        return vector(
          '',
          `--o-alignment:-${(((len / 2) * 100) / 24).toFixed(2)}cqw;--o-size-ratio:${len.toFixed(2)};--na-tone:hsl(${hue} 94% 66%)`
        );
      });
      return `<div class="na-panel na-audio">
        ${gauge(0, left)}
        ${universe(
          'na-spectrum',
          ring(
            12,
            times(72, (k) => vector(k % 6 ? '' : 'na-long')),
            'na-pulse'
          ) +
            ring(6, spectrum, 'na-harmonics') +
            ring(5, '', 'na-fader') +
            center(`${icon('wave')}<div>−${lufs}</div><span>LUFS</span>`, 'na-loud', 10),
          'Integrated loudness −' + lufs + ' LUFS'
        )}
        ${gauge(1, right)}
      </div>`;
    },
  };
  /* demo: end */

  /* demo: solar-system */
  pieces[19] = {
    name: 'Solar system',
    source: 'nature',
    slug: 'solar-system',
    category: 'Astronomy',
    description:
      'Compare the four inner planets and their orbits around the Sun. Sizes and distances are schematic.',
    bg: 'radial-gradient(ellipse at 24% 83%,#2b2642 0%,#1a1c32 47%,#121522 84%)',
    periods: ['Mars', 'Earth', 'Venus', 'Mercury'],
    render(i = 0) {
      const [planet, dist, radius, year, vel, moons, tone] = [
        ['Mars', '227.9', '3,390', '687', '24.1', '2', '#ff926e'],
        ['Earth', '149.6', '6,371', '365.3', '29.8', '1', '#6ed9ff'],
        ['Venus', '108.2', '6,052', '224.7', '35.0', '0', '#ffd18d'],
        ['Mercury', '57.9', '2,440', '88', '47.4', '0', '#dbd4c3'],
      ][i];
      const orbits = [
        [11, 48, 1.55],
        [8, 239, 1.9],
        [6, 324, 1.65],
        [4, 126, 1],
      ];
      const scene = universe(
        'na-planets',
        center('', 'na-star', 4) +
          orbits
            .map(([lane, angle, size], p) =>
              ring(
                lane,
                (p === i ? `<o-arc value="45" max="360" class="angle-${angle - 45}"></o-arc>` : '') +
                  satellite('', 'na-planet na-p' + p + ' angle-' + angle, '--o-size-ratio:' + size),
                'na-track' + (p === i ? ' na-selected' : '')
              )
            )
            .join('') +
          ring(
            12,
            times(72, (k) => vector('', '--o-size-ratio:' + (k % 6 === 0 ? 0.5 : 0.17))),
            'na-coordinate'
          ),
        'Orbit of ' + planet
      );
      const specks = times(
        50,
        (k) =>
          `<i style="left:${(k * 79) % 99}%;top:${(k * k * 11) % 97}%;opacity:${0.08 + (k % 7) * 0.09}"></i>`
      );
      return `<div class="na-panel na-astro" style="--na-accent:${tone}">
        <div aria-hidden="true" class="na-dust">${specks}</div>
        ${scene}
        <div class="na-planetdata">
          <div class="na-planethead">
            ${universe('na-detail', center('', 'na-planet na-p' + i, 24), planet)}
            <div><div class="na-order">Planet 0${4 - i}</div><div class="na-planet-title">${planet}</div></div>
          </div>
          <div class="na-data-line"><span>Sun distance</span><strong>${dist} M km</strong></div>
          <div class="na-data-line"><span>Mean radius</span><strong>${radius} km</strong></div>
          <div class="na-data-line"><span>Orbital period</span><strong>${year} days</strong></div>
          <div class="na-data-line"><span>Speed</span><strong>${vel} km/s</strong></div>
          <div class="na-data-line"><span>Moons</span><strong>${moons}</strong></div>
        </div>
      </div>`;
    },
  };
  /* demo: end */
})();
