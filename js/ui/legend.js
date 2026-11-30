import { CATEGORIES, GROUPS, FILTER_KEYS, NOT_OWNED_COLOR } from '../pin.js';
import { svgIcon } from '../icons.js';
import { escapeHtml as e } from './dom.js';

const UNKNOWN_COLOR = '#ff4f9a';
const pinSample = (icon, color, cls = '') => `<span class="pin legend-pin ${cls}" style="--c:${color}">${svgIcon(icon)}</span>`;

/**
 * Map legend in the style of the official map. It doubles as the category filter:
 * click a category to show or hide its pins.
 */
export function renderLegend(el, settings, h) {
  const open = settings.legendOpen ?? window.innerWidth > 700;
  const hidden = new Set(settings.hiddenCategories);
  const key = `${open}|${settings.showGrid}|${settings.showNames}|${settings.showArt}|${[...hidden].sort()}`;
  if (el.dataset.key === key) return; // unchanged: keep the DOM (and avoid toggle-event loops)
  el.dataset.key = key;

  const toggle = (k, icon, color, label, cls = '') => {
    const on = !hidden.has(k);
    return `<button class="legend-row legend-toggle ${on ? '' : 'off'}" data-filter="${k}" aria-pressed="${on}"
      title="${on ? 'Hide' : 'Show'} ${e(label)}">${pinSample(icon, color, cls)}<span>${e(label)}</span></button>`;
  };

  el.innerHTML = `
    <details class="legend" ${open ? 'open' : ''}>
      <summary>Legend${hidden.size ? ` <span class="legend-count">${FILTER_KEYS.length - hidden.size}/${FILTER_KEYS.length}</span>` : ''}</summary>
      <div class="legend-body">
        <h3>Layers</h3>
        <label class="legend-row check"><input type="checkbox" data-act="grid" ${settings.showGrid ? 'checked' : ''}> Show grid (1–9, A–M)</label>
        <label class="legend-row check"><input type="checkbox" data-act="names" ${settings.showNames ? 'checked' : ''}> Show place names</label>
        <label class="legend-row check"><input type="checkbox" data-act="art" ${settings.showArt ? 'checked' : ''}> Show compass, seal &amp; map key</label>
        <div class="legend-filter-head">
          <h3>Pins <span class="muted">· click to show/hide</span></h3>
          <span><button class="link" data-act="all">All</button> · <button class="link" data-act="none">None</button></span>
        </div>
        ${GROUPS.map((g) => `
          <h4>${e(g.label)}</h4>
          ${Object.entries(CATEGORIES).filter(([, c]) => c.group === g.key).map(([k, c]) => toggle(k, k, c.color, c.label)).join('')}
        `).join('')}
        <h4>Not identified yet</h4>
        ${toggle('unknown', 'unknown', UNKNOWN_COLOR, 'Vague hint', 'level0')}
        <h3>Symbols</h3>
        <div class="legend-row"><span class="ring-sample" aria-hidden="true"></span> Search area of the open pin</div>
        <div class="legend-row">${pinSample('doubloon', CATEGORIES.doubloon.color, 'status-found')} Found</div>
        <div class="legend-row">${pinSample('doubloon', CATEGORIES.doubloon.color, 'status-completed')} Completed</div>
        <div class="legend-row">${pinSample('garage', NOT_OWNED_COLOR)} Garage, not owned yet</div>
        <div class="legend-row">${pinSample('garage', CATEGORIES.garage.color)} Garage you own</div>
        <div class="legend-row"><span class="dot-sample" aria-hidden="true"></span> Zoomed out: pins become dots</div>
      </div>
    </details>`;

  const details = el.querySelector('details');
  details.addEventListener('toggle', () => {
    if (details.open !== open) h.onLegendToggle(details.open);
  });
  el.querySelector('[data-act="grid"]').onchange = (ev) => h.onGridToggle(ev.target.checked);
  el.querySelector('[data-act="names"]').onchange = (ev) => h.onNamesToggle(ev.target.checked);
  el.querySelector('[data-act="art"]').onchange = (ev) => h.onArtToggle(ev.target.checked);
  el.querySelector('.legend-body').onclick = (ev) => {
    const t = ev.target.closest('[data-filter],[data-act="all"],[data-act="none"]');
    if (!t) return;
    if (t.dataset.filter) h.onFilterToggle(t.dataset.filter);
    else h.onFilterAll(t.dataset.act === 'all');
  };
}
