/** Measure a client point from the element's center, clockwise from twelve o'clock. */
export function pointer(element, event) {
  const box = element.getBoundingClientRect();
  const x = event.clientX - (box.left + box.width / 2);
  const y = event.clientY - (box.top + box.height / 2);
  const radius = Math.hypot(x, y);
  const angle = radius === 0 ? 0 : (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
  return { angle, radius, x, y };
}

/** Shortest turn in degrees, in [-180, 180). */
export function angleDelta(from, to) {
  // Take the remainder first so even a large negative turn wraps correctly.
  return ((to - from) % 360 + 540) % 360 - 180;
}

/** Stay on the same continuous scale as from, even when crossing zero. */
export function lerpAngle(from, to, t) {
  return from + angleDelta(from, to) * t;
}
