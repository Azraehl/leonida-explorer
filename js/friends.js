// Progress cards: your own stats plus the cards friends send you by link.
// Completion %, criminal status, relationship status and cash are typed in by each
// player (the map can't read the game); map contribution and secrets found are
// counted from that player's pins when the card is shared.

// Fixed choices, lowest to highest. Edit the labels here; keep the keys stable,
// because they travel in shared links and backups.
export const CRIMINAL = [
  ['professional', 'Professional'],
  ['hardened', 'Hardened'],
  ['violent', 'Violent'],
  ['psycho', 'Psycho'],
  ['irredeemable', 'Irredeemable'],
];
export const RELATIONSHIP = [
  ['empty', 'Running on Empty'],
  ['partners', 'Partners in Crime'],
  ['crazy', 'Crazy in Love'],
  ['hot', 'Hot together'],
];

const keysOf = (list) => list.map(([k]) => k);
export const labelOf = (list, key) => list.find(([k]) => k === key)?.[1] ?? list[0][1];

const NAME_MAX = 30;
const VEHICLE_MAX = 40;
const CASH_MAX = 1e12;
const newId = () => globalThis.crypto?.randomUUID?.()
  ?? `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const num = (v, min, max, digits = 0) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  const f = 10 ** digits;
  return Math.min(max, Math.max(min, Math.round(n * f) / f));
};
const choice = (list, v) => (keysOf(list).includes(v) ? v : list[0][0]);
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const iso = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null);

/** The player's own card fields (stored with the map; never contains pins). */
export function normalizeProfile(p = {}) {
  return {
    id: typeof p.id === 'string' && p.id ? p.id.slice(0, 64) : newId(),
    name: text(p.name, NAME_MAX),
    completion: num(p.completion, 0, 100, 1),
    criminal: choice(CRIMINAL, p.criminal),
    relationship: choice(RELATIONSHIP, p.relationship),
    cash: num(p.cash, 0, CASH_MAX), // money on hand
    savings: num(p.savings, 0, CASH_MAX), // savings account
    favoriteVehicle: text(p.favoriteVehicle, VEHICLE_MAX), // typed in; suggestions come from cards you have
    updatedAt: iso(p.updatedAt),
  };
}

export const emptyProfile = () => normalizeProfile();

/** Counted from pins: pins you created, and pins you found or completed. */
export function pinStats(pins) {
  return {
    contribution: pins.filter((p) => p.origin === 'own').length,
    secretsFound: pins.filter((p) => p.status === 'found' || p.status === 'completed').length,
  };
}

/** What goes into a shared progress link. sharedAt makes a newer link win. */
export function toCard(profile, pins, now = new Date().toISOString()) {
  const { id, name, completion, criminal, relationship, cash, savings, favoriteVehicle } = profile;
  return { id, name, completion, criminal, relationship, cash, savings, favoriteVehicle, ...pinStats(pins), sharedAt: now };
}

/** A card from a link or backup, cleaned up. Throws when it isn't a usable card. */
export function fromCard(data) {
  if (!data || typeof data !== 'object' || typeof data.id !== 'string' || !data.id) throw new Error('Not a progress card');
  const p = normalizeProfile(data);
  if (!p.name) throw new Error('Card has no name');
  return {
    id: p.id,
    name: p.name,
    completion: p.completion,
    criminal: p.criminal,
    relationship: p.relationship,
    cash: p.cash,
    savings: p.savings,
    favoriteVehicle: p.favoriteVehicle,
    contribution: num(data.contribution, 0, 1e6),
    secretsFound: num(data.secretsFound, 0, 1e6),
    sharedAt: iso(data.sharedAt) ?? new Date(0).toISOString(),
  };
}

/** Add or update a friend by id; an older card never replaces a newer one. */
export function upsertFriend(friends, card) {
  const cur = friends.find((f) => f.id === card.id);
  if (!cur) return { friends: [...friends, card], result: 'added' };
  if (card.sharedAt < cur.sharedAt) return { friends, result: 'older' };
  return { friends: friends.map((f) => (f.id === card.id ? card : f)), result: 'updated' };
}

/** Vehicle names already used on your card and friends' cards, for the input's suggestions. */
export function vehicleSuggestions(profile, friends) {
  const seen = new Map();
  for (const v of [profile.favoriteVehicle, ...friends.map((f) => f.favoriteVehicle)]) {
    if (v && !seen.has(v.toLowerCase())) seen.set(v.toLowerCase(), v);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

/** Friends with the most progress first. */
export const byProgress = (a, b) => b.completion - a.completion || b.secretsFound - a.secretsFound || a.name.localeCompare(b.name);

export const formatCash = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

/** "today", "yesterday", "3 days ago", or a date for older cards. */
export function ago(isoDate, now = new Date()) {
  const day = (d) => Math.floor(new Date(d).setHours(0, 0, 0, 0) / 86400000);
  const days = day(now) - day(isoDate);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(isoDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
