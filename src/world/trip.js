// The corridor of E18 to Lovisa drawn (issue #375; e18trip.js has the land, the roads and what stands where): only there
// in first person, loaded and built while the player drives up to it. In pieces along the road, the nearest first, a
// little of each frame; everything in the corridor's own coordinates, in one group that moves between the boards' scenes.
import * as THREE from 'three/webgpu'
import { uniform, renderGroup, positionLocal } from 'three/tsl'
import { tripSteps, landPiece, rockFace, project, roadY, LEN, PAST, HALF, PIECE, OFFSET, BRIDGES, KM, EXIT, PICTURE, PICTURES, pictureOf } from './e18trip.js'
import { buildSight } from './tripsights.js'
import { createTripTraffic } from './triptraffic.js'
import { forestSteps, buildHouses } from './scenery.js'
import { plantChunk } from './forest.js'
import { CHUNK } from './lod.js'
import { paintColours } from './paint.js'
import { detailed } from './terrain.js'
import { roadLayerSteps } from './roadmesh.js'
import { CELLS } from './roadsnow.js'
import { bakeSteps } from './roads.js'
import { buildSigns } from './places.js'
import { MAT, bareMat } from './kit.js'
import { standardMat } from './material.js'
import { snowifyScene } from './winter.js'
import { surfaceSteps, solidGrid } from './walk.js'
import { createTrunks, withTrunks } from './trunks.js'
import { BOARD, setBoard } from './geo.js'
import { freeSteps } from './unload.js'
import { finish } from './slices.js'
import { forgetWindows } from '../assets/buildings/house.js'
import { ROAD_MODELS, roadModel } from '../assets/vehicles/car.js'
import { CAR_SIZE, roadTops } from './vehicles.js'
import { carStreaks, carStreakMat } from './glints.js'
import { wet } from './seasons.js'
import { lampMat, beamMat, beamPair, beamInstanced, beamRows, beamRowsDone, beamNight, noPick, BEAM_L, BEAM_LIFT } from '../assets/vehicles/lights.js'
import { TONE } from './beam.js'

// how far off the pieces are built and shown, and the forest grown
// (past FREE they are let go, and built again on the way back)
const SEE = 2600, KEEP = 3000, FREE = 3600
const ANYWHERE = { x0: -1e6, z0: -1e6, x1: 1e6, z1: 1e6 }
const PALETTE = [0xc8312a, 0xf4f4f2, 0x2f6fb3, 0x1d1f21, 0x9aa3a8, 0xe4b45c, 0x3d7a4d, 0x7a2f5a, 0xdfe4e6]

