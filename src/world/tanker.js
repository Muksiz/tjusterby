// The tanker at Sköldvik's refinery pier: its model, in a livery of its own for each ship that calls, and the driver
// that moves it on its voyage (voyage.js: when it lies at the berth, leaves, and the next one sails in) on the world
// clock. The ship faces +x in its own frame, its waterline at y = 0.
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'
import { BOARD } from './geo.js'
import { part, merge, box, cyl, ball, NIGHT_MATS, mesh, signTexture } from './kit.js'
import { HULL, LANE, LANE_SIDE, makeVoyage, hullPoint, iceLane, laneFloes, laneOutline } from './voyage.js'

// the name painted on the bow, both sides, and across the stern
const NAME = 'EAGLE S'
// each ship that calls has its owner's colours: the first is the one at the berth when the game starts
const LIVERIES = [
  { hull: 0x22313a, bottom: 0x8b2d2a, deck: 0x9a3a30, stripe: 0xe9e6dc, funnel: 0xf2f1ec, band: 0x3b6b9e },
  { hull: 0x8c2a24, bottom: 0x3b2c28, deck: 0x55704f, stripe: 0xe9e6dc, funnel: 0x22313a, band: 0xd8b84a },
  { hull: 0x1f3d5c, bottom: 0x9e3328, deck: 0x8a4234, stripe: 0xf0eee6, funnel: 0xe8e6df, band: 0x2e8a5a },
]
const WHITE = 0xf2f1ec, STEEL = 0x8f989d, DARK = 0x1c2428, YELLOW = 0xd9b13a, ORANGE = 0xf07a1c

// half the hull's beam at x along it: a full, rounded bow, as a crude carrier's, and a slightly rounded stern
function halfBeam(x) {
  const B = HULL.BEAM / 2, b0 = 16
  if (x >= HULL.FORE) return 0
  if (x > b0) return B * Math.pow(1 - Math.pow((x - b0) / (HULL.FORE - b0), 2.4), .55)
  if (x < -HULL.AFT + 3) { const k = (-HULL.AFT + 3 - x) / 3; return B - 1.1 * k * k }
  return B
}
// the hull's outline between x0 and x1 (drawn in by `inset`), as a slab from y0 to y1
function hullSlab(x0, x1, y0, y1, inset = 0, n = 48) {
  const side = []
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, w = halfBeam(x) - inset
    if (w > .02) side.push([x, w])
  }
  // the stem: the outline closes on one point where the hull runs out
  const tip = halfBeam(x1) - inset <= .02 ? [[x1, 0]] : []
  const shape = new THREE.Shape([
    ...side.map(([x, w]) => new THREE.Vector2(x, -w)), ...tip.map(([x]) => new THREE.Vector2(x, 0)),
    ...side.slice().reverse().map(([x, w]) => new THREE.Vector2(x, w)),
  ])
  return new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 })
    .rotateX(-Math.PI / 2).translate(0, y0, 0)
}
// a pipe along x from x0 to x1, and one across the ship (along z) of length len
const pipeX = (x0, x1, r, color, y, z) => part(cyl(r, r, x1 - x0, 6), color, { x: x1, y, z, rz: Math.PI / 2 })
const pipeZ = (len, r, color, x, y) => part(cyl(r, r, len, 6), color, { x, y, z: len / 2, rx: -Math.PI / 2 })

