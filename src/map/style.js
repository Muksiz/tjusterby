// How the map's ground is coloured (issue #89): shared by the import's overview picture and the game's own ground
// textures, so the land far away and the land close by match. No DOM, no three.js.

// the kind of ground, kept in the overview picture's alpha channel for the game's shaders (never 0, so the colour
// under it survives every image decoder)
export const ALPHA = { water: 60, forest: 125, open: 190, hard: 255 }
// [r, g, b, ground]
export const GROUND = [130, 152, 92, ALPHA.open] // land that no area covers
// areas, painted in this order, later over earlier
export const AREA_STYLE = [
  ['meadow', [146, 170, 98, ALPHA.open]], ['farm', [196, 186, 116, ALPHA.open]], ['scrub', [112, 140, 84, ALPHA.forest]],
  ['forest', [62, 104, 62, ALPHA.forest]], ['wetland', [120, 142, 112, ALPHA.open]], ['rock', [150, 146, 136, ALPHA.hard]],
  ['sand', [214, 200, 156, ALPHA.open]], ['res', [158, 168, 122, ALPHA.open]], ['yard', [176, 164, 128, ALPHA.open]],
  ['ind', [168, 166, 158, ALPHA.hard]], ['com', [178, 172, 160, ALPHA.hard]], ['quarry', [160, 150, 132, ALPHA.hard]],
  ['cemetery', [126, 156, 106, ALPHA.open]], ['allot', [150, 166, 110, ALPHA.open]], ['park', [124, 164, 98, ALPHA.open]],
  ['golf', [128, 176, 104, ALPHA.open]], ['pitch', [110, 168, 96, ALPHA.open]], ['marina', [58, 110, 138, ALPHA.water]],
  ['parking', [142, 142, 140, ALPHA.hard]], ['lake', [58, 110, 138, ALPHA.water]], ['tide', [50, 100, 132, ALPHA.water]],
  ['sea', [46, 96, 128, ALPHA.water]], ['pier', [150, 138, 118, ALPHA.hard]],
]
// the areas that are water at sea level (the sea, and river mouths and bays mapped as inland water)
export const SEA_KINDS = ['sea', 'tide', 'marina']
// roads on a picture: [metres wide at least, colour]
export const ROAD_STYLE = {
  motorway: [22, [92, 94, 98]], trunk: [16, [98, 100, 104]], primary: [14, [104, 106, 110]], secondary: [12, [110, 112, 114]],
  tertiary: [10, [116, 118, 120]], unclassified: [7, [124, 124, 122]], residential: [7, [128, 128, 126]], living_street: [6, [132, 130, 126]],
  pedestrian: [5, [150, 144, 132]], service: [4, [136, 134, 130]], track: [3, [150, 136, 108]],
}
export const BUILDING = [186, 170, 150, ALPHA.hard], RAIL = [70, 66, 62], RIVER = [58, 110, 138]
