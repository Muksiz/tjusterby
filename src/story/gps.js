// The GPS in the player's car (docs/story-mode.md): a small piece of the simple map in the corner, turned the way the car
// goes, with the way along the roads to where the player is going (world/gpsroute.js). Nothing on it is ever dark: it is the
// car's, not the player's. It lies in the map's frame, and outside.js tells it where the car is every frame.
//
// It must cost next to nothing: the ground, roads and roofs are drawn once into squares (tiles), at most one a frame, and
// after that a picture is a few of those turned into place, 30 times a second and only when the car has moved.
import { createGuide } from '../world/gpsroute.js'
import { LANE, ROADS, WATER, cornersOf, kindOf, leastOf, roofColor } from './mapink.js'

const { abs, ceil, cos, floor, hypot, max, min, sin } = Math
// TILE: a square's side (the map's units); KEEP: how many are kept; RATE: pictures a second; LOW: how far down the car is;
// NEAR, FAR: px a unit standing still and at FAST units a second; MARGIN: the way's end is held so far inside the edge
export const TILE = 128, KEEP = 32, RATE = 30, LOW = .68, NEAR = 1.6, FAR = 1.05, FAST = 24, MARGIN = 13
const WAY = '#2f8cff', EDGE = '#0b2f5c', PIECE = 12

// the squares a view needs, the nearest first: [[i, j]...]. (cx, cz): the middle of what is seen; r: how far it reaches
export function tilesFor(cx, cz, r) {
  const out = []
  for (let i = floor((cx - r) / TILE); i <= floor((cx + r) / TILE); i++) for (let j = floor((cz - r) / TILE); j <= floor((cz + r) / TILE); j++) {
    const dx = max(i * TILE - cx, 0, cx - (i + 1) * TILE), dz = max(j * TILE - cz, 0, cz - (j + 1) * TILE)
    if (hypot(dx, dz) < r) out.push([i, j, hypot((i + .5) * TILE - cx, (j + .5) * TILE - cz)])
  }
  return out.sort((a, b) => a[2] - b[2])
}
// a place on the picture (px from the car, up is ahead) held within its edges, on the line to it: size { w, h }
export function heldIn(x, y, { w, h }) {
  const right = w / 2 - MARGIN, up = h * LOW - MARGIN, down = h * (1 - LOW) - MARGIN
  const k = min(1, right / max(1e-6, abs(x)), (y < 0 ? up : down) / max(1e-6, abs(y)))
  return [x * k, y * k, k < 1]
}

// the map in pieces with the box each lies in, so that a square only draws its own. map: index.js host's map()
function inkOf({ roads, lanes, houses, garages }) {
  const cut = (pts, w, more) => {
    const out = []
    for (let i = 0; i < pts.length - 1; i += PIECE) { const p = pts.slice(i, i + PIECE + 1); out.push({ ...more, w, p, ...boxOf(p, w / 2 + 2) }) }
    return out
  }
  return {
    roads: ROADS.map(([kind, edge, fill]) => ({ kind, edge, fill, list: roads.filter(r => kindOf(r) === kind).flatMap(r => cut(r.line, r.w)) })),
    lanes: lanes.flatMap(l => cut(l.pts, l.w)),
    roofs: [...houses, ...garages].map(h => { const p = cornersOf(h.x, h.z, h.w ?? 4, h.d ?? 5, h.a ?? 0); return { p, color: roofColor(h.roof ?? 0x6b5a4e), ...boxOf(p, 0) } }),
  }
}
function boxOf(p, m) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (const [x, z] of p) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z) }
  return { x0: x0 - m, x1: x1 + m, z0: z0 - m, z1: z1 + m }
}

