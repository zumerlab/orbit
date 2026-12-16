(() => {
  pieces[0] = {
    source: 'atelier',
    slug: 'meridiano',
    name: 'Meridiano',
    city: 'Zurich',
    zone: 'Europe/Zurich',
    bg: 'radial-gradient(ellipse at 48% 37%,#303033,#1c1d20 65%,#191a1d)',
    description:
      'A porcelain dial, black ink markers and a red disc on the seconds hand recall the station clocks of Switzerland.',
  };

  // Keep the same sky in the thumbnail, editor and full-size dial.
  function setupSelene(root) {
    let seed = 719;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const star of root.querySelectorAll('.ax-sky > .satellite')) {
      const size = 0.17 + random() ** 3 * 0.48;
      star.classList.add('angle-' + Math.floor(random() * 360));
      star.style.setProperty('--o-alignment', random() * 3.9 + 'cqw');
      star.style.opacity = 0.3 + random() * 0.7;
      star.style.setProperty('--star', size + 'cqw');
    }
  }

  pieces[1] = {
    source: 'atelier',
    slug: 'selene',
    name: 'Selene',
    city: 'Tokyo',
    zone: 'Asia/Tokyo',
    bg: 'radial-gradient(ellipse at 51% 37%,#283450,#1b1f2c 60%,#191b22)',
    description:
      'Faceted hands sweep across a golden moon and a field of stars. The small seconds hand below completes one turn each minute.',
    setup: setupSelene,
  };

  pieces[2] = {
    source: 'atelier',
    slug: 'vector',
    name: 'Vector',
    city: 'New York',
    zone: 'America/New_York',
    bg: 'radial-gradient(ellipse at 49% 38%,#323438,#202124 57%,#1a1b1e)',
    description:
      'Inspired by cockpit instruments, this dial pairs luminous markers and an outer minute scale with side-by-side day and date windows.',
  };

  pieces[3] = {
    source: 'atelier',
    slug: 'bauhaus',
    name: 'Bauhaus',
    city: 'Buenos Aires',
    zone: 'America/Argentina/Buenos_Aires',
    bg: 'radial-gradient(ellipse at 49% 34%,#482d25,#271f1e 61%,#211d1e)',
    description:
      'A vermilion enamel case frames an orange dial with geometric numerals, an open counterweight on the seconds hand and a round date window.',
  };
})();