// the ship's painted steel, as one merged geometry, in livery C
function hullGeometry(C) {
  const AFT = -HULL.AFT, FORE = HULL.FORE, DECK = 2.95
  const g = [
    // the hull: antifouling below the waterline, the topsides, a stripe along the sheer, the deck
    part(hullSlab(AFT, FORE, -4, .25), C.bottom), part(hullSlab(AFT, FORE, .25, 2.65), C.hull),
    part(hullSlab(AFT, FORE, 2.65, 2.85), C.stripe), part(hullSlab(AFT + .3, 30, 2.85, DECK, .35), C.deck),
    // the forecastle, a deck higher, and its own deck
    part(hullSlab(25, FORE, 2.85, 4.35), C.hull), part(hullSlab(25.3, 34.4, 4.35, 4.43, .3), C.deck),
    // hawse pipes and anchors in the bow
    ...[-1, 1].map(s => part(box(1.3, .9, .12), DARK, { x: 31.5, y: 2.2, z: s * (halfBeam(31.5) + .02), ry: s * .42 })),
  ]
  // railings along the main deck's sides
  for (const s of [-1, 1]) {
    g.push(part(box(40, .08, .08), WHITE, { x: -1, y: DECK + 1, z: s * 4.75 }))
    for (let x = -20; x <= 19; x += 2.6) g.push(part(box(.07, 1, .07), WHITE, { x, y: DECK, z: s * 4.75 }))
  }
  // the cargo pipes along the deck, the catwalk above them on its posts, and the manifold across the middle
  ;[[-1.6, YELLOW], [-.9, STEEL], [.9, STEEL], [1.6, 0xc85a3a]].forEach(([z, c]) => g.push(pipeX(-15, 25, .2, c, DECK + .3, z)))
  g.push(part(box(40, .16, 1), STEEL, { x: 5, y: DECK + 1.7 }))
  for (let x = -14; x <= 24; x += 3.2) g.push(part(box(.16, 1.7, .16), STEEL, { x, y: DECK }))
  g.push(part(box(4.4, .25, 9.2), STEEL, { x: 2.5, y: DECK }))
  for (const [x, c] of [[1, YELLOW], [2, STEEL], [3, 0xc85a3a], [4, STEEL]]) {
    g.push(pipeZ(9.4, .24, c, x, DECK + .55))
    for (const s of [-1, 1]) g.push(part(box(.6, .6, .3), 0xb8322a, { x, y: DECK + .25, z: s * 4.2 }))
  }
  // the hose cranes either side of the manifold
  for (const s of [-1, 1]) {
    g.push(part(cyl(.28, .34, 3.6, 8), YELLOW, { x: -.5, y: DECK, z: s * 3.6 }))
    g.push(part(box(6, .3, .3), YELLOW, { x: -.5 + 2.6, y: DECK + 3.2 + 1.4, z: s * 3.6, rz: .5 }))
    g.push(part(cyl(.04, .04, 3, 4), DARK, { x: 4.6, y: DECK + 2.4, z: s * 3.6 }))
  }
  // tank hatches in two rows, and the vent posts
  for (const x of [-13, -8.6, -4.2, 8.5, 12.9, 17.3, 21.7]) for (const s of [-1, 1]) {
    g.push(part(cyl(.5, .55, .45, 10), 0xb7bcbc, { x, y: DECK, z: s * 3.1 }))
  }
  for (const x of [-10.8, 6.4, 15.1]) for (const s of [-1, 1]) {
    g.push(part(cyl(.12, .12, 2.6, 6), STEEL, { x, y: DECK, z: s * 2.4 }), part(cyl(.25, .2, .35, 8), STEEL, { x, y: DECK + 2.6, z: s * 2.4 }))
  }
  // on the forecastle: the windlasses with their chain drums, bollards, and the foremast
  for (const s of [-1, 1]) {
    g.push(part(box(1.4, .8, 1.1), STEEL, { x: 29.2, y: 4.43, z: s * 1.7 }), part(cyl(.45, .45, .5, 10), DARK, { x: 29.2, y: 5.1, z: s * 1.7, rx: Math.PI / 2 }))
    g.push(part(cyl(.18, .18, .6, 6), DARK, { x: 27, y: 4.43, z: s * 3.6 }), part(cyl(.18, .18, .6, 6), DARK, { x: 33, y: 4.43, z: s * 1.4 }))
  }
  g.push(part(cyl(.17, .22, 6, 8), WHITE, { x: 31.5, y: 4.43 }), part(box(.2, .15, 2.2), WHITE, { x: 31.5, y: 9.2 }))
  // mooring winches on the after deck
  for (const s of [-1, 1]) g.push(part(box(1.2, .7, 1), STEEL, { x: -14.5, y: DECK, z: s * 3.2 }), part(cyl(.35, .35, .9, 8), DARK, { x: -14.5, y: DECK + .9, z: s * 3.2 - .45, rx: Math.PI / 2 }))

  // the accommodation aft, three decks and the bridge on top, its wings out to the ship's sides
  g.push(
    part(box(10, 2.4, 9.2), WHITE, { x: -21, y: DECK }), part(box(9, 2.3, 8.6), WHITE, { x: -21.5, y: DECK + 2.4 }),
    part(box(8, 2.3, 8.2), WHITE, { x: -22, y: DECK + 4.7 }), part(box(6, 2.2, 8.2), WHITE, { x: -20.5, y: DECK + 7 }),
    part(box(2.4, .35, 11.4), WHITE, { x: -18.7, y: DECK + 7.5 }), part(box(6.8, .3, 8.8), WHITE, { x: -20.5, y: DECK + 9.2 }),
    // the deck edges, a darker line under each
    ...[2.4, 4.7, 7].map(y => part(box(9.2, .12, 8.9), 0xc9cbc6, { x: -21.5, y: DECK + y - .06 })),
    // the mast on the bridge roof, its yard, the radar scanners and a radome
    part(cyl(.14, .16, 4.4, 6), WHITE, { x: -21.8, y: DECK + 9.5 }), part(box(.25, .18, 3.8), WHITE, { x: -21.8, y: DECK + 12.6 }),
    part(cyl(.1, .1, .7, 6), STEEL, { x: -19.6, y: DECK + 9.5 }), part(box(.3, .14, 2.8), DARK, { x: -19.6, y: DECK + 10.2 }),
    part(ball(.5), WHITE, { x: -23.2, y: DECK + 10.2, z: 2.2 }), part(cyl(.08, .08, .7, 6), STEEL, { x: -23.2, y: DECK + 9.5, z: 2.2 }),
    // the free-fall lifeboat on its ramp over the stern, and the rescue boat in its davit
    part(box(4.6, .25, 2.2), STEEL, { x: -26.4, y: DECK + 2.2, rz: .36 }), part(box(3.8, 1.3, 1.7), ORANGE, { x: -26.6, y: DECK + 2.45, rz: .36 }),
    part(box(2.4, .7, 1.2), ORANGE, { x: -18.5, y: DECK + 2.6, z: 4.9 }), part(box(.2, 2, .2), STEEL, { x: -17.2, y: DECK + 2.4, z: 4.6 }),
  )
  // the funnel, raked aft: the owner's colour, a band in the other and a black top
  const funnel = merge([
    part(cyl(1.2, 1.45, 4.6, 16), C.funnel, { sz: 1.3 }), part(cyl(1.25, 1.3, 1.1, 16), C.band, { y: 2.3, sz: 1.3 }),
    part(cyl(1.22, 1.22, .6, 16), DARK, { y: 4.3, sz: 1.3 }),
    part(cyl(.3, .3, .9, 8), DARK, { x: -.4, y: 4.4, z: -.5 }), part(cyl(.3, .3, .9, 8), DARK, { x: -.4, y: 4.4, z: .5 }),
  ]).rotateZ(.12).translate(-24.8, DECK + 6.9, 0)
  g.push(funnel)
  return merge(g)
}
// where the funnel's smoke leaves it, in the ship's frame
const FUNNEL_TOP = [-25.4, 2.95 + 6.9 + 5.3]

