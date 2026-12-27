// The map editor's mouse (the junction editor's Vägar and Hus modes, developer mode): what is under the pointer
// shown, held and dragged, a ghost of the change drawn while it moves, and the change handed over where it is let go.
// The changes themselves are mapedit.js's; index.js applies them live (mapEdit*).
//
// - Vägar: a junction or a road's end (a node) dragged moves it, its roads bent along; a junction's kerb curve
//   (its handle in the curve's middle) pulled out or in makes the corner rounder or tighter; a point on a road
//   (Shift+click, or Lägg till punkt, puts one there) dragged shapes the road between the points either side;
//   anywhere else on a road, its sides too, bends it there. A road's two sides are drawn from its middle at its
//   width, so they move together, parallel.
//   The orange handle out from a road's end, dragged round it, turns the road there: its angle to what it meets.
// - Hus: a building dragged moves it; the wheel or Q/E while holding or over it turns it, Shift+wheel or +/- makes it bigger
//   or smaller; Delete takes it away. A click chooses it: the keys and the panel's buttons (adjust) then change that one.
// - Nytt hus: the footprint of the kind chosen follows the pointer, turned and sized the same way; a click puts it there.
// - Vägar takes the small roads too (lanes.js), where no road is under the pointer: their ends pulled to join another
//   road, or anywhere along them.
// - Höjd: a road or a junction pulled up or down on the screen is raised or lowered.
// - Ta bort: a click on a road, or a small road, takes it away.
// - Ny väg: click after click a new road's points, a curve through them; a click on a road, a double click, Enter or
//   Klar builds it, Backspace takes the last point off, Escape stops. The view still pans by dragging. A ramp the same
//   way, from the motorway or to it.
// - Vägtyp: a click on a road, or a small road, makes it the kind chosen.
// - Märk: a click puts a mark, a drag draws one (the map check's, src/devtools/mapcheck.js): onMark(points).
// A press on nothing to edit is left to the camera, so the map still pans and turns as usual.
import * as THREE from 'three/webgpu'
import { moveNode } from './junctiontune.js'
import { bendSeg, bendLane, reachIn, turnEnd } from './mapedit.js'
import { band } from './mapmarks.js'

// a line moved sideways by h (left of its way for h > 0)
const offset = (P, h) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * h, p[1] + dx / l * h] })

const TURN = Math.PI / 12, SIZE = 1.1
// (Höjd: units a pixel; Märk: how far the pointer goes for a drag to be a line, and between its points)
const LIFT_PX = .04, SKETCH = 3, SKETCH_STEP = 2

