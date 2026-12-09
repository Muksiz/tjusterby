// The road editor: build, extend, move, cut and tear down roads on the board on show, drawn over the map while the
// player edits. The plan itself and every check are roadplan.js's; this draws it and turns clicks into edits. When the
// player is done (main.js), the plan is saved and the board is built again from it.
//
// Modes: 'build' (click a road's end to carry it on, a road to branch off it, or open ground to start a new road; each
// click lays a point, a click on a road joins it and ends the road, a double click or Enter ends it there), 'edit'
// (click a road to pick it, drag its points, click its line to add a point; Delete takes the picked point away),
// 'cut' (click two points of a road: the stretch between them goes) and 'remove' (click a road: it goes).
import * as THREE from 'three'
import { sampleCurve, dLine } from './geo.js'
import {
  basePlan, addRoad, extendRoad, movePoint, insertPoint, removePoint, cutRoad, removeRoad, setKind, quickCheck,
  checkPlan, keptRoads, nearestRoad, nearestEnd, samePlan, RoadError, KINDS,
} from './roadplan.js'

const COL = { base: 0x4fc3ff, changed: 0xffc531, picked: 0xff7a1a, gone: 0xff3b2f, draw: 0xffffff, end: 0xffffff, point: 0xffc531 }
const LIFT = .9