// the bridge's windows and the cabins' portholes (lit at night)
function windowGeometry() {
  const DECK = 2.95, g = []
  // the fronts of the three decks and the bridge's long window, and the bridge's sides
  for (const [x, y, w] of [[-16, DECK + 1.3, 8.2], [-17, DECK + 3.6, 7.6], [-18, DECK + 5.9, 7.2]]) g.push(part(box(.06, .55, w), 0, { x: x + .01, y }))
  g.push(part(box(.06, 1, 7.8), 0, { x: -17.49, y: DECK + 7.8 }))
  for (const s of [-1, 1]) {
    g.push(part(box(4.8, .9, .06), 0, { x: -20.5, y: DECK + 7.85, z: s * 4.12 }))
    for (const [x0, n, y, z] of [[-25.4, 8, DECK + 1.3, 4.61], [-25.4, 7, DECK + 3.6, 4.31], [-25.4, 6, DECK + 5.9, 4.11]]) {
      for (let k = 0; k < n; k++) g.push(part(box(.6, .5, .06), 0, { x: x0 + k * 1.15, y, z: s * z }))
    }
  }
  return merge(g)
}

// the navigation lights: masthead lights, red to port (-z), green to starboard (+z), white astern
function lightGeometry() {
  return {
    white: merge([part(box(.3, .3, .3), 0, { x: 31.5, y: 10.45 }), part(box(.3, .3, .3), 0, { x: -21.8, y: 2.95 + 13.9 }), part(box(.3, .3, .3), 0, { x: -27.9, y: 2.95 + 1.2 })]),
    red: part(box(.4, .35, .3), 0, { x: -18.5, y: 2.95 + 8, z: -5.55 }),
    green: part(box(.4, .35, .3), 0, { x: -18.5, y: 2.95 + 8, z: 5.55 }),
  }
}

