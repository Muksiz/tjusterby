// Traffic lights at the map's big junctions (M.lights: [through road, other road] pairs, each the junction where the two
// meet). A post at every way in, on the right at the stop line (light.stop), its head towards the traffic, and one cycle
// for the junction in two phases: the through road (phase 0, both ways), then the other road (phase 1), each green,
// amber, then red all round for a moment. vehicles.js keeps the cars, the trucks and the buses to them (stop).
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'
import { part, merge, box, MAT } from './kit.js'
import { clamp } from './geo.js'
import { BOX } from './traffic.js'
import { CYCLE, phaseState, newSignal, stepSignal, approachLoad, skipSide, skippedState, RIVAL_R, markGreen, greenStep, toldStop, mainStreets } from './signal.js'

// the stop line: where the cars stop (traffic.js BOX: where a route comes into the junction; a waiting car's front is
// .8 short of it), each light's stop; the posts stand POST_AHEAD further in, a little ahead of a waiting car's front, so
// it plainly waits before its light
const POST_AHEAD = 2.8
// lights on the same through road closer than this share a cycle
const SYNC_R = 90
// how far back along each way in the queue is counted (the actuated green, signal.js), in pieces of WAY_STEP
const WAY_BACK = 60, WAY_STEP = 10
const LAMP = [0xff3b2f, 0xffb21e, 0x3fdc5a] // red, amber, green, top to bottom

