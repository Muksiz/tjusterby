// House models, drawn instanced: a unit body (a box with its base at y = 0, scaled to the house's footprint and
// height), a unit gable roof, a chimney, and each kind's walls (house, red cottage, apartment block, barn) painted with
// its windows, which light up at night. Where the houses stand is world/scenery.js (buildHouses).
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { box, gable, part, merge, cyl } from '../../world/kit.js'

// ---------- wall textures (window patterns) ----------
function wallTextures(kind) {
  const home = kind === 'house' || kind === 'red'
  const W = home ? 256 : 128, H = 64
  const c = document.createElement('canvas'), e = document.createElement('canvas')
  c.width = e.width = W; c.height = e.height = H
  const g = c.getContext('2d'), ge = e.getContext('2d')
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H)
  const win = (x, y, w, h, frame, lit) => {
    g.fillStyle = frame; g.fillRect(x - 2, y - 2, w + 4, h + 4)
    g.fillStyle = '#3b4a55'; g.fillRect(x, y, w, h)
    g.fillStyle = 'rgba(190,225,240,.35)'; g.fillRect(x, y, w, h * .45)
    g.fillStyle = frame; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h / 2 - 1, w, 2)
    if (lit) {
      ge.fillStyle = '#ffcf7a'; ge.fillRect(x, y, w, h)
      ge.fillStyle = '#000'; ge.fillRect(x + w / 2 - 1, y, 2, h); ge.fillRect(x, y + h / 2 - 1, w, 2)
    }
  }
  if (home) {
    // Two panels on one texture. Only the porch side has a door.
    const red = kind === 'red', trim = '#faf4df'
    g.fillStyle = red ? '#9e2b22' : '#f4f2ec'; g.fillRect(0, 0, W, H)
    g.fillStyle = 'rgba(0,0,0,.09)'
    if (red) for (let x = 0; x < W; x += 4) g.fillRect(x, 0, 1, H)
    else for (let y = 4; y < H; y += 4) g.fillRect(0, y, W, 1)
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, W, 4)
    for (const x of [0, 128]) {
      win(x + 18, 12, 18, 18, trim, true)
      win(x + 92, 12, 18, 18, trim, red)
      g.fillStyle = trim; g.fillRect(x, 0, 3, H); g.fillRect(x + 125, 0, 3, H)
    }
    g.fillStyle = trim; g.fillRect(53, 12, 22, 38)
    const door = red ? '#374648' : '#5e3926'
    g.fillStyle = door; g.fillRect(56, 14, 16, 36)
    g.fillStyle = '#92adba'; g.fillRect(59, 17, 10, 8)
    ge.fillStyle = '#ffc875'; ge.fillRect(59, 17, 10, 8)
    g.fillStyle = door; g.fillRect(63, 17, 2, 8)
    ge.fillStyle = '#000'; ge.fillRect(63, 17, 2, 8)
    for (const x of [58, 65]) {
      g.fillStyle = '#292626'; g.fillRect(x, 30, 5, 10)
      g.fillStyle = door; g.fillRect(x + 1, 31, 3, 8)
    }
    g.fillStyle = '#d7aa56'; g.fillRect(68, 27, 3, 1)
    g.fillStyle = '#76716b'; g.fillRect(0, 45, W, H - 45)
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
  const m = standardMat({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: .85 })
  windowMats.push(m)
  return m
}
// the materials of houses that are gone (a Set)
export function forgetWindows(gone) { for (let i = windowMats.length - 1; i >= 0; i--) if (gone.has(windowMats[i])) windowMats.splice(i, 1) }

export const HOUSE_KINDS = ['house', 'red', 'block', 'barn']
// the materials of one board's houses: each kind's walls, and the flat roof on top of the body (under the gable)
export function houseMats() {
  const walls = Object.fromEntries(HOUSE_KINDS.map(k => [k, wallMat(k)]))
  return { walls, flatRoof: standardMat({ color: 0x5f6366, roughness: .9 }) }
}
// the body: a unit box on y = 0 (its six faces: sides, top, bottom, sides; the walls on the sides, the flat roof on
// top and bottom: bodyMats)
export function bodyGeo(home = false) {
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)
  if (home) {
    const { uv, normal } = geo.attributes
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + (normal.getZ(i) === 1 ? 0 : 1)) / 2)
  }
  return geo
}
export const bodyMats = (wall, flatRoof) => [wall, wall, flatRoof, flatRoof, wall, wall]
// the gable roof (unit, its ridge along x, a little overhang) and its material (coloured per house)
export const roofGeo = () => gable(1, 1, 1, .07)
export const roofMat = () => standardMat({ roughness: .75, flatShading: true })
// Brick stack with an overhanging stone cap and a dark flue.
export const chimneyGeo = () => merge([
  part(box(1, .93, 1), 0x8a5a48),
  part(box(1.24, .06, 1.24), 0x645d54, { y: .93 }),
  part(box(.68, .01, .68), 0x2a2726, { y: .99 }),
])
export const chimneyMat = () => standardMat({ vertexColors: true, roughness: .9 })

