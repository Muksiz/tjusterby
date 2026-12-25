// Standing grass and grain round the camera (plantplan.js says where): a pooled InstancedMesh a tile for each, filled
// one tile a frame as the camera moves. They rise out of the ground as the camera comes near, sink again towards the
// ring's edge and in autumn (stubble), and are put away in winter and from far off. No shadows cast.
import * as THREE from 'three/webgpu'
import { uniform, renderGroup, positionLocal, positionGeometry, float, length, smoothstep, sin } from 'three/tsl'
import { standardMat } from './material.js'
import { autumn } from './seasons.js'
import { wind } from '../assets/nature/tree.js'
import { meadow, PAL } from './paint.js'
import { plantTile, tilesNear, tileCells, STEPS, TILE } from './plantplan.js'
import { createCost } from './stream.js'
import { pressedDown } from './pressed.js'

// r: how far from where the camera looks they grow; near, far: the camera's distance where they are whole and gone
export const REACH = { high: { r: 100, near: 220, far: 300 }, low: { r: 60, near: 120, far: 170 } }
// (more than 1000: three keeps the instances' matrices in a vertex buffer, not a uniform block, and a mesh's count can
// change)
const MIN_CAP = 1001

// A clump of blades, each a thin triangle from the ground, with an ear on top for grain. Every face both ways round,
// with the same vertices, all normals up: lit as the ground they stand on, seen from any side.
export function clumpGeometry({ blades, height, width, spread, lean, ear = 0, seed = 1 }) {
  const pos = [], col = [], idx = []
  const vert = (x, y, z, r, g = r, b = r) => { pos.push(x, y, z); col.push(r, g, b); return pos.length / 3 - 1 }
  const tri = (a, b, c) => idx.push(a, b, c, a, c, b)
  for (let i = 0; i < blades; i++) {
    const a = seed + i * 2.4, d = spread * Math.sqrt((i + .5) / blades)
    const x = Math.cos(a) * d, z = Math.sin(a) * d, h = height * (.72 + .28 * ((i * 7 % blades) / blades))
    const tx = x + Math.cos(a) * lean * h, tz = z + Math.sin(a) * lean * h
    const wx = -Math.sin(a) * width / 2, wz = Math.cos(a) * width / 2
    tri(vert(x - wx, 0, z - wz, .5), vert(x + wx, 0, z + wz, .5), vert(tx, h, tz, 1.08))
    if (!ear) continue
    const e = [1.16, 1.02, .66], low = vert(tx, h - ear * .5, tz, ...e), top = vert(tx, h + ear * .5, tz, ...e)
    const left = vert(tx - wx * 1.7, h, tz - wz * 1.7, ...e), right = vert(tx + wx * 1.7, h, tz + wz * 1.7, ...e)
    tri(low, right, top)
    tri(low, top, left)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  return g
}

// grows, free: plantplan.js plantTile's; yAt(x, z): the ground as drawn; crops: the tractors' fields (crops.js), kept up
// with the rest
export function createPlants(scene, { grows, free, yAt, low = false, stream = null, crops = null }) {
  // (with stream, a tile is built only when it is expected to fit in the frame's streaming time: world/stream.js)
  const tileCost = createCost(2)
  let quality = low ? 'low' : 'high'
  const group = new THREE.Group()
  group.name = 'plants'
  group.matrixAutoUpdate = false
  group.visible = false
  scene.add(group)
  const uAt = uniform(new THREE.Vector2()).setGroup(renderGroup)
  const uR = uniform(1).setGroup(renderGroup)
  const uGrow = uniform(1).setGroup(renderGroup)
  // cut: how much of their height they lose in autumn (grain is harvested to stubble)
  const material = (key, cut) => {
    const m = standardMat({ vertexColors: true, roughness: .96, metalness: 0 })
    // (no snow: they are put away in winter)
    m.userData.noSnow = true
    m.fx.plants = {
      key: 'plants-' + key,
      post() {
        const h = positionGeometry.y
        const k = float(1).sub(smoothstep(uR.mul(.65), uR, length(positionLocal.xz.sub(uAt)))).mul(uGrow).mul(float(1).sub(autumn.mul(cut)))
        // (more than the tallest instance's height, so one that is gone is under the ground)
        positionLocal.y.subAssign(h.mul(float(1).sub(k)).mul(1.3))
        const sway = sin(wind.mul(1.7).add(positionLocal.x.mul(.35)).add(positionLocal.z.mul(.22))).mul(h).mul(k)
        positionLocal.x.addAssign(sway.mul(.13))
        positionLocal.z.addAssign(sway.mul(.07))
        pressedDown()
      },
    }
    return m
  }
  const KINDS = {
    grass: { mat: material('grass', .25), geo: clumpGeometry({ blades: 5, height: .72, width: .24, spread: .42, lean: .4 }), pool: [] },
    grain: { mat: material('grain', .6), geo: clumpGeometry({ blades: 4, height: 1.25, width: .17, spread: .46, lean: .1, ear: .42, seed: 2 }), pool: [] },
  }
  const tiles = new Map() // "ti,tj" -> { ti, tj, grass: mesh or null, grain: mesh or null }
  let queue = [], at = null

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color()
  const UP = new THREE.Vector3(0, 1, 0)

  function meshOf(kind) {
    const K = KINDS[kind], old = K.pool.pop()
    if (old) return old
    const cap = Math.max(MIN_CAP, tileCells(STEPS.high[kind]))
    const m = new THREE.InstancedMesh(K.geo, K.mat, cap)
    m.name = kind
    m.receiveShadow = true
    m.matrixAutoUpdate = false
    m.boundingSphere = new THREE.Sphere()
    // (the colours' buffer made now, so the first compile has it)
    m.setColorAt(0, _c.setRGB(1, 1, 1))
    group.add(m)
    return m
  }
  function fill(kind, list, ti, tj) {
    const n = list.length / 5
    if (!n) return null
    const m = meshOf(kind)
    let y0 = Infinity, y1 = -Infinity
    for (let i = 0; i < n; i++) {
      const o = i * 5, x = list[o], z = list[o + 1], s = list[o + 2], g = list[o + 4], y = yAt(x, z) - .04
      y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(UP, list[o + 3]), _s.set(s, s, s)))
      // (the colour of the ground under it, as painted, a shade deeper so it stands out from it)
      const rgb = g ? PAL.crops[g - 1] : meadow(x, z)
      m.setColorAt(i, _c.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace).multiplyScalar(g ? .9 : .8))
    }
    m.count = n
    m.visible = true
    m.instanceMatrix.needsUpdate = true
    m.instanceColor.needsUpdate = true
    m.boundingSphere.center.set((ti + .5) * TILE, (y0 + y1) / 2, (tj + .5) * TILE)
    m.boundingSphere.radius = TILE * .72 + (y1 - y0) / 2 + 1.5
    return m
  }
  function release(key) {
    const t = tiles.get(key)
    for (const kind of ['grass', 'grain']) if (t[kind]) { t[kind].visible = false; KINDS[kind].pool.push(t[kind]) }
    tiles.delete(key)
  }
  function build(ti, tj) {
    const list = plantTile(ti, tj, { grows, free, steps: STEPS[quality] })
    tiles.set(ti + ',' + tj, { ti, tj, grass: fill('grass', list.grass, ti, tj), grain: fill('grain', list.grain, ti, tj) })
  }

  return {
    group, tiles,
    // every frame: target, where the camera looks; dist, how far off it is; hidden: winter. Builds at most one tile
    update(target, dist, hidden = false) {
      crops?.update(target, dist, hidden)
      const { r, near, far } = REACH[quality]
      group.visible = !hidden && dist < far
      if (!group.visible) return
      uAt.value.set(target.x, target.z)
      uR.value = r
      uGrow.value = Math.min(1, (far - dist) / (far - near))
      if (!at || Math.hypot(target.x - at.x, target.z - at.z) > 8) {
        at = { x: target.x, z: target.z }
        // (a tile's margin kept behind, so going back and forth builds nothing)
        for (const [key, t] of tiles) if (Math.hypot((t.ti + .5) * TILE - at.x, (t.tj + .5) * TILE - at.z) > r + TILE * 1.6) release(key)
        queue = tilesNear(at.x, at.z, r).filter(([ti, tj]) => !tiles.has(ti + ',' + tj))
      }
      if (queue.length && (!stream || stream.can('plants', tileCost.ms))) {
        const t0 = performance.now(), [ti, tj] = queue.shift()
        build(ti, tj)
        const took = performance.now() - t0
        tileCost.took(took); stream?.spend('plants', took)
      }
    },
    // the ground or what stands on it changed in (x0, z0)-(x1, z1): those tiles planted again
    refresh(x0 = -Infinity, z0 = -Infinity, x1 = Infinity, z1 = Infinity) {
      for (const [key, t] of tiles) if ((t.ti + 1) * TILE >= x0 && t.ti * TILE <= x1 && (t.tj + 1) * TILE >= z0 && t.tj * TILE <= z1) release(key)
      at = null
      crops?.refresh(x0, z0, x1, z1)
    },
    setQuality(isLow) {
      crops?.setQuality(isLow)
      const q = isLow ? 'low' : 'high'
      if (q === quality) return
      quality = q
      this.refresh()
    },
  }
}
