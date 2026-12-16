(() => {
  const repeat = (count, item) => Array.from({ length: count }, (_, i) => item(i)).join('');
  const vectors = (n) => '<i class="vector"></i>'.repeat(n);
  const ring = (n, name, contents = '', style = '') =>
    `<div class="orbit-${n} ax-${name}" style="${style}">${contents}</div>`;
  const sat = (html = '', name = '', style = '') =>
    `<div class="satellite ${name}" style="${style}"><div class="capsule">${html}</div></div>`;
  const center = (name, html = '') => ring(0, name, sat(html, 'at-center'));
  const dial = (name, html) =>
    `<div class="bigbang ax ax-${name}"><div class="gravity-spot">${html}</div></div>`;
  const numbers = (n = 12, item = (i) => i || n) => repeat(n, (i) => sat(item(i)));
  const print = (lane, html, angle = 0, name = 'type') => ring(lane, name, sat(html, 'angle-' + angle));
  const hands = (sec = true) =>
    ring(3, 'hh', vectors(1)) +
    ring(4, 'mm', vectors(1)) +
    (sec ? ring(4, 'ss', vectors(1)) : '') +
    center('screw');
  const casework =
    ring(12, 'rim shrink-10') + ring(12, 'frame shrink-35') + ring(12, 'lip shrink-85') + ring(11, 'dial');
  const date = '<span data-clock="date"></span>';
  const weekday = '<span data-clock="day"></span>';
  const two = (n) => String(n).padStart(2, 0);

  /* demo: meridiano */
  pieces[0] = {
    source: 'atelier',
    slug: 'meridiano',
    name: 'Meridiano',
    city: 'Zurich',
    zone: 'Europe/Zurich',
    bg: 'radial-gradient(ellipse at 48% 37%,#303033,#1c1d20 65%,#191a1d)',
    description:
      'A porcelain dial, black ink markers and a red disc on the seconds hand recall the station clocks of Switzerland.',
    render() {
      return dial(
        'meridian',
        casework +
          ring(10, 'tick', vectors(60)) +
          ring(10, 'major shrink-25', vectors(12)) +
          ring(9, 'numbers shrink-90', numbers()) +
          print(4, '<b>ORBIT</b>') +
          print(4, 'SWISS', 180, 'small') +
          print(5, date, 90, 'window') +
          hands() +
          ring(11, 'glass')
      );
    },
  };
  /* demo: end */
  /* demo: selene */
  // Seeded placement keeps the night sky identical at every size.
  function sky() {
    let seed = 719;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return repeat(8, (i) =>
      ring(
        i + 1,
        'sky',
        repeat(5 + i * 3, () => {
          const radius = 0.17 + random() ** 3 * 0.48;
          return sat(
            '',
            'angle-' + Math.floor(random() * 360),
            `--o-alignment:${random() * 3.9}cqw;opacity:${0.3 + random() * 0.7};--star:${radius}cqw`
          );
        })
      )
    );
  }
  const sparkle = '<i class="ax-sparkle"></i>';
  const moon = '<div class="ax-moon"><i></i><i></i><i></i></div>';
  pieces[1] = {
    source: 'atelier',
    slug: 'selene',
    name: 'Selene',
    city: 'Tokyo',
    zone: 'Asia/Tokyo',
    bg: 'radial-gradient(ellipse at 51% 37%,#283450,#1b1f2c 60%,#191b22)',
    description:
      'Faceted hands sweep across a golden moon and a field of stars. The small seconds hand below completes one turn each minute.',
    render() {
      return dial(
        'selene',
        casework +
          ring(11, 'border shrink-50') +
          ring(10, 'tick', vectors(60)) +
          ring(10, 'major shrink-20', vectors(12)) +
          ring(
            9,
            'numerals shrink-45',
            numbers(12, (i) => (i % 3 === 0 ? i || 12 : '◆'))
          ) +
          ring(8, 'line shrink-40') +
          sky() +
          ring(7, 'ecliptic shrink-45') +
          ring(7, 'ecliptic-b shrink-30') +
          print(4, moon, 0, 'luna shrink-10') +
          ring(
            6,
            'twinkle',
            repeat(6, (i) => sat(sparkle, 'angle-' + [57, 93, 239, 303, 319, 126][i]))
          ) +
          ring(
            5,
            'twinkle2',
            repeat(4, (i) => sat(sparkle, 'angle-' + [36, 213, 278, 137][i]))
          ) +
          print(5, sparkle, 13, 'twinkle2') +
          print(4, sparkle, 21, 'twinkle') +
          ring(
            4,
            'register shrink-10',
            `<div class="satellite angle-180"><div class="gravity-spot">${
              ring(11, 'sub-ticks', vectors(30)) +
              ring(
                8,
                'sub-figures',
                numbers(4, (i) => ['60', '15', '30', '45'][i])
              ) +
              ring(4, 'sub-seconds', vectors(1)) +
              center('sub-pin')
            }</div></div>`
          ) +
          hands(false) +
          ring(11, 'glass')
      );
    },
  };
  /* demo: end */
  /* demo: vector */
  pieces[2] = {
    source: 'atelier',
    slug: 'vector',
    name: 'Vector',
    city: 'New York',
    zone: 'America/New_York',
    bg: 'radial-gradient(ellipse at 49% 38%,#323438,#202124 57%,#1a1b1e)',
    description:
      'Inspired by cockpit instruments, this dial pairs luminous markers and an outer minute scale with side-by-side day and date windows.',
    render() {
      return dial(
        'flight',
        ring(12, 'rim shrink-10') +
          ring(12, 'frame shrink-30') +
          ring(12, 'grooves shrink-45', vectors(120)) +
          ring(12, 'bevel shrink-70') +
          ring(
            11,
            'scale shrink-30',
            numbers(12, (i) => (i ? two(i * 5) : '<i></i>'))
          ) +
          ring(11, 'scale-dots shrink-30 from-15', vectors(12)) +
          ring(10, 'lip') +
          ring(10, 'dial shrink-35') +
          ring(7, 'core shrink-25') +
          ring(10, 'tick shrink-90', vectors(60)) +
          ring(9, 'major shrink-40', vectors(12)) +
          ring(
            7,
            'numbers shrink-65',
            numbers(4, (i) => (i === 1 ? '' : i * 3 || 12))
          ) +
          print(5, weekday + date, 90, 'window shrink-25') +
          print(4, '<i></i>ORBIT', 0, 'type shrink-50') +
          print(4, 'AUTOMATIC', 180, 'small shrink-30') +
          hands() +
          ring(10, 'glass shrink-35')
      );
    },
  };
  /* demo: end */
  /* demo: bauhaus */
  pieces[3] = {
    source: 'atelier',
    slug: 'bauhaus',
    name: 'Bauhaus',
    city: 'Buenos Aires',
    zone: 'America/Argentina/Buenos_Aires',
    bg: 'radial-gradient(ellipse at 49% 34%,#482d25,#271f1e 61%,#211d1e)',
    description:
      'A vermilion enamel case frames an orange dial with geometric numerals, an open counterweight on the seconds hand and a round date window.',
    render() {
      return dial(
        'bau',
        casework +
          ring(10, 'tick', vectors(60)) +
          ring(
            10,
            'points shrink-15',
            numbers(12, () => '')
          ) +
          ring(
            8,
            'numbers shrink-30',
            numbers(4, (i) => i * 3 || 12)
          ) +
          ring(4, 'calendar', sat(date, 'angle-180')) +
          ring(4, 'type', sat('BAUHAUS')) +
          hands() +
          ring(11, 'glass')
      );
    },
  };
  /* demo: end */
})();