// the lane the ship breaks in the ice (voyage.js iceLane): each piece a flat, ragged outline of the ship's footprint
// (laneOutline), grey slush of broken ice a shade darker than the sea ice, a thin ridge of crushed ice pushed up round
// it, and floes packed in it. Rebuilt a few times a second
function buildLane(parent) {
  const MAX = Math.ceil(LANE.life / LANE.step) + 2, FLOES = 12
  // each piece's outline as a fan of triangles round its middle
  const layer = (color, roughness, y, rough, salt) => {
    const pos = new Float32Array(MAX * (LANE_SIDE * 2 + 2) * 9), geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    const nor = new Float32Array(pos.length)
    for (let i = 1; i < nor.length; i += 3) nor[i] = 1
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    const mat = standardMat({ color, roughness, metalness: 0, side: THREE.DoubleSide })
    mat.userData.noSnow = true
    const m = new THREE.Mesh(geo, mat)
    m.receiveShadow = true; m.frustumCulled = false; m.visible = false
    parent.add(m)
    return { m, pos, y, rough, salt }
  }
  const rim = layer(0xb2c8d3, .9, .05, .3, 1), open = layer(0x7d9aa8, .75, .1, .14, 0)
  const floeMat = standardMat({ color: 0xe9f1f4, roughness: .8 })
  floeMat.userData.noSnow = true
  const floes = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, .3, 6), floeMat, MAX * FLOES)
  floes.receiveShadow = true; floes.frustumCulled = false; floes.count = 0; floes.visible = false
  parent.add(floes)
  const _o = new THREE.Object3D()

  const fill = (L, pieces, widen, k) => {
    let n = 0
    for (const q of pieces) {
      const h = ((HULL.BEAM / 2 + LANE.pad) * q.open + widen * q.open) * k
      if (h < .05) continue
      const pts = laneOutline(q, h, L.rough, L.salt).map(([u, w]) => hullPoint(q, u, w))
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length]
        // centre, then the edge's two ends, wound to face up
        L.pos.set([q.x, L.y, q.z, b[0], L.y, b[1], a[0], L.y, a[1]], n * 9)
        n++
      }
    }
    L.m.geometry.setDrawRange(0, n * 3)
    L.m.geometry.attributes.position.needsUpdate = true
    L.m.visible = n > 0
  }
  return {
    // k: how frozen the water is (winter.js), 0 to 1
    update(V, t, k) {
      if (k < .01) { rim.m.visible = open.m.visible = floes.visible = false; floes.count = 0; return }
      const pieces = iceLane(V, t)
      fill(rim, pieces, .7, k)
      fill(open, pieces, 0, k)
      let n = 0
      for (const q of pieces) {
        const s = q.open * k
        if (s < .05) continue
        for (const [x, z, size, turn] of laneFloes(q, FLOES)) {
          _o.position.set(x, .12, z); _o.rotation.set(0, turn, 0); _o.scale.set(size * s, 1, size * s * .8)
          _o.updateMatrix(); floes.setMatrixAt(n++, _o.matrix)
        }
      }
      floes.count = n
      floes.visible = n > 0
      if (n > 0) floes.instanceMatrix.needsUpdate = true
    },
  }
}

// The ship alone, at rest, in livery k: the hull, the bridge's windows and its name, for a film (the trailer's model of
// the game, cinematics/trailer/). Facing +x, its waterline at y = 0, as in buildTanker.
export function tankerModel(k = 0) {
  const ship = new THREE.Group()
  ship.name = NAME
  ship.add(mesh(hullGeometry(LIVERIES[k % LIVERIES.length]), standardMat({ vertexColors: true, roughness: .32, metalness: .25, side: THREE.DoubleSide })))
  ship.add(mesh(windowGeometry(), standardMat({ color: 0x9fd3ea, roughness: .08, metalness: .6 }), { shadow: false }))
  const name = standardMat({
    map: signTexture(NAME, { w: 512, h: 96, bg: 'rgba(0,0,0,0)', fg: '#f4f2ea', font: '700 66px Rubik, sans-serif' }),
    transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2,
  })
  ship.add(mesh(merge([
    new THREE.PlaneGeometry(9, 1.7).translate(15, 1.45, HULL.BEAM / 2 + .04),
    new THREE.PlaneGeometry(9, 1.7).rotateY(Math.PI).translate(15, 1.45, -HULL.BEAM / 2 - .04),
  ]), name, { shadow: false, receive: false }))
  return ship
}

