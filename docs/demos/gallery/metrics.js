(() => {
  'use strict';

  function updateActivity(root, index = 0) {
    // Each day has three ring values, a pulse, a step count and a distance in km.
    const [values, bpm, steps, km] = [
      [[518, 32, 7], 76, 8426, 6.4],
      [[374, 24, 10], 71, 6223, 4.7],
      [[441, 40, 8], 80, 7485, 5.7],
    ][index];

    const rings = root.querySelectorAll('.bigbang:first-child o-progress');
    const shadows = root.querySelectorAll('[data-mp-tint] o-progress');
    root.querySelectorAll('.mp-metric').forEach((row, i) => {
      const goal = rings[i].getAttribute('max');
      rings[i].setAttribute('value', values[i]);
      shadows[i].setAttribute('max', goal);
      shadows[i].setAttribute('value', values[i]);
      const amount = row.querySelector('.mp-amount b');
      amount.textContent = values[i];
      amount.nextSibling.data = amount.nextSibling.data.replace(/\d+/, goal);
      row.querySelector('.mp-ratio').textContent = Math.round((values[i] / goal) * 100) + '%';
    });

    root.querySelector('.mp-pulse b').textContent = bpm;
    root.querySelector('.mp-foot span:first-child b').textContent = steps.toLocaleString('en-US');
    root.querySelector('.mp-foot span:last-child b').textContent = km.toLocaleString('en-US');
    root.querySelector('.mp-stack').setAttribute('aria-label', `Activity goals. Average heart rate of ${bpm} beats per minute`);
  }

  pieces[10] = {
    name: 'Activity',
    source: 'metrics',
    slug: 'activity',
    category: 'Wellness',
    bg: 'radial-gradient(ellipse at 20% 65%, #24232e 0%, transparent 58%),linear-gradient(118deg,#1c1e25,#131419)',
    description:
      'The rings track three daily goals. The center shows average heart rate, with steps and distance on the right.',
    periods: ['Today', 'Yesterday', '2 days ago'],
    update: updateActivity,
  };

  function updateSleep(root, index = 0) {
    // Each [stage, minutes] pair uses the legend order: awake, REM, light, deep.
    const [start, score, quality, sequence] = [
      [23 * 60 + 12, 92, 'Excellent', [
        [0, 9], [2, 30], [3, 48], [2, 25], [1, 18], [2, 32], [3, 36], [2, 36], [1, 24], [2, 27],
        [0, 4], [2, 14], [3, 20], [2, 39], [1, 32], [2, 43], [1, 28], [2, 10], [0, 5],
      ]],
      [24 * 60 + 5, 78, 'Good', [
        [0, 14], [2, 45], [3, 29], [2, 19], [1, 16], [2, 33], [0, 5], [2, 16], [3, 31],
        [2, 44], [1, 28], [2, 42], [0, 9], [2, 26], [1, 38], [2, 16], [0, 8],
      ]],
      [22 * 60 + 50, 87, 'Very good', [
        [0, 7], [2, 38], [3, 31], [2, 41], [1, 13], [2, 30], [3, 35], [2, 18], [1, 42], [2, 30],
        [0, 9], [2, 22], [3, 19], [2, 40], [1, 25], [2, 37], [1, 24], [2, 28], [0, 6],
      ]],
    ][index];
    const duration = (m) =>
      [m >= 60 ? Math.floor(m / 60) + ' h' : '', m % 60 ? (m % 60) + ' min' : ''].filter(Boolean).join(' ');
    const clock = (minutes) =>
      [Math.floor(minutes / 60) % 24, minutes % 60].map((n) => String(n).padStart(2, '0')).join(':');

    // Keep the first arc as the track and one colored arc per stage in the timeline.
    const rows = root.querySelectorAll('.mp-phase');
    const totals = Array(rows.length).fill(0);
    const timeline = root.querySelector('.orbit-10');
    const arcs = timeline.children;
    const indent = arcs[1].previousSibling;
    const spacing = indent.nodeType === 3 ? indent.data : '';
    while (arcs.length > sequence.length + 1) {
      const last = timeline.lastElementChild;
      if (last.previousSibling.nodeType === 3) last.previousSibling.remove();
      last.remove();
    }
    while (arcs.length < sequence.length + 1) {
      timeline.lastElementChild.after(spacing, arcs[1].cloneNode());
    }

    let span = 0;
    sequence.forEach(([stage, minutes], i) => {
      const arc = arcs[i + 1];
      arc.setAttribute('start', span);
      arc.setAttribute('value', minutes);
      arc.style.setProperty('--o-size-ratio', [1.3, 2, 2.7, 3.6][stage]);
      arc.style.setProperty('--o-fill', rows[stage].style.getPropertyValue('--mp-color'));
      totals[stage] += minutes;
      span += minutes;
    });
    timeline.style.setProperty('--o-max', span);
    arcs[0].setAttribute('value', span);
    root.querySelector('.orbit-12').style.setProperty('--o-max', span);

    // Round to exactly 100% by awarding leftover points to the largest fractions.
    const shares = totals.map((minutes) => (100 * minutes) / span);
    const percent = shares.map(Math.floor);
    const remaining = 100 - percent.reduce((a, b) => a + b);
    shares
      .map((value, i) => [i, value % 1])
      .sort((a, b) => b[1] - a[1])
      .slice(0, remaining)
      .forEach(([i]) => percent[i]++);
    rows.forEach((row, i) => {
      row.querySelector('.mp-key + span').textContent = duration(totals[i]);
      row.querySelector('.mp-frac').textContent = percent[i] + '%';
    });

    const asleep = span - totals[0];
    const total = root.querySelector('.mp-night strong');
    total.firstChild.data = Math.floor(asleep / 60);
    total.firstElementChild.nextSibling.data = asleep % 60;
    root.querySelector('.mp-score b').textContent = score;
    root.querySelector('.mp-score span').textContent = quality;
    root.querySelector('.mp-times span:first-child').lastChild.data = clock(start);
    root.querySelector('.mp-times span:last-child').lastChild.data = clock(start + span);
    root.querySelector('.bigbang').setAttribute(
      'aria-label',
      `In bed from ${clock(start)} to ${clock(start + span)}. Time asleep, ${duration(asleep)}`
    );
  }

  function setupSleep(root) {
    // Every fifth tick extends farther out from the scale.
    root.querySelectorAll('.orbit-12 .vector').forEach((tick, i) => {
      tick.style.setProperty('--o-size-ratio', i % 5 === 0 ? 0.72 : 0.33);
    });
  }

  pieces[13] = {
    name: 'Sleep',
    source: 'metrics',
    slug: 'sleep',
    category: 'Wellness',
    bg: 'radial-gradient(ellipse at 72% 65%,#423267a3,transparent 54%),linear-gradient(148deg,#232037,#18172c 80%,#211f36)',
    description:
      'Read the sleep stages clockwise, from bedtime to waking. The selected date is the day you woke up.',
    periods: ['Today', 'Yesterday', '2 days ago'],
    update: updateSleep,
    setup: setupSleep,
  };

  function updatePortfolio(root, index = 0) {
    // Closing balance, allocation percentages and monthly returns in legend order.
    const [total, shares, changes] = [
      [48500, [46, 26, 17, 11], [8.8, 2.4, -1.2, 0]],
      [46500, [46, 22, 14, 18], [-2.1, 0.8, 1.2, 0]],
      [46800, [39, 29, 13, 19], [4.1, -1.2, 2.3, 0]],
    ][index];
    const number = (n) => n.toLocaleString('en-US');
    const pct = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(1) + '%';
    const amounts = shares.map((p) => (total * p) / 100);
    const base = amounts.reduce((sum, value, i) => sum + value / (1 + changes[i] / 100), 0);
    const delta = total - base;
    const totalChange = (100 * delta) / base;

    const rows = root.querySelectorAll('.mp-invest:not(.mp-head)');
    const labels = [];
    let start = 0;
    root.querySelectorAll('o-arc').forEach((arc, i) => {
      // Each percentage point spans 3.6 degrees. Center the label over its share.
      const share = shares[i];
      const midpoint = Math.round((start + share / 2) * 3.6);
      const marker = arc.nextElementSibling;
      arc.setAttribute('value', share);
      marker.className = 'satellite angle-' + midpoint;
      marker.querySelector('.capsule').textContent = share + '%';
      start += share;

      const row = rows[i];
      const label = row.querySelector('.mp-key');
      const change = row.querySelector('.mp-yield');
      label.nextElementSibling.textContent = number(amounts[i]);
      change.textContent = pct(changes[i]);
      change.classList.toggle('mp-down', changes[i] < 0);
      change.classList.toggle('mp-flat', changes[i] === 0);
      labels.push(`${label.textContent} ${share}%`);
    });

    const change = root.querySelector('.mp-change');
    change.lastChild.data = pct(totalChange);
    change.classList.toggle('mp-down', delta < 0);
    change.querySelector('path').setAttribute('d', delta > 0 ? 'M4 20 20 4M6 4h14v14' : 'M4 4 20 20M6 20h14V6');
    root.querySelector('.mp-total b').textContent = number(total);
    root.querySelector('.mp-profit span').textContent = delta > 0 ? 'Net gain' : 'Net loss';
    const profit = root.querySelector('.mp-profit b');
    profit.classList.toggle('mp-down', delta < 0);
    profit.textContent = (delta > 0 ? '+$' : '−$') + number(Math.abs(Math.round(delta)));
    root.querySelector('.bigbang').setAttribute(
      'aria-label',
      `Total balance, ${number(total)} dollars. Return ${pct(totalChange)}. ${labels.join(', ')}`
    );
  }

  function setupPortfolio(root) {
    // Use the current arc values so editing the HTML or tick count also changes the scale.
    const ticks = root.querySelectorAll('.orbit-12 .vector');
    const arcs = Array.from(root.querySelectorAll('.orbit-9 o-arc'));
    const values = arcs.map((arc) => Math.max(0, Number(arc.getAttribute('value')) || 0));
    const total = values.reduce((sum, value) => sum + value, 0);
    let cumulative = 0;
    let tick = 0;
    arcs.forEach((arc, i) => {
      cumulative += values[i];
      const end = total ? Math.round((cumulative / total) * ticks.length) : 0;
      const color = arc.style.getPropertyValue('--o-fill');
      while (tick < end) ticks[tick++].style.background = color;
    });
  }

  pieces[16] = {
    name: 'Portfolio',
    source: 'metrics',
    slug: 'portfolio',
    category: 'Finance',
    bg: 'radial-gradient(ellipse at 18% 60%,#26352f 0%,transparent 64%),linear-gradient(120deg,#19211f,#131917)',
    description:
      'The chart shows how the portfolio is split across assets. The monthly return compares the closing balance with the opening balance.',
    periods: ['March', 'February', 'January'],
    update: updatePortfolio,
    setup: setupPortfolio,
  };
})();