// Close-up joinery in wall coordinates. The origin is at the eaves and the wall extends down to -1,
// including the buried skirt. Match the window centres and sills to the two painted panels above.
const trim = 0xfff5dc
export function porchGeo() {
  const parts = []
  for (const x of [-.49, .49]) for (const z of [-.49, .49]) {
    parts.push(part(box(.038, 1, .046), trim, { x, y: -1, z }))
  }
  for (let side = 0; side < 4; side++) {
    for (const x of [-37 / 128, 37 / 128]) {
      const frame = [
        part(box(.205, .026, .045), trim, { x, y: -.514, z: .514 }),
        part(box(.19, .035, .024), trim, { x, y: -.18, z: .506 }),
        ...[-.08, .08].map(dx => part(box(.021, .32, .022), trim, { x: x + dx, y: -.5, z: .505 })),
      ]
      for (const piece of frame) parts.push(piece.rotateY(side * Math.PI / 2))
    }
  }
  // Timber porch with a pitched canopy, two supporting posts and a stone stoop.
  parts.push(
    part(box(.32, .29, .22), 0x82786b, { y: -.94, z: .605 }),
    part(box(.27, .265, .09), 0x998e7c, { y: -.94, z: .75 }),
    part(gable(.28, .39, .13), 0x465059, { y: -.16, z: .62, ry: Math.PI / 2 }),
    part(box(.38, .034, .032), trim, { y: -.188, z: .74 }),
  )
  for (const x of [-.142, .142]) {
    parts.push(part(box(.027, .49, .037), trim, { x, y: -.65, z: .714 }))
    parts.push(part(box(.125, .016, .026), trim, { x: x * .76, y: -.226, z: .714, rz: Math.sign(x) * -.84 }))
    parts.push(part(box(.022, .021, .21), 0x684937, { x, y: -.504, z: .608 }))
    for (const z of [.548, .602, .656]) parts.push(part(box(.011, .146, .014), trim, { x, y: -.65, z }))
  }
  // Shallow flower boxes below the front sills. The two plain cottages share this close-up batch.
  for (const x of [-37 / 128, 37 / 128]) {
    parts.push(part(box(.186, .038, .054), 0x9a533a, { x, y: -.571, z: .525 }))
    parts.push(part(box(.19, .013, .058), 0xd69565, { x, y: -.535, z: .525 }))
    for (const t of [-1, 0, 1]) {
      parts.push(part(new THREE.OctahedronGeometry(.034), t ? 0x446834 : 0x658237,
        { x: x + t * .056, y: -.518, z: .533, sx: 1.28, sy: .85 }))
      parts.push(part(new THREE.OctahedronGeometry(.017), 0xcd4054, { x: x + t * .056, y: -.495, z: .544 }))
    }
  }
  return merge(parts)
}

// The roof has its own vertical scale. Follow both slopes with bargeboards and put a circular
// cross-paned attic light in each end, just proud of the gable face.
export function gableTrimGeo() {
  const parts = [part(box(1.17, .036, .029), 0x423e39, { y: .985 })]
  for (const sign of [-1, 1]) {
    parts.push(part(box(1.15, .06, .032), trim, { y: -.055, z: sign * .56 }))
    for (let i = -4; i <= 4; i++) {
      const seam = new THREE.PlaneGeometry(.005, Math.hypot(1, .57)).rotateX(-Math.atan(.57))
      parts.push(part(seam, 0x292a2b, { x: i * .12, y: .506, z: sign * .285, ry: sign < 0 ? Math.PI : 0 }))
    }
    const x = sign * .575
    for (const slope of [-1, 1]) {
      parts.push(part(new THREE.BoxGeometry(.028, Math.hypot(1, .57), .052), trim,
        { x, y: .49, z: slope * .285, rx: -slope * Math.atan(.57) }))
    }
    parts.push(
      part(cyl(.112, .112, .022, 12), trim, { x, y: .37, rz: -sign * Math.PI / 2, sx: 1.8 }),
      part(cyl(.083, .083, .024, 12), 0x354552, { x, y: .37, rz: -sign * Math.PI / 2, sx: 1.8 }),
      part(box(.012, .32, .013), trim, { x: sign * .599, y: .21 }),
      part(box(.012, .024, .17), trim, { x: sign * .60, y: .358 }),
    )
  }
  return merge(parts)
}
