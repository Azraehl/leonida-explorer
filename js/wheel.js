// Smooth wheel/trackpad zoom. Leaflet's built-in scroll zoom batches events, rounds
// them to zoom steps and ignores input while it animates, so a trackpad swipe starts
// slow and then jumps. Here every event zooms right away, in proportion to the
// distance scrolled, and the map is updated once per animation frame.

export const WHEEL = {
  pxPerLevel: 200, // scrolling 200 px = one zoom level (2x)
  pinchPxPerLevel: 60, // trackpad pinch sends small deltas with ctrlKey set
  lineHeight: 33, // deltaMode 1 (lines, e.g. Firefox mouse wheels) → px
  pageHeight: 800, // deltaMode 2 (pages) → px
  maxStep: 1, // cap on one event (some mice send huge deltas)
  easing: 0.25, // share of the remaining zoom covered each frame (~60 fps)
};

/** Zoom change (in levels, positive = in) for one wheel event. */
export function wheelZoomDelta(e) {
  const px = e.deltaY * (e.deltaMode === 1 ? WHEEL.lineHeight : e.deltaMode === 2 ? WHEEL.pageHeight : 1);
  const perLevel = e.ctrlKey ? WHEEL.pinchPxPerLevel : WHEEL.pxPerLevel;
  return Math.max(-WHEEL.maxStep, Math.min(WHEEL.maxStep, -px / perLevel));
}

/** Next zoom on the way to the goal: eases in (a share of the remaining distance per frame). */
export function easeZoom(current, goal) {
  const next = current + (goal - current) * WHEEL.easing;
  return Math.abs(goal - next) < 0.001 ? goal : next;
}

/**
 * Attach smooth zoom to a Leaflet map (its own scrollWheelZoom must be off). Returns
 * { by(delta, point) } so buttons and double-click can use the same eased zoom.
 * It drives the map the way Leaflet's own pinch zoom does (_moveStart → _move per frame
 * → _moveEnd), so the current tiles stay on screen and scale while sharper ones load.
 * setView/setZoomAround would fire 'viewreset' every frame, which clears all tiles.
 */
export function enableSmoothWheelZoom(map, L) {
  let goal = 0;
  let pointer = null; // container point under the cursor
  let pointerLatLng = null; // map position under the cursor, kept fixed while zooming
  let frame = 0;
  let endTimer = 0;
  let active = false;

  const clampZoom = (z) => Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), z));

  function step() {
    frame = 0;
    const zoom = easeZoom(map.getZoom(), goal);
    // Keep the point under the cursor where it is.
    const offset = pointer.subtract(map.getSize().divideBy(2));
    const center = map.unproject(map.project(pointerLatLng, zoom).subtract(offset), zoom);
    map._move(center, zoom);
    if (zoom !== goal) frame = requestAnimationFrame(step);
    else finishSoon();
  }

  function finishSoon() {
    clearTimeout(endTimer);
    endTimer = setTimeout(() => {
      if (frame || !active) return;
      active = false;
      map._moveEnd(true); // fires zoomend/moveend: markers, scale bar, bounds check
    }, 120);
  }

  /** Ease the zoom by `delta` levels around a container point (default: the center). */
  function zoomBy(delta, point = map.getSize().divideBy(2)) {
    if (!active) {
      map.stop(); // cancel a running fly-to so the two don't fight
      active = true;
      goal = map.getZoom();
      map._moveStart(true, false);
    }
    if (!pointer || !point.equals(pointer)) {
      pointer = point;
      pointerLatLng = map.containerPointToLatLng(point);
    }
    goal = clampZoom(goal + delta);
    clearTimeout(endTimer);
    if (!frame) frame = requestAnimationFrame(step);
  }

  L.DomEvent.on(map.getContainer(), 'wheel', (e) => {
    L.DomEvent.preventDefault(e);
    zoomBy(wheelZoomDelta(e), map.mouseEventToContainerPoint(e)); // zoom toward the pointer
  });
  return { by: zoomBy };
}
