import { createMap } from './map.js';
import {
  createPin, updatePin, effectiveLevel, viewOf, isVisible, revealNext, setStatus, setOwned,
  offsetCircle, CATEGORIES, FILTER_KEYS, hasRing,
} from './pin.js';
import {
  loadState, saveState, serializeBackup, parseBackup, mergePins, applyReceived, mergeProgress,
} from './store.js';
import {
  encodeShare, decodeShare, readShareFromHash, buildShareUrl,
  encodeCard, decodeCard, readCardFromHash, buildCardUrl,
} from './share.js';
import { normalizeProfile, pinStats, toCard, fromCard, upsertFriend } from './friends.js';
import { renderFriends, renderReceivedCard } from './ui/friends.js';
import { renderTopbar } from './ui/topbar.js';
import { renderPanel } from './ui/panel.js';
import { openForm } from './ui/form.js';
import { renderReceived } from './ui/received.js';
import { renderLegend } from './ui/legend.js';
import { $, toast } from './ui/dom.js';

const panelEl = $('#panel');
// mode: 'browse' | 'pick' (waiting for a map tap) | 'form'
// friends: null (closed) or { editing }; card: a progress card opened from a link.
const ui = { selectedId: null, mode: 'browse', form: null, received: null, friends: null, card: null };

const map = createMap($('#map'), {
  onMapClick,
  onImageError: () => showBanner('The map tiles could not be loaded. Check your internet connection and reload the page.'),
});

function showBanner(message) {
  const b = $('#banner');
  b.textContent = message;
  b.hidden = false;
  requestAnimationFrame(() => map.invalidate());
}

// ---- State -------------------------------------------------------------
let storage = null;
try { storage = window.localStorage; } catch { /* blocked by the browser */ }
const loaded = loadState(storage);
let state = loaded.state;
let canSave = loaded.ok;
const NO_SAVE_MSG = 'This browser is not letting the map save. Changes will be lost when you close the page; use ⋯ → Export backup to keep them.';
if (!canSave) showBanner(NO_SAVE_MSG);

// rerender:false is used for notes: re-rendering on the textarea's change event would
// replace the button the user is clicking at that moment and swallow the click.
function commit(next, { rerender = true } = {}) {
  state = next;
  if (canSave && !saveState(storage, state)) {
    canSave = false;
    showBanner(NO_SAVE_MSG);
  }
  if (rerender) render();
}
const setPins = (pins, opts) => commit({ ...state, pins }, opts);
const setSettings = (patch) => commit({ ...state, settings: { ...state.settings, ...patch } });
const getPin = (id) => state.pins.find((p) => p.id === id);
const replacePin = (pin, opts) => setPins(state.pins.map((p) => (p.id === pin.id ? pin : p)), opts);
const levelOf = (pin) => effectiveLevel(pin, { spoilerSafe: state.settings.spoilerSafeMode });

// ---- Rendering -----------------------------------------------------------
function render() {
  const views = state.pins
    .map((p) => viewOf(p, levelOf(p)))
    .filter((v) => isVisible(v, state.settings) || v.id === ui.selectedId);
  if (ui.received?.pin) views.push({ ...viewOf(ui.received.pin, 0), id: '__received' });
  map.render(views, { onSelect: select, selectedId: ui.selectedId });
  renderTopbar($('#topbar'), state.settings, topbarHandlers);
  renderLegend(legendEl, state.settings, legendHandlers);
  map.setGrid(state.settings.showGrid);
  map.setNames(state.settings.showNames);
  map.setArt(state.settings.showArt);
  renderSide();
  map.refreshLabels();
}

function renderSide() {
  if (ui.mode === 'form') return; // the form owns the panel until it closes
  if (ui.received) return renderReceived(panelEl, ui.received, receivedHandlers);
  if (ui.card) return renderReceivedCard(panelEl, ui.card, cardHandlers);
  if (ui.friends) {
    return renderFriends(panelEl, {
      profile: state.profile, stats: pinStats(state.pins), friends: state.friends, editing: ui.friends.editing,
    }, friendsHandlers);
  }
  const pin = ui.selectedId && getPin(ui.selectedId);
  if (!pin) { panelEl.hidden = true; return; }
  renderPanel(panelEl, viewOf(pin, levelOf(pin)), { safe: state.settings.spoilerSafeMode, notes: pin.notes }, panelHandlers);
}

function select(id) {
  const pin = getPin(id);
  if (ui.mode !== 'browse' || ui.received || ui.card || !pin) return;
  ui.friends = null; // a pin replaces the friends panel
  ui.selectedId = id;
  if (pin.origin === 'received') focusPin(pin);
  render();
}

/** Zoom to what the viewer is allowed to see: the current circle, or the exact spot once revealed. */
function focusPin(pin) {
  const v = viewOf(pin, levelOf(pin));
  map.focusArea(v.area ?? { cx: v.x, cy: v.y, r: 150 }); // exact spot: ~150 m around it
}

