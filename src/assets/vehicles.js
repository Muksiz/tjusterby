// Vehicle models (forward = +x, ground at y = 0): the tractor, the articulated tankers, the dump trucks with their
// clubs' stickers, the low-loader and excavator, the rubbish truck, the bus, the trains, the road cars and raggare's
// cars, Ville's, the fifties cruisers and the plane, with their lamps, beams, hazard lights and indicators. MODELS holds a
// builder per kind. How they are sized on the board and driven is world/vehicles.js.
import * as THREE from 'three'
import { lerp } from '../world/geo.js'
import { part, merge, box, cyl, cone, wheel, MAT, mesh } from '../world/kit.js'
import { badgeTexture } from '../world/badges.js'
import { vehicleFile } from './vehicleFiles.js'

const BLACK = 0x1d1f21, GLASS = 0x2d4656, CHROME = 0xc9cdd0

// ---------- models (forward = +x, ground at y = 0) ----------
export const MODELS = {}
function wheels(xs, z, r, w, y = r) { return xs.flatMap(x => [part(wheel(r, w), BLACK, { x, y, z }), part(wheel(r, w), BLACK, { x, y, z: -z })]) }
function lamps(front, rear, z, y) {
  return {
    front: merge([part(box(.2, .45, .6), 0xffffff, { x: front, y, z }), part(box(.2, .45, .6), 0xffffff, { x: front, y, z: -z })]),
    rear: merge([part(box(.2, .4, .5), 0xffffff, { x: rear, y, z }), part(box(.2, .4, .5), 0xffffff, { x: rear, y, z: -z })]),
  }
}
function vehicle(body, l) {
  const g = new THREE.Group()
  g.add(mesh(body, MAT.vcShiny))
  if (l) {
    const f = new THREE.Mesh(l.front, MAT.lamp), r = new THREE.Mesh(l.rear, MAT.red)
    g.add(f, r)
  }
  g.rotation.order = 'YZX'
  return g
}
const tractorGeo = merge([
  part(box(3.2, 1.3, 1.5), 0xc8312a, { x: .5, y: 1.2 }),
  part(box(1.4, .5, 1.6), 0xb02820, { x: 1.7, y: 2.3, sz: 1 }),
  part(box(1.9, 1.9, 2.1), 0xc8312a, { x: -.9, y: 1.3 }),
  part(box(1.8, 1.6, 2), 0x9fd3ea, { x: -.9, y: 3.2 }),
  part(box(2, .2, 2.2), 0xc8312a, { x: -.9, y: 4.8 }),
  part(cyl(.12, .12, 1.6, 6), 0x333333, { x: 1.3, y: 2.4, z: .5 }),
  ...wheels([-1.2], 1.25, 1.25, .8), ...wheels([1.6], 1.05, .7, .45),
  part(wheel(.5, 2.55), 0xe4b45c, { x: -1.2, y: 1.25, sx: 1, sy: 1, sz: 1 }),
])
const tractorLamps = lamps(2.2, -2, .5, 1.5)
MODELS.traktor = () => { const g = vehicle(tractorGeo, tractorLamps); addBeams(g, 2.2, .5, 1.5); return g }

