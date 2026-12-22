import { warnOnce } from './orbit-dom.js';
import { syncControls } from './orbit-controls.js';
import { cssNumber } from './orbit-layout.js';
import { isPainted } from './orbit-render.js';
import { travel, travels } from './orbit-travel.js';

const TIMED = '[o-period], [o-sync]';
const ANGLE = '--o-layout-time';
const PROGRESS = '--o-layout-progress';
function clearClock(ring) {
  ring.style.removeProperty(ANGLE);
  ring.style.removeProperty(PROGRESS);
  ring.style.removeProperty('--o-layout-duration-time');
}
const units = { ms: .001, s: 1, m: 60, h: 3600 };

function invalid(ring, name, expected, fallback) {
  warnOnce(ring, name, `${name}="${ring.getAttribute(name)}" needs ${expected}.`);
  return fallback;
}

function numeric(ring, name, fallback) {
  if (!ring.hasAttribute(name)) return fallback;
  const raw = ring.getAttribute(name).trim();
  const parts = name === 'o-ratio' ? raw.split('/') : [raw];
  const value = Number(parts[0]) / Number(parts[1] ?? 1);
  if (parts.length <= 2 && parts[0].trim() && Number.isFinite(value)) return value;
  return invalid(ring, name, 'a finite number', fallback);
}

function period(ring) {
  const raw = ring.getAttribute('o-period').trim();
  const match = raw.match(/^(\d+\.?\d*|\.\d+)\s*(ms|s|m|h)?$/);
  const seconds = match && Number(match[1]) * units[match[2] || 's'];
  if (seconds > 0 && Number.isFinite(seconds) && Number.isFinite(360 / seconds)) return seconds;
  return invalid(ring, 'o-period', 'a positive duration such as 60s', 0);
}

