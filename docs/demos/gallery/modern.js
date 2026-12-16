(() => {
  pieces[5] = {
    source: 'modern',
    slug: 'pulsar',
    name: 'Púlsar',
    city: 'Singapore',
    zone: 'Asia/Singapore',
    bg: 'radial-gradient(ellipse at 48% 40%, #352e57 0%, #231f38 52%, #1b1927 95%)',
    description:
      'The violet ring completes a lap each day, the blue ring each hour and the turquoise ring each minute. Bright dots mark the progress of each cycle.',
    tick: tickPulsar,
  };

  pieces[7] = {
    source: 'modern',
    slug: 'solsticio',
    name: 'Solsticio',
    city: 'Mexico City',
    zone: 'America/Mexico_City',
    bg: 'radial-gradient(ellipse at 44% 38%, #53413a 0%, #312a28 48%, #221e1e 95%)',
    description:
      'Twelve wooden rays and brass beads surround an ivory dial. The counterweight on the seconds hand recalls Danish design of the 1950s.',
  };

  pieces[8] = {
    source: 'modern',
    slug: 'cumbre',
    name: 'Cumbre',
    city: 'Kathmandu',
    zone: 'Asia/Kathmandu',
    bg: 'radial-gradient(ellipse at 46% 37%, #414440 0%, #2a2c2a 53%, #1c1d1c 100%)',
    description:
      'A field watch with a resin bezel, a seven-segment display and a calendar. The outer scale fills as the seconds pass.',
    tick: tickCumbre,
  };

  function tickPulsar(el, { hour, minute, second }) {
    const values = { hour: hour + minute / 60, minute: minute + second / 60, second };
    el.querySelectorAll('.md-pulsar [data-unit]').forEach((track) => {
      const value = values[track.dataset.unit].toFixed(4);
      if (track.getAttribute('value') !== value) track.setAttribute('value', value);
    });
  }

  function tickCumbre(el, { hour, minute, second, short }) {
    const two = (n) => String(n).padStart(2, '0');
    // Standard seven-segment order, clockwise from the top, then the middle bar.
    const segments = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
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
  }
})();
