import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY, emptyState, loadState, saveState, parseBackup, serializeBackup,
  mergePins, applyReceived,
} from '../js/store.js';
import { createPin, fromShared, toShareable, setStatus } from '../js/pin.js';

const fakeStorage = (initial = {}) => ({
  data: { ...initial },
  getItem(k) { return k in this.data ? this.data[k] : null; },
  setItem(k, v) { this.data[k] = String(v); },
});
const base = {
  x: 1, y: 2, hint: 'h', category: 'event', locationType: 'Pier',
  title: 'Boat race', details: 'd', howTo: '', notes: '',
};

test('empty storage loads an empty state', () => {
  const { state, ok } = loadState(fakeStorage());
  assert.equal(ok, true);
  assert.deepEqual(state.pins, []);
  assert.deepEqual(state.settings.hiddenCategories, []);
});

test('save then load round-trips', () => {
  const s = fakeStorage();
  const state = { ...emptyState(), pins: [createPin(base)] };
  assert.equal(saveState(s, state), true);
  assert.deepEqual(loadState(s).state, state);
});

test('corrupted or unavailable storage reports not ok', () => {
  assert.equal(loadState(fakeStorage({ [STORAGE_KEY]: '{bad' })).ok, false);
  assert.equal(loadState({ getItem() { throw new Error('denied'); } }).ok, false);
  assert.equal(loadState(null).ok, false);
  assert.equal(saveState({ setItem() { throw new Error('full'); } }, emptyState()), false);
});

test('parseBackup accepts own exports and rejects other files', () => {
  const state = { ...emptyState(), pins: [createPin(base)] };
  assert.deepEqual(parseBackup(serializeBackup(state)), state);
  assert.throws(() => parseBackup('hello'));
  assert.throws(() => parseBackup('{"schemaVersion":1,"pins":[]}'), 'v1 (PDF pixel coordinates) is rejected');
  assert.throws(() => parseBackup(JSON.stringify({ schemaVersion: 2, pins: [{ id: 'x' }] })));
});

test('grid is on by default, legend open state is unset until toggled', () => {
  assert.equal(emptyState().settings.showGrid, true);
  assert.equal(emptyState().settings.legendOpen, null);
  const old = { schemaVersion: 2, pins: [], settings: {} };
  assert.equal(parseBackup(JSON.stringify(old)).settings.showGrid, true);
  const off = { schemaVersion: 2, pins: [], settings: { showGrid: false, legendOpen: false } };
  assert.equal(parseBackup(JSON.stringify(off)).settings.showGrid, false);
  assert.equal(emptyState().settings.showNames, true);
  assert.equal(parseBackup(JSON.stringify({ ...off, settings: { showNames: false, showArt: false } })).settings.showNames, false);
  assert.equal(parseBackup(JSON.stringify(old)).settings.showArt, true);
  assert.equal(parseBackup(JSON.stringify(off)).settings.legendOpen, false);
});

test('parseBackup keeps valid hidden categories and drops unknown ones', () => {
  const raw = { ...emptyState(), settings: { hiddenCategories: ['weapon', 'unknown', 'bogus'] } };
  assert.deepEqual(parseBackup(JSON.stringify(raw)).settings.hiddenCategories, ['weapon', 'unknown']);
  // The old "shown categories" list is ignored, so categories added later are never hidden by it.
  const old = { ...emptyState(), settings: { categoryFilter: ['weapon'] } };
  assert.deepEqual(parseBackup(JSON.stringify(old)).settings.hiddenCategories, []);
});

test('mergePins adds new pins, newer copy wins, older is ignored', () => {
  const a = createPin(base, Math.random, '2026-01-01T00:00:00.000Z');
  const b = createPin(base, Math.random, '2026-01-01T00:00:00.000Z');
  const aNewer = { ...a, title: 'newer', updatedAt: '2026-02-01T00:00:00.000Z' };
  const bOlder = { ...b, title: 'older', updatedAt: '2025-12-01T00:00:00.000Z' };
  const c = createPin(base);
  const r = mergePins([a, b], [aNewer, bOlder, c]);
  assert.equal(r.added, 1);
  assert.equal(r.updated, 1);
  const byId = Object.fromEntries(r.pins.map((p) => [p.id, p]));
  assert.equal(byId[a.id].title, 'newer');
  assert.equal(byId[b.id].title, 'Boat race');
  assert.ok(byId[c.id]);
});

test('applyReceived adds, updates while keeping progress, and leaves own pins alone', () => {
  const own = createPin(base);
  const received = fromShared(toShareable(own));
  const added = applyReceived([], received);
  assert.equal(added.result, 'added');

  const progressed = { ...setStatus(received, 'found'), notes: 'mine' };
  const update = fromShared({ ...toShareable(own), title: 'Updated title' });
  const updated = applyReceived([progressed], update);
  assert.equal(updated.result, 'updated');
  assert.equal(updated.pins[0].title, 'Updated title');
  assert.equal(updated.pins[0].status, 'found');
  assert.equal(updated.pins[0].notes, 'mine');
  assert.equal(updated.pins[0].revealLevel, 2);

  const mine = applyReceived([own], received);
  assert.equal(mine.result, 'own');
  assert.equal(mine.pins[0], own);
});

test('profile and friends are saved, and old saves without them still load', async () => {
  const { mergeProgress } = await import('../js/store.js');
  const old = { schemaVersion: 2, pins: [], settings: {} };
  const s = parseBackup(JSON.stringify(old));
  assert.ok(s.profile.id);
  assert.deepEqual(s.friends, []);
  const withBad = { ...old, friends: [{ id: 'a', name: 'Ana', sharedAt: '2026-11-01T00:00:00Z' }, { nope: 1 }] };
  assert.equal(parseBackup(JSON.stringify(withBad)).friends.length, 1);

  const mine = { ...emptyState(), profile: { ...emptyState().profile, name: 'Me', updatedAt: '2026-11-02T00:00:00Z' } };
  const inc = parseBackup(JSON.stringify({ ...withBad, profile: { name: 'Old me', updatedAt: '2026-11-01T00:00:00Z' } }));
  const merged = mergeProgress(mine, inc);
  assert.equal(merged.profile.name, 'Me');
  assert.equal(merged.friends.length, 1);
});
