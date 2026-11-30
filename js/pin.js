import { DEFAULT_RADIUS } from './config.js';

// Colors from the GTA VI cover art palette (gold, violet, sunset orange, hot pink,
// Miami aqua). Categories of one kind share a color; the icon tells them apart.
const GOLD = '#f7b83a';
const VIOLET = '#a46cff';
const AQUA = '#36c9ff';

// ring: true → hint + search circles + spoiler levels. ring: false → a plain marker at
// the exact spot (only "how to get it" stays hidden).
export const GROUPS = [
  { key: 'loot', label: 'Gold & treasure', ring: true },
  { key: 'collect', label: 'Collectibles', ring: false },
  { key: 'spots', label: 'Places & wildlife', ring: false },
  { key: 'stunts', label: 'Stunts', ring: false },
  { key: 'property', label: 'Properties', ring: false },
  { key: 'misc', label: 'Other', ring: true },
];

// Keys are stored in pins and share links: never rename one, only add new ones.
export const CATEGORIES = {
  vehicle: { label: 'Standout vehicle', color: GOLD, group: 'loot' },
  weapon: { label: 'Unique weapon variant', color: GOLD, group: 'loot' },
  doubloon: { label: 'Gold doubloon', color: GOLD, group: 'loot' },
  chest: { label: 'Treasure chest', color: GOLD, group: 'loot' },
  shipwreck: { label: 'Shipwreck', color: VIOLET, group: 'loot' },
  stash: { label: 'Hidden stash', color: '#8a8cff', group: 'loot' },
  meteorite: { label: 'Meteorite', color: AQUA, group: 'collect' },
  cards: { label: 'Collectible cards', color: AQUA, group: 'collect' },
  magazine: { label: 'Books & magazines', color: AQUA, group: 'collect' }, // key kept for saved pins
  targetdeck: { label: "Bret's target decks", color: AQUA, group: 'collect' },
  collectible: { label: 'Other collectible', color: AQUA, group: 'collect' },
  waink: { label: 'WAiNK location', color: '#f25ce0', group: 'spots' },
  meditation: { label: 'Meditation spot', color: VIOLET, group: 'spots' },
  fishing: { label: 'Fishing spot', color: VIOLET, group: 'spots' },
  flamingo: { label: 'Cocaine flamingo', color: '#ff86c2', group: 'spots' },
  yardsale: { label: 'Yard sale', color: '#b8f05c', group: 'spots' },
  stuntjump: { label: 'Stunt jump', color: '#4f7bff', group: 'stunts' },
  basejump: { label: 'Base jump', color: '#ff8a4c', group: 'stunts' },
  knifeflight: { label: 'Knife flight', color: '#2fd6b8', group: 'stunts' },
  underbridge: { label: 'Under the bridge', color: '#ff6161', group: 'stunts' },
  garage: { label: 'Garage', color: '#3ddc84', group: 'property' }, // green = owned; grey until then
  event: { label: 'Special event', color: '#ffc08a', group: 'misc' },
  easteregg: { label: 'Easter egg', color: '#7ee081', group: 'misc' },
  other: { label: 'Other', color: '#e6dcf5', group: 'misc' },
};
/** Garages you don't own yet are grey; owned ones use the garage green. */
export const NOT_OWNED_COLOR = '#9aa3ad';
export const isOwnable = (category) => category === 'garage';
/** Marker color of a pin view (garages depend on whether you own them). */
export const pinColor = (view) => (isOwnable(view.category) && !view.owned ? NOT_OWNED_COLOR : CATEGORIES[view.category].color);

/** Whether pins of this category start vague (hint + search circles). */
export const hasRing = (category) => GROUPS.find((g) => g.key === CATEGORIES[category]?.group)?.ring ?? true;

/** Lowest spoiler level a pin is shown at: plain markers always show spot, category and title. */
const floorLevel = (pin) => (hasRing(pin.category) ? 0 : 2);

export const FILTER_KEYS = [...Object.keys(CATEGORIES), 'unknown'];
export const STATUSES = ['none', 'found', 'completed'];
export const SHAREABLE_FIELDS = [
  'id', 'createdAt', 'updatedAt', 'x', 'y', 'hint', 'area0',
  'category', 'locationType', 'area1', 'title', 'details', 'howTo',
];
const EDITABLE_TEXT = ['hint', 'category', 'locationType', 'title', 'details', 'howTo', 'notes'];
const SHARED_TEXT = ['hint', 'locationType', 'title', 'details', 'howTo'];

