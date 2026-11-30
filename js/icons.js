// Small line icons (24×24, stroke = currentColor) so they take the category color.
const PATHS = {
  // Gold & treasure
  weapon: '<path d="M2.5 7h17.5v4.5H2.5z"/><path d="M8.5 11.5L7 19h4l1-5h2.5a1.5 1.5 0 0 0 1.5-1.5v-1"/><path d="M20 8.5h1.5"/>',
  vehicle: '<path d="M4.5 14l1.4-4.3A2 2 0 0 1 7.8 8.3h8.4a2 2 0 0 1 1.9 1.4l1.4 4.3"/><rect x="3" y="14" width="18" height="4.5" rx="1.5"/><path d="M6.5 18.5v2M17.5 18.5v2"/><path d="M7 16.2h.01M17 16.2h.01"/>',
  doubloon: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><path d="M12 9v6M9 12h6"/>',
  chest: '<rect x="3" y="11" width="18" height="9" rx="1"/><path d="M3 11V9a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v2"/><rect x="10.5" y="9.5" width="3" height="4" rx=".5"/>',
  shipwreck: '<path d="M2 4.5c1.7 0 1.7 1.2 3.3 1.2S7 4.5 8.7 4.5s1.7 1.2 3.3 1.2 1.7-1.2 3.3-1.2 1.7 1.2 3.3 1.2 1.7-1.2 3.4-1.2"/><path d="M3.5 17.5l14-5.5 2.5 3.5L8 21z"/><path d="M10.5 14.6L8.8 8.2l4 1.2"/>',
  stash: '<path d="M4 9h16l-1 11H5z"/><path d="M9 9V6.5a3 3 0 0 1 6 0V9"/><path d="M4 13.5h16"/><path d="M11 13.5v2h2v-2"/>',
  // Collectibles
  meteorite: '<path d="M4 14.5l2-3.5 4-.5 2.5 3-1 4-4 1.5-3-2z"/><path d="M12 11l8.5-8.5M14 14l6.5-6.5M9 9l6.5-6.5"/>',
  cards: '<path d="M9 3.6l9.8 2.1-3 14.2"/><rect x="4" y="6" width="10.5" height="15" rx="1.5"/><path d="M9.2 10.5l2.3 3-2.3 3-2.3-3z"/>',
  magazine: '<rect x="5" y="2.5" width="14" height="19" rx="1"/><path d="M8 6.5h8"/><path d="M8 10.5h8v7H8z"/>',
  targetdeck: '<rect x="4" y="2.5" width="16" height="19" rx="2"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.8"/>',
  // Places & wildlife
  waink: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  meditation: '<circle cx="12" cy="4.8" r="2"/><path d="M12 8v5.5"/><path d="M6.5 13.5L12 9.5l5.5 4"/><path d="M4 18.5c2.5-2.5 5-3.5 8-3.5s5.5 1 8 3.5"/><path d="M7.5 19.5h9"/>',
  fishing: '<path d="M2.5 12c3.5-5 9.5-5 13 0-3.5 5-9.5 5-13 0z"/><path d="M15.5 12L21 7.5v9z"/><path d="M6.5 11h.01"/>',
  yardsale: '<path d="M12 2.5c3.6 0 6 2.8 6 6.3 0 3.9-3 6.9-6 6.9s-6-3-6-6.9c0-3.5 2.4-6.3 6-6.3z"/><path d="M11 15.7h2l-1 1.6z"/><path d="M12 17.3c-1.5 1.2 1.5 2.3 0 3.5-.5.4-.6.8-.3 1.2"/><path d="M9.2 7c.4-1.1 1.1-1.8 2.1-2.1"/>', // balloon
  flamingo: '<path d="M5 12.5c2-2.5 7.5-2.5 9.5 0-.5 2.8-3 4-5.5 4S5 15 5 12.5z"/><path d="M14.5 12.5c2.5-2 2.6-5.5.6-6.8-1.6-1-3.6 0-3.2 1.8"/><path d="M11.9 7.5l-1 2.2"/><path d="M10 16.5V22M10 19.5l2.5-1.5"/>',
  // Stunts
  stuntjump: '<path d="M2 19l11-6v6z"/><path d="M13 10.5c2.5-5 6.5-5.5 8.5-.5"/><path d="M19.2 9.6l2.3.5.6-2.3"/>',
  basejump: '<path d="M3 10a9 7 0 0 1 18 0c-1.5-1-3-1-4.5 0-1.5-1-3-1-4.5 0-1.5-1-3-1-4.5 0-1.5-1-3-1-4.5 0z"/><path d="M3 10l8 8M21 10l-8 8M12 10v8"/><path d="M10.5 18h3v3.5h-3z"/>',
  knifeflight: '<path d="M2.5 22V3M21.5 22V3"/><path d="M12 3l1.2 6.5h-2.4zM12 21l1.2-6.5h-2.4z"/><circle cx="12" cy="12" r="2.5"/><path d="M14.5 12h3.5M18 10v4"/>',
  underbridge: '<path d="M2 5h20M5 5v5.5M19 5v5.5M5 10.5c2.5-3 11.5-3 14 0"/><path d="M4.5 17h15"/><path d="M13 17l-3.5-3.5M13 17l-3.5 3.5M6.5 17L5 15M6.5 17L5 19"/>',
  // Other (unchanged symbols)
  garage: '<path d="M3 10.5L12 4l9 6.5"/><path d="M5 9.2V20h14V9.2"/><path d="M8 20v-7.5h8V20"/><path d="M8 15h8M8 17.5h8"/>',
  event: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  collectible: '<path d="M6.5 3.5h11L22 9.5 12 21 2 9.5z"/><path d="M2 9.5h20M12 21L8.5 9.5l2-6M12 21l3.5-11.5-2-6"/>',
  easteregg: '<path d="M12 2.5c-3.9 0-7 5.6-7 10.5a7 7 0 0 0 14 0c0-4.9-3.1-10.5-7-10.5z"/><path d="M5.4 12.5l2.4 1.6 2.4-1.6 2.4 1.6 2.4-1.6 2.4 1.6 1.2-.8"/>',
  other: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  unknown: '<path d="M8.8 8.8a3.3 3.3 0 1 1 4.8 2.9c-1 .5-1.6 1.3-1.6 2.5"/><path d="M12 18.2h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/>',
};

/** True if a named icon exists (anything else falls back to the map-pin icon). */
export const hasIcon = (name) => Object.hasOwn(PATHS, name);

export function svgIcon(name, cls = '') {
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" `
    + `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] ?? PATHS.other}</svg>`;
}
