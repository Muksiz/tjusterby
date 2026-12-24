// Debug mode's part of the world (src/devtools/debug.js says what it is for; index.js builds it): the roads, routes and held-up
// marks (debugview.js), following a background car or a
// junction, the junctions' K ids on the map, the vehicles' ids when zoomed in, the traffic log (debuglog.js jamLog) and
// what the world's API gives main.js from it (debugStats, debugLog, debugReport, debugShot).
//
// ctx: scene, L (the land: L.net.graph, L.height), infra (infra.routes), vehicles (world/vehicles.js), overlay
// (world/overlay.js), camera, controls, el (the canvas), container (the overlay's parent), and
//   follow: { get(), start(o), stop() }  the camera's following
//   onMain(): whether the main board is on show (the old board's Lovisa has its own vehicles, not watched here)
//   meta(): the world's state for the log's meta (board, time, tod, season, winter)
//   fps(): the frame rate
//   render(): draws the view now (for debugShot)
import * as THREE from 'three/webgpu'
import { inViewZ } from './material.js'
import { debugView } from './debugview.js'
import { nameNodes, nearestNode, jamLog, exportLog } from '../devtools/debuglog.js'
import { REASONS, settleRows, tagText } from '../devtools/debug.js'

// debug mode, zoomed in (the camera within TAG_ZOOM of what it looks at): the ids of the vehicles within TAG_NEAR of it
// (over the diamond a held one wears: debugview.js)
const TAG_ZOOM = 170, TAG_NEAR = 130
const LIGHT_WORD = { g: 'grönt', y: 'gult', r: 'rött' }

