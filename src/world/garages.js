// Which houses have a garage beside them, and where. No DOM or three.js.
// In Borgå only some of the bigger detached homes; out of town, where a car is needed, most one-family houses, the
// small ones and the red cottages too. The L-shaped house already has a garage, the A-frame's roof comes down where one
// would stand, and the semi-detached and row houses share the 'house' kind with single-family homes.
const BIG = new Set(['frontman', 'allmoge', 'mansard', 'gambrel', 'empire', 'egnahem', 'veranda', 'parstuga'])
const RURAL = new Set([...BIG, 'stuga', 'jugend', 'bungalow', 'nordic', 'funkis', 'pulpet', 'sax', undefined])
// Borgå: this far round its cathedral
export const TOWN_R = 450
// Keep clear of the tower, the deck and the two houses with ladders on a gable.
const LEFT_ONLY = new Set(['jugend', 'nordic', 'allmoge'])
const RIGHT_ONLY = new Set(['egnahem'])
const RED = 0x9e2b22, PALE = 0xf4f2ec
export const GARAGE = { w: 3.6, d: 5.4, h: 2.45 }
// (one in four stands open, with a car of one of these paints inside)
const CARS = [0xb8322a, 0x2f5f8f, 0xd9d9d4, 0x3c4043, 0x3f7a52, 0xd9a825]
// out of town: how far the ground may be under and over the floor [down, up] at the door and behind it, and the floor
// under or over the house's
const DRIVE = [-.45, .3], BACK = [-1.1, .8], STEP = 1

// town: [x, z], the middle of Borgå (without it every house counts as in town)
export function planGarages(houses, { height, roadD, railD, water, free, town = null }) {
  const garages = [], { w, d } = GARAGE
  const radius = Math.hypot(w, d) / 2 + .25
  const occupied = houses.map(h => ({ ...h, radius: Math.hypot(h.w, h.d) / 2 }))
  for (const [i, h] of houses.entries()) {
    const out = town && Math.hypot(h.x - town[0], h.z - town[1]) > TOWN_R
    if (h.kind !== 'house' && !(out && h.kind === 'red')) continue
    if (out ? !RURAL.has(h.style) : !BIG.has(h.style) || h.w * h.d < 27) continue
    // Stable across rebuilds and independent of the order of the houses: one in three in town, two in three out of it.
    const draw = Math.abs(Math.round(h.x * 100) + Math.round(h.z * 100)) % 3
    if (out ? draw === 2 : draw !== 0) continue
    const c = Math.cos(h.a), s = Math.sin(h.a), y = height(h.x, h.z)
    for (const side of LEFT_ONLY.has(h.style) ? [-1] : RIGHT_ONLY.has(h.style) ? [1] : [1, -1]) {
      const offset = side * ((h.w + w) / 2 - .12)
      const x = h.x + offset * c, z = h.z - offset * s
      if (!free(x, z, radius) || railD(x, z) < radius + 8 || roadD(x, z) < radius + .5) continue
      if (occupied.some((o, j) => i !== j && (o.x - x) ** 2 + (o.z - z) ** 2 < (radius + o.radius) ** 2)) continue
      // Keep the sill close to grade even when the house stands on a high plinth. In town the garage keeps the house's
      // height; out of it, on rougher ground, it stands at its own driveway's, its walls reaching down into a slope.
      const floor = out ? height(x + d / 2 * s, z + d / 2 * c) : y
      if (Math.abs(floor - y) > STEP) continue
      let level = true
      for (const u of [-w / 2, 0, w / 2]) for (const v of [-d / 2, 0, d / 2]) {
        const px = x + u * c + v * s, pz = z - u * s + v * c
        const rise = height(px, pz) - floor, [down, up] = out ? v > 0 ? DRIVE : BACK : v > 0 ? [-.25, .25] : [-.65, .65]
        if (water(px, pz) || rise < down || rise > up) level = false
      }
      if (!level) continue
      // (the plain houses' walls are painted pictures: their garages take that paint)
      const wall = h.style ? h.wall : h.kind === 'red' ? RED : PALE
      const pick = Math.abs(Math.round(h.x * 37) + Math.round(h.z * 53))
      const open = pick % 4 === 0, car = CARS[(pick >> 2) % CARS.length]
      const garage = { ...GARAGE, open, car, x, y: floor, z, a: h.a, wall, roof: h.roof >= 0 ? h.roof : 0x3b4045, radius }
      garages.push(garage)
      occupied.push(garage)
      break
    }
  }
  return garages
}
