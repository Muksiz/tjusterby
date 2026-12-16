// The airliner: drawn in Tinkercad (scripts/model-import.js --aircraft --part: airliner-main.js, airliner-gear.js,
// airliner-joints.js), the airframe and its landing gear, lined up by a blue pin (not drawn). Nose towards +x, its wheels
// on y = 0. Its lights work as an airliner's do:
// - navigation lights, always on: red on the left (port) wingtip, green on the right (starboard), white on the tail;
// - the white strobes on the wingtips, a double flash every STROBE seconds, in the air and on the runway;
// - the red anti-collision beacons, top and bottom, a flash each every BEACON seconds, whenever its engines run;
// - the landing lights (the wing roots' and the nose gear's), on while it is low: taking off, and landing.
// airliner() is the plane; userData.lights(t, state, night) sets its lights each frame (state: { running, landing }),
// userData.gearDown(k) folds its gear (1 down, 0 stowed).
import * as THREE from 'three/webgpu'
import { mesh, MAT } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { flareTex, redGlow, noPick } from './lights.js'
import * as main from './airliner-main.js'
import * as gear from './airliner-gear.js'
import { JOINTS } from './airliner-joints.js'

export const STROBE = 1.2, BEACON = 1.1
// (the gear folds up into the belly about where its pin lines it up)
const PIN = JOINTS['gear|main']

// a geometry's triangles whose middles pass keep(x, y, z), as a geometry of their own
function trisWhere(geo, keep) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, keepI = []
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3
    if (keep(x, y, z)) keepI.push(i, i + 1, i + 2)
  }
  const out = new THREE.BufferGeometry()
  for (const [k, a] of Object.entries(g.attributes)) {
    const arr = new a.array.constructor(keepI.length * a.itemSize)
    keepI.forEach((v, j) => { for (let c = 0; c < a.itemSize; c++) arr[j * a.itemSize + c] = a.array[v * a.itemSize + c] })
    out.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize))
  }
  return out
}
const centre = g => { g.computeBoundingBox(); return g.boundingBox.getCenter(new THREE.Vector3()) }

// the lamps sorted by where they are: the navigation lights by side, whatever colour each was drawn in (red is the left,
// -z, wing's), and the white ones into the wingtips' strobes and the tail's light
const NAV = merge2([main.navRed, main.navGreen])
const SPAN = (() => { NAV.computeBoundingBox(); return NAV.boundingBox.max.z })()
const PORT = trisWhere(NAV, (x, y, z) => z < 0), STARBOARD = trisWhere(NAV, (x, y, z) => z > 0)
const STROBES = trisWhere(main.navWhite, (x, y, z) => Math.abs(z) > SPAN * .5), TAIL = trisWhere(main.navWhite, (x, y, z) => Math.abs(z) <= SPAN * .5)
const BEACON_TOP = trisWhere(main.beacons, (x, y) => y > PIN[1] + 1), BEACON_LOW = trisWhere(main.beacons, (x, y) => y <= PIN[1] + 1)
function merge2(L) {
  const parts = L.filter(Boolean).map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry()
  for (const k of Object.keys(parts[0].attributes)) {
    const n = parts.reduce((s, g) => s + g.attributes[k].array.length, 0), arr = new Float32Array(n)
    let o = 0
    for (const g of parts) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length }
    out.setAttribute(k, new THREE.BufferAttribute(arr, parts[0].attributes[k].itemSize))
  }
  return out
}

