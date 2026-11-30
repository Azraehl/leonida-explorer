import { CATEGORIES, GROUPS, hasRing } from '../pin.js';
import { DEFAULT_RADIUS, RADIUS_MILES, milesToMeters, metersToMiles, formatMiles } from '../config.js';
import { escapeHtml as e, mount } from './dom.js';

const BLANK = {
  hint: '', category: 'weapon', locationType: '', title: '', details: '', howTo: '', notes: '',
  area0: { r: DEFAULT_RADIUS.area0 }, area1: { r: DEFAULT_RADIUS.area1 },
};

/** Radius slider in miles; the stored pixel radius is snapped to the slider's step. */
function radiusSlider(name, label, rMeters, { min, max, step }) {
  const miles = Math.min(max, Math.max(min, Math.round(metersToMiles(rMeters) / step) * step));
  return `<label>${label} <output data-out="${name}">${formatMiles(miles)}</output>
    <input type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${miles.toFixed(2)}"></label>`;
}

/** Add/edit form. Returns { setSpot } so the caller can move the spot while the form stays open. */
export function openForm(el, { pin, x, y }, h) {
  let spot = { x, y };
  const v = pin ?? BLANK;

  mount(el, `
    <form class="pin-form" novalidate>
      <div class="panel-head"><strong>${pin ? 'Edit pin' : 'New pin'}</strong>
        <button type="button" class="icon-btn" data-act="cancel" aria-label="Cancel">✕</button></div>
      <p class="muted small">Spot: <span data-spot>${x}, ${y}</span> · <button type="button" class="link" data-act="move">Move spot</button></p>
      <fieldset data-ring><legend>Vague — what everyone sees first</legend>
        <label>Hint<textarea name="hint" rows="2" placeholder="Somewhere the gators outnumber the tourists. Look up.">${e(v.hint)}</textarea></label>
        ${radiusSlider('r0', 'Search radius', v.area0.r, RADIUS_MILES.area0)}
      </fieldset>
      <fieldset><legend data-ring>Spoiler 1 — category & type of place</legend><legend data-plain>Category & type of place</legend>
        <label>Category<select name="category">
          ${GROUPS.map((g) => `<optgroup label="${g.label}">${Object.entries(CATEGORIES).filter(([, c]) => c.group === g.key)
            .map(([k, c]) => `<option value="${k}" ${v.category === k ? 'selected' : ''}>${c.label}</option>`).join('')}</optgroup>`).join('')}
        </select></label>
        <label>Type of place<input name="locationType" value="${e(v.locationType)}" placeholder="Fishing shack on stilts"></label>
        <div data-ring>${radiusSlider('r1', 'Search radius', v.area1.r, RADIUS_MILES.area1)}</div>
        <p class="note" data-plain>Plain marker: friends see the exact spot, category and title right away. Only “How to get it” stays hidden.</p>
      </fieldset>
      <fieldset><legend data-ring>Spoiler 2 — what & exactly where</legend><legend data-plain>What it is</legend>
        <label>Title <span class="muted small" data-plain>(optional)</span><input name="title" value="${e(v.title)}" placeholder="Gold-plated revolver"></label>
        <label>Details<textarea name="details" rows="3">${e(v.details)}</textarea></label>
      </fieldset>
      <fieldset><legend>Spoiler 3 — how to get it (optional)</legend>
        <label>How to get it<textarea name="howTo" rows="3" placeholder="Only spawns at night after …">${e(v.howTo)}</textarea></label>
      </fieldset>
      <label>Private notes <span class="muted small">(never shared)</span><textarea name="notes" rows="2">${e(v.notes)}</textarea></label>
      ${pin ? '<label class="check" data-ring><input type="checkbox" name="regenerate"> Reshuffle the vague circles</label>' : ''}
      <div class="preview" data-ring><p class="eyebrow">A friend sees first</p><p class="hint" data-preview></p></div>
      <p class="muted small" data-error hidden></p>
      <div class="row">
        <button class="btn primary" type="submit">Save</button>
        <button class="btn" type="button" data-act="cancel">Cancel</button>
      </div>
    </form>`);

  const form = el.querySelector('form');
  const field = (name) => form.elements.namedItem(name);
  const preview = () => {
    el.querySelector('[data-preview]').textContent = `“${field('hint').value.trim() || '…'}”`;
  };
  preview();
  // Ring categories show the hint/circle fields; plain markers hide them.
  const applyCategory = () => {
    const ring = hasRing(field('category').value);
    el.querySelectorAll('[data-ring]').forEach((n) => { n.hidden = !ring; });
    el.querySelectorAll('[data-plain]').forEach((n) => { n.hidden = ring; });
  };
  applyCategory();
  // Untouched sliders keep the stored pixel radius, so editing text never reshuffles the circles.
  const initial = { r0: field('r0').value, r1: field('r1').value };
  const radiusMeters = (name, stored) => (pin && field(name).value === initial[name] ? stored : milesToMeters(Number(field(name).value)));

  // Live map preview: called on every change to the spot, radii, category or reshuffle box.
  const emitChange = () => h.onChange?.({
    x: spot.x, y: spot.y,
    r0: radiusMeters('r0', v.area0.r), r1: radiusMeters('r1', v.area1.r),
    regenerate: field('regenerate')?.checked ?? false,
    category: field('category').value,
  });

  el.oninput = (ev) => {
    const out = ev.target.name && el.querySelector(`[data-out="${ev.target.name}"]`);
    if (out) out.textContent = formatMiles(Number(ev.target.value));
    preview();
    emitChange();
  };
  el.onchange = () => { applyCategory(); emitChange(); };
  emitChange();
  el.onclick = (ev) => {
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'cancel') h.onCancel();
    if (act === 'move') h.onMoveSpot();
  };
  el.onsubmit = (ev) => {
    ev.preventDefault();
    const f = new FormData(form);
    const text = (k) => String(f.get(k) ?? '').trim();
    const ring = hasRing(text('category'));
    const missing = ring ? [!text('hint') && 'a hint', !text('title') && 'a title'].filter(Boolean) : [];
    const err = el.querySelector('[data-error]');
    if (missing.length) {
      err.textContent = `Please add ${missing.join(' and ')}.`;
      err.hidden = false;
      return;
    }
    h.onSave({
      x: spot.x, y: spot.y,
      hint: text('hint'), category: text('category'), locationType: text('locationType'),
      // Plain markers may leave the title empty: the category name is used instead.
      title: text('title') || (ring ? '' : CATEGORIES[text('category')].label), details: text('details'), howTo: text('howTo'), notes: text('notes'),
      r0: radiusMeters('r0', v.area0.r), r1: radiusMeters('r1', v.area1.r), regenerate: f.get('regenerate') === 'on',
    });
  };

  return {
    setSpot(nx, ny) {
      spot = { x: nx, y: ny };
      el.querySelector('[data-spot]').textContent = `${nx}, ${ny}`;
      emitChange();
    },
  };
}
