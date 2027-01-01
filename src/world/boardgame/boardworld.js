// The board of Den försvunna kärnan on its table (docs/story-mode.md): a place for fpplaces.js's switch, but not a first-person one: it is
// seen from above and played with a free mouse (table: true). What is there and how it moves; who does what is story/boardgame.js,
// by the rules in rules.js. Everything that moves is asked for (walk, throwDie, turn...) and resolves once it has: it goes by
// update's dt, so it stands still in pause.
import * as THREE from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { COLS, FACES, paintBoard, paintTiles } from '../../assets/boardgame/art.js'
import { pieceParts, roomMinis } from '../../assets/boardgame/minis.js'
import { clamp, easeInOut } from '../geo.js'
import { merge, part } from '../kit.js'
import { BOARD, NODES, PLACES } from './board.js'

const PI = Math.PI, THICK = .5, TOP = THICK, TILE = .1, STEP = .2
// where a point of the board is on the table, [x, z]
export const place = (x, y) => [x - BOARD.w / 2, y - BOARD.h / 2]
// where the die comes to rest, before the board
const DIE = { x: 13.6, z: BOARD.h / 2 + 1.5, r: .75 }
// which way up the die lies to show each number (1 is on +y, 2 on +z, 3 on +x, and the two opposite are seven together)
const UP = { 1: [0, 1, 0], 2: [0, 0, 1], 3: [1, 0, 0], 4: [-1, 0, 0], 5: [0, 0, -1], 6: [0, -1, 0] }
export const dieTurn = n => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...UP[n]), new THREE.Vector3(0, 1, 0))
// where the pieces stand at a node when they are several: one each, [x, z]
const SPOT = [[0, .42], [-.52, .1], [.52, .1]]
// the picture: how much of it the board may fill, and where (the bottom is for what one can do, story.css .boardhud)
const VIEW = { pitch: 1.1, x: .97, top: .97, bottom: -.72 }

// pips on a die of half size r
function dieParts(r) {
  const body = new RoundedBoxGeometry(r * 2, r * 2, r * 2, 4, r * .24), parts = [part(body, 0xf4efe0)], at = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] }
  const q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1)
  for (const n in UP) for (const [a, b] of at[n]) { const g = part(new THREE.CircleGeometry(n === '1' ? r * .25 : r * .17, 18), n === '1' ? 0xc33b3b : 0x1a1c22, { x: a * r * .48, y: b * r * .48, z: r * 1.004 }); parts.push(g.applyQuaternion(q.setFromUnitVectors(z, new THREE.Vector3(...UP[n])))) }
  return merge(parts)
}
// a tile with its back up and the face of kind under it: turned over about x, the face is the right way up
function tileGeometry(kind) {
  const cell = (g, id, rim = false) => { const i = FACES.indexOf(id), uv = g.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setXY(n, (i % COLS + (rim ? .03 : uv.getX(n))) / COLS, 1 - (Math.floor(i / COLS) + 1 - (rim ? .03 : uv.getY(n))) / (FACES.length / COLS)); return g }
  const r = .76, up = cell(new THREE.CircleGeometry(r, 36), 'bak').rotateX(-PI / 2).translate(0, TILE, 0), down = cell(new THREE.CircleGeometry(r, 36), kind).rotateX(PI / 2).translate(0, -TILE, 0), rim = cell(new THREE.CylinderGeometry(r, r, TILE * 2, 36, 1, true), 'tom', true)
  return mergeUv([up, down, rim])
}
function mergeUv(list) {
  const out = new THREE.BufferGeometry(), flat = list.map(g => g.toNonIndexed())
  for (const k of ['position', 'normal', 'uv']) out.setAttribute(k, new THREE.Float32BufferAttribute(flat.flatMap(g => [...g.attributes[k].array]), k === 'uv' ? 2 : 3))
  return out
}