// ---- Map clicks, adding and editing --------------------------------------
function onMapClick(pt) {
  if (ui.mode === 'pick') {
    map.setPickMode(false);
    if (ui.form) { ui.mode = 'form'; ui.form.setSpot(pt.x, pt.y); return; }
    startForm(null, pt);
    return;
  }
  if (ui.mode === 'browse' && ui.selectedId) { ui.selectedId = null; render(); }
}

function startAdd() {
  if (ui.mode === 'form') endForm();
  ui.selectedId = null;
  ui.received = null;
  ui.friends = null;
  ui.card = null;
  ui.mode = 'pick';
  map.setPickMode(true);
  toast('Tap the exact spot on the map (Esc to cancel)');
  render();
}

function startForm(pin, pt) {
  ui.mode = 'form';
  const spot = pin ? { x: pin.x, y: pin.y } : pt;

  // Random offsets are picked once per form, so resizing a circle in the preview only
  // changes its size, and the saved pin gets exactly the circles that were previewed.
  const seeds = { area0: [Math.random(), Math.random()], area1: [Math.random(), Math.random()] };
  const fromSeeds = ([a, b]) => { let i = 0; return () => (i++ % 2 ? b : a); };
  const draftAreas = ({ x, y, r0, r1, regenerate }) => {
    const keep = (k, r) => pin && !regenerate && x === pin.x && y === pin.y && r === pin[k].r;
    return {
      area0: keep('area0', r0) ? pin.area0 : offsetCircle(x, y, r0, fromSeeds(seeds.area0)),
      area1: keep('area1', r1) ? pin.area1 : offsetCircle(x, y, r1, fromSeeds(seeds.area1)),
    };
  };

  ui.form = openForm(panelEl, { pin, ...spot }, {
    onChange(d) {
      const areas = hasRing(d.category) ? draftAreas(d) : {}; // plain markers: no circles
      map.showDraft({ x: d.x, y: d.y, ...areas, color: CATEGORIES[d.category].color });
    },
    onSave(fields) {
      const withAreas = { ...fields, ...draftAreas(fields) };
      const next = pin ? updatePin(pin, withAreas) : createPin(withAreas);
      endForm();
      ui.selectedId = next.id;
      setPins(pin ? state.pins.map((p) => (p.id === pin.id ? next : p)) : [...state.pins, next]);
      toast(pin ? 'Pin updated' : 'Pin added');
    },
    onCancel() { endForm(); render(); },
    onMoveSpot() {
      ui.mode = 'pick';
      map.setPickMode(true);
      toast('Tap the new spot');
    },
  });
}

function endForm() {
  ui.mode = 'browse';
  ui.form = null;
  map.clearDraft();
  map.setPickMode(false);
}

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (ui.mode === 'pick') {
    map.setPickMode(false);
    ui.mode = ui.form ? 'form' : 'browse';
  } else if (ui.mode === 'browse' && ui.friends && !ui.friends.editing) {
    ui.friends = null;
    render();
  } else if (ui.mode === 'browse' && ui.selectedId) {
    ui.selectedId = null;
    render();
  }
});

// ---- Handlers ------------------------------------------------------------
const panelHandlers = {
  reveal() {
    const next = revealNext(getPin(ui.selectedId));
    replacePin(next);
    focusPin(next);
  },
  setStatus: (s) => replacePin(setStatus(getPin(ui.selectedId), s)),
  setOwned: (owned) => replacePin(setOwned(getPin(ui.selectedId), owned)),
  saveNotes: (text) => replacePin(updatePin(getPin(ui.selectedId), { notes: text }), { rerender: false }),
  edit: () => startForm(getPin(ui.selectedId)),
  share: () => shareSelected(),
  remove() {
    const pin = getPin(ui.selectedId);
    const what = pin.origin === 'own' ? 'Delete this pin?' : 'Remove this pin from your map?';
    if (!window.confirm(`${what} This cannot be undone.`)) return;
    ui.selectedId = null;
    setPins(state.pins.filter((p) => p.id !== pin.id));
  },
  close() { ui.selectedId = null; render(); },
  zoomOut: () => map.zoomOut(),
};

const topbarHandlers = {
  onHideCompleted: (on) => setSettings({ hideCompleted: on }),
  onSpoilerSafe: (on) => setSettings({ spoilerSafeMode: on }),
  onAdd: startAdd,
  onFriends: openFriends,
  onExport: exportBackup,
  onImport: importBackup,
};

const legendEl = map.addBox('topleft', 'legend-box');
const legendHandlers = {
  onGridToggle: (on) => setSettings({ showGrid: on }),
  onNamesToggle: (on) => setSettings({ showNames: on }),
  onArtToggle: (on) => setSettings({ showArt: on }),
  onFilterToggle(key) {
    const hidden = state.settings.hiddenCategories;
    setSettings({ hiddenCategories: hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key] });
  },
  onFilterAll: (show) => setSettings({ hiddenCategories: show ? [] : [...FILTER_KEYS] }),
  onLegendToggle: (open) => setSettings({ legendOpen: open }),
};