const nowIso = () => new Date().toISOString();
const newId = () => globalThis.crypto?.randomUUID?.()
  ?? `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Circle of radius r whose center is offset 20–80% of r from (x, y), so (x, y) is inside but not central. */
export function offsetCircle(x, y, r, rand = Math.random) {
  const d = r * (0.2 + 0.6 * rand());
  const a = 2 * Math.PI * rand();
  return { cx: Math.round(x + d * Math.cos(a)), cy: Math.round(y + d * Math.sin(a)), r };
}

export function createPin(fields, rand = Math.random, now = nowIso()) {
  const r0 = fields.r0 ?? DEFAULT_RADIUS.area0;
  const r1 = fields.r1 ?? DEFAULT_RADIUS.area1;
  return {
    id: newId(),
    origin: 'own',
    createdAt: now,
    updatedAt: now,
    x: fields.x,
    y: fields.y,
    hint: fields.hint ?? '',
    // Explicit circles (from the form's live preview) win over freshly generated ones.
    area0: fields.area0 ?? offsetCircle(fields.x, fields.y, r0, rand),
    category: fields.category ?? 'other',
    locationType: fields.locationType ?? '',
    area1: fields.area1 ?? offsetCircle(fields.x, fields.y, r1, rand),
    title: fields.title ?? '',
    details: fields.details ?? '',
    howTo: fields.howTo ?? '',
    revealLevel: 3,
    status: 'none',
    owned: false, // garages: personal, never shared
    notes: fields.notes ?? '',
  };
}

export function updatePin(pin, fields, rand = Math.random, now = nowIso()) {
  const next = { ...pin, updatedAt: now };
  for (const k of EDITABLE_TEXT) if (fields[k] !== undefined) next[k] = fields[k];
  if (fields.x !== undefined) next.x = fields.x;
  if (fields.y !== undefined) next.y = fields.y;
  const moved = next.x !== pin.x || next.y !== pin.y;
  const r0 = fields.r0 ?? pin.area0.r;
  const r1 = fields.r1 ?? pin.area1.r;
  if (fields.area0) next.area0 = fields.area0;
  else if (moved || fields.regenerate || r0 !== pin.area0.r) next.area0 = offsetCircle(next.x, next.y, r0, rand);
  if (fields.area1) next.area1 = fields.area1;
  else if (moved || fields.regenerate || r1 !== pin.area1.r) next.area1 = offsetCircle(next.x, next.y, r1, rand);
  return next;
}

export function maxLevel(pin) {
  return pin.howTo && pin.howTo.trim() ? 3 : 2;
}

export function effectiveLevel(pin, { spoilerSafe = false } = {}) {
  if (spoilerSafe) return 0;
  let level = pin.origin === 'own' ? 3 : pin.revealLevel;
  if (pin.status === 'found') level = Math.max(level, 2);
  if (pin.status === 'completed') level = 3;
  return Math.min(level, maxLevel(pin));
}

/** The only object the UI may read pin content from: contains nothing above `level`. */
export function viewOf(pin, requested) {
  const level = Math.min(maxLevel(pin), Math.max(requested, floorLevel(pin)));
  const v = {
    id: pin.id,
    origin: pin.origin,
    status: pin.status,
    owned: pin.owned === true,
    level,
    maxLevel: maxLevel(pin),
    hint: pin.hint,
    area: level === 0 ? pin.area0 : level === 1 ? pin.area1 : null,
  };
  if (level >= 1) { v.category = pin.category; v.locationType = pin.locationType; }
  if (level >= 2) { v.x = pin.x; v.y = pin.y; v.title = pin.title; v.details = pin.details; }
  if (level >= 3) v.howTo = pin.howTo;
  return v;
}

export function revealNext(pin, now = nowIso()) {
  const from = Math.max(pin.revealLevel, floorLevel(pin));
  return { ...pin, revealLevel: Math.min(from + 1, maxLevel(pin)), updatedAt: now };
}

export function setStatus(pin, status, now = nowIso()) {
  if (!STATUSES.includes(status)) throw new Error(`Unknown status: ${status}`);
  const unlocked = status === 'completed' ? maxLevel(pin) : status === 'found' ? Math.min(2, maxLevel(pin)) : 0;
  return { ...pin, status, revealLevel: Math.max(pin.revealLevel, unlocked), updatedAt: now };
}

export function setOwned(pin, owned, now = nowIso()) {
  return { ...pin, owned: owned === true, updatedAt: now };
}

export function isVisible(view, { hideCompleted, hiddenCategories }) {
  if (hideCompleted && view.status === 'completed') return false;
  return !hiddenCategories.includes(view.category ?? 'unknown');
}

const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
const isCircle = (c) => !!c && isNum(c.cx) && isNum(c.cy) && isNum(c.r) && c.r > 0;

export function isValidPinData(p) {
  return !!p && typeof p.id === 'string' && p.id.length > 0
    && isNum(p.x) && isNum(p.y) && isCircle(p.area0) && isCircle(p.area1)
    && Object.hasOwn(CATEGORIES, p.category)
    && SHARED_TEXT.every((k) => typeof p[k] === 'string');
}

export function toShareable(pin) {
  return Object.fromEntries(SHAREABLE_FIELDS.map((k) => [k, pin[k]]));
}

export function fromShared(data) {
  if (!isValidPinData(data)) throw new Error('Invalid pin data');
  return { ...toShareable(data), origin: 'received', revealLevel: 0, status: 'none', owned: false, notes: '' };
}

export function normalizePin(p) {
  if (!isValidPinData(p)) throw new Error('Invalid pin');
  return {
    ...toShareable(p),
    origin: p.origin === 'received' ? 'received' : 'own',
    revealLevel: Number.isInteger(p.revealLevel) ? Math.min(3, Math.max(0, p.revealLevel)) : 0,
    status: STATUSES.includes(p.status) ? p.status : 'none',
    owned: p.owned === true,
    notes: typeof p.notes === 'string' ? p.notes : '',
  };
}
