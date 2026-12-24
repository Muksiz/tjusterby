// Lovisa (Loviisa), the second board, in the old board's frame (map units, x east, z south, about 44 units per km;
// its north-west corner is at 60.52°N, 25.952°E): what the game adds (Östbanan and its station, the labels, the
// landmarks), placed by hand, moved onto the map by the import (scripts/worldmap/lovisasites.js) and the game
// (world/lovisaland.js). Reached by train: click Borgå station on the main map (world/lovisa.js builds it from public/map/lovisa/).

// the old freight line down to the harbour, from OpenStreetMap (© OpenStreetMap contributors, ODbL)
export const OLD_RAIL = [[479,-104],[501,-47],[503.5,-20.5],[497.5,48.5],[500,68.5],[515.5,113.5],[518.5,132],[538,189],[574.5,250.5],[580,294],[589,317.5],[620.5,366],[636.5,381.5],[636,413],[642.5,428.5]]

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
