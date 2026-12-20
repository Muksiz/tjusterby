// A farmhouse in the middle of Tjusterby, set by hand: the map's two-storey house north of Storkärrsvägen, moved
// across the gravel road into the edge of the forest. It faces east over its yard, with a tall hall south-east of
// that yard in place of its garage, both on a gravel lot (paintHomestead), and a short gravel drive in from the road
// to the lot (lots.js SPURS). The plot is levelled (level.js levelPads: the pads below), so the drive climbs gently.
// No DOM, no three.js.

// the map's house (houses.json) that moves: where the import puts it
export const HOMESTEAD_FROM = [885.83, 526.91]

// where it goes: its middle and turn (its front, +z in the model, faces east, over the yard)
export const HOMESTEAD = {
  house: { x: 875.5, z: 555.4, a: Math.PI / 2 },
  // the hall: as long and tall as the house (its length along the hall's depth, its ridge level with the house's),
  // wider; its one door in the west gable, facing the yard. w: across the door, d: deep, h: to the eaves, rise: the roof
  hall: { x: 888.4, z: 563.1, a: -Math.PI / 2, w: 6.8, h: 4.6, rise: 2.3 },
  // the gravel lot under the house, the hall and the yard between them: [x0, x1, z0, z1]
  lot: [870.6, 895.4, 548.6, 569.2],
  // the drive: from the lot's edge (end) out north-east towards Storkärrsvägen (out), as lots.js lays a lot's road
  drive: { end: [881.5, 549.6], out: [884.5, 543.6] },
  // the plot, levelled as one: [x0, x1, z0, z1]
  plot: [867.5, 898.5, 546.5, 571.5],
}

// the house kept from the map, h, moved (and its size, paint and style kept): a copy, or h if it is another house
export function homesteadHouse(h) {
  if (Math.hypot(h.x - HOMESTEAD_FROM[0], h.z - HOMESTEAD_FROM[1]) > 1) return h
  const { x, z, a } = HOMESTEAD.house
  return { ...h, x, z, a, homestead: true }
}

// the hall for house h (homesteadHouse's): as long as the house (its d along the house's w), its paint and roof
export function homesteadHall(h, height) {
  const { x, z, a, w, h: top, rise } = HOMESTEAD.hall
  return { hall: true, w, d: h.w, h: top, rise, x, y: height(x, z), z, a, wall: h.wall, roof: h.roof >= 0 ? h.roof : 0x3b4045, radius: Math.hypot(w, h.w) / 2 }
}

// the street the drive leaves from
export const HOMESTEAD_ROAD = 'Storkärrsvägen'
// the pads level.js levels the plot on, covering it in circles, all at the ground's height under the road where the
// drive leaves it (N: the road network, its points' y the road's surface; up: ground.js ROAD_UP, the surface over the
// ground), so the drive runs level from the road onto the lot with no bank or cutting either side of it
export function homesteadPads(N = null, up = 0) {
  const [x0, x1, z0, z1] = HOMESTEAD.plot, out = [], r = 6
  let h = null
  if (N) {
    const [ox, oz] = HOMESTEAD.drive.out
    let best = Infinity
    for (const s of Object.values(N.segs)) if (s.street === HOMESTEAD_ROAD) for (const p of s.pts) {
      const d = Math.hypot(p[0] - ox, p[1] - oz)
      if (d < best && p[2] != null) { best = d; h = p[2] - up }
    }
  }
  // (evenly from edge to edge, no more than 8 apart: every point within r of one)
  const n = (a, b) => Math.ceil((b - a) / 8), nx = n(x0, x1), nz = n(z0, z1)
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) out.push({ x: x0 + (x1 - x0) * i / nx, z: z0 + (z1 - z0) * j / nz, r, key: 'homestead', ...(h != null && { h }) })
  return out
}

// the plot as boxes for townplan's siteList: no tree, house or road on it
export function homesteadClear() {
  const [x0, x1, z0, z1] = HOMESTEAD.plot
  return [{ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }]
}

// the gravel lot painted into the ground's picture of kinds (idx, over G: { x0, z0, w, h }, a pixel a unit) as kind
// (paint.js KIND.quarry: sandy gravel), its edge a little ragged so it doesn't read as a cut-out rectangle
export function paintHomestead(idx, G, kind) {
  const [x0, x1, z0, z1] = HOMESTEAD.lot
  for (let z = Math.floor(z0) - 1; z <= Math.ceil(z1) + 1; z++) for (let x = Math.floor(x0) - 1; x <= Math.ceil(x1) + 1; x++) {
    const px = x + .5, pz = z + .5, edge = Math.min(px - x0, x1 - px, pz - z0, z1 - pz)
    // (a ragged rim a unit wide)
    if (edge < 0 || (edge < 1 && ((x * 73856093) ^ (z * 19349663)) % 3 === 0)) continue
    const i = Math.floor(px - G.x0), j = Math.floor(pz - G.z0)
    if (i >= 0 && j >= 0 && i < G.w && j < G.h) idx[j * G.w + i] = kind
  }
}
