import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wheelZoomDelta, WHEEL } from '../js/wheel.js';

const ev = (deltaY, extra = {}) => ({ deltaY, deltaMode: 0, ctrlKey: false, ...extra });

test('scrolling up zooms in, down zooms out, proportional to finger distance', () => {
  assert.ok(wheelZoomDelta(ev(-100)) > 0);
  assert.ok(wheelZoomDelta(ev(100)) < 0);
  assert.ok(Math.abs(wheelZoomDelta(ev(-200)) - 2 * wheelZoomDelta(ev(-100))) < 1e-9);
});

test('even a tiny scroll moves the zoom (no dead zone)', () => {
  assert.ok(wheelZoomDelta(ev(-2)) > 0);
});

test('one trackpad swipe (~600 px) is a few zoom levels, one mouse notch about half a level', () => {
  // A trackpad sends a swipe as many small events.
  const swipe = Array.from({ length: 30 }, () => wheelZoomDelta(ev(-20))).reduce((a, b) => a + b);
  assert.ok(swipe > 2 && swipe < 4, `swipe gave ${swipe}`);
  const notch = wheelZoomDelta(ev(-1, { deltaMode: 1 })) * 3; // 3 lines per notch
  assert.ok(notch > 0.3 && notch < 0.8, `notch gave ${notch}`);
});

test('trackpad pinch (ctrlKey) is more sensitive than scrolling', () => {
  assert.ok(wheelZoomDelta(ev(-10, { ctrlKey: true })) > wheelZoomDelta(ev(-10)));
});

test('a single huge event is capped', () => {
  assert.equal(wheelZoomDelta(ev(-100000)), WHEEL.maxStep);
  assert.equal(wheelZoomDelta(ev(100000)), -WHEEL.maxStep);
});

test('easeZoom glides toward the goal and lands on it exactly', async () => {
  const { easeZoom } = await import('../js/wheel.js');
  let z = 2;
  const seen = [];
  for (let i = 0; i < 60 && z !== 5; i++) { z = easeZoom(z, 5); seen.push(z); }
  assert.equal(z, 5);
  assert.ok(seen.every((v, i) => i === 0 || v >= seen[i - 1]), 'never overshoots or goes back');
  assert.ok(seen.length > 5 && seen.length < 40, `took ${seen.length} frames`);
  assert.equal(easeZoom(3, 3), 3);
});
