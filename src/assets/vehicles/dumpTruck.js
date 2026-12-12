// Box Schakt's dump truck: a tipper with a hockey club's sticker, IFK's blue or Jokerit's rusting red, hazard
// lights and a beacon.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, cone, cyl, MAT, mesh } from '../../world/kit.js'
import { badgeTexture } from '../../world/badges.js'
import { BLACK, GLASS, CHROME, wheels, lamps, vehicle } from './parts.js'
import { noPick, addBeams, BLINK_OFF, BLINK_ON, blinkSprite, sideMarkers } from './lights.js'
import { hubs, mirrors, grille, roofLamps, steps, addDetail, detailGeo } from './detail.js'

// ---------- dump trucks (Box Schakt), with a hockey club's sticker on each side of the tipper ----------
// the tipper (bed) is its own group, hinged at its back edge (x -4.6) so it can tip; the gravel load sits in it
// two paint jobs: IFK's trucks blue, Jokerit's red and rusting (patches of rust on the cab and the tipper)
const RUST = [0x7a3e1c, 0x8f4f24, 0x5e3218]
const rustCab = [[3.9, 1.2, .5, .4], [2.6, 1.6, .4, .6], [4.3, 2.9, .3, .3]].flatMap(([x, y, w, h], i) => [1, -1].map(sd =>
  part(box(w, h, .06), RUST[(i + (sd > 0 ? 0 : 1)) % 3], { x: sd > 0 ? x : x - .3, y, z: sd * 1.31 })))
const rustBed = [[.5, .3, .7, .5], [5.4, .2, .5, .7], [.6, 2.1, .4, .3], [5.5, 2.2, .4, .3], [2.9, .1, .6, .3]].flatMap(([x, y, w, h], i) => [1, -1].map(sd =>
  part(box(w, h, .06), RUST[(i + (sd > 0 ? 1 : 2)) % 3], { x: sd > 0 ? x : 6 - x, y, z: sd * 1.36 })))
