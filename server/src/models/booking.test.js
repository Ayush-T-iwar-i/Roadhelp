import test from 'node:test';
import assert from 'node:assert/strict';
import { canMove, statesBefore } from './Booking.js';
import { distanceKm } from '../utils/geo.js';
test('valid booking transitions', () => {
  assert.ok(canMove('pending', 'accepted')); assert.ok(canMove('accepted', 'on_the_way')); assert.ok(canMove('in_progress', 'completed'));
});
test('invalid transitions are blocked', () => {
  assert.ok(!canMove('pending', 'completed')); assert.ok(!canMove('completed', 'cancelled')); assert.ok(!canMove('rejected', 'accepted'));
});
test('accept is only possible from pending (duplicate acceptance prevented)', () => assert.deepEqual(statesBefore('accepted'), ['pending']));
test('haversine distance', () => { assert.ok(Math.abs(distanceKm(26.9124, 75.7873, 26.9124, 75.8073) - 2) < 0.1); });
