// What the simple maps of the four levels are made of (the pause menu's Karta inside a level, docs/story-mode.md). Each
// level's own is beside its plan (bath/bathmap.js, cabin/cabinmap.js, oil/oilmap.js, datacenter/dcmap.js); levelmap.js draws
// them. No DOM, no three.js (tests/levelmap.test.js).
//
// A level's map is { where(st), sheet({ seen, st, look, floor, cleared, marks }) }:
//   where(st)   which part of it somebody is in ({ id }), from the place's state(); null: none of them
//   sheet(...)  marks: what there is to do there (activities.js). What is shown: { areas: [{ id, name, shapes, here }], under, over: shapes below and above them, dot: [x, y] or
//               null, say: what the heading says, titles: [{ name, at: [x, y] }] over its parts, beside: names may stand beside what they are of, blank: a white page, floors: [{ at, label, here }], floor: the one shown,
//               marks: those of the marks that are on it, each with at: [x, y] on the sheet, and faint: in a room not been in yet }
// seen: the ids of what the player has visited. Nothing else is on it.
//
// A shape is { s: how it looks, p: [[x, y]...] } or { s, c: [x, y, r] }. s: 'floor' (a room), 'yard' (open ground), 'water',
// 'green', 'road', 'thing', 'hidden' (dashed); and lines, w wide (0: a hair): 'wall', 'way' (an opening through a wall; path: a way of its own). far: it goes on past the edge

export const box = ([x0, x1, y0, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
// moved to its place on the sheet: k times as big, (x, y) being where its own 0, 0 comes
export const moved = (shapes, { k = 1, x = 0, y = 0 }) => shapes.map(q => q.c ? { ...q, c: [q.c[0] * k + x, q.c[1] * k + y, q.c[2] * k] } : { ...q, p: q.p.map(([a, b]) => [a * k + x, b * k + y]), ...(q.w ? { w: q.w * k } : {}) })
export const movedPoint = ([a, b], { k = 1, x = 0, y = 0 }) => [a * k + x, b * k + y]
// how far shapes reach: [x0, x1, y0, y1]
export function reach(shapes) {
  const o = [Infinity, -Infinity, Infinity, -Infinity], at = (x, y, r = 0) => { o[0] = Math.min(o[0], x - r); o[1] = Math.max(o[1], x + r); o[2] = Math.min(o[2], y - r); o[3] = Math.max(o[3], y + r) }
  for (const q of shapes) if (q.c) at(...q.c); else for (const [x, y] of q.p) at(x, y)
  return o
}
// all that is on a sheet, with room for the dot
export function reachOf(sheet) {
  const all = [...sheet.under ?? [], ...sheet.areas.flatMap(a => a.shapes), ...sheet.over ?? [], ...(sheet.titles ?? []).map(t => ({ c: [...t.at, 0] })), ...[sheet.dot, ...(sheet.marks ?? []).map(m => m.at)].filter(Boolean).map(p => ({ c: [...p, 0] }))]
  const near = all.filter(q => !q.far)
  return near.length ? reach(near) : [-1, 1, -1, 1]
}
// the board the view moves over: what is on the sheet and its margins ([top, side, bottom] in px), in the window's own
// shape, so that all of it is in sight at the farthest
export function boardOf([x0, x1, y0, y1], size, [top, side, bottom], least = 1) {
  const w = Math.max(x1 - x0, least), h = Math.max(y1 - y0, least), s = Math.min(Math.max(40, size.w - 2 * side) / w, Math.max(40, size.h - top - bottom) / h)
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + (bottom - top) / 2 / s, W = size.w / s, H = size.h / s
  return { x0: cx - W / 2, x1: cx + W / 2, z0: cy - H / 2, z1: cy + H / 2, s }
}

// ---------- marks ----------
// what there is to do, put on the sheet: to(at) is where it is on it, or null for not on it
export const marksOn = (marks, to) => marks.flatMap(m => { const at = m.at && to(m.at); return at ? [{ ...m, at }] : [] })
// marks in px that lie nearer each other than gap, moved just so far apart that each can be seen and pressed. The first of
// them gives way as much as the last, so the same marks always come out the same;
// still: a point (the player's dot) that they give way to and that stays
export function spread(points, gap, still = null) {
  const out = points.map(p => [...p]), all = still ? [...out, [...still]] : out, fixed = still ? out.length : -1
  for (let n = 0, moved = true; moved && n < 24; n++) {
    moved = false
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j]; let x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y)
      if (d > gap - .5) continue
      if (d < .01) { x = 1; y = 0; d = 1 }
      const k = (gap - Math.hypot(b[0] - a[0], b[1] - a[1])) / d, h = j === fixed ? 1 : .5; a[0] -= x * k * h; a[1] -= y * k * h; b[0] += x * k * (1 - h); b[1] += y * k * (1 - h); moved = true
    }
  }
  return out
}

