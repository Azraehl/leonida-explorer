// Place names from Rockstar's official Leonida map (read off the PDF, checked by eye).
// Positions are the label centers in PDF pixels (3508x4961 scan), converted to game
// meters with the same fit used for the grid. Kind sets the style and size.
const RAW = `
c|LUMMOX COUNTY|1742|1048
c|LEONARD COUNTY|2450|1805
c|KELLY COUNTY|1489|1978
c|VICE-DALE COUNTY|2532|2834
c|MARIANA COUNTY|1446|3584
t|Bonanza|1690|764
t|Grayson|1334|1132
t|Millport|2310|1192
t|Draper Island|863|1525
t|Waning~Sands|2593|1633
t|PORT~GELLHORN|1068|1797
t|Ambrosia|1944|1794
t|Belville|2307|1983
t|Capri|1010|2614
t|VICE CITY|2347|2578
t|VICE BEACH|2987|2430
t|VCIA|1982|2817
t|Grassrivers|1597|3261
t|Watson~Bay|1518|3459
t|HAMLET|1968|3372
t|Southwind|1149|4180
t|Mile Zero~Air Station|969|4255
t|Key Lento|2002|4078
a|HYDE ISLAND|2013|634
a|SAINT ATTAWAY~ISLANDS|1853|716
a|FRAMPTON~ISLANDS|2259|785
a|FEATHERSTONE ISLANDS|1334|833
a|MOREAU|1809|878
a|EAST LUMMOX~COUNTY|2238|935
a|MOUNT KALAGA NATIONAL PARK|1746|1168
a|SOUTH WEST~LUMMOX COUNTY|1346|1233
a|ZEPHYR ISLANDS|878|1305
a|NORTH~LEONARD COUNTY|2097|1293
a|RICHARD BAREBONE~STATE PARK|2508|1357
a|LITTLE HARDIN~ISLAND|2716|1275
a|NORTH~KELLY COUNTY|1724|1425
a|MANIFEST~CANYON|1368|1497
a|FROGSWATER|1556|1732
a|VINEWOOD BEACH|2770|1689
a|WILD HOG~POINT|866|1950
a|SANDBARS|500|2023
a|EMERALD~SPRINGS|1613|2099
a|LEAF LINKS|2722|2086
a|CRUDE ISLANDS|663|2178
a|SOUTH~LEONARD COUNTY|2128|2160
a|DECOR~DISTRICT|2547|2161
a|WASHINGTON~ISLAND|2910|2160
a|PENMARCH ISLE|2802|2205
a|WASHINGTON BEACH|3033|2215
a|GELLHORN|1237|2227
a|STOCKYARD|2536|2240
a|OLDBY~ISLAND|2933|2277
a|LA PERLE|2386|2312
a|RIALTO~ISLANDS|2688|2323
a|BUCKSKIN~SWAMP|1685|2353
a|CASANOVA~ISLAND|2789|2351
a|BAYSIDE|2523|2347
a|CATALAN~ISLAND|2623|2391
a|VESPUCCI~ISLAND|2716|2415
a|BALSERO|2055|2478
a|ROCKRIDGE|2290|2470
a|CROSSTOWN|2448|2462
a|FLAM|2520|2501
a|STARFISH~ISLAND|2754|2551
a|SOUTH~KELLY COUNTY|1382|2505
a|LITTLE CUBA|2315|2637
a|DOWNTOWN|2460|2646
a|SALTON|2178|2676
a|WAXMAN ISLAND|2703|2637
a|OCEAN BEACH|3022|2588
a|WEST~VICE-DALE COUNTY|1598|2652
a|BELPOINT|617|2716
a|PORT VICE CITY|2825|2750
a|BREAKWATER QUARRY|1519|2879
a|TEQUESTA|2362|2935
a|TEQUESTA~RETREAT|2554|2924
a|DALTON ISLAND|3031|2934
a|GLORIANA KEY|2794|3082
a|BIG PINE|1382|3068
a|BLUEGRASS|1968|3116
a|BOBCAT~KEY|1157|3160
a|PEACOCK BAY|2329|3148
a|CATALAN KEY|2555|3162
a|SOUTHSIDE|2189|3198
a|SOUTH~VICE-DALE|2168|3331
a|PELICAN~VALLEY|1830|3595
a|CORSAIR~KEY|2371|3623
a|SHOELESS~KEYS|2121|3718
a|RIQUEZAS KEYS|765|4063
a|GOOSE KEY|978|4142
a|PERMIT KEYS|1278|4130
a|MAROON~KEY|1581|4208
a|ABISMO KEY|1580|4364
o|Atlantic Ocean|3065|1610
o|Gulf Of Leonida|456|3149
w|Partridge Bay|2214|644
w|Okchiloha Bay|1532|704
w|Moreau River|1960|781
w|San Malo Bay|1162|1110
w|Lake~Tallaloko|2212|1063
w|Lake~Leonida|2122|1588
w|Draper Bay|890|1736
w|Borrachero Sound|793|2050
w|Burial~Creek|1256|2348
w|Capri Sound|763|2515
w|Tortoise~Lake|1094|2578
w|Nehrling River|1336|2742
w|Three Toe~Lake|1679|2750
w|Bobcat Bight|974|2925
w|Catalan Bay|2914|2853
w|Tola Bay|1210|3100
w|Pelican River|1620|3425
w|Gullet Marsh|1765|3500
w|Peregrine Bay|2252|3614
w|Leonida Bay|1320|3731
w|Cottonmouth~Lake|1790|3758
w|Gambit Bay|1969|3856
w|Leonida Straits|1047|4579
p|MacAlister~Gold Mine|1650|896
p|Tallaloko~Lakeside Resort|2116|965
p|Mount Hailes~Country Club|2329|1395
p|Father Scrumpy's~Red Apple Orchard|1226|1477
p|Thrillbilly~Mud Club|1681|1590
p|Ambrosia~Raceway Park|1894|1552
p|Sabal Palms|2470|1632
p|Ambrosia~Rodeo~Association|1851|1669
p|Evergreen Mall~of Waning Sands|2523|1739
p|Wild Hog~Airfield|934|1888
p|Howe Dairy|1530|1891
p|Tucker's~Citrus Farms|1660|1918
p|Allied~Crystal|1925|1872
p|Chateau~Cellerica|2220|1910
p|Cellerica|2288|2037
p|Gellhorn~Raceway|1052|2172
p|Leonida~State Prison|1414|2291
p|Fleeca~Field|2229|2421
p|Tisha-Wocka~Flea Market|1940|2485
p|Salton Memorial~Island|2744|2470
p|Sahara~Arena|2531|2558
p|VICE CITY INTERNATIONAL AIRPORT|1983|2855
p|Vice City~Oceanarium|2586|3028
p|Sahara Network~Data Center|1615|3060
p|Courtland~Park|2507|3095
p|Henry J Edwards~Airport|1272|3239
p|Peacock~Estates|2313|3248
p|Hamlet~Correctional~Institution|1932|3307
p|Paradise~RV Park|1654|3342
p|Boone~Speedway|1923|3432
p|T.H. Power~Station|2207|3495
`;

