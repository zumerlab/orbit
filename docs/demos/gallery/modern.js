(() => {
  const repeat = (n, item) => Array.from({ length: n }, (_, i) => item(i)).join('');
  const dial = (name, content) =>
    `<div class="bigbang md-dial md-${name}"><div class="gravity-spot">${content}</div></div>`;
  const ring = (lane, label, content = '') => `<div class="orbit-${lane} md-${label}">${content}</div>`;
  const vectors = (n) => '<div class="vector"></div>'.repeat(n);
  const dot = (content = '', type = '') =>
    `<div class="satellite ${type}"><div class="capsule">${content}</div></div>`;
  const text = (field) => `<span data-clock="${field}"></span>`;
  const center = (label, content) => ring(0, label, dot(content, 'at-center'));
  const arcLabel = (txt, bottom = false) =>
    `<o-arc range="auto" start="${bottom ? 50 : 0}" text-anchor="middle" ${bottom ? 'flip' : ''}>${txt}</o-arc>`;
  const two = (n) => String(n).padStart(2, '0');
  /* demo: pulsar */
  const tracks = [
    [10, 'hour', 24],
    [9, 'minute', 60],
    [8, 'second', 60],
  ];

  pieces[5] = {
    source: 'modern',
    slug: 'pulsar',
    name: 'Púlsar',
    city: 'Singapore',
    zone: 'Asia/Singapore',
    bg: 'radial-gradient(ellipse at 48% 40%, #352e57 0%, #231f38 52%, #1b1927 95%)',
    description:
      'The violet ring completes a lap each day, the blue ring each hour and the turquoise ring each minute. Bright dots mark the progress of each cycle.',
    render() {
      return dial(
        'pulsar',
        ring(12, 'rim shrink-25') +
          ring(12, 'lens shrink-55') +
          ring(11, 'indexes', vectors(60)) +
          ring(
            11,
            'scale shrink-55',
            repeat(12, (i) => dot(two(i * 5)))
          ) +
          tracks
            .map(([lane, unit, max]) =>
              ring(
                lane,
                `track md-${unit} shrink-45`,
                `
          <o-progress data-unit="${unit}" shape="rounded" max="${max}"></o-progress>
          ${dot('', 'at-value')}`
              )
            )
            .join('') +
          ring(7, 'crystal shrink-25') +
          ring(
            7,
            'stars shrink-60',
            repeat(60, () => dot())
          ) +
          center(
            'led',
            `
          <div class="md-date">${text('day')}<strong>${text('date')}</strong>${text('month')}</div>
          <div class="md-time">${text('main')}</div>
          <div class="md-counter">${text('sec')}${text('suffix')}</div>`
          )
      );
    },
    tick(el, { hour, minute, second }) {
      const values = { hour: hour + minute / 60, minute: minute + second / 60, second };
      el.querySelectorAll('.md-pulsar [data-unit]').forEach((track) => {
        const value = values[track.dataset.unit].toFixed(4);
        if (track.getAttribute('value') !== value) track.setAttribute('value', value);
      });
    },
  };
  /* demo: end */

  /* demo: solsticio */
  pieces[7] = {
    source: 'modern',
    slug: 'solsticio',
    name: 'Solsticio',
    city: 'Mexico City',
    zone: 'America/Mexico_City',
    bg: 'radial-gradient(ellipse at 44% 38%, #53413a 0%, #312a28 48%, #221e1e 95%)',
    description:
      'Twelve wooden rays and brass beads surround an ivory dial. The counterweight on the seconds hand recalls Danish design of the 1950s.',
    render() {
      return dial(
        'sol',
        ring(8, 'rods from-15', vectors(12)) +
          ring(
            10,
            'beads from-15',
            repeat(12, () => dot())
          ) +
          ring(8, 'beams', vectors(12)) +
          ring(7, 'bezel shrink-55') +
          ring(7, 'enamel shrink-85') +
          ring(6, 'ticks shrink-30', vectors(60)) +
          ring(
            5,
            'numerals shrink-15',
            repeat(12, (i) => dot(i || 12))
          ) +
          ring(2, 'makers', dot('SOL') + dot('1956')) +
          ring(1, 'hour', vectors(1)) +
          ring(2, 'minute', vectors(1)) +
          ring(2, 'second', vectors(1)) +
          center('pin', '')
      );
    },
  };
  /* demo: end */

  /* demo: cumbre */
  // Standard seven-segment order, clockwise from the top, then the middle bar.
  const segments = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
  const digits = () => repeat(2, () => '<span class="md-digit">' + repeat(7, () => '<i></i>') + '</span>');

  pieces[8] = {
    source: 'modern',
    slug: 'cumbre',
    name: 'Cumbre',
    city: 'Kathmandu',
    zone: 'Asia/Kathmandu',
    bg: 'radial-gradient(ellipse at 46% 37%, #414440 0%, #2a2c2a 53%, #1c1d1c 100%)',
    description:
      'A field watch with a resin bezel, a seven-segment display and a calendar. The outer scale fills as the seconds pass.',
    render() {
      return dial(
        'trail',
        ring(12, 'body shrink-25') +
          ring(12, 'ridges shrink-65', vectors(60)) +
          ring(11, 'case') +
          ring(10, 'brand', arcLabel('CUMBRE') + arcLabel('WR 200 M', true)) +
          ring(
            10,
            'notches',
            [9, 21, 29, 41, 59, 71, 79, 91]
              .map((v) => `<o-arc value="3" start="${v - 1.5}"></o-arc>`)
              .join('')
          ) +
          ring(10, 'vents from-90', vectors(2)) +
          ring(
            10,
            'screws from-45',
            repeat(4, () => dot())
          ) +
          ring(9, 'flange') +
          ring(9, 'minutes shrink-65', vectors(60)) +
          ring(8, 'display shrink-15') +
          ring(8, 'meter shrink-70', vectors(60)) +
          center(
            'lcd',
            `
          <div class="md-flag" data-clock="flag">24H</div>
          <div class="md-calendar">${text('day')}<b>${text('date')}</b>${text('month')}</div>
          <div class="md-screen">
            ${digits()}<span class="md-colon"></span>${digits()}
            <div class="md-small">${digits()}</div>
          </div>
          <div class="md-lower">SERIES &nbsp; TC-08</div>
          <div class="md-summit"></div>`
          ) +
          ring(8, 'glass shrink-15')
      );
    },
    tick(el, { hour, minute, second, short }) {
      const readout = two(short ? hour % 12 || 12 : hour) + two(minute) + two(second);
      el.querySelectorAll('.md-digit').forEach((digit, index) => {
        const value = readout[index];
        if (digit.dataset.number === value) return;
        digit.dataset.number = value;
        [...digit.children].forEach((part, i) => {
          part.toggleAttribute('data-ink', segments[value].includes('abcdefg'[i]));
        });
      });
      el.querySelectorAll('.md-meter .vector').forEach((mark, i) => {
        mark.toggleAttribute('data-ink', i <= second);
      });
    },
  };
  /* demo: end */
})();
