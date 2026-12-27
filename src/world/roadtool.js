// The road tools, in the spirit of a city builder's: every road on the board is a segment of the road network
// (roadgraph.js), and these change the network live (no reload).
//
// Tools: 'straight' (click where the road starts, then where it ends: it is built at once, and the next one starts
// where it ended; right click or Escape stops), 'curve' (start, a point the curve bends towards, end), 'upgrade'
// (click or drag over segments: they become the road type chosen) and 'bulldoze' (click or drag over segments: they go).
// Ends snap to nodes and onto segments (a junction there), and the direction to 15° steps (hold Shift for none). A
// ghost of the road shows on the way, red with the reason when it can't be built.
//
// applyLive(B, act) does the change on a board (B: { L, infra, vehicles, terrain, scene }) and redraws what it touched.
import * as THREE from 'three/webgpu'
import { TYPES, planRoad, snapAt, applyAction, streetNet, segNear, RoadError, lenOf, dist, motorwayAt } from './roadgraph.js'
import { nodeShape } from './roadgeom.js'

// ---------- a change, live ----------
// the environment a road is planned in on board L: the ground, water, the railway, and what it can't run through
export function roadEnv(L) {
  const base = L.net.env
  return {
    ...base,
    blocked: (x, z, w) => {
      // (on or beside asphalt already there: a junction, not a site)
      if (L.roads.some(r => r.line.some(p => Math.abs(p[0] - x) < r.w / 2 + 3 && Math.hypot(p[0] - x, p[1] - z) < r.w / 2 + 3))) return null
      if (L.keepOut?.(x, z, w / 2) || L.nearSite?.(x, z, w / 2)) return 'Ett bygge är i vägen.'
      if (L.houses?.some(([hx, hz, r]) => Math.abs(hx - x) < r + w && Math.hypot(hx - x, hz - z) < r * .8 + w / 2)) return 'Ett hus är i vägen.'
      return null
    },
  }
}

// Do action act (roadgraph.js applyAction's, or a function N → change) on board B: the network changed, its streets and traffic graph again, the meshes of what it touched,
// the ground under a new road, trees cleared off it, and the traffic told. Returns what changed (roadgraph.js), or
// throws a RoadError.
export function applyLive(B, act) {
  const { L, infra, vehicles } = B, N = L.net.N
  const before = new Map(L.roads.map(r => [r.id, r.segs ?? []]))
  // (act may be a function of the network that changes it itself and says what it changed: the junction editor's,
  // junctionedit.js, moving a junction)
  const change = typeof act === 'function' ? act(N) : applyAction(N, act, roadEnv(L))
  // the streets and traffic graph again, into the same objects (everything holds on to L.net and L.roads)
  const keep = { N, shapes: L.net.shapes, env: L.net.env, roundabouts: L.net.roundabouts, base: L.net.base }
  const net = streetNet(N)
  for (const k of Object.keys(L.net)) if (!(k in keep)) delete L.net[k]
  Object.assign(L.net, net, keep)
  L.roads.length = 0
  L.roads.push(...net.roads)
  for (const nid of change.nodes ?? []) if (N.nodes[nid]) L.net.shapes[nid] = nodeShape(N, nid)
  for (const nid of Object.keys(L.net.shapes)) if (!N.nodes[nid]) delete L.net.shapes[nid]
  // the ground under a new or rebuilt road, and the trees on it
  const lines = [...(change.segs ?? []), ...(change.changed ?? [])].map(id => N.segs[id]).filter(Boolean)
  if (lines.length) { if (B.terrain) sinkGround(B.terrain.terrain, lines); clearTrees(B.scene, lines) }
  infra.refresh(change)
  // the streets whose segments changed: the traffic on them finds another way
  const gone = []
  for (const [id, segs] of before) {
    const now = L.roads.find(r => r.id === id)
    if (!now || segs.some(s => (change.removed ?? []).includes(s) || (change.changed ?? []).includes(s))) gone.push(id)
  }
  vehicles?.retraffic?.(gone)
  return change
}

