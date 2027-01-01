// The catalogue of house styles: each one's family (the house's `kind`), its nominal size in map units (w: along the
// front, d: deep, h: to the eaves) and the paints its walls and roof come in. The models are in homes.js, and the map
// import picks among them (scripts/worldmap/houses.js). No three.js.

const FALU = 0x8c2a20, OCHRE = 0xd9a441, BUTTER = 0xf0d37a, CREAM = 0xf1e8d2, WHITE = 0xf2f0ea,
  SAGE = 0x93a889, BLUE = 0x7596b5, TEAL = 0x4f8583, ROSE = 0xd8968a, TERRA = 0xbd6344, GREY = 0xa9b0b2,
  STONE = 0x7d827f, CHARCOAL = 0x3c4042, BLACK = 0x2c2d2e, TIMBER = 0xa97b4f, BRICK = 0xa4503a, TAN_BRICK = 0xc79a67,
  DARK_BRICK = 0x74443a, GREEN = 0x5d7457
const TIN_BLACK = 0x2e3032, TIN_GREY = 0x60676b, TIN_GREEN = 0x3f5f52, TILE_RED = 0x8e3b2b, TILE_BROWN = 0x5d3a2e, TILE_DARK = 0x45312c

// What the walls and roofs in those paints are made of (world/facade.js KIND, by name). The newer houses and the blocks are
// rendered where they aren't brick, the older and the wooden ones have boards. (A roof's seams are modelled: homeKit.js)
const BRICKS = new Set([BRICK, TAN_BRICK, DARK_BRICK]), TILED = new Set([TILE_RED, TILE_BROWN, TILE_DARK])
const RENDERED = new Set(['bungalow', 'lhouse', 'funkis', 'lamell', 'punkt', 'terrass', 'rundhus', 'atrium', 'sax', 'kedja', 'arava'])
const LEVEL = new Set(['jugend', 'empire', 'herrgard', 'spetsvilla', 'torp', 'nordic', 'solhus', 'pulpet'])
export const wallMade = (name, wall) => BRICKS.has(wall) ? 'brick' : RENDERED.has(name) ? 'plaster' : LEVEL.has(name) ? 'clapboard' : 'boards'
export const roofMade = roof => TILED.has(roof) ? 'tiles' : 'sheet'

const style = (kind, w, d, h, walls, roofs) => ({ kind, w, d, h, walls, roofs })

