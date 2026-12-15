// The high-detail set's shared look (issue: first-person and driving assets). No DOM, no three.js.
//
// ONE ART STYLE for every asset here: "warm Nordic realism, painted". Real forms (windows set into the walls, boards,
// tiles, kerbs, branches) with matte, slightly weathered surfaces; colour stays the old assets' colour (the map's
// houses keep their wall and roof paint), only the material gets texture and wear. Rules every asset follows:
//   - sizes are the old asset's own (same footprint, height, orientation: the record it is built from), in map units
//   - nothing is pure white or pure black: paint is off-white, shadows are blue-grey, never black
//   - surfaces are matte (roughness .6-.95); only glass and wet things shine
//   - every texture is tileable, seeded, and drawn at one density: TEXEL texels to a unit (a unit is ~1.35 m)
//   - big forms are geometry, fine grain is a normal map; no texture is bigger than 512 x 512

export const TEXEL = 384 // texels to a map unit, for every tiling surface
export const SKIRT = 1.4 // how far a house's walls reach under its ground point (the old houses' skirt)

export const COLOUR = {
  trim: 0xf3ecd9, // painted joinery: warm off-white, as the old homes' TRIM
  plinth: 0x77736c, // the stone a house stands on
  brick: 0x9a553f,
  glass: 0x2f424d,
  door: 0x4a3428,
  tin: 0x3a3d3f,
  zinc: 0x8d9497,
  wood: 0x8b7355,
  earth: 0x6c5a45,
}

// how a roof's paint reads as a material: dark and grey paint is standing-seam sheet metal, red and brown is clay tile
export function roofKind(rgb) {
  const r = rgb >> 16 & 255, g = rgb >> 8 & 255, b = rgb & 255
  return r > g * 1.25 && r > b * 1.25 && r > 100 ? 'tile' : r > 80 && g < 80 ? 'tile' : 'sheet'
}
