// The industry round Nyby and Kullo and the quarry at Långmalm, at its real places: the plastics plant inside the loop of
// Pekemavägen and Råvägen, the stone and sand yard on Metsäpirttivägen, the asphalt recycling yard off Sköldviksvägen, the
// halls along Nybyvägen, Tolkis harbour with its power station, the stone yard and the switchyard south of it, the depot on
// Dansholmen and the heaps in Långmalm's quarry. The places are real (OpenStreetMap's plots and buildings), the
// companies invented. Here: where each lies, the shape of its yard, its way in and where the dump trucks tip in it; the
// models are in src/assets/buildings/industry.js, the ways in and the level ground in cityaprons.js. No DOM, no three.js.
//
// A yard has a frame of its own: x, z where it lies, a its turn (as three.js rotation.y: +x is (cos a, -sin a), +z is
// (sin a, cos a)). poly: its paved ground, in that frame, level all over (none: its heaps lie on the ground as it is);
// gate: [x, z, a] of the middle of its way in and which way that faces, half: half as wide as it is. tip: a dump trucks'
// tip in it (land.js TIPS), { key, from, to }: from the road at `from` in to the pile at `to`. up: how much higher than its road it
// lies; quay: it stands out in the water on a wall

export const YARDS = [
  { id: 'norrsken', name: 'Norrsken Plast', tip: 'Här blir gas till små vita korn, och kornen blir allt du äger',
    x: 540, z: 1655, a: -Math.PI * 24 / 180, gate: [40, -58, Math.PI], half: 3.4,
    poly: [[-33, -37], [15, -40], [21, -62], [51, -62], [56, -50], [58, -20], [66, -8], [66, 6], [59, 17], [59, 33], [40, 44], [8, 50], [-36, 57], [-57, 57], [-57, 36], [-42, 14], [-39.4, -10]] },
  { id: 'krossus', name: 'Krossus grus och sten', tip: 'Berg in, grus ut. Alla storlekar utom den du behöver',
    x: 375, z: 1475, a: 0, gate: [-3, 3, .35], half: 3.4, dump: { key: 'skoldvik', from: [1, 16], to: [-4, -13] },
    poly: [[-30, -10], [-20, -24], [-4, -32], [14, -26], [26, -13], [18, -3], [9, 4], [1, 8], [-6, 11], [-13, 9], [-20, 4], [-28, 1]] },
  { id: 'krossus2', name: 'Krossus upplag', tip: 'Här vilar stenen tills någon behöver en vägbank',
    x: 375, z: 1475, a: 0, gate: [3, 27, Math.PI + .38], half: 3.2,
    poly: [[-24, 22], [-10, 25.5], [-2, 25], [8, 20], [17, 16], [27, 16], [12, 32], [-4, 44], [-26, 40]] },
  { id: 'asfalt', name: 'Asfaltretur', tip: 'Gammal väg blir ny väg. Groparna återvinns inte',
    x: 300, z: 1455, a: -Math.PI / 4, gate: [12, 42, -.17], half: 3.4, dump: { key: 'asfalt', from: [10.4, 56], to: [8, 13] },
    poly: [[-36, -40], [22, -46], [24, 0], [23, 42], [16, 47], [8, 46], [-12, 41], [-34, 34]] },
  { id: 'hamn', name: 'Tolkis hamn', tip: 'Virke ut, kol in. Fartyget väntar på att någon skriver under',
    x: 1180, z: 1200, a: .16, gate: [37.5, 6.2, Math.PI / 2], half: 3.6, quay: true,
    poly: [[-14, -30], [16, -30], [34, -12], [42, 1], [42, 11], [18, 12], [2, 10], [-4, 16], [-6, 40], [-9, 53], [-22, 53], [-22, 42], [-29.5, 40], [-29.5, 0], [-24, -10], [-19, -20]] },
  { id: 'kiviaines', name: 'Krossus i Tolkis', tip: 'Samma sten som i Kullo, men med havsutsikt',
    x: 1180, z: 1274, a: 0, gate: [25.5, -1.5, Math.PI / 2], half: 3.4,
    poly: [[-24, -7], [-12, -9.5], [10, -11], [27, -10], [30, -6.4], [30, 4], [16, 7.5], [0, 10], [-20, 12], [-29, 6]] },
  { id: 'elstation', name: 'Tolkis elstation', tip: 'Surrar i g, ett kvarts tonsteg för lågt',
    x: 1176, z: 1338, a: 0, gate: [7, 1, Math.PI / 2], half: 2.4,
    poly: [[-11, -8], [11, -8], [11, 8], [-11, 8]] },
  { id: 'forrad', name: 'Förråd 7', tip: 'Här finns ingenting, och det är bevakat',
    x: 1276, z: 1307, a: -.09, gate: [-9, -8.4, Math.PI], half: 2.6, up: .8,
    poly: [[-16, -12.4], [12, -12.4], [15, -9], [15, 11], [10, 14], [-14, 14], [-16, 10]] },
  { id: 'langmalm', name: 'Krossus täkt i Långmalm', tip: 'Ett berg som blev mindre och två sjöar som blev till',
    x: 2745, z: 2014, a: 0, box: [-24, 34, -26, 28] },
]
// the halls along Nybyvägen, and the hamburger place by Tolkisvägen, each on a lot of its own as Borgå's (citydraft.js LOTS)
export const NYBY = [
  { sign: 'NYBY PLÅT', x: 515, z: 1361, a: -1.44, w: 19, d: 14, type: 'ind', col: 0x2f63a6 },
  { sign: 'KRANCENTRALEN', x: 506.4, z: 1332, a: -1.45, w: 15, d: 13, type: 'ind', col: 0xd9861f },
  { sign: 'SVETS & SON', x: 485, z: 1361, a: 1.7, w: 17, d: 14, type: 'ind', col: 0xa8322a },
  { sign: null, x: 476.6, z: 1335.6, a: 1.5, w: 14, d: 12, type: 'ind', col: 0x4d7a4a },
  { sign: 'PUMPSERVICE', x: 533.4, z: 1380.4, a: -1.05, w: 15, d: 13, type: 'ind', col: 0x1f7f86 },
  { sign: 'KULLO RÖR', x: 554.2, z: 1420.6, a: -2.83, w: 18, d: 13, type: 'ind', col: 0x23282f },
  { sign: null, x: 583, z: 1417.6, a: Math.PI, w: 16, d: 13, type: 'ind', col: 0x8a5f38 },
  { sign: 'BURGARBORGEN', x: 1627.8, z: 391.4, a: .41, w: 15, d: 16, type: 'burgare', col: 0x2f6b45 },
]