// the terrain mesh lowered under the segments' asphalt (a little under it, as the map's own roads are carved in)
function sinkGround(mesh, segs) {
  const pos = mesh.geometry.attributes.position
  let moved = false
  for (const seg of segs) {
    const h = TYPES[seg.type].w / 2 + 1.2, P = seg.pts
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
    for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]) }
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i)
      if (x < x0 - h || x > x1 + h || z < z0 - h || z > z1 + h) continue
      let bd = Infinity, by = 0
      for (let k = 1; k < P.length; k++) {
        const a = P[k - 1], b = P[k], dx = b[0] - a[0], dz = b[1] - a[1], ll = dx * dx + dz * dz
        const u = ll ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / ll)) : 0
        const d = Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz)
        if (d < bd) { bd = d; by = a[2] + (b[2] - a[2]) * u }
      }
      if (bd > h) continue
      // (only where the road lies on the ground: under a bridge the ground stays)
      const y = pos.getY(i), top = by - .12
      if (y > top && y - by < 3) { pos.setY(i, top); moved = true }
    }
  }
  if (moved) { pos.needsUpdate = true; mesh.geometry.computeVertexNormals(); mesh.geometry.computeBoundingSphere() }
}
// the trees (instanced meshes marked userData.trees) standing on the segments: gone
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _zero = new THREE.Matrix4().makeScale(0, 0, 0)
function clearTrees(scene, segs) {
  scene.traverse(o => {
    if (!o.isInstancedMesh || !o.userData.trees) return
    let hit = false
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, _m); _p.setFromMatrixPosition(_m)
      if (segs.some(seg => near(seg.pts, _p.x, _p.z, TYPES[seg.type].w / 2 + 2.5))) { o.setMatrixAt(i, _zero); hit = true }
    }
    if (hit) o.instanceMatrix.needsUpdate = true
  })
}
const near = (P, x, z, r) => {
  for (let k = 1; k < P.length; k++) {
    const a = P[k - 1], b = P[k]
    if (Math.min(a[0], b[0]) - r > x || Math.max(a[0], b[0]) + r < x || Math.min(a[1], b[1]) - r > z || Math.max(a[1], b[1]) + r < z) continue
    const dx = b[0] - a[0], dz = b[1] - a[1], ll = dx * dx + dz * dz, u = ll ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / ll)) : 0
    if (Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz) < r) return true
  }
  return false
}

// ---------- snapping (pure: the tests use it) ----------
// a click at p, snapped: to a node or onto a segment within r, else free; from: the road's start, so a free end's
// direction snaps to 15° steps (unless free)
export function snapPoint(N, p, r, from = null, free = false) {
  const s = snapAt(N, p, r)
  if (s.node || s.seg || !from || free) return s
  const d = dist(from, p), a = Math.atan2(p[1] - from[1], p[0] - from[0]), step = Math.PI / 12, q = Math.round(a / step) * step
  if (Math.abs(a - q) > .07) return s
  const at = [from[0] + Math.cos(q) * d, from[1] + Math.sin(q) * d]
  return { at }
}