// The tankers are articulated (a semi-trailer): a tractor unit, and the tank on a trailer hinged at the fifth wheel,
// KINGPIN ahead of the middle, that follows it round the bends (userData.trailer, swung by `articulate`). The trailer's
// geometry is drawn in the truck's own frame and moved back by KINGPIN, so it pivots about the kingpin
const KINGPIN = 1.3, TRAILER_AXLE = -4.15 - KINGPIN
const cabGeo = color => merge([
  part(box(2.6, 2.8, 2.5), color, { x: 3.8, y: .9 }), part(box(.2, 1.1, 2.2), GLASS, { x: 5.1, y: 2.3 }),
  part(box(2.4, .6, 2.4), color, { x: 3.7, y: 3.7 }), part(box(.25, .6, 2.6), CHROME, { x: 5.12, y: 1.1 }),
  part(box(4.4, .4, 1.4), 0x333333, { x: 2.6, y: .7 }), // the tractor's chassis
  part(cyl(.75, .75, .12, 14), 0x222222, { x: KINGPIN, y: 1.02 }), // the fifth wheel
  part(cyl(.12, .12, 1.8, 6), CHROME, { x: 2.35, y: 2.6, z: -1 }), // the exhaust stack behind the cab
  ...[.55, 2.05].map(x => part(box(.12, .7, 2.3), BLACK, { x, y: .3 })), // mudflaps behind the axles
  ...wheels([3.8, 1.3], 1.05, .55, .5),
])
const semiTankGeo = color => {
  const g = merge([
    // the tank, from just behind the cab to the back, on the trailer's chassis
    part(new THREE.CylinderGeometry(1.2, 1.2, 6.6, 16), 0xd7dbde, { x: -2, y: 2.35, rz: Math.PI / 2 }),
    part(box(5.8, .25, .6), 0x9aa0a3, { x: -2, y: 3.45 }),
    part(new THREE.CylinderGeometry(1.22, 1.22, .35, 16), color, { x: -5.15, y: 2.35, rz: Math.PI / 2 }),
    part(new THREE.CylinderGeometry(1.22, 1.22, .35, 16), color, { x: 1.15, y: 2.35, rz: Math.PI / 2 }),
    part(box(6.6, .35, 1.5), 0x333333, { x: -2.2, y: .95 }),
    part(box(.5, .4, 1.5), 0x555555, { x: -3.4, y: 1.05 }),
    // the landing legs, wound up, under its front
    ...[1, -1].map(sd => part(box(.18, .8, .18), 0x555555, { x: -.3, y: .7, z: sd * .65 })),
    // the rear bumper, which carries the tail lights, and mudflaps behind the back wheels
    part(box(.3, .45, 2.3), 0x333333, { x: -5.4, y: .75 }),
    part(box(.1, .7, .6), BLACK, { x: -5.15, y: .25, z: .85 }), part(box(.1, .7, .6), BLACK, { x: -5.15, y: .25, z: -.85 }),
    ...wheels([-3.6, -4.7], 1.05, .55, .5),
  ])
  g.translate(-KINGPIN, 0, 0)
  return g
}
const truckLamps = lamps(5.15, -5.6, .8, .8)
truckLamps.rear.translate(-KINGPIN, 0, 0)
// all tankers (diesel from Sköldvik), so they don't get mixed up with Box Schakt's dump trucks: the cab in the haulier's colour, the tank's ends to match
const TANKER_PAINT = [0xf4f4f2, 0x3a8a4a, 0x6a6e72, 0xe4b45c]
const truckGeos = TANKER_PAINT.map(c => ({ cab: cabGeo(c), tank: semiTankGeo(c === 0xf4f4f2 ? 0x2f6fb3 : c) }))
// the delivery hose (userData.hose, shown while it unloads): from the tank's right side down to the lids on the ground
const hoseGeo = merge([part(cyl(.1, .1, 2.3, 8), 0x1d1f21, { x: -1.5, y: 1.4, z: 1.2, rx: 2.164 }), part(box(.4, .4, .4), 0x9aa0a3, { x: -1.5, y: 1.25, z: 1.25 })])
hoseGeo.translate(-KINGPIN, 0, 0)
MODELS.lastbil = i => {
  const G = truckGeos[i % truckGeos.length], g = vehicle(G.cab)
  g.add(new THREE.Mesh(truckLamps.front, MAT.lamp)) // (the tail lights are on the trailer)
  addBeams(g, 5.15, .8, .8)
  const trailer = new THREE.Group(); trailer.position.x = KINGPIN
  const hose = mesh(hoseGeo, MAT.vc)
  trailer.add(mesh(G.tank, MAT.vcShiny), new THREE.Mesh(truckLamps.rear, MAT.red), hose)
  hose.visible = false; g.add(trailer)
  g.userData.hose = hose; g.userData.trailer = trailer
  return g
}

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
const sticker = k => STICKERS[k] ??= new THREE.MeshStandardMaterial({ roughness: .6, map: badgeTexture(k) })
// the dump truck's hazard lights (userData.hazard(on, t): blinking while it tips): an amber lamp at each corner of the
// cab and the chassis, with a glow, and the beacon on the cab roof (across it) flashing with them
const HAZ_AT = [[4.8, 1.75, 1.2], [4.8, 1.75, -1.2], [-4.82, .95, .75], [-4.82, .95, -.75]]
const hazGeo = merge(HAZ_AT.map(([x, y, z]) => part(box(.14, .3, .36), 0xffffff, { x, y, z })))
const beaconGeo = merge([part(box(.5, .3, 1), 0xffffff, { x: 3.2, y: 3.5 })])
const BEACON_OFF = new THREE.MeshStandardMaterial({ color: 0xff8a1a, roughness: .4 })
BEACON_OFF.userData.noSnow = true
function addHazards(g) {
  _blinkSprite ??= new THREE.SpriteMaterial({ map: amberGlow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const m = new THREE.Mesh(hazGeo, BLINK_OFF), beacon = new THREE.Mesh(beaconGeo, BEACON_OFF)
  const glow = [...HAZ_AT, [3.2, 3.9, 0]].map(([x, y, z]) => { const q = new THREE.Sprite(_blinkSprite); q.position.set(x * 1.02, y, z * 1.05); q.scale.setScalar(2.4); q.visible = false; q.raycast = noPick; return q })
  g.add(m, beacon, ...glow)
  let was = false
  g.userData.hazard = (on, t) => {
    const lit = on && (t * 1.6) % 1 < .5
    if (lit === was) return
    was = lit; m.material = lit ? BLINK_ON : BLINK_OFF; beacon.material = lit ? BLINK_ON : BEACON_OFF; glow.forEach(q => { q.visible = lit })
  }
}
MODELS.dumper = () => {
  const g = vehicle(PAINT.ifk.cab, dumperLamps), plane = new THREE.PlaneGeometry(3.4, 1.7), body = g.children[0]
  addHazards(g)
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
  return g
}

const busGeo = merge([
  part(box(10.4, 2.6, 2.6), 0x2f6fb3, { y: .55 }),
  part(box(10.42, 1.1, 2.62), GLASS, { y: 1.9 }),
  part(box(10.4, .35, 2.6), 0xf4f4f2, { y: 3.1 }),
  part(box(.12, 1.7, 2.3), GLASS, { x: 5.2, y: 1.4 }),
  part(box(.12, .4, 1.6), 0xffb02e, { x: 5.22, y: 2.85 }),
  part(box(6, .25, 1.8), 0xd9dcde, { x: -1, y: 3.4 }),
  ...wheels([3.4, -3.2], 1.2, .55, .5),
])
// ---------- Lovisa's rubbish trucks (sopbil): a white cab, a green compactor body and its rear hatch, which swings up
// at Valkom while it tips (userData.hose, the open hatch, shown while unloading; userData.shut, the closed one, hidden) ----------
const SOP_GREEN = 0x3d8b45
const sopGeo = merge([
  part(box(2.6, 2.6, 2.6), 0xf4f4f2, { x: 3.4, y: .9 }), part(box(.2, 1.1, 2.3), GLASS, { x: 4.72, y: 2.2 }),
  part(box(.12, .9, .9), GLASS, { x: 3.4, y: 2.3, z: 1.31 }), part(box(.12, .9, .9), GLASS, { x: 3.4, y: 2.3, z: -1.31 }),
  part(box(.5, .3, 2.2), CHROME, { x: 4.75, y: 1 }), part(box(.5, .3, 1), 0xff8a1a, { x: 3.2, y: 3.5 }),
  part(box(9, .4, 1.8), 0x333333, { x: -.2, y: .7 }),
  part(box(5.9, 2.9, 2.6), SOP_GREEN, { x: -1.15, y: 1.1 }), part(box(5.92, .45, 2.62), 0xf4f4f2, { x: -1.15, y: 2.1 }),
  part(box(.3, .3, 2.62), 0x2a5e30, { x: 1.7, y: 3.7 }),
  ...wheels([3.4, -2.6, -4], 1.1, .6, .55),
])
const sopHatch = open => part(new THREE.BoxGeometry(.5, 2.8, 2.5).translate(-.25, -1.4, 0), 0x2f6e37, { x: -4.1, y: 4, rz: open ? -1.15 : 0 })
const sopShutGeo = merge([sopHatch(false)]), sopOpenGeo = merge([sopHatch(true), part(box(1.4, .5, 1.8), 0x6b6a5e, { x: -5.4, y: 0 })])
// Box Schakt's low-loader (the dump trucks tow it to a building site with an excavator on it: vehicles.dumpers' kit): a
// low deck (its top at LOWBOY_DECK) between a gooseneck at the front, which rides on the truck, and two axles and the
// ramps at the back. Its middle is the origin, the gooseneck's tip LOWBOY_NOSE in front of it
export const LOWBOY_DECK = .95, LOWBOY_NOSE = 6.2
const lowboyGeo = merge([
  part(box(8.4, .35, 2.6), 0x3a3d40, { x: -.6, y: .6 }), part(box(8.4, .1, 2.5), 0x6b5a44, { x: -.6, y: .85 }),
  part(box(2.8, .5, 2.4), 0xf2b630, { x: 4.7, y: 1.55 }), part(box(1.2, 1.1, 2.4), 0xf2b630, { x: 3.4, y: 1.2, rz: .6 }),
  ...[1, -1].map(sd => part(box(8.4, .3, .12), 0xf2b630, { x: -.6, y: .62, z: sd * 1.32 })),
  ...[.7, -.7].map(z => part(box(1.8, .12, .8), 0x5d6468, { x: -5.6, y: .45, z, rz: -.42 })),
  ...wheels([-2.6, -3.7], 1, .42, .5),
])
const lowboyLamps = lamps(0, -4.85, 1, .75).rear
MODELS.lowboy = () => { const g = vehicle(lowboyGeo); g.add(new THREE.Mesh(lowboyLamps, MAT.red)); return g }
// the excavator that rides on it: tracks, and an upper part that slews (userData.upper) with its arm (userData.boom),
// raised and lowered as it works
MODELS.digger = () => {
  const g = new THREE.Group(), Y = 0xf2b630
  g.add(mesh(merge([part(box(4.2, .9, 2.8), 0x2b2b2b, { y: .45 }), ...[-1.05, 1.05].map(z => part(box(4.4, .45, .7), 0x3a3a3a, { y: .2, z }))]), MAT.vcShiny))
  const upper = new THREE.Group(); upper.position.y = .9; g.add(upper)
  upper.add(mesh(merge([part(box(3.6, 1.5, 2.5), Y, { x: -.4, y: .75 }), part(box(1.2, 1.2, 2.5), 0x5d6468, { x: -2.2, y: .7 }),
    part(box(1.3, 1.4, 1.1), GLASS, { x: .8, y: 2.2, z: .6 }), part(box(1.4, .15, 1.2), Y, { x: .8, y: 2.95, z: .6 })]), MAT.vcShiny))
  const boom = new THREE.Group(); boom.position.set(1.3, 1.1, -.5); upper.add(boom)
  boom.add(mesh(merge([part(box(4, .55, .55), Y, { x: 2, rz: 0 }), part(box(3.2, .45, .45), Y, { x: 4.6, y: -1.2, rz: -1.1 }), part(box(1.1, .9, 1.3), 0x444444, { x: 5.2, y: -2.6 })]), MAT.vcShiny))
  boom.rotation.z = .35
  g.userData.upper = upper; g.userData.boom = boom
  g.rotation.order = 'YZX'
  return g
}
MODELS.sopbil = () => {
  const g = vehicle(sopGeo, lamps(4.75, -4.62, .85, 1.1)), shut = mesh(sopShutGeo, MAT.vc), open = mesh(sopOpenGeo, MAT.vc)
  open.visible = false; g.add(shut, open); addBeams(g, 4.75, .85, 1.1)
  g.userData.hose = open; g.userData.shut = shut
  return g
}

// amber glow (additive sprites) for the indicators and the cruise's flashers, so they read from far off
let _glow = null
function amberGlow() {
  if (_glow) return _glow
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, 'rgba(255,200,90,1)'); gr.addColorStop(.2, 'rgba(255,140,10,.85)'); gr.addColorStop(1, 'rgba(255,110,0,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
  return _glow = new THREE.CanvasTexture(cv)
}
// Headlights (addBeams): a strip of light on the road ahead of each front lamp (userData.beam, one a lamp), lit at
// night, and a glare at each lamp (userData.flare) when the high beams are flashed; headlights(o, night, high) sets them
// every frame (high: 0..1). The instanced cars (the background traffic, the cruise) have the two strips as one geometry
// (beamPair) whose opacity follows the night (beamNight)
let _beamTex = null, _flareTex = null
const BEAM_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(.5, 0, 0)
function beamTex() {
  if (_beamTex) return _beamTex
  // along x from the lamps (left) to the far end, a cone widening and fading out
  const W = 128, H = 64, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), img = g.createImageData(W, H)
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
    const u = i / (W - 1), v = Math.abs(j / (H - 1) - .5) * 2, half = .45 + .55 * u
    const a = Math.max(0, 1 - v / half) ** 1.5 * Math.min(1, u * 6) * (1 - u) ** 1.3
    const k = (j * W + i) * 4; img.data[k] = 255; img.data[k + 1] = 240; img.data[k + 2] = 200; img.data[k + 3] = a * 255
  }
  g.putImageData(img, 0, 0)
  return _beamTex = new THREE.CanvasTexture(cv)
}
function flareTex() {
  if (_flareTex) return _flareTex
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,246,215,.8)'); gr.addColorStop(1, 'rgba(255,240,200,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
  return _flareTex = new THREE.CanvasTexture(cv)
}
const noPick = () => {}
// a strip's width (on the road, where it is widest), times the lamp's distance from the middle; its length at night
const BEAM_W = 2.4, BEAM_L = 14
const beamMat = () => new THREE.MeshBasicMaterial({ map: beamTex(), color: 0xfff0c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
function addBeams(g, front, z, y) {
  const mat = beamMat()
  const beam = [z, -z].map(zz => { const b = new THREE.Mesh(BEAM_GEO, mat); b.position.set(front + .2, .15, zz); b.visible = false; b.raycast = noPick; return b })
  const fm = new THREE.SpriteMaterial({ map: flareTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
  const flare = [z, -z].map(zz => { const q = new THREE.Sprite(fm); q.position.set(front + .2, y, zz); q.visible = false; q.raycast = noPick; return q })
  g.add(...beam, ...flare)
  g.userData.beam = beam; g.userData.beamW = z * BEAM_W; g.userData.flare = flare
}
// move a model's lamps' strips and glare to a front at x (a train swapped to freight: the diesel's front is further back)
function beamsAt(o, front) { for (const q of [...o.userData.beam, ...o.userData.flare]) q.position.x = front + .2 }
export function headlights(o, night, high = 0) {
  const ud = o.userData
  if (!ud.beam) return
  const on = night > .05 || high > 0
  if (on) ud.beam[0].material.opacity = Math.min(1, night * .8 * (1 + high) + high * .25)
  for (const b of ud.beam) { b.visible = on; if (on) b.scale.set(lerp(BEAM_L, 24, high), 1, ud.beamW * lerp(1, 1.25, high)) }
  const fl = high > 0 || night > .3
  for (const q of ud.flare) { q.visible = fl; q.scale.setScalar(high > 0 ? 3.4 : 1.5) }
  ud.flare[0].material.opacity = high > 0 ? high : night * .4
}
// the two strips of a model with lamps at (front, ±z), as one geometry in the model's frame, for an InstancedMesh
const beamPair = (front, z) => merge([z, -z].map(zz => BEAM_GEO.clone().scale(BEAM_L, 1, z * BEAM_W).translate(front + .2, .15, zz)))
// an instanced pair's mesh lit for the night (off by day, as headlights does)
function beamNight(m, night) { m.visible = night > .05; m.material.opacity = Math.min(1, night * .8) }
// the bus's indicators: a lamp at each corner and a repeater on each side (model +z is the right), and a glow at the
// corners; userData.blink(side, t): -1 left, 1 right, 0 off
const BLINK_OFF = new THREE.MeshStandardMaterial({ color: 0xa8701c, roughness: .4 }), BLINK_ON = new THREE.MeshStandardMaterial({ color: 0xffb030, emissive: 0xff9a10, emissiveIntensity: 3, roughness: .4 })
BLINK_OFF.userData.noSnow = BLINK_ON.userData.noSnow = true
const BLINK_AT = [[5.23, 1.45], [-5.23, 1.45]]
const busBlink = [-1, 1].map(sd => merge([...BLINK_AT.map(([x, y]) => part(box(.14, .32, .42), 0xffffff, { x, y, z: sd * 1.08 })), part(box(.5, .18, .06), 0xffffff, { x: 3.2, y: .2, z: sd * 1.32 })]))
let _blinkSprite = null
MODELS.buss = () => {
  const f = fromFile('buss'); if (f) return f
  const g = vehicle(busGeo, lamps(5.25, -5.25, .95, .95)); addBeams(g, 5.25, .95, .95)
  _blinkSprite ??= new THREE.SpriteMaterial({ map: amberGlow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const sides = [-1, 1].map((sd, k) => {
    const m = new THREE.Mesh(busBlink[k], BLINK_OFF), glow = BLINK_AT.map(([x, y]) => { const q = new THREE.Sprite(_blinkSprite); q.position.set(x * 1.02, y, sd * 1.15); q.scale.setScalar(2.4); q.visible = false; return q })
    g.add(m, ...glow)
    return { m, glow }
  })
  g.userData.blink = (side, t) => {
    const on = side !== 0 && (t * 1.6) % 1 < .5
    sides.forEach(({ m, glow }, k) => { const lit = on && side === (k ? 1 : -1); m.material = lit ? BLINK_ON : BLINK_OFF; glow.forEach(q => { q.visible = lit }) })
  }
  return g
}

function trainCarGeo(front) {
  const parts = [
    part(box(12.6, 3.3, 3.1), 0xf4f4f2, { y: .75 }),
    part(box(12.62, 1.1, 3.12), 0x24313a, { y: 2.2 }),
    part(box(12.62, .5, 3.12), 0xd63f2e, { y: 1.25 }),
    part(box(12.2, .5, 2.8), 0x9ba2a6, { y: 4.05 }),
    part(box(2.4, .7, 2.6), 0x333333, { x: 4.4, y: .1 }), part(box(2.4, .7, 2.6), 0x333333, { x: -4.4, y: .1 }),
  ]
  if (front) {
    parts.push(part(box(1.8, 2.6, 3.0), 0xf4f4f2, { x: 7, y: .75, sy: 1 }))
    parts.push(part(box(1.2, 1.2, 2.6), 0x24313a, { x: 7.1, y: 2.5, rz: -.5 }))
    parts.push(part(box(1.82, .5, 3.02), 0xd63f2e, { x: 7, y: 1.25 }))
    parts.push(part(box(.2, 1.4, .2), 0x444444, { x: 1, y: 4.3, rz: .6 }), part(box(.2, 1.4, .2), 0x444444, { x: 1.6, y: 4.3, rz: -.6 }), part(box(.3, .1, 2), 0x444444, { x: 1.3, y: 4.9 }))
  }
  return merge(parts)
}
const locoGeo = trainCarGeo(true), midGeo = trainCarGeo(false)
// lead: the train's first car, whose lamps light the line ahead (the last one's face backwards)
MODELS.tagCar = (front, lead) => {
  const g = vehicle(front ? locoGeo : midGeo, front ? lamps(7.95, -6.35, 1, 1.1) : null)
  if (lead) addBeams(g, 7.95, 1, 1.1)
  return g
}

// Neste's freight: a dark diesel loco and tank wagons
const freightLocoGeo = merge([
  part(box(12.6, 3.2, 3.1), 0x2b3a2f, { y: .75 }), part(box(4, 1.2, 3.12), 0x24313a, { x: 4.2, y: 2.4 }),
  part(box(12.62, .45, 3.12), 0xe4b45c, { y: 1.2 }), part(box(2.4, .7, 2.6), 0x333333, { x: 4.4, y: .1 }), part(box(2.4, .7, 2.6), 0x333333, { x: -4.4, y: .1 }),
])
const tankGeo = merge([
  part(box(12.4, .5, 2.6), 0x333333, { y: .55 }),
  part(new THREE.CylinderGeometry(1.45, 1.45, 11.6, 14).rotateZ(Math.PI / 2), 0x3b4a52, { y: 2.45 }),
  part(new THREE.CylinderGeometry(1.47, 1.47, 1.2, 14).rotateZ(Math.PI / 2), 0xe4b45c, { y: 2.45 }),
  part(cyl(.5, .5, .5, 8), 0x2a2f33, { y: 3.9 }),
  part(box(2.4, .7, 2.6), 0x333333, { x: 4.4, y: .1 }), part(box(2.4, .7, 2.6), 0x333333, { x: -4.4, y: .1 }),
])
MODELS.freight = loco => { const g = vehicle(loco ? freightLocoGeo : tankGeo, loco ? lamps(6.35, -6.35, 1, 1.1) : null); if (loco) addBeams(g, 6.35, 1, 1.1); return g }

// the cars on the roads, also parked at Kungsporten (towns.js)
export const carGeo = merge([
  part(box(4.2, .9, 1.9), 0xffffff, { y: .35 }),
  part(box(2.3, .75, 1.75), 0xffffff, { x: -.3, y: 1.25 }),
  part(box(2.35, .55, 1.78), 0x22303a, { x: -.3, y: 1.33 }),
  ...wheels([1.3, -1.3], .85, .42, .3),
])
const carLamps = lamps(2.12, -2.12, .65, .7)
// The raggare's old cars (their meetups at Kungsporten: the background traffic's ragg cars): an eighties wedge-nosed
// hatchback, a boxy seventies saloon, a low coupe with a spoiler, and a fifties American (the cruise's). Each model is
// its paint (white, tinted per car: paint) and the rest; front, rear: where its lamps go
const RAGG = {
  hatch: {
    paint: merge([part(box(4.4, .62, 1.76), 0xffffff, { y: .3 }), part(box(1.25, .3, 1.74), 0xffffff, { x: 1.55, y: .84, rz: -.13 }), part(box(2.1, .09, 1.56), 0xffffff, { x: -.5, y: 1.52 })]),
    rest: merge([
      part(box(2.4, .62, 1.58), GLASS, { x: -.4, y: .9 }), part(box(.95, .08, 1.5), GLASS, { x: -1.72, y: 1.22, rz: .62 }),
      part(box(.24, .26, 1.82), 0x26282a, { x: 2.22, y: .28 }), part(box(.24, .26, 1.82), 0x26282a, { x: -2.22, y: .28 }),
      ...[1, -1].map(sd => part(box(4.3, .1, .04), 0x26282a, { y: .62, z: sd * .89 })), part(box(.06, .2, 1.1), 0x1d1f21, { x: 2.21, y: .64 }),
      ...wheels([1.35, -1.35], .82, .37, .28),
    ]),
    colors: [0xb3261e, 0xf2f0e8, 0x3c5a8c, 0x1d1f21, 0x8a8f93, 0x2e5d3a], lamps: lamps(2.21, -2.21, .62, .64), len: 4.4,
  },
  saloon: {
    paint: merge([part(box(4.8, .64, 1.74), 0xffffff, { y: .3 }), part(box(2.32, .09, 1.64), 0xffffff, { x: -.25, y: 1.55 })]),
    rest: merge([
      part(box(2.28, .62, 1.62), GLASS, { x: -.25, y: .94 }),
      part(box(.28, .32, 1.8), 0x26282a, { x: 2.45, y: .26 }), part(box(.28, .32, 1.8), 0x26282a, { x: -2.45, y: .26 }),
      part(box(.06, .3, .9), CHROME, { x: 2.41, y: .6 }), ...[1, -1].map(sd => part(box(4.6, .06, .04), CHROME, { y: .72, z: sd * .88 })),
      ...wheels([1.5, -1.45], .82, .37, .28),
    ]),
    colors: [0xd8c9a3, 0x24324f, 0x6b1f24, 0xe9e7df, 0x3f5b3c, 0x9a6b3a], lamps: lamps(2.41, -2.41, .6, .62), len: 4.8,
  },
  coupe: {
    paint: merge([part(box(4.4, .56, 1.7), 0xffffff, { y: .3 }), part(box(1.9, .08, 1.52), 0xffffff, { x: -.5, y: 1.36 }), part(box(.3, .07, 1.6), 0xffffff, { x: -2.05, y: 1.05 })]),
    rest: merge([
      part(box(1.9, .5, 1.5), GLASS, { x: -.5, y: .86 }), ...[1, -1].map(sd => part(box(.1, .22, .1), 0x1d1f21, { x: -2.05, y: .85, z: sd * .6 })),
      part(box(.22, .22, 1.76), 0x1d1f21, { x: 2.21, y: .26 }), part(box(.22, .22, 1.76), 0x1d1f21, { x: -2.21, y: .26 }),
      ...[1, -1].map(sd => part(box(4.3, .14, .04), 0x1d1f21, { y: .56, z: sd * .86 })),
      ...wheels([1.35, -1.35], .8, .37, .3),
    ]),
    colors: [0xf2c230, 0xe0702a, 0x1d1f21, 0xc8312a, 0xf2f0e8], lamps: lamps(2.21, -2.21, .6, .6), len: 4.4,
  },
}
// Ville's taxi: a black saloon with a yellow sign on the roof
const villeGeo = merge([
  part(box(4.5, .9, 1.95), 0x1d2126, { y: .35 }),
  part(box(2.4, .75, 1.8), 0x1d2126, { x: -.3, y: 1.25 }),
  part(box(2.45, .55, 1.83), 0x22303a, { x: -.3, y: 1.33 }),
  part(box(.9, .38, .5), 0xffd21f, { x: -.3, y: 2 }),
  ...wheels([1.35, -1.35], .85, .42, .3),
])
MODELS.ville = () => { const g = vehicle(villeGeo, lamps(2.27, -2.27, .65, .7)); addBeams(g, 2.27, .65, .7); return g }
// Kreppelby's night cruise: long, low American cars from the fifties, two-tone, fins, chrome and whitewalls. Drawn
// instanced (vehicles.cruise), so the paint is in three geometries: body and roof (white, tinted per car) and the rest
const WHITEWALL = 0xe8e6e0, W = 0xffffff
const cruiserBody = merge([
  part(box(5.4, .7, 2.05), W, { y: .62 }),
  part(box(1.6, .32, 2.02), W, { x: 1.95, y: 1.06 }), // the bonnet
  ...[1, -1].map(sd => part(box(1.3, .42, .12), W, { x: -2.15, y: 1.15, z: sd * .92, rz: -.28 })), // the fins
])
const cruiserRoof = merge([part(box(2.2, .66, 1.86), W, { x: -.45, y: 1.3 }), part(box(2.24, .1, 1.9), W, { x: -.45, y: 1.66 })])
const cruiserRest = merge([
  part(box(2.26, .42, 1.88), GLASS, { x: -.45, y: 1.24 }),
  ...[1, -1].map(sd => part(box(4.4, .1, .04), CHROME, { x: 0, y: .78, z: sd * 1.04 })), // a chrome strip down each side
  part(box(.22, .26, 2.16), CHROME, { x: 2.76, y: .42 }), part(box(.22, .26, 2.16), CHROME, { x: -2.76, y: .42 }),
  part(box(.06, .3, 1.3), 0x9aa0a4, { x: 2.72, y: .8 }), // the grille
  ...wheels([1.65, -1.6], .9, .4, .32),
  ...[1.65, -1.6].flatMap(x => [1, -1].map(sd => part(cyl(.26, .26, .04, 12).rotateX(Math.PI / 2), WHITEWALL, { x, y: .4, z: sd * 1.07 }))),
])
const CRUISER_PAINT = [[0xc8312a, 0xf4f4f2], [0x6cc0cc, 0xf4f4f2], [0xe8a8c4, 0xf4f4f2], [0x1d1f21, 0xc8312a], [0xf2d14a, 0x1d1f21],
  [0x3a7a5a, 0xf4f4f2], [0xf4f4f2, 0x2f6fb3], [0x7a2f5a, 0xf4f4f2], [0x2f4f8a, 0x9fd3ea], [0xe07a2a, 0xf4f4f2]]
const cruiserLamps = lamps(2.72, -2.84, .72, .78)
RAGG.yank = { paint: cruiserBody, roof: cruiserRoof, rest: cruiserRest, pairs: CRUISER_PAINT, lamps: cruiserLamps, len: 5.4 }
// one of the raggare's cars, kind k, in its own paint (r: a seeded random)
function raggCar(k, r) {
  const M = RAGG[k], [c1, c2] = M.pairs ? r.pick(M.pairs) : [r.pick(M.colors), null]
  // (the yank from its file, if there is one: raggare_yank)
  const G = k === 'yank' && fileGeos('raggare_yank')
  if (G) return assemble(G, [c1, c2])
  const g = new THREE.Group(), tint = c => { const m = MAT.vcShiny.clone(); m.color.set(c); return m }
  g.add(mesh(M.paint, tint(c1)), mesh(M.rest, MAT.vcShiny), new THREE.Mesh(M.lamps.front, MAT.lamp), new THREE.Mesh(M.lamps.rear, MAT.red))
  if (M.roof) g.add(mesh(M.roof, tint(c2)))
  const bb = (M.lamps.front.computeBoundingBox(), M.lamps.front.boundingBox) // (its lamps: where the strips start)
  addBeams(g, bb.max.x - .1, bb.max.z - .3, (bb.min.y + bb.max.y) / 2)
  g.rotation.order = 'YZX'
  return g
}
// the amber flashers at the four corners (where the glow sprites go, too)
const AMBER_AT = [[2.68, .8, .9], [2.68, .8, -.9], [-2.8, .95, .9], [-2.8, .95, -.9]]
const cruiserAmber = merge(AMBER_AT.map(([x, y, z]) => part(box(.18, .2, .3), W, { x, y, z })))

// lift a centred x-axis piece more towards -x: 0 at x = +half, `lift` at x = -half
function shearUp(g, half, lift) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (half - p.getX(i)) / (2 * half) * lift)
  g.computeVertexNormals(); return g
}
export function planeGeo() {
  const C = (rt, rb, h, seg = 16) => new THREE.CylinderGeometry(rt, rb, h, seg).rotateZ(Math.PI / 2) // centred, along x (rt at -x)
  return merge([
    part(C(1.5, 1.5, 17), 0xf6f7f8, { x: 0 }),                                   // fuselage x -8.5 .. 8.5
    part(new THREE.SphereGeometry(1.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2).scale(1.8, 1, 1), 0xf6f7f8, { x: 8.5 }),
    part(shearUp(C(.45, 1.5, 6), 3, .95), 0xf6f7f8, { x: -11.5, y: 0 }),            // tail tapers up and back, flush with the fuselage
    part(box(15.5, .45, .1), 0x2f6fb3, { x: 0, y: .05, z: 1.47 }), part(box(15.5, .45, .1), 0x2f6fb3, { x: 0, y: .05, z: -1.47 }),
    part(box(1.1, .32, 1.7), 0x23313a, { x: 9.7, y: .85 }),                      // cockpit windows sit in the nose
    part(box(4.2, .3, 22), 0xe9ecee, { x: .5, y: -.6 }),
    part(box(2.4, .25, 7), 0xe9ecee, { x: -13, y: .6 }),                      // tailplane on the tail cone
    part(new THREE.BoxGeometry(3.2, 4.6, .3).translate(0, 2.3, 0), 0x2f6fb3, { x: -11.9, y: .75, rz: .38 }), // fin swept back, rooted in the tail
    part(C(.65, .75, 3.2, 12), 0xb8bec2, { x: 2.4, y: -1.25, z: 4.6 }), part(C(.65, .75, 3.2, 12), 0xb8bec2, { x: 2.4, y: -1.25, z: -4.6 }),
    part(box(.5, .7, .3), 0xb8bec2, { x: 2.4, y: -.9, z: 4.6 }), part(box(.5, .7, .3), 0xb8bec2, { x: 2.4, y: -.9, z: -4.6 }),
    part(box(.6, 1.2, .5), 0x333333, { x: 6, y: -2.2 }), part(box(.8, 1.2, .5), 0x333333, { x: -.5, y: -2.2, z: 1.4 }), part(box(.8, 1.2, .5), 0x333333, { x: -.5, y: -2.2, z: -1.4 }),
  ])
}


// ---------- vehicles from files (vehicleFiles.js; the rules for modelling one are in src/assets/vehicles/README.md) ----------
// The lights are found by colour, so they survive any modelling tool: pure white the headlights, pure red the tail
// lights, pure orange the indicators (left on the model's -z side, right on +z). Everything else is the body, in its
// own colours. A file's settings (set): rotate [x, y, z] in degrees, to face +x with y up if the tool exported it
// otherwise; length (the model's length along x, in the game's units) or scale; and unless place is false it is
// stood on the ground (y = 0) and centred on x and z, then moved by offset [x, y, z]. Without rotate it is turned to
// face +x by itself: its long side along x, its headlights at the front (turn: false leaves it as it is).
export const LIGHT_COLORS = { head: 0xffffff, tail: 0xff0000, blink: 0xff8000 }
// and the paint: parts in magenta are painted each car's own colour, parts in cyan its second (a roof in another
// colour), and so are parts in the colours the settings name (tint: [the paint's, the second's]); a model with
// neither keeps its own colours on every car
export const PAINT_COLORS = { paint: 0xff00ff, paint2: 0x00ffff }
const LIGHT_TOL = 12
const _fc = new THREE.Color()
const near = (a, b) => [16, 8, 0].every(sh => Math.abs(((a >> sh) & 255) - ((b >> sh) & 255)) <= LIGHT_TOL)
const markOf = hex => {
  for (const [k, c] of Object.entries({ ...LIGHT_COLORS, ...PAINT_COLORS })) if (near(hex, c)) return k
  return null
}
markOf.near = near
// a mesh's geometry in the file's frame, with only position and normal (and its colour, for the body)
function plainGeo(m, M, color) {
  let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
  const vc = g.attributes.color
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k)
  g.applyMatrix4(M)
  if (!g.attributes.normal) g.computeVertexNormals()
  if (color) {
    const n = g.attributes.position.count, col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const r = vc ? vc.getX(i) : 1, gg = vc ? vc.getY(i) : 1, b = vc ? vc.getZ(i) : 1
      col[i * 3] = color.r * r; col[i * 3 + 1] = color.g * gg; col[i * 3 + 2] = color.b * b
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  } else g.deleteAttribute('color')
  return g
}
const boxOfGeo = g => (g.computeBoundingBox(), g.boundingBox)
// (white: the paint's parts with a colour of their own, so they draw with the body's tinted material like the code's)
const whiten = g => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g }
// the vehicle for kind from its file, or null if it has none (the caller builds it from the code)
export function fromFile(kind) {
  const F = vehicleFile(kind)
  if (!F) return null
  return buildFromScene(F.scene, F.set)
}
// a kind's file as geometries (kept with the file: built once), or null
export function fileGeos(kind) {
  const F = vehicleFile(kind)
  if (!F) return null
  return F.geos ??= geosOf(F.scene, F.set)
}
// A file's model, turned, sized and placed, as geometries in the model's frame: body (in its own colours, vertex
// coloured), paint and paint2 (white vertex colours, to be tinted; null if the model has none), head, tail, blink (a
// list, one a part) and box (the whole model's bounds)
export function geosOf(scene, set = {}) {
  // (an OBJ is z up unless its settings say otherwise: Tinkercad's are)
  const deg = Math.PI / 180, [rx = 0, ry = 0, rz = 0] = set.rotate ?? (set.obj ? [-90, 0, 0] : [])
  scene.updateMatrixWorld(true)
  const R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx * deg, ry * deg, rz * deg, 'XYZ'))
  // every mesh, turned, sorted by what it is
  const parts = { body: [], head: [], tail: [], blink: [], paint: [], paint2: [] }
  scene.traverse(o => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return
    const mat = Array.isArray(o.material) ? o.material[0] : o.material, vc = o.geometry.attributes.color
    const col = _fc.copy(mat?.color ?? new THREE.Color(1, 1, 1))
    // (vertex colours all alike count as the mesh's colour: a light can come with them; mixed ones are body)
    const one = !vc || Array.from({ length: vc.count }, (_, i) => i).every(i => Math.abs(vc.getX(i) - vc.getX(0)) + Math.abs(vc.getY(i) - vc.getY(0)) + Math.abs(vc.getZ(i) - vc.getZ(0)) < .01)
    const seen = vc && one ? col.clone().multiply(new THREE.Color(vc.getX(0), vc.getY(0), vc.getZ(0))) : col
    // (the settings can name colours of the model to paint as well: tint, [the paint's, the second's])
    const tinted = one && (set.tint ?? []).findIndex(c => markOf.near(new THREE.Color(c).getHex(), seen.getHex()))
    const k = tinted === 0 ? 'paint' : tinted === 1 ? 'paint2' : one ? markOf(seen.getHex()) : null, M = R.clone().multiply(o.matrixWorld)
    if (k === 'paint' || k === 'paint2') parts[k].push(whiten(plainGeo(o, M, null)))
    else if (k) parts[k].push(plainGeo(o, M, null)); else parts.body.push(plainGeo(o, M, col.clone()))
  })
  if (!parts.body.length && !parts.paint.length) return null
  // facing +x: unless the settings turned it themselves, a model longer across z than along x is turned a quarter, and
  // one with its headlights behind its tail lights turned round (the front is where the white lamps are)
  const allGeo = () => Object.values(parts).flat(), turnY = a => { const Q = new THREE.Matrix4().makeRotationY(a); for (const g of allGeo()) g.applyMatrix4(Q) }
  const centre = list => { const b = new THREE.Box3(); for (const g of list) b.union(boxOfGeo(g)); return b.getCenter(new THREE.Vector3()) }
  if (!set.rotate && set.turn !== false) {
    const b0 = new THREE.Box3(); for (const g of allGeo()) b0.union(boxOfGeo(g))
    if (b0.max.z - b0.min.z > b0.max.x - b0.min.x) turnY(Math.PI / 2)
    if (parts.head.length && parts.tail.length && centre(parts.head).x < centre(parts.tail).x) turnY(Math.PI)
  }
  // its size and place
  const all = new THREE.Box3()
  for (const g of allGeo()) all.union(boxOfGeo(g))
  const len = all.max.x - all.min.x || 1, k = set.length ? set.length / len : set.scale ?? 1
  const [ox = 0, oy = 0, oz = 0] = set.offset ?? [], place = set.place !== false
  const T = new THREE.Matrix4().makeTranslation(
    (place ? -(all.min.x + all.max.x) / 2 * k : 0) + ox, (place ? -all.min.y * k : 0) + oy, (place ? -(all.min.z + all.max.z) / 2 * k : 0) + oz)
  T.multiply(new THREE.Matrix4().makeScale(k, k, k))
  for (const g of allGeo()) g.applyMatrix4(T)
  const one = list => list.length ? merge(list) : null, box = new THREE.Box3()
  for (const g of allGeo()) box.union(boxOfGeo(g))
  return { body: one(parts.body), paint: one(parts.paint), paint2: one(parts.paint2), head: one(parts.head), tail: one(parts.tail), blink: parts.blink, box }
}
// where a model's headlights' strips start: the front of its white lamps, as far out as their middles, at their height
function beamSpot(head) {
  const b = boxOfGeo(head), pos = head.attributes.position, zs = []
  for (let i = 0; i < pos.count; i++) zs.push(Math.abs(pos.getZ(i)))
  const z = zs.length ? (Math.max(...zs) + Math.min(...zs)) / 2 : (b.max.z - b.min.z) / 4
  return { front: b.max.x, z: Math.max(.3, z), y: (b.min.y + b.max.y) / 2 }
}
export function buildFromScene(scene, set = {}) {
  const G = geosOf(scene, set)
  return G && assemble(G, set.paint ?? [0xc8312a, 0xf4f4f2])
}
// a vehicle from its geometries (geosOf), its paint in [colour, second colour]
function assemble(G, [c1, c2] = []) {
  const tint = c => { const m = MAT.vcShiny.clone(); m.color.set(c); return m }
  const g = new THREE.Group()
  if (G.body) g.add(mesh(G.body, MAT.vcShiny))
  if (G.paint) g.add(mesh(G.paint, tint(c1)))
  if (G.paint2) g.add(mesh(G.paint2, tint(c2 ?? c1)))
  if (G.head) g.add(new THREE.Mesh(G.head, MAT.lamp))
  if (G.tail) g.add(new THREE.Mesh(G.tail, MAT.red))
  g.rotation.order = 'YZX'
  if (G.head) { const { front, z, y } = beamSpot(G.head); addBeams(g, front, z, y) }
  // the indicators: each side's lamps lit in turn, and a glow at their front and back ends
  if (G.blink.length) {
    _blinkSprite ??= new THREE.SpriteMaterial({ map: amberGlow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    const sides = [-1, 1].map(sd => {
      const mine = G.blink.filter(q => { const b = boxOfGeo(q); return Math.sign(b.min.z + b.max.z) === sd })
      if (!mine.length) return null
      const m = new THREE.Mesh(merge(mine), BLINK_OFF), boxes = mine.map(boxOfGeo)
      const ends = [boxes.reduce((a, q) => q.max.x > a.max.x ? q : a), boxes.reduce((a, q) => q.min.x < a.min.x ? q : a)]
      const glow = [...new Set(ends)].map(q => { const s = new THREE.Sprite(_blinkSprite), c = q.getCenter(new THREE.Vector3()); s.position.set(c.x * 1.02, c.y, c.z * 1.06); s.scale.setScalar(2.4); s.visible = false; s.raycast = noPick; return s })
      g.add(m, ...glow)
      return { m, glow, sd }
    }).filter(Boolean)
    g.userData.blink = (side, t) => {
      const on = side !== 0 && (t * 1.6) % 1 < .5
      for (const { m, glow, sd } of sides) { const lit = on && side === sd; m.material = lit ? BLINK_ON : BLINK_OFF; glow.forEach(q => { q.visible = lit }) }
    }
  }
  g.userData.fromFile = true
  return g
}

// The fifties cruiser, as the raggare's yank and the night cruise draw it: from its file (raggare_yank) if there is
// one, else from the code. { paint, roof, rest, lamps: { front, rear }, amberAt (the four flashers' corners), amber
// (their boxes), beam: { front, z } }. paint and roof are white, tinted per car; either can be null
export function cruiser() {
  const G = fileGeos('raggare_yank')
  if (!G) return { paint: cruiserBody, roof: cruiserRoof, rest: cruiserRest, lamps: cruiserLamps, amberAt: AMBER_AT, amber: cruiserAmber, beam: { front: 2.72, z: .72 } }
  const b = G.box, h = G.head ? boxOfGeo(G.head) : null, y = h ? (h.min.y + h.max.y) / 2 : (b.max.y - b.min.y) * .6
  const at = [[b.max.x - .08, y, b.max.z - .2], [b.max.x - .08, y, b.min.z + .2], [b.min.x + .08, y, b.max.z - .2], [b.min.x + .08, y, b.min.z + .2]]
  const empty = () => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3))
  const spot = G.head ? beamSpot(G.head) : { front: b.max.x, z: .7 }
  return {
    paint: G.paint, roof: G.paint2, rest: G.body,
    lamps: { front: G.head ?? empty(), rear: G.tail ?? empty() },
    amberAt: at, amber: G.blink.length ? merge(G.blink.map(q => whiten(q.clone()))) : merge(at.map(([x, yy, z]) => part(box(.18, .2, .3), W, { x, y: yy, z }))),
    beam: { front: spot.front, z: spot.z },
  }
}

// (used by world/vehicles.js)
export { lamps, vehicle, KINGPIN, TRAILER_AXLE, sticker, amberGlow, noPick, beamMat, beamsAt, beamPair, beamNight, locoGeo, midGeo, freightLocoGeo, tankGeo, carLamps, cruiserBody, cruiserRoof, cruiserRest, CRUISER_PAINT, cruiserLamps, raggCar, AMBER_AT, cruiserAmber }