// a point of a yard's frame on the map, and one on the map in its frame
export const yardAt = ({ x, z, a }, u, v) => [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)]
export const yardUV = ({ x, z, a }, px, pz) => { const dx = px - x, dz = pz - z, c = Math.cos(a), s = Math.sin(a); return [dx * c - dz * s, dx * s + dz * c] }
// the box round a yard, in its own frame
export function yardBox({ poly, box }) {
  if (box) return { x0: box[0], x1: box[1], z0: box[2], z1: box[3] }
  const xs = poly.map(p => p[0]), zs = poly.map(p => p[1])
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }
}
// the yards as sights (sights.js): the ground kept clear, and what stands there named
export const yardSights = () => YARDS.map(y => {
  const b = yardBox(y), [x, z] = yardAt(y, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)
  return { id: y.id, name: y.name, tip: y.tip, x, z, a: y.a, w: b.x1 - b.x0, d: b.z1 - b.z0, yard: true }
})
// how far (u, v) is outside a polygon; inside it, less than nothing: how far in, negative
export function outside(P, u, v) {
  let inn = false, best = 1e9
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[j], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - az) * dz) / (dx * dx + dz * dz)))
    best = Math.min(best, Math.hypot(u - ax - dx * t, v - az - dz * t))
    if ((az > v) !== (bz > v) && u < ax + (v - az) / (bz - az) * (bx - ax)) inn = !inn
  }
  return inn ? -best : best
}
// a yard's way in as one of cityaprons.js's lots: a small one of its own inside the yard, its front on the yard's edge
export const GATE_W = 11, GATE_D = 8
export const gateLots = () => YARDS.filter(y => y.gate).map(y => {
  const [x, z] = yardAt(y, y.gate[0], y.gate[1])
  return { id: 'gate-' + y.id, x, z, a: y.a + y.gate[2], w: GATE_W, d: GATE_D, open: true, level: true, flat: true, yard: true, up: y.up, gates: [[0, y.half]] }
})
// how high a yard's paving lies over the ground under it (what drives on open ground is held this high too: infra.js)
export const PAVED = .1
// (its level ground reaches FLUSH past its edge and eases out over EASE; close by a road, NEAR or less from its edge, the ground
// is left as it is and the yard stands on a wall instead, its level ending IN inside the edge: no bank to squeeze in between)
const EASE = 9, FLUSH = 1.2, IN = 3, NEAR = 4, CLEAR = 9
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
// the ground with the yards level: h the ground, tops: each yard's paving (by id), roadD the distance to the roads
export function yardGround(h, tops, roadD) {
  const list = YARDS.filter(y => tops[y.id] != null).map(y => { const b = yardBox(y), c = yardAt(y, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); return { y, c, R: Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + EASE + 2, top: tops[y.id] - PAVED } })
  return (x, z) => {
    let g = h(x, z)
    for (const { y, c, R, top } of list) {
      if (Math.abs(x - c[0]) > R || Math.abs(z - c[1]) > R) continue
      const e = outside(y.poly, ...yardUV(y, x, z)), rd = e < -IN ? CLEAR : roadD(x, z), far = smooth((rd - NEAR) / (CLEAR - NEAR))
      const lim = -IN + (FLUSH + IN) * far, k = e <= lim ? 1 : smooth(1 - (e - lim) / (2.4 + (EASE - 2.4) * far)) * (e < 0 ? 1 : Math.min(1, Math.max(0, rd) / 2))
      // (a quay stands in the water: none of its ground spills out over the sea's floor)
      const dry = y.quay && e > -1.5 ? smooth(h(x, z) / .7) : 1
      if (k > 0) g += (top - g) * k * dry
    }
    return g
  }
}
// whether (x, z) is in a yard, or within pad of it
export const onYard = (x, z, pad = 0) => YARDS.some(y => y.poly ? outside(y.poly, ...yardUV(y, x, z)) <= pad : (([u, v], b) => u > b[0] - pad && u < b[1] + pad && v > b[2] - pad && v < b[3] + pad)(yardUV(y, x, z), y.box))
// the dump trucks' tips in the yards, as land.js TIPS: from the road's edge (roadD: 0 there) in to the pile. paved:
// on the yard's own ground, no dirt track drawn (infra.js dirtWorks)
export function yardTips(roadD) {
  const out = {}
  for (const y of YARDS) if (y.dump) {
    const a = yardAt(y, ...y.dump.from), b = yardAt(y, ...y.dump.to), n = 80
    let from = a
    for (let i = 0; i <= n; i++) { const p = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]; if (roadD(p[0], p[1]) > .05) { from = p; break } }
    out[y.dump.key] = Object.assign([from, b], { paved: true })
  }
  return out
}
