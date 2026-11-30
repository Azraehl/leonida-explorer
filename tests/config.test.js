import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TILES, METERS_PER_MILE, milesToMeters, metersToMiles, formatMiles, DEFAULT_RADIUS } from '../js/config.js';

test('miles follow the official map scale bar (one grid square)', () => {
  assert.equal(milesToMeters(1), 1598);
  assert.equal(milesToMeters(0.5), 799);
  assert.equal(metersToMiles(METERS_PER_MILE * 2), 2);
});

test('default circles are 0.75 mi (vague) and 0.25 mi (spoiler 1)', () => {
  assert.equal(DEFAULT_RADIUS.area0, 1198);
  assert.equal(DEFAULT_RADIUS.area1, 399);
  assert.equal(formatMiles(metersToMiles(DEFAULT_RADIUS.area0)), '0.75 mi');
});

test('formatMiles rounds to two decimals', () => {
  assert.equal(formatMiles(0.75), '0.75 mi');
  assert.equal(formatMiles(1), '1 mi');
});

test('tile URL is pinned to one gtadb revision and uses the z,y,x naming', () => {
  assert.match(TILES.url, /\/rolux\/gtadb\.org\/[0-9a-f]{40}\//);
  assert.ok(TILES.url.endsWith('/{z}/{z},{y},{x}.jpg'));
  assert.ok(TILES.bounds.west < TILES.bounds.east && TILES.bounds.south < TILES.bounds.north);
});