// Text height in game meters (PDF px x 4.384), and the on-screen size range per kind.
export const KINDS = {
  c: { meters: 330, min: 11, max: 56 },
  t: { meters: 190, min: 10, max: 30 },
  o: { meters: 170, min: 10, max: 26 },
  a: { meters: 115, min: 9, max: 20 },
  w: { meters: 100, min: 9, max: 18 },
  p: { meters: 75, min: 9, max: 14 },
};

/** PDF pixel → game meters (affine fit from the grid registration). */
export function pdfToMeters(px, py) {
  return { x: 4.38275 * px + 0.000119 * py - 11298.66, y: 0.000415 * px - 4.384 * py + 11669.97 };
}

export const PLACES = RAW.trim().split('\n').map((line) => {
  const [kind, name, px, py] = line.split('|');
  return { kind, name: name.replace(/~/g, "\n"), ...pdfToMeters(+px, +py) };
});

/** On-screen font size for a label, or 0 when it should be hidden at this scale. */
export function labelSize(kind, pxPerMeter) {
  const k = KINDS[kind];
  const size = k.meters * pxPerMeter;
  return size < k.min ? 0 : Math.min(k.max, size);
}

// Artwork from the printed map, cut out of the PDF (box in PDF pixels: left, top, right, bottom).
// Rockstar's artwork: fine for private use, remove before hosting the map publicly.
export const ART = [
  { src: 'assets/art/map-key.jpg', box: [292, 340, 796, 981] }, // VISIT LEONIDA map key
  { src: 'assets/art/seal.png', box: [2402, 3824, 3167, 4538] }, // Great Seal + state name
  { src: 'assets/art/compass.png', box: [450, 3295, 725, 3595] }, // compass rose
].map(({ src, box: [l, t, r, b] }) => {
  const nw = pdfToMeters(l, t);
  const se = pdfToMeters(r, b);
  return { src, west: nw.x, north: nw.y, east: se.x, south: se.y };
});
