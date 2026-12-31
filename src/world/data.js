// What the game places by hand (Östbanan, the airport, the labels, the signs), in the old board's map units (x east, z south,
// about 44 units per km): world/scale.js and the map's import carry it onto the map, whose own geography is public/map/.

// A few roads of the old board, in its frame: which way each leaves it (world/buses.js LINES) and where the tips' spurs were
// off them (world/land.js TIP_SPEC). The map's own streets are public/map/main/. All but r18 are from OpenStreetMap
// (© OpenStreetMap contributors, ODbL). r0: the old Helsinki road (170) into Borgå, r1: Tjusterbyvägen on as
// Kungsvägen to Borgå, r2: Sköldvik road (148), r3: Pellingevägen, r6: Mäntsälävägen, r7: Tolkisvägen on over the bridge
// as Emsalövägen, r10: Hindhårsvägen west of Tjusterby (the 1531), r18: from the 1551 past Seitlax towards Gäddrag
const TO_BORGA = [[482,123.5],[452,132],[435,135],[421,131.5],[384.5,150],[367.5,139],[345,146.5],[331.5,143.5],[312,120.5],[280,110.5],[260.5,98],[176,87],[148.5,104.5],[120,106.5],[103.5,112],[61,112],[36.5,123],[-17.5,168.5],[-30.5,174],[-48,174],[-75,195.5],[-104,205.5]]
export const E18 = [[1002,-104],[984,-85],[960,-72.5],[918,-67],[802.5,-30],[755.5,-19.5],[707,-1],[670.5,4.5],[617,6.5],[585,18],[546,58.5],[501,139],[483.5,161],[448.5,189.5],[381.5,227],[355,248.5],[327,279.5],[279.5,308.5],[266.5,324.5],[243.5,369.5],[217,397],[188.5,416.5],[147,435.5],[104,462],[47.5,480],[-39,519],[-70.5,543],[-89.5,569.5],[-104,582]]
export const ROADS = {
  // bent a little north at Ölstens, clear of Östbanan's tunnel mouth
  r0: [[662.5,91.5],[578,131.5],[547,135],[506.5,183.5],[450,214.5],[358,241.5],[305.5,288.5],[279.5,305.5],[232,326],[174.5,366.5],[152.5,377],[125.5,402],[-23.5,500.5],[-104,567.5]].flatMap(p => p[0] === 358 && p[1] === 241.5 ? [[430, 217], p] : [p]),
  // (its end at Kungsporten into the roundabout from the west)
  r1: [[342,256],[335.5,215],[336.5,195],[324,167.5], ...TO_BORGA.filter(([x]) => x > 340 && x < 440).reverse(), [446, 129.5], [453, 126.5], [458.5, 126.5]],
  r2: [[-104,263],[-82.5,272],[-49.5,295.5],[3.5,310.5],[58.5,348.5],[120.5,359.5],[166.5,384],[176,399],[183.5,467],[191.5,480.5],[216.5,494.5],[224,503],[229,522.5]],
  r3: [[1144,631],[1131,607.5],[1132.5,587],[1126.5,557.5],[1132.5,528.5],[1112.5,522],[1106.5,511.5],[1105.5,494.5],[1086.5,468],[1092,447],[1093,418.5],[1081.5,402],[1076.5,386.5],[1066.5,345.5],[1056,337],[1025.5,336.5],[1002,323.5],[984,300.5],[972,293.5],[937.5,300],[924,311.5],[908.5,308],[880,287],[845.5,289.5],[820.5,270],[786,279],[765.5,262.5],[754,250],[734,236.5],[714.5,210.5],[690.5,195],[685,182.5],[667.5,176],[636,148.5],[619,112]],
  r6: [[481.5,120],[463,100.5],[422.5,34],[414,-4],[414.5,-43],[403,-76],[411,-104]],
  r7: [[576.5,132],[519,222],[496,267],[447,336],[420.5,382],[420.5,397],[434,414.5],[429,464.5],[423.5,483.5],[429.5,499.5],[430.5,515], [440.5,536],[442.5,554],[467.5,572],[460.5,598],[477.5,626],[491.5,640],[495.5,661.5],[508.5,674.5],[510,708],[518.5,719.5],[540.5,738],[552.5,757.5],[558,771.5],[559.5,795.5],[571,807.5],[570,834.5],[576,860],[578.5,886],[572.5,904]],
  r10: TO_BORGA.filter(([x]) => x <= 343),
  r18: [[776, 400.5], [791, 405], [801, 421], [824.5, 434.5], [845, 455], [865, 474], [876.5, 495.5], [885.5, 515], [905.5, 540.5], [928, 559.5], [944, 578.5], [953.5, 594.5], [960, 610.5], [980.5, 618.5], [999.5, 624], [1011, 640], [1030.5, 646], [1056, 635], [1073, 621.5], [1096, 616.5], [1112, 614], [1126, 612]],
}
// the forest round Hindhår, north of Hindhårsvägen (drawn by hand): its part on the airport plot is felled for the
// airport (p_air0, world/nature.js buildAirForest), the rest stays
export const HINDHAR_FOREST = [
  [[394, 148], [378, 132], [352, 122], [352, 94], [342, 88], [310, 84], [290, 104], [278, 104], [268, 98], [272, 78], [254, 68], [234, 68], [218, 84], [186, 84], [144, 38], [140, 22], [110, 4], [84, -26], [72, -70], [90, -80], [322, -80], [328, -74], [332, -22], [376, 2], [376, 18], [356, 26], [364, 34], [352, 42], [352, 54], [370, 84], [404, 94], [412, 126], [394, 148]],
  [[110, 56], [82, 48], [68, 34], [72, 14], [48, -10], [44, -22], [52, -34], [30, -76], [38, -76], [52, -58], [84, 2], [102, 20], [122, 24], [132, 34], [132, 42], [118, 44], [110, 56]],
]
// Kreppelby, by Jackarbyvägen: where the skyscrapers of the metropolis go (the side quest)
export const KREPPELBY = [972, -42]
// Östbanan (planned, not built): from Helsingfors past Tjusterby, under the E18, through Borgå, then north of the
// bay along Jackarbyvägen past Kreppelby, on to Kotka
export const RAIL = [[-95, 236], [0, 242], [100, 248], [200, 249], [270, 245], [320, 240], [372, 234], [420, 229], [470, 222],
  [520, 206], [566, 186], [610, 170], [650, 162], [700, 158], [760, 151], [805, 148], [845, 156], [877, 151], [897, 135], [912, 113], [922, 92], [930, 72], [938, 53], [950, 33], [966, 17], [985, 9], [1010, 8], [1040, 11], [1075, 15], [1110, 21], [1135, 24]]
export const AIR = { x: 190, y: 12, len: 190, a: 0 }
// road signs by the roads: [text, x, z, facing (radians), kind]; kind 'smallE18' is the green motorway shield
export const SIGNS = [
  ['E18', 150, 430, .3, 'smallE18'], ['E18', 470, 178, .2, 'smallE18'],
  ['Porvoo\nBorgå', 296, 298, .2, 'small'], ['Kullo', 187, 383, -.2, 'small'], ['Tjusterby\nTyysteri', 348, 222, -.1, 'small'],
]

// small place-name signs set by hand on the map (map units, not the old board's): [text, x, z, a (rotation.y, the face
// looking along +z), kind]. Tjusterby's at the corner where Tjusterbyvägen leaves Kungsvägen, on one pole in the grass
// between the two roads, facing traffic coming from the west (the intro film lingers on it, cinematics/game-intro/film/route.js)
export const MAP_SIGNS = [
  ['Tjusterby\nTyysteri', 944.9, 415.6, -2.69, 'small'],
  ['Tolkis\nhamn', 1222.4, 1191.4, Math.PI / 2, 'place'],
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
