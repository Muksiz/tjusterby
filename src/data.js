// Geography in map units (x east, z south, about 44 units per km). The coast, lakes, farmland, rivers,
// town areas and roads come from OpenStreetMap through scripts/osm-import.py (src/mapdata.js);
// what the game adds (Östbanan, the airport, the labels) is placed by hand here.
import { WATER as OSM_WATER, FARM, BORGA, REF, OSM_ROADS } from './mapdata.js'
export { FARM, BORGA, REF }
// water left out of the OSM extract: the two little reedy ponds south of Tolkis bollplan (one polygon, every point
// inside this box), so the ground there is dry
const DROP_WATER = [[396, 358, 426, 390]]
export const WATER = OSM_WATER.filter(R => !DROP_WATER.some(([x0, z0, x1, z1]) =>
  R.every((v, i) => i % 2 ? v >= z0 && v <= z1 : v >= x0 && v <= x1)))

export const E18 = OSM_ROADS.e18
// r0: old Helsinki road (170) into Borgå, r1: Tjusterbyvägen, carried on as Kungsvägen to Borgå (OSM's r5 east of
// Tjusterby, so the two make one road that bends round), r2: Sköldvik road (148), r3: Pellingevägen, r4: Lovisavägen,
// r6: Mäntsälävägen, r7: Tolkisvägen, carried on over the bridge as Emsalövägen (OSM's r8, which overlaps r7's last
// stretch, so the two would lie on top of each other), r9: Västra Mannerheimleden (55) from Kungsporten under the E18
// into Borgå, r10: Hindhårsvägen (OSM's r5 on west of Tjusterby, the 1531, past Hindhår to Hagalund),
// r11: Jackarbyvägen (road 1571, from Borgå east past Kreppelby and Jackarby), r12: the road from Hax to Mäntsälävägen
// Jackarbyvägen is not in the OpenStreetMap extract: traced from a map, so it is approximate
export const JACKARBY = [[686, 74], [712, 64], [740, 62], [772, 74], [790, 96], [800, 120], [816, 133], [840, 138], [864, 135], [882, 121],
  [896, 100], [906, 78], [914, 56], [924, 36], [936, 16], [952, 2], [968, -8], [982, -12], [1000, -12], [1018, -11], [1042, -8], [1066, -6], [1092, -2], [1116, 2], [1140, 5]]
