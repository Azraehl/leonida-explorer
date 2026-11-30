const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

export const $ = (sel, root = document) => root.querySelector(sel);

/** Replace a container's content and clear handlers left by a previous renderer. */
export function mount(el, html) {
  el.hidden = false;
  el.innerHTML = html;
  el.onclick = el.onchange = el.oninput = el.onsubmit = null;
  el.scrollTop = 0;
}

let toastTimer;
export function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
