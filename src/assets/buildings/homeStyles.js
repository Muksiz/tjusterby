// The catalogue of house styles: each one's family (the house's `kind`), its nominal size in map units (w: along the
// front, d: deep, h: to the eaves) and the paints its walls and roof come in. The models are in homes.js, and the map
// import picks among them (scripts/worldmap/houses.js). No three.js.

const FALU = 0x8c2a20, OCHRE = 0xd9a441, BUTTER = 0xf0d37a, CREAM = 0xf1e8d2, WHITE = 0xf2f0ea,
  SAGE = 0x93a889, BLUE = 0x7596b5, TEAL = 0x4f8583, ROSE = 0xd8968a, TERRA = 0xbd6344, GREY = 0xa9b0b2,
  STONE = 0x7d827f, CHARCOAL = 0x3c4042, BLACK = 0x2c2d2e, TIMBER = 0xa97b4f, BRICK = 0xa4503a, TAN_BRICK = 0xc79a67,
  DARK_BRICK = 0x74443a, GREEN = 0x5d7457
const TIN_BLACK = 0x2e3032, TIN_GREY = 0x60676b, TIN_GREEN = 0x3f5f52, TILE_RED = 0x8e3b2b, TILE_BROWN = 0x5d3a2e, TILE_DARK = 0x45312c

const style = (kind, w, d, h, walls, roofs) => ({ kind, w, d, h, walls, roofs })

export const HOME_STYLES = {
  // small
  stuga: style('house', 4.2, 3.4, 2.4, [FALU, OCHRE, STONE, GREEN, TIMBER], [TIN_BLACK, TIN_GREEN, TILE_DARK]),
  aframe: style('house', 4.8, 5.4, 1, [TIMBER, CHARCOAL, CREAM], [TIN_BLACK, TILE_RED, TIN_GREEN, TILE_BROWN]),
  frontman: style('house', 5.4, 5, 3.9, [BUTTER, ROSE, BLUE, SAGE, CREAM, WHITE, TERRA], [TILE_BROWN, TIN_BLACK, TILE_RED]),
  // old
  allmoge: style('house', 10, 4.6, 3.3, [FALU, FALU, OCHRE, BUTTER, GREY], [TIN_BLACK, TILE_RED, TILE_DARK]),
  mansard: style('house', 7.4, 5.6, 3.3, [OCHRE, CREAM, SAGE, FALU, WHITE], [TIN_BLACK, TILE_DARK, TIN_GREEN]),
  gambrel: style('house', 6.2, 5.2, 3, [FALU, BLUE, BUTTER, WHITE, GREEN], [TIN_BLACK, TILE_BROWN, TIN_GREY]),
  jugend: style('house', 7.2, 5.8, 4.6, [SAGE, ROSE, BUTTER, TEAL, TERRA, CREAM], [TILE_RED, TIN_GREEN, TILE_BROWN]),
  empire: style('house', 8.8, 5.4, 3.7, [CREAM, BUTTER, GREY, ROSE, WHITE, BLUE], [TIN_BLACK, TIN_GREY, TIN_GREEN]),
  // new
  bungalow: style('house', 9.6, 5.4, 2.6, [BRICK, TAN_BRICK, DARK_BRICK, CREAM], [TIN_BLACK, TILE_DARK, TILE_BROWN]),
  lhouse: style('house', 8.4, 6.8, 2.7, [TAN_BRICK, WHITE, GREY, BRICK, BUTTER], [TIN_BLACK, TILE_BROWN, TILE_RED]),
  funkis: style('house', 6.2, 5.2, 5, [WHITE, WHITE, GREY, CHARCOAL, CREAM], [CHARCOAL, TIN_GREY]),
  pulpet: style('house', 6.8, 5, 3.5, [CHARCOAL, BLACK, STONE, WHITE, TEAL], [TIN_BLACK, TIN_GREY]),
  nordic: style('house', 6.8, 4.6, 3.5, [BLACK, CHARCOAL, TIMBER, WHITE], [TIN_BLACK]),
  // several homes
  parhus: style('house', 10, 5, 3.5, [BUTTER, BLUE, SAGE, TERRA, WHITE, GREY], [TIN_BLACK, TILE_RED, TILE_BROWN]),
  radhus: style('house', 15, 5, 3.6, [BRICK, CREAM, BLUE, FALU, GREY, TAN_BRICK], [TIN_BLACK, TILE_DARK, TILE_BROWN]),
  walkup: style('block', 9.8, 6, 5.2, [FALU, BUTTER, CREAM, SAGE, BLUE, WHITE], [TIN_BLACK, TILE_DARK, TIN_GREEN]),
  lamell: style('block', 14, 7, 7.6, [BRICK, TAN_BRICK, DARK_BRICK, CREAM, BUTTER], [TIN_BLACK, TIN_GREY, TILE_BROWN]),
  punkt: style('block', 7.8, 7.8, 12.6, [WHITE, TAN_BRICK, BLUE, TERRA, GREY, BRICK], [CHARCOAL, TIN_GREY]),
  terrass: style('block', 12.8, 7.6, 8.2, [WHITE, GREY, CHARCOAL, CREAM, TAN_BRICK], [CHARCOAL, TIN_GREY]),
}
