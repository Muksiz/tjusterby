// Gamla Borgå at game scale. The widened river and the traffic roads leave less room
// than on the town plan (Porvoo AK 512, pp. 6–7). Keep the forks, the long streets
// up each side of the churchyard, and the short cuts across the slope.
import { toWorld } from './footprint.js'
import { KIND, KINDS } from './lanes.js'

// The cathedral in the current town and in the baked story map.
export const CHURCH_SCALE = .42
export const churchSize = k => ({ w: 43 * k, d: 21 * k })

const street = (pts, kind = KIND.kullersten) => ({ kind, w: KINDS[kind].w, pts })
const alley = pts => street(pts, KIND.grand)

export const OLD_STREETS = [
  // Ågatan and Mellangatan, rising from the bridge road towards the church
  street([[1742, 324], [1732, 304], [1730, 294], [1721, 278], [1715, 271]]),
  street([[1759, 316], [1750, 296], [1746, 289], [1747, 276], [1757, 270], [1777, 263], [1793, 262]]),
  street([[1784, 305], [1774, 287], [1765, 267]]),
  alley([[1727, 311], [1732, 304], [1750, 296], [1774, 287], [1790, 279]]),
  // Kyrkogatan from the west door, past the detached belfry
  street([[1739, 252], [1728, 256], [1724, 266], [1727, 279], [1734, 287], [1746, 289]]),
  // The split below Lilla kyrkan and the lanes round the north side of the hill
  street([[1707, 262], [1715, 251], [1730, 239], [1744, 226], [1761, 218], [1788, 207]]),
  street([[1680, 209], [1698, 201], [1719, 200], [1739, 193], [1767, 198], [1788, 207]]),
  street([[1698, 201], [1706, 221], [1715, 251], [1728, 256]]),
  street([[1719, 200], [1718, 220], [1724, 233], [1730, 239]]),
  alley([[1689, 226], [1706, 221], [1718, 220], [1726, 218]]),
  alley([[1700, 248], [1712, 241], [1724, 233]]),
  alley([[1744, 226], [1749, 213], [1767, 198]]),
  alley([[1739, 193], [1737, 177], [1742, 160]]),
  street([[1694, 202], [1686, 188], [1680, 173]]),
  street([[1671, 193], [1686, 188], [1702, 178], [1721, 175], [1737, 177], [1766, 176]]),
  // East hillside
  street([[1791, 298], [1790, 279], [1793, 262], [1798, 240], [1792, 215]]),
  street([[1788, 268], [1806, 277], [1817, 284], [1822, 287.2]]),
  alley([[1797, 246], [1812, 252], [1830, 248], [1836.5, 246.6]]),
  alley([[1812, 252], [1810, 265], [1806, 277]]),
  street([[1816, 232], [1819, 205], [1809, 189], [1790, 182], [1766, 176]]),
  alley([[1788, 207], [1809, 189], [1812, 183]]),
]

// Pave the square in contiguous strips so each sett stays the same size as on the street.
const square = Array.from({ length: 5 }, (_, i) => {
  const x = 1701 + (i - 2) * 3, z = 198
  return street([[x, z], [x, z + 11]])
})

export function oldTownLanes(lanes, hill) {
  if (globalThis.__core) return lanes.concat(OLD_STREETS)
  // Replace only the imported fragments inside the quarter. The approach
  // from the north already reaches the fork at the top of the hill.
  const keep = lanes.filter(l => !l.pts.every(([x, z]) => x >= 1705 && x <= 1825 && z >= 190 && z <= 328))
  const [x, z, a] = hill
  const at = (u, v) => toWorld({ x, z, a }, u, v)
  const forecourt = [-4.5, -1.5, 1.5, 4.5].map(v => street([at(-25, v), at(-22, v)]))
  return keep.concat(OLD_STREETS, square, forecourt, [
    street([at(-29, 0), at(-25, 0)]),
    street([at(-12.3, 17), at(-12.3, 21), [1757, 270]]),
    alley([at(-11, -11), at(-11, -19), [1744, 226]]),
  ])
}

// Low granite churchyard wall on the graded hilltop, in cathedral-local
// coordinates. Gates face the west steps, south porch and the upper lane.
export const CHURCH_WALLS = [
  { x: -27, z: -8, w: .8, d: 9 }, { x: -27, z: 7.5, w: .8, d: 8 },
  { x: -25.5, z: 11.5, w: 3.8, d: .8 }, { x: -24, z: 15.25, w: .8, d: 7.5 },
  { x: -19.75, z: 19, w: 9.3, d: .8 }, { x: 7.25, z: 15, w: 33.5, d: .8 },
  { x: 24, z: 0, w: .8, d: 30.8 },
  { x: 20.5, z: -15, w: 7, d: .8 }, { x: 17, z: -17, w: .8, d: 4.8 },
  { x: 11, z: -19, w: 12, d: .8 }, { x: 5, z: -17, w: .8, d: 4.8 },
  { x: -2, z: -15, w: 14, d: .8 }, { x: -20, z: -12.5, w: 14, d: .8 },
]
