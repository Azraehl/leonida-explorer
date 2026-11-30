import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  offsetCircle, createPin, updatePin, maxLevel, effectiveLevel, viewOf,
  revealNext, setStatus, isVisible, isValidPinData, fromShared, normalizePin,
  toShareable, FILTER_KEYS, CATEGORIES, GROUPS, hasRing,
} from '../js/pin.js';
import { hasIcon } from '../js/icons.js';

const inside = (c, x, y) => Math.hypot(c.cx - x, c.cy - y) < c.r;
const base = {
  x: 1000, y: 2000, hint: 'Look up', category: 'weapon', locationType: 'Rooftop',
  title: 'Gold revolver', details: 'On the AC unit', howTo: 'Only at night', notes: 'secret note',
};

test('offsetCircle always contains the true spot', () => {
  for (let i = 0; i < 2000; i++) {
    assert.ok(inside(offsetCircle(500, 500, 100), 500, 500));
  }
});

test('offsetCircle is never centered on the true spot', () => {
  const c = offsetCircle(500, 500, 100, () => 0);
  assert.ok(Math.hypot(c.cx - 500, c.cy - 500) >= 19);
});

test('createPin builds an own pin with both circles around the spot', () => {
  const p = createPin({ ...base, r0: 400, r1: 100 });
  assert.equal(p.origin, 'own');
  assert.equal(typeof p.id, 'string');
  assert.equal(p.status, 'none');
  assert.equal(p.area0.r, 400);
  assert.equal(p.area1.r, 100);
  assert.ok(inside(p.area0, p.x, p.y));
  assert.ok(inside(p.area1, p.x, p.y));
  assert.equal(p.notes, 'secret note');
});

test('maxLevel is 2 without howTo and 3 with it', () => {
  assert.equal(maxLevel(createPin(base)), 3);
  assert.equal(maxLevel(createPin({ ...base, howTo: '   ' })), 2);
});

test('effectiveLevel follows origin, reveal, status and spoiler-safe mode', () => {
  const own = createPin(base);
  assert.equal(effectiveLevel(own), 3);
  assert.equal(effectiveLevel({ ...own, howTo: '' }), 2);
  assert.equal(effectiveLevel(own, { spoilerSafe: true }), 0);
  const rec = fromShared(toShareable(own));
  assert.equal(effectiveLevel(rec), 0);
  assert.equal(effectiveLevel({ ...rec, revealLevel: 1 }), 1);
  assert.equal(effectiveLevel({ ...rec, status: 'found' }), 2);
  assert.equal(effectiveLevel({ ...rec, status: 'completed' }), 3);
});

test('viewOf never exposes fields above the level', () => {
  const p = createPin(base);
  const v0 = viewOf(p, 0);
  for (const k of ['category', 'locationType', 'title', 'details', 'howTo', 'x', 'y', 'notes']) {
    assert.ok(!(k in v0), `level 0 leaked ${k}`);
  }
  assert.deepEqual(v0.area, p.area0);
  const v1 = viewOf(p, 1);
  assert.equal(v1.category, 'weapon');
  assert.deepEqual(v1.area, p.area1);
  assert.ok(!('title' in v1));
  assert.ok(!('x' in v1));
  const v2 = viewOf(p, 2);
  assert.equal(v2.title, 'Gold revolver');
  assert.equal(v2.x, 1000);
  assert.equal(v2.area, null);
  assert.ok(!('howTo' in v2));
  assert.equal(viewOf(p, 3).howTo, 'Only at night');
});

test('revealNext stops at maxLevel', () => {
  let r = fromShared(toShareable(createPin({ ...base, howTo: '' })));
  r = revealNext(revealNext(revealNext(r)));
  assert.equal(r.revealLevel, 2);
});

test('setStatus raises revealLevel so un-marking does not re-hide', () => {
  const r = fromShared(toShareable(createPin(base)));
  const found = setStatus(r, 'found');
  assert.equal(found.revealLevel, 2);
  assert.equal(effectiveLevel(setStatus(found, 'none')), 2);
  assert.equal(setStatus(r, 'completed').revealLevel, 3);
  assert.throws(() => setStatus(r, 'bogus'));
});

test('updatePin keeps circles for text edits and regenerates on move or resize', () => {
  const p = createPin(base);
  const t = updatePin(p, { title: 'New' });
  assert.equal(t.title, 'New');
  assert.deepEqual(t.area0, p.area0);
  const m = updatePin(p, { x: 3000, y: 100 });
  assert.ok(inside(m.area0, 3000, 100));
  assert.ok(inside(m.area1, 3000, 100));
  const rs = updatePin(p, { r0: 900 });
  assert.equal(rs.area0.r, 900);
  assert.deepEqual(rs.area1, p.area1);
});

test('createPin and updatePin keep circles passed in from the live preview', () => {
  const area0 = { cx: 1100, cy: 2050, r: 300 };
  const area1 = { cx: 1020, cy: 1990, r: 80 };
  const p = createPin({ ...base, area0, area1 });
  assert.deepEqual(p.area0, area0);
  assert.deepEqual(p.area1, area1);
  const moved0 = { cx: 1200, cy: 2000, r: 400 };
  const u = updatePin(p, { r0: 400, area0: moved0 });
  assert.deepEqual(u.area0, moved0);
  assert.deepEqual(u.area1, area1);
});