// ctx: { el (the canvas), controls, scene, ground(cx, cy) → [x, z] or null, yAt(x, z), pick(p, mode) → target or null,
// drop(target, to, a) (to: [x, z] or null for taken away; a: the house's turn), net() → N, half(seg) → its half width,
// lift(dy, target) (how far a road is being raised, or null), onMark(points),
// plan(kind, points, reach) → { line, w, error } (a new road as it would be), build(kind, points, reach) → null or why not,
// meets(p, reach, kind, first) (whether a road is there, that a road begun at first ends on), reach() (how near a click snaps),
// onDraw({ n (points so far), error, built }),
// marks(p) → { points, corners, angles } (the handles near p: [x, z] each, an angle's { end, at }), addPoint(p) → whether one was put there }
export function createMapDrag(ctx) {
  let kind = 'asfalt', pts = [], press = null
  let chosen = null, fresh = { kind: null, w: 6, d: 5, a: 0, s: 1 }, over = null
  let mode = null, hover = null, drag = null, moved = false, adding = false, marked = null
  const mat = new THREE.LineBasicMaterial({ color: 0xff2bd6, depthTest: false, transparent: true })
  const hot = new THREE.LineBasicMaterial({ color: 0xffe14d, depthTest: false, transparent: true })
  const cyan = new THREE.LineBasicMaterial({ color: 0x38e0ff, depthTest: false, transparent: true })
  const orange = new THREE.LineBasicMaterial({ color: 0xff9a2e, depthTest: false, transparent: true })
  const red = new THREE.MeshBasicMaterial({ color: 0xff3b2f, depthTest: false, transparent: true, opacity: .55, side: THREE.DoubleSide })
  const pink = new THREE.MeshBasicMaterial({ color: 0xff2bd6, depthTest: false, transparent: true, side: THREE.DoubleSide })
  const group = new THREE.Group(), marks = new THREE.Group()
  ctx.scene.add(marks)
  group.renderOrder = 999
  ctx.scene.add(group)
  const clear = () => { while (group.children.length) { const c = group.children[0]; c.geometry.dispose(); group.remove(c) } }
  const line = (P, m = mat, loop = false) => {
    // (closed by its first point again: the WebGPU renderer draws no LineLoop)
    const Q = loop ? [...P, P[0]] : P
    const g = new THREE.BufferGeometry().setFromPoints(Q.map(p => new THREE.Vector3(p[0], ctx.yAt(p[0], p[1]) + .6, p[1])))
    const l = new THREE.Line(g, m)
    l.renderOrder = 999
    group.add(l)
  }
  // a road's two sides (its middle line P, at seg's width)
  const sides = (P, seg) => { const h = ctx.half(seg); line(offset(P, h)); line(offset(P, -h)) }
  // the handles near p: the points on the roads (yellow) and the junctions' kerb curves (cyan), drawn into marks
  function showMarks(p) {
    if (marked && p && Math.hypot(p[0] - marked[0], p[1] - marked[1]) < 3) return
    marked = p
    while (marks.children.length) { const c = marks.children[0]; c.geometry.dispose(); marks.remove(c) }
    if (!p || mode !== 'roads') return
    const m = ctx.marks(p), into = group
    for (const q of m.points) { ring(q, 1.2, hot); marks.add(into.children.at(-1)) }
    for (const q of m.corners) { ring(q, 1, cyan); marks.add(into.children.at(-1)) }
    for (const q of m.angles ?? []) { line([q.end, q.at], orange); marks.add(into.children.at(-1)); ring(q.at, .8, orange); marks.add(into.children.at(-1)) }
  }
  const ring = (c, r, m) => line(Array.from({ length: 24 }, (_, i) => [c[0] + Math.cos(i / 24 * Math.PI * 2) * r, c[1] + Math.sin(i / 24 * Math.PI * 2) * r]), m, true)
  const box = (c, w, d, a, m) => {
    const cs = Math.cos(a), sn = Math.sin(a)
    // (as scenery.js turns a house: x + du·c + dv·s, z − du·s + dv·c)
    line([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [c[0] + u * w / 2 * cs + v * d / 2 * sn, c[1] - u * w / 2 * sn + v * d / 2 * cs]), m, true)
  }
  // which way a building faces: a short line out from its front
  const front = (c, d, a, m) => { const n = Math.sin(a), k = Math.cos(a); line([[c[0] + n * d / 2, c[1] + k * d / 2], [c[0] + n * (d / 2 + 2), c[1] + k * (d / 2 + 2)]], m) }
  // the building chosen, drawn all the while
  const chosenBox = () => { if (chosen) { box(chosen.at, chosen.w + .6, chosen.d + .6, chosen.a0, hot); front(chosen.at, chosen.d, chosen.a0, hot) } }
  function choose(t) { chosen = t; clear(); chosenBox(); ctx.onChoose?.(t) }
  function drawFresh() { clear(); if (over && fresh.kind) { box(over, fresh.w * fresh.s, fresh.d * fresh.s, fresh.a, mat); front(over, fresh.d * fresh.s, fresh.a, mat) } }
  // the target as it would be with the pointer at `to`: its roads' new lines, or the house's footprint
  function ghost(t, to, a) {
    clear()
    if (!drag) chosenBox()
    if (!t) return
    const dx = to[0] - t.at[0], dz = to[1] - t.at[1], N = ctx.net()
    if (t.kind === 'node') {
      const segs = Object.values(N.segs).filter(s => s.a === t.nid || s.b === t.nid)
      const copy = { nodes: { [t.nid]: { ...N.nodes[t.nid] } }, segs: Object.fromEntries(segs.map(s => [s.id, { ...s, pts: s.pts.map(p => [...p]) }])) }
      moveNode(copy, copy.nodes[t.nid], dx, dz)
      for (const s of Object.values(copy.segs)) sides(s.pts.map(p => [p[0], p[1]]), s)
      ring(to, 2.5, hot)
    } else if (t.kind === 'bend') {
      const seg = N.segs[t.sid], s = { pts: seg.pts.map(p => [...p]) }
      bendSeg(s, t.s, dx, dz, t.reach ?? undefined)
      sides(s.pts.map(p => [p[0], p[1]]), seg)
      ring(to, 1.5, hot)
    } else if (t.kind === 'corner') {
      // (the curve as it would be: scaled about where its two kerbs meet, as its reach is)
      const k = t.ratio(to)
      line(t.pts.map(p => [t.V[0] + (p[0] - t.V[0]) * k, t.V[1] + (p[1] - t.V[1]) * k]))
      if (drag) line(t.pts.map(p => [p[0], p[1]]), cyan)
      ring(to, 1, cyan)
    } else if (t.kind === 'angle') {
      // (blue once it catches: straight on, or square to what it meets)
      const { a, caught } = drag ? t.turned(to) : { a: 0, caught: false }, h = t.h + a, tip = [t.end[0] + Math.cos(h) * t.d, t.end[1] + Math.sin(h) * t.d], m = caught ? cyan : hot
      for (const o of t.ends) { const Q = turnEnd(o.pts, o.atA, a, o.far); line(offset(Q, o.w), caught ? cyan : mat); line(offset(Q, -o.w), caught ? cyan : mat) }
      line([t.end, tip], m); ring(tip, 1.2, m)
    } else if (t.kind === 'lane') {
      line(offset(bendLane(t.pts, t.s, dx, dz), 1)); line(offset(bendLane(t.pts, t.s, dx, dz), -1))
      ring(to, 1, hot)
    } else if (t.kind === 'type') {
      for (const P of t.lines) group.add(band(P, t.w, ctx.yAt, green))
    } else if (t.kind === 'gone') {
      group.add(band(t.pts, t.w, ctx.yAt, red))
    } else if (t.kind === 'lift') {
      const dy = drag?.dy ?? 0, up = (P, m) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P.map(p => new THREE.Vector3(p[0], p[2] + .6, p[1]))), m); l.renderOrder = 999; group.add(l) }
      if (t.sid) {
        const s = { pts: N.segs[t.sid].pts.map(p => [...p]) }, far = N.segs[t.sid].type === 'motorvag' ? Math.max(40, Math.abs(dy) * 16) : Math.max(20, Math.abs(dy) * 10)
        up(s.pts, cyan)
        bendSeg(s, t.s, 0, 0, reachIn(N.segs[t.sid], t.s, [far, far]) ?? [far, far], dy)
        up(s.pts, mat)
      }
      up([[t.at[0], t.at[1], t.y], [t.at[0], t.at[1], t.y + dy]], hot)
      const r = t.sid ? 1.5 : 4
      up(Array.from({ length: 25 }, (_, i) => [t.at[0] + Math.cos(i / 12 * Math.PI) * r, t.at[1] + Math.sin(i / 12 * Math.PI) * r, t.y + dy]), hot)
    } else if (t.kind === 'house') {
      const s = drag?.s ?? 1
      box(to, t.w * s, t.d * s, a, mat)
      if (drag) box(t.at, t.w, t.d, t.a0, hot)
      front(to, t.d * s, a, mat)
    }
  }
  const at = e => ctx.ground(e.clientX, e.clientY)
  // ----- Ny väg -----
  const green = new THREE.MeshBasicMaterial({ color: 0x38e0ff, depthTest: false, transparent: true, opacity: .55, side: THREE.DoubleSide })
  function drawNew(p = null) {
    clear()
    const P = p ? [...pts, p] : pts
    if (!P.length) return null
    const plan = ctx.plan(kind, P, ctx.reach())
    if (plan.line.length > 1) group.add(band(plan.line, plan.w, ctx.yAt, plan.error && !plan.open ? red : green))
    else ring(plan.line[0], plan.w / 2 + .5, plan.error ? mat : cyan)
    for (const q of pts) ring(q, 1, hot)
    return plan
  }
  const told = (error = null, built = false, over = false) => ctx.onDraw?.({ n: pts.length, error, built, over })
  function finish() {
    if (pts.length < 2) return
    // (over: the railway goes over it on a bridge)
    const over = !!ctx.plan(kind, pts, ctx.reach()).over, error = ctx.build(kind, pts, ctx.reach())
    if (!error) pts = []
    drawNew(); told(error, !error, over)
  }
  function addNew(p) {
    if (!pts.length) {
      const { error } = ctx.plan(kind, [p], ctx.reach())
      if (error) { told(error); return }
    }
    // (a double click's second: the road is done)
    else if (Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) < ctx.reach() * .5) { finish(); return }
    pts.push(p)
    if (pts.length > 1 && ctx.meets(p, ctx.reach(), kind, pts[0])) { finish(); return }
    drawNew(); told()
  }
  function draw(what) {
    if (mode !== 'new') return
    if (what === 'done') { finish(); return }
    if (what === 'back') pts.pop()
    else pts = []
    drawNew(); told()
  }
  function down(e) {
    flush()
    if (!mode || e.button !== 0) return
    if (mode === 'new' || mode === 'place') { press = [e.clientX, e.clientY]; return }
    const p = at(e)
    // (a point put on the road: Shift+click, or the next click after Lägg till punkt)
    if (p && mode === 'roads' && (adding || e.shiftKey) && ctx.addPoint(p)) {
      e.stopImmediatePropagation(); e.preventDefault()
      adding = false; marked = null; showMarks(p); ctx.onAdding?.(false)
      return
    }
    const t = p && (mode === 'mark' ? { kind: 'mark', at: p } : ctx.pick(p, mode))
    if (!t) { if (mode === 'houses') press = [e.clientX, e.clientY]; return }
    // (the camera leaves this press alone)
    e.stopImmediatePropagation(); e.preventDefault()
    ctx.controls.enabled = false
    ctx.el.setPointerCapture?.(e.pointerId)
    drag = { t, to: t.at, a: t.a0 ?? 0, off: [t.at[0] - p[0], t.at[1] - p[1]], y: e.clientY, dy: 0, line: [p] }
    moved = false
    ghost(t, drag.to, drag.a)
  }
  // (a mouse moves many times a frame: only where it is by the next one counts, and nothing is looked for while the view
  // is being moved)
  let last = null, frame = 0
  const soon = globalThis.requestAnimationFrame ?? (f => { f(); return 0 })
  function move(e) {
    if (!mode) return
    if (drag) e.stopImmediatePropagation()
    else if (e.buttons) { last = null; return }
    last = { clientX: e.clientX, clientY: e.clientY }
    frame ||= soon(flush)
  }
  function flush() {
    frame = 0
    const e = last
    last = null
    if (e && mode) moveTo(e)
  }
  function moveTo(e) {
    const p = at(e)
    if (mode === 'new') { drawNew(p); ctx.el.style.cursor = 'crosshair'; return }
    if (mode === 'place') { over = p; drawFresh(); ctx.el.style.cursor = 'crosshair'; return }
    if (drag?.t.kind === 'lift') {
      drag.dy = Math.round((drag.y - e.clientY) * LIFT_PX * 10) / 10
      moved = drag.dy !== 0
      ctx.lift?.(drag.dy, drag.t); ghost(drag.t, drag.to, 0)
      return
    }
    if (drag?.t.kind === 'mark') {
      if (p && Math.hypot(p[0] - drag.line.at(-1)[0], p[1] - drag.line.at(-1)[1]) > (moved ? SKETCH_STEP : SKETCH)) { drag.line.push(p); moved = true; clear(); group.add(band(drag.line, 1.6, ctx.yAt, pink)) }
      return
    }
    if (drag) {
      if (!p) return
      drag.to = [p[0] + drag.off[0], p[1] + drag.off[1]]
      moved ||= Math.hypot(drag.to[0] - drag.t.at[0], drag.to[1] - drag.t.at[1]) > .3
      ghost(drag.t, drag.to, drag.a)
      return
    }
    showMarks(p)
    hover = p && ctx.pick(p, mode)
    ctx.el.style.cursor = adding ? 'copy' : hover ? 'grab' : ''
    if (mode === 'mark') { hover = null; ctx.el.style.cursor = 'crosshair' }
    if (hover) ghost(hover, hover.at, hover.a0 ?? 0)
    else { clear(); chosenBox() }
  }
  function up(e) {
    flush()
    if (!drag) return
    e.stopImmediatePropagation()
    const d = drag
    drag = null
    ctx.controls.enabled = true
    clear()
    const turned = d.t.kind === 'house' && (d.a !== d.t.a0 || (d.s ?? 1) !== 1)
    if (d.t.kind === 'mark') { moved = true; ctx.onMark?.(d.line) }
    else if (d.t.kind === 'lift') { ctx.lift?.(null); if (d.dy) ctx.drop(d.t, d.to, d.dy) }
    // (taken away by a click: a drag that began on it does nothing)
    else if (d.t.kind === 'gone' || d.t.kind === 'type') { if (!moved) ctx.drop(d.t, null, 0); moved = true }
    else if (moved || turned) { const t = ctx.drop(d.t, d.to, d.a, d.s ?? 1); if (d.t.kind === 'house') { moved = true; choose(t ?? null) } }
    else if (d.t.kind === 'house') choose(d.t)
    marked = null
  }
  // (the click after a drag is the drag's, not a pick of a vehicle or a junction's label)
  function click(e) {
    if (mode === 'new') {
      e.stopImmediatePropagation()
      const p = press && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 6 && at(e)
      press = null
      if (p) addNew(p)
      return
    }
    if (mode === 'place') {
      e.stopImmediatePropagation()
      const p = press && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 6 && at(e)
      press = null
      if (p && fresh.kind) { over = p; ctx.place?.(fresh.kind, p, fresh.a, fresh.s); drawFresh() }
      return
    }
    // (a click beside every building: none chosen)
    if (mode === 'houses' && press) { if (chosen && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 6) choose(null); press = null }
    if (mode === 'houses') e.stopImmediatePropagation()
    if (moved) { e.stopImmediatePropagation(); moved = false }
  }
  function wheel(e) {
    flush()
    if (mode !== 'houses' && mode !== 'place') return
    const t = mode === 'place' ? over : drag?.t ?? hover, d = e.deltaY || e.deltaX
    if (!t || !d) return
    // (over nothing, and in Nytt hus with Ctrl, the wheel is the camera's)
    if (mode === 'place' && e.ctrlKey) return
    e.preventDefault(); e.stopImmediatePropagation()
    if (e.shiftKey) size(d < 0 ? SIZE : 1 / SIZE); else turn(Math.sign(d) * TURN)
  }
  // a house turned: while held, with the drag; over one, at once
  function turn(da) {
    if (mode === 'place') { fresh.a += da; drawFresh(); return }
    if (drag?.t.kind === 'house') { drag.a += da; ghost(drag.t, drag.to, drag.a); return }
    const t = hover?.kind === 'house' ? hover : chosen
    if (t) { hover = null; choose(ctx.drop(t, t.at, (t.a0 ?? 0) + da, 1) ?? null) }
  }
  // and made f times as big
  function size(f) {
    if (mode === 'place') { fresh.s = Math.max(.4, Math.min(3, fresh.s * f)); drawFresh(); return }
    if (drag?.t.kind === 'house') { if (drag.t.fixed) return; drag.s = Math.max(.4, Math.min(3, (drag.s ?? 1) * f)); ghost(drag.t, drag.to, drag.a); return }
    const t = hover?.kind === 'house' ? hover : chosen
    if (t && !t.fixed) { hover = null; choose(ctx.drop(t, t.at, t.a0 ?? 0, f) ?? null) }
  }
  function remove() {
    const t = drag?.t ?? (hover?.kind === 'house' ? hover : chosen)
    if (!t) return
    drag = null; hover = null; ctx.controls.enabled = true
    ctx.drop(t, null, 0, 1)
    choose(null)
  }
  // the panel's buttons: the one chosen (in Nytt hus, the one to be put down)
  const adjust = what => { hover = null; ({ left: () => turn(TURN), right: () => turn(-TURN), bigger: () => size(SIZE), smaller: () => size(1 / SIZE), gone: remove })[what]?.() }
  function key(e) {
    flush()
    if (mode === 'new' && !e.target.closest?.('input, textarea, select, button')) {
      const what = { Enter: 'done', Backspace: 'back', Escape: 'stop' }[e.key]
      if (what && pts.length) { draw(what); e.preventDefault(); e.stopImmediatePropagation() }
      return
    }
    if ((mode !== 'houses' && mode !== 'place') || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select')) return
    if (e.key === 'q' || e.key === 'Q') turn(-TURN)
    else if (e.key === 'e' || e.key === 'E') turn(TURN)
    else if (e.key === '+') size(SIZE)
    else if (e.key === '-') size(1 / SIZE)
    else if (e.key === 'Escape' && chosen) choose(null)
    else if (mode === 'houses' && (e.key === 'Delete' || e.key === 'Backspace') && (drag?.t ?? hover ?? chosen)?.kind === 'house') remove()
    else return
    e.preventDefault(); e.stopImmediatePropagation()
  }
  // the pointer taken away mid-drag (a touch the browser wants, another window): as if nothing had been dragged
  function cancel() {
    press = null
    if (!drag) return
    if (drag.t.kind === 'lift') ctx.lift?.(null)
    drag = null; moved = false; ctx.controls.enabled = true
    clear(); chosenBox()
  }
  const opts = { capture: true }
  ctx.el.addEventListener('pointerdown', down, opts)
  ctx.el.addEventListener('pointermove', move, opts)
  ctx.el.addEventListener('pointerup', up, opts)
  ctx.el.addEventListener('pointercancel', cancel, opts)
  ctx.el.addEventListener('click', click, opts)
  window.addEventListener('blur', cancel)
  ctx.el.addEventListener('wheel', wheel, { capture: true, passive: false })
  window.addEventListener('keydown', key, opts)
  return {
    get mode() { return mode },
    get dragging() { return !!drag },
    setMode(m) { mode = m; pts = []; hover = null; drag = null; adding = false; marked = null; press = null; over = null; ctx.controls.enabled = true; ctx.el.style.cursor = ''; choose(null); showMarks(null) },
    // Nytt hus: the kind to put down, its footprint w × d; and what the panel's buttons do to the one chosen
    setHouse(kind, w, d) { fresh = { ...fresh, kind, w, d }; if (mode === 'place') drawFresh() },
    adjust, choose,
    // the kind of road Ny väg draws, and what is done to the one being drawn ('done', 'back', 'stop')
    setKind(k) { kind = k; if (mode === 'new') { drawNew(); told() } },
    draw,
    // the next click on a road puts a point there
    setAdding(on) { adding = !!on && mode === 'roads'; ctx.el.style.cursor = adding ? 'copy' : '' },
    get adding() { return adding },
    dispose() {
      if (frame) globalThis.cancelAnimationFrame?.(frame)
      ctx.el.removeEventListener('pointercancel', cancel, opts); window.removeEventListener('blur', cancel)
      clear(); showMarks(null); ctx.scene.remove(group, marks); mat.dispose(); hot.dispose(); cyan.dispose(); red.dispose(); pink.dispose(); green.dispose()
      ctx.el.removeEventListener('pointerdown', down, opts); ctx.el.removeEventListener('pointermove', move, opts)
      ctx.el.removeEventListener('pointerup', up, opts); ctx.el.removeEventListener('click', click, opts)
      ctx.el.removeEventListener('wheel', wheel, { capture: true }); window.removeEventListener('keydown', key, opts)
    },
  }
}
