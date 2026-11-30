import { CATEGORIES, hasRing, isOwnable, pinColor } from '../pin.js';
import { metersToMiles, formatMiles } from '../config.js';
import { escapeHtml as e, mount } from './dom.js';
import { svgIcon } from '../icons.js';
import { cellAt } from '../grid.js';

const LEVEL_NAME = ['Vague', 'Spoiler 1', 'Spoiler 2', 'Spoiler 3'];
const NEXT_REVEALS = ['', 'category & type of place', 'exact spot & what it is', 'how to get it'];
const STATUS_LABEL = { none: 'Not found', found: 'Found', completed: 'Completed' };

export function renderPanel(el, view, { safe, notes }, h) {
  const cat = view.category ? CATEGORIES[view.category] : null;
  const received = view.origin === 'received';
  const canReveal = !safe && received && view.level < view.maxLevel;
  const fullyRevealed = view.level >= view.maxLevel;
  const plain = view.category && !hasRing(view.category); // plain marker: no hint/circles
  const ownable = isOwnable(view.category); // garages: owned / not owned instead of found / completed

  mount(el, `
    <div class="panel-head">
      <span class="badge">${plain ? (view.level >= 3 ? 'Marker · Spoiler 3' : 'Marker') : LEVEL_NAME[view.level]}</span>
      ${received ? '<span class="badge friend">From a friend</span>' : ''}
      <span class="head-actions">
        <button class="btn compact" data-act="zoomOut">${svgIcon('zoomOut')} Zoom out</button>
        <button class="icon-btn" data-act="close" aria-label="Close">✕</button>
      </span>
    </div>
    ${safe ? '<p class="note">Spoiler-safe mode: this is what a friend sees first.</p>' : ''}
    ${!plain && view.hint ? `<p class="hint">“${e(view.hint)}”</p>` : ''}
    ${view.area ? `<p class="muted small">Search area: within ${formatMiles(metersToMiles(view.area.r))} of the circle's center</p>` : ''}
    ${view.level >= 1 ? `
      <dl class="facts">
        <dt>Category</dt><dd><span style="color:${pinColor(view)}">${svgIcon(view.category)}</span> ${cat.label}</dd>
        <dt>Type of place</dt><dd>${e(view.locationType) || '—'}</dd>
        ${view.level >= 2 && cellAt(view.x, view.y) ? `<dt>Grid square</dt><dd>${cellAt(view.x, view.y)}</dd>` : ''}
      </dl>` : ''}
    ${view.level >= 2 ? `<h2 class="title">${e(view.title)}</h2>${view.details ? `<p class="details">${e(view.details)}</p>` : ''}` : ''}
    ${view.level >= 3 ? `<h3>How to get it</h3><p class="details">${e(view.howTo)}</p>` : ''}
    ${canReveal ? `<button class="btn reveal" data-act="reveal">Show spoiler ${view.level + 1}<small>${NEXT_REVEALS[view.level + 1]}</small></button>` : ''}
    ${ownable ? `
    <div class="status" role="group" aria-label="Ownership">
      ${[[false, 'Not owned'], [true, 'Owned']].map(([k, l]) => `<button class="seg ${view.owned === k ? 'on' : ''}" data-owned="${k}" aria-pressed="${view.owned === k}">${l}</button>`).join('')}
    </div>` : `
    <div class="status" role="group" aria-label="Status">
      ${Object.entries(STATUS_LABEL).map(([k, l]) => `<button class="seg ${view.status === k ? 'on' : ''}" data-status="${k}" aria-pressed="${view.status === k}">${l}</button>`).join('')}
    </div>`}
    ${received && !ownable ? '<p class="muted small">Found unlocks up to Spoiler 2. Completed unlocks everything.</p>' : ''}
    <label>Private notes <span class="muted small">(never shared)</span>
      <textarea data-field="notes" rows="3">${e(notes)}</textarea></label>
    <div class="row">
      ${!received ? '<button class="btn" data-act="edit">Edit</button><button class="btn" data-act="share">Share</button>' : ''}
      ${received && fullyRevealed ? '<button class="btn" data-act="edit">Edit</button>' : ''}
      <button class="btn danger" data-act="remove">${received ? 'Remove' : 'Delete'}</button>
    </div>`);

  el.onclick = (ev) => {
    const t = ev.target.closest('[data-act],[data-status],[data-owned]');
    if (!t) return;
    if (t.dataset.owned) h.setOwned(t.dataset.owned === 'true');
    else if (t.dataset.status) h.setStatus(t.dataset.status);
    else h[t.dataset.act]?.();
  };
  el.onchange = (ev) => {
    if (ev.target.dataset.field === 'notes') h.saveNotes(ev.target.value);
  };
}
