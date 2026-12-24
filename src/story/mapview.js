// The map on the player's computer: the board from above, drawn on a canvas only when something has changed. What isn't
// explored yet is dimmed (regions.js). Drag, wheel, pinch, the arrows and + and - move it (mapcam.js).
import { homeLocalToWorld } from '../world/playerhome.js'
import { createMapCam } from './mapcam.js'
import { RECT, REGIONS, explored } from './regions.js'
import { loadLand } from './view.js'

const HOME = homeLocalToWorld(0, 0), W = RECT.x1 - RECT.x0, H = RECT.z1 - RECT.z0
const LABEL = { big: [17, 700, 0], sub: null, v: [13, 600, .42], part: [12, 500, .9], isl: [12, 500, .7] }
const ROADS = [['grus', '#7b6a4a', '#dccaa0', .9], ['road', '#5d6358', '#f6f1e2', .22], ['ramp', '#8a5b1f', '#f3c069', .4], ['e18', '#7a4a16', '#f0a93c', 0]]
const kindOf = r => r.kind === 'e18' || r.kind === 'ramp' ? r.kind : r.w < 6 ? 'grus' : 'road'

// box: the element it fills; hooks: pins() → [{ id, at: [x, z], title, state }], onPin(id), open() → the explored regions' ids;
// you() → where the player is [x, z], or null; onYou(): that marker was pressed
export function createMapView(box, { pins, onPin, open, you = () => null, onYou, reduce = false }) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { alpha: false }), marks = document.createElement('div')
  cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Karta över Tjusterby, Borgå och Sköldvik. Dra för att flytta, scrolla för att zooma.')
  marks.className = 'marks'; box.append(cv, marks)
  const size = { w: 1, h: 1 }, cam = createMapCam(RECT, size)
  let img = null, land = null, paths = null, dim = null, dirty = true, shown = false, raf = 0, last = 0, dpr = 1, fitted = false, loading = null
  const say = document.createElement('p'); say.className = 'mapsay'; say.setAttribute('role', 'status'); say.textContent = 'Laddar...'; box.append(say)

  function load() {
    return loading ??= (async () => {
      const im = new Image(); im.src = (import.meta.env?.BASE_URL ?? '/') + 'story/map.webp'
      const [pack] = await Promise.all([loadLand(), im.decode()])
      land = pack.meta; img = globalThis.createImageBitmap ? await createImageBitmap(im) : im
      paths = Object.fromEntries(ROADS.map(([k]) => [k, []]))
      // (a street and its width: the paths of one kind and width together)
      for (const r of land.roads) { const list = paths[kindOf(r)]; let p = list.find(q => q.w === r.w); if (!p) list.push(p = { w: r.w, path: new Path2D() }); r.line.forEach(([x, z], i) => i ? p.path.lineTo(x, z) : p.path.moveTo(x, z)) }
      paths.lanes = new Path2D(); for (const l of land.lanes) l.line.forEach(([x, z], i) => i ? paths.lanes.lineTo(x, z) : paths.lanes.moveTo(x, z))
      const roofs = new Map()
      for (const [x, z, w, d, , , a, , roof] of [...land.houses, ...land.garages]) { let p = roofs.get(roof); if (!p) roofs.set(roof, p = new Path2D()); const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + u * c + v * s, z - u * s + v * c]; p.moveTo(...q(-w / 2, -d / 2)); p.lineTo(...q(w / 2, -d / 2)); p.lineTo(...q(w / 2, d / 2)); p.lineTo(...q(-w / 2, d / 2)); p.closePath() }
      paths.roofs = [...roofs].map(([c, path]) => ({ color: '#' + c.toString(16).padStart(6, '0'), path }))
      shade()
      say.hidden = true
      dirty = true; wake()
    })().catch(err => { loading = null; console.error(err); say.textContent = 'Kartan kunde inte laddas.' })
  }
  // the unexplored, on a small canvas: stretched over the map its edges go soft
  function shade() {
    const k = 1 / 14, c = dim ?? document.createElement('canvas'), g = c.getContext('2d')
    c.width = Math.round(W * k); c.height = Math.round(H * k)
    g.setTransform(k, 0, 0, k, -RECT.x0 * k, -RECT.z0 * k); g.fillStyle = '#070d12'
    g.fillRect(RECT.x0, RECT.z0, W, H)
    g.globalCompositeOperation = 'destination-out'
    for (const r of REGIONS) if (open().includes(r.id)) { g.beginPath(); r.poly.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke() }
    // (where the board ends there is nothing to be dark about)
    g.globalCompositeOperation = 'source-over'
    dim = c
  }

  function draw() {
    const { x, z, s } = cam.at, px = s * dpr
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = img ? '#1b5265' : '#000'; ctx.fillRect(0, 0, cv.width, cv.height)
    if (!img) return
    const ox = cv.width / 2 - (x - RECT.x0) * px, oz = cv.height / 2 - (z - RECT.z0) * px
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium'
    const kx = img.width / W, kz = img.height / H, u0 = Math.max(0, x - RECT.x0 - size.w / 2 / s), v0 = Math.max(0, z - RECT.z0 - size.h / 2 / s), uw = Math.min(W - u0, size.w / s), vh = Math.min(H - v0, size.h / s)
    ctx.drawImage(img, u0 * kx, v0 * kz, uw * kx, vh * kz, ox + u0 * px, oz + v0 * px, uw * px, vh * px)
    ctx.setTransform(px, 0, 0, px, cv.width / 2 - x * px, cv.height / 2 - z * px); ctx.lineJoin = ctx.lineCap = 'round'
    if (s > 1.1) { ctx.globalAlpha = Math.min(1, (s - 1.1) * 2); ctx.strokeStyle = '#cdb98d'; ctx.lineWidth = Math.max(1.3, 1.1 / s); ctx.stroke(paths.lanes); ctx.globalAlpha = 1 }
    for (const edge of [1, 0]) for (const [k, dark, light, from] of ROADS) if (s >= from) for (const p of paths[k]) { const w = Math.max(p.w, (k === 'e18' ? 4 : k === 'road' ? 1.9 : 1.4) / s); ctx.strokeStyle = edge ? dark : light; ctx.lineWidth = edge ? w + 1.6 / s : w; ctx.stroke(p.path) }
    if (s > .8) { ctx.globalAlpha = Math.min(1, (s - .8) * 2.5); for (const r of paths.roofs) { ctx.fillStyle = r.color; ctx.fill(r.path) } ctx.globalAlpha = 1 }
    ctx.globalAlpha = .7; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(dim, RECT.x0, RECT.z0, W, H); ctx.globalAlpha = 1
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const [hx, hy] = cam.toScreen(...HOME)
    for (const [text, lx, lz, cls] of land.labels) {
      const L = LABEL[cls]; if (!L || s < L[2]) continue
      const known = explored(open(), lx, lz); if (!known && cls !== 'big') continue
      let [sx, sy] = cam.toScreen(lx, lz); if (sx < -80 || sy < -20 || sx > size.w + 80 || sy > size.h + 20) continue
      if (Math.abs(sx - hx) < 60 && Math.abs(sy - hy) < 20) sy = hy - 22 // (over the mark, not under it)
      ctx.font = `${L[1]} ${L[0]}px Rubik, sans-serif`; ctx.lineWidth = 4; ctx.strokeStyle = known ? 'rgb(18 34 28 / .82)' : 'rgb(7 13 18 / .6)'; ctx.fillStyle = known ? '#fff' : '#8fa3ad'
      ctx.strokeText(text, sx, sy); ctx.fillText(text, sx, sy)
    }
    for (const m of marks.children) { const [sx, sy] = cam.toScreen(+m.dataset.x, +m.dataset.z); m.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)` }
  }
  function frame(now) {
    raf = 0
    if (!shown) return
    const moving = cam.step(Math.min(.05, (now - last) / 1000)); last = now
    if (moving || dirty) { dirty = false; draw(); wake() }
  }
  const wake = () => { if (!raf && shown) { raf = requestAnimationFrame(frame) } }
  const touch = () => { if (!raf) last = performance.now(); wake() }

  // dots without words: what a mission is called is in the card its dot opens
  function setPins() {
    marks.replaceChildren()
    const mark = (cls, at, html, label, fn) => { const b = document.createElement(fn ? 'button' : 'span'); b.className = 'mark ' + cls; b.dataset.x = at[0]; b.dataset.z = at[1]; b.innerHTML = html; if (fn) { b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', fn) } marks.append(b) }
    mark('home', HOME, '<i></i>')
    for (const p of pins()) mark(`pin ${p.state}`, p.at, '<i></i>', `Uppdrag: ${p.title}`, () => onPin(p.id))
    // (last, over the rest)
    const at = you()
    if (at) mark('you', at, '<i></i>', 'Du är här. Tillbaka till första person', onYou)
    dirty = true; touch()
  }

  // ---------- the hand ----------
  const held = new Map(); let trail = [], gap = 0
  cv.addEventListener('pointerdown', e => { if (e.button) return; cv.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.offsetX, e.offsetY]); trail = []; gap = 0; cv.classList.add('held'); cam.look(cam.at.x, cam.at.z, cam.at.s, true) })
  cv.addEventListener('pointermove', e => {
    const was = held.get(e.pointerId); if (!was) return
    const p = [e.offsetX, e.offsetY]; held.set(e.pointerId, p)
    if (held.size === 1) { cam.drag(p[0] - was[0], p[1] - was[1]); trail.push([e.timeStamp, ...p]); while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift() } else {
      const [a, b] = [...held.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (gap) { cam.zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); Object.assign(cam.at, cam.to) }
      gap = d
    }
    dirty = true; touch()
  })
  const up = e => {
    if (!held.delete(e.pointerId)) return
    gap = 0
    if (held.size) return
    cv.classList.remove('held')
    const a = trail[0], b = trail.at(-1)
    if (!reduce && a && b && b[0] - a[0] > 15 && e.timeStamp - b[0] < 60) { const s = 1000 / (b[0] - a[0]); cam.fling((b[1] - a[1]) * s, (b[2] - a[2]) * s); touch() }
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
  const zoom = (k, x, y) => { cam.zoom(k, x, y); if (reduce) Object.assign(cam.at, cam.to); dirty = true; touch() }
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode === 1 ? 33 : 1))) * (e.ctrlKey ? .012 : .0028)), e.offsetX, e.offsetY) }, { passive: false })
  cv.addEventListener('dblclick', e => zoom(2, e.offsetX, e.offsetY))
  cv.addEventListener('keydown', e => {
    const d = 120 / cam.to.s, go = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key]
    if (go) { e.preventDefault(); cam.look(cam.to.x + go[0], cam.to.z + go[1]); touch() } else if (e.key === '+' || e.key === '=') zoom(1.6); else if (e.key === '-') zoom(1 / 1.6)
  })
  new ResizeObserver(() => {
    const w = box.clientWidth, h = box.clientHeight
    if (!w || !h) return
    dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr)
    cam.resize(w, h)
    if (!fitted) { fitted = true; cam.look(860, 1000, Math.max(.36, h / 1750), true) }
    dirty = true; touch()
  }).observe(box)

  return {
    cam, zoom,
    show(on) { shown = on; if (on) { load(); setPins(); dirty = true; touch() } },
    refresh() { if (land) shade(); setPins() },
    look(x, z, s) { cam.look(x, z, s, reduce); dirty = true; touch() },
    home() { cam.look(HOME[0], HOME[1], 1.6, reduce); dirty = true; touch() },
    get drawn() { return !!img },
  }
}