// plan: another map's harbour, for voyage.js makeVoyage (the board's if none)
export function buildTanker(scene, emit, plan) {
  // the ship and its winter ice lane are cut off at the board's south edge via WebGPU ClippingGroup,
  // so it sails off the model and not over its frame
  const clipGroup = new THREE.ClippingGroup()
  clipGroup.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), BOARD.z1)]
  clipGroup.clipShadows = true
  scene.add(clipGroup)

  const steel = standardMat({ vertexColors: true, roughness: .32, metalness: .25, side: THREE.DoubleSide })
  const glass = standardMat({ color: 0x9fd3ea, roughness: .08, metalness: .6, emissive: 0xffd99a, emissiveIntensity: 0 })
  const lamp = standardMat({ color: 0xfff2c8, emissive: 0xffd27a, emissiveIntensity: 0, roughness: .4 })
  const red = standardMat({ color: 0x661111, emissive: 0xff2a1a, emissiveIntensity: 0, roughness: .4 })
  const green = standardMat({ color: 0x115522, emissive: 0x2aff5a, emissiveIntensity: 0, roughness: .4 })
  NIGHT_MATS.push([glass, 0, .55], [lamp, .05, 2.2], [red, .4, 2.4], [green, .4, 2.4])

  const ship = new THREE.Group()
  ship.userData.kind = 'tanker'
  const hulls = LIVERIES.map(C => { const m = mesh(hullGeometry(C), steel); ship.add(m); return m })
  const lights = lightGeometry()
  ship.add(mesh(windowGeometry(), glass, { shadow: false }), mesh(lights.white, lamp, { shadow: false }), mesh(lights.red, red, { shadow: false }), mesh(lights.green, green, { shadow: false }))
  // the name, in white on the topsides: plates just off the hull, facing out to either side and astern
  const name = standardMat({
    map: signTexture(NAME, { w: 512, h: 96, bg: 'rgba(0,0,0,0)', fg: '#f4f2ea', font: '700 66px Rubik, sans-serif' }),
    transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2,
  })
  const names = merge([
    new THREE.PlaneGeometry(9, 1.7).translate(15, 1.45, HULL.BEAM / 2 + .04),
    new THREE.PlaneGeometry(9, 1.7).rotateY(Math.PI).translate(15, 1.45, -HULL.BEAM / 2 - .04),
    new THREE.PlaneGeometry(6, 1.13).rotateY(-Math.PI / 2).translate(-HULL.AFT - .04, 1.5, 0),
  ])
  ship.add(mesh(names, name, { shadow: false, receive: false }))
  clipGroup.add(ship)

  const voyage = makeVoyage(undefined, plan)
  const lane = buildLane(clipGroup)
  let laneAcc = -1
  const smoke = emit.add({ x: 0, y: FUNNEL_TOP[1], z: 0, rate: .5, size: 3.5, grow: 10, life: 5, color: 0x9ea4a7, rise: 3, drift: 3 })
  let shown = -1
  return {
    ship, voyage,
    // t: the world clock; still: reduced motion, the ship stays at the berth; ice: how frozen the water is (0 to 1), for the lane it breaks
    update(t, still = false, ice = 0) {
      const p = voyage.pose(still ? 0 : t)
      this.docked = p.phase === 'docked'
      if (Math.abs(t - laneAcc) > .25 || ice < .01) { lane.update(voyage, still ? 0 : t, ice); laneAcc = t }
      const k = p.ship % LIVERIES.length
      if (k !== shown) { hulls.forEach((m, i) => { m.visible = i === k }); shown = k }
      ship.visible = p.on
      // it rides at anchor gently, and lifts its bow a little under way
      ship.position.set(p.x, Math.sin(t * .6) * .25, p.z)
      ship.rotation.set(0, p.a, 0, 'YXZ')
      ship.rotation.z = Math.sin(t * .45) * .01 + p.v * .004
      const [fx, fz] = hullPoint(p, FUNNEL_TOP[0], 0)
      smoke.x = fx; smoke.z = fz
      smoke.on = p.on && fz < BOARD.z1
      smoke.rate = p.v > .05 || p.phase === 'turn' ? 1.1 : .5
      // a little foam at the stem and under the stern while it moves
      if (p.on && p.v > .3 && Math.random() < p.v * .5) {
        for (const u of [HULL.FORE - 1, -HULL.AFT]) {
          const [x, z] = hullPoint(p, u, (Math.random() - .5) * 6)
          if (z < BOARD.z1) emit.puff(x, .3, z, { color: 0xf4f8f8, size: 2.2, grow: 5, life: 2.2, rise: .1, drift: .4, alpha: .55 })
        }
      }
    },
  }
}
