// Vehicle lights: the amber glow, the headlight beams on the road and the glare of the high beams
// (addBeams, headlights), and the instanced cars' beam pairs (beamPair, beamNight).
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { lerp } from '../../world/geo.js'
import { MAT, part, merge, box } from '../../world/kit.js'
import { beamAlpha, BEAM_W, TONE, PARK } from '../../world/beam.js'

// amber glow (additive sprites) for the indicators and the cruise's flashers, so they read from far off
let _glow = null
function glowTex(stops) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  stops.forEach(([at, c]) => gr.addColorStop(at, c))
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(cv)
}
function amberGlow() {
  return _glow ??= glowTex([[0, 'rgba(255,200,90,1)'], [.2, 'rgba(255,140,10,.85)'], [1, 'rgba(255,110,0,0)']])
}
// the same in red: a tail light flashing (the night cruise's old cars)
let _redGlow
function redGlow() {
  return _redGlow ??= glowTex([[0, 'rgba(255,70,50,1)'], [.2, 'rgba(230,10,0,.8)'], [1, 'rgba(200,0,0,0)']])
}
// Headlights (addBeams): one quad on the road ahead of the front lamps (userData.beam, an array of it), its texture the
// pattern of both lamps (beamAlpha: a rounded fan in which two spots run together into one pool), lit at night, and a glare at each lamp
// (userData.flare) when the high beams are flashed; headlights(o, night, high) sets them every frame (high: 0..1). Old
// vehicles light warm yellow, modern ones white (TONE, lampTone). The instanced cars (the background traffic, the
// cruise) have the quad in one geometry (beamPair), tinted per car, whose opacity follows the night (beamNight)
let _beamTex = null, _flareTex = null
const BEAM_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(.5, 0, 0)
function beamTex() {
  if (_beamTex) return _beamTex
  // along x from the lamps (left) to the far end; the canvas's rows run from the model's -z (top) to +z (its right)
  const W = 128, H = 96, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), img = g.createImageData(W, H)
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
    const a = beamAlpha((i + .5) / W, ((j + .5) / H) * 2 - 1)
    const k = (j * W + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = a * 255
  }
  g.putImageData(img, 0, 0)
  return _beamTex = new THREE.CanvasTexture(cv)
}
function flareTex() {
  if (_flareTex) return _flareTex
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
  return _flareTex = new THREE.CanvasTexture(cv)
}
const noPick = () => {}
// the quad's length at night
const BEAM_L = 14
// the quad's opacity at full night, and the most a flash of the high beams adds (additive on snow: kept well below 1)
const BEAM_NIGHT = .55, BEAM_HIGH = .2
const beamMat = (color = 0xffffff) => new THREE.MeshBasicMaterial({ map: beamTex(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
function addBeams(g, front, z, y, old = false) {
  const beam = new THREE.Mesh(BEAM_GEO, beamMat()); beam.position.set(front + .2, .15, 0); beam.visible = false; beam.raycast = noPick
  const fm = new THREE.SpriteMaterial({ map: flareTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
  const flare = [z, -z].map(zz => { const q = new THREE.Sprite(fm); q.position.set(front + .2, y, zz); q.visible = false; q.raycast = noPick; return q })
  g.add(beam, ...flare)
  g.userData.beam = [beam]; g.userData.beamW = z * BEAM_W; g.userData.flare = flare
  lampTone(g, old)
}
// light a model's lamps, beam and glare old (warm) or modern (white); userData.lamps: its front lamps' meshes
const LAMP_MATS = [MAT.lamp, MAT.ledLamp, MAT.lampPark, MAT.ledLampPark]
const lampMat = (old, park) => park ? (old ? MAT.lampPark : MAT.ledLampPark) : old ? MAT.lamp : MAT.ledLamp
function lampTone(g, old) {
  const T = old ? TONE.old : TONE.modern
  g.userData.lamps = g.children.filter(c => LAMP_MATS.includes(c.material)); g.userData.old = old
  for (const c of g.userData.lamps) c.material = lampMat(old, false)
  if (!g.userData.beam) return
  g.userData.beam[0].material.color.set(T.beam); g.userData.flare[0].material.color.set(T.beam)
}
// move a model's lamps' strips and glare to a front at x (a train swapped to freight: the diesel's front is further back)
function beamsAt(o, front) { for (const q of [...o.userData.beam, ...o.userData.flare]) q.position.x = front + .2 }
// park: 0..1, how far it has dimmed to its parking lights (standing in a bay: see beam.js PARK)
export function headlights(o, night, high = 0, park = 0) {
  const ud = o.userData
  if (!ud.beam) return
  const on = (night > .05 && park < 1) || high > 0
  if (on) ud.beam[0].material.opacity = night * BEAM_NIGHT * (1 - park) + high * BEAM_HIGH
  if (ud.lamps) for (const l of ud.lamps) l.material = lampMat(ud.old, park > .5)
  for (const b of ud.beam) { b.visible = on; if (on) b.scale.set(lerp(BEAM_L, 24, high), 1, ud.beamW * lerp(1, 1.25, high)) }
  const fl = high > 0 || night > .3
  for (const q of ud.flare) { q.visible = fl; q.scale.setScalar(high > 0 ? 3.4 : 1.5) }
  ud.flare[0].material.opacity = high > 0 ? high : night * .4 * lerp(1, PARK.glare, park)
}
// the quad of a model with lamps at (front, ±z), in the model's frame, for an InstancedMesh
const beamPair = (front, z) => BEAM_GEO.clone().scale(BEAM_L, 1, z * BEAM_W).translate(front + .2, .15, 0)
// an instanced pair's mesh lit for the night (off by day, as headlights does)
function beamNight(m, night) { m.visible = night > .05; m.material.opacity = night * BEAM_NIGHT }

export { amberGlow, redGlow, noPick, beamMat, addBeams, beamsAt, lampMat, lampTone, beamPair, beamNight }

// the indicators' and hazard lights' materials, off and on, and the glow round them when lit (the bus, the dump truck)
const BLINK_OFF = standardMat({ color: 0xa8701c, roughness: .4 }), BLINK_ON = standardMat({ color: 0xffb030, emissive: 0xff9a10, emissiveIntensity: 3, roughness: .4 })
BLINK_OFF.userData.noSnow = BLINK_ON.userData.noSnow = true
let _blinkSprite = null
export const blinkSprite = () => _blinkSprite ??= new THREE.SpriteMaterial({ map: amberGlow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
export { BLINK_OFF, BLINK_ON, MARK_ON }

// Side marker lamps (a lorry's small amber lamps along each side): lit amber while it drives, and those on one side
// blinking with that side's indicator. sideMarkers(g, rows) puts them on the model: rows [[parent, [[x, y], ...], z]],
// a row on each side (±z) of the parent (the cab, or a trailer that swings on its own). g.userData.markers(side, t)
// sets them each frame: side -1 left, 1 right, 2 both (hazards), 0 none blinking, null all off (parked)
const MARK_ON = standardMat({ color: 0xffa040, emissive: 0xff7a10, emissiveIntensity: 1.4, roughness: .4 })
MARK_ON.userData.noSnow = true
const markGeo = at => merge(at.map(([x, y]) => part(box(.2, .1, .05), 0xffffff, { x, y })))
export function sideMarkers(g, rows) {
  const sides = [[], []]
  for (const [parent, at, z] of rows) {
    const geo = markGeo(at)
    sides.forEach((ms, k) => { const m = new THREE.Mesh(geo, MARK_ON); m.position.z = (k ? 1 : -1) * z; m.raycast = noPick; parent.add(m); ms.push(m) })
  }
  markerSides(g, sides)
}
// side marker lamps already on the model (an imported model's: sides, [left meshes, right meshes]), lit and blinking as
// sideMarkers' (userData.markers)
export function markerSides(g, sides) {
  for (const ms of sides) for (const m of ms) { m.material = MARK_ON; m.raycast = noPick }
  let was = null
  g.userData.markers = (side, t) => {
    const on = (t * 1.6) % 1 < .5, key = side == null ? 'off' : side === 0 ? 'on' : side + (on ? 'b' : 'd')
    if (key === was) return
    was = key
    sides.forEach((ms, k) => {
      const sd = k ? 1 : -1, blinking = side === sd || side === 2
      const mat = side == null ? BLINK_OFF : blinking ? (on ? BLINK_ON : BLINK_OFF) : MARK_ON
      for (const m of ms) m.material = mat
    })
  }
}
