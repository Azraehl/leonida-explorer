import { escapeHtml as e, mount } from './dom.js';
import { CRIMINAL, RELATIONSHIP, labelOf, formatCash, ago, byProgress, vehicleSuggestions } from '../friends.js';

const initial = (name) => e([...(name || '?')][0].toUpperCase());

/** One progress card. c has the card fields (name, completion, ..., contribution, secretsFound). */
function cardHtml(c, { you = false, removable = false, rank = null } = {}) {
  const pct = Math.round(c.completion * 10) / 10;
  const stat = (label, value, cls = '') => `<div class="${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
  return `
    <article class="pcard ${you ? 'you' : ''}">
      <header>
        <span class="avatar" aria-hidden="true">${initial(c.name)}</span>
        <div class="who">
          <strong>${e(c.name || 'You')}${you ? ' <span class="badge">You</span>' : ''}</strong>
          <span class="muted">${rank ? `#${rank} · ` : ''}${you ? 'Your card' : `Updated ${ago(c.sharedAt)}`}</span>
        </div>
        <span class="pct" title="Game completion">${pct}%</span>
      </header>
      <div class="pbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Completion"><i style="width:${pct}%"></i></div>
      <dl class="pstats">
        ${stat('Criminal status', e(labelOf(CRIMINAL, c.criminal)))}
        ${stat('Relationship', e(labelOf(RELATIONSHIP, c.relationship)))}
        ${stat('Cash', formatCash(c.cash))}
        ${stat('Savings account', formatCash(c.savings))}
        ${stat('Map contribution', `${c.contribution} pin${c.contribution === 1 ? '' : 's'}`)}
        ${stat('Secrets found', c.secretsFound)}
        ${stat('Favorite vehicle', c.favoriteVehicle ? e(c.favoriteVehicle) : '<span class="muted">Not picked yet</span>', 'wide')}
      </dl>
      ${removable ? `<button class="link danger-link" data-remove="${e(c.id)}">Remove</button>` : ''}
    </article>`;
}

const options = (list, value) => list.map(([k, label]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${e(label)}</option>`).join('');

function editHtml(p, suggestions) {
  return `
    <form class="pcard-form" data-form="profile">
      <label>Name <input name="name" maxlength="30" required value="${e(p.name)}" placeholder="What friends call you"></label>
      <label>Completion <span class="muted" data-out>${p.completion}%</span>
        <input type="range" name="completion" min="0" max="100" step="0.5" value="${p.completion}"></label>
      <label>Criminal status <select name="criminal">${options(CRIMINAL, p.criminal)}</select></label>
      <label>Relationship status <select name="relationship">${options(RELATIONSHIP, p.relationship)}</select></label>
      <label>Cash ($) <input type="number" name="cash" min="0" step="1" inputmode="numeric" value="${p.cash}"></label>
      <label>Savings account ($) <input type="number" name="savings" min="0" step="1" inputmode="numeric" value="${p.savings}"></label>
      <label>Favorite vehicle <input name="favoriteVehicle" maxlength="40" list="vehicle-names" value="${e(p.favoriteVehicle)}" placeholder="e.g. the car you'd never sell"></label>
      <datalist id="vehicle-names">${suggestions.map((v) => `<option value="${e(v)}">`).join('')}</datalist>
      <p class="muted small">Map contribution and secrets found are counted from your pins.</p>
      <div class="row">
        <button class="btn primary" type="submit">Save</button>
        <button class="btn" type="button" data-act="cancel">Cancel</button>
      </div>
    </form>`;
}

/** The Friends panel: your card (or its edit form) and your friends' cards. */
export function renderFriends(el, { profile, stats, friends, editing }, h) {
  const sorted = [...friends].sort(byProgress);
  mount(el, `
    <div class="panel-head"><p class="eyebrow">Friends</p><button class="icon-btn" data-act="close" aria-label="Close">✕</button></div>
    ${editing ? editHtml(profile, vehicleSuggestions(profile, friends)) : `
      ${cardHtml({ ...profile, ...stats }, { you: true })}
      <div class="row">
        <button class="btn primary" data-act="share">Share my card</button>
        <button class="btn" data-act="edit">Edit my card</button>
      </div>`}
    <h3 class="friends-head">Your friends <span class="muted">${friends.length || ''}</span></h3>
    ${sorted.length ? sorted.map((f, i) => cardHtml(f, { removable: true, rank: i + 1 })).join('') : `
      <p class="muted">No friends yet. Ask a friend to open <strong>Friends → Share my card</strong> and send you the link. Opening it adds them here.</p>`}
  `);
  el.onclick = (ev) => {
    const t = ev.target.closest('[data-act],[data-remove]');
    if (!t) return;
    if (t.dataset.remove) return h.remove(t.dataset.remove);
    ({ close: h.close, share: h.share, edit: h.edit, cancel: h.cancel })[t.dataset.act]?.();
  };
  const form = el.querySelector('[data-form="profile"]');
  if (!form) return;
  form.oninput = (ev) => {
    if (ev.target.name === 'completion') form.querySelector('[data-out]').textContent = `${ev.target.value}%`;
  };
  form.onsubmit = (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    h.save({ ...d, completion: Number(d.completion), cash: Number(d.cash), savings: Number(d.savings) });
  };
  form.querySelector('[name="name"]').focus();
}

/** r = { error: true } | { card, existing: null | 'self' | 'friend', older: boolean } */
export function renderReceivedCard(el, r, h) {
  if (r.error) {
    mount(el, `
      <p class="eyebrow">Progress card</p>
      <h2>This link couldn't be read</h2>
      <p class="muted">It may have been cut off when copied. Ask your friend to send it again.</p>
      <div class="row"><button class="btn" data-act="dismiss">Close</button></div>`);
  } else if (r.existing === 'self') {
    mount(el, `
      <p class="eyebrow">Progress card</p>
      <p>This is your own card. Send the link to friends so they can add you.</p>
      <div class="row"><button class="btn" data-act="dismiss">Close</button></div>`);
  } else {
    mount(el, `
      <p class="eyebrow">A friend sent you their progress</p>
      ${cardHtml(r.card)}
      ${r.older ? '<p class="note">You already have a newer card from this friend. Adding this one would undo their progress, so it is ignored.</p>' : ''}
      <div class="row">
        ${r.older ? '' : `<button class="btn primary" data-act="add">${r.existing ? 'Update friend' : 'Add to friends'}</button>`}
        <button class="btn" data-act="dismiss">${r.older ? 'Close' : 'Dismiss'}</button>
      </div>`);
  }
  el.onclick = (ev) => {
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'add') h.add();
    if (act === 'dismiss') h.dismiss();
  };
}
