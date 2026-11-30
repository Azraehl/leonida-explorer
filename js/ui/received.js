import { escapeHtml as e, mount } from './dom.js';
import { CATEGORIES, hasRing } from '../pin.js';

/** r = { error: true } | { pin, existing: null | 'own' | 'received' } */
export function renderReceived(el, r, h) {
  if (r.error) {
    mount(el, `
      <p class="eyebrow">Shared location</p>
      <h2>This link couldn't be read</h2>
      <p class="muted">It may have been cut off when copied. Ask your friend to send it again.</p>
      <div class="row"><button class="btn" data-act="dismiss">Close</button></div>`);
  } else if (r.existing === 'own') {
    mount(el, `
      <p class="eyebrow">Shared location</p>
      <p>This is one of your own pins, so it's already on your map.</p>
      <div class="row"><button class="btn" data-act="dismiss">Close</button></div>`);
  } else {
    mount(el, `
      <p class="eyebrow">A friend sent you a location</p>
      ${hasRing(r.pin.category) ? `
        <p class="hint">“${e(r.pin.hint)}”</p>
        <p class="muted">The highlighted circle on the map is roughly where to look.</p>` : `
        <h2 class="title">${e(r.pin.title || CATEGORIES[r.pin.category].label)}</h2>
        <p class="muted">${e(CATEGORIES[r.pin.category].label)} · the marker on the map shows the exact spot.</p>`}
      ${r.existing === 'received' ? '<p class="note">You already have this pin. Updating keeps your progress and notes.</p>' : ''}
      <div class="row">
        <button class="btn primary" data-act="add">${r.existing ? 'Update my copy' : 'Add to my map'}</button>
        <button class="btn" data-act="dismiss">Dismiss</button>
      </div>`);
  }
  el.onclick = (ev) => {
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'add') h.add();
    if (act === 'dismiss') h.dismiss();
  };
}
