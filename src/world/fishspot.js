// The fishing spot in the bay east of the Sköldvik berth: where its boats, anglers and holes go, with no three.js or DOM
// (tested in tests/fishspot.test.js). fishing.js draws them. In summer anglers fish from anchored rowboats and one
// from the shore; in winter ice fishers sit by holes in the ice, one more drills a new hole, and there is a kicksled.

// the spot: its middle and how far from it things go
export const FISH_SPOT = { x: 490, z: 500, r: 16 }
// how deep in the water (sdf below this: negative is water) a boat and a hole must be, and how far apart they keep
// seat: how far a fisher sits from their hole; stand: how far the driller stands from the auger
export const FISH = { boatSdf: -5, holeSdf: -2.5, boatGap: 10, holeGap: 4.5, boats: 2, holes: 3, seat: .68, stand: .33 }

// a point within r of the spot that passes ok and keeps gap from every one in taken, or null after enough tries
function pick(rnd, ok, taken, gap, r = FISH_SPOT.r) {
  for (let i = 0; i < 400; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r
    const x = FISH_SPOT.x + Math.cos(a) * d, z = FISH_SPOT.z + Math.sin(a) * d
    if (ok(x, z) && taken.every(p => Math.hypot(p.x - x, p.z - z) >= gap)) return { x, z }
  }
  return null
}

// sdf(x, z): the land's signed distance to the shore (negative in the water); rnd: a seeded random source (0..1).
// Each thing has x, z and a, its heading (the way it faces, as an angle about y: 0 faces +x).
// boats: rowboats at anchor, each with 1 or 2 anglers; shore: an angler on the bank nearest the spot, facing it (or null);
// holes: each with its ice fisher sitting FISH.seat from it, facing it (fisher); drill: where someone is drilling a new
// hole, standing FISH.stand from it facing it (person), or null; sled: a kicksled left by one of the holes
export function fishingPlan(sdf, rnd) {
  const boats = [], holes = []
  for (let i = 0; i < FISH.boats; i++) {
    const p = pick(rnd, (x, z) => sdf(x, z) < FISH.boatSdf, boats, FISH.boatGap)
    if (p) boats.push({ ...p, a: rnd() * Math.PI * 2, anglers: 1 + (i % 2) })
  }
  const wet = (x, z) => sdf(x, z) < FISH.holeSdf
  for (let i = 0; i < FISH.holes; i++) {
    const p = pick(rnd, wet, holes, FISH.holeGap)
    if (!p) continue
    // the fisher sits on the side away from the spot's middle (they face in, more or less), on the ice too
    let a = Math.atan2(FISH_SPOT.z - p.z, FISH_SPOT.x - p.x) + (rnd() - .5) * 1.2
    const at = b => ({ x: p.x - Math.cos(b) * FISH.seat, z: p.z - Math.sin(b) * FISH.seat })
    if (!wet(at(a).x, at(a).z)) a += Math.PI
    holes.push({ ...p, a: rnd() * Math.PI, fisher: { ...at(a), a } })
  }
  // the driller: a new hole as far from the others as the holes keep, standing on the side away from the middle
  let drill = null
  const dp = pick(rnd, wet, [...holes, ...holes.map(h => h.fisher)], FISH.holeGap)
  if (dp) {
    let a = Math.atan2(FISH_SPOT.z - dp.z, FISH_SPOT.x - dp.x)
    const at = b => ({ x: dp.x - Math.cos(b) * FISH.stand, z: dp.z - Math.sin(b) * FISH.stand })
    if (!wet(at(a).x, at(a).z)) a += Math.PI
    drill = { ...dp, person: { ...at(a), a } }
  }
  const all = [...holes, ...holes.map(h => h.fisher), ...(drill ? [drill, drill.person] : [])]
  // the sled: beside the first hole's fisher, out of the way
  let sled = null
  if (holes.length) {
    const f = holes[0].fisher
    for (let k = 0; k < 12 && !sled; k++) {
      const b = f.a + Math.PI / 2 + k * Math.PI / 6, x = f.x + Math.cos(b) * 2.6, z = f.z + Math.sin(b) * 2.6
      if (wet(x, z) && all.every(p => Math.hypot(p.x - x, p.z - z) >= 1.8)) sled = { x, z, a: f.a + rnd() - .5 }
    }
  }
  return { boats, shore: shoreAngler(sdf), holes, drill, sled }
}

// the angler on the shore: on the bank nearest the spot's middle, a little up from the water's edge, facing the spot
export function shoreAngler(sdf, reach = 60) {
  let best = null
  for (let k = 0; k < 48; k++) {
    const b = k / 48 * Math.PI * 2, c = Math.cos(b), s = Math.sin(b)
    for (let d = 2; d < reach; d += .5) {
      const x = FISH_SPOT.x + c * d, z = FISH_SPOT.z + s * d
      if (sdf(x, z) > 1.2) { if (!best || d < best.d) best = { x, z, d, a: b + Math.PI }; break }
    }
  }
  return best && { x: best.x, z: best.z, a: best.a }
}
