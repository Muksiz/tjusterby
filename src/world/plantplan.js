// Where the standing grass and grain grow (world/plants.js draws them): tile by tile round the camera, each tile the
// same every time (its own seeded dice). Grain on the farmland's crop pixels, tufts on the meadows, nothing anywhere
// else. No DOM, no three.js.
import { PITCH } from './land.js'
import { rng } from './geo.js'
import { KIND, KINDS } from './paint.js'

export const TILE = 40
// what grows on each kind of ground (paint.js KINDS): -1 nothing, 0 grass, 1 + crop grain
export const GROWS = Int8Array.from(KINDS, k => k === 'meadow' ? 0 : k.startsWith('farm') ? 1 + +k.slice(4) : -1)
export const growsAt = kind => GROWS[kind] ?? GROWS[KIND.meadow]
// the clumps' spacing [along x, along z] on each quality
export const STEPS = {
  high: { grass: [1.7, 1.7], grain: [.95, 1.2] },
  low: { grass: [2.6, 2.6], grain: [1.4, 1.7] },
}
// the most clumps a tile can hold at spacing [sx, sz]
export const tileCells = ([sx, sz]) => Math.ceil(TILE / sx) * Math.ceil(TILE / sz)

// how far a clump reaches out from its middle, the tips of its leaning blades included
export const TUFT = .85
// Is (x, z) clear of the roads and the railway for something that reaches `reach` out from there? roadD, laneD, railD: how
// far off their edges; fill(x, z): a junction's asphalt, which roadD doesn't cover. A dirt road's edge fades out over the
// ground (roadsurface.js DIRT_FADE), and a lane widens where it meets a road (lanes.js FLARE_W). The railway's bank
// (infra.js, its foot BANK out) is higher than the ground the clumps stand on
const FADE = .5, NEAR_ROAD = 4, MOUTH = 1
export const BANK = 14
export function offWays({ roadD, laneD, railD, fill }) {
  return (x, z, reach = TUFT, bank = BANK) => {
    const d = roadD(x, z)
    if (d < reach + FADE || laneD(x, z) < reach + (d < NEAR_ROAD ? MOUTH : 0) || railD(x, z) < bank) return false
    return d > 8 || !(fill(x, z) || fill(x + reach, z) || fill(x - reach, z) || fill(x, z + reach) || fill(x, z - reach))
  }
}

function cells(ti, tj, [sx, sz], jitter, seed, grows, free, want) {
  const r = rng(1 + ((ti * 7919 + tj * 104729 + seed) >>> 0) % 2147483000)
  const nx = Math.ceil(TILE / sx), nz = Math.ceil(TILE / sz), wx = TILE / nx, wz = TILE / nz, out = []
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    // (the dice are thrown for every cell, so what one cell holds doesn't move the others)
    const x = ti * TILE + (i + .5 + r.range(-jitter[0], jitter[0])) * wx, z = tj * TILE + (j + .5 + r.range(-jitter[1], jitter[1])) * wz
    const s = r.range(.8, 1.2), a = r() * 6.28
    const g = grows(x, z)
    if (g < 0 || (g > 0) !== want || !free(x, z)) continue
    out.push(x, z, s, a, g)
  }
  return out
}

// The clumps of tile (ti, tj): { grass, grain }, each a flat list of [x, z, scale, angle, grows] a clump.
// grows(x, z): growsAt the ground there; free(x, z): no road, house or anything else standing there
export function plantTile(ti, tj, { grows, free, steps = STEPS.high }) {
  return {
    grass: cells(ti, tj, steps.grass, [.45, .45], 17, grows, free, false),
    // (grain stands in rows: hardly any jitter across them)
    grain: cells(ti, tj, steps.grain, [.4, .12], 29, grows, free, true),
  }
}

// The tiles within r of (x, z), nearest first: [[ti, tj, distance]]
export function tilesNear(x, z, r) {
  const out = []
  for (let tj = Math.floor((z - r) / TILE); tj <= Math.floor((z + r) / TILE); tj++) for (let ti = Math.floor((x - r) / TILE); ti <= Math.floor((x + r) / TILE); ti++) {
    const d = Math.hypot(Math.max(ti * TILE - x, 0, x - (ti + 1) * TILE), Math.max(tj * TILE - z, 0, z - (tj + 1) * TILE))
    if (d < r) out.push([ti, tj, Math.hypot((ti + .5) * TILE - x, (tj + .5) * TILE - z)])
  }
  return out.sort((a, b) => a[2] - b[2])
}

// Both plant layers use the same shoreline and playing surface. The two real pitches
// are rotated models and can cover meadow pixels beyond the imported pitch polygons.
export function plantable({ G, idx, wet, flooded, sites }) {
  const c = Math.cos(sites.footballA), s = Math.sin(sites.footballA)
  const halfW = PITCH[0] / 2 + 1, halfD = PITCH[1] / 2 + 1
  return (x, z) => {
    const i = Math.floor(x - G.x0), j = Math.floor(z - G.z0)
    if (i < 0 || j < 0 || i >= G.w || j >= G.h) return false
    const kind = idx[j * G.w + i]
    if (kind === KIND.pitch || kind === KIND.beach || kind === KIND.shore || kind === KIND.sea || kind === KIND.water || wet(x, z) > .1 || flooded(x, z)) return false
    for (const centre of sites.football) {
      const dx = x - centre[0], dz = z - centre[1]
      if (Math.abs(dx * c - dz * s) < halfW && Math.abs(dx * s + dz * c) < halfD) return false
    }
    return true
  }
}
