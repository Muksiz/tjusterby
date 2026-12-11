// Lovisa (Loviisa), the second board: the same size as the main one, in its own frame (map units, x east, z south,
// about 44 units per km; the board's north-west corner is at 60.52°N, 25.952°E). The coast, lakes, farmland, rivers,
// the town and the roads come from OpenStreetMap through `scripts/osm-import.py lovisa` (src/mapdata-lovisa.js);
// what the game adds (Östbanan and its station, the labels, the landmarks) is placed by hand here.
// Reached by train: click Borgå station on the main map (world/lovisa.js builds it from public/map/lovisa/).
import { WATER, FARM, TOWN, HARBOUR, RIVERS, OSM_ROADS, OLD_RAIL } from './mapdata-lovisa.js'
export { HARBOUR, OLD_RAIL }

// Lovisaån runs through the town into the bay; Tessjöån and Forsby å are narrower
export const RIVER_DEFS = [
  { id: 'lovisa', pts: RIVERS.lovisa, narrow: 1.5 },
  { id: 'tessjo', pts: RIVERS.tessjo, narrow: 2 },
  { id: 'forsby', pts: RIVERS.forsby, narrow: 1 },
]
// r0: Stora Strandvägen (170) from Borgå through Lovisa towards Kotka, r1: Lappträskvägen (176) north,
// r2: Valkomvägen (178) south to the harbour, r3: Skärgårdsvägen and Atomvägen (1583) to Hästholmen,
// r4: Pernåvägen (1581), r5: Gammelbyvägen and Kabbölevägen (1580), r6: Hardomvägen (1761), r7: Marbyvägen,
// r8: Skogbyvägen to Tessjö
export const ROADS = Object.fromEntries(Object.entries(OSM_ROADS).filter(([id]) => id !== 'e18'))
export const E18 = OSM_ROADS.e18

// Östbanan in from Borgå in the west, north of the E18, to Lovisa station on the town's northern edge, and on east
// towards Kotka (it isn't built in reality either)
export const RAIL = [[-95, -28], [0, -12], [100, 8], [200, 32], [300, 62], [390, 92], [460, 112], [520, 126], [580, 132], [640, 118],
  [700, 86], [760, 46], [820, 22], [900, 10], [1000, 6], [1135, 4]]

export const SITES = {
  // Lovisa station on Östbanan: the building faces the town to the south
  station: [600, 142],
  // Lovisa kyrka, the red brick church on the hill in the middle of town, and the town hall on the square
  church: [590, 236], townhall: [572, 224],
  // Valkom harbour: the quay on the east side of the peninsula, with cranes and a ship
  harbour: [648, 432],
  // the nuclear power station on Hästholmen
  plant: [880, 658],
  // the data centre the player builds on the mainland north-west of Hästholmen, on the plant's power (p_karn)
  dc: [836, 576],
  // Valkom's rubbish heap, west of the quay (p_sophamn), and Lovisa's square, where the riots gather
  dump: [638, 458], square: [584, 226],
  // Svartholm, the sea fortress on its island in the mouth of the bay
  fort: [758, 604],
  // Pernå kyrka, medieval, in Pernå kyrkby
  pernaChurch: [150, 262],
}
// islands too small for the OpenStreetMap import to keep: [x, z, radius]
export const ISLETS = [[...SITES.fort, 9]]

// road signs: [text, x, z, facing (radians), kind]
export const SIGNS = [
  ['E18', 420, 226, .2, 'e18'], ['E18', 760, 104, -.4, 'e18'],
  ['Loviisa\nLovisa', 492, 236, .1, 'place'], ['Pernaja\nPernå', 236, 276, -.6, 'place'], ['Valko\nValkom', 568, 362, 1.4, 'place'],
]

export const LABELS = [
  ['Lovisa', 548, 262, 'big', 'middle'], ['Loviisa', 549, 279, 'sub', 'middle'],
  ['Valkom', 600, 470, 'v', 'middle'], ['Pernå', 110, 268, 'v', 'middle'], ['Tessjö', 797, 140, 'v', 'middle'],
  ['Sarvlax', 365, 220, 'v', 'middle'], ['Hardom', 418, -36, 'v', 'middle'], ['Kuggom', 470, 40, 'v', 'middle'],
  ['Isnäs', 31, 546, 'v', 'middle'], ['Labby', 57, 638, 'v', 'middle'], ['Rönnäs', 153, 673, 'v', 'middle'],
  ['Malmsby', 281, 815, 'v', 'middle'], ['Grevböle', 415, 487, 'v', 'middle'], ['Lappom', 830, 448, 'v', 'middle'],
  ['Hattom', 754, 508, 'v', 'middle'], ['Björnvik', 825, 516, 'v', 'middle'], ['Marby', 1080, 262, 'v', 'middle'],
  ['Kärpnäs', 64, 764, 'v', 'middle'], ['Reimars', 1063, 629, 'v', 'middle'], ['Lillabborrfors', 1070, 26, 'v', 'middle'],
  // Pernå has a Tjusterby of its own: a manor by Pernåviken
  ['Tjusterby gård', 4, 346, 'part', 'middle'],
  ['Hästholmen', 880, 610, 'part', 'middle'], ['Svartholm', 758, 588, 'part', 'middle'],
  ['Lovisaviken', 676, 330, 'sea', 'middle'], ['Pernåviken', 20, 420, 'sea', 'middle'], ['Finska viken', 640, 850, 'sea', 'middle'],
  ['← Borgå 30 km', -72, -46, 'dir', 'start'], ['Kotka 50 km →', 1112, -12, 'dir', 'end'],
]

// The map definition for world/land.js (see MAIN there for what each field means)
export const LOVISA = {
  id: 'lovisa', WATER, FARM, RIVER_DEFS, E18, ROADS, RAIL, SOUNDS: [], ISLETS, SIGNS, LABELS,
  // the old freight line to Lahti and the harbour: no trees or houses on it
  TRACKS: [OLD_RAIL],
  oneRoad: [],
  // a motorway: it goes over every road it crosses
  overCross: Object.keys(ROADS),
  // the rubbish trucks' turning loop at Valkom, beside the heaps (see MAIN.loops in land.js; infra.js routes.sopbil)
  loops: { valkom: ['r2', [622.9, 447.5], -80, false] },
  pads: [[622.9, 447.5, 10, 6, { keep: [12, 12, 0] }], [...SITES.station, 16, 18], [...SITES.church, 9, 8], [...SITES.harbour, 14, 10], [...SITES.plant, 14, 8], [...SITES.dc, 14, 10], [...SITES.pernaChurch, 7, 8], [...SITES.fort, 6, 4]],
  air: null, interchange: false,
  built: { polys: [TOWN, HARBOUR], circles: [[...SITES.plant, 24], [...SITES.fort, 10]], rects: [] },
  paved: [[TOWN, 'rgba(206,199,180,.92)'], [HARBOUR, 'rgba(196,200,193,.95)']], plots: TOWN,
  greens: [[SITES.pernaChurch[0] - 6, SITES.pernaChurch[1] + 10, 30, 20]],
  clear: [], home: [583, 228],
  plaque: ['LOVISA · LOVIISA', 'Skala 1:35 000'],
}
