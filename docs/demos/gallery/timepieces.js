(() => {
  // All measurements are in Orbit lanes. Fractional positions use shrink classes.
  const series = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  function lane(radius, classes, content = '', size = 1) {
    const n = Math.ceil(radius);
    const shrink = Math.round((n - radius) * 100);
    // Orbit's shrink also affects vectors and satellites. Keep the desired size.
    const ratio = shrink ? (size * n) / radius : size;
    return `<div class="orbit-${n}${shrink ? ' shrink-' + shrink : ''} ${classes}" style="--o-size-ratio:${+ratio.toFixed(5)}">${content}</div>`;
  }
  const vector = '<span class="vector"></span>';
  const marks = (r, count, length, style) => lane(r, style, vector.repeat(count), length);
  const satellite = (content = '', classes = '', flip = '') =>
    `<div class="satellite ${classes}"><div class="capsule ${flip}">${content}</div></div>`;
  const label = (r, angle, width, classes, content) =>
    lane(r, classes, satellite(content, r ? 'angle-' + angle : 'at-center'), width);
  const dial = (name, rings) =>
    `<div class="bigbang tp-dial ${name}"><div class="gravity-spot">${rings}</div></div>`;
  const hand = (type, radius, tail = 0.5) =>
    lane((radius - tail) / 2, 'tp-hand tp-' + type, vector, radius + tail);
  const hub = (size) => label(0, 0, size, 'tp-hub', '');

  /* demo: atlantico */
  pieces[4] = {
    source: 'timepieces',
    slug: 'atlantico',
    name: 'Atlántico',
    city: 'Lisbon',
    zone: 'Europe/Lisbon',
    bg: 'radial-gradient(ellipse at 50% 41%, #264c45, #112a27 61%, #0c1e1c)',
    description:
      'A dive bezel surrounds an emerald dial with luminous hour markers and a date window at three o’clock.',
    render() {
      return dial(
        'tp-dive',
        [
          lane(11.8, 'tp-case'),
          lane(11.45, 'tp-polish'),
          lane(11.2, 'tp-ceramic'),
          marks(10.85, 60, 0.37, 'tp-bezel-ticks'),
          marks(10.15, 12, 1.35, 'tp-bezel-bars'),
          lane(
            10.15,
            'tp-bezel-digits',
            series(6, (i) => satellite(i ? i * 10 : '<i></i>', 'spin-lock', 'flip')),
            1.95
          ),
          lane(9.1, 'tp-throat'),
          lane(8.7, 'tp-enamel'),
          marks(8.2, 60, 0.5, 'tp-chapter'),
          lane(
            6.9,
            'tp-lume',
            series(12, () => satellite()),
            1.25
          ),
          label(6.8, 90, 2.1, 'tp-window', '<b data-clock="date"></b>'),
          label(4.85, 0, 1.45, 'tp-crest', '<i></i>'),
          label(3.45, 0, 6.5, 'tp-mark', 'ATLÁNTICO'),
          label(2.65, 0, 3.6, 'tp-place', 'LISBON'),
          label(3.15, 180, 5.4, 'tp-depth', '200 m / 660 ft'),
          label(4.05, 180, 6.8, 'tp-spec', 'AUTOMATIC'),
          hand('hours', 5.7),
          hand('minutes', 7.9),
          hand('seconds', 8.4, 2.4),
          hub(1.15),
          lane(8.75, 'tp-crystal'),
        ].join('')
      );
    },
  };
  /* demo: end */

  // One local gravity spot per recessed instrument.
  function counter(radius, degrees, size, handType, labels, divisions, unit) {
    return lane(
      radius,
      'tp-counter tp-at-' + degrees,
      `<div class="satellite angle-${degrees}"><div class="gravity-spot">` +
        lane(11.65, 'tp-inner') +
        lane(10.95, 'tp-record') +
        marks(10.0, divisions, 1.45, 'tp-small-track') +
        marks(9.8, labels.length, 1.9, 'tp-small-major') +
        lane(7.05, 'tp-small-numbers', labels.map((x) => satellite(x)).join(''), 6.4) +
        (unit ? label(3.5, 0, 5, 'tp-counter-name', unit) : '') +
        hand(handType, 9.6, 2.2) +
        hub(2.85) +
        '</div></div>',
      size
    );
  }
  /* demo: corsa */
  const tachymetre = [
    500, 400, 350, 300, 275, 250, 225, 200, 180, 160, 150, 140, 130, 120, 110, 100, 95, 90, 85, 80, 75, 70,
    65, 60,
  ];
  const velocityAngle = (v) => Math.round((360 * 60) / v) % 360;

  pieces[6] = {
    source: 'timepieces',
    slug: 'corsa',
    name: 'Corsa',
    city: 'Milan',
    zone: 'Europe/Rome',
    bg: 'radial-gradient(ellipse at 50% 34%, #41444b, #26282d 63%, #181b21)',
    description:
      'Orange accents stand out against brushed titanium. Three subdials show the hour on a 24-hour scale, the minutes and the seconds.',
    render() {
      return dial(
        'tp-race',
        [
          lane(11.8, 'tp-case'),
          lane(11.4, 'tp-trim'),
          lane(11.25, 'tp-tachy'),
          lane(
            10.85,
            'tp-speed',
            tachymetre.map((v) => satellite(v, 'spin-lock angle-' + velocityAngle(v), 'flip')).join(''),
            1.4
          ),
          lane(
            10.45,
            'tp-speed-ticks',
            tachymetre.map((v) => `<span class="vector angle-${velocityAngle(v)}"></span>`).join(''),
            0.23
          ),
          lane(10.7, 'tp-unit from-13', '<o-arc range="auto" text-anchor="middle">KM/H</o-arc>', 0.9),
          lane(10.25, 'tp-rehaut'),
          lane(9.9, 'tp-enamel'),
          marks(9.4, 60, 0.5, 'tp-chapter'),
          lane(9.4, 'tp-accent range-60', '<o-arc></o-arc>', 0.65),
          marks(8.6, 12, 1.8, 'tp-batons'),
          marks(9.4, 12, 0.38, 'tp-indices'),
          lane(
            7.1,
            'tp-hour-digits',
            series(12, (i) => satellite(i % 3 ? String(i * 5).padStart(2, '0') : '')),
            1.4
          ),
          counter(4.6, 270, 5.9, 'dayangle', ['24', '6', '12', '18'], 24, '24 H'),
          counter(4.6, 90, 5.9, 'minutes', ['60', '10', '20', '30', '40', '50'], 30, 'MIN'),
          counter(4.6, 180, 5.9, 'seconds', ['60', '10', '20', '30', '40', '50'], 30, 'SEC'),
          label(6, 0, 2.9, 'tp-badge', '<i></i><i></i><i></i>'),
          label(4.6, 0, 6, 'tp-mark', 'CORSA'),
          label(3.65, 0, 4, 'tp-place', 'MILAN'),
          hand('hours', 5.95, 0.65),
          hand('minutes', 8.65, 0.65),
          hand('seconds', 9.6, 2.9),
          hub(1.05),
          lane(9.95, 'tp-crystal'),
        ].join('')
      );
    },
  };
  /* demo: end */
  /* demo: aurea */
  const roman = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  pieces[9] = {
    source: 'timepieces',
    slug: 'aurea',
    name: 'Áurea',
    city: 'Geneva',
    zone: 'Europe/Zurich',
    bg: 'radial-gradient(ellipse at 49% 38%, #514136, #2e231f 65%, #211a19)',
    description:
      'This Art Deco dial pairs champagne guilloché with Roman numerals and blued hands with open tips.',
    render() {
      return dial(
        'tp-deco',
        [
          lane(11.8, 'tp-case'),
          lane(11.55, 'tp-reed'),
          lane(11.25, 'tp-step'),
          lane(10.75, 'tp-edging'),
          lane(10.5, 'tp-enamel'),
          lane(10.2, 'tp-rail'),
          lane(9.55, 'tp-rail'),
          marks(9.9, 60, 0.65, 'tp-chapter'),
          lane(
            9.9,
            'tp-diamonds',
            series(12, () => satellite('', 'spin-lock')),
            0.67
          ),
          lane(8.15, 'tp-roman', roman.map((x) => satellite(x, 'spin-lock', 'flip')).join(''), 4),
          lane(6.9, 'tp-braid'),
          lane(6.7, 'tp-center'),
          lane(
            4.4,
            'tp-petals',
            series(42, () => satellite()),
            4.4
          ),
          lane(
            4.4,
            'tp-petals from-4',
            series(42, () => satellite()),
            4
          ),
          lane(5.4, 'tp-silk'),
          marks(4.85, 9, 0.81, 'tp-crest range-46 from-337 fit-range'),
          label(3.3, 0, 6, 'tp-mark', 'ÁUREA'),
          label(2.3, 0, 4, 'tp-place', 'GENEVA'),
          counter(3.9, 180, 5.45, 'seconds', ['60', '15', '30', '45'], 60),
          hand('hours', 6.8, 0.6),
          hand('minutes', 9.95, 0.65),
          hub(0.98),
          lane(10.55, 'tp-crystal'),
        ].join('')
      );
    },
  };
  /* demo: end */
})();