test('isVisible respects hidden categories, unknown and hideCompleted', () => {
  const s = { hideCompleted: false, hiddenCategories: [] };
  const p = createPin(base);
  assert.ok(isVisible(viewOf(p, 3), s));
  assert.ok(!isVisible(viewOf(p, 3), { ...s, hiddenCategories: [p.category] }));
  assert.ok(isVisible(viewOf(p, 0), { ...s, hiddenCategories: [p.category] }), 'vague pins count as unknown');
  assert.ok(!isVisible(viewOf(p, 0), { ...s, hiddenCategories: ['unknown'] }));
  assert.ok(!isVisible(viewOf({ ...p, status: 'completed' }, 3), { ...s, hideCompleted: true }));
});

test('every category has a label, a hex color, a known group and its own icon', () => {
  for (const [key, c] of Object.entries(CATEGORIES)) {
    assert.ok(c.label, key);
    assert.match(c.color, /^#[0-9a-f]{6}$/i, key);
    assert.ok(GROUPS.some((g) => g.key === c.group), `${key} group`);
    assert.ok(hasIcon(key), `${key} icon`);
  }
  assert.ok(hasIcon('unknown'));
  assert.deepEqual(FILTER_KEYS, [...Object.keys(CATEGORIES), 'unknown']);
});

test('the secrets asked for are all there, and older categories keep their keys', () => {
  for (const k of ['weapon', 'vehicle', 'meteorite', 'cards', 'magazine', 'doubloon', 'chest', 'shipwreck',
    'waink', 'meditation', 'fishing', 'stuntjump', 'basejump', 'knifeflight', 'underbridge', 'flamingo', 'yardsale',
    'event', 'collectible', 'easteregg', 'other', 'stash', 'targetdeck']) assert.ok(CATEGORIES[k], k);
  assert.equal(CATEGORIES.magazine.label, 'Books & magazines');
});

test('validation, fromShared and normalizePin', () => {
  const p = createPin(base);
  assert.ok(isValidPinData(p));
  assert.ok(!isValidPinData({ ...p, category: 'nope' }));
  assert.ok(!isValidPinData({ ...p, x: 'a' }));
  assert.ok(!isValidPinData(null));
  const r = fromShared(toShareable(p));
  assert.equal(r.origin, 'received');
  assert.equal(r.revealLevel, 0);
  assert.equal(r.notes, '');
  assert.equal(r.status, 'none');
  assert.throws(() => fromShared({ id: 'x' }));
  const n = normalizePin({ ...p, revealLevel: 9, status: 'weird', notes: 5 });
  assert.equal(n.revealLevel, 3);
  assert.equal(n.status, 'none');
  assert.equal(n.notes, '');
});

test('toShareable leaves out private fields', () => {
  const s = toShareable(createPin(base));
  for (const k of ['notes', 'status', 'revealLevel', 'origin']) assert.ok(!(k in s), k);
});

test('only Gold & treasure and Other categories use search rings', () => {
  for (const [k, c] of Object.entries(CATEGORIES)) {
    assert.equal(hasRing(k), c.group === 'loot' || c.group === 'misc', k);
  }
});

test('plain-marker pins show the exact spot, category and title from the start', () => {
  const p = fromShared(toShareable(createPin({ ...base, category: 'flamingo' })));
  const v = viewOf(p, 0);
  assert.equal(v.area, null);
  assert.equal(v.x, p.x);
  assert.equal(v.category, 'flamingo');
  assert.equal(v.title, p.title);
  assert.equal(v.level, 2);
  assert.equal(v.howTo, undefined, 'how to get it stays a spoiler');
});

test('ring pins still start vague', () => {
  const p = fromShared(toShareable(createPin({ ...base, category: 'chest' })));
  const v = viewOf(p, 0);
  assert.ok(v.area);
  assert.equal(v.x, undefined);
  assert.equal(v.category, undefined);
});

test('revealing a plain-marker pin goes straight to how to get it', () => {
  const p = fromShared(toShareable(createPin({ ...base, category: 'stuntjump', howTo: 'Hit it at full speed' })));
  assert.equal(viewOf(revealNext(p), revealNext(p).revealLevel).level, 3);
});

test('garages are plain markers: grey until owned, then green; ownership is never shared', async () => {
  const { setOwned, pinColor, NOT_OWNED_COLOR, isOwnable } = await import('../js/pin.js');
  const g = createPin({ ...base, category: 'garage' });
  assert.equal(hasRing('garage'), false);
  assert.ok(isOwnable('garage') && !isOwnable('chest'));
  assert.equal(g.owned, false);
  assert.equal(pinColor(viewOf(g, 3)), NOT_OWNED_COLOR);
  const owned = setOwned(g, true);
  assert.equal(pinColor(viewOf(owned, 3)), CATEGORIES.garage.color);
  assert.equal(normalizePin(owned).owned, true);
  assert.equal(toShareable(owned).owned, undefined);
  assert.equal(fromShared(toShareable(owned)).owned, false);
  assert.equal(pinColor(viewOf(createPin({ ...base, category: 'chest' }), 3)), CATEGORIES.chest.color);
});
