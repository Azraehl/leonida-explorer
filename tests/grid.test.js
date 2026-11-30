import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRID, columnLines, rowLines, cellAt, pickScaleStep } from '../js/grid.js';
import { METERS_PER_MILE } from '../js/config.js';

test('grid has 9 columns (1-9) and 13 rows (A-M) like the official map', () => {
  assert.equal(columnLines().length, 10);
  assert.equal(rowLines().length, 14);
  assert.deepEqual(GRID.columnLabels, ['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  assert.equal(GRID.rowLabels.join(''), 'ABCDEFGHIJKLM');
});

test('inner grid squares are exactly one map mile', () => {
  const xs = columnLines();
  const ys = rowLines();
  for (let i = 1; i < xs.length - 2; i++) assert.ok(Math.abs(xs[i + 1] - xs[i] - METERS_PER_MILE) < 1e-6);
  for (let i = 1; i < ys.length - 2; i++) assert.ok(Math.abs(ys[i] - ys[i + 1] - METERS_PER_MILE) < 1e-6);
  // Edge columns/rows are partial, as on the printed map.
  assert.ok(xs[1] - xs[0] < METERS_PER_MILE && ys[0] - ys[1] < METERS_PER_MILE);
  // On the PDF both partial edge columns are 358 px wide, so they must match here too.
  // This only holds when METERS_PER_MILE is the map's own mile.
  assert.ok(Math.abs((xs[1] - xs[0]) - (xs.at(-1) - xs.at(-2))) < 5);
});

test('lines run west to east and north to south, ending at the frame', () => {
  const xs = columnLines();
  const ys = rowLines();
  assert.equal(xs[0], GRID.west);
  assert.equal(xs.at(-1), GRID.east);
  assert.equal(ys[0], GRID.north);
  assert.equal(ys.at(-1), GRID.south);
  assert.ok(xs.every((x, i) => i === 0 || x > xs[i - 1]));
  assert.ok(ys.every((y, i) => i === 0 || y < ys[i - 1]));
});

test('cellAt names the square, row letter first (e.g. H6 = VCIA airport)', () => {
  assert.equal(cellAt(GRID.west + 1, GRID.north - 1), 'A1');
  assert.equal(cellAt(GRID.east - 1, GRID.south + 1), 'M9');
  // The "VCIA" airport label on the official map sits in square H5.
  assert.equal(cellAt(-2900, -700), 'H5');
  assert.equal(cellAt(GRID.west - 10, 0), null);
  assert.equal(cellAt(0, GRID.north + 10), null);
});

test('pickScaleStep picks the longest step that fits, never overflowing at deep zoom', () => {
  assert.equal(pickScaleStep(100, 150), 1);   // zoomed out: 1 mi = 100 px
  assert.equal(pickScaleStep(1000, 150), 0.1);
  assert.equal(pickScaleStep(12800, 150), 0.01); // max zoom: 0.01 mi = 128 px
  assert.equal(pickScaleStep(20, 150), 5);
});

test('the white border surrounds the frame on all sides', async () => {
  const { borderBox } = await import('../js/grid.js');
  const b = borderBox();
  assert.ok(b.west < GRID.west && b.east > GRID.east && b.north > GRID.north && b.south < GRID.south);
  assert.equal(GRID.west - b.west, GRID.border);
});

test('edge labels sit on the border, sticky ones stay on screen when it scrolls away', async () => {
  const { labelPosition } = await import('../js/grid.js');
  assert.equal(labelPosition(40, 14, 800, true), 40); // border visible: on the border
  assert.equal(labelPosition(-300, 14, 800, true), 14); // zoomed in: pinned to the screen edge
  assert.equal(labelPosition(-300, 14, 800, false), null); // non-sticky: hidden
  assert.equal(labelPosition(900, 14, 800, true), 800);
});
