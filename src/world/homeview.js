// The same metres per map unit as walking and driving. Keep all scenery in board
// coordinates until the final transform, including the relief and road widths.
import { PLAYER_HOME, homeWorldToLocal } from './playerhome.js'
import { HOME_LAYOUT } from './homeplan.js'

export const HOME_SCALE = 1.35
export const VIEW_RADIUS = 128
const home = PLAYER_HOME.house

export function nearHome(x, z, radius = VIEW_RADIUS) {
  return (x - home.x) ** 2 + (z - home.z) ** 2 < radius ** 2
}

// Blend the map's graded plot into the slightly larger, level walkable garden.
export function gardenEdge(x, z) {
  const [u, v] = homeWorldToLocal(x, z)
  const { x0, x1, z0, z1 } = HOME_LAYOUT.fence
  return Math.max(x0 - u * HOME_SCALE, u * HOME_SCALE - x1, z0 - v * HOME_SCALE, v * HOME_SCALE - z1 - 2)
}

export function homeTerrain(height) {
  const zero = height(home.x, home.z)
  return (x, z) => {
    if (!nearHome(x, z, 23)) return height(x, z)
    const t = Math.min(1, Math.max(0, (gardenEdge(x, z) - 1.4) / 4))
    return zero - .023 + t * t * (3 - 2 * t) * (height(x, z) - zero + .023)
  }
}
