// The same movement drives the gallery, the editor and the copied page.
function updateClock(root, timeZone, now, short = false, tickDisplay) {
  const two = (value) => String(value).padStart(2, '0');
  const local = readClock(timeZone, now);
  const { hour, minute, second } = local;
  const minutes = minute + second / 60;
  const hours = hour + minutes / 60;

  // Each hand has its own lane. The 24-hour subdial runs at half speed.
  const angles = { hours: hours * 30, minutes: minutes * 6, seconds: second * 6, dayangle: hours * 15 };
  for (const hand of root.querySelectorAll('[data-hand]')) {
    const unit = hand.dataset.hand;
    hand.style.setProperty('--' + unit, angles[unit] + 'deg');
  }

  const suffix = short ? (hour < 12 ? 'AM' : 'PM') : '';
  const main = two(short ? hour % 12 || 12 : hour) + ':' + two(minute);
  const display = { ...local, main, suffix, flag: suffix || '24H', secs: ':' + two(second) };
  for (const node of root.querySelectorAll('[data-clock]:not([data-clock="city"])')) {
    const value = display[node.dataset.clock];
    if (node.textContent !== value) node.textContent = value;
  }
  tickDisplay?.(root, { ...local, short });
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