// onFrame(dt): story/boardgame.js's own clock
export async function buildBoardWorld({ renderer = null, quality = 'high', reduce = false, progress = () => {} }) {
  const low = quality === 'low', scene = new THREE.Scene(), extra = []
  scene.background = new THREE.Color(0x0a0b10)
  progress('Dukar fram spelet…')
  const canvasMap = async (paint, size) => { const c = document.createElement('canvas'); await paint(c, size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 2 : 8; extra.push(t); return t }
  const board = await canvasMap(paintBoard, low ? 2048 : 4096), faces = await canvasMap(paintTiles, low ? 128 : 256)
  const mat = (p, Kind = THREE.MeshStandardMaterial) => { const m = new Kind(p); extra.push(m); return m }
  const lit = mat({ vertexColors: true, roughness: .62 }), shine = mat({ vertexColors: true }, THREE.MeshBasicMaterial), tiled = mat({ map: faces, roughness: .5 })
  const add = (geo, m, { cast = false, to = scene } = {}) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast && !low; o.receiveShadow = true; to.add(o); return o }

  // the table, the board and the rooms on it
  add(new THREE.PlaneGeometry(160, 160).rotateX(-PI / 2), mat({ color: 0x2a211d, roughness: .85 }))
  const edge = mat({ color: 0xd8cba8, roughness: .8 }), print = mat({ map: board, roughness: .78 })
  const slab = add(new THREE.BoxGeometry(BOARD.w, THICK, BOARD.h).translate(0, THICK / 2, 0), [edge, edge, print, edge, edge, edge], { cast: true }); slab.name = 'board'
  const minis = roomMinis(place, TOP); add(minis.lit, lit, { cast: true }); add(minis.shine, shine).receiveShadow = false

  // the lamp over it
  const lamp = new THREE.SpotLight(0xffe6c4, 5200, 0, .62, .75, 2)
  lamp.position.set(-9, 40, -6); lamp.castShadow = !low; lamp.shadow.autoUpdate = false; lamp.shadow.mapSize.setScalar(2048); lamp.shadow.camera.near = 15; lamp.shadow.camera.far = 70; lamp.shadow.bias = -.0005; lamp.shadow.normalBias = .04; lamp.shadow.radius = 4
  const glow = new THREE.PointLight(0xffb454, 0, 9, 2)
  scene.add(lamp, lamp.target, new THREE.HemisphereLight(0xb8cfe6, 0x3a2f28, 1.5), glow)
  if (renderer) renderer.shadowMap.enabled = !low

  // the tiles lying on the board, all in one; the one being turned is a tile of its own
  const spots = PLACES.map(id => place(NODES[id].x, NODES[id].y)), kinds = {}, kindOf = k => kinds[k] ??= tileGeometry(k)
  const down = new THREE.InstancedMesh(kindOf('bak'), tiled, PLACES.length), turned = add(kindOf('bak'), tiled, { cast: true }), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3()
  down.castShadow = !low; down.receiveShadow = true; down.frustumCulled = false; scene.add(down); turned.visible = false
  const lay = (i, there) => { down.setMatrixAt(i, there ? _m.makeTranslation(spots[i][0], TOP + TILE, spots[i][1]) : _m.makeScale(0, 0, 0)); down.instanceMatrix.needsUpdate = true }

  // the pieces, the ring under the one whose turn it is, the core and the die
  const pieces = ['gem1', 'goran', 'anneli'].map(id => { const g = new THREE.Group(), p = pieceParts(id); add(p.lit, lit, { cast: true, to: g }); add(p.shine, shine, { to: g }).receiveShadow = false; g.scale.setScalar(1.18); g.name = id; scene.add(g); return g })
  const ring = add(new THREE.RingGeometry(.44, .56, 40).rotateX(-PI / 2), mat({ color: 0xffd48a }, THREE.MeshBasicMaterial)); ring.receiveShadow = false; ring.visible = false
  const core = add(new THREE.OctahedronGeometry(.34, 0).scale(.85, 1.15, .85), mat({ color: 0xffb454, emissive: 0xff9a2e, emissiveIntensity: 1.6, roughness: .2, flatShading: true })); core.visible = false; core.receiveShadow = false
  const die = add(dieParts(DIE.r), lit, { cast: true }); die.position.set(DIE.x, DIE.r, DIE.z); die.quaternion.copy(dieTurn(6))
  let holder = -1, active = -1, stirred = 3

  // ---------- what moves ----------
  const moves = []
  // secs of fn(0..1), which ends with 1
  const over = (secs, fn) => new Promise(done => { if (reduce && fn !== noop) secs = Math.min(secs, .15); fn(0); moves.push({ t: 0, secs, fn, done }) }), noop = () => {}
  const wait = secs => over(secs, noop)
  const standing = (who, id, out = _v) => { const n = NODES[id], [x, z] = place(n.x, n.y), [dx, dz] = SPOT[who], k = n.room ? 1 : .5; return out.set(x + dx * k, TOP, z + dz * k) }
  const face = (o, x, z) => { if (Math.hypot(x, z) > .01) o.rotation.y = clamp(Math.atan2(x, z), -1.1, 1.1) }
  async function walk(who, path, pace = STEP) {
    const o = pieces[who], a = new THREE.Vector3(), b = new THREE.Vector3()
    for (const id of path) {
      a.copy(o.position); standing(who, id, b); face(o, b.x - a.x, b.z - a.z)
      await over(pace, t => { o.position.lerpVectors(a, b, t); o.position.y = TOP + Math.sin(t * PI) * .4 })
      api.onStep?.()
    }
    o.rotation.y = 0
  }
  // down through the board and up again somewhere else
  async function lift(who, to) {
    const o = pieces[who], from = o.position.clone(), b = standing(who, to, new THREE.Vector3())
    await over(.7, t => { o.position.y = from.y + t * t * 5; o.scale.setScalar(1.18 * (1 - t * t * .9)) })
    await over(.7, t => { const u = 1 - t; o.position.set(b.x, b.y + u * u * 5, b.z); o.scale.setScalar(1.18 * (1 - u * u * .9)) })
  }
  async function throwDie(n) {
    const end = dieTurn(n).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), .35)), axis = new THREE.Vector3(.5, .3, -1).normalize()
    await over(1.05, t => {
      const u = 1 - t, hop = Math.abs(Math.cos(t * PI * 2.5)) * u * u * 5
      die.position.set(DIE.x + u * u * 7, DIE.r + hop, DIE.z + u * 1.5); die.quaternion.copy(end).premultiply(_q.setFromAxisAngle(axis, u * u * 17))
    })
    die.quaternion.copy(end)
  }
  // the tile at a place lifted and turned over, and held up to be seen
  const held = new THREE.Vector3()
  async function turn(id, kind) {
    const i = PLACES.indexOf(id), [x, z] = spots[i]
    lay(i, false); turned.geometry = kindOf(kind); turned.visible = true; turned.scale.setScalar(1)
    await over(.75, t => { const u = easeInOut(t); turned.position.set(x, TOP + TILE + u * 3.4, z + u * 1.1); turned.rotation.set(PI * u + u * .42, 0, 0); turned.scale.setScalar(1 + u * .75) })
    held.copy(turned.position)
  }
  // and what it was goes to the one who turned it, or away
  async function collect(who, kind) {
    const to = pieces[who].position.clone().setY(TOP + 1), goes = kind !== 'tom'
    if (kind === 'karna') { turned.visible = false; core.visible = true; await over(.9, t => { core.position.lerpVectors(held, _w.copy(to).setY(TOP + 2.1), easeInOut(t)); core.scale.setScalar(2.2 - 1.2 * t) }); holder = who; return }
    await over(.4, t => { if (goes) turned.position.lerpVectors(held, to, t * t); else turned.position.y = held.y - t * t * 2.4; turned.scale.setScalar(Math.max(.001, 1.75 * (1 - t * t))) })
    turned.visible = false
    if (kind === 'virus') { const o = pieces[who], x = o.position.x; await over(.5, t => { o.position.x = x + Math.sin(t * 40) * .12 * (1 - t) }); o.position.x = x }
  }
  // a game as it stands, at once (rules.js)
  function set(G) {
    G.players.forEach((p, who) => { standing(who, p.at, pieces[who].position); pieces[who].rotation.y = 0; pieces[who].scale.setScalar(1.18) })
    PLACES.forEach((id, i) => lay(i, !!G.tiles[id]))
    holder = G.players.findIndex(p => p.core); core.visible = holder >= 0; core.scale.setScalar(1); turned.visible = false
    if (G.die) die.quaternion.copy(dieTurn(G.die))
    stirred = 3
  }

  // ---------- the view ----------
  // how far off the camera is so that all of the board is seen, and where it looks; near: [x, z, how close] what it leans in over
  const fit = { aspect: 0, fov: 0, d: 50, z: 0 }, eye = { x: 0, z: 0, k: 0 }, want = { x: 0, z: 0, k: 0 }, back = new THREE.Vector3(0, Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)), corner = new THREE.Vector3()
  function aim(camera, x, z, d) { camera.position.set(x, 0, z).addScaledVector(back, d); camera.lookAt(x, 0, z); camera.updateMatrixWorld() }
  function fitTo(camera) {
    if (fit.aspect === camera.aspect && fit.fov === camera.fov) return
    camera.near = 1; camera.far = 400; camera.updateProjectionMatrix()
    let d = 40, z = 0
    for (let n = 0; n < 24; n++) {
      aim(camera, 0, z, d)
      let x1 = 0, y0 = 9, y1 = -9
      for (const a of [-1, 1]) for (const b of [-1, 1]) { corner.set(a * BOARD.w / 2, b < 0 ? TOP + 1 : TOP, b * BOARD.h / 2).project(camera); x1 = Math.max(x1, Math.abs(corner.x)); y0 = Math.min(y0, corner.y); y1 = Math.max(y1, corner.y) }
      const big = Math.max(x1 / VIEW.x, (y1 - y0) / (VIEW.top - VIEW.bottom))
      z -= ((y0 + y1) / 2 - (VIEW.top + VIEW.bottom) / 2) * d * Math.tan(camera.fov * PI / 360) / Math.sin(VIEW.pitch); d *= 1 + (big - 1) * .8
    }
    Object.assign(fit, { aspect: camera.aspect, fov: camera.fov, d, z })
  }
  let seen = null
  function update(clock, dt, camera) {
    for (let i = moves.length - 1; i >= 0; i--) { const m = moves[i]; m.t += dt; m.fn(m.secs ? Math.min(1, m.t / m.secs) : 1); stirred = 2; if (m.t >= m.secs) { moves.splice(i, 1); m.done() } }
    api.onFrame?.(dt)
    const e = reduce ? 1 : 1 - Math.exp(-dt * 3.2)
    for (const q in eye) eye[q] += (want[q] - eye[q]) * e
    fitTo(camera); aim(camera, eye.x * eye.k, fit.z + (eye.z - fit.z) * eye.k, fit.d * (1 - eye.k * .62)); seen = camera
    ring.visible = active >= 0
    if (active >= 0) { const p = pieces[active].position; ring.position.set(p.x, TOP + .22, p.z); ring.scale.setScalar(reduce ? 1.1 : 1.1 + Math.sin(clock * 4) * .07) }
    if (core.visible && holder >= 0) { const p = pieces[holder].position; core.position.set(p.x, p.y + 2.1 + (reduce ? 0 : Math.sin(clock * 2) * .08), p.z); core.rotation.y = reduce ? 0 : clock * 1.2 }
    glow.intensity = core.visible ? 26 : 0; glow.position.copy(core.position)
    if (stirred > 0) { stirred--; lamp.shadow.needsUpdate = true }
  }
  // where a node is in the window: [x, y] in 0..1, and how large a board unit is there, in window heights
  function project(id) {
    if (!seen) return null
    const n = NODES[id], [x, z] = place(n.x, n.y), v = corner.set(x, TOP, z).project(seen), at = [v.x / 2 + .5, .5 - v.y / 2], u = corner.set(x + 1, TOP, z).project(seen)
    return { x: at[0], y: at[1], unit: (u.x / 2 + .5 - at[0]) * seen.aspect }
  }
  const scape = { inside: 1, near: 1, sea: 0, forest: 0, field: 0, road: 0, dc: .18, pool: 0, fall: 0, under: 0, plant: 0, flare: 0, hiss: 0, pan: {} }
  const api = {
    scene, fov: 34, table: true, onFrame: null, onStep: null, update, project, set, walk, lift, throwDie, turn, collect, wait,
    // (whose turn it is; -1: nobody's)
    whose(who) { active = who },
    // lean in over a node, k: 0..1 how near; none: all of the board
    look(id, k = .55) { if (!id) { want.k = 0; return } const [x, z] = place(NODES[id].x, NODES[id].y); if (eye.k < .02) { eye.x = x; eye.z = z } Object.assign(want, { x, z, k: reduce ? 0 : k }) },
    // (the eye is still on its way somewhere)
    get still() { return !moves.length && Math.abs(eye.k - want.k) < .002 },
    interact() { return false }, state: () => ({ sitting: null }), hear: () => scape,
    dispose() {
      moves.length = 0; api.onFrame = api.onStep = null
      const geos = new Set(Object.values(kinds)); scene.traverse(o => { if (o.geometry) geos.add(o.geometry); if (o.isInstancedMesh) o.dispose() })
      for (const g of geos) g.dispose()
      for (const x of extra) x.dispose()
      lamp.shadow?.map?.dispose?.(); scene.clear()
    },
  }
  return api
}
