// The small roads drawn (lanes.js): a mesh of ribbons over the ground for each square of the board, all of one
// material, so a draw call a square. No shadows cast.
import * as THREE from 'three/webgpu'
import { attribute, normalMap, positionLocal, vec2, cameraPosition, positionWorld, materialColor, mix, smoothstep, step, texture, uv, vec3, abs, fract, float } from 'three/tsl'
import { standardMat } from './material.js'
import { clipUnderLots } from './kit.js'
import { laneTile } from './lanetex.js'
import { squaresOf, ribbons, offRoads, toEdge, feather, STRIPS, TILE } from './lanes.js'
import { asphaltMaps } from './roadmesh.js'
import { asphaltTone, UV } from './roadsurface.js'
import { createRoadFloor } from './roadfloor.js'
import { cobbleNodes } from './cobblemat.js'
import { gravelNodes } from './gravelmat.js'
import { finish } from './slices.js'

// (drawn this share of the way to the camera: the same place on screen, but the ground, coarser far off, doesn't come
// through it)
const PULL = .0025

export function laneMaterial() {
  const { width, height, color } = laneTile()
  const map = new THREE.DataTexture(color, width, height)
  map.wrapT = THREE.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.anisotropy = 8
  map.colorSpace = THREE.SRGBColorSpace
  map.needsUpdate = true
  // (drawn over the bare earth of the tips and pits, infra.js dirtWorks, and under every road, dirt or asphalt: roadmesh.js)
  const m = standardMat({ map, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  // where it runs onto a road's asphalt, the asphalt fading out over it (feather: 0 at the road's edge), broken up by its
  // stones as a dirt road's is (roadmesh.js approach)
  clipUnderLots(m)
  // the cobbles, the last strip, are laid by their own measure, however wide the lane is (wide: lanes.js ribbons), and deep
  const across = uv().x.mul(STRIPS), sett = step(STRIPS - 1, across)
  const C = cobbleNodes(vec2(fract(across).sub(.5).mul(attribute('wide', 'float')), uv().y.mul(TILE)), { on: sett })
  // the dirt, the strip before them, has its stones close by
  const G = gravelNodes({ on: step(1, across).sub(sett) })
  const dirt = mix(materialColor.rgb, texture(map).level(5).rgb.mul(G.tint), G.near)
  const own = mix(dirt, C.color, sett), share = smoothstep(.08, .92, attribute('feather', 'float').add(materialColor.r.sub(.35).mul(.22)))
  m.colorNode = mix(texture(asphaltMaps().map, positionWorld.xz.mul(UV)).rgb.mul(vec3(...asphaltTone())), own, share)
  const deep = sett.mul(share)
  m.normalNode = mix(normalMap(mix(vec3(.5, .5, 1), C.normal, deep)), G.normal, G.near.mul(share)).normalize()
  m.roughnessNode = mix(float(1), C.rough, deep)
  // its sides fade into the ground, whatever its colour (the cobbles, the last strip, keep their kerb), and its own ends
  const out = abs(fract(across).sub(.5)).mul(2)
  m.transparent = true
  m.depthWrite = false
  m.opacityNode = smoothstep(1, .74, out.add(materialColor.r.sub(.3).mul(.25))).max(step(STRIPS - 1, across)).mul(attribute('tip', 'float'))
  m.userData.snowMask = true
  // (the meshes stand at the origin, so their own frame is the world's)
  m.positionNode = positionLocal.add(cameraPosition.sub(positionLocal).mul(PULL))
  return m
}

// lanes: lanes.js laneList; height(x, z): the ground as drawn; asphalt(): on(x, z), whether a road's or
// a junction's asphalt is there as they are now (no lane drawn over it: it ends at the edge)
// (on.paved(x, z): whether the road nearest there has asphalt; every one does where it says nothing)
// drawn(lanes): the lanes as they are drawn (roadends.js drawnLanes); as they are, when not given
export function buildLanes(...of) { return finish(buildLanesSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* buildLanesSteps(scene, lanes, { height, asphalt, drawn = l => l }) {
  const isPaved = on => on.paved ?? (() => true)
  const group = new THREE.Group()
  group.name = 'lanes'
  const mat = laneMaterial(), squares = []
  // (the squares driven in, for top(); one that is laid again is taken off it)
  const near = createRoadFloor()
  function make(key, list, on) {
    const made = ribbons(list, height, on), { idx, lift } = made, pos = made.pos.slice(), uv = made.uv.slice()
    const under = Uint8Array.from(lift, (_, v) => on(pos[v * 3], pos[v * 3 + 2]) ? 1 : 0)
    toEdge(made, under, on, pos, uv)
    for (let v = 0; v < lift.length; v++) if (under[v]) pos[v * 3 + 1] = height(pos[v * 3], pos[v * 3 + 2]) + lift[v]
    const soft = new Float32Array(lift.length)
    feather(made, under, isPaved(on), pos, soft)
    const g = new THREE.BufferGeometry()
    g.setAttribute('tip', new THREE.BufferAttribute(made.tip, 1))
    g.setAttribute('wide', new THREE.BufferAttribute(made.wide, 1))
    g.setAttribute('feather', new THREE.BufferAttribute(soft, 1))
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    const normal = new Float32Array(pos.length)
    for (let i = 1; i < normal.length; i += 3) normal[i] = 1
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx.length), 1))
    g.setDrawRange(0, offRoads(idx, under, g.index.array))
    g.computeBoundingSphere()
    const m = new THREE.Mesh(g, mat)
    m.receiveShadow = true
    // (before everything else that is see-through, and the dirt roads' edges: roadmesh.js EDGE_ORDER)
    m.renderOrder = -2
    m.name = 'lanes ' + key
    group.add(m)
    g.computeBoundingBox()
    squares.push({ key, m, g, made, idx, lift, under })
  }
  const at0 = asphalt()
  for (const [key, list] of squaresOf(drawn(lanes))) { yield; make(key, list, at0) }
  scene.add(group)
  return {
    group,
    // the lanes changed themselves (the map editor): the squares keys (as squaresOf names them) built again
    redraw(keys) {
      const on = asphalt(), now = squaresOf(drawn(lanes))
      for (let i = squares.length - 1; i >= 0; i--) if (keys.has(squares[i].key)) { group.remove(squares[i].m); squares[i].g.dispose(); near.remove(squares[i].key); squares.splice(i, 1) }
      for (const key of keys) if (now.has(key)) make(key, now.get(key), on)
    },
    // what lies in the box laid on the ground again, and kept off the roads as they are now (a road built, or Hammars
    // going under): only the vertices there
    refresh(x0, z0, x1, z1) {
      const on = asphalt()
      for (const { key, g, made, idx, lift, under } of squares) {
        const B = g.boundingBox
        if (B.max.x < x0 || B.min.x > x1 || B.max.z < z0 || B.min.z > z1) continue
        const P = g.attributes.position, pos = P.array
        const inBox = v => { const x = made.pos[v * 3], z = made.pos[v * 3 + 2]; return x >= x0 && x <= x1 && z >= z0 && z <= z1 }
        let changed = false
        for (let v = 0; v < lift.length; v++) if (inBox(v)) { under[v] = on(made.pos[v * 3], made.pos[v * 3 + 2]) ? 1 : 0; changed = true }
        if (!changed) continue
        toEdge(made, under, on, pos, g.attributes.uv.array)
        for (let v = 0; v < lift.length; v++) if (inBox(v)) pos[v * 3 + 1] = height(pos[v * 3], pos[v * 3 + 2]) + lift[v]
        feather(made, under, isPaved(on), pos, g.attributes.feather.array)
        P.needsUpdate = g.attributes.uv.needsUpdate = g.attributes.feather.needsUpdate = true
        g.setDrawRange(0, offRoads(idx, under, g.index.array))
        g.index.needsUpdate = true
        g.computeBoundingSphere()
        near.remove(key)
      }
    },
    // the lanes' surface as drawn at (x, z), no higher than max, for the player's wheels; -Infinity where there is none
    top(x, z, max) {
      for (let i = 0; i < squares.length; i++) {
        const { key, g } = squares[i], B = g.boundingBox
        if (x < B.min.x || x > B.max.x || z < B.min.z || z > B.max.z || near.has(key)) continue
        near.set(key, [{ pos: g.attributes.position.array, idx: g.index.array.subarray(0, g.drawRange.count), e: null }])
      }
      return near.top(x, z, max)
    },
  }
}
