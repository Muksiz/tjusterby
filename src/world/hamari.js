// Main map, just south of the end of the waterfront road. Local +z runs out to sea.
export const HAMARI_YAW = Math.atan2(.6, .8)
export const hamariAt = (x, z) => [1578 + .8 * x + .6 * z, 844 - .6 * x + .8 * z]
export const SCREEN_X = -3
export const PIER_X = 6
export const BERTHS = [22, 26, 30, 34, 38]
export const summerBoats = winter => winter < .5

// Move the grading and scenery exclusions together with the models.
export function placeHamari(game) {
  game.bar = hamariAt(0, 0)
  game.barFace = hamariAt(11, 1)
  game.barScreen = hamariAt(SCREEN_X, 11)
}
