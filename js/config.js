// Base map: GTADB.ORG "day" tiles (CC BY 4.0), loaded unmodified from a pinned
// revision of https://github.com/rolux/gtadb.org. Served by raw.githubusercontent.com:
// jsDelivr refuses this repo (its GitHub limit is 50 MB; the repo is ~4 GB).
// Tile grid: level z has 2^(z+2) × 2^(z+2) tiles of 256 px covering ±16384 game
// meters; files are named "z,y,x.jpg" with y counted from the north edge.
const GTADB_REVISION = 'b1dcf103283475a78c4eabff15eb7718c4d3e0bc';
export const TILES = {
  url: `https://raw.githubusercontent.com/rolux/gtadb.org/${GTADB_REVISION}/maps/tiles/6/day/{z}/{z},{y},{x}.jpg`,
  maxNativeZoom: 6, // 2 px per meter
  maxZoom: 8,
  // Area covered by the tiles, in game meters (x = east, y = north).
  bounds: { west: -12288, east: 6144, south: -10240, north: 12288 },
};
export const ATTRIBUTION = 'Map tiles © <a href="https://map.gtadb.org" target="_blank" rel="noopener">GTADB.ORG</a> and contributors, '
  + 'artwork by YANIS and the GTA VI Mapping Community, '
  + '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> (unmodified)';

// Pin positions and circle radii are stored in game meters.
// A "mile" is one mile on the official map's scale bar, which is also one grid
// square: 1597.6 tile meters (0.7% shorter than a real mile, 1609.3 m).
export const METERS_PER_MILE = 1597.6;
export const milesToMeters = (miles) => Math.round(miles * METERS_PER_MILE);
export const metersToMiles = (meters) => meters / METERS_PER_MILE;
export const formatMiles = (miles) => `${Math.round(miles * 100) / 100} mi`;

export const DEFAULT_RADIUS = { area0: milesToMeters(0.75), area1: milesToMeters(0.25) };
export const RADIUS_MILES = {
  area0: { min: 0.25, max: 2, step: 0.05 },
  area1: { min: 0.05, max: 0.75, step: 0.05 },
};

// When at least this share of the map is on screen, pins shrink to small colored dots.
export const COMPACT_VISIBLE_SHARE = 0.8;
