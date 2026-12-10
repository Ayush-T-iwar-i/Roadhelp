import test from 'node:test';
import assert from 'node:assert/strict';
import { clampRadiusKm, isValidCoord, roundCoord } from './geo.js';
test('radius clamps to 2-5 km, default 2', () => {
  assert.equal(clampRadiusKm(undefined), 2); assert.equal(clampRadiusKm(1), 2);
  assert.equal(clampRadiusKm(3.5), 3.5); assert.equal(clampRadiusKm(50), 5);
});
test('coordinate validation', () => { assert.ok(isValidCoord(26.9, 75.8)); assert.ok(!isValidCoord(91, 0)); assert.ok(!isValidCoord(NaN, 0)); });
test('public coordinates are rounded', () => assert.equal(roundCoord(26.912345), 26.912));
