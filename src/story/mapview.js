// The map on the player's computer: the board from above, drawn on a canvas only when something has changed. What isn't
// open yet is black, but for the missions' dots (regions.js). Drag, wheel, pinch, the arrows and + and - move it (mapcam.js).
import { PLAYER_HOME, homeLocalToWorld } from '../world/playerhome.js'
import { createMapCam } from './mapcam.js'
import { spread } from './mapsheet.js'
import { ROADS, WATER, cornersOf, drawRefinery, kindOf, laneColor, leastOf, roadMarkings, roofColor, townRoofs } from './mapink.js'
import { RECT, darkness, explored } from './regions.js'
import { loadLand } from './view.js'

const HOME = homeLocalToWorld(0, 0), W = RECT.x1 - RECT.x0, H = RECT.z1 - RECT.z0
// the missions' dots and the player's are DOT px wide (story.css), and keep so far apart that each can be seen
const DOT = 22, GAP = DOT + 2
const LABEL = { big: [17, 700, 0], sub: null, v: [13, 600, .42], part: [12, 500, .9], isl: [12, 500, .7] }

// box: the element it fills; hooks: pins() → [{ id, at: [x, z], title, state }], onPin(id), open() → the explored regions' ids;
// you() → where the player is [x, z], or null. Pressed, that dot says "Du", until something else is pressed
export function createMapView(box, { pins, onPin, open, you = () => null, reduce = false }) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { alpha: false }), marks = document.createElement('div')
  cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Karta över Tjusterby, Borgå och Sköldvik. Dra för att flytta, scrolla för att zooma.')
  marks.className = 'marks'; box.append(cv, marks)
  const size = { w: 1, h: 1 }, cam = createMapCam(RECT, size)
  let img = null, land = null, paths = null, dim = null, dimOf = null, dirty = true, shown = false, raf = 0, last = 0, dpr = 1, fitted = false, loading = null
  const say = document.createElement('p'); say.className = 'mapsay'; say.setAttribute('role', 'status'); say.textContent = 'Laddar...'; box.append(say)

  function load() {
    return loading ??= (async () => {
      const im = new Image(); im.src = (import.meta.env?.BASE_URL ?? '/') + 'story/map.webp'
      const [pack] = await Promise.all([loadLand(), im.decode()])
      land = pack.meta; img = globalThis.createImageBitmap ? await createImageBitmap(im) : im
      paths = Object.fromEntries(ROADS.map(([k]) => [k, []]))
      // (a street and its width: the paths of one kind and width together)
      for (const r of land.roads) { const list = paths[kindOf(r)]; let p = list.find(q => q.w === r.w); if (!p) list.push(p = { w: r.w, path: new Path2D() }); r.line.forEach(([x, z], i) => i ? p.path.lineTo(x, z) : p.path.moveTo(x, z)) }
      const lanes = new Map()
      for (const l of land.lanes) {
        const key = l.gravel ? -l.w : l.w
        if (!lanes.has(key)) lanes.set(key, { color: laneColor(l.gravel), w: l.w, path: new Path2D() })
        const { path } = lanes.get(key)
        l.line.forEach(([x, z], i) => i ? path.lineTo(x, z) : path.moveTo(x, z))
      }
      paths.lanes = [...lanes.values()]
      const roofs = new Map()
      function roofAt(x, z, w, d, a, roof) {
        if (!roofs.has(roof)) roofs.set(roof, new Path2D())
        const p = roofs.get(roof)
        cornersOf(x, z, w, d, a).forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q))
        p.closePath()
      }
      for (const [x, z, w, d, , , a, , roof] of [...land.houses, ...land.garages]) roofAt(x, z, w, d, a, roof)
      for (const h of [PLAYER_HOME.house, ...townRoofs(land.town.old, land.town.church)]) roofAt(h.x, h.z, h.w, h.d, h.a, h.roof)
      paths.roofs = [...roofs].map(([c, path]) => ({ color: roofColor(c), path }))
      shade()
      say.hidden = true
      dirty = true; wake()
    })().catch(err => { loading = null; console.error(err); say.textContent = 'Kartan kunde inte laddas.' })
  }
  // what isn't open, a pixel for each square of it: stretched over the map
  function shade() {
    const now = open().join()
    if (now === dimOf) return
    dimOf = now
    const dark = darkness(open())
    dim = dark && document.createElement('canvas')
    if (!dark) return
    dim.width = dark.w; dim.height = dark.h
    const g = dim.getContext('2d'), im = g.createImageData(dark.w, dark.h)
    dark.data.forEach((v, i) => { im.data[i * 4 + 3] = v })
    g.putImageData(im, 0, 0)
  }

  function draw() {
    const { x, z, s } = cam.at, px = s * dpr
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = img ? WATER : '#000'; ctx.fillRect(0, 0, cv.width, cv.height)
    if (!img) return
    const ox = cv.width / 2 - (x - RECT.x0) * px, oz = cv.height / 2 - (z - RECT.z0) * px
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium'
    const kx = img.width / W, kz = img.height / H, u0 = Math.max(0, x - RECT.x0 - size.w / 2 / s), v0 = Math.max(0, z - RECT.z0 - size.h / 2 / s), uw = Math.min(W - u0, size.w / s), vh = Math.min(H - v0, size.h / s)
    ctx.drawImage(img, u0 * kx, v0 * kz, uw * kx, vh * kz, ox + u0 * px, oz + v0 * px, uw * px, vh * px)
    ctx.setTransform(px, 0, 0, px, cv.width / 2 - x * px, cv.height / 2 - z * px); ctx.lineJoin = ctx.lineCap = 'round'
    drawRefinery(ctx)
    if (s > .42) {
      ctx.globalAlpha = Math.min(1, (s - .42) * 2)
      for (const l of paths.lanes) { ctx.strokeStyle = l.color; ctx.lineWidth = Math.max(l.w, .85 / s); ctx.stroke(l.path) }
      ctx.globalAlpha = 1
    }
    for (const edge of [1, 0]) for (const [k, dark, light, from] of ROADS) if (s >= from) for (const p of paths[k]) { const w = Math.max(p.w, leastOf(k) / s); ctx.strokeStyle = edge ? dark : light; ctx.lineWidth = edge ? w + 1.6 / s : w; ctx.stroke(p.path) }
    if (s >= 1.2) roadMarkings(ctx, kind => { for (const p of paths[kind]) ctx.stroke(p.path) })
    if (s > .34) {
      ctx.globalAlpha = Math.min(1, (s - .34) * 2)
      ctx.strokeStyle = '#272c29'; ctx.lineWidth = .5
      for (const r of paths.roofs) { ctx.fillStyle = r.color; if (s >= 1) ctx.stroke(r.path); ctx.fill(r.path) }
      ctx.globalAlpha = 1
    }
    if (dim) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(dim, RECT.x0, RECT.z0, W, H) }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const [hx, hy] = cam.toScreen(...HOME)
    for (const [text, lx, lz, cls] of land.labels) {
      const L = LABEL[cls]; if (!L || s < L[2]) continue
      if (!explored(open(), lx, lz)) continue
      let [sx, sy] = cam.toScreen(lx, lz); if (sx < -80 || sy < -20 || sx > size.w + 80 || sy > size.h + 20) continue
      if (Math.abs(sx - hx) < 60 && Math.abs(sy - hy) < 20) sy = hy - 22 // (over the mark, not under it)
      ctx.font = `${L[1]} ${L[0]}px Rubik, sans-serif`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgb(18 34 28 / .82)'; ctx.fillStyle = '#fff'
      ctx.strokeText(text, sx, sy); ctx.fillText(text, sx, sy)
    }
    const put = (m, [sx, sy]) => { m.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)` }
    // (the missions' give way to the player's)
    const me = dots.you && cam.toScreen(...dots.you.at), at = spread(dots.pins.map(p => cam.toScreen(...p.at)), GAP, me)
    put(dots.home.el, [hx, hy]); dots.pins.forEach((p, i) => put(p.el, at[i])); if (me) put(dots.you.el, me)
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
  const dots = { home: null, pins: [], you: null }, sayYou = on => dots.you?.el.classList.toggle('said', on)
  function setPins() {
    marks.replaceChildren()
    const mark = (cls, at, html, label, fn) => { const b = document.createElement(fn ? 'button' : 'span'); b.className = 'mark ' + cls; b.innerHTML = html; if (fn) { b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', fn) } marks.append(b); return { el: b, at } }
    dots.home = mark('home', HOME, '<i></i>')
    dots.pins = pins().map(p => mark(`pin ${p.state}`, p.at, '<i></i>', `Uppdrag: ${p.title}`, () => { sayYou(false); onPin(p.id) }))
    // (last, over the rest)
    const at = you()
    dots.you = at ? mark('you', at, '<i></i><b>Du</b>', 'Du', () => { sayYou(!dots.you.el.classList.contains('said')) }) : null
    dirty = true; touch()
  }

  // ---------- the hand ----------
  const held = new Map(); let trail = [], gap = 0
  cv.addEventListener('pointerdown', e => { if (e.button) return; sayYou(false); cv.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.offsetX, e.offsetY]); trail = []; gap = 0; cv.classList.add('held'); cam.look(cam.at.x, cam.at.z, cam.at.s, true) })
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
    cam,
    show(on) { shown = on; if (on) { load(); if (land) shade(); setPins(); dirty = true; touch() } },
    refresh() { if (land) shade(); setPins() },
    look(x, z, s) { cam.look(x, z, s, reduce); dirty = true; touch() },
    get drawn() { return !!img },
  }
}
