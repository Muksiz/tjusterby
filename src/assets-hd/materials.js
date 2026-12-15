// The high-detail set's materials: made once, when the set is first used (the textures are drawn on the CPU, a few
// tens of milliseconds each, so nothing here runs at startup). All are the game's own standardMat, so snow, fog, the
// night and the shadows treat them like any other surface; vertex colours tint the greyscale textures, so one material
// serves every paint a house comes in.
import * as THREE from 'three/webgpu'
import { standardMat } from '../world/material.js'
import { NIGHT_MATS } from '../world/kit.js'
import { sunGlass } from '../world/glints.js'
import * as G from './texgen.js'
import { COLOUR } from './palette.js'
import { foliageTexture } from './vegetation.js'
import { swaying } from '../assets/nature/tree.js'

function dataTex(rgb, n, { srgb = true } = {}) {
  const rgba = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) { rgba[i * 4] = rgb[i * 3]; rgba[i * 4 + 1] = rgb[i * 3 + 1]; rgba[i * 4 + 2] = rgb[i * 3 + 2]; rgba[i * 4 + 3] = 255 }
  const t = new THREE.DataTexture(rgba, n, n, THREE.RGBAFormat)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.anisotropy = 8
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.needsUpdate = true
  return t
}
// a surface from a generator's result: its albedo and the normal map of its height
export function surface(tex, { normal = 2, rough = .85, ...rest } = {}) {
  const map = dataTex(tex.rgb, tex.n), normalMap = dataTex(G.normalOf(tex.height, tex.n, normal), tex.n, { srgb: false })
  return standardMat({ map, normalMap, normalScale: new THREE.Vector2(1, 1), vertexColors: true, roughness: rough, ...rest })
}

// a window's room, painted: four views through the glass (a curtain, a lamp, a plant on the sill, an empty dark room)
function interiorTexture() {
  const S = 128, cv = document.createElement('canvas')
  cv.width = S * 4; cv.height = S
  const g = cv.getContext('2d')
  const room = (i, wall, curtain, lamp) => {
    const x = i * S
    g.fillStyle = wall; g.fillRect(x, 0, S, S)
    const grd = g.createLinearGradient(x, 0, x, S); grd.addColorStop(0, 'rgba(0,0,0,.35)'); grd.addColorStop(1, 'rgba(0,0,0,.05)')
    g.fillStyle = grd; g.fillRect(x, 0, S, S)
    if (curtain) { g.fillStyle = curtain; g.fillRect(x, 0, S * .24, S); g.fillRect(x + S * .76, 0, S * .24, S); g.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 0; k < 5; k++) { g.fillRect(x + k * S * .05 + 2, 0, 2, S); g.fillRect(x + S * .76 + k * S * .05 + 2, 0, 2, S) } }
    if (lamp) { const l = g.createRadialGradient(x + S * .5, S * .22, 2, x + S * .5, S * .22, S * .5); l.addColorStop(0, 'rgba(255,220,150,.75)'); l.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = l; g.fillRect(x, 0, S, S) }
  }
  room(0, '#3b4448', '#c9c1ad', false)
  room(1, '#4a4136', '#a9553f', true)
  room(2, '#303a3c', null, false)
  g.fillStyle = '#35502f'; g.beginPath(); g.ellipse(S * 2 + S * .5, S * .86, S * .16, S * .12, 0, 0, 7); g.fill(); g.fillStyle = '#7a5a40'; g.fillRect(S * 2 + S * .44, S * .9, S * .12, S * .1)
  room(3, '#262c2e', '#7d8b87', false)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

let made = null
export function hdMaterials() {
  if (made) return made
  const wall = surface(G.siding(256, { seed: 11 }), { normal: 2.2, rough: .86 })
  const plaster = surface(G.plaster(256), { normal: 1.6, rough: .92 })
  const battens = surface(G.siding(256, { seed: 12, vertical: true, rows: 8 }), { normal: 2.2, rough: .88 })
  const tile = surface(G.roofing(256, 'tile'), { normal: 3, rough: .8 })
  const sheet = surface(G.roofing(256, 'sheet'), { normal: 1.5, rough: .5, metalness: .35 })
  const stone = surface(G.stone(256), { normal: 3, rough: .94 })
  const wood = surface(G.planks(256), { normal: 2, rough: .8 })
  const brick = surface(G.brick(256), { normal: 3, rough: .9 })
  // (the road lies over the old road's surface in the game: its offsets put it in front of that, and the paint in front of it)
  const asphalt = surface(G.asphalt(512), { normal: 2.6, rough: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  const trim = standardMat({ vertexColors: true, roughness: .62 })
  const metal = standardMat({ vertexColors: true, roughness: .42, metalness: .55 })
  const paint = standardMat({ vertexColors: true, roughness: .55, metalness: 0, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })
  const glass = standardMat({ color: COLOUR.glass, roughness: .06, metalness: .35 })
  sunGlass(glass)
  // a lit window: the same glass with a warm glow at night (the game's own night table lights it)
  const lit = standardMat({ color: COLOUR.glass, roughness: .06, metalness: .3, emissive: 0xffca72, emissiveIntensity: 0 })
  NIGHT_MATS.push([lit, 0, 1.05])
  sunGlass(lit)
  const interior = standardMat({ map: interiorTexture(), roughness: 1, emissive: 0xffffff, emissiveIntensity: 0 })
  interior.emissiveMap = interior.map
  NIGHT_MATS.push([interior, 0, .5])
  // trunks: the bark of each kind (spruce, pine, birch)
  const bark = ['spruce', 'pine', 'birch'].map((k, i) => surface(G.bark(256, k, 7 + i), { normal: 3.2, rough: .95 }))
  // leaves and needles: alpha-tested cards (the atlas is painted in vegetation.js), swaying in the game's wind
  const leaf = swaying(standardMat({ map: foliageTexture(), vertexColors: true, alphaTest: .5, roughness: .92 }))
  const grass = standardMat({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })
  const flower = standardMat({ vertexColors: true, roughness: .8, side: THREE.DoubleSide })
  // cars: lacquered paint (tinted by each car's own colour), and everything else on them (glass, tyres, trim) in its own
  const carPaint = standardMat({ vertexColors: true, roughness: .26, metalness: .35 })
  const carRest = standardMat({ vertexColors: true, roughness: .5, metalness: .1 })
  made = { carPaint, carRest, wall, plaster, battens, tile, sheet, stone, wood, brick, asphalt, trim, metal, paint, glass, lit, interior, bark, leaf, grass, flower }
  return made
}
export const hdMaterialList = () => made ? Object.values(made).flat() : []