export function debugMode(ctx) {
  const { scene, L, infra, vehicles, overlay, camera, controls, el, container, follow } = ctx
  const dbg = debugView(scene, L, infra, vehicles)
  // a stand-in for a background car being followed (it has no model of its own to follow: userData.car is the car,
  // moved to it each frame)
  const carProxy = new THREE.Object3D()
  carProxy.userData.kind = 'bil'; carProxy.visible = false
  scene.add(carProxy)
  // (and one for a junction followed: a click on its K label; userData.junction is the named junction, debuglog.js)
  const crossProxy = new THREE.Object3D()
  crossProxy.userData.kind = 'korsning'
  scene.add(crossProxy)
  let selInfo = null
  // the junction ids (src/devtools/debuglog.js nameNodes: K1…, by name, again when the network changes), labelled on the map, and
  // the traffic log kept while on (jamLog: fed twice a second, saved by main.js with world.debugLog())
  let named = [], nodeIds = new Map(), namedOf = null, logT = 0
  const tlog = jamLog()
  const junctionOf = (node, x, z) => (node && nodeIds.get(node)) ?? (x != null ? nearestNode(named, x, z) : null)
  const jName = n => n ? `${n.id} ${n.name}` : null
  function nameJunctions() {
    if (L.net.graph === namedOf) return
    for (const n of named) overlay.unlabel('dbg' + n.id)
    namedOf = L.net.graph
    named = nameNodes(L.net.graph.nodes, vehicles.lightsAt)
    nodeIds = new Map(named.map(n => [n.node, n]))
    if (dbg.on) for (const n of named) overlay.label('dbg' + n.id, n.id, n.x, n.z, 'dbgk')
  }
  // every route of the player's fleets, for the log: id, goal, the roads it takes, length
  function routeList() {
    const out = [], seen = new Set()
    const add = P => {
      if (!P?.len || seen.has(P)) return
      seen.add(P)
      const roads = []
      for (const id of P.ids ?? []) if (id && id !== roads.at(-1) && /^(r\d|e18|ramp|ring)/.test(id)) roads.push(id)
      if (P.routeId) out.push({ id: P.routeId, goal: P.goal ?? null, goalBack: P.goalBack ?? null, roads, len: Math.round(P.len) })
      if (P.hem) add(P.hem)
    }
    const walk = v => { if (v?.at && v.len != null) add(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk) }
    walk(infra.routes)
    return out
  }
  let tagT = 0, tagsOn = false
  function drawTags() {
    const tg = controls.target
    if (!dbg.on || !ctx.onMain() || camera.position.distanceTo(tg) > TAG_ZOOM) { if (tagsOn) { overlay.tags([]); tagsOn = false } return }
    const stuck = new Set(tlog.stuckNow().map(h => h.id)), out = []
    for (const i of vehicles.debugList(true)) {
      if (Math.abs(i.x - tg.x) > TAG_NEAR || Math.abs(i.z - tg.z) > TAG_NEAR || i.state === 'parked') continue
      out.push({ text: tagText(i), x: i.x, y: (i.y ?? L.height(i.x, i.z)) + (i.kind === 'bil' ? 9 : 10.5), z: i.z, cls: stuck.has(i.id) ? 'stuck' : i.why ? 'held' : '' })
    }
    overlay.tags(out); tagsOn = true
  }
  // a junction followed, for the readout (debug.js selLines) and the log: who waits there now (the log's last sample), its
  // lights if it has any
  function crossInfo(n) {
    if (!n) return null
    const ls = vehicles.lightState(n.node), others = n.roads.filter(r => r !== ls?.thru).join('/')
    const lights = ls && `${ls.thru} ${LIGHT_WORD[ls.main]} · ${others} ${LIGHT_WORD[ls.other]}${ls.held > .5 ? ` · allrött hålls (${Math.round(ls.held)} s)` : ''}${ls.want ? ` · kö ${Math.round(ls.want[0])}/${Math.round(ls.want[1])}` : ''}`
    return { cross: true, id: n.id, name: n.name, kind: n.kind, x: n.x, z: n.z, lights, held: tlog.heldAt(n.id) }
  }
  const logItem = i => ({ id: i.id, kind: i.kind, why: i.why, node: junctionOf(i.next, i.x, i.z)?.id ?? null, x: i.x, z: i.z, by: i.by ?? null })

  // (the background car whose middle is nearest the point on the screen, within 18 px)
  const _cp = new THREE.Vector3()
  function carNear(x, y) {
    const r = el.getBoundingClientRect()
    let best = null, bd = 18
    for (const c of vehicles.carsOn()) {
      _cp.set(c.x, c.y + 1, c.z).project(camera)
      if (!inViewZ(_cp.z, camera)) continue
      const d = Math.hypot(r.left + (_cp.x + 1) / 2 * r.width - x, r.top + (1 - _cp.y) / 2 * r.height - y)
      if (d < bd) { bd = d; best = c }
    }
    return best
  }
  // the junction whose K label (or middle) is near the screen point (x, y), or null; label: only by its label
  function junctionNear(x, y, label = false) {
    const r = el.getBoundingClientRect()
    let best = null, bd = label ? 16 : 22
    for (const n of named) for (const dy of label ? [18] : [18, 0]) {
      _cp.set(n.x, Math.max(0, L.height(n.x, n.z)) + dy, n.z).project(camera)
      if (!inViewZ(_cp.z, camera)) continue
      // (the label stands just above the point: its middle about 8 px higher)
      const d = Math.hypot(r.left + (_cp.x + 1) / 2 * r.width - x, r.top + (1 - _cp.y) / 2 * r.height - (dy ? 8 : 0) - y)
      if (d < bd) { bd = d; best = n }
    }
    return best
  }
  function followJunction(n) {
    crossProxy.userData.junction = n
    crossProxy.position.set(n.x, Math.max(0, L.height(n.x, n.z)), n.z)
    follow.start(crossProxy)
  }
  // (the stand-in where its car is; hidden once the car has left the road, so following it ends)
  function moveProxy() {
    const c = carProxy.userData.car
    carProxy.visible = !!(c && dbg.on && vehicles.debugInfo(carProxy))
    if (carProxy.visible) carProxy.position.set(c.x, c.y, c.z)
  }

  const api = {
    get on() { return dbg.on },
    // the background cars on the road, for Space and the arrows (index.js) to follow too: none unless on, on the main map
    cars: () => dbg.on && ctx.onMain() ? vehicles.carsOn() : [],
    // the car followed now (its stand-in's), or null
    get car() { return follow.get() === carProxy ? carProxy.userData.car : null },
    followCar(c) { carProxy.userData.car = c; moveProxy(); follow.start(carProxy) },
    // the junction the debug tools act on (main.js): the one followed, else the one nearest the middle of the view
    // (within 150), or null. { id (K), name, x, z, node }
    selected() {
      if (!dbg.on) return null
      const f = follow.get()
      if (f === crossProxy) return crossProxy.userData.junction
      nameJunctions()
      return nearestNode(named, controls.target.x, controls.target.z, 150)
    },
    // a click at (x, y) the map did not give to one of the player's vehicles: a junction's K label first, then a background
    // car, then (nothing else hit: hit is false) near a junction's middle, followed; true if it took the click
    click(x, y, hit) {
      if (!dbg.on || !ctx.onMain()) return false
      const j = junctionNear(x, y, true)
      if (j) { followJunction(j); return true }
      const c = carNear(x, y)
      if (c) { carProxy.userData.car = c; moveProxy(); follow.start(carProxy); return true }
      const j2 = !hit && junctionNear(x, y)
      if (j2) { followJunction(j2); return true }
      return false
    },
    // each frame (t: the clock, s): the followed vehicle's state, its way ahead, the marks, the ids, the log
    update(t, dt) {
      if (!dbg.on) return
      if (carProxy.userData.car) moveProxy()
      const f = follow.get()
      selInfo = f === crossProxy ? crossInfo(crossProxy.userData.junction) : f && ctx.onMain() ? vehicles.debugInfo(f) : null
      // (its reason as its queue's head has it: debug.js settle, from the log's last sample)
      if (selInfo?.why) { const h = tlog.heldNow.find(h => h.id === selInfo.id); if (h) selInfo = { ...selInfo, why: h.why, head: h.head ?? null, loop: !!h.loop } }
      dbg.update(dt, selInfo)
      // (zoomed in: every vehicle near what the camera looks at wears its id, red while held, magenta when stuck)
      if ((tagT += dt) >= .1) { tagT = 0; drawTags() }
      // the log, twice a second: who is held up where and why, and who drove through or took the way
      this.sample(t, dt)
    },
    // (the log alone, also from the dev tools' fast-forward, index.js debugStep)
    sample(t, dt) {
      if (!dbg.on || (logT += dt) < .5) return
      nameJunctions()
      tlog.sample(t, logT, vehicles.debugList().map(logItem))
      for (const [type, id, i] of vehicles.debugEvents()) tlog.note(t, type, { id, kind: i?.kind ?? null, why: i?.why ?? null, node: i ? junctionOf(i.next, i.x, i.z)?.id ?? null : null, x: i ? Math.round(i.x) : null, z: i ? Math.round(i.z) : null })
      logT = 0
    },
    // on or off (main.js setDebug): the collision boxes, the view, the log
    set(on) {
      vehicles.showBoxes(!!on); dbg.set(on); vehicles.debugLog(on)
      if (on && !dbg.logging) { dbg.logging = true; tlog.clear(); namedOf = null; nameJunctions() }
      if (!on) { dbg.logging = false; for (const n of named) overlay.unlabel('dbg' + n.id) }
      if (!on) {
        selInfo = null; carProxy.userData.car = null; carProxy.visible = false; overlay.tags([]); tagsOn = false
        const f = follow.get()
        if (f === carProxy || f === crossProxy) follow.stop()
      }
    },
    // a snapshot for debug mode's readout (debugLines): the frame rate, the background cars on the road, and each of the
    // player's fleets on the road and how many of them have stood or crawled for more than `held` s
    stats(held = 10) {
      const fleet = F => {
        const on = (F?.list ?? []).filter(v => v.obj?.visible && !v.parked)
        return { n: on.length, held: on.filter(v => (v.slow || 0) > held).length }
      }
      return {
        fps: ctx.fps(),
        backend: ctx.backend ?? null,
        cars: vehicles.cars.filter(c => c.on).length,
        fleets: { Tankbilar: fleet(vehicles.trucks), Bussar: fleet(vehicles.buses), Dumprar: fleet(vehicles.dumpers), Sopbilar: fleet(vehicles.sopbil) },
        // what the vehicles held up now are waiting for (reason code -> how many), and the one followed
        held: settleRows(vehicles.debugHeld()).reduce((a, h) => { a[h[3]] = (a[h[3]] || 0) + 1; return a }, {}),
        sel: selInfo?.cross ? selInfo : selInfo && { ...selInfo, way: undefined, next: undefined, junction: jName(junctionOf(selInfo.next, selInfo.state === 'moving' && !selInfo.why ? null : selInfo.x, selInfo.z)) },
        // the junctions with the most held near them since the log started, and how long it has run
        hot: tlog.hotspots(3).map(h => ({ ...h, name: named.find(n => n.id === h.node)?.name ?? '' })),
        span: tlog.span,
      }
    },
    // the traffic log as a file's contents (src/devtools/debuglog.js exportLog: readme, ids, hotspots, events, samples);
    // meta: anything to add to its meta (main.js: the game's state)
    // details: what the person saw, in their own words (main.js asks before saving)
    log(meta = {}, details = null) {
      nameJunctions()
      const vs = vehicles.debugList(true).map(i => ({ id: i.id, kind: i.kind, state: i.state, why: i.why ?? null, for: Math.round(i.wt || 0), route: i.route ?? null, goal: i.goal ?? null, junction: junctionOf(i.next, null)?.id ?? null, x: Math.round(i.x), z: Math.round(i.z), roads: i.roads }))
      const count = k => vs.filter(v => v.kind === k).length
      const followedAt = selInfo && !selInfo.cross ? junctionOf(selInfo.next, selInfo.x, selInfo.z) : null
      const followed = !selInfo ? null : selInfo.cross
        ? { junction: selInfo.id, name: selInfo.name, kind: selInfo.kind, lights: selInfo.lights ?? null, held: selInfo.held }
        : { id: selInfo.id, name: selInfo.name, why: selInfo.why ?? null, route: selInfo.route ?? null, goal: selInfo.goal ?? null, junction: jName(followedAt), x: Math.round(selInfo.x), z: Math.round(selInfo.z) }
      return exportLog(tlog, {
        meta: { saved: new Date().toISOString(), ...ctx.meta(), cars: count('bil'), tankers: count('lastbil'), buses: count('buss'), dumpers: count('dumper'), rubbish: count('sopbil'), ...meta },
        junctions: named, routes: routeList(), vehicles: vs, reasons: Object.fromEntries(Object.entries(REASONS).map(([k, [t]]) => [k, t])),
        details: details == null ? null : { text: details, followed, camera: controls.target.toArray().map(v => Math.round(v)) },
        // (only what is blocked goes in the file, and the junctions in focus: the one followed, or the one followed vehicle
        // is at, and the one the camera looks at)
        focus: [selInfo?.cross ? selInfo.id : followedAt?.id, nearestNode(named, controls.target.x, controls.target.z, 60)?.id].filter(Boolean),
      })
    },
    clear() { tlog.clear() },
    // (for scripts: the stress tests) every junction's numbers since the log started, with its name and kind, all the
    // events kept and the samples
    report() {
      nameJunctions()
      return { span: tlog.span, nodes: tlog.hotspots(Infinity).map(h => ({ ...h, name: named.find(n => n.id === h.node)?.name ?? '', kind: named.find(n => n.id === h.node)?.kind ?? '' })), events: tlog.events, samples: tlog.samples, junctions: named.map(n => ({ id: n.id, name: n.name, kind: n.kind, x: Math.round(n.x), z: Math.round(n.z) })) }
    },
    // a picture of the map as it is on screen, for the traffic log (main.js saves it beside the log): the view rendered
    // now, with the labels over it (HTML: the vehicles' ids and the junctions' K tags, the place names) drawn in, at most
    // maxW wide; a JPEG data URL
    shot(maxW = 1600) {
      const cv = el
      ctx.render()
      const k = Math.min(1, maxW / cv.width), out = document.createElement('canvas')
      out.width = Math.round(cv.width * k); out.height = Math.round(cv.height * k)
      const g = out.getContext('2d')
      g.drawImage(cv, 0, 0, out.width, out.height)
      const r = cv.getBoundingClientRect(), sx = out.width / r.width, sy = out.height / r.height
      const box = b => [(b.left - r.left) * sx, (b.top - r.top) * sy, b.width * sx, b.height * sy]
      const range = document.createRange()
      for (const el of container.querySelectorAll('.ovl .lb3')) {
        const cs = getComputedStyle(el), b = el.getBoundingClientRect()
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .1 || b.right < r.left || b.left > r.right || b.bottom < r.top || b.top > r.bottom) continue
        g.globalAlpha = +cs.opacity
        // (a tag's box: its background, rounded)
        if (!/rgba\(.*, 0\)|transparent/.test(cs.backgroundColor)) {
          const [x, y, w, h] = box(b)
          g.fillStyle = cs.backgroundColor; g.beginPath(); g.roundRect(x, y, w, h, 3 * sy); g.fill()
        }
        // each piece of text where the page put it, in its element's font and colour, with a soft halo like its shadow
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        for (let t = walk.nextNode(); t; t = walk.nextNode()) {
          if (!t.textContent.trim()) continue
          range.selectNodeContents(t)
          const tb = range.getBoundingClientRect(), ts = getComputedStyle(t.parentElement), [x, y, w, h] = box(tb)
          g.font = `${ts.fontStyle} ${ts.fontWeight} ${parseFloat(ts.fontSize) * sy}px ${ts.fontFamily}`
          g.textBaseline = 'middle'; g.textAlign = 'left'
          const sh = ts.textShadow.match(/rgba?\([^)]*\)/)
          g.shadowColor = sh ? sh[0] : 'transparent'; g.shadowBlur = sh ? 4 * sy : 0
          g.fillStyle = ts.color; g.fillText(t.textContent.trim(), x + (w - g.measureText(t.textContent.trim()).width) / 2, y + h / 2)
          g.shadowBlur = 0; g.shadowColor = 'transparent'
        }
        g.globalAlpha = 1
      }
      return out.toDataURL('image/jpeg', .85)
    },
  }
  return api
}
