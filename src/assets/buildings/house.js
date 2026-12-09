// House models, drawn instanced: a unit body (a box with its base at y = 0, scaled to the house's footprint and
// height), a unit gable roof, a chimney, and each kind's walls (house, red cottage, apartment block, barn) painted with
// its windows, which light up at night. Where the houses stand is world/towns.js (Builder).
import * as THREE from 'three'
import { box, gable } from '../../world/kit.js'

// ---------- wall textures (window patterns) ----------
function wallTextures(kind) {
  const W = 128, H = 64
  const c = document.createElement('canvas'), e = document.createElement('canvas')
  c.width = e.width = W; c.height = e.height = H
  const g = c.getContext('2d'), ge = e.getContext('2d')
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H)
  const win = (x, y, w, h, frame, lit) => {
    g.fillStyle = frame; g.fillRect(x - 2, y - 2, w + 4, h + 4)
    g.fillStyle = '#3b4a55'; g.fillRect(x, y, w, h)
    g.fillStyle = 'rgba(190,225,240,.35)'; g.fillRect(x, y, w, h * .45)
    g.fillStyle = frame; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h / 2 - 1, w, 2)
    if (lit) { ge.fillStyle = '#ffcf7a'; ge.fillRect(x, y, w, h) }
  }
  if (kind === 'house') {
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, W, H)
    for (let y = 4; y < H; y += 6) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, y, W, 1) }
    win(18, 20, 18, 22, '#fbfbf8', true); win(92, 20, 18, 22, '#fbfbf8', false)
    g.fillStyle = '#6a5040'; g.fillRect(56, 26, 16, 38)
    ge.fillStyle = '#000'
  } else if (kind === 'red') {
    g.fillStyle = '#9e2b22'; g.fillRect(0, 0, W, H)
    for (let x = 0; x < W; x += 5) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, 0, 1, H) }
    g.fillStyle = '#f3efe6'; g.fillRect(0, 0, 7, H); g.fillRect(W - 7, 0, 7, H); g.fillRect(0, 0, W, 4)
    win(22, 20, 16, 20, '#f3efe6', true); win(90, 20, 16, 20, '#f3efe6', true)
    g.fillStyle = '#5e3427'; g.fillRect(56, 28, 16, 36)
  } else if (kind === 'block') {
    g.fillStyle = '#efece6'; g.fillRect(0, 0, W, H)
    for (let f = 0; f < 4; f++) for (let k = 0; k < 6; k++) {
      const x = 8 + k * 20, y = 5 + f * 15
      g.fillStyle = '#44525c'; g.fillRect(x, y, 12, 9)
      g.fillStyle = 'rgba(190,225,240,.3)'; g.fillRect(x, y, 12, 4)
      if ((f * 7 + k * 3) % 5 < 3) { ge.fillStyle = (f + k) % 3 ? '#ffd38a' : '#cfe4ff'; ge.fillRect(x, y, 12, 9) }
    }
  } else if (kind === 'barn') {
    g.fillStyle = '#8f2a21'; g.fillRect(0, 0, W, H)
    for (let x = 0; x < W; x += 6) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 1.5, H) }
    g.fillStyle = '#f3efe6'; g.fillRect(40, 18, 48, 46); g.fillStyle = '#7a241c'; g.fillRect(44, 22, 40, 42)
    g.strokeStyle = '#f3efe6'; g.lineWidth = 3; g.beginPath(); g.moveTo(44, 22); g.lineTo(84, 64); g.moveTo(84, 22); g.lineTo(44, 64); g.stroke()
  }
  const t = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e)
  t.colorSpace = te.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return [t, te]
}

// every wall material made, so the world can light their windows at night (emissiveIntensity)
export const windowMats = []
export function wallMat(kind) {
  const [map, em] = wallTextures(kind)
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: .85 })
  windowMats.push(m)
  return m
}

export const HOUSE_KINDS = ['house', 'red', 'block', 'barn']
// the materials of one board's houses: each kind's walls, and the flat roof on top of the body (under the gable)
export function houseMats() {
  const walls = Object.fromEntries(HOUSE_KINDS.map(k => [k, wallMat(k)]))
  return { walls, flatRoof: new THREE.MeshStandardMaterial({ color: 0x5f6366, roughness: .9 }) }
}
// the body: a unit box on y = 0 (its six faces: sides, top, bottom, sides; the walls on the sides, the flat roof on
// top and bottom: bodyMats)
export const bodyGeo = () => new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)
export const bodyMats = (wall, flatRoof) => [wall, wall, flatRoof, flatRoof, wall, wall]
// the gable roof (unit, its ridge along x, a little overhang) and its material (coloured per house)
export const roofGeo = () => gable(1, 1, 1, .07)
export const roofMat = () => new THREE.MeshStandardMaterial({ roughness: .75, flatShading: true })
// a chimney (unit box)
export const chimneyGeo = () => box(1, 1, 1)
export const chimneyMat = () => new THREE.MeshStandardMaterial({ color: 0x8a5a48, roughness: .9 })