const receivedHandlers = {
  add() {
    const { pins, result } = applyReceived(state.pins, ui.received.pin);
    const id = ui.received.pin.id;
    ui.received = null;
    ui.selectedId = id;
    setPins(pins);
    toast(result === 'updated' ? 'Updated in your map' : 'Added to your map');
  },
  dismiss() { ui.received = null; render(); },
};

// ---- Friends and progress cards -------------------------------------------
function openFriends() {
  if (ui.mode === 'form') endForm();
  ui.mode = 'browse';
  ui.selectedId = null;
  ui.received = null;
  ui.card = null;
  ui.friends = ui.friends ? null : { editing: !state.profile.name }; // button toggles; first time: fill in your card
  render();
}

const friendsHandlers = {
  close() { ui.friends = null; render(); },
  edit() { ui.friends = { editing: true }; render(); },
  cancel() { ui.friends = { editing: false }; render(); },
  save(fields) {
    ui.friends = { editing: false };
    commit({ ...state, profile: normalizeProfile({ ...state.profile, ...fields, id: state.profile.id, updatedAt: new Date().toISOString() }) });
    toast('Your card is saved');
  },
  async share() {
    if (!state.profile.name) { ui.friends = { editing: true }; render(); toast('Add your name first'); return; }
    const url = buildCardUrl(location.origin + location.pathname, await encodeCard(toCard(state.profile, state.pins)));
    try {
      await navigator.clipboard.writeText(url);
      toast('Card link copied. Send it to your friends.');
    } catch {
      window.prompt('Copy this link and send it to your friends:', url);
    }
  },
  remove(id) {
    const f = state.friends.find((x) => x.id === id);
    if (!f || !window.confirm(`Remove ${f.name} from your friends? They can send their card again to come back.`)) return;
    commit({ ...state, friends: state.friends.filter((x) => x.id !== id) });
  },
};

const cardHandlers = {
  add() {
    const { friends, result } = upsertFriend(state.friends, ui.card.card);
    ui.card = null;
    ui.friends = { editing: false };
    commit({ ...state, friends });
    toast(result === 'updated' ? 'Friend updated' : 'Friend added');
  },
  dismiss() { ui.card = null; render(); },
};

// ---- Sharing -------------------------------------------------------------
async function shareSelected() {
  const pin = getPin(ui.selectedId);
  const url = buildShareUrl(location.origin + location.pathname, await encodeShare(pin));
  try {
    await navigator.clipboard.writeText(url);
    toast('Share link copied. Paste it to a friend.');
  } catch {
    window.prompt('Copy this link and send it to a friend:', url);
  }
}

async function checkCardLink() {
  const payload = readCardFromHash(location.hash);
  if (payload === null) return false;
  history.replaceState(null, '', location.pathname + location.search);
  if (ui.mode === 'form') endForm();
  ui.mode = 'browse';
  ui.selectedId = null;
  ui.received = null;
  ui.friends = null;
  try {
    const card = fromCard(await decodeCard(payload));
    const cur = state.friends.find((f) => f.id === card.id);
    ui.card = {
      card,
      existing: card.id === state.profile.id ? 'self' : cur ? 'friend' : null,
      older: Boolean(cur && card.sharedAt < cur.sharedAt),
    };
  } catch {
    ui.card = { error: true };
  }
  render();
  return true;
}

async function checkShareLink() {
  if (await checkCardLink()) return;
  const payload = readShareFromHash(location.hash);
  if (payload === null) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (ui.mode === 'form') endForm();
  ui.mode = 'browse';
  ui.selectedId = null;
  ui.friends = null;
  ui.card = null;
  try {
    const pin = await decodeShare(payload);
    ui.received = { pin, existing: getPin(pin.id)?.origin ?? null };
    const v = viewOf(pin, 0); // plain markers have no circle: zoom to the exact spot
    map.focusArea(v.area ?? { cx: v.x, cy: v.y, r: 150 });
  } catch {
    ui.received = { error: true };
  }
  render();
}
window.addEventListener('hashchange', checkShareLink);

// ---- Backup --------------------------------------------------------------
function exportBackup() {
  const blob = new Blob([serializeBackup(state)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `leonida-map-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importBackup(file) {
  try {
    const incoming = parseBackup(await file.text());
    const { pins, added, updated } = mergePins(state.pins, incoming.pins);
    commit({ ...state, pins, ...mergeProgress(state, incoming) });
    toast(`Imported: ${added} new, ${updated} updated`);
  } catch {
    toast('That file is not a valid Leonida map backup. Nothing was changed.');
  }
}

// ---- Start ---------------------------------------------------------------
render();
checkShareLink();