// ---------- the tool ----------
const COL = { ok: 0x8fd3ff, bad: 0xff3b2f, up: 0xffc531, del: 0xff3b2f, start: 0xffffff }
// ctx: { scene, camera, el, container, controls, ground(clientX, clientY) -> [x, z] | null, board: B (see applyLive),
//   apply(action): does it on the board, where a map does more than applyLive (optional) }
// on: { status(text, bad), change(state), act(action) (a change made: main.js saves it) }
export function createRoadTool(ctx, on = {}) {
  const { scene, camera, el, controls } = ctx, box = ctx.container ?? el, B = ctx.board, L = B.L
  let tool = 'straight', type = 'vag', start = null, via = null, hover = null, cursor = null, drag = null, shift = false

  const group = new THREE.Group()
  group.renderOrder = 10
  scene.add(group)
  const mat = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true, opacity: .55, toneMapped: false, side: THREE.DoubleSide, fog: false })
  const mats = Object.fromEntries(Object.entries(COL).map(([k, c]) => [k, mat(c)]))
  const clear = () => { for (const o of Array.from(group.children)) { o.geometry.dispose(); group.remove(o) } }
  const yAt = (x, z) => Math.max(L.height(x, z), .2)
  // a band w wide along points ([x, z] or [x, z, y]), just over the road or the ground
  const band = (P, w, m) => {
    if (P.length < 2) return
    const pos = [], idx = []
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1
      const nx = -dz / l * w / 2, nz = dx / l * w / 2, p = P[i], y = Math.max(p[2] ?? -Infinity, yAt(p[0], p[1])) + .35
      pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz)
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
    const o = new THREE.Mesh(g, m); o.renderOrder = 10; o.frustumCulled = false; group.add(o)
  }
  const dot = (p, r, m) => {
    const g = new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2)
    const o = new THREE.Mesh(g, m); o.position.set(p[0], yAt(p[0], p[1]) + .4, p[1]); o.renderOrder = 11; o.frustumCulled = false; group.add(o)
  }
  const say = (t, bad = false) => on.status?.(t, bad)
  // how near (map units) the pointer must be to snap or pick: a few pixels' worth at the camera's distance
  const reach = () => Math.max(2.5, camera.position.distanceTo(controls.target) * .012)
  const N = () => L.net.N
  const state = () => ({ tool, type, drawing: !!start, curve: tool === 'curve' })

  // the road being drawn: from start (through via) to the pointer
  function ghost() {
    if (!start || !cursor) return null
    const end = snapPoint(N(), cursor, reach(), start.at, shift)
    if (tool === 'curve' && !via) return { line: [start.at, end.at], guide: true }
    const P = planRoad(N(), type, start, end, tool === 'curve' ? via : null, roadEnv(L))
    return { ...P, end }
  }
  function redraw() {
    clear()
    const w = TYPES[type].w
    if (tool === 'straight' || tool === 'curve') {
      if (!start && cursor) {
        if (type === 'ramp') { const m = motorwayAt(N(), cursor, TYPES.motorvag.w / 2 + reach()); dot(m ? m.at : cursor, w / 2 + .4, m ? mats.start : mats.bad) }
        else { const s = snapAt(N(), cursor, reach()); dot(s.at, w / 2 + .4, s.node || s.seg ? mats.start : mats.ok) }
      }
      if (start) {
        dot(start.at, w / 2 + .4, mats.start)
        const g = ghost()
        if (g?.guide) band(g.line, .6, mats.ok)
        else if (g) {
          band(g.line, w, g.error ? mats.bad : mats.ok)
          if (via) band([start.at, via, g.end.at], .4, mats.start)
          if (dist(start.at, g.end.at) > 2) say(g.error ?? `${TYPES[type].name}, ${Math.round(lenOf(g.line))} m. Klicka för att bygga.`, !!g.error)
        }
      }
    } else if (hover) {
      const seg = N().segs[hover]
      if (seg) band(seg.pts, TYPES[seg.type].w + .8, tool === 'bulldoze' ? mats.del : mats.up)
    }
    on.change?.(state())
  }

  function act(a) {
    try {
      const change = ctx.apply ? ctx.apply(a) : applyLive(B, a)
      on.act?.(a)
      return change
    } catch (e) {
      if (e instanceof RoadError) { say(e.message, true); return null }
      throw e
    }
  }
  function click(p) {
    if (tool === 'straight' || tool === 'curve') {
      if (!start && type === 'ramp') {
        // a ramp starts on the motorway: anywhere on its asphalt picks the point on its middle line
        const m = motorwayAt(N(), p, TYPES.motorvag.w / 2 + reach())
        if (!m) return say('En ramp börjar på motorvägen: klicka på motorvägen.', true)
        start = { seg: m.seg.id, at: m.at }; via = null
        say('Dra rampen snett längs med motorvägen: åt trafikens håll blir den en avfart, mot den en påfart.')
        return redraw()
      }
      if (!start) { start = snapAt(N(), p, reach()); via = null; say(tool === 'curve' ? 'Klicka dit kurvan ska böja sig.' : 'Klicka där vägen ska sluta.'); return redraw() }
      if (tool === 'curve' && !via) { via = [p[0], p[1]]; say('Klicka där vägen ska sluta.'); return redraw() }
      const end = snapPoint(N(), p, reach(), start.at, shift)
      const r = act({ op: 'build', type, a: round(start.at), b: round(end.at), ...(via && { via: round(via) }) })
      if (r) {
        // the next road starts where this one ended (at its node)
        const at = end.at, n = Object.values(N().nodes).find(nd => Math.hypot(nd.x - at[0], nd.z - at[1]) < .7)
        // (a ramp: the next starts on the motorway again)
        start = n && type !== 'ramp' ? { node: n.id, at: [n.x, n.z] } : null
        via = null
        say(type === 'ramp' ? 'Ramp byggd. Klicka på motorvägen för att bygga en till.' : `${TYPES[type].name} byggd. Fortsätt, eller högerklicka för att sluta.`)
      }
      return redraw()
    }
    const hit = segNear(N(), p, reach() + 2)
    if (!hit) return say('Klicka på en väg.')
    applyTo(hit.seg.id)
    redraw()
  }
  // upgrade or bulldoze one segment (by a point on its middle, as it is saved)
  function applyTo(sid) {
    const seg = N().segs[sid]
    if (!seg) return
    const P = seg.pts, mid = P[Math.floor(P.length / 2)]
    const at = round(P.length > 2 ? mid : [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2])
    if (tool === 'upgrade') { if (seg.type !== type && act({ op: 'upgrade', at, type })) say(`Ombyggd till ${TYPES[type].name.toLowerCase()}.`) }
    else if (act({ op: 'bulldoze', at })) say(seg.keep ? 'Vägen är riven. Bussarna och lastbilarna som körde här försvinner på den sträckan.' : 'Vägen är riven.')
    hover = null
  }
  const round = p => [+p[0].toFixed(2), +p[1].toFixed(2)]

  // ---------- pointer ----------
  let down = null
  function onDown(e) {
    if (e.target !== el) return
    if (e.button === 2) { if (start) { start = null; via = null; say('Avbrutet.'); redraw() } return }
    if (e.button !== 0) return
    down = { x: e.clientX, y: e.clientY, t: performance.now() }
    // upgrade and bulldoze: a drag goes over segment after segment (the map stays still)
    if (tool === 'upgrade' || tool === 'bulldoze') {
      const p = ctx.ground(e.clientX, e.clientY), hit = p && segNear(N(), p, reach() + 2)
      if (hit) { drag = new Set(); controls.enabled = false; e.stopPropagation(); e.preventDefault() }
    }
  }
  function onMove(e) {
    shift = e.shiftKey
    if (drag && !(e.buttons & 1)) onCancel()
    const p = ctx.ground(e.clientX, e.clientY)
    cursor = p
    if (tool === 'upgrade' || tool === 'bulldoze') {
      const hit = p && segNear(N(), p, reach() + 2)
      hover = hit?.seg.id ?? null
      if (drag && hover && !drag.has(hover)) { drag.add(hover); applyTo(hover) }
    }
    redraw()
  }
  function onUp(e) {
    if (drag) {
      const d = drag
      drag = null; controls.enabled = true
      if (d.size) { down = null; return }
    }
    if (!down || e.button !== 0 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 700) { down = null; return }
    down = null
    const p = ctx.ground(e.clientX, e.clientY)
    if (p) click(p)
  }
  // (the pointer taken away mid-drag, or let go of outside: nothing more is torn down or rebuilt)
  function onCancel() { down = null; shift = false; if (drag) { drag = null; controls.enabled = true } }
  const onMenu = e => { if (e.target === el) e.preventDefault() }
  function onKey(e) {
    shift = e.shiftKey
    if (e.key === 'Escape' && start) { start = null; via = null; say('Avbrutet.'); redraw(); e.stopPropagation() }
  }
  box.addEventListener('pointerdown', onDown, true)
  addEventListener('pointermove', onMove)
  addEventListener('pointerup', onUp)
  addEventListener('pointercancel', onCancel)
  addEventListener('blur', onCancel)
  box.addEventListener('contextmenu', onMenu, true)
  addEventListener('keydown', onKey, true)
  addEventListener('keyup', onKey, true)

  const api = {
    state,
    setTool(t) { tool = t; start = null; via = null; hover = null; say(HELP[t]); redraw() },
    setType(t) { if (TYPES[t]) { type = t; redraw() } },
    dispose() {
      clear(); scene.remove(group)
      for (const m of Object.values(mats)) m.dispose()
      box.removeEventListener('pointerdown', onDown, true)
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerup', onUp)
      removeEventListener('pointercancel', onCancel)
      removeEventListener('blur', onCancel)
      box.removeEventListener('contextmenu', onMenu, true)
      removeEventListener('keydown', onKey, true)
      removeEventListener('keyup', onKey, true)
      controls.enabled = true
    },
  }
  redraw()
  say(HELP[tool])
  return api
}
const HELP = {
  straight: 'Klicka där vägen ska börja och där den ska sluta. Fäst den mot en väg för att göra en korsning.',
  curve: 'Klicka där vägen ska börja, dit kurvan ska böja sig, och där den ska sluta.',
  upgrade: 'Klicka på en väg, eller dra över flera, för att bygga om dem till vägtypen du valt.',
  bulldoze: 'Klicka på en väg, eller dra över flera, för att riva dem.',
}