export const HOME_STYLES = {
  // small
  stuga: style('house', 4.2, 3.4, 2.4, [FALU, OCHRE, STONE, GREEN, TIMBER], [TIN_BLACK, TIN_GREEN, TILE_DARK, TIN_GREY]),
  aframe: style('house', 4.8, 5.4, 1, [TIMBER, CHARCOAL, CREAM], [TIN_BLACK, TILE_RED, TIN_GREEN, TILE_BROWN]),
  frontman: style('house', 5.4, 5, 3.9, [BUTTER, ROSE, BLUE, SAGE, CREAM, WHITE, TERRA], [TILE_BROWN, TIN_BLACK, TILE_RED, TIN_GREY]),
  // old
  allmoge: style('house', 10, 4.6, 3.3, [FALU, FALU, OCHRE, BUTTER, GREY], [TIN_BLACK, TILE_RED, TILE_DARK, TIN_GREY]),
  mansard: style('house', 7.4, 5.6, 3.3, [OCHRE, CREAM, SAGE, FALU, WHITE], [TIN_BLACK, TILE_DARK, TIN_GREEN, TIN_GREY]),
  gambrel: style('house', 6.2, 5.2, 3, [FALU, BLUE, BUTTER, WHITE, GREEN], [TIN_BLACK, TILE_BROWN, TIN_GREY]),
  jugend: style('house', 7.2, 5.8, 4.6, [SAGE, ROSE, BUTTER, TEAL, TERRA, CREAM], [TILE_RED, TIN_GREEN, TILE_BROWN, TIN_GREY]),
  empire: style('house', 8.8, 5.4, 3.7, [CREAM, BUTTER, GREY, ROSE, WHITE, BLUE], [TIN_BLACK, TIN_GREY, TIN_GREEN]),
  // new
  bungalow: style('house', 9.6, 5.4, 2.6, [BRICK, TAN_BRICK, DARK_BRICK, CREAM], [TIN_BLACK, TILE_DARK, TILE_BROWN, TIN_GREY]),
  lhouse: style('house', 8.4, 6.8, 2.7, [TAN_BRICK, WHITE, GREY, BRICK, BUTTER], [TIN_BLACK, TILE_BROWN, TILE_RED, TIN_GREY]),
  funkis: style('house', 6.2, 5.2, 5, [WHITE, WHITE, GREY, CHARCOAL, CREAM], [CHARCOAL, TIN_GREY]),
  pulpet: style('house', 6.8, 5, 3.5, [CHARCOAL, BLACK, STONE, WHITE, TEAL], [TIN_BLACK, TIN_GREY]),
  nordic: style('house', 6.8, 4.6, 3.5, [BLACK, CHARCOAL, TIMBER, WHITE], [TIN_BLACK, TIN_GREY]),
  // several homes
  parhus: style('house', 10, 5, 3.5, [BUTTER, BLUE, SAGE, TERRA, WHITE, GREY], [TIN_BLACK, TILE_RED, TILE_BROWN, TIN_GREY]),
  radhus: style('house', 15, 5, 3.6, [BRICK, CREAM, BLUE, FALU, GREY, TAN_BRICK], [TIN_BLACK, TILE_DARK, TILE_BROWN, TIN_GREY]),
  walkup: style('block', 9.8, 6, 5.2, [FALU, BUTTER, CREAM, SAGE, BLUE, WHITE], [TIN_BLACK, TILE_DARK, TIN_GREEN, TIN_GREY]),
  lamell: style('block', 14, 7, 7.6, [BRICK, TAN_BRICK, DARK_BRICK, CREAM, BUTTER], [TIN_BLACK, TIN_GREY, TILE_BROWN]),
  punkt: style('block', 7.8, 7.8, 12.6, [WHITE, TAN_BRICK, BLUE, TERRA, GREY, BRICK], [CHARCOAL, TIN_GREY]),
  terrass: style('block', 12.8, 7.6, 8.2, [WHITE, GREY, CHARCOAL, CREAM, TAN_BRICK], [CHARCOAL, TIN_GREY]),
  // Timber homes, from a croft to a summer villa
  torp: style('house', 4.2, 3.4, 2.25, [TIMBER, FALU, 0x805340, GREEN], [TIN_BLACK, TILE_BROWN, TIN_GREEN, TIN_GREY]),
  veranda: style('house', 6.2, 5.2, 3.05, [BLUE, SAGE, BUTTER, ROSE, FALU], [TIN_GREEN, TIN_BLACK, TILE_RED, TIN_GREY]),
  parstuga: style('house', 10, 4.6, 5.1, [FALU, FALU, OCHRE, 0xb3422d], [TIN_BLACK, TILE_DARK, TIN_GREY]),
  herrgard: style('house', 10, 4.6, 3.78, [BUTTER, CREAM, OCHRE, SAGE], [TIN_GREY, TIN_BLACK, TIN_GREEN]),
  spetsvilla: style('house', 7.2, 5.8, 4.95, [BUTTER, ROSE, CREAM, SAGE, BLUE], [TIN_GREEN, TILE_RED, TIN_BLACK]),
  tradgard: style('house', 10, 5, 3.74, [0x894435, FALU, OCHRE, 0x747e5f], [TIN_GREY, TIN_BLACK, TILE_BROWN]),
  rundhus: style('house', 6.2, 5.2, 5.18, [WHITE, CREAM, 0xefe6c0], [TIN_GREY, CHARCOAL]),
  // Post-war and late 20th century
  egnahem: style('house', 5.4, 5, 3.1, [BUTTER, CREAM, SAGE, BLUE, TERRA, WHITE], [TILE_RED, TIN_BLACK, TILE_BROWN, TIN_GREY]),
  atrium: style('house', 8.4, 6.8, 2.55, [DARK_BRICK, BRICK, TAN_BRICK, CREAM], [TIN_BLACK, CHARCOAL, TIN_GREY]),
  sax: style('house', 9.6, 5.4, 2.8, [TAN_BRICK, BRICK, CREAM, WHITE], [TILE_BROWN, TIN_BLACK, TILE_RED, TIN_GREY]),
  kedja: style('house', 15, 5, 2.65, [WHITE, CREAM, GREY], [CHARCOAL, TIN_GREY]),
  arava: style('block', 9.8, 6, 7.25, [0xe8cda4, 0xc68169, 0xbac2af, BUTTER, CREAM], [TILE_RED, TIN_GREY, TILE_BROWN]),
  // Contemporary coastal houses and wooden town blocks
  skargard: style('house', 6.8, 4.6, 2.65, [BLACK, CHARCOAL, STONE, TIMBER], [TIN_BLACK, TIN_GREY]),
  strandhus: style('house', 5.4, 5, 4.85, [0xb64932, OCHRE, FALU, TERRA], [TIN_BLACK, TILE_DARK]),
  solhus: style('house', 6.2, 5.2, 5.05, [WHITE, CHARCOAL, GREY, STONE], [TIN_BLACK, TIN_GREY]),
  trahus: style('block', 14, 7, 9.7, [OCHRE, TERRA, FALU, 0xca7653], [TIN_BLACK, TILE_BROWN]),
}