// ctx: { scene, camera, el, controls, ground(clientX, clientY) -> [x, z] | null, L (the board's land: height, sdf, mapBase) }
// plan: the plan to start from (null: the board's own roads); on: { status(text, bad), change(state) }
export function createRoadEditor(ctx, plan0, on = {}) {
  const { scene, camera, el, controls, L } = ctx, box = ctx.container ?? el
  const M = L.mapBase, base = basePlan(M), kept = keptRoads(M)
  let plan = plan0 ?? base
  const undo = []
  let mode = 'build', kind = 'road', picked = null, pickedPt = null, cutFrom = null, draw = null, drag = null, checking = 0
  const isLand = (x, z) => L.sdf(x, z) > 0

  const group = new THREE.Group()
  group.renderOrder = 10
  scene.add(group)
  const y = (x, z) => Math.max(L.height(x, z), .2) + LIFT
  const v3 = p => new THREE.Vector3(p[0], y(p[0], p[1]), p[1])
  const lineMat = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true, opacity: .9, toneMapped: false, side: THREE.DoubleSide, fog: false })
  const dotMat = (c, size) => new THREE.PointsMaterial({ color: c, size, sizeAttenuation: false, depthTest: false, transparent: true, toneMapped: false })
  const mats = { base: lineMat(COL.base), changed: lineMat(COL.changed), picked: lineMat(COL.picked), gone: lineMat(COL.gone), draw: lineMat(COL.draw) }
  mats.base.opacity = .7
  const dots = { end: dotMat(COL.end, 9), point: dotMat(COL.point, 10), pickedPt: dotMat(COL.picked, 15), draw: dotMat(COL.draw, 10) }
  const clear = () => { for (const o of [...group.children]) { o.geometry.dispose(); group.remove(o) } }
  // a line as a flat band w wide over the ground (GL lines are one pixel thin)
  const addLine = (pts, mat, w = 1.6) => {
    if (pts.length < 2) return
    const pos = [], idx = []
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1
      const nx = -dz / l * w / 2, nz = dx / l * w / 2, p = pts[i], h = y(p[0], p[1])
      pos.push(p[0] + nx, h, p[1] + nz, p[0] - nx, h, p[1] - nz)
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
    const o = new THREE.Mesh(g, mat)
    o.renderOrder = 10; o.frustumCulled = false; group.add(o)
  }
  const addDots = (pts, mat) => {
    if (!pts.length) return
    const o = new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts.map(v3)), mat)
    o.renderOrder = 11; o.frustumCulled = false; group.add(o)
  }
  const curveOf = r => r.pts.length > 2 ? sampleCurve(r.pts, 2) : r.pts
  const baseById = new Map(base.roads.map(r => [r.id, r]))
  const changed = r => { const b = baseById.get(r.id); return !b || b.kind !== r.kind || b.pts.length !== r.pts.length || b.pts.some((p, i) => p[0] !== r.pts[i][0] || p[1] !== r.pts[i][1]) }

  function redraw() {
    clear()
    const ids = new Set(plan.roads.map(r => r.id))
    // what is gone: the map's roads (or the parts of them) no longer in the plan
    for (const r of base.roads) if (!ids.has(r.id)) addLine(curveOf(r), mats.gone, 2.6)
    for (const r of plan.roads) addLine(curveOf(r), r.id === picked ? mats.picked : changed(r) ? mats.changed : mats.base, r.id === picked || changed(r) ? 2.6 : 1.6)
    addDots(plan.roads.flatMap(r => [r.pts[0], r.pts[r.pts.length - 1]]), dots.end)
    const P = picked && plan.roads.find(r => r.id === picked)
    if (P && mode !== 'build') {
      addDots(P.pts, dots.point)
      const hi = mode === 'cut' ? cutFrom : pickedPt
      if (hi != null && P.pts[hi]) addDots([P.pts[hi]], dots.pickedPt)
    }
    if (draw) {
      const pts = [...draw.pts, ...(draw.hover ? [draw.hover] : [])]
      addLine(pts.length > 2 ? sampleCurve(pts, 2) : pts, mats.draw, 2.6)
      addDots(draw.pts, dots.draw)
    }
    on.change?.(state())
  }

  const state = () => ({
    mode, kind, picked, pickedPt, drawing: !!draw, undo: undo.length > 0, edited: !samePlan(plan, base),
    pickedKind: picked ? plan.roads.find(r => r.id === picked)?.kind ?? null : null, kept: picked ? kept.has(picked) : false,
  })
  const say = (t, bad = false) => on.status?.(t, bad)

  // how near (map units) a click must be to a road or a point to hit it: a few pixels' worth at the camera's distance
  const reach = () => Math.max(2.5, camera.position.distanceTo(controls.target) * .014)

  // an edit: quick checks at once, the whole network a moment later (it takes a little while); a failed edit is undone
  function commit(f, ok) {
    let res
    try { res = f(plan) } catch (err) { if (err instanceof RoadError) { say(err.message, true); return false } throw err }
    const quick = quickCheck(M, res.plan, { isLand })
    if (quick) { say(quick, true); return false }
    undo.push(plan); plan = res.plan
    redraw()
    const my = ++checking, before = undo[undo.length - 1]
    say('Kontrollerar vägnätet…')
    setTimeout(() => {
      if (my !== checking) return
      const r = checkPlan(M, plan, { isLand })
      if (my !== checking) return
      if (!r.ok) {
        if (plan === res.plan) { plan = before; undo.pop(); if (picked && !plan.roads.some(o => o.id === picked)) picked = null; redraw() }
        say(r.error, true)
      } else say(ok ?? 'Klart.')
    }, 30)
    return res
  }

  // ---------- picking on the map ----------
  function hitRoad(p) { return nearestRoad(plan, p[0], p[1], reach()) }
  function hitPoint(p, id) {
    const r = plan.roads.find(o => o.id === id)
    if (!r) return null
    let bi = -1, bd = reach() * 1.2
    r.pts.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; bi = i } })
    return bi < 0 ? null : bi
  }
  // a point on a road's line nearest p (to join it there)
  function onRoad(id, p) {
    const r = plan.roads.find(o => o.id === id), line = curveOf(r)
    let best = p, bd = Infinity
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], dx = b[0] - a[0], dz = b[1] - a[1], ll = dx * dx + dz * dz || 1
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / ll)), q = [a[0] + dx * t, a[1] + dz * t]
      const d = Math.hypot(q[0] - p[0], q[1] - p[1])
      if (d < bd) { bd = d; best = q }
    }
    return [Math.round(best[0] * 10) / 10, Math.round(best[1] * 10) / 10]
  }
  const round = p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]

  // ---------- building ----------
  function buildClick(p) {
    if (!draw) {
      const e = nearestEnd(plan, p[0], p[1], reach() * 1.5)
      if (e) {
        const r = plan.roads.find(o => o.id === e.id)
        draw = { extend: e, pts: [e.end ? r.pts[r.pts.length - 1] : r.pts[0]] }
        say(`Förlänger vägen ${e.id}. Klicka för att lägga punkter, på en väg för att ansluta, dubbelklicka för att sluta.`)
      } else {
        const h = hitRoad(p)
        draw = { pts: [h ? onRoad(h.id, p) : round(p)], from: h?.id }
        say(h ? `Ny väg från ${h.id}. Klicka för att lägga punkter, dubbelklicka för att sluta.` : 'Ny väg. Klicka för att lägga punkter, på en väg för att ansluta, dubbelklicka för att sluta.')
      }
      redraw(); return
    }
    // ending on another road (or its end) joins it, and ends the road
    const e = nearestEnd(plan, p[0], p[1], reach() * 1.5), h = hitRoad(p)
    const own = draw.extend?.id
    if (e && e.id !== own) { const r = plan.roads.find(o => o.id === e.id); draw.pts.push(e.end ? r.pts[r.pts.length - 1] : r.pts[0]); return finish() }
    if (h && h.id !== own && h.id !== draw.from || (h && h.id === draw.from && draw.pts.length > 1)) { draw.pts.push(onRoad(h.id, p)); return finish() }
    const q = round(p), last = draw.pts[draw.pts.length - 1]
    if (Math.hypot(q[0] - last[0], q[1] - last[1]) < 2) return
    draw.pts.push(q); redraw()
  }
  function finish() {
    const d = draw
    draw = null
    if (!d) return
    if (d.extend ? d.pts.length < 2 : d.pts.length < 2) { say('Vägen behöver minst en punkt till.', true); redraw(); return }
    if (d.extend) commit(p => extendRoad(p, d.extend.id, d.extend.end, d.pts.slice(1)), `Vägen ${d.extend.id} är förlängd.`)
    else { const res = commit(p => addRoad(p, kind, d.pts), 'Vägen är byggd.'); if (res) picked = res.id }
    redraw()
  }
  function cancelDraw() { if (draw) { draw = null; say('Avbrutet.'); redraw() } }

  // ---------- pointer ----------
  let down = null
  function onDown(e) {
    if (e.button !== 0 || e.target !== el) return
    down = { x: e.clientX, y: e.clientY, t: performance.now() }
    // grabbing a point of the picked road to drag it (edit mode): the map stays still
    if (mode === 'edit' && picked) {
      const p = ctx.ground(e.clientX, e.clientY), i = p && hitPoint(p, picked)
      if (i != null) {
        drag = { id: picked, i, from: plan, moved: false }
        pickedPt = i
        controls.enabled = false
        e.stopPropagation(); e.preventDefault()
        el.setPointerCapture?.(e.pointerId)
        redraw()
      }
    }
  }
  function onMove(e) {
    if (drag) {
      const p = ctx.ground(e.clientX, e.clientY)
      if (!p) return
      const r = drag.from.roads.find(o => o.id === drag.id)
      if (!r) return
      drag.moved = true
      plan = { roads: drag.from.roads.map(o => o.id === drag.id ? { ...o, pts: o.pts.map((q, k) => k === drag.i ? round(p) : q) } : o) }
      redraw()
      return
    }
    if (draw) { const p = ctx.ground(e.clientX, e.clientY); draw.hover = p ? round(p) : null; redraw() }
  }
  function onUp(e) {
    if (drag) {
      const d = drag
      drag = null
      controls.enabled = true
      if (d.moved) {
        const to = plan.roads.find(o => o.id === d.id).pts[d.i]
        plan = d.from
        commit(p => movePoint(p, d.id, d.i, to), 'Punkten är flyttad.')
      }
      down = null
      return
    }
    if (!down || e.button !== 0 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 700) { down = null; return }
    down = null
    const p = ctx.ground(e.clientX, e.clientY)
    if (!p) return
    if (mode === 'build') return buildClick(p)
    const h = hitRoad(p)
    if (mode === 'remove') {
      if (!h) return say('Klicka på en väg för att riva den.')
      commit(pl => removeRoad(pl, h.id, kept), `Vägen ${h.id} är riven.`)
      picked = null; redraw(); return
    }
    if (mode === 'edit') {
      if (picked) {
        const i = hitPoint(p, picked)
        if (i != null) { pickedPt = i; redraw(); return }
        if (h && h.id === picked) {
          // a new point on the line, between the two points it falls between
          const r = plan.roads.find(o => o.id === picked), q = onRoad(picked, p)
          let at = 1, bd = Infinity
          for (let k = 1; k < r.pts.length; k++) { const d = dLine(q[0], q[1], [r.pts[k - 1], r.pts[k]]); if (d < bd) { bd = d; at = k } }
          const res = commit(pl => insertPoint(pl, picked, at, q), 'En punkt till på vägen. Dra den dit du vill.')
          if (res) pickedPt = at
          redraw(); return
        }
      }
      picked = h?.id ?? null; pickedPt = null
      say(picked ? `Vägen ${picked}${kept.has(picked) ? ' (fordonen kör på den: den kan flyttas och förlängas, men inte rivas)' : ''}. Dra en punkt, klicka på linjen för en ny punkt.` : 'Klicka på en väg för att välja den.')
      redraw(); return
    }
    if (mode === 'cut') {
      if (!picked || (h && h.id !== picked && cutFrom == null)) { picked = h?.id ?? null; cutFrom = null; say(picked ? 'Klicka på den första punkten av sträckan som ska bort.' : 'Klicka på en väg.'); redraw(); return }
      const i = hitPoint(p, picked)
      if (i == null) return say('Klicka på en av vägens punkter.')
      if (cutFrom == null) { cutFrom = i; say('Klicka på den sista punkten av sträckan.'); redraw(); return }
      const a = cutFrom
      cutFrom = null
      commit(pl => cutRoad(pl, picked, a, i, kept), 'Sträckan är riven.')
      redraw()
    }
  }
  function onDbl(e) { if (e.target === el && mode === 'build' && draw) { e.stopPropagation(); finish() } }
  function onKey(e) {
    if (e.key === 'Enter' && draw) finish()
    else if (e.key === 'Escape' && draw) { cancelDraw(); e.stopPropagation() }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && mode === 'edit' && picked && pickedPt != null) api.removePoint()
    else if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey)) api.undo()
  }
  box.addEventListener('pointerdown', onDown, true)
  addEventListener('pointermove', onMove)
  addEventListener('pointerup', onUp)
  box.addEventListener('dblclick', onDbl, true)
  addEventListener('keydown', onKey, true)

  const api = {
    get plan() { return plan },
    get edited() { return !samePlan(plan, base) },
    state,
    setMode(m) { mode = m; draw = null; cutFrom = null; pickedPt = null; if (m === 'build') picked = null; redraw() },
    setKind(k) {
      if (!KINDS[k]) return
      kind = k
      if (mode === 'edit' && picked) commit(p => setKind(p, picked, k, kept), `Vägen ${picked} är nu: ${KINDS[k].n.toLowerCase()}.`)
      redraw()
    },
    finish,
    removePoint() {
      if (!picked || pickedPt == null) return
      const id = picked, i = pickedPt
      pickedPt = null
      const res = commit(p => removePoint(p, id, i, kept), 'Punkten är borta.')
      if (res && !plan.roads.some(r => r.id === id)) picked = null
      redraw()
    },
    undo() {
      if (draw) { draw.pts.pop(); if (draw.pts.length < 1 || (draw.extend && draw.pts.length < 2 && !draw.pts.length)) draw = null; redraw(); return }
      if (!undo.length) return
      checking++
      plan = undo.pop()
      if (picked && !plan.roads.some(r => r.id === picked)) picked = null
      pickedPt = null; cutFrom = null
      say('Ångrat.'); redraw()
    },
    reset() { undo.push(plan); plan = base; picked = null; pickedPt = null; draw = null; checking++; say('Kartans egna vägar, som de var från början.'); redraw() },
    // the whole check, now: { ok, error }
    check() { return checkPlan(M, plan, { isLand }) },
    dispose() {
      checking++
      clear(); scene.remove(group)
      for (const m of [...Object.values(mats), ...Object.values(dots)]) m.dispose()
      box.removeEventListener('pointerdown', onDown, true)
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerup', onUp)
      box.removeEventListener('dblclick', onDbl, true)
      removeEventListener('keydown', onKey, true)
      controls.enabled = true
    },
  }
  redraw()
  say('Klicka på slutet av en väg för att förlänga den, på en väg för att bygga en ny från den, eller på marken för att börja en ny väg.')
  return api
}