// mainEdge(x, z): the main map's ground; low: quality; worker: the pool the forests share; rnd: for the traffic
export function createTrip(opts) { return finish(createTripSteps(opts)) }
// (the same a part at a time, for while the player drives: slices.js)
export function* createTripSteps({ mainEdge, low = false, worker = null, rnd = Math.random }) {
  const plan = yield* tripSteps({ mainEdge }), { land, ground } = plan
  const group = new THREE.Group()
  group.name = 'e18 to Lovisa'
  // (its own coordinates are the main map's; hung on Lovisa's scene it stands OFFSET back)
  const off = [0, 0]

  // ---------- the ground ----------
  // a picture for each PICTURE of the road, TW by TH pixels, with a material of its own
  const TW = 4096, TH = HALF, WIDE = PICTURE + 2 * PAST, PX = WIDE / TW, PZ = 2 * HALF / TH
  const uDetail = uniform(low ? 0 : 1).setGroup(renderGroup), uCam = uniform(new THREE.Vector3()).setGroup(renderGroup)
  const lands = []
  for (let n = 0; n < PICTURES; n++) {
    yield
    const tex = new THREE.DataTexture(new Uint8Array(TW * TH * 4).fill(120), TW, TH)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.generateMipmaps = true; tex.anisotropy = low ? 1 : 8
    const mat = detailed(standardMat({ map: tex, roughness: .96, metalness: 0 }), tex, { w: WIDE, h: 2 * HALF }, uDetail, uCam, positionLocal)
    // (a triangle of no size, so that every picture's material is made ready with the first stretch, not on the way: index.js warm)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(Array(3).fill([EXIT.x, -50, EXIT.z]).flat(), 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(6, 2)); geo.setIndex([0, 1, 2])
    const m = new THREE.Mesh(geo, mat)
    m.receiveShadow = true
    group.add(m)
    lands.push({ tex, mat, painted: false })
  }
  yield
  function* paint(n) {
    const { tex } = lands[n], texels = tex.image.data, from = n * PICTURE - PAST, W = 64, M = 3
    for (let i0 = 0; i0 < TW; i0 += W) {
      const w = W + 2 * M, idx = new Uint8Array(w * TH)
      for (let i = 0; i < w; i++) { const s = (i0 - M + i + .5) * PX + from; for (let j = 0; j < TH; j++) idx[j * w + i] = plan.picture(s, (j + .5) * PZ - HALF) }
      const px = paintColours(idx, w, TH, from + (i0 - M) * PX, -HALF, () => 0, PZ)
      for (let j = 0; j < TH; j++) texels.set(px.subarray((j * w + M) * 4, (j * w + M + Math.min(W, TW - i0)) * 4), (j * TW + i0) * 4)
      yield
    }
    tex.needsUpdate = true
  }

  // ---------- the pieces ----------
  const K = LEN / PIECE, pieces = Array.from({ length: K }, (_, k) => ({ k, s: (k + .5) * PIECE, state: 'none', group: null, signs: null, details: null, rotor: null }))
  const farmsOf = k => plan.houses.filter(h => { const { s } = project(h.x, h.z); return s >= k * PIECE && s < (k + 1) * PIECE })
  const bridgesOf = k => BRIDGES.flatMap((b, i) => Math.floor(b / PIECE) === k ? ['tb' + i] : [])
  const details = []
  function* build(P) {
    const { k } = P, g = new THREE.Group(), s0 = k ? k * PIECE : -PAST, s1 = k === K - 1 ? LEN + PAST : (k + 1) * PIECE
    for (let s = s0; s < s1; s += 100) {
      const a = landPiece(s, Math.min(s1, s + 100), ground), geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(a.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(a.nor, 3))
      geo.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2)); geo.setIndex(a.idx)
      const m = new THREE.Mesh(geo, lands[pictureOf(s)].mat)
      m.receiveShadow = true
      g.add(m)
      yield
    }
    for (const side of [-1, 1]) {
      const r = rockFace(k * PIECE, (k + 1) * PIECE + 1, side)
      yield
      if (!r) continue
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(r.pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(r.col, 3))
      geo.computeVertexNormals()
      const m = new THREE.Mesh(geo, MAT.vc)
      m.receiveShadow = true; m.castShadow = !low
      g.add(m)
      yield
    }
    // its roads: its stretch of the motorway, the joint with the next one, and the flyovers over it
    const segs = ['t' + k, ...bridgesOf(k)]
    const nodes = [...new Set(segs.flatMap(id => [plan.N.segs[id].a, plan.N.segs[id].b]))].filter(id => id !== 'tn' + k || !k)
    const tmp = new THREE.Group()
    yield* roadLayerSteps(land, tmp, P.snow = CELLS.apart(), { segs, nodes })
    tmp.updateMatrixWorld(true)
    const roads = yield* bakeSteps(tmp)
    if (low) for (const m of roads.children) if (m.userData.detail) m.visible = false
    g.add(roads)
    const farms = farmsOf(k)
    if (farms.length) { const h = buildHouses(g, farms, ground); details.push(P.details = h); yield }
    for (const site of plan.sights) if (site.s >= s0 && site.s < s1) {
      P.rotor = yield* buildSight(g, site)
      yield
    }
    const signs = plan.signs.filter(q => q.s >= k * PIECE && q.s < (k + 1) * PIECE)
    if (signs.length) P.signs = buildSigns(g, signs.map(q => ({
      kind: q.kind, text: q.kind === 'far' && /\d/.test(q.text) ? q.text + ' km' : q.text,
      x: q.x, z: q.z, a: Math.atan2(-q.dx, -q.dz),
    })), ground, { directional: true })
    snowifyScene(g)
    P.group = g
  }

  // ---------- the forest ----------
  const NONE = [], mid = {}
  const trees = new THREE.Group()
  group.add(trees)
  const forest = yield* forestSteps(trees, {
    yAt: ground, low, worker, reach: SEE,
    plant: (ci, cj) => {
      project((ci + .5) * CHUNK, (cj + .5) * CHUNK, mid)
      if (Math.abs(mid.u) > HALF + CHUNK * .75 || mid.s < -PAST - CHUNK || mid.s > LEN + PAST + CHUNK) return NONE
      return plantChunk(ci, cj, { kindAt: plan.kindAt, roadD: land.roadD, water: () => false, houses: plan, rect: ANYWHERE })
    },
  })

  yield
  // ---------- the traffic ----------
  const traffic = createTripTraffic({ rnd, topsOf: b => roadTops(b.ref.mi) }), cars = traffic.cars, n = cars.length, ZERO = new THREE.Matrix4().makeScale(0, 0, 0)
  for (const c of cars) c.mi = roadModel(c.old, c.tint * 7 % 1)
  const fleet = new THREE.Group(), colour = new THREE.Color()
  const moving = m => { m.frustumCulled = false; m.userData.dynamic = true; m.raycast = noPick; fleet.add(m); return m }
  const MODS = ROAD_MODELS.map(({ M, old }) => {
    const paint = moving(new THREE.InstancedMesh(M.paint, bareMat(MAT.vcShiny), n)), more = [[M.rest, bareMat(MAT.vcShiny)], [M.lamps.rear, MAT.red], [M.lamps.front, lampMat(old, false)]]
    for (let i = 0; i < n; i++) { paint.setMatrixAt(i, ZERO); paint.setColorAt(i, colour.set(PALETTE[Math.floor(cars[i].tint * PALETTE.length)])) }
    paint.castShadow = true
    for (const [geo, mat] of more) moving(new THREE.InstancedMesh(geo, mat, n)).instanceMatrix = paint.instanceMatrix
    return { paint, front: M.head.x, lamp: [M.head.x, M.head.y], z: M.head.z }
  })
  yield
  const bm = beamMat()
  yield
  const beam = moving(new THREE.InstancedMesh(beamInstanced(beamPair(MODS[1].front, MODS[1].z), bm, n), bm, n))
  for (let i = 0; i < n; i++) { beam.setMatrixAt(i, ZERO); beam.setColorAt(i, colour.set(cars[i].old ? TONE.old.beam : TONE.modern.beam)) }
  yield
  const streaks = moving(new THREE.InstancedMesh(carStreaks(), carStreakMat(), n))
  streaks.instanceMatrix = beam.instanceMatrix; streaks.visible = beam.visible = false
  yield
  snowifyScene(fleet)
  group.add(fleet)
  const pose = new THREE.Object3D()
  pose.rotation.order = 'YZX'
  // (one function for every beam: the car it is asked about is set before)
  let lit = null
  const roadAhead = d => roadY(lit.s + d * lit.dir)
  function drawCars(night) {
    for (let i = 0; i < n; i++) {
      const c = cars[i], M = MODS[c.mi]
      if (!c.on) { M.paint.setMatrixAt(i, ZERO); beam.setMatrixAt(i, ZERO); continue }
      pose.position.set(c.x, c.y, c.z); pose.rotation.set(0, c.yaw, c.pitch); pose.scale.setScalar(CAR_SIZE * c.size); pose.updateMatrix()
      M.paint.setMatrixAt(i, pose.matrix); beam.setMatrixAt(i, pose.matrix)
      if (night > .05) { lit = c; beamRows(beam, i, pose.matrix.elements, M.front + .2, BEAM_L, BEAM_LIFT, M.lamp, c.size > 0 ? roadAhead : null) }
    }
    for (const M of MODS) M.paint.instanceMatrix.needsUpdate = true
    beam.instanceMatrix.needsUpdate = true
    beamNight(beam, night)
    if (night > .05) beamRowsDone(beam)
    streaks.material.opacity = night * wet.value * .7; streaks.visible = streaks.material.opacity > .02
  }

  // a piece let go: what it holds on the GPU freed (a geometry or texture others use too is only sent again)
  function free(P) {
    if (P.state !== 'built') return
    // (its walls' textures are every house's)
    forgetWindows(finish(freeSteps([P.group], { textures: false })))
    P.signs?.traverse(o => { if (o.material?.map) { o.material.map.dispose(); o.material.dispose() } })
    if (P.details) details.splice(details.indexOf(P.details), 1)
    group.remove(P.group); P.snow.free()
    P.group = P.signs = P.details = P.rotor = null; P.state = 'none'
  }

  // ---------- a little a frame ----------
  let job = null
  // the next thing to build from s: the nearest piece within reach that is not there, its ground's picture before it
  function next(s) {
    let best = null
    for (const P of pieces) if (P.state === 'none' && Math.abs(P.s - s) < SEE && (!best || Math.abs(P.s - s) < Math.abs(best.s - s))) best = P
    if (!best) return null
    const n = pictureOf(best.s)
    if (!lands[n].painted) { lands[n].painted = true; return paint(n) }
    best.state = 'building'
    return (function* () { yield* build(best); best.state = 'built'; group.add(best.group) })()
  }
  // (the road code cuts what it draws to the board, geo.js BOARD: none here, so it is put away for each turn)
  function work(s, ms) {
    const t0 = performance.now(), was = { ...BOARD }
    setBoard(ANYWHERE)
    try { while (performance.now() - t0 < ms) { job ??= next(s); if (!job) break; if (job.next().done) job = null } } finally { setBoard(was) }
    return !job
  }
  yield
  const eyeHere = new THREE.Vector3(), lookHere = new THREE.Vector3(), at = {}, here = {}
  const surface = yield* surfaceSteps({ ground, roads: land.roads, segments: plan.N.segs, shapes: land.net.shapes })
  const walls = solidGrid(plan.solids), solids = withTrunks(walls, createTrunks([forest]))

  return {
    group, plan, forest, traffic, surface, walls, solids, off, km: KM, work,
    // hang it on a board's scene ('main' or 'lovisa')
    hang(scene, where) {
      off[0] = where === 'lovisa' ? -OFFSET[0] : 0; off[1] = where === 'lovisa' ? -OFFSET[1] : 0
      group.position.set(off[0], 0, off[1])
      scene.add(group)
    },
    setQuality(v) { low = v; uDetail.value = v ? 0 : 1; forest.setQuality(v) },
    // (s, u) of a point in the board's coordinates, into out
    place: (x, z, out = {}) => project(x - off[0], z - off[1], out),
    // the eye and the point looked at, in the board's coordinates; player: { s, u, v } on the road or null
    update(dt, { eye, target, dist, night, player, ms = null }) {
      eyeHere.set(eye.x - off[0], eye.y, eye.z - off[1]); lookHere.set(target.x - off[0], target.y, target.z - off[1])
      uCam.value.copy(eyeHere)
      const { s } = project(eyeHere.x, eyeHere.z, at)
      // (more of the frame where the ground one stands on is still to come)
      work(s, ms ?? (this.ready(s, 0) ? 2 : 8))
      for (const P of pieces) if (P.group) {
        const d = Math.abs(P.s - s)
        if (d > FREE) free(P)
        else {
          P.group.visible = d < KEEP
          if (P.rotor && P.group.visible) P.rotor.rotation.x += dt * .86
        }
      }
      // (no camera: the forest would sort its work by a view in the other board's coordinates)
      forest.update(lookHere, dist, null)
      for (const h of details) h.updateDetails(eyeHere)
      traffic.night(night)
      traffic.update(dt, player ? player.s : s, player)
      drawCars(night)
    },
    // all that is drawn let go, once the player has left the road: the plan and the traffic are kept, and it builds again
    free() { for (const P of pieces) free(P); for (const l of lands) l.tex.dispose(); forest.clear() },
    // how many pieces are there
    get built() { let n = 0; for (const P of pieces) if (P.state === 'built') n++; return n },
    // is everything within r of s there?
    ready: (s, r) => pieces.every(P => P.state === 'built' || Math.abs(P.s - s) > r + PIECE / 2),
    project: (x, z) => project(x, z, here),
  }
}
