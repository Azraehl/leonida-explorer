import { TILES, ATTRIBUTION, METERS_PER_MILE, COMPACT_VISIBLE_SHARE } from './config.js';
import { CATEGORIES, pinColor } from './pin.js';
import { escapeHtml } from './ui/dom.js';
import { svgIcon } from './icons.js';
import { GRID, columnLines, rowLines, pickScaleStep, borderBox, labelPosition } from './grid.js';
import { PLACES, ART, labelSize } from './places.js';
import { enableSmoothWheelZoom } from './wheel.js';

const L = window.L;
const STATUS_LABEL = { found: 'Found', completed: 'Completed' };

// Game meters (x east, y north) are used directly as CRS lng/lat.
export const toLatLng = (x, y) => [y, x];
export const fromLatLng = (ll) => ({ x: Math.round(ll.lng), y: Math.round(ll.lat) });

// Leaflet zoom z equals the gtadb tile level: 1024·2^z px span 32768 m, so 2^z/32 px per
// meter, with the tile origin at the north-west corner (-16384, 16384).
const CRS = L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1 / 32, 512, -1 / 32, 512) });
const pxPerMeter = (zoom) => 2 ** zoom / 32;

function icon(content, cls, color = '#fff') {
  return L.divIcon({
    className: 'pin-wrap',
    html: `<span class="pin ${cls}" style="--c:${color}">${content}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function tooltipHtml(v) {
  const cat = CATEGORIES[v.category];
  const details = v.details.length > 140 ? `${v.details.slice(0, 140)}…` : v.details;
  return `<strong>${escapeHtml(v.title)}</strong><br>`
    + `<span class="muted"><span style="color:${cat.color}">${svgIcon(v.category)}</span> ${cat.label} · ${STATUS_LABEL[v.status]}</span>`
    + (details ? `<br>${escapeHtml(details)}` : '');
}

// At in-between zoom levels the browser rounds each tile's scaled edges separately,
// leaving hairline gaps between neighbors (a faint "ghost grid"; Leaflet issue #3575).
// Drawing every tile 1 px larger makes neighbors overlap and closes the gaps.
const SeamlessTileLayer = L.TileLayer.extend({
  _initTile(tile) {
    L.TileLayer.prototype._initTile.call(this, tile);
    const size = this.getTileSize();
    tile.style.width = `${size.x + 1}px`;
    tile.style.height = `${size.y + 1}px`;
  },
});

export function createMap(el, { onMapClick, onImageError }) {
  const b = TILES.bounds;
  const bounds = L.latLngBounds([b.south, b.west], [b.north, b.east]);
  const bb = borderBox();
  const framed = L.latLngBounds([bb.south, bb.west], [bb.north, bb.east]); // map + white border
  const map = L.map(el, {
    crs: CRS,
    minZoom: -1,
    maxZoom: TILES.maxZoom,
    zoomSnap: 0, // continuous zoom: follows the finger, no jump to a step afterwards
    zoomDelta: 1,
    // All zooming goes through enableSmoothWheelZoom (wheel, +/- buttons, double-click).
    // Leaflet's CSS zoom animation is off: it would scale the tiles out of step with
    // the clip that cuts the map off at the frame.
    zoomAnimation: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    zoomControl: false,
    keyboardZoomOffset: 0,
    bounceAtZoomLimits: false,
    // Search rings are SVG: draw a whole extra screen around the view so they aren't cut
    // off while panning (Leaflet redraws SVG only after the movement ends).
    renderer: L.svg({ padding: 1 }),
    maxBounds: framed.pad(0.25),
  });
  // Pinch zoom: Leaflet ends a pinch with a full view reset when zoomAnimation is off,
  // which clears every tile (blue flash). End it like our smooth zoom instead.
  if (map.touchZoom) {
    map.touchZoom._onTouchEnd = function onTouchEnd() {
      const wasZooming = this._moved && this._zooming;
      this._zooming = false;
      if (!wasZooming) return;
      L.Util.cancelAnimFrame(this._animRequest);
      L.DomEvent.off(document, 'touchmove', this._onTouchMove, this);
      L.DomEvent.off(document, 'touchend touchcancel', this._onTouchEnd, this);
      map._moveEnd(true);
    };
  }
  const smoothZoom = enableSmoothWheelZoom(map, L);
  new (L.Control.Zoom.extend({
    _zoomIn(e) { L.DomEvent.stop(e); smoothZoom.by(1); },
    _zoomOut(e) { L.DomEvent.stop(e); smoothZoom.by(-1); },
  }))().addTo(map);
  map.on('dblclick', (e) => smoothZoom.by(e.originalEvent.shiftKey ? -1 : 1, e.containerPoint));
  L.DomEvent.on(el, 'keydown', (e) => {
    if (e.target !== el) return; // only when the map itself has focus, not a text field
    if (e.key === '+' || e.key === '=') smoothZoom.by(1);
    if (e.key === '-' || e.key === '_') smoothZoom.by(-1);
  });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');

  // Low-detail copy of the whole map underneath (always tile level 2, ~0.7 MB once).
  // While zooming out, areas the detailed layer hasn't loaded yet show this instead of
  // blank sea. keepBuffer keeps its tiles on the page even when they're off screen.
  new SeamlessTileLayer(TILES.url, {
    bounds,
    noWrap: true,
    minNativeZoom: 2,
    maxNativeZoom: 2,
    minZoom: -1, // phones fit the framed map below zoom 0
    maxZoom: TILES.maxZoom,
    keepBuffer: 64,
    className: 'base-tiles',
  }).addTo(map);

  // If tiles keep failing before any has loaded (offline, CDN down), say so once.
  let loaded = 0;
  let failed = 0;
  new SeamlessTileLayer(TILES.url, {
    bounds,
    noWrap: true,
    minNativeZoom: 0, // below level 0, scale the level-0 tiles down
    maxNativeZoom: TILES.maxNativeZoom,
    minZoom: -1,
    maxZoom: TILES.maxZoom,
    attribution: ATTRIBUTION,
  })
    .on('tileload', () => { loaded++; })
    .on('tileerror', () => { if (++failed === 6 && loaded === 0) onImageError?.(); })
    .addTo(map);
  map.fitBounds(framed);

  // Frame, white border and grid are plain DOM elements in map panes, positioned in
  // layer pixels. They pan with the map for free (the panes move together), and are
  // re-placed on every 'zoom' event in the same frame as the tiles, so they never lag.
  // (SVG shapes would only be redrawn after the movement ends, and are clipped to the
  // area that was on screen until then.)
  const tilePane = map.getPane('tilePane');
  const borderPane = map.createPane('border');
  borderPane.style.zIndex = 340;
  const borderEl = L.DomUtil.create('div', 'map-border', borderPane); // white band (CSS border)
  const frameEl = L.DomUtil.create('div', 'map-frame', borderPane); // thin dark frame line
  const gridPane = map.createPane('grid');
  gridPane.style.zIndex = 350; // above tiles and border, below circles and pins
  const gridEl = L.DomUtil.create('div', 'map-grid', gridPane);
  const xs = columnLines();
  const ys = rowLines();
  const vLines = xs.slice(1, -1).map(() => L.DomUtil.create('div', 'grid-line v', gridEl));
  const hLines = ys.slice(1, -1).map(() => L.DomUtil.create('div', 'grid-line h', gridEl));

  const box = (node, left, top, width, height) => {
    node.style.left = `${left}px`;
    node.style.top = `${top}px`;
    node.style.width = `${width}px`;
    node.style.height = `${height}px`;
  };
  function placeFrame() {
    const lp = (lat, lng) => map.latLngToLayerPoint([lat, lng]);
    const nw = lp(GRID.north, GRID.west);
    const se = lp(GRID.south, GRID.east);
    const onw = lp(bb.north, bb.west);
    const ose = lp(bb.south, bb.east);
    // Cut the tiles off at the frame, like the printed map (they reach further out).
    tilePane.style.clipPath = `polygon(${nw.x}px ${nw.y}px, ${se.x}px ${nw.y}px, ${se.x}px ${se.y}px, ${nw.x}px ${se.y}px)`;
    box(borderEl, onw.x, onw.y, ose.x - onw.x, ose.y - onw.y);
    borderEl.style.borderWidth = `${nw.y - onw.y}px`;
    box(frameEl, nw.x, nw.y, se.x - nw.x, se.y - nw.y);
    vLines.forEach((d, i) => box(d, lp(0, xs[i + 1]).x, nw.y, 0, se.y - nw.y));
    hLines.forEach((d, i) => box(d, nw.x, lp(ys[i + 1], 0).y, se.x - nw.x, 0));
  }
  map.on('zoom viewreset', placeFrame);
  placeFrame();

  // Place names from the official map, as text. They scale with the map like print,
  // but stay readable: hidden while too small, capped when zoomed far in.
  const namesPane = map.createPane('names');
  namesPane.style.zIndex = 360; // above the grid, below pins
  const names = PLACES.map((p) => Object.assign(L.DomUtil.create('div', `place place-${p.kind}`, namesPane), { textContent: p.name }));
  function placeNames() {
    if (namesPane.hidden) return;
    const ppm = pxPerMeter(map.getZoom());
    PLACES.forEach((p, i) => {
      const size = labelSize(p.kind, ppm);
      const n = names[i];
      n.style.display = size ? '' : 'none';
      if (!size) return;
      const pt = map.latLngToLayerPoint(toLatLng(p.x, p.y));
      n.style.fontSize = `${size.toFixed(1)}px`;
      n.style.transform = `translate(${pt.x}px, ${pt.y}px) translate(-50%, -50%)`;
    });
  }
  map.on('zoom viewreset', placeNames);
  placeNames();

  // The compass, seal and map key from the printed map, at their printed places.
  const artPane = map.createPane('art');
  artPane.style.zIndex = 355; // above the grid, below names and pins
  for (const a of ART) {
    L.imageOverlay(a.src, L.latLngBounds(toLatLng(a.west, a.south), toLatLng(a.east, a.north)), { pane: 'art', className: 'map-art' }).addTo(map);
  }

  // Live scale bar in miles (the official map's mile, one grid square).
  const ScaleBar = L.Control.extend({
    options: { position: 'bottomleft' },
    onAdd() {
      this._el = L.DomUtil.create('div', 'scale-bar');
      map.on('zoom zoomend', this._update, this); // live while zooming
      this._update();
      return this._el;
    },
    _update() {
      const pxPerMile = METERS_PER_MILE * pxPerMeter(map.getZoom());
      const miles = pickScaleStep(pxPerMile);
      this._el.style.width = `${Math.round(miles * pxPerMile)}px`;
      this._el.textContent = `${miles} mi`;
    },
  });
  new ScaleBar().addTo(map);

  // Grid labels: numbers and letters on the white border. Top numbers and right
  // letters stay on screen when the border scrolls away.
  let gridOn = false;
  const labelsEl = L.DomUtil.create('div', 'grid-labels', el);
  const makeLabels = (texts, cls) => texts.map((t) => Object.assign(L.DomUtil.create('span', `grid-label ${cls}`, labelsEl), { textContent: t }));
  const sides = {
    top: makeLabels(GRID.columnLabels, 'col'),
    bottom: makeLabels(GRID.columnLabels, 'col'),
    left: makeLabels(GRID.rowLabels, 'row'),
    right: makeLabels(GRID.rowLabels, 'row'),
  };
  const PAD = 14; // keep pinned labels this far inside the screen edge
  // Desktop: the open pin panel covers the right edge, so letters are pinned left of it.
  // Measured only when the panel may have changed (reading layout on every move is slow).
  let panelInset = 0;
  function measurePanel() {
    const panel = document.getElementById('panel');
    panelInset = window.innerWidth > 700 && panel && !panel.hidden ? panel.offsetWidth + 24 : 0;
  }
  function placeLabels() {
    if (!gridOn) return;
    const size = map.getSize();
    const px = (lat, lng) => map.latLngToContainerPoint([lat, lng]);
    const rightEdge = size.x - panelInset;
    const mid = GRID.border / 2;
    const across = {
      top: labelPosition(px(GRID.north + mid, 0).y, PAD, size.y - PAD, true),
      bottom: labelPosition(px(GRID.south - mid, 0).y, 0, size.y, false),
      left: labelPosition(px(0, GRID.west - mid).x, 0, rightEdge, false),
      right: labelPosition(px(0, GRID.east + mid).x, PAD, rightEdge - PAD, true),
    };
    // Along the edge: the middle of the visible part of each column/row.
    const along = (lines, toPx, max) => lines.slice(0, -1).map((v, i) => {
      const a = Math.max(0, toPx(v));
      const c = Math.min(max, toPx(lines[i + 1]));
      return c - a < 14 ? null : (a + c) / 2;
    });
    const colX = along(xs, (x) => px(0, x).x, rightEdge);
    const rowY = along(ys, (y) => px(y, 0).y, size.y);
    for (const [side, spans] of Object.entries(sides)) {
      const horizontal = side === 'top' || side === 'bottom';
      spans.forEach((span, i) => {
        const pos = horizontal ? colX[i] : rowY[i];
        span.hidden = across[side] === null || pos === null;
        if (span.hidden) return;
        span.style.left = `${horizontal ? pos : across[side]}px`;
        span.style.top = `${horizontal ? across[side] : pos}px`;
      });
    }
  }
  map.on('move zoom resize viewreset', placeLabels);
  map.on('resize', measurePanel);
  function setGrid(on) {
    gridOn = on;
    gridEl.hidden = !on;
    labelsEl.hidden = !on;
    placeLabels();
  }


  // Zoomed out (most of the map on screen): CSS turns pins into small colored dots.
  function updateCompact() {
    const v = map.getBounds();
    const f = GRID;
    const w = Math.max(0, Math.min(v.getEast(), f.east) - Math.max(v.getWest(), f.west));
    const h = Math.max(0, Math.min(v.getNorth(), f.north) - Math.max(v.getSouth(), f.south));
    const total = (f.east - f.west) * (f.north - f.south);
    el.classList.toggle('compact', (w * h) / total >= COMPACT_VISIBLE_SHARE);
  }
  map.on('zoomend moveend resize', updateCompact);
  updateCompact();

  const layer = L.layerGroup().addTo(map);
  const draftLayer = L.layerGroup().addTo(map);
  let savedView = null;
  map.on('click', (e) => onMapClick?.(fromLatLng(e.latlng)));

  function render(views, { onSelect, selectedId }) {
    layer.clearLayers();
    for (const v of views) {
      const sel = v.id === selectedId ? ' is-selected' : '';
      const select = (e) => { L.DomEvent.stopPropagation(e); onSelect(v.id); };
      if (v.area) {
        const color = v.level === 0 ? '#ff4f9a' : CATEGORIES[v.category].color;
        const center = toLatLng(v.area.cx, v.area.cy);
        // Rings only for the pin that is open (or a just-received link), to keep the map clean.
        if (sel || v.id === '__received') {
          L.circle(center, { radius: v.area.r, color, weight: 3, dashArray: '8 6', fillColor: color, fillOpacity: 0.18 })
            .on('click', select).addTo(layer);
        }
        const content = svgIcon(v.level === 0 ? 'unknown' : v.category);
        L.marker(center, { icon: icon(content, `level${v.level} status-${v.status}${sel}`, color), keyboard: true })
          .on('click', select).addTo(layer);
      } else {
        const marker = L.marker(toLatLng(v.x, v.y), { icon: icon(svgIcon(v.category), `exact status-${v.status}${sel}`, pinColor(v)) })
          .on('click', select).addTo(layer);
        if (v.status !== 'none') {
          marker.bindTooltip(tooltipHtml(v), { direction: 'top', offset: [0, -16], className: 'pin-tip' });
        }
      }
    }
  }

  return {
    render,
    setGrid,
    /** Show or hide the place names. */
    setNames(on) { namesPane.hidden = !on; placeNames(); },
    /** Show or hide the compass, seal and map key. */
    setArt(on) { artPane.hidden = !on; },
    /** Re-place the grid labels (e.g. after the pin panel opened or closed). */
    refreshLabels() { measurePanel(); placeLabels(); },
    /** An empty box in a map corner that doesn't pass clicks or scrolling to the map. */
    addBox(position, className) {
      const box = L.DomUtil.create('div', className);
      L.DomEvent.disableClickPropagation(box);
      L.DomEvent.disableScrollPropagation(box);
      new (L.Control.extend({ options: { position }, onAdd: () => box }))().addTo(map);
      return box;
    },
    setPickMode(on) { document.body.classList.toggle('picking', on); },
    /** Pin being added/edited: exact spot plus a live preview of both search circles. */
    showDraft({ x, y, area0, area1, color = '#fff' }) {
      draftLayer.clearLayers();
      const circle = (a, c, fillOpacity) => L.circle(toLatLng(a.cx, a.cy), {
        radius: a.r, color: c, weight: 2, dashArray: '8 6', fillColor: c, fillOpacity, interactive: false,
      }).addTo(draftLayer);
      if (area0) circle(area0, '#ff4f9a', 0.1);
      if (area1) circle(area1, color, 0.18);
      L.marker(toLatLng(x, y), { icon: icon(svgIcon('plus'), 'draft'), interactive: false }).addTo(draftLayer);
    },
    clearDraft() { draftLayer.clearLayers(); },
    /** Fly to an area, leaving room for the side panel (desktop) or bottom sheet (phone). */
    focusArea(a) {
      // Remember where the user was before the first zoom-in, so zoomOut can return there.
      if (!savedView) savedView = { center: map.getCenter(), zoom: map.getZoom() };
      const phone = window.innerWidth <= 700;
      const bounds = L.latLngBounds(toLatLng(a.cx - a.r, a.cy - a.r), toLatLng(a.cx + a.r, a.cy + a.r)).pad(0.2);
      map.flyToBounds(bounds, {
        paddingTopLeft: [20, 20],
        paddingBottomRight: phone ? [20, Math.round(el.clientHeight * 0.62)] : [410, 20],
        maxZoom: 5, // 1 px per meter

      });
    },
    /** Back to the view from before the last zoom-in, or the whole map if there is none. */
    zoomOut() {
      if (savedView) map.flyTo(savedView.center, savedView.zoom);
      else map.flyToBounds(framed);
      savedView = null;
    },
    invalidate() { map.invalidateSize(); },
  };
}