// ---------- names ----------
// a name in one, two or three lines, as even as they can be
export function linesOf(name) {
  const w = name.split(' '), out = [[name]]
  if (w.length > 1) out.push(Array.from({ length: w.length - 1 }, (_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]).sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0])
  if (w.length > 2) out.push([w[0], w.slice(1, -1).join(' '), w.at(-1)])
  return out
}
// Where the names go: as many as there is room for, none over another, the room one is in first and then the biggest.
// list: [{ id, name, here, box: [x0, x1, y0, y1] in px }]; taken: boxes to keep off; wide(text, px): how wide it is.
// beside: a name too long for its place may stand by it, once for all of that name and not on anything else. Returns [{ id, lines, px, x, y, turned }]
export function placeNames(list, { wide, size, taken = [], beside = false }) {
  const out = [], said = new Set(), used = [...taken], free = b => b[0] >= 2 && b[1] <= size.w - 2 && b[2] >= 2 && b[3] <= size.h - 2 && !used.some(u => u[0] < b[1] && u[1] > b[0] && u[2] < b[3] && u[3] > b[2])
  // (what a name beside its place must keep off: the others, but not one that lies round it)
  const over = (b, q) => list.some(o => o !== q && !o.line && o.box[0] < b[1] && o.box[1] > b[0] && o.box[2] < b[3] && o.box[3] > b[2] && !(o.box[0] <= q.box[0] && o.box[1] >= q.box[1] && o.box[2] <= q.box[2] && o.box[3] >= q.box[3]))
  const area = q => (q.box[1] - q.box[0]) * (q.box[3] - q.box[2])
  for (const q of [...list].sort((a, b) => !!b.here - !!a.here || area(b) - area(a))) {
    const [x0, x1, y0, y1] = q.box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, tries = []
    for (const px of [14, 12.5, 11, 10]) for (const lines of linesOf(q.name)) {
      const w = Math.max(...lines.map(t => wide(t, px))) + 4, h = lines.length * px * 1.2 + 2
      for (const turned of [false, true]) {
        const a = turned ? h : w, b = turned ? w : h
        if (a <= x1 - x0 + 7 && b <= y1 - y0) for (const at of [cy, cy - (y1 - y0) / 4, cy + (y1 - y0) / 4]) if (at - b / 2 >= y0 && at + b / 2 <= y1) tries.push([turned ? 1 : 0, { lines, px, x: cx, y: at, turned }, [cx - a / 2, cx + a / 2, at - b / 2, at + b / 2]])
        if (beside && px === 11 && !turned && !said.has(q.name)) for (const [x, y] of [[cx, y1 + b / 2 + 2], [cx, y0 - b / 2 - 2], [x1 + a / 2 + 3, cy], [x0 - a / 2 - 3, cy]]) tries.push([2, { lines, px, x, y, turned }, [x - a / 2, x + a / 2, y - b / 2, y + b / 2]])
      }
    }
    const found = tries.sort((a, b) => a[0] - b[0]).find(t => free(t[2]) && (t[0] < 2 || q.here || !over(t[2], q)))
    if (found) { used.push(found[2]); said.add(q.name); out.push({ id: q.id, ...found[1] }) }
  }
  return out
}

// ---------- what has been visited ----------
// S.maps in the story's save: { seen: { level: [id...] }, looks: how many times the data center's has been opened }
export const freshMaps = () => ({ seen: {}, looks: 0 })
export function restoreMaps(k) {
  const o = freshMaps()
  if (!k || typeof k !== 'object') return o
  if (Number.isInteger(k.looks) && k.looks > 0) o.looks = k.looks
  if (k.seen && typeof k.seen === 'object') for (const [level, ids] of Object.entries(k.seen)) if (Array.isArray(ids)) o.seen[level] = [...new Set(ids.filter(id => typeof id === 'string'))]
  return o
}
// whether it was new
export function visit(maps, level, id) {
  const list = maps.seen[level] ??= []
  if (!id || list.includes(id)) return false
  list.push(id)
  return true
}