export const ROADS = {
  // bent a little north at Ölstens, clear of Östbanan's tunnel mouth
  r0: OSM_ROADS.r0.flatMap(p => p[0] === 358 && p[1] === 241.5 ? [[430, 217], p] : [p]),
  // (its end at Kungsporten into the roundabout from the west)
  r1: [...OSM_ROADS.r1.slice(0, -1), ...OSM_ROADS.r5.filter(([x]) => x > 340 && x < 440).reverse(), [446, 129.5], [453, 126.5], [458.5, 126.5]],
  r2: OSM_ROADS.r2, r3: OSM_ROADS.r3, r4: OSM_ROADS.r4,
  r6: OSM_ROADS.r6, r7: [...OSM_ROADS.r7.slice(0, -1), ...OSM_ROADS.r8.slice(1)], r9: OSM_ROADS.r9,
  r10: OSM_ROADS.r5.filter(([x]) => x <= 343), r11: JACKARBY,
  // r12: the road from Hax east to Mäntsälävägen (placed from a map; land.js carries its end on to meet r6)
  r12: [[364, 30], [384, 34], [402, 37], [417, 38]],
  // r13: the way in to Biltema (SITES.biltema), off the way in to Kungsporten's car park (r14) between the roundabout
  // and the car park: south, then west between the car park and the E18, and up into the lane in front of Biltema's
  // bays (only there once Biltema is built)
  r13: [[467.1, 143.6], [467.5, 151], [464, 160], [457, 166], [447, 175.5], [439.5, 181.5], [433.5, 183.5], [430.5, 181], [427.5, 177.5]],
  // placed from a map: r15: the 1541 from the old Helsinki road
  // (leaving it a little west of Ölstens) south past Tolkkinen to Tolkisvägen; r16: the 1551 south from Pellingevägen past Hummelsund and Vessölandet to
  // Sondby; r17: Kråkövägen, out to Kråkö and round the island; r18: from the 1551 past Seitlax, Barnens by, Fagersta
  // and Strandby towards Voolahti and Gäddrag
  r15: [[402.1, 225.4], [403, 238], [406.5, 252], [411.5, 265], [423.5, 280], [434, 296.5], [443.5, 310], [455, 324]],
  r16: [[769, 266], [781.5, 282.5], [781.5, 305.5], [781.5, 331], [790.5, 356.5], [785.5, 383], [776, 400.5], [759.5, 413], [756, 430.5], [763.5, 453.5], [758.5, 477.5], [754, 504], [756.5, 527], [773, 543.5], [780, 568], [781.5, 593.5], [794, 621], [818, 642], [841, 660], [857.5, 678], [872.5, 694], [889.5, 717.5], [899, 740], [917, 746], [935.5, 742], [959, 745], [984.5, 753.5], [1011, 754.5], [1032, 754.5], [1044, 757]],
  r17: [[759.5, 413], [738, 398.5], [714, 388.5], [689.5, 371.5], [664.5, 360], [646, 356.5], [638, 339], [627, 324], [604, 309], [583, 311], [570.5, 327.5], [574.5, 347], [563.5, 365], [570.5, 384], [589, 391], [615, 392], [632, 378.5], [640.5, 364], [646, 356.5]],
  r18: [[776, 400.5], [791, 405], [801, 421], [824.5, 434.5], [845, 455], [865, 474], [876.5, 495.5], [885.5, 515], [905.5, 540.5], [928, 559.5], [944, 578.5], [953.5, 594.5], [960, 610.5], [980.5, 618.5], [999.5, 624], [1011, 640], [1030.5, 646], [1056, 635], [1073, 621.5], [1096, 616.5], [1112, 614], [1126, 612]],
  // Borgnäsvägen (1492), north-west from Hindhår through the forest to the board's edge (traced from a map): r19 the
  // bit at Hindhår, r20 the rest, which the airport's earthworks take away (infra cutRoad: cones close what is left)
  r19: [[141.5, 53.5], [148, 57.5], [155, 60.5], [161, 66.5], [164, 74], [164.5, 82.5], [165, 86.5]],
  r20: [[46, -86], [48.5, -79], [50.5, -74.5], [57, -67.5], [60, -63.5], [62, -59], [64.5, -54.5], [68.5, -45.5], [72.5, -36], [75, -26.5], [79.5, -18], [85, -10.5], [92, -4.5], [96.5, 3.5], [101, 11.5], [109, 14], [116.5, 14.5], [124.5, 15.5], [131.5, 20.5], [136, 27.5], [138, 36.5], [138, 45.5], [141.5, 53.5]],
  // the road down to the bar in Hammars (from a sketch), ending in its car park: r21 the bit at the Gammelbacka road, r22 the rest, which goes
  // under the water when Hammars floods (infra cutRoad: cones close what is left)
  r21: [[525.5, 211.5], [529.5, 216], [534, 218], [538.5, 220.5]],
  r22: [[538.5, 220.5], [543.5, 222.5], [548, 225], [552.5, 228], [556.5, 232.5], [558.5, 237.5], [558.5, 242.5], [559, 247.5], [560, 252.5], [560.5, 257.5], [559, 262], [557.5, 266.5], [556.5, 271.5], [557, 276.5], [557, 279.4]],
  // Kungsporten's roundabout: r14 the way in to the car park, off it into the car park's east end;
  // r23 the way in to the Snigel petrol station (SITES.snigel), off it to the north-east
  r14: [[461.8, 148.8], [466.8, 138.2]],
  r23: [[487.92, 100.12], [485.9, 105.8], [484.5, 110.5], [482, 115.5]],
}
// the forest round Hindhår, north of Hindhårsvägen (drawn by hand): its part on the airport plot is felled for the
// airport (p_air0, world/nature.js buildAirForest), the rest stays
export const HINDHAR_FOREST = [
  [[394, 148], [378, 132], [352, 122], [352, 94], [342, 88], [310, 84], [290, 104], [278, 104], [268, 98], [272, 78], [254, 68], [234, 68], [218, 84], [186, 84], [144, 38], [140, 22], [110, 4], [84, -26], [72, -70], [90, -80], [322, -80], [328, -74], [332, -22], [376, 2], [376, 18], [356, 26], [364, 34], [352, 42], [352, 54], [370, 84], [404, 94], [412, 126], [394, 148]],
  [[110, 56], [82, 48], [68, 34], [72, 14], [48, -10], [44, -22], [52, -34], [30, -76], [38, -76], [52, -58], [84, 2], [102, 20], [122, 24], [132, 34], [132, 42], [118, 44], [110, 56]],
]
// Kreppelby, by Jackarbyvägen: where the skyscrapers of the metropolis go (the side quest)
export const KREPPELBY = [972, -42]
// farms along Hindhårsvägen between Tjusterby and Hindhår, and west of Hindhår
export const HAMLETS = [[242, 120], [214, 70], [122, 120], [80, 92]]
// Östbanan (planned, not built): from Helsingfors past Tjusterby, under the E18, through Borgå, then north of the
// bay along Jackarbyvägen past Kreppelby, on to Kotka
export const RAIL = [[-95, 236], [0, 242], [100, 248], [200, 249], [270, 245], [320, 240], [372, 234], [420, 229], [470, 222],
  [520, 206], [566, 186], [610, 170], [650, 162], [700, 158], [760, 151], [805, 148], [845, 156], [877, 151], [897, 135], [912, 113], [922, 92], [930, 72], [938, 53], [950, 33], [966, 17], [985, 9], [1010, 8], [1040, 11], [1075, 15], [1110, 21], [1135, 24]]
