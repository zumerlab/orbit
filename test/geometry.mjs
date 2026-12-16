import assert from 'node:assert/strict';
import { Orbit } from '../dist/orbit.mjs';

// A non-square box with a fractional center in viewport coordinates.
const box = { getBoundingClientRect: () => ({ left: 14, top: -20, width: 121, height: 80 }) };
const point = (clientX, clientY) => Orbit.pointer(box, { clientX, clientY });

assert.deepEqual(point(74.5, 20), { angle: 0, radius: 0, x: 0, y: 0 });
assert.deepEqual(point(74.5, 0), { angle: 0, radius: 20, x: 0, y: -20 });
assert.deepEqual(point(77.5, 20), { angle: 90, radius: 3, x: 3, y: 0 });
assert.deepEqual(point(74.5, 22), { angle: 180, radius: 2, x: 0, y: 2 });
assert.deepEqual(point(4.5, 20), { angle: 270, radius: 70, x: -70, y: 0 });
assert.equal(point(71.5, 16).radius, 5, 'radius is measured in CSS pixels');
assert.equal(point(72.5, 18).angle, 315, 'northwest is clockwise from north');

assert.equal(Orbit.angleDelta(350, 10), 20);
assert.equal(Orbit.angleDelta(10, 350), -20);
assert.equal(Orbit.angleDelta(1080.25, -720.5), -0.75, 'multiple turns and fractions');
assert.equal(Orbit.angleDelta(360, 0), 0);
assert.equal(Orbit.angleDelta(0, 180), -180, 'half-turns go counterclockwise');
assert.equal(Orbit.angleDelta(180, 0), -180);

assert.equal(Orbit.lerpAngle(350, 10, 0), 350);
assert.equal(Orbit.lerpAngle(350, 10, 0.5), 360, 'cross north without jumping to zero');
assert.equal(Orbit.lerpAngle(350, 10, 1), 370, 'keep the unwrapped endpoint');
assert.equal(Orbit.lerpAngle(10, 350, 0.75), -5);
assert.equal(Orbit.lerpAngle(720, 30, 0.5), 735, 'keep the starting turn');

console.log('Geometry passed: pointer coordinates, shortest turns and interpolation.');
