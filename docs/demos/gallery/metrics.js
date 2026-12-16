(() => {
  'use strict';
  const group = (n, markup, attrs = '') => `<div class="orbit-${n}" ${attrs}>${markup}</div>`;
  const center = (size, html) =>
    group(
      0,
      `<div class="satellite at-center" style="--o-size-ratio:${size}"><div class="capsule">${html}</div></div>`
    );
  const chart = (label, content) =>
    `<div class="bigbang" role="img" aria-label="${label}"><div class="gravity-spot">${content}</div></div>`;
  const arrows = ['M4 12h16m-6-6 6 6-6 6', 'M3 12h11M8 6l6 6-6 6m7-12 6 6-6 6', 'M12 20V4m-6 6 6-6 6 6'];
  const glyphs = {
    flame:
      'M8.5 20.7C1 17 5 9.5 7.5 7.8c0 2.5.9 3.3 1.7 3.8C12 9 10.8 5 12.6 2c7 5.2 11.6 14.4 3 18.7-3.3 1.6-6.3.8-7.2-2.2-.7-2 .8-4 3.7-6.2-.5 3.7 4.3 3.8 2.3 7.8',
    run: 'M3.5 10 7 6.5 12.5 8l3 4 5.5-1.5M12.5 8l-3 6 5.3 2.4.8 5M8.4 16l-1.8 3H2 M17 4a1.7 1.7 0 1 1-3.4 0A1.7 1.7 0 1 1 17 4',
    up: 'M8 21l1.3-7V8.5L3 6.5M16 21l-1.3-7V8.5L21 6.5M9 13h6M14 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    heart: 'M12 21 3.8 13C-1.8 7 6.3.4 12 6c5.7-5.6 13.8 1 8.2 7Z',
    steps:
      'M5.5 12.5c-1-4-.7-9 2-9.4s3 5.7 2.6 9.4zM6.8 15.7h3v1.4c0 2-3 2-3 0z M18.5 16c1.4-3.8.8-9-2-9.3s-3 5.6-2.7 9.3zM14 19h3v1.2c0 2-3 2-3 0z',
    route:
      'M6 7a2 2 0 1 1 0-4 2 2 0 1 1 0 4m0-2h11a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h9m2 2a2 2 0 1 1 0-4 2 2 0 1 1 0 4',
    moon: 'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',
    star: 'M12 2c1 8 2 9 10 10-8 1-9 2-10 10-1-8-2-9-10-10 8-1 9-2 10-10',
    sun: 'M12 3V1m7 5 1-1m1 7h2m-4 6 1 1m-8 2v2m-7-5-1 1m-1-7H1m4-6L4 5m13 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
    rise: 'M4 20 20 4M6 4h14v14',
    fall: 'M4 4 20 20M6 20h14V6',
  };
  const icon = (k) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${arrows.includes(k) ? 2.8 : 1.9}" fill="${['star', 'heart', 'steps'].includes(k) ? 'currentColor' : 'none'}" stroke-linejoin="round" stroke-linecap="round"><path d="${glyphs[k] || k}"/></svg>`;
  const number = (n) => n.toLocaleString('en-US');
  const daily = ['Today', 'Yesterday', '2 days ago'];
  /* demo: activity */
  const activity = [
    { label: 'Move', icon: 'flame', unit: 'kcal', goal: 600, hue: '#ff3979', shade: '#f50742' },
    { label: 'Exercise', icon: 'run', unit: 'min', goal: 45, hue: '#b8ff48', shade: '#59de09' },
    { label: 'Stand', icon: 'up', unit: 'h', goal: 12, hue: '#37f6ff', shade: '#00a6df' },
  ];
  pieces[10] = {
    name: 'Activity',
    source: 'metrics',
    slug: 'activity',
    category: 'Wellness',
    bg: 'radial-gradient(ellipse at 20% 65%, #24232e 0%, transparent 58%),linear-gradient(118deg,#1c1e25,#131419)',
    description:
      'The rings track three daily goals. The center shows average heart rate, with steps and distance on the right.',
    periods: daily,
    render(i = 0) {
      const [values, bpm, steps, km] = [
        [[518, 32, 7], 76, 8426, 6.4],
        [[374, 24, 10], 71, 6223, 4.7],
        [[441, 40, 8], 80, 7485, 5.7],
      ][i];
      const tracks = activity.map(({ goal, hue, shade }, j) => {
        const n = 11 - j * 3;
        const style = `--mp-color:${hue};--mp-shade:${shade};--o-size-ratio:2.63`;
        const arc = `<o-progress value="${values[j]}" max="${goal}" shape="circle"></o-progress>`;
        const badge = `<div class="satellite angle-0"><div class="capsule">${icon(arrows[j])}</div></div>`;
        return { arc: group(n, arc, `style="${style}"`), badge: group(n, badge, `style="${style}"`) };
      });
      const arcs = tracks.map((t) => t.arc).join('');
      const badges = tracks.map((t) => t.badge).join('');
      const pulse = center(7, `<div class="mp-pulse">${icon('heart')}<b>${bpm}</b>bpm</div>`);
      const rings = `<div class="mp-stack" role="img" aria-label="Activity goals. Average heart rate of ${bpm} beats per minute">
        <div class="bigbang"><div class="gravity-spot">${arcs}</div></div>
        <div class="bigbang" data-mp-tint><div class="gravity-spot">${arcs}</div></div>
        <div class="bigbang"><div class="gravity-spot">${badges}${pulse}</div></div>
      </div>`;
      const rows = activity
        .map(
          ({ label, goal, hue, icon: k, unit }, j) => `
        <div class="mp-metric" style="--mp-color:${hue}">
          <span class="mp-icon">${icon(k)}</span>
          <div>${label}<div class="mp-amount"><b>${values[j]}</b> / ${goal} ${unit}</div></div>
          <span class="mp-ratio">${Math.round((values[j] / goal) * 100)}%</span>
        </div>`
        )
        .join('');
      return `<div class="mp-panel mp-activity">
        ${rings}
        <div class="mp-activity-stats">${rows}
          <div class="mp-foot"><span>${icon('steps')}<b>${number(steps)}</b> steps</span><span>${icon('route')}<b>${number(km)}</b> km</span></div>
        </div>
      </div>`;
    },
  };
  /* demo: end */

  /* demo: sleep */
  const stages = [
    ['Awake', '#ffbb94'],
    ['REM', '#df9dff'],
    ['Light', '#a394ff'],
    ['Deep', '#6471ff'],
  ];
  const duration = (m) =>
    [m >= 60 ? Math.floor(m / 60) + ' h' : '', m % 60 ? (m % 60) + ' min' : ''].filter(Boolean).join(' ');
  const clock = (minutes) =>
    [Math.floor(minutes / 60) % 24, minutes % 60].map((n) => String(n).padStart(2, '0')).join(':');
  pieces[13] = {
    name: 'Sleep',
    source: 'metrics',
    slug: 'sleep',
    category: 'Wellness',
    bg: 'radial-gradient(ellipse at 72% 65%,#423267a3,transparent 54%),linear-gradient(148deg,#232037,#18172c 80%,#211f36)',
    description:
      'Read the sleep stages clockwise, from bedtime to waking. The selected date is the day you woke up.',
    periods: daily,
    render(i = 0) {
      // Each entry is [sleep stage, minutes]. Derive the dial and summary from the same timeline.
      const [start, score, quality, sequence] = [
        [
          23 * 60 + 12,
          92,
          'Excellent',
          [
            [0, 9],
            [2, 30],
            [3, 48],
            [2, 25],
            [1, 18],
            [2, 32],
            [3, 36],
            [2, 36],
            [1, 24],
            [2, 27],
            [0, 4],
            [2, 14],
            [3, 20],
            [2, 39],
            [1, 32],
            [2, 43],
            [1, 28],
            [2, 10],
            [0, 5],
          ],
        ],
        [
          24 * 60 + 5,
          78,
          'Good',
          [
            [0, 14],
            [2, 45],
            [3, 29],
            [2, 19],
            [1, 16],
            [2, 33],
            [0, 5],
            [2, 16],
            [3, 31],
            [2, 44],
            [1, 28],
            [2, 42],
            [0, 9],
            [2, 26],
            [1, 38],
            [2, 16],
            [0, 8],
          ],
        ],
        [
          22 * 60 + 50,
          87,
          'Very good',
          [
            [0, 7],
            [2, 38],
            [3, 31],
            [2, 41],
            [1, 13],
            [2, 30],
            [3, 35],
            [2, 18],
            [1, 42],
            [2, 30],
            [0, 9],
            [2, 22],
            [3, 19],
            [2, 40],
            [1, 25],
            [2, 37],
            [1, 24],
            [2, 28],
            [0, 6],
          ],
        ],
      ][i];
      const totals = stages.map((_, j) => sequence.reduce((s, [idx, d]) => s + (j === idx ? d : 0), 0));
      const span = totals.reduce((a, b) => a + b);
      const asleep = span - totals[0];
      // Give whole percentage points to the largest fractions first.
      const shares = totals.map((m) => (100 * m) / span);
      const percent = shares.map(Math.floor);
      const remaining = 100 - percent.reduce((a, b) => a + b);
      shares
        .map((v, index) => [index, v % 1])
        .sort((a, b) => b[1] - a[1])
        .slice(0, remaining)
        .forEach(([index]) => percent[index]++);
      let offset = 0;
      const arcs = sequence
        .map(([phase, length]) => {
          const el = `<o-arc shape="rounded" start="${offset}" value="${length}" style="--o-size-ratio:${[1.3, 2.0, 2.7, 3.6][phase]};--o-fill:${stages[phase][1]}"></o-arc>`;
          offset += length;
          return el;
        })
        .join('');
      const range = `--o-from:218deg;--o-range:284deg;--o-max:${span};`;
      const ticks = Array.from(
        { length: 61 },
        (_, j) => `<div class="vector" style="--o-size-ratio:${j % 5 === 0 ? 0.72 : 0.33}"></div>`
      ).join('');
      const stars = [
        [5, 22],
        [4, 47],
        [6, 71],
        [4, 311],
        [6, 287],
        [5, 320],
        [5, 336],
        [6, 236],
        [6, 120],
      ]
        .map(([r, a], j) =>
          group(
            r,
            `<div class="satellite angle-${a}" style="--o-size-ratio:${[0.9, 0.3, 0.45, 0.75, 0.25, 0.3, 0.38, 0.25, 0.28][j]}"><div class="capsule mp-star">${icon('star')}</div></div>`
          )
        )
        .join('');
      const dial = chart(
        `In bed from ${clock(start)} to ${clock(start + span)}. Time asleep, ${duration(asleep)}`,
        group(
          10,
          `<o-arc value="${span}" style="--o-size-ratio:.35;--o-fill:#413754"></o-arc>` + arcs,
          `style="${range}--o-gap:.65"`
        ) +
          group(12, ticks, `style="${range}--o-fit-range:1"`) +
          stars +
          center(
            14,
            `<div class="mp-night">${icon('moon')}<strong>${Math.floor(asleep / 60)}<span> h </span>${asleep % 60}<span> min</span></strong>Total sleep</div>`
          )
      );
      const rows = stages
        .map(
          ([label, hue], j) => `
        <div class="mp-phase" style="--mp-color:${hue}">
          <span class="mp-key">${label}</span>
          <span>${duration(totals[j])}</span>
          <span class="mp-frac">${percent[j]}%</span>
        </div>`
        )
        .join('');
      return `<div class="mp-panel mp-sleep">
        <div class="mp-sleep-stats">
          <div class="mp-note">Sleep quality</div>
          <div class="mp-score"><b>${score}</b> / 100 <span>${quality}</span></div>
          ${rows}
        </div>
        <div class="mp-dial">${dial}
          <div class="mp-times"><span>${icon('moon')}${clock(start)}</span><span>${icon('sun')}${clock(start + span)}</span></div>
        </div>
      </div>`;
    },
  };
  /* demo: end */

  /* demo: portfolio */
  const assets = [
    ['Stocks', '#d2fd86'],
    ['Bonds', '#63dcc1'],
    ['Gold', '#ffca75'],
    ['Cash', '#afabf5'],
  ];
  const pct = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(1) + '%';
  pieces[16] = {
    name: 'Portfolio',
    source: 'metrics',
    slug: 'portfolio',
    category: 'Finance',
    bg: 'radial-gradient(ellipse at 18% 60%,#26352f 0%,transparent 64%),linear-gradient(120deg,#19211f,#131917)',
    description:
      'The chart shows how the portfolio is split across assets. The monthly return compares the closing balance with the opening balance.',
    periods: ['March', 'February', 'January'],
    render(i = 0) {
      const [total, shares, changes] = [
        [48500, [46, 26, 17, 11], [8.8, 2.4, -1.2, 0]],
        [46500, [46, 22, 14, 18], [-2.1, 0.8, 1.2, 0]],
        [46800, [39, 29, 13, 19], [4.1, -1.2, 2.3, 0]],
      ][i];
      const amounts = shares.map((p) => (total * p) / 100);
      const base = amounts.reduce((s, n, j) => s + n / (1 + changes[j] / 100), 0);
      const delta = total - base;
      const totalChange = (100 * delta) / base;
      let start = 0;
      const segments = assets
        .map(([, hue], j) => {
          const share = shares[j];
          const angle = Math.round((start + share / 2) * 3.6);
          start += share;
          return `<o-arc value="${share}" shape="rounded" style="--o-fill:${hue}"></o-arc>
        <div class="satellite angle-${angle}"><div class="capsule">${share.toFixed(0)}%</div></div>`;
        })
        .join('');
      const scale = shares
        .map((share, j) => `<div class="vector" style="background:${assets[j][1]}"></div>`.repeat(share))
        .join('');
      const donut = chart(
        `Total balance, ${number(total)} dollars. Return ${pct(totalChange)}. ` +
          assets.map(([asset], j) => asset + ' ' + shares[j] + '%').join(', '),
        group(12, scale) +
          group(9, segments, 'style="--o-size-ratio:3.62;--o-gap:5"') +
          center(
            14,
            `<div class="mp-total">Total USD<b>${number(total)}</b><span class="mp-change ${delta < 0 ? 'mp-down' : ''}">${icon(delta > 0 ? 'rise' : 'fall')}${pct(totalChange)}</span></div>`
          )
      );
      const rows = assets
        .map(
          ([asset, hue], j) => `
        <div class="mp-invest" style="--mp-color:${hue}">
          <span class="mp-key">${asset}</span><span>${number(amounts[j])}</span>
          <span class="mp-yield ${changes[j] < 0 ? 'mp-down' : changes[j] === 0 ? 'mp-flat' : ''}">${pct(changes[j])}</span>
        </div>`
        )
        .join('');
      return `<div class="mp-panel mp-portfolio">
        ${donut}
        <div class="mp-portfolio-stats">
          <div class="mp-invest mp-head"><span>Asset</span><span>USD</span><span>Return</span></div>
          ${rows}
          <div class="mp-profit"><span>Net ${delta > 0 ? 'gain' : 'loss'}</span><b class="mp-yield ${delta < 0 ? 'mp-down' : ''}">${delta > 0 ? '+' : '−'}$${number(Math.abs(Math.round(delta)))}</b></div>
        </div>
      </div>`;
    },
  };
  /* demo: end */
})();
