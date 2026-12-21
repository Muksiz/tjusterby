// A small, static piece of the live board. Nothing from the map's scene graph,
// material registries or streaming queues is needed while the player is at home.
import * as THREE from 'three/webgpu'
import { PLAYER_HOME } from '../../world/playerhome.js'
import { HOME_SCALE, VIEW_RADIUS, nearHome, gardenEdge, homeTerrain } from '../../world/homeview.js'
import { CHUNK, packTreeChunk } from '../../world/treechunks.js'
import { clumpGeometry } from '../../world/plants.js'
import { growsAt } from '../../world/plantplan.js'
import { KINDS } from '../../world/lanes.js'
import { rng } from '../../world/geo.js'
import { box, gable, instanced, merge, part } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { HOME_STYLES } from '../buildings/homeStyles.js'
import { homeGeos, garageGeos, hallGeos } from '../buildings/homes.js'
import { outdoorFinish } from './finish.js'

const home = PLAYER_HOME.house
const size = VIEW_RADIUS * 2
const x0 = home.x - VIEW_RADIUS, z0 = home.z - VIEW_RADIUS

// Lay the roads and small lanes on the cropped ground picture, so they follow
// every hill without a second surface hovering over the terrain.
function groundMap({ cv, G, roads, lanes }, low) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = low ? 1024 : 2048
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / size, canvas.height / size)
  ctx.drawImage(cv, x0 - G.x0, z0 - G.z0, size, size, 0, 0, size, size)
  ctx.translate(-x0, -z0)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  function street(line, w, gravel) {
    if (!line.some(p => nearHome(p[0], p[1], VIEW_RADIUS + 35))) return
    ctx.beginPath()
    for (const [x, z] of line) ctx.lineTo(x, z)
    const stroke = (width, color) => {
      ctx.lineWidth = width
      ctx.strokeStyle = color
      ctx.stroke()
    }
    stroke(w + .45, '#827458')
    if (gravel) {
      stroke(w, '#b99973')
      stroke(w * .7, '#cdb18c')
      stroke(w * .25, '#b99b77')
    } else {
      stroke(w, '#494951')
      if (w >= 6) {
        stroke(w - .55, '#dad3be')
        stroke(w - .87, '#494951')
        ctx.setLineDash([2.4, 3.8])
        stroke(.16, '#ebcc78')
        ctx.setLineDash([])
      }
    }
  }
  for (const lane of lanes) street(lane.pts, lane.w, KINDS[lane.kind].tex === 1)
  for (const r of roads) street(r.line, r.w, r.w === 4.8)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = low ? 2 : 8
  return tex
}

function neighbours(group, { houses, garages }, height) {
  const shell = [], windows = []
  const tint = new THREE.Color()
  function place(h, geos, spec) {
    const y = height(h.x, h.z)
    for (const [key, g] of Object.entries(geos)) {
      if (spec) g.scale(h.w / spec.w, h.h / spec.h, h.d / spec.d)
      g.rotateY(h.a).translate(h.x, y, h.z)
      if (key === 'wall' || key === 'roof' || key === 'car') {
        tint.setHex(h[key])
        const attr = g.attributes.color
        for (let i = 0; i < attr.count; i++) attr.setXYZ(i, attr.getX(i) * tint.r, attr.getY(i) * tint.g, attr.getZ(i) * tint.b)
      }
      if (key === 'lit') windows.push(g)
      else shell.push(g)
    }
  }
  for (const h of houses) {
    if (h.playerHome || !nearHome(h.x, h.z)) continue
    if (h.style) place(h, homeGeos(h.style), HOME_STYLES[h.style])
    else {
      const wall = part(box(h.w, h.h + 1, h.d), 0xffffff, { y: -1 })
      const roof = part(gable(h.w, h.d, h.rh > 0 ? h.rh : h.d * .55, .22), 0xffffff, { y: h.h })
      place(h, { wall, roof })
    }
  }
  for (const g of garages) if (nearHome(g.x, g.z)) place(g, g.hall ? hallGeos(g) : garageGeos(g, g.open))
  const lit = standardMat({ vertexColors: true, emissive: 0xffc674, emissiveIntensity: 0 })
  const walls = standardMat({ vertexColors: true, roughness: .86 })
  if (shell.length) group.add(new THREE.Mesh(merge(shell), walls))
  if (windows.length) group.add(new THREE.Mesh(merge(windows), lit))
  const finish = outdoorFinish(walls)
  return climate => {
    finish(climate)
    lit.emissiveIntensity = climate.night * .95
  }
}

export function buildSurroundings(map, low) {
  const group = new THREE.Group()
  group.name = 'Tjusterby'
  group.rotation.y = -home.a
  group.scale.setScalar(HOME_SCALE)
  group.position.set(-home.x, -map.height(home.x, home.z), -home.z)
    .applyQuaternion(group.quaternion).multiplyScalar(HOME_SCALE)
  const height = homeTerrain(map.height)
  const steps = low ? 128 : 256
  const land = new THREE.PlaneGeometry(size, size, steps, steps).rotateX(-Math.PI / 2).translate(home.x, 0, home.z)
  const pos = land.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  land.computeVertexNormals()
  const soil = standardMat({ map: groundMap(map, low), roughness: .96 })
  const terrain = new THREE.Mesh(land, soil)
  terrain.receiveShadow = true
  group.add(terrain)
  const paintSoil = outdoorFinish(soil)
  const buildings = neighbours(group, map, height)
  const trees = []
  for (let i = Math.floor(x0 / CHUNK); i <= Math.floor((x0 + size) / CHUNK); i++) {
    for (let j = Math.floor(z0 / CHUNK); j <= Math.floor((z0 + size) / CHUNK); j++) {
      for (const t of map.plant(i, j)) if (nearHome(t.x, t.z) && gardenEdge(t.x, t.z) > 3) trees.push(t)
    }
  }
  const forest = packTreeChunk(trees, height, 0, { stride: low ? 1.65 : 1 })
  const bark = standardMat({ vertexColors: true, roughness: 1 })
  if (forest) group.add(new THREE.Mesh(forest, bark))
  const paintTrees = outdoorFinish(bark)

  const rand = rng(423), rows = []
  const { G, idx } = map
  const step = low ? 1.35 : .85
  for (let i = -44; i < 44; i += step) for (let j = -44; j < 44; j += step) {
    const x = home.x + i + rand() * .45, z = home.z + j + rand() * .45
    const kind = idx[Math.floor(z - G.z0) * G.w + Math.floor(x - G.x0)]
    if (growsAt(kind) < 1 || gardenEdge(x, z) < .8 || !map.free(x, z)) continue
    rows.push({ x, z, y: height(x, z) - .04, ry: rand() * 6.28, s: .8 + rand() * .35 })
  }
  const grain = instanced(clumpGeometry({ blades: 5, height: .58, width: .048, spread: .37, lean: .09, ear: .14 }),
    standardMat({ vertexColors: true }), rows, { shadow: false })
  group.add(grain)
  const green = new THREE.Color(0x9bb751), straw = new THREE.Color(0xc8a462)
  return {
    group,
    update(climate) {
      buildings(climate)
      paintSoil(climate)
      paintTrees(climate)
      grain.visible = climate.winter < .45
      grain.material.color.setHex(0xe4c774).lerp(green, climate.spring).lerp(straw, climate.autumn)
      bark.color.setHex(0xffffff).lerp(straw, climate.autumn * .6)
    },
    dispose() { grain.dispose() },
  }
}