// Re-read only changed lanes. Preserve the distance already traveled when a
// control changes the rate, reverses a ring or stops it halfway through a turn.
function configure(track) {
  const { ring } = track;
  const phase = ring.getAttribute('o-phase');
  track.phase = phase === null ? 0 : cssNumber(ring, phase, NaN, 'angle');
  if (!Number.isFinite(track.phase)) track.phase = invalid(ring, 'o-phase', 'an angle such as 30deg', 0);
  const direction = ring.getAttribute('o-direction')?.trim().toLowerCase() ?? 'cw';
  track.sign = direction === 'ccw' ? -1 : direction === 'cw' ? 1 : invalid(ring, 'o-direction', 'cw or ccw', 1);
  track.paused = ring.hasAttribute('o-paused') && !/^(false|0)$/i.test(ring.getAttribute('o-paused').trim());
  track.sync = ring.getAttribute('o-sync')?.trim().replace(/^#/, '');
  track.ratio = numeric(ring, 'o-ratio', 1);
  track.period = track.sync === undefined ? period(ring) : 0;
  const cue = ring.getAttribute('o-progress');
  if (track.period && (track.seek || cue !== track.cue)) {
    if (track.seek || cue !== null || track.cue != null) {
      const p = Math.min(1, Math.max(0, numeric(ring, 'o-progress', 0)));
      track.travel = p * 360 - track.phase;
      track.endpoint = p === 1;
      track.painted = undefined;
    }
    track.cue = cue;
  }
  track.seek = false;
  const speed = numeric(ring, 'o-speed', 1);
  if (track.speed !== speed) track.velocity = speed;
  track.speed = speed;
  if (track.rewind) {
    // Back to the start: at its phase when no cue placed it, at its first speed.
    if (cue === null) {
      track.travel = 0;
      track.endpoint = false;
      track.painted = undefined;
    }
    track.velocity = speed;
    track.rewind = false;
  }
  track.acceleration = numeric(ring, 'o-acceleration', 0);
  // The lane keeps still and its marks go along it. A canvas takes them there by itself.
  const before = track.travels;
  track.travels = travels(ring);
  track.onCanvas = track.travels && isPainted(ring);
  // Its marks may be new, or start somewhere else.
  if (before || track.travels) track.painted = undefined;
}

// Resolve dependencies once per layout, including forward references. The
// frame loop only needs the resulting list, with every driver before its users.
function resolve(scope, time) {
  const order = [];
  const visiting = new Set();
  const visited = new Set();
  function visit(track) {
    if (visited.has(track)) return track.valid;
    if (visiting.has(track)) {
      warnOnce(track.ring, 'sync-loop', 'Circular o-sync references cannot drive a ring.');
      return false;
    }
    visiting.add(track);
    track.valid = !!track.period;
    if (track.sync !== undefined) {
      const target = time.tracks.get(scope.getElementById(track.sync));
      if (!target) invalid(track.ring, 'o-sync', 'the id of a timed ring in the same root');
      track.valid = !!target && visit(target);
      if (track.driver !== target) track.fresh = true;
      track.driver = target;
    } else track.driver = null;
    // Which way it goes, to leave a trail behind.
    track.way = track.sign * (track.ratio < 0 ? -1 : 1) * (track.driver?.way ?? (track.speed < 0 ? -1 : 1));
    visiting.delete(track);
    visited.add(track);
    const duration = track.driver ? track.driver.duration : track.period;
    if (track.duration !== duration || track.unwritten) {
      track.duration = duration;
      track.unwritten = false;
      track.ring.style.setProperty('--o-layout-duration-time', (duration || 0) + 's');
      track.painted = undefined;
    }
    order.push(track);
    return track.valid;
  }
  for (const track of time.tracks.values()) visit(track);
  time.order = order;
  time.moving = order.some(t => t.period && !t.paused && (t.velocity || t.acceleration));
}

function advance(state, paint = true) {
  const time = state.time;
  const now = state.view.performance.now();
  const dt = time.running ? (now - time.last) / 1000 : 0;
  time.last = now;
  let changed = false;
  for (const t of time.order) {
    if (!t.valid) t.travel = 0;
    else if (t.driver) {
      // Keep full turns here. A 1/12 follower must not jump back each minute.
      if (!t.paused || t.fresh) t.travel = t.driver.angle * t.ratio * t.sign;
    } else if (!t.paused && dt && (!time.motion.matches || t.manual)) {
      // Integrate constant acceleration analytically, irrespective of frame rate.
      t.travel += t.sign * 360 / t.period * dt * (t.velocity + .5 * t.acceleration * dt);
      t.velocity += t.acceleration * dt;
    }
    t.fresh = false;
    t.angle = t.phase + t.travel;
    if (!Number.isFinite(t.angle)) t.angle = 0;
    if (!paint || t.angle === t.painted || !t.ring.isConnected) continue;
    t.painted = t.angle;
    if (t.angle !== 360) t.endpoint = false;
    t.progress = t.endpoint ? 1 : ((t.angle % 360) + 360) % 360 / 360;
    if (!t.onCanvas) {
      t.ring.style.setProperty(ANGLE, t.angle + 'deg');
      t.ring.style.setProperty(PROGRESS, String(t.progress));
      if (t.travels) travel(state, t.ring, t.angle / 360);
    }
    if (state.scrubbers?.length) syncControls(state, false, t.ring, true);
    // Publish after the layout observer has resumed. A listener may seek
    // another lane or change this track's settings.
    if (t.ring.hasAttribute('o-progress')) {
      const progress = t.progress, duration = t.duration || 0;
      queueMicrotask(() => {
        if (!t.ring.isConnected || state.time?.tracks.get(t.ring) !== t) return;
        t.ring.dispatchEvent(new state.view.CustomEvent('o-tick', { detail: { progress, duration, seconds: progress * duration } }));
      });
    }
    changed = true;
  }
  return changed;
}

function schedule(state) {
  const time = state.time;
  time.running = time.moving && !state.doc.hidden &&
    (!time.motion.matches || time.order.some(t => t.manual && !t.paused && t.period && (t.velocity || t.acceleration)));
  if (time.running && !time.frame) time.frame = state.view.requestAnimationFrame(time.tick);
  if (!time.running && time.frame) {
    state.view.cancelAnimationFrame(time.frame);
    time.frame = 0;
  }
}

function createTime(state) {
  const motion = state.view.matchMedia('(prefers-reduced-motion: reduce)');
  const time = { tracks: new Map(), order: [], motion, frame: 0 };
  time.tick = () => {
    time.frame = 0;
    const changed = advance(state);
    schedule(state);
    if (changed) state.moved();
  };
  const resume = event => {
    if (event.type === 'change') for (const track of time.order) track.manual = false;
    const changed = advance(state);
    schedule(state);
    if (changed) state.moved();
  };
  state.doc.addEventListener('visibilitychange', resume);
  motion.addEventListener('change', resume);
  time.detach = () => {
    state.doc.removeEventListener('visibilitychange', resume);
    motion.removeEventListener('change', resume);
  };
  return time;
}

/** A lane lost what its clock wrote on it. The next batch writes it all again, where the clock is now. */
export function repaintTime(state, ring) {
  const track = state.time?.tracks.get(ring);
  if (!track) return;
  track.painted = undefined;
  track.unwritten = true;
}

export function disposeTime(state) {
  const time = state.time;
  if (!time) return;
  if (time.frame) state.view.cancelAnimationFrame(time.frame);
  time.detach();
  for (const ring of time.tracks.keys()) clearClock(ring);
  state.time = null;
}

/** Called after discovery and numbering, independently of SVG rendering. Did a clock move? */
export function updateTime(state, rings) {
  if (!state.time && !rings.some(ring => ring.matches(TIMED))) return;
  const time = state.time ||= createTime(state);
  advance(state, false);
  for (const ring of time.tracks.keys()) {
    if (state.rings.has(ring) && ring.matches(TIMED)) continue;
    time.tracks.delete(ring);
    clearClock(ring);
  }
  // A seek changes the clock only, so it need not renumber the scene.
  for (const track of time.tracks.values()) if (track.seek || track.rewind) configure(track);
  for (const ring of rings) {
    if (!ring.matches(TIMED)) continue;
    // The cue a lane is written with is part of its start, for o-reset.
    const track = time.tracks.get(ring) || { ring, travel: 0, fresh: true, origin: ring.getAttribute('o-progress') };
    configure(track);
    time.tracks.set(ring, track);
  }
  if (!time.tracks.size) return disposeTime(state);
  resolve(state.scope, time);
  const moved = advance(state);
  schedule(state);
  return moved;
}