export function buildLights(L, root) {
  const G = L.net.graph, list = []
  if (!G) return { list, update() {}, at: () => null, state: () => 'g', stop: () => false, onPath: () => [] }
  const width = id => L.roads.find(r => r.id === id)?.w ?? 5
  // the point at s along graph road R, and its direction there (towards rising s)
  const atS = (R, s) => {
    s = clamp(s, 0, R.len)
    let i = 0
    while (i < R.s.length - 2 && R.s[i + 1] < s) i++
    const a = R.line[i], b = R.line[i + 1], u = clamp((s - R.s[i]) / ((R.s[i + 1] - R.s[i]) || 1), 0, 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return { i, x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l }
  }
  // every post on the map: { x, y, z, yaw, light, ph }, drawn together at the end (postMeshes: litM, darkM)
  const posts = [], ZERO = new THREE.Matrix4().makeScale(0, 0, 0)
  let litM = [], darkM = null, lampsDirty = false
  const lampGeo = new THREE.CylinderGeometry(.2, .2, .12, 12).rotateZ(Math.PI / 2)
  let k = 0
  for (const [thru, other] of L.map.lights ?? []) {
    const node = G.nodes.find(n => !n.ring && n.m.some(m => m.id === thru) && n.m.some(m => m.id === other))
    if (!node) continue
    const stop = node.m.some(m => G.roads[m.id]?.kind === 'e18') ? BOX.e18 : BOX.road
    // (the streets on the through phase: the through street, and the one straight on from it where it ends here)
    const arms = node.m.flatMap(m => (m.end === null ? [1, -1] : m.end === 0 ? [-1] : [1]).map(dir => { const q = atS(G.roads[m.id], m.s - dir * 12); return { id: m.id, a: Math.atan2(q.z - node.p[1], q.x - node.p[0]) } }))
    const main = mainStreets(arms, thru)
    const light = { node, x: node.p[0], z: node.p[1], thru, main, phaseOf: id => main.has(id) ? 0 : 1, stop, sig: newSignal((k++ * 7.3) % CYCLE), posts: [[], []], lit: [null, null], ways: [[], []], asked: [0, 0], own: [0, 0], skip: false, g0: false }
    list.push(light)
    // every way in: along each member road towards the node (both ways along a road that runs through it)
    for (const m of node.m) {
      const R = G.roads[m.id]
      for (const dir of m.end === null ? [1, -1] : m.end === 0 ? [-1] : [1]) {
        // dir 1: coming along rising s, towards the node at m.s
        // On raised junctions put the post on the approach slab just outside
        // the rounded mouth. Queue measurements still use the stop line.
        const shape = L.net.shapes?.[node.nid]
        const raised = shape && shape.y - L.height(light.x, light.z) > 1.4
        const approach = stop - POST_AHEAD
        const seg = R.line[atS(R, m.s - dir * approach).i].seg
        const back = raised ? Math.max(approach, (shape.trims[seg] ?? 0) + .6) : approach
        const p = atS(R, m.s - dir * back)
        if (Math.hypot(p.x - light.x, p.z - light.z) < stop * .6) continue // (a road too short to stand on)
        const tx = p.dx * dir, tz = p.dz * dir, off = width(m.id) / 2 + (raised ? .36 : 1.1)
        // on the right of the traffic coming in (right of travel: (-tz, tx)), facing it
        const x = p.x - tz * off, z = p.z + tx * off, yaw = Math.atan2(tz, -tx)
        const y = raised ? Math.max(L.height(x, z), L.net.surfaceY(m.id, p.x, p.z) - .2) : L.height(x, z)
        const ph = light.phaseOf(m.id)
        posts.push({ x, y, z, yaw, light, ph })
        // the way in, back along the road from the stop line, for counting the queue on it
        const way = []
        for (let b = 0; b < WAY_BACK && (dir > 0 ? m.s - stop - b > 0 : m.s + stop + b < R.len); b += WAY_STEP) {
          const q = atS(R, m.s - dir * (stop + b))
          way.push({ x: q.x, z: q.z, tx: q.dx * dir, tz: q.dz * dir, len: WAY_STEP })
        }
        light.ways[ph].push(way)
      }
    }
  }
  postMeshes(posts, lampGeo, root)
  // lights close together on the same through road (in Borgå, the three on r0 where r9, r7 and r3 meet it) run as one, on
  // one clock: the through road green at all of them at once, so a queue let go at one isn't stopped at the next, and the
  // all-red waits for every box in the group to clear
  const sigs = []
  for (const light of list) {
    const near = list.find(o => o !== light && o.sig !== light.sig && o.thru === light.thru && sigs.includes(o.sig) && Math.hypot(o.x - light.x, o.z - light.z) < SYNC_R)
    if (near) { light.sig = near.sig; near.group.push(light); light.group = near.group } else { sigs.push(light.sig); light.group = [light] }
  }
  // the state of a phase now: 'g', 'y' or 'r' (signal.js)
  // (at a light of a group that skips its other road this cycle, signal.js skipSide: its through road stays green)
  const state = (light, ph) => light.skip ? skippedState(ph) : phaseState(light.sig.tau, ph)
  const byNode = new Map(list.map(l => [l.node, l]))
  // a vehicle near enough one of light l's ways in to count for its queue: within its ways in, WAY_BACK and a piece back
  // from its box and a lane to the side, and a little
  const near = (l, v) => { const r = l.stop + WAY_BACK + WAY_STEP + 8; return Math.abs(v.x - l.x) < r && Math.abs(v.z - l.z) < r }
  // a group's box round all its lights' squares (near's bounds), on its first light: made once, again if the group changes
  function groupBox(light) {
    const grp = light.group
    if (light.nbox && light.nboxOf === grp && light.nboxN === grp.length) return light.nbox
    const b = [Infinity, Infinity, -Infinity, -Infinity]
    for (const l of grp) {
      const r = l.stop + WAY_BACK + WAY_STEP + 8
      b[0] = Math.min(b[0], l.x - r); b[1] = Math.min(b[1], l.z - r); b[2] = Math.max(b[2], l.x + r); b[3] = Math.max(b[3], l.z + r)
    }
    light.nbox = b; light.nboxOf = grp; light.nboxN = grp.length
    return b
  }
  // the ways in of a group's green phase g ({ way, x, z, stop }, its lights in order; on phase 1 not a light that skips
  // it), kept per phase and pattern of skips: the same each frame until one changes (the green's controller, ctl, keeps
  // indices into it, not the list)
  function greenWays(light, g) {
    const grp = light.group
    let key = g
    if (g) for (let k = 0; k < grp.length; k++) if (grp[k].skip) key += 2 << k
    if (light.gwaysOf !== grp || light.gwaysN !== grp.length) { light.gways = new Map(); light.gwaysOf = grp; light.gwaysN = grp.length }
    let ways = light.gways.get(key)
    if (!ways) {
      ways = grp.flatMap(l => g && l.skip ? [] : l.ways[g].map(way => ({ way, x: l.x, z: l.z, stop: l.stop })))
      light.gways.set(key, ways)
    }
    return ways
  }

  // The posts, all the map's in five meshes (one draw each, where 39 posts as a housing and three lamps each were 156):
  // the housings, one instanced mesh; each colour's lit lamps, one each; and all the dark lamps, one. A lamp is in the lit
  // or the dark one, its matrix zero in the other (as the cars' lamps: vehicles.js), moved only when its phase changes.
  // (frustumCulled off: they stand all over the map, their matrices moving between meshes; dynamic: the flood leaves them)
  function postMeshes(posts, lampGeo, root) {
    const n = Math.max(1, posts.length), geo = merge([
      part(box(.25, 4.2, .25), 0x6f7478), part(box(.4, 1.6, .7), 0x1f2224, { y: 3.6 }), part(box(.06, 1.8, .9), 0x111314, { x: -.22, y: 3.5 }),
    ])
    const housing = new THREE.InstancedMesh(geo, MAT.vc, n)
    housing.castShadow = housing.receiveShadow = true
    litM = LAMP.map(c => new THREE.InstancedMesh(lampGeo, standardMat({ color: 0x2a2a2a, emissive: c, emissiveIntensity: 2.4, roughness: .4 }), n))
    darkM = new THREE.InstancedMesh(lampGeo, standardMat({ color: 0x2a2a2a, roughness: .4 }), n * 3)
    const o = new THREE.Object3D(), lampAt = new THREE.Matrix4()
    posts.forEach((p, k) => {
      o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.yaw, 0); o.updateMatrix()
      housing.setMatrixAt(k, o.matrix)
      p.k = k
      p.m = [0, 1, 2].map(i => o.matrix.clone().multiply(lampAt.makeTranslation(.24, 4.85 - i * .5, 0)))
      for (let i = 0; i < 3; i++) { litM[i].setMatrixAt(k, ZERO); darkM.setMatrixAt(k * 3 + i, p.m[i]) }
      p.light.posts[p.ph].push(p)
    })
    for (const m of [housing, ...litM, darkM]) {
      m.count = m === darkM ? posts.length * 3 : posts.length
      m.frustumCulled = false; m.userData.dynamic = true
      m.instanceMatrix.needsUpdate = true
      root.add(m)
    }
  }
  // post p's lamps: lamp `lit` lit (0 red, 1 amber, 2 green), the others dark (-1: all dark)
  function showLamp(p, lit) {
    for (let i = 0; i < 3; i++) {
      litM[i].setMatrixAt(p.k, i === lit ? p.m[i] : ZERO)
      darkM.setMatrixAt(p.k * 3 + i, i === lit ? ZERO : p.m[i])
    }
    lampsDirty = true
  }
  function lampsDone() {
    if (!lampsDirty) return
    for (const m of litM) m.instanceMatrix.needsUpdate = true
    darkM.instanceMatrix.needsUpdate = true
    lampsDirty = false
  }

  return {
    list,
    // (by the node itself, or one at the same spot: the traffic graph is built again when the roads change)
    at: node => node ? byNode.get(node) ?? list.find(l => Math.hypot(l.x - node.p[0], l.z - node.p[1]) < .5) ?? null : null,
    state: (light, ph) => state(light, ph),
    // must something d short of its stop line stop there? On red, and on amber if it is far enough off to stop
    // (each asking counts towards that phase's queue this frame, light.asked: so anyone waiting at a red light, on a way in
    // the counted pieces miss, still gets its green)
    // who: the car, truck or bus asking: at green, one told to stop there (signal.js greenStep: it came up too late for
    // this green) takes it as amber. Not at a light that skips its other road: its through road's green is not a phase's
    stop(light, ph, d, who) {
      const s = state(light, ph)
      if (d < 40) { light.group[0].asked[ph]++; light.own[ph]++ }
      if (s === 'g' && who && !light.skip && toldStop(light.group[0].ctl, ph, who)) return d > 7
      return s === 'r' || (s === 'y' && d > 7)
    },
    // the lights a route (infra.js: a Path with ids, the road at each point) passes, each { light, s, phase(dir) }:
    // where it is closest to the junction's middle, and which phase it comes in on, driven either way. Cached on the path
    onPath(P) {
      if (P.lightsOn) return P.lightsOn
      const out = []
      for (const light of list) {
        let i = 0
        while (i < P.n) {
          if (Math.hypot(P.x[i] - light.x, P.z[i] - light.z) > 4) { i++; continue }
          let best = i
          while (i < P.n && Math.hypot(P.x[i] - light.x, P.z[i] - light.z) <= 4) { if (Math.hypot(P.x[i] - light.x, P.z[i] - light.z) < Math.hypot(P.x[best] - light.x, P.z[best] - light.z)) best = i; i++ }
          const s = P.s[best], ids = P.ids ?? P.rid
          out.push({ light, s, phase: dir => light.phaseOf(ids?.[P.index(clamp(s - dir * 14, 0, P.len))]) })
        }
      }
      return (P.lightsOn = out)
    },
    // on by dt; busy(light): is anyone in its junction box (the all-red waits for it to clear: signal.js); vs0: the
    // vehicles on the map ({ x, z, hx, hz, w }), for the queues on each phase's ways in (a group's summed: one clock)
    update(dt, busy, vs0) {
      // (each group's vehicles: only those near enough one of its lights to be on a way in, the rest left out before
      // counting; in the same order. near(l, v): within its ways in, WAY_BACK and a piece back from its box and a lane
      // to the side, and a little)
      // (each group's list kept on its first light and refilled in place, a box round all its lights' squares tried
      // before them: nothing made each frame)
      if (vs0) for (const light of list) if (light.group[0] === light) {
        const out = light.nearVs ??= [], b = groupBox(light), grp = light.group
        out.length = 0
        for (let i = 0; i < vs0.length; i++) {
          const v = vs0[i]
          if (v.x <= b[0] || v.x >= b[2] || v.z <= b[1] || v.z >= b[3]) continue
          for (let k = 0; k < grp.length; k++) if (near(grp[k], v)) { out.push(v); break }
        }
      }
      for (const light of list) if (light.group[0] === light) {
        const vs = vs0 && light.nearVs
        // (a phase's queue: summed over the group's lights; not a light that skips the phase: its queue there waits for
        // the next cycle, and holding the others' green for it would only keep it, and the through road at the rest,
        // waiting longer)
        const want = vs ? [0, 1].map(ph => Math.max(light.asked[ph], light.group.reduce((n, l) => ph && l.skip ? n : n + l.ways[ph].reduce((k, w) => k + approachLoad(w, vs), 0), 0))) : undefined
        // (the green phase: the last-car rule, signal.js. Its want is how many of those let go are still to go)
        const g = phaseState(light.sig.tau, 0) === 'g' ? 0 : phaseState(light.sig.tau, 1) === 'g' ? 1 : -1
        if (g < 0) light.ctl = null
        else if (vs) {
          const ways = greenWays(light, g)
          if (light.ctl?.ph !== g) light.ctl = markGreen(g, ways, vs)
          want[g] = greenStep(light.ctl, ways, vs, want[1 - g])
        }
        light.asked[0] = light.asked[1] = 0
        light.want = want
        stepSignal(light.sig, dt, !!busy && light.group.some(busy), want)
      }
      // (each light of a group: its own other road empty as the through road's green ends, it skips that phase)
      // (side: the queue on a light's own other road; the rival's, a light of the group closer than RIVAL_R: signal.js)
      const side = l => Math.max(l.own[1], vs0 ? l.ways[1].reduce((k, w) => k + approachLoad(w, l.group[0].nearVs), 0) : 1)
      for (const light of list) {
        const g0 = phaseState(light.sig.tau, 0) === 'g'
        if (light.group.length > 1 && light.g0 && !g0) {
          const rival = Math.max(0, ...light.group.filter(o => o !== light && Math.hypot(o.x - light.x, o.z - light.z) < RIVAL_R).map(side))
          light.skip = skipSide(light.skip, light.g0, g0, side(light), rival)
        } else if (light.group.length > 1) light.skip = skipSide(light.skip, light.g0, g0, 1)
        light.g0 = g0
      }
      for (const light of list) light.own[0] = light.own[1] = 0
      // (each phase's lamp lit: red, amber or green; its posts' lamps moved between the lit and the dark meshes when it
      // changes)
      for (const light of list) for (let ph = 0; ph < 2; ph++) {
        const s = state(light, ph), lit = s === 'r' ? 0 : s === 'y' ? 1 : s === 'g' ? 2 : -1
        if (light.lit[ph] === lit) continue
        light.lit[ph] = lit
        for (const p of light.posts[ph]) showLamp(p, lit)
      }
      lampsDone()
    },
  }
}