export const AIR = { x: 190, y: 12, len: 190, a: 0 }
// road signs by the roads: [text, x, z, facing (radians), kind]; kind 'e18' is the green motorway shield
export const SIGNS = [
  ['E18', 150, 430, .3, 'e18'], ['E18', 470, 178, .2, 'e18'],
  ['Porvoo\nBorgå', 296, 298, .2, 'place'], ['Kullo', 187, 383, -.2, 'place'], ['Tjusterby\nTyysteri', 348, 222, -.1, 'place'],
]

// small place-name signs set by hand on the map (map units, not the old board's): [text, x, z, a (rotation.y, the face
// looking along +z), kind]. Tjusterby's at the corner where Tjusterbyvägen leaves Kungsvägen, on one pole in the grass
// between the two roads, facing traffic coming from the west (the intro film lingers on it, src/film/route.js)
export const MAP_SIGNS = [
  ['Tjusterby\nTyysteri', 944.9, 415.6, -2.69, 'small'],
]

export const LABELS = [
  ['Borgå', 640, 52, 'big', 'start'], ['Porvoo', 641, 69, 'sub', 'start'], ['Kokonbacken', 612, 214, 'v', 'middle'],
  ['Tjusterby', 300, 150, 'big', 'middle'], ['Tyysteri', 300, 167, 'sub', 'middle'],
  ['Sköldvik', 228, 628, 'big', 'middle'], ['Kilpilahti', 228, 645, 'sub', 'middle'],
  ['Kullo', 165, 330, 'v', 'middle'], ['Blinkon', 256, 296, 'v', 'middle'], ['Åminsby', 308, 345, 'v', 'middle'],
  ['Söderveckoski', 58, 134, 'v', 'middle'], ['Hindhår', 172, 66, 'v', 'middle'], ['Hammars', 563, 255, 'v', 'middle'],
  ['Haiko', 511, 342, 'v', 'middle'], ['Tolkis', 437, 387, 'v', 'middle'], ['Kroksnäs', 632, 422, 'v', 'middle'],
  ['Seitlax', 831, 443, 'v', 'middle'], ['Hummelsund', 750, 487, 'v', 'middle'], ['Kringelmalm', 110, 636, 'v', 'middle'],
  ['Orrby', 507, 657, 'v', 'middle'], ['Ölstens', 452, 262, 'v', 'middle'], ['Gammelbacka', 548, 202, 'v', 'middle'],
  // placed from a map: Hax (Haksi) west of Mäntsälävägen, with its own road out to it (r12); Saxby (Saksala) by Borgå å,
  // with Strömsbergs kraftverk; Box out on the E18 towards Helsingfors, where the excavators live
  ['Hax', 392, 18, 'v', 'middle'], ['Saxby', 450, -32, 'v', 'middle'], ['Box', -50, 512, 'v', 'middle'],
  ['Strömsberg', 522, -2, 'part', 'middle'], ['Teleberget', 537, 273, 'part', 'middle'],
  // parts of Borgå (`part`): labelled like villages, but no village houses are built around them
  ['Kungsporten', 452, 146, 'part', 'middle'],
  ['Vårberga', 714, 142, 'part', 'middle'],
  // always winter here, under glass (world/snowglobe.js)
  ['Snäckviken', 716, 694, 'part', 'middle'],
  ['Kreppelby', 1000, -24, 'part', 'middle'],
  ['Kråkö', 640, 350, 'isl', 'middle'], ['Svinö', 636, 262, 'isl', 'middle'], ['Emsalö', 480, 560, 'isl', 'middle'],
  ['Borgåfjärden', 600, 620, 'sea', 'middle'], ['Finska viken', 760, 850, 'sea', 'middle'],
  ['← Helsingfors 50 km', -72, 222, 'dir', 'start'], ['Kotka 80 km →', 1112, 40, 'dir', 'end'],
  // the train goes on to Lovisa, the second board (click Borgå station)
  ['Lovisa 30 km →', 1112, 58, 'dir', 'end'],
]
