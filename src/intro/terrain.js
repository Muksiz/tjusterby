// Intro world 3D terrain, winter roads, faceted Finnish granite cliffs (inspired by cinematics/intro),
// snow-laden spruce/pine/birch forest (reusing src/assets/nature/snowTree.js), granite boulders, and
// the snowdrift/fallen-tree roadblock behind the parked BMW. All three/webgpu + standardMat.
import * as THREE from 'three/webgpu'
import { standardMat } from '../world/material.js'
import { merge, instanced } from '../world/kit.js'
import { spruce, pine, birch } from '../assets/nature/snowTree.js'
import { rockGeo, ROCK } from '../assets/nature/rock.js'
import { rng, smooth, lerp } from '../world/geo.js'
import { noise1, noise2, fbm2, MILESTONES } from './layout.js'

const SNOW = new THREE.Color(0xeef4fb)
const SNOW_SH = new THREE.Color(0xcdd8ea)
const SNOW_GREY = new THREE.Color(0xb6c0ce)
const ROCK_C = new THREE.Color(0x6d5d5a)
const ROCK_DK = new THREE.Color(0x3a3232)
const ROCK_PINK = new THREE.Color(0x8c6c64)
const ICE_C = new THREE.Color(0xa6d4eb)

// Procedural winter asphalt texture (dark worn wheel tracks + packed snow + yellow Finnish centre dash + white edge lines)
function buildWinterRoadTex(isHighway = false) {
  const W = 512, H = 512
  const cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  const g = cv.getContext('2d')
  const img = g.createImageData(W, H), d = img.data

  const tracks = isHighway ? [-.78, -.42, .42, .78] : [-.62, -.24, .24, .62]
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = (x / W) * 2 - 1 // -1..1 across carriageway
      const v = y / H           // 0..1 along 12-unit tile
      const grain = noise2(x * .55, y * .55, 1) * 9 + noise2(x * .12, y * .12, 2) * 7
      let r = 42 + grain, gg = 44 + grain, b = 50 + grain

      // Packed snow cover: heavier on forest road, clearer dark wheel paths on motorway
      const baseSnow = isHighway ? -.26 : .14
      let cover = baseSnow + .72 * fbm2(x * .02, y * .01, 3, 4) + .26 * fbm2(x * .07, y * .05, 2, 5)
      let trackClear = 0
      for (const tr of tracks) trackClear = Math.max(trackClear, 1 - Math.abs(u - tr) / (isHighway ? .16 : .19))
      cover -= trackClear * (isHighway ? .72 : .56)
      cover += .68 * Math.max(0, Math.abs(u) - .82) // snowy edges
      cover = Math.max(0, Math.min(1, cover * 1.25))

      const sn = 204 + fbm2(x * .05, y * .05, 2, 9) * 24
      r = lerp(r, sn - 6, cover)
      gg = lerp(gg, sn - 2, cover)
      b = lerp(b, sn + 12, cover)

      // Slushy tyre edge contrast
      const edge = cover * (1 - cover) * 4
      r -= edge * 22; gg -= edge * 20; b -= edge * 14

      // Lane markings: dashed white lane divider on 2-lane motorway carriageway, yellow dashed centre on forest road
      if (Math.abs(u) < .018 && v < .32) {
        const k = .65 * (1 - cover * .55)
        if (isHighway) { r = lerp(r, 238, k); gg = lerp(gg, 240, k); b = lerp(b, 236, k) }
        else { r = lerp(r, 224, k); gg = lerp(gg, 178, k); b = lerp(b, 42, k) }
      }
      // Solid white edge lines peeking through the snow
      if (Math.abs(Math.abs(u) - .90) < .018) {
        const k = .55 * (1 - cover * .6)
        r = lerp(r, 236, k); gg = lerp(gg, 238, k); b = lerp(b, 235, k)
      }

      const o = (y * W + x) * 4
      d[o] = Math.max(0, Math.min(255, r))
      d[o + 1] = Math.max(0, Math.min(255, gg))
      d[o + 2] = Math.max(0, Math.min(255, b))
      d[o + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  return tex
}

function buildSnowBumpTex() {
  const S = 256, cv = document.createElement('canvas')
  cv.width = S; cv.height = S
  const g = cv.getContext('2d'), img = g.createImageData(S, S), d = img.data
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const v = Math.max(0, Math.min(255, 128 + fbm2(x * .06, y * .06, 3, 13) * 76 + noise2(x * .5, y * .5, 14) * 26))
      const o = (y * S + x) * 4
      d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(cv)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

// Build a continuous ribbon mesh along the road spline
function buildRibbon(road, s0, s1, sStep, sidesAt, heightAt, colorAt, mat, { flat = false, rightward = false, shadow = false } = {}) {
  const rows = Math.max(1, Math.floor((s1 - s0) / sStep))
  const sampleSides = sidesAt(s0)
  const cols = sampleSides.length
  const pos = [], col = [], uv = [], idx = []
  const c = new THREE.Color()

  for (let r = 0; r <= rows; r++) {
    const s = Math.min(s1, s0 + r * sStep)
    const p = road.at(s)
    const sides = sidesAt(s)
    for (let k = 0; k < cols; k++) {
      const side = sides[k]
      const x = p.x + p.lx * side, z = p.z + p.lz * side
      const y = heightAt(x, z, s, side, k, p)
      pos.push(x, y, z)
      colorAt(c, x, y, z, s, side, k)
      col.push(c.r, c.g, c.b)
      uv.push(x / 10, z / 10)
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols - 1; k++) {
      const a = r * cols + k, b = a + 1, d = a + cols, e = d + 1
      if (rightward) idx.push(a, b, d, b, e, d)
      else idx.push(a, d, b, b, d, e)
    }
  }
  let g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  if (flat) g = g.toNonIndexed()
  g.computeVertexNormals()
  const m = new THREE.Mesh(g, mat)
  m.receiveShadow = true
  m.castShadow = shadow
  m.matrixAutoUpdate = false
  m.updateMatrix()
  return m
}

// Build faceted granite cliff face meshes along highway cliff zones (inspired by cinematics/intro/gfx/terrain.js!)
function buildCliffs(layout, rockMat) {
  const group = new THREE.Group()
  const FACE = 12
  const addSide = (isRight) => {
    const zones = isRight ? [[590, 850], [1010, 1300], [1480, 1800], [1960, 2290]] : [[670, 940], [1140, 1440], [1620, 1930], [2070, 2370]]
    const cliffFn = isRight ? layout.rightCliffH : layout.leftCliffH
    const dir = isRight ? -1 : 1

    for (const [za, zb] of zones) {
      const sStep = 2.4
      const rows = Math.floor((zb - za) / sStep)
      const cols = FACE + 1
      const pos = [], col = [], idx = []
      const c = new THREE.Color()

      for (let r = 0; r <= rows; r++) {
        const s = Math.min(zb, za + r * sStep)
        const p = layout.road.at(s)
        const ry = p.y
        const H = cliffFn(s)
        const hw = layout.roadHalfWidth(s)
        const onc = layout.oncomingSpan(s)
        const roadEdge = isRight ? hw : lerp(hw, onc.outer, onc.active)

        for (let k = 0; k < cols; k++) {
          const f = k / FACE
          const bell = Math.sin(Math.PI * f)
          // Stepped granite ledges leaning back slightly as the cliff rises
          const step = f + (.05 * Math.sin(f * 19 + s * .06) + .03 * Math.sin(f * 41 + s * .12)) * bell
          const back = 2.6 + f * 3.8 + (1.05 * noise2(s / 10, f * 3, isRight ? 7 : 17) + .45 * noise2(s / 3.5, f * 7, isRight ? 8 : 18)) * bell
          const side = dir * (roadEdge + back)
          const x = p.x + p.lx * side, z = p.z + p.lz * side
          const y = ry - .35 + H * Math.max(0, Math.min(1, step))
          pos.push(x, y, z)

          // Finnish pinkish-grey granite strata + frozen bluish-cyan ice curtains in gullies
          const n = noise2(x / 4, y / 2.5 + z / 4, 9)
          c.copy(ROCK_C)
            .lerp(ROCK_PINK, .5 + .5 * noise2(s / 35, f * 2, 10))
            .lerp(ROCK_DK, Math.max(0, n) * .68)
          c.multiplyScalar(.86 + .14 * Math.sin(y * 2.2 + noise1(s / 18, 11) * 3))
          const iceK = smooth(.42, .68, noise1(s / 16, isRight ? 12 : 22)) * (1 - f * .42) * smooth(2, 6, H)
          c.lerp(ICE_C, iceK * .82)
          if (k === 0 || k === FACE) c.lerp(SNOW_SH, .85)
          col.push(c.r, c.g, c.b)
        }
      }
      for (let r = 0; r < rows; r++) {
        for (let k = 0; k < cols - 1; k++) {
          const a = r * cols + k, b = a + 1, d = a + cols, e = d + 1
          // Face inwards toward the highway
          if (isRight) idx.push(a, b, d, b, e, d)
          else idx.push(a, d, b, b, d, e)
        }
      }
      let g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
      g.setIndex(idx)
      g = g.toNonIndexed()
      g.computeVertexNormals()

      // Snow settles onto upward-facing granite ledges (just like cinematics/intro!)
      const nrm = g.attributes.normal, cl = g.attributes.color
      for (let i = 0; i < cl.count; i += 3) {
        const ny = (nrm.getY(i) + nrm.getY(i + 1) + nrm.getY(i + 2)) / 3
        if (ny > .46) {
          const k = smooth(.46, .74, ny)
          for (let v = 0; v < 3; v++) {
            cl.setXYZ(i + v, lerp(cl.getX(i + v), SNOW.r, k), lerp(cl.getY(i + v), SNOW.g, k), lerp(cl.getZ(i + v), SNOW.b, k))
          }
        }
      }
      const m = new THREE.Mesh(g, rockMat)
      m.receiveShadow = true
      m.castShadow = false
      m.matrixAutoUpdate = false
      m.updateMatrix()
      group.add(m)
    }
  }
  addSide(true)
  addSide(false)
  return group
}

// Build the snow-covered winter ground, roads, cliffs, forest trees, boulders, and dead-end roadblock
export function buildIntroTerrain(layout) {
  const group = new THREE.Group()
  const snowBump = buildSnowBumpTex()
  const snowMat = standardMat({ vertexColors: true, roughness: .82, metalness: 0, bumpMap: snowBump, bumpScale: .18 })
  snowMat.userData.noSnow = true
  const rockMat = standardMat({ vertexColors: true, roughness: .9, metalness: .02, flatShading: true })
  rockMat.userData.noSnow = true

  const snowColor = (c, x, _y, z, _s, side) => {
    c.copy(SNOW).lerp(SNOW_SH, .28 + .32 * noise2(x / 10, z / 10, 3))
    // Plough spray greyer right along the road edge
    c.lerp(SNOW_GREY, .35 * smooth(6.5, 3.6, Math.abs(side)))
  }

  // 1. High-resolution snowy forest floor grid covering the wake-up forest clearing & walk to BMW
  {
    const { x0, x1, z0, z1 } = layout.forestBox
    const STEP = 2.4
    const nx = Math.ceil((x1 - x0) / STEP) + 1
    const nz = Math.ceil((z1 - z0) / STEP) + 1
    const pos = new Float32Array(nx * nz * 3)
    const col = new Float32Array(nx * nz * 3)
    const uv = new Float32Array(nx * nz * 2)
    const c = new THREE.Color()
    for (let j = 0; j < nz; j++) {
      let hint = -1
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * STEP, z = z0 + j * STEP
        const nr = layout.road.nearest(x, z, hint)
        hint = nr.i
        // Sink slightly under the road surface so the road ribbon sits cleanly on top
        const hw = layout.roadHalfWidth(nr.s)
        const underRoad = Math.abs(nr.side) < hw + .2
        const y = layout.groundAt(x, z, nr) - (underRoad ? .22 : 0)
        const o = (j * nx + i) * 3
        pos[o] = x; pos[o + 1] = y; pos[o + 2] = z
        snowColor(c, x, y, z, nr.s, nr.side)
        col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b
        uv[(j * nx + i) * 2] = x / 8; uv[(j * nx + i) * 2 + 1] = z / 8
      }
    }
    const idx = []
    for (let j = 0; j < nz - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1
        idx.push(a, d, b, b, d, e)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    const m = new THREE.Mesh(g, snowMat)
    m.receiveShadow = true
    m.matrixAutoUpdate = false; m.updateMatrix()
    group.add(m)
  }

  // 2. Continuous roadside snowbanks, ditches, central highway median, and wide snowy terrain ribbons along the whole route
  const RIGHT_OFFS = [0, .55, 1.15, 2.0, 2.9, 4.4, 6.8, 11, 19, 32, 54, 90]
  const LEFT_OFFS = [0, .55, 1.15, 2.0, 2.9, 4.4, 6.8, 11, 19, 32, 54, 90]

  group.add(buildRibbon(
    layout.road, 0, layout.road.length, 3.0,
    s => {
      const hw = layout.roadHalfWidth(s)
      return RIGHT_OFFS.map(d => -(hw - .1 + d))
    },
    (x, z, s, side) => {
      const y = layout.groundAt(x, z)
      // Tuck slightly under the faceted cliff mesh so rock cuts sit cleanly in front
      const ch = layout.rightCliffH(s)
      const edgeD = -side - layout.roadHalfWidth(s)
      return ch > .5 && edgeD > 2.4 && edgeD < 6.4 ? y - .65 : y
    },
    snowColor, snowMat, { rightward: true }
  ))

  group.add(buildRibbon(
    layout.road, 0, layout.road.length, 3.0,
    s => {
      const hw = layout.roadHalfWidth(s), onc = layout.oncomingSpan(s)
      const start = lerp(hw, onc.outer, onc.active)
      return LEFT_OFFS.map(d => start - .1 + d)
    },
    (x, z, s, side) => {
      const y = layout.groundAt(x, z)
      const ch = layout.leftCliffH(s)
      const onc = layout.oncomingSpan(s)
      const edgeD = side - lerp(layout.roadHalfWidth(s), onc.outer, onc.active)
      return ch > .5 && edgeD > 2.4 && edgeD < 6.4 ? y - .65 : y
    },
    snowColor, snowMat, { rightward: false }
  ))

  // Highway central snowy median strip (between driving and oncoming carriageways)
  group.add(buildRibbon(
    layout.road, MILESTONES.highwayStartS - 55, layout.road.length, 3.0,
    s => {
      const hw = layout.roadHalfWidth(s), onc = layout.oncomingSpan(s)
      return [hw - .1, hw + .5, (hw + onc.inner) * .5, onc.inner - .5, onc.inner + .1]
    },
    (x, z) => layout.groundAt(x, z),
    snowColor, snowMat, { rightward: false }
  ))

  // 3. Faceted granite road-cut cliffs on left & right sides of the highway
  group.add(buildCliffs(layout, rockMat))

  // 4. Winter road surfaces: forest road + ramp (snowy backroad texture) and motorway carriageways (highway texture)
  const buildRoadSurface = (s0, s1, sideRangeAt, mat) => {
    const sStep = 2.0, ACROSS = 6
    const rows = Math.floor((s1 - s0) / sStep)
    const pos = [], uv = [], idx = []
    for (let r = 0; r <= rows; r++) {
      const s = Math.min(s1, s0 + r * sStep)
      const p = layout.road.at(s)
      const [sMin, sMax] = sideRangeAt(s)
      for (let k = 0; k <= ACROSS; k++) {
        const f = k / ACROSS
        const side = lerp(sMin, sMax, f)
        const crown = .05 * (1 - (f * 2 - 1) ** 2)
        pos.push(p.x + p.lx * side, p.y + .03 + crown, p.z + p.lz * side)
        uv.push(1 - f, s / 14)
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < ACROSS; k++) {
        const a = r * (ACROSS + 1) + k, b = a + 1, d = a + ACROSS + 1, e = d + 1
        idx.push(a, d, b, b, d, e)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    const m = new THREE.Mesh(g, mat)
    m.receiveShadow = true
    m.matrixAutoUpdate = false; m.updateMatrix()
    return m
  }

  const forestRoadMat = standardMat({ map: buildWinterRoadTex(false), roughness: .68, metalness: 0 })
  const highwayRoadMat = standardMat({ map: buildWinterRoadTex(true), roughness: .58, metalness: .02 })
  forestRoadMat.userData.noSnow = true
  highwayRoadMat.userData.noSnow = true

  // Forest road + ramp (s = 0 .. highwayStartS)
  group.add(buildRoadSurface(0, MILESTONES.highwayStartS + 4, s => {
    const hw = layout.roadHalfWidth(s)
    return [-hw, hw]
  }, forestRoadMat))

  // Main highway driving carriageway (s = highwayStartS .. end)
  group.add(buildRoadSurface(MILESTONES.highwayStartS - 2, layout.road.length, s => {
    const hw = layout.roadHalfWidth(s)
    return [-hw, hw]
  }, highwayRoadMat))

  // Oncoming motorway carriageway on the left
  group.add(buildRoadSurface(MILESTONES.highwayStartS - 45, layout.road.length, s => {
    const onc = layout.oncomingSpan(s)
    return [onc.inner, onc.outer]
  }, highwayRoadMat))

  // 5. Dense Finnish winter forest (reusing src/assets/nature/snowTree.js), split into spatially culled cells
  // so frustum culling and fog-distance culling skip distant trees on weak laptops and phones.
  const treeMat = standardMat({ vertexColors: true, roughness: .88, metalness: 0 })
  treeMat.userData.noSnow = true
  const treeGeos = [
    ...[11, 23, 37].map(seed => merge(spruce(1, .28, rng(seed), { snow: .9 }))),
    ...[41, 53].map(seed => merge(pine(1, .26, rng(seed)))),
    ...[61, 73].map(seed => merge(birch(1, .24, rng(seed)))),
  ]

  const TREE_CELL = 220
  const cellMap = new Map()
  layout.trees.forEach((t, i) => {
    const cx = Math.floor(t.x / TREE_CELL), cz = Math.floor(t.z / TREE_CELL)
    const key = cx * 131071 + cz
    let cell = cellMap.get(key)
    if (!cell) {
      cell = {
        minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity,
        buckets: [[], [], [], [], [], [], []],
      }
      cellMap.set(key, cell)
    }
    if (t.x < cell.minX) cell.minX = t.x
    if (t.x > cell.maxX) cell.maxX = t.x
    if (t.z < cell.minZ) cell.minZ = t.z
    if (t.z > cell.maxZ) cell.maxZ = t.z
    const item = { x: t.x, y: t.y - .25, z: t.z, ry: t.rot, sx: t.r / .28, sy: t.h, sz: t.r / .28 }
    let bi
    if (t.kind === 'pine') {
      item.sx = item.sz = t.r / .26
      bi = 3 + (i % 2)
    } else if (t.kind === 'birch') {
      item.sx = item.sz = t.r / .24
      bi = 5 + (i % 2)
    } else {
      bi = i % 3
    }
    cell.buckets[bi].push(item)
  })

  const forestChunks = []
  for (const cell of cellMap.values()) {
    const chunk = new THREE.Group()
    chunk.matrixAutoUpdate = false
    chunk.updateMatrix()
    let count = 0
    for (let b = 0; b < treeGeos.length; b++) {
      const list = cell.buckets[b]
      if (!list.length) continue
      const im = instanced(treeGeos[b], treeMat, list, { shadow: false })
      im.frustumCulled = true
      im.matrixAutoUpdate = false; im.updateMatrix()
      chunk.add(im)
      count += list.length
    }
    const cx = (cell.minX + cell.maxX) * .5, cz = (cell.minZ + cell.maxZ) * .5
    const r = Math.hypot(cell.maxX - cx, cell.maxZ - cz) + 12
    forestChunks.push({ group: chunk, cx, cz, r, count })
    group.add(chunk)
  }

  // Distance + fog culling for forest chunks (zero per-frame allocations).
  // FogExp2 drops below ~0.3% contrast beyond ~2.75 / density, so distant cells stay hidden in fog.
  function updateForest(eyeX, eyeZ, fogDensity = .003) {
    const reach = Math.min(950, Math.max(120, 2.75 / Math.max(fogDensity, .001)))
    for (let i = 0; i < forestChunks.length; i++) {
      const c = forestChunks[i]
      const dx = c.cx - eyeX, dz = c.cz - eyeZ, lim = reach + c.r
      c.group.visible = dx * dx + dz * dz <= lim * lim
    }
  }
  group.userData.forestChunks = forestChunks
  group.userData.updateForest = updateForest

  // 6. Snow-dusted granite boulders (1 instanced draw call, reusing src/assets/nature/rock.js!)
  if (layout.rocks.length) {
    const rawRock = rockGeo()
    const rg = rawRock.index ? rawRock.toNonIndexed() : rawRock
    rg.computeVertexNormals()
    const nrm = rg.attributes.normal
    const col = new Float32Array(nrm.count * 3)
    const c = new THREE.Color()
    for (let i = 0; i < nrm.count; i++) {
      const snowK = smooth(.42, .75, nrm.getY(i))
      c.setHex(ROCK[0]).lerp(SNOW, snowK * .92)
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
    }
    rg.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const im = instanced(rg, rockMat, layout.rocks.map(rk => ({
      x: rk.x, y: rk.y + rk.s * rk.sq * .3, z: rk.z,
      ry: rk.rot, sx: rk.s, sy: rk.s * rk.sq, sz: rk.s,
    })), { shadow: false })
    im.matrixAutoUpdate = false; im.updateMatrix()
    group.add(im)
  }

  // 7. Fallen snow-covered spruce & snowdrift blocking the forest road behind the parked BMW (s = 12)
  {
    const b = layout.blockade
    const bg = new THREE.Group()
    bg.position.set(b.x, b.y, b.z)
    bg.rotation.y = b.heading
    const driftGeo = new THREE.SphereGeometry(1, 14, 10)
    const driftMesh = new THREE.Mesh(driftGeo, standardMat({ color: 0xe6eef8, roughness: .84 }))
    driftMesh.scale.set(2.2, 1.35, 5.2)
    driftMesh.position.set(0, .2, 0)
    const fallenTree = new THREE.Mesh(treeGeos[0], treeMat)
    fallenTree.scale.set(2.6, 11.5, 2.6)
    fallenTree.rotation.x = Math.PI / 2 - .08
    fallenTree.rotation.z = .12
    fallenTree.position.set(.3, .75, -4.6)
    bg.add(driftMesh, fallenTree)
    bg.matrixAutoUpdate = false; bg.updateMatrix()
    group.add(bg)
  }

  return group
}
