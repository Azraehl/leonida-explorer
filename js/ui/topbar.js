

export function renderTopbar(el, settings, h) {
  el.innerHTML = `
    <div class="brand">Leonida <span>Explorer</span></div>
    <label class="toggle"><input type="checkbox" data-setting="hideCompleted" ${settings.hideCompleted ? 'checked' : ''}> Hide completed</label>
    <label class="toggle"><input type="checkbox" data-setting="spoilerSafe" ${settings.spoilerSafeMode ? 'checked' : ''}> Spoiler-safe</label>
    <button class="btn" data-act="friends">Friends</button>
    <button class="btn primary" data-act="add">+ Add pin</button>
    <details class="menu">
      <summary aria-label="More">⋯</summary>
      <div class="menu-items">
        <button data-act="export">Export backup</button>
        <label>Import backup<input type="file" accept="application/json,.json" data-act="import" hidden></label>
      </div>
    </details>`;
  el.onclick = (e) => {
    const act = e.target.closest('button[data-act]')?.dataset.act;
    if (act === 'add') h.onAdd();
    if (act === 'friends') h.onFriends();
    if (act === 'export') h.onExport();
  };
  el.onchange = (e) => {
    const t = e.target;
    if (t.dataset.setting === 'hideCompleted') h.onHideCompleted(t.checked);
    if (t.dataset.setting === 'spoilerSafe') h.onSpoilerSafe(t.checked);
    if (t.dataset.act === 'import' && t.files[0]) h.onImport(t.files[0]);
  };
}
