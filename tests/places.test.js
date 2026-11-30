import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, KINDS, labelSize, pdfToMeters } from '../js/places.js';
import { cellAt } from '../js/grid.js';

test('every place has a known kind and lies inside the map frame', () => {
  assert.ok(PLACES.length > 140);
  for (const p of PLACES) {
    assert.ok(KINDS[p.kind], p.name);
    assert.ok(cellAt(p.x, p.y), `${p.name} outside the frame`);
  }
});

test('the VCIA label lands in row H, on the 5|6 column line like the printed map', () => {
  const v = PLACES.find((p) => p.name === 'VCIA');
  assert.match(cellAt(v.x, v.y), /^H[56]$/);
});

test('multi-line names keep their line breaks', () => {
  assert.equal(PLACES.find((p) => p.name.startsWith('PORT')).name, 'PORT\nGELLHORN');
});

test('labels hide when too small and stop growing at their max', () => {
  assert.equal(labelSize('p', 0.05), 0);
  assert.equal(labelSize('c', 8), KINDS.c.max);
  const mid = labelSize('a', 0.1);
  assert.ok(mid >= KINDS.a.min && mid <= KINDS.a.max);
  assert.ok(Math.abs(pdfToMeters(0, 0).x + 11298.66) < 1e-6);
});

test('artwork sits inside the frame where the PDF has it', async () => {
  const { ART } = await import('../js/places.js');
  assert.equal(ART.length, 3);
  for (const a of ART) {
    assert.ok(a.west < a.east && a.south < a.north, a.src);
    assert.ok(cellAt(a.west, a.north) && cellAt(a.east, a.south), a.src);
  }
  const [key, seal, compass] = ART.map((a) => cellAt((a.west + a.east) / 2, (a.north + a.south) / 2));
  assert.match(key, /^[AB][12]$/); // top left
  assert.match(seal, /^L[78]$/); // bottom right
  assert.match(compass, /^[IJ]2$/); // left side, rows I-J
});