// the lamps' glass: lit (each its colour) and dark
const lit = (c, i = 3) => { const m = standardMat({ color: c, emissive: c, emissiveIntensity: i, roughness: .4 }); m.userData.noSnow = true; return m }
const dark = c => { const m = standardMat({ color: c, roughness: .4 }); m.userData.noSnow = true; return m }
const MATS = {
  red: lit(0xff2a1a), green: lit(0x2aff5a), white: lit(0xffffff), land: lit(0xfff4d8, 2.4),
  redOff: dark(0x5a1612), whiteOff: dark(0xb8bcc0), landOff: dark(0xd8d8d0),
}
// the glow round a lamp, so it reads from far off (additive sprites): white, red and green
let SPRITES = null
const sprites = () => SPRITES ??= {
  white: new THREE.SpriteMaterial({ map: flareTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  red: new THREE.SpriteMaterial({ map: redGlow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  green: new THREE.SpriteMaterial({ map: flareTex(), color: 0x3aff6a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
}

// the airliner, standing on its wheels; parked: its navigation lights' glass lit, nothing flashing, no glows
export function airliner({ parked = false } = {}) {
  const S = sprites(), g = new THREE.Group()
  g.add(mesh(main.rest, MAT.vcShiny))
  // (the gear: turned about the pin to fold up)
  const gearG = new THREE.Group(); gearG.position.set(...PIN)
  const gm = mesh(gear.rest, MAT.vcShiny); gm.position.set(-PIN[0], -PIN[1], -PIN[2]); gearG.add(gm)
  g.add(gearG)
  const lamp = (geo, mat, parent = g, off = null) => { const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.raycast = noPick; if (off) m.position.copy(off); parent.add(m); return m }
  lamp(PORT, MATS.red); lamp(STARBOARD, MATS.green); lamp(TAIL, MATS.white)
  const strobe = lamp(STROBES, MATS.whiteOff), beacons = [lamp(BEACON_TOP, MATS.redOff), lamp(BEACON_LOW, MATS.redOff)]
  const landing = [lamp(main.landing, MATS.landOff)]
  if (gear.landing) landing.push(lamp(gear.landing, MATS.landOff, gearG, gm.position))
  const glow = (mat, geo, size, parent = g, off = null) => {
    const s = new THREE.Sprite(mat); s.visible = !parked; s.position.copy(centre(geo)); if (off) s.position.add(off)
    s.scale.setScalar(size); s.raycast = noPick; parent.add(s); return s
  }
  // (parked: the glows made but never shown)
  const glows = {
    port: glow(S.red, PORT, 2.2), starboard: glow(S.green, STARBOARD, 2.2), tail: glow(S.white, TAIL, 1.6),
    strobes: [1, -1].map(sd => { const s = glow(S.white, STROBES, 4); s.position.z = sd * SPAN; s.visible = false; return s }),
    beacons: [BEACON_TOP, BEACON_LOW].map(b => { const s = glow(S.red, b, 3); s.visible = false; return s }),
    landing: [glow(S.white, main.landing, 3.5), ...(gear.landing ? [glow(S.white, gear.landing, 3, gearG, gm.position)] : [])],
  }
  glows.landing.forEach(s => (s.visible = false))
  // the gear folding: 1 down, 0 stowed (flat into the belly, then gone)
  g.userData.gearDown = k => { gearG.scale.y = Math.max(.05, k); gearG.visible = k > .02 }
  // each frame: t seconds, state { running: engines on (the beacons), landing: low, taking off or landing }, night 0..1
  g.userData.lights = (t, { running = true, landing: low = false } = {}, night = 1) => {
    const steady = .35 + .65 * night
    if (!parked) glows.port.material.opacity = glows.starboard.material.opacity = glows.tail.material.opacity = steady
    // (the strobes: two quick flashes, then dark; the beacons: one flash each, the lower half a beat later)
    const ph = t % STROBE, flash = running && (ph < .06 || (ph > .16 && ph < .22))
    strobe.material = flash ? MATS.white : MATS.whiteOff
    for (const s of glows.strobes) s.visible = flash && !parked
    beacons.forEach((b, i) => {
      const on = running && ((t + i * BEACON / 2) % BEACON) < .12
      b.material = on ? MATS.red : MATS.redOff; glows.beacons[i].visible = on && !parked
    })
    for (const m of landing) m.material = low ? MATS.land : MATS.landOff
    for (const s of glows.landing) s.visible = low && !parked
  }
  g.userData.lights(0, { running: false })
  return g
}