const dumperGeo = (cab, rust) => merge([
  part(box(2.6, 2.6, 2.6), cab, { x: 3.4, y: .9 }), part(box(.2, 1.1, 2.3), GLASS, { x: 4.72, y: 2.2 }),
  part(box(.12, .9, .9), GLASS, { x: 3.4, y: 2.3, z: 1.31 }), part(box(.12, .9, .9), GLASS, { x: 3.4, y: 2.3, z: -1.31 }),
  part(box(.5, .3, 2.2), CHROME, { x: 4.75, y: 1 }),
  part(box(.3, 2.2, .3), 0x444444, { x: 2, y: 2.2, z: -1.05 }), // the exhaust stack
  part(box(9, .4, 1.8), 0x333333, { x: -.2, y: .7 }),
  ...[1, -1].map(sd => part(box(4.4, .14, .06), 0x2a2a2a, { x: .4, y: .55, z: sd * 1.18 })), // the side guards
  ...[-4.7, 2.2].flatMap(x => [part(box(.1, .8, .7), BLACK, { x, y: .3, z: 1.1 }), part(box(.1, .8, .7), BLACK, { x, y: .3, z: -1.1 })]), // mudflaps
  ...wheels([3.4, -2.6, -4], 1.1, .6, .55),
  ...(rust ? rustCab : []),
])
const bedGeo = ([body, rim, rib], rust) => merge([
  // the body, and the rim round its open top (a frame: the load sits inside it, above the floor at 2.6)
  part(box(6, 2.6, 2.7), body, { x: 3 }),
  ...[1, -1].map(sd => part(box(6.2, .3, .25), rim, { x: 3, y: 2.6, z: sd * 1.325 })),
  ...[.025, 5.975].map(x => part(box(.25, .3, 2.4), rim, { x, y: 2.6 })),
  part(box(.3, 1.4, 2.7), body, { x: 6.1, y: 2.6 }), // the cab guard over the front
  ...[1, 2.6, 4.2].flatMap(x => [part(box(.18, 2.4, .1), rib, { x, y: .1, z: 1.37 }), part(box(.18, 2.4, .1), rib, { x, y: .1, z: -1.37 })]),
  ...(rust ? rustBed : []),
])
const PAINT = {
  ifk: { cab: dumperGeo(0x2a66b8), bed: bedGeo([0x2f6fbf, 0x1d4f8f, 0x24589e]) },
  jok: { cab: dumperGeo(0xb8322a, true), bed: bedGeo([0xa82c24, 0x6e1c17, 0x8a241d], true) },
}
// the load: a heap of crushed rock inside the rim, its top clear above the rim's (no flicker where they meet)
const loadGeo = merge([part(box(5.6, .55, 2.3), 0x8f7a5a, { x: 3, y: 2.55 }), part(cone(1.6, 1.1, 7), 0x9a8566, { x: 3, y: 3, sx: 1.6, sz: .7 })])
const dumperLamps = lamps(4.75, -4.65, .85, 1.1)
// stickers: the clubs' badges (badges.js)
const STICKERS = {}
const sticker = k => STICKERS[k] ??= standardMat({ roughness: .6, map: badgeTexture(k) })
// the dump truck's hazard lights (userData.hazard(on, t, beacon): blinking while it tips; beacon: the roof beacon
// alone, while it ploughs): an amber lamp at each corner of the
// cab and the chassis, with a glow, and the beacon on the cab roof (across it) flashing with them
const HAZ_AT = [[4.8, 1.75, 1.2], [4.8, 1.75, -1.2], [-4.82, .95, .75], [-4.82, .95, -.75]]
const hazGeo = merge(HAZ_AT.map(([x, y, z]) => part(box(.14, .3, .36), 0xffffff, { x, y, z })))
const beaconGeo = merge([part(box(.5, .3, 1), 0xffffff, { x: 3.2, y: 3.5 })])
const BEACON_OFF = standardMat({ color: 0xff8a1a, roughness: .4 })
BEACON_OFF.userData.noSnow = true
function addHazards(g) {
  const _blinkSprite = blinkSprite()
  const m = new THREE.Mesh(hazGeo, BLINK_OFF), beacon = new THREE.Mesh(beaconGeo, BEACON_OFF)
  const glow = [...HAZ_AT, [3.2, 3.9, 0]].map(([x, y, z]) => { const q = new THREE.Sprite(_blinkSprite); q.position.set(x * 1.02, y, z * 1.05); q.scale.setScalar(2.4); q.visible = false; q.raycast = noPick; return q })
  g.add(m, beacon, ...glow)
  let was = -1
  // (beacon: ploughing, the beacon alone flashes amber, twice in quick succession every 0.8 s, as a plough's does)
  g.userData.hazard = (on, t, beaconOn = false) => {
    const lit = on && (t * 1.6) % 1 < .5, f = (t * 1.25) % 1
    const bl = lit || (beaconOn && (f < .12 || (f > .24 && f < .36)))
    const st = +lit * 2 + +bl
    if (st === was) return
    was = st; m.material = lit ? BLINK_ON : BLINK_OFF; beacon.material = bl ? BLINK_ON : BEACON_OFF
    glow.forEach((q, i) => { q.visible = i === glow.length - 1 ? bl : lit })
  }
}
// the close-up detail (detail.js): the cab's mirrors, grille, roof lamps and steps, and the wheels' hubs (the rubbish truck
// has the same cab and wheels: rubbishTruck.js)
export const cabDetailGeo = detailGeo([
  ...mirrors(4.55, 2.9, 1.3), ...grille(4.73, 1.45, 1.9, 4), ...roofLamps(4.6, 3.5, .9, 4), ...steps(4.4, .45, 1.25),
  ...hubs([3.4, -2.6, -4], 1.1, .6, .55),
])
// winter gear (Kullo åkeri's, fetched from the depot): a plough blade on the front, angled to throw the snow to the right,
// on its frame with marker poles at its tips; and a salt spreader on the back (a hopper over a spinning disc). Hidden
// until fitted: userData.gear(plough, salter)
const PLOUGH = 0xf0a81c
const ploughGeo = merge([
  part(box(.3, 1.15, 3.7), PLOUGH, { x: 6.15, y: .8, ry: -.38 }),
  part(box(.12, .25, 3.7), 0x2a2a2a, { x: 6.2, y: .2, ry: -.38 }), // the cutting edge
  part(box(1.1, .3, .3), 0x333333, { x: 5.25, y: .85 }), part(box(.25, .6, 1.4), 0x333333, { x: 4.85, y: .85 }),
  ...[[6.85, 1.7], [5.45, -1.7]].flatMap(([x, z]) => [part(box(.08, 1.3, .08), 0xd8281c, { x, y: 2, z }), part(box(.09, .3, .09), 0xffffff, { x, y: 2.3, z })]),
])
const salterGeo = merge([
  part(box(.9, 1.1, 2.1), 0x5d6670, { x: -5.15, y: 1.75 }), part(box(.6, .5, 1.2), 0x4b535c, { x: -5.15, y: 1 }),
  part(cyl(.55, .55, .08, 16), 0x2c2c2c, { x: -5.3, y: .55 }), part(box(.2, .2, 2.4), 0xf0a81c, { x: -5.6, y: 2.35 }),
])
// the loads in winter: snow from a building site's piles (for Svinö) and sanding gravel (for a väglag)
const LOADS = {
  snow: standardMat({ color: 0xf2f6fb, roughness: .9 }),
  sand: standardMat({ color: 0x8d8a84, roughness: 1 }),
}
for (const m of Object.values(LOADS)) m.userData.noSnow = m.userData.noGem = true
export const dumper = () => {
  const g = vehicle(PAINT.ifk.cab, dumperLamps), plane = new THREE.PlaneGeometry(3.4, 1.7), body = g.children[0]
  addHazards(g)
  addDetail(g, cabDetailGeo)
  sideMarkers(g, [[g, [[4.4, .3]], 1.33], [g, [[2.3, .55], [.4, .55], [-1.5, .55]], 1.22]])
  const bed = new THREE.Group(); bed.position.set(-4.6, 1.1, 0); g.add(bed)
  addBeams(g, 4.75, .85, 1.1)
  const bedMesh = mesh(PAINT.ifk.bed, MAT.vcShiny); bed.add(bedMesh)
  const load = mesh(loadGeo, MAT.vc); bed.add(load)
  const sides = [1, -1].map(sd => { const m = new THREE.Mesh(plane, sticker('ifk')); m.position.set(3, 1.3, sd * 1.43); if (sd < 0) m.rotation.y = Math.PI; bed.add(m); return m })
  g.userData.setSponsor = jok => {
    const k = jok ? 'jok' : 'ifk'
    sides.forEach(m => { m.material = sticker(k) }); body.geometry = PAINT[k].cab; bedMesh.geometry = PAINT[k].bed; g.userData.jokerit = !!jok
  }
  g.userData.bed = bed; g.userData.load = load
  const plough = mesh(ploughGeo, MAT.vc), salter = mesh(salterGeo, MAT.vc)
  plough.visible = salter.visible = false; g.add(plough, salter)
  g.userData.gear = (p, sl = p) => { plough.visible = !!p; salter.visible = !!sl; g.userData.geared = !!p }
  // (what it carries: null, the gravel as drawn; 'snow' or 'sand')
  g.userData.loadKind = k => { load.material = LOADS[k] ?? MAT.vc; g.userData.carries = k ?? null }
  return g
}

export { sticker }
