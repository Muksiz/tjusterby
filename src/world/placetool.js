// The thing in hand: what has been picked in the Tycoon menu (or picked up again) follows the pointer over the map as a
// ghost, green where it can stand and red where it can't (placing.js says), and a click puts it down. R turns it, Escape
// or a right click lets go of it. On a touch screen a tap moves it and a button puts it down (api.put). Made by
// index.js api.place; the bar with its words is src/tycoon/placemode.js.
import * as THREE from 'three/webgpu'

const COL = { ok: 0x9fe07a, bad: 0xff4b3a, way: 0xe4b45c }
const TURN = Math.PI / 12, SLIP = 6, LIFT = .5

// ctx: { scene, camera, el, controls, ground(clientX, clientY) → [x, z] | null, height(x, z), placing (placing.js), model(kind) →
//   an object of its own for the ghost, middle() → [x, z] in the middle of the view, lead(x, z, w, d) (brings a plot into view), wake() }
// kind, not (the number of the thing being moved), a (its turn), from (where it stands, [x, z])
// on: { put(at) → whether another one comes in hand, state({ bad }) as it changes, end() }
export function createPlaceTool(ctx, { kind, not = null, a = null, from = null }, on) {
  const { scene, el, placing } = ctx, group = new THREE.Group()
  group.name = 'placing'
  const mat = (color, opacity, depthTest = true) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide })
  const ok = mat(COL.ok, .62), bad = mat(COL.bad, .62), line = mat(COL.ok, .5, false), mark = mat(COL.way, .6, false), mats = [ok, bad, line, mark]
  let turned = a, now = null, down = null, over = false, edge = null, marks = null, edgeOf = null, done = false
  const ghost = ctx.model(kind)
  ghost.traverse(o => { if (o.isMesh) { o.material = ok; o.castShadow = o.receiveShadow = false; o.renderOrder = 9 } })
  ghost.rotation.order = 'YZX'
  group.add(ghost)
  scene.add(group)
  // lines along the ground, drawn together: lists of points [x, z, y (the ground's without it)]
  const ribbon = (lines, w, m, closed = false) => {
    const pos = [], idx = []
    for (const P of lines) for (let n = P.length, from = pos.length / 3, i = 0; i < n; i++) {
      const p = P[i], q = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], o = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)], dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1
      const y = (p[2] ?? ctx.height(p[0], p[1])) + LIFT, nx = -dz / l * w / 2, nz = dx / l * w / 2
      pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz)
      if (i || closed) { const b = from + i * 2, c = from + ((i || n) - 1) * 2; idx.push(c, c + 1, b, c + 1, b + 1, b) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 8
    return o
  }
  // a field's edge (a point every few units, so the line lies on the ground)
  const edgeFor = ({ f: { x, z, w, d, a: fa } }) => {
    const c = Math.cos(fa), s = Math.sin(fa), out = [], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    C.forEach(([u, v], i) => { const [p, q] = C[(i + 1) % 4]; for (let k = 0; k < 12; k++) { const U = (u + (p - u) * k / 12) * w / 2, V = (v + (q - v) * k / 12) * d / 2; out.push([x + U * c - V * s, z + U * s + V * c]) } })
    return out
  }
  // where it goes, marked: the roads its fleet drives, the fields without a tractor, or a ring round its plot
  const ways = new Set(placing.pointsOf(kind).map(p => p[3]))
  if (ways.size) {
    group.add(marks = ribbon([...ways].map(P => { const pts = []; for (let s = 0; s <= P.len; s += 6) { const p = P.at(s); pts.push([p[0], p[2], p[1]]) } return pts }), 3.2, mark))
  } else if (placing.openFields(kind, not).length) group.add(marks = ribbon(placing.openFields(kind, not).map(edgeFor), 2, mark, true))
  const plot = placing.at(kind, 0, 0).away !== undefined ? placing.spot(kind) : null
  if (plot) { edge = ribbon([Array.from({ length: 48 }, (_, k) => [plot.x + Math.cos(k / 24 * Math.PI) * 26, plot.z + Math.sin(k / 24 * Math.PI) * 26])], 2.4, line, true); group.add(edge); ctx.lead(plot.x, plot.z) }

  function show(x, z) {
    // (a building faces the road beside it until the player has turned it)
    const face = turned ?? placing.facing?.(kind, x, z) ?? now?.at.a ?? 0
    now = placing.at(kind, x, z, { a: face, not })
    const { at, field = null } = now
    ghost.visible = over || !plot
    ghost.position.set(at.x, ctx.height(at.x, at.z) + .1, at.z)
    ghost.rotation.y = at.a
    const m = now.bad ? bad : ok
    ghost.traverse(o => { if (o.isMesh) o.material = m })
    if (!plot && field !== edgeOf) {
      if (edge) { group.remove(edge); edge.geometry.dispose(); edge = null }
      edgeOf = field
      if (field) group.add(edge = ribbon([edgeFor(field)], 1.4, line, true))
    }
    if (edge) edge.material = m === bad && !plot ? bad : line
    on.state(now)
    ctx.wake()
  }
  const point = e => { const g = ctx.ground(e.clientX, e.clientY); if (g) { over = true; show(g[0], g[1]) } return !!g }
  function put() {
    if (done || !now || now.bad) return false
    const { x, z, a: turn } = now.at
    if (!on.put({ x: +x.toFixed(2), z: +z.toFixed(2), a: +turn.toFixed(3) })) return end()
    show(x, z)
    return true
  }
  const turn = (back = false) => { if (!now || plot) return; turned = now.at.a + (back ? -TURN : TURN); show(now.at.x, now.at.z) }
  const slipped = e => !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > SLIP
  const onMove = e => { if (e.pointerType !== 'touch' && !e.buttons) point(e) }
  const onDown = e => { down = { x: e.clientX, y: e.clientY, button: e.button } }
  const onUp = e => {
    const clean = !slipped(e), button = down?.button
    down = null
    if (!clean) return
    if (button === 2) return end()
    if (button !== 0 || !point(e)) return
    // (a plot is pressed, not only its ring's side of the map; a finger only moves the thing: a button puts it down)
    if (now.away) return
    if (e.pointerType !== 'touch' || plot) put()
  }
  // (before the camera's keys, where R goes up, and before Escape pauses the game)
  const onKey = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')) return
    if (e.code !== 'KeyR' && e.code !== 'Escape') return
    e.preventDefault(); e.stopImmediatePropagation()
    if (e.code === 'KeyR') turn(e.shiftKey); else end()
  }
  function end() {
    if (done) return false
    done = true
    el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointerup', onUp)
    removeEventListener('keydown', onKey, true)
    scene.remove(group)
    // (the ghost's shapes may be the models' own, shared: only its lines are let go)
    edge?.geometry.dispose(); marks?.geometry.dispose()
    for (const m of mats) m.dispose()
    el.style.cursor = ''
    on.end()
    ctx.wake()
    return false
  }
  el.addEventListener('pointermove', onMove); el.addEventListener('pointerdown', onDown); el.addEventListener('pointerup', onUp)
  addEventListener('keydown', onKey, true)
  el.style.cursor = 'crosshair'
  { const [x, z] = plot ? [plot.x, plot.z] : from ?? ctx.middle(); over = true; show(x, z) }
  return {
    kind, not, put, turn, end, plot: !!plot,
    // whether it can be turned (not what drives, nor what has a plot)
    turns: placing.turns(kind),
    get at() { return now?.at ?? null }, get bad() { return now?.bad ?? null },
    // the plot's ring breathes (each frame, t in seconds)
    update(t) { if (plot) { line.opacity = .45 + Math.sin(t * 4) * .25; ctx.wake() } },
  }
}
