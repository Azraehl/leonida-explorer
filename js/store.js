import { FILTER_KEYS, normalizePin, toShareable } from './pin.js';
import { normalizeProfile, emptyProfile, fromCard, upsertFriend } from './friends.js';

// v2: pin positions and radii are game meters on the gtadb tile map
// (v1 used pixels on the PDF image and is not compatible).
export const STORAGE_KEY = 'leonida-map/v2';
export const SCHEMA_VERSION = 2;

export function emptyState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    pins: [],
    profile: emptyProfile(), // your own progress card
    friends: [], // progress cards friends sent you
    // legendOpen: null until the user toggles it (then the screen size decides).
    settings: { spoilerSafeMode: false, hideCompleted: false, hiddenCategories: [], showGrid: true, showNames: true, showArt: true, legendOpen: null },
  };
}

function normalizeState(raw) {
  if (!raw || raw.schemaVersion !== SCHEMA_VERSION || !Array.isArray(raw.pins)) {
    throw new Error('Not a Leonida map backup (unknown format or version)');
  }
  const s = raw.settings ?? {};
  return {
    schemaVersion: SCHEMA_VERSION,
    pins: raw.pins.map(normalizePin),
    profile: normalizeProfile(raw.profile),
    friends: (Array.isArray(raw.friends) ? raw.friends : []).flatMap((f) => {
      try { return [fromCard(f)]; } catch { return []; }
    }),
    settings: {
      spoilerSafeMode: s.spoilerSafeMode === true,
      hideCompleted: s.hideCompleted === true,
      hiddenCategories: Array.isArray(s.hiddenCategories)
        ? s.hiddenCategories.filter((k) => FILTER_KEYS.includes(k))
        : [],
      showGrid: s.showGrid !== false,
      showNames: s.showNames !== false,
      showArt: s.showArt !== false,
      legendOpen: typeof s.legendOpen === 'boolean' ? s.legendOpen : null,
    },
  };
}

/** ok:false means storage is unavailable or holds unreadable data; the caller must not save over it. */
export function loadState(storage) {
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (!text) return { state: emptyState(), ok: true };
    return { state: normalizeState(JSON.parse(text)), ok: true };
  } catch {
    return { state: emptyState(), ok: false };
  }
}

export function saveState(storage, state) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function serializeBackup(state) {
  return JSON.stringify(state, null, 2);
}

export function parseBackup(text) {
  return normalizeState(JSON.parse(text));
}

/** Merge by id; the copy with the newer updatedAt wins, ties keep the existing copy. */
export function mergePins(existing, incoming) {
  const byId = new Map(existing.map((p) => [p.id, p]));
  let added = 0;
  let updated = 0;
  for (const p of incoming) {
    const cur = byId.get(p.id);
    if (!cur) { byId.set(p.id, p); added++; }
    else if ((p.updatedAt ?? '') > (cur.updatedAt ?? '')) { byId.set(p.id, p); updated++; }
  }
  return { pins: [...byId.values()], added, updated };
}

/**
 * Friends and profile from a backup: newer friend cards win; the incoming profile is
 * taken only when it was edited more recently (e.g. moving to a new device).
 */
export function mergeProgress(state, incoming) {
  let friends = state.friends;
  for (const f of incoming.friends) friends = upsertFriend(friends, f).friends;
  const newer = (incoming.profile.updatedAt ?? '') > (state.profile.updatedAt ?? '');
  return { friends, profile: newer ? incoming.profile : state.profile };
}

/** Add a pin received by link. Existing received copies get new content but keep status, notes and reveal level. */
export function applyReceived(pins, received) {
  const cur = pins.find((p) => p.id === received.id);
  if (!cur) return { pins: [...pins, received], result: 'added' };
  if (cur.origin === 'own') return { pins, result: 'own' };
  const merged = { ...cur, ...toShareable(received) };
  return { pins: pins.map((p) => (p.id === cur.id ? merged : p)), result: 'updated' };
}
