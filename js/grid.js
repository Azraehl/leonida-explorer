import { METERS_PER_MILE } from './config.js';

// The grid printed on Rockstar's official Leonida map (columns 1-9, rows A-M),
// in game meters. Measured by matching the PDF against the tiles (1,800+ matched
// points, ~2 m median error): every inner square is exactly one mile on the map's
// own scale bar; the first and last column/row are cut short by the frame.
export const GRID = {
  west: -10773, east: 3548, north: 10789, south: -9191, // the map frame
  border: 750, // white margin around the frame, like the printed map (meters)
  firstColumnLine: -9204, // line between columns 1 and 2
  firstRowLine: 9593, // line between rows A and B
  columnLabels: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
  rowLabels: [...'ABCDEFGHIJKLM'],
};

/** The frame plus its white border, in game meters. */
export function borderBox() {
  const m = GRID.border;
  return { west: GRID.west - m, east: GRID.east + m, north: GRID.north + m, south: GRID.south - m };
}

/**
 * Screen position of an edge label: on the white border while it's on screen; a
 * "sticky" label stays pinned inside [min, max] when the border scrolls away.
 * Returns null when a non-sticky label's border is off screen.
 */
export function labelPosition(borderPx, min, max, sticky) {
  if (sticky) return Math.min(max, Math.max(min, borderPx));
  return borderPx >= min && borderPx <= max ? borderPx : null;
}

/** x positions of the vertical lines, west to east, frame edges included. */
export function columnLines() {
  const inner = Array.from({ length: GRID.columnLabels.length - 1 }, (_, k) => GRID.firstColumnLine + k * METERS_PER_MILE);
  return [GRID.west, ...inner, GRID.east];
}

/** y positions of the horizontal lines, north to south, frame edges included. */
export function rowLines() {
  const inner = Array.from({ length: GRID.rowLabels.length - 1 }, (_, k) => GRID.firstRowLine - k * METERS_PER_MILE);
  return [GRID.north, ...inner, GRID.south];
}

/** Grid square of a point, like "H5" (row letter + column number), or null outside the frame. */
export function cellAt(x, y) {
  const xs = columnLines();
  const ys = rowLines();
  const col = xs.findIndex((v, i) => i > 0 && x <= v) - 1;
  const row = ys.findIndex((v, i) => i > 0 && y >= v) - 1;
  if (x < GRID.west || y > GRID.north || col < 0 || row < 0) return null;
  return GRID.rowLabels[row] + GRID.columnLabels[col];
}

const SCALE_STEPS = [0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 5];

/** Longest scale-bar length (in miles) that is at most maxPx wide. */
export function pickScaleStep(pxPerMile, maxPx = 150) {
  const fits = SCALE_STEPS.filter((m) => m * pxPerMile <= maxPx);
  return fits.at(-1) ?? SCALE_STEPS[0];
}