// root: what it is put in; map: index.js host's map(). Returns { update(dt, car, to), hide() }
export function createGps(root, map) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { alpha: false }), guide = createGuide(map)
  cv.className = 'gps'; cv.hidden = true; cv.setAttribute('aria-hidden', 'true'); root.append(cv)
  const tiles = new Map(), size = { w: 0, h: 0 }, was = { x: NaN, z: NaN, h: NaN, s: 0, to: null, pts: null }
  let ink = null, dpr = 1, wait = 0, shown = false, scale = NEAR, stale = true, tick = 0
  const measure = () => { if (!cv.clientWidth) return; size.w = cv.clientWidth; size.h = cv.clientHeight; const d = min(2, devicePixelRatio || 1); if (d !== dpr) tiles.clear(); dpr = d; cv.width = Math.round(size.w * dpr); cv.height = Math.round(size.h * dpr); stale = true }
  // (told of its size, never asking for it in a frame)
  new ResizeObserver(measure).observe(cv)

  function tile(i, j) {
    ink ??= inkOf(map)
    const px = NEAR * dpr, n = ceil(TILE * px), c = document.createElement('canvas'), g = c.getContext('2d', { alpha: false }), { G } = map
    c.width = c.height = n
    const x0 = i * TILE, z0 = j * TILE, k = n / TILE, inside = q => q.x1 > x0 && q.x0 < x0 + TILE && q.z1 > z0 && q.z0 < z0 + TILE
    g.fillStyle = WATER; g.fillRect(0, 0, n, n)
    g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); g.lineJoin = g.lineCap = 'round'
    // (a pixel more on each side, so that the squares meet without a seam)
    const a = max(G.x0, x0 - 1), b = max(G.z0, z0 - 1), w = min(G.x0 + G.w, x0 + TILE + 1) - a, h = min(G.z0 + G.h, z0 + TILE + 1) - b
    if (w > 0 && h > 0) g.drawImage(map.cv, a - G.x0, b - G.z0, w, h, a, b, w, h)
    const stroke = (list, color, wide) => { g.strokeStyle = color; for (const q of list) { g.lineWidth = wide(q); g.beginPath(); q.p.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke() } }
    stroke(ink.lanes.filter(inside), LANE, q => max(q.w, 1.3))
    const roads = ink.roads.map(r => ({ ...r, list: r.list.filter(inside) }))
    for (const edge of [1, 0]) for (const r of roads) stroke(r.list, edge ? r.edge : r.fill, q => max(q.w, leastOf(r.kind) / FAR) + (edge ? 1.6 : 0))
    for (const q of ink.roofs) if (inside(q)) { g.fillStyle = q.color; g.beginPath(); q.p.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill() }
    return c
  }
  // the squares round there; one that is missing is made, the nearest first. Whether any still is
  function gather(list) {
    tick++
    let made = false, missing = false
    for (const [i, j] of list) {
      const key = `${i},${j}`, t = tiles.get(key)
      if (t) t.used = tick; else if (made) missing = true; else { tiles.set(key, { c: tile(i, j), i, j, used: tick }); made = true }
    }
    if (tiles.size > KEEP) { const old = [...tiles].filter(([, t]) => t.used !== tick).sort((a, b) => a[1].used - b[1].used); for (const [k] of old.slice(0, tiles.size - KEEP)) tiles.delete(k) }
    return missing
  }

  function draw(car, to, way) {
    const s = scale * dpr, fx = cos(car.h), fz = -sin(car.h), ox = cv.width / 2, oy = cv.height * LOW
    // (the map's x and z on the picture, turned so that the car's nose points up)
    const A = -fz * s, B = -fx * s, C = fx * s, D = -fz * s, place = () => ctx.setTransform(A, B, C, D, ox - A * car.x - C * car.z, oy - B * car.x - D * car.z)
    const mid = (LOW - .5) * size.h / scale, list = tilesFor(car.x + fx * mid, car.z + fz * mid, hypot(size.w, size.h) / 2 / scale)
    const missing = gather(list)
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = WATER; ctx.fillRect(0, 0, cv.width, cv.height)
    place()
    // (drawn a hair larger: no seams between them when turned)
    for (const [i, j] of list) { const t = tiles.get(`${i},${j}`); if (t) ctx.drawImage(t.c, i * TILE - .15, j * TILE - .15, TILE + .3, TILE + .3) }
    const reach = (size.w + size.h) / scale
    if (way) {
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.beginPath(); ctx.moveTo(way.at[0], way.at[1])
      for (let i = 0; i < way.pts.length; i++) { if (way.s[i] <= way.from) continue; ctx.lineTo(way.pts[i][0], way.pts[i][1]); if (way.s[i] > way.from + reach * 2) break }
      ctx.strokeStyle = EDGE; ctx.lineWidth = 7.5 / scale; ctx.stroke(); ctx.strokeStyle = WAY; ctx.lineWidth = 5 / scale; ctx.stroke()
      // from the car to the road, and from the road to the place itself: dots
      const end = way.pts.at(-1)
      ctx.setLineDash([.01, 7 / scale]); ctx.lineWidth = 4 / scale; ctx.beginPath()
      if (way.off) { ctx.moveTo(way.at[0], way.at[1]); ctx.lineTo(car.x, car.z) }
      ctx.moveTo(end[0], end[1]); ctx.lineTo(to.x, to.z); ctx.stroke(); ctx.setLineDash([])
    }
    ctx.setTransform(dpr, 0, 0, dpr, ox, oy)
    if (to) {
      const dx = (to.x - car.x) * scale, dz = (to.z - car.z) * scale, [x, y] = heldIn(-fz * dx + fx * dz, -fx * dx - fz * dz, size)
      ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#0d3226'; ctx.stroke()
    }
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7.5, 8); ctx.lineTo(0, 4); ctx.lineTo(-7.5, 8); ctx.closePath()
    ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgb(10 20 16 / .85)'; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fill()
    return missing
  }

  return {
    // every frame at the wheel. car: { x, z, h, v }; to: { x, z } where the player is going, or null
    update(dt, car, to) {
      if (!shown) { shown = true; cv.hidden = false; stale = true; wait = 0 }
      wait -= dt
      if (wait > 0 || !size.w) return
      const t = 1 / RATE; wait = max(0, wait + t)
      const want = NEAR + (FAR - NEAR) * min(1, abs(car.v) / FAST)
      scale += (want - scale) * min(1, t * 1.5)
      const way = guide.step(t, car, to), pts = way?.pts ?? null
      if (!stale && hypot(car.x - was.x, car.z - was.z) < .02 && abs(car.h - was.h) < .002 && abs(scale - was.s) < .001 && was.to === to && was.pts === pts) return
      was.x = car.x; was.z = car.z; was.h = car.h; was.s = scale; was.to = to; was.pts = pts
      stale = draw(car, to, way)
    },
    // (its squares go with it: they are soon drawn again)
    hide() { if (!shown) return; shown = false; cv.hidden = true; tiles.clear() },
  }
}
