import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeProfile, emptyProfile, pinStats, toCard, fromCard, upsertFriend, byProgress,
  formatCash, ago, CRIMINAL, RELATIONSHIP, labelOf,
} from '../js/friends.js';
import { encodeCard, decodeCard, readCardFromHash, buildCardUrl } from '../js/share.js';

const pins = [
  { origin: 'own', status: 'none' },
  { origin: 'own', status: 'found' },
  { origin: 'received', status: 'completed' },
  { origin: 'received', status: 'none' },
];

test('a new profile has an id and safe defaults', () => {
  const p = emptyProfile();
  assert.ok(p.id);
  assert.deepEqual({ ...p, id: 'x' }, { id: 'x', name: '', completion: 0, criminal: 'professional', relationship: 'empty', cash: 0, savings: 0, favoriteVehicle: '', updatedAt: null });
});

test('profile values are clamped to the allowed range and choices', () => {
  const p = normalizeProfile({ id: 'a', name: '  Kim  ', completion: 140, criminal: 'nope', relationship: 'crazy', cash: -5, savings: 'lots' });
  assert.equal(p.name, 'Kim');
  assert.equal(p.completion, 100);
  assert.equal(p.criminal, 'professional');
  assert.equal(p.relationship, 'crazy');
  assert.equal(p.cash, 0);
  assert.equal(p.savings, 0);
  assert.equal(normalizeProfile({ completion: '62.46' }).completion, 62.5);
});

test('map contribution counts own pins, secrets found counts found and completed pins', () => {
  assert.deepEqual(pinStats(pins), { contribution: 2, secretsFound: 2 });
});

test('a card carries the stats but no pins, and survives a link round trip', async () => {
  const profile = normalizeProfile({ id: 'me', name: 'Kim', completion: 42, criminal: 'psycho', relationship: 'hot', cash: 125000, savings: 2500000, favoriteVehicle: '  Grotti Cheetah ' });
  const card = toCard(profile, pins, '2026-11-30T10:00:00.000Z');
  assert.equal(card.pins, undefined);
  assert.equal(card.savings, 2500000);
  assert.equal(card.favoriteVehicle, 'Grotti Cheetah');
  const back = fromCard(await decodeCard(await encodeCard(card)));
  assert.deepEqual(back, { ...card });
  assert.equal(readCardFromHash(buildCardUrl('https://x/', 'abc').slice('https://x/'.length)), 'abc');
  assert.equal(readCardFromHash('#share=abc'), null);
});

test('cards without an id or name are rejected', () => {
  assert.throws(() => fromCard(null));
  assert.throws(() => fromCard({ name: 'Kim' }));
  assert.throws(() => fromCard({ id: 'a', name: '   ' }));
});

test('a newer card updates a friend, an older one is ignored', () => {
  const a1 = fromCard({ id: 'a', name: 'Ana', completion: 10, sharedAt: '2026-11-01T00:00:00Z' });
  const a2 = { ...a1, completion: 20, sharedAt: '2026-11-02T00:00:00Z' };
  let r = upsertFriend([], a1);
  assert.equal(r.result, 'added');
  r = upsertFriend(r.friends, a2);
  assert.equal(r.result, 'updated');
  assert.equal(r.friends[0].completion, 20);
  r = upsertFriend(r.friends, a1);
  assert.equal(r.result, 'older');
  assert.equal(r.friends[0].completion, 20);
});

test('friends sort by completion, then secrets found', () => {
  const f = (name, completion, secretsFound) => ({ name, completion, secretsFound });
  const sorted = [f('B', 10, 5), f('A', 50, 1), f('C', 10, 9)].sort(byProgress).map((x) => x.name);
  assert.deepEqual(sorted, ['A', 'C', 'B']);
});

test('display helpers', () => {
  assert.equal(formatCash(1234567.4), '$1,234,567');
  const now = new Date('2026-11-30T12:00:00');
  assert.equal(ago('2026-11-30T01:00:00', now), 'today');
  assert.equal(ago('2026-11-29T23:00:00', now), 'yesterday');
  assert.equal(ago('2026-11-25T12:00:00', now), '5 days ago');
  assert.equal(labelOf(CRIMINAL, 'irredeemable'), 'Irredeemable');
  assert.equal(labelOf(RELATIONSHIP, 'bogus'), 'Running on Empty');
});

test('vehicle suggestions come from your card and friends, without duplicates', async () => {
  const { vehicleSuggestions } = await import('../js/friends.js');
  const me = { favoriteVehicle: 'Pegassi Vitello' };
  const friends = [{ favoriteVehicle: 'pegassi vitello' }, { favoriteVehicle: 'Annis Elegy' }, { favoriteVehicle: '' }];
  assert.deepEqual(vehicleSuggestions(me, friends), ['Annis Elegy', 'Pegassi Vitello']);
});
