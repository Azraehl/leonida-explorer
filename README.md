# Leonida Explorer

A spoiler-safe personal map of Leonida for GTA VI. You record unique weapons, cars, events and more, then share single pins with friends.

**Live map:** https://azraehl.github.io/leonida-explorer/ (send this address to your friends)

## Run it

```bash
python3 tools/serve.py
```

Run that from this folder, then open http://localhost:8765. It's a plain Python web server that tells the browser to always fetch the newest files, so your changes show up when you reload. It has to be served over http(s). Opening `index.html` directly from the file system won't work, because browsers block ES modules on `file://`.

## Spoiler levels

| Level | Shows |
|---|---|
| Vague | Hint + large circle (the real spot is inside, never at the center) |
| Spoiler 1 | Category, type of place, smaller circle |
| Spoiler 2 | Title + exact pin |
| Spoiler 3 | How to get it (optional) |

Marking a pin **Found** unlocks up to Spoiler 2. **Completed** unlocks everything.

The spoiler levels above apply to the **Gold & treasure** and **Other** categories. Collectibles, Places & wildlife and Stunts are **plain markers**: everyone sees the exact spot, the category and the title right away, with no hint or search circle. Only "How to get it" stays hidden as a spoiler. This is set per group (`ring` in `GROUPS`, `js/pin.js`).

Circle sizes are set in miles when you add a pin (defaults: 0.75 mi vague, 0.25 mi for Spoiler 1). Positions and distances are stored in game meters, using the base map's own scale. The scale bar in the bottom-left corner of the map updates as you zoom.

## Categories

Pins use 22 categories in five groups. Each group has a color from the GTA VI cover palette:

| Group | Categories |
|---|---|
| Gold & treasure | Standout vehicle, Unique weapon variant, Gold doubloon, Treasure chest (gold); Shipwreck (violet); Hidden stash (periwinkle) |
| Collectibles (aqua) | Meteorite, Collectible cards, Books & magazines, Bret's target decks, Other collectible |
| Places & wildlife | WAiNK location (magenta), Meditation spot, Fishing spot (violet), Cocaine flamingo (pink), Yard sale (lime, balloon) |
| Stunts | Stunt jump (blue), Base jump (orange), Knife flight (teal), Under the bridge (coral) |
| Properties | Garage (grey until you own it, then green) |
| Other | Special event, Easter egg, Other |

All icons are drawn for this project (`js/icons.js`). To add a category, add it to `CATEGORIES` in `js/pin.js` and give it an icon. Never rename an existing key, because keys are stored in pins and share links.

Click a category in the **Legend** to show or hide its pins.

### Garages

Garages are plain markers that you place yourself. Open one and switch it between **Not owned** (grey) and **Owned** (green). Ownership is personal, like your notes: it's never included in share links, and it doesn't count towards secrets found.

## Grid and legend

The map has the same grid as Rockstar's official map: columns 1–9 and rows A–M. The labels stay on the screen edges while you pan. Each full grid square is **1 mile**, and "mile" in this app always means one mile on the official map's scale bar. That is 1,597.6 tile meters, 0.7% shorter than a real mile.

The grid was placed by matching the official PDF against the tiles (over 1,800 matched points, about 2 m median error). See `js/grid.js`. Once a pin's exact spot is revealed (Spoiler 2+), its pane also shows its grid square, for example *H5*.

As on the printed map, the map sits in a white border with the column numbers and row letters on it. When you zoom in and the border leaves the screen, the top numbers and right letters stay pinned to the screen edge.

The **Legend** in the top-left corner explains the pin icons and works as the category filter. Its **Layers** section has switches for the grid, place names and artwork. It starts open on wide screens and closed on phones, and remembers what you last chose.

## Place names and artwork

The names from the official map (counties, towns, districts, waters and landmarks, about 150 in all) are drawn as text at their printed positions. They grow with the map like print. Small names appear as you zoom in, and every name stops growing at a readable size. The names were read off the PDF with text recognition and checked by eye. They live in `js/places.js`, so a wrong or missing name is a one-line fix.

The map also shows the three graphics from the PDF, at the same places: the *Visit Leonida* map key (top left), the compass rose (left) and the Great Seal with *The Great State of Leonida* (bottom right). They were cut out of the PDF (`assets/art/`), with the sea made transparent.

The legend has switches for **Show place names** and **Show compass, seal & map key**.

The **Spoiler-safe** toggle shows your own map the way a friend sees it, which is handy for testing your hints.

## Sharing

Open a pin and click **Share** to copy a link. When your friend opens it, they get the pin at the vague level and can add it to their own map. Your notes and progress are never included. Note that the link contains the full pin in compressed form, so a determined friend could decode it.

Share links only work for friends once the map is hosted somewhere public, for example GitHub Pages. A `localhost` link only works on your own computer.

## Friends and progress cards

Click **Friends** in the top bar to open your progress card and your friends' cards.

- **You type in:** your name, completion %, criminal status, relationship status, cash, savings account and favorite vehicle. The map can't read the game.
- **Counted for you:** *map contribution* (pins you created) and *secrets found* (pins marked found or completed).
- **Share my card** copies a link. When a friend opens it, they see your card and can add you. Send a new link whenever you want them to see your latest progress. A newer card replaces the older one, and an older link never overwrites a newer card.
- Friends are sorted by completion, then by secrets found.

The card holds only these stats, never your pins or notes. The choices for criminal and relationship status are the `CRIMINAL` and `RELATIONSHIP` lists at the top of `js/friends.js`. Change the labels freely, but keep the keys, because they travel in shared links.

**Favorite vehicle** is free text. It suggests names already on your card and your friends' cards. There's no built-in vehicle list: GTABase's terms forbid copying its database.

Like pin links, card links only work for friends once the map is hosted publicly.

## Your data

Pins, your card and your friends list are saved in this browser only. Use **⋯ → Export backup** regularly, and **Import backup** to restore them or move them to another device. Importing merges with what you already have (the newer copy of each pin wins) and never deletes anything.

## Publishing changes

The live map is served by GitHub Pages from the `main` branch. Commit and push, and the site updates within a minute or two:

```bash
git add -A && git commit -m "Describe the change" && git push
```

## Tests

```bash
npm test
```

## Base map and credits

The base map is the **"day" tile layer from [GTADB.ORG](https://map.gtadb.org)**: GTA VI Map Tiles by GTADB.ORG and contributors, with map artwork by YANIS and the GTA VI Mapping Community. It is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and used unmodified. The credit is shown in the bottom-right corner of the map, as the license requires.

The tiles load straight from GitHub (`raw.githubusercontent.com`), pinned to one revision of [rolux/gtadb.org](https://github.com/rolux/gtadb.org) (see `TILES` in `js/config.js`), so the map needs an internet connection. The jsDelivr CDN can't be used, because it only serves GitHub repos up to 50 MB and this one is about 4 GB. To move to a newer map version, change `GTADB_REVISION` in that file.

The palm background and the map key, compass and seal (`assets/art/`) come from Rockstar's official material and are used here for a private, non-commercial fan project.

Grand Theft Auto and Rockstar Games are trademarks of Take-Two Interactive. This project is not affiliated with them.

The old PDF-based map (`assets/leonida-map.jpg`, `tools/extract_map.py`) is no longer used. Pins saved with it (storage format v1) are not carried over.
