// The same movement drives the gallery, the editor and the copied page.
function updateClock(root, model, timeZone, now, short = false) {
  const two = (value) => String(value).padStart(2, '0');
  const local = readClock(timeZone, now);
  const { hour, minute, second } = local;
  const minutes = minute + second / 60;
  const hours = hour + minutes / 60;

  // Rotate only the hand lanes. The other lanes stay still.
  const rotate = (selector, key, value) => {
    for (const hand of root.querySelectorAll(selector)) {
      hand.style.setProperty('--' + key, value + 'deg');
    }
  };
  rotate('.ax-hh,.md-sol .md-hour,.tp-hours', 'hours', hours * 30);
  rotate('.ax-mm,.md-sol .md-minute,.tp-minutes', 'minutes', minutes * 6);
  rotate('.ax-ss,.ax-sub-seconds,.md-sol .md-second,.tp-seconds', 'seconds', second * 6);
  rotate('.tp-dayangle', 'dayangle', hours * 15);

  const suffix = short ? (hour < 12 ? 'AM' : 'PM') : '';
  const main = two(short ? hour % 12 || 12 : hour) + ':' + two(minute);
  const display = { ...local, main, suffix, flag: suffix || '24H', secs: ':' + two(second) };
  for (const node of root.querySelectorAll('[data-clock]:not([data-clock="city"])')) {
    const value = display[node.dataset.clock];
    if (node.textContent !== value) node.textContent = value;
  }
  model.tick?.(root, { ...local, short });
}

const formatters = new Map();
function readClock(timeZone, now) {
  if (!formatters.has(timeZone)) {
    formatters.set(
      timeZone,
      new Intl.DateTimeFormat('en-GB', {
        timeZone,
        hourCycle: 'h23',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        weekday: 'short',
        day: '2-digit',
        month: 'short',
      })
    );
  }
  const parts = formatters.get(timeZone).formatToParts(now);
  const t = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    hour: +t.hour,
    minute: +t.minute,
    second: +t.second,
    sec: t.second,
    date: t.day,
    day: t.weekday.toUpperCase(),
    month: t.month.slice(0, 3).toUpperCase(),
  };
}
