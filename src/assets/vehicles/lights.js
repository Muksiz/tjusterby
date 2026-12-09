// Vehicle lights: the amber glow, the headlight beams on the road and the glare of the high beams
// (addBeams, headlights), and the instanced cars' beam pairs (beamPair, beamNight).
import * as THREE from 'three'
import { lerp } from '../../world/geo.js'
import { merge } from '../../world/kit.js'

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

export { amberGlow, noPick, beamMat, addBeams, beamsAt, beamPair, beamNight }

// the indicators' and hazard lights' materials, off and on, and the glow round them when lit (the bus, the dump truck)
const BLINK_OFF = new THREE.MeshStandardMaterial({ color: 0xa8701c, roughness: .4 }), BLINK_ON = new THREE.MeshStandardMaterial({ color: 0xffb030, emissive: 0xff9a10, emissiveIntensity: 3, roughness: .4 })
BLINK_OFF.userData.noSnow = BLINK_ON.userData.noSnow = true
let _blinkSprite = null
export const blinkSprite = () => _blinkSprite ??= new THREE.SpriteMaterial({ map: amberGlow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
export { BLINK_OFF, BLINK_ON }
