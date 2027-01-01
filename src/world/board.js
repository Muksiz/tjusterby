// A simplified board's files read and its land made ready, shared by the main map (index.js) and Lovisa (lovisa.js,
// issue #148): what scripts/worldmap.js wrote into public/map/<board>/, the ground picture coloured, what kind
// of ground is where, the roads' surfaces and the railway's profile over them.
import { heightBytes } from '../map/store.js'
import { MAPS } from './scale.js'
import { makeGrid, fieldAt } from './ground.js'
import { boardJob, boardHeights, boardWetness } from './boarddata.js'
import { paintColours, KIND_ALPHA, KINDS } from './paint.js'
import { ALPHA } from '../map/style.js'
import { railProfile, pointGrid, spaced } from './rail.js'

async function inflate(buf) {
  const ds = new DecompressionStream('deflate'), out = new Response(new Blob([buf]).stream().pipeThrough(ds))
  return await out.arrayBuffer()
}
function loadImage(url) {
  return new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => fail(new Error('could not load ' + url)); im.src = url })
}

// The board's files: { S, meta, N (the road network), hlist (the houses), lanes (the small roads, lanes.js: the main
// map's only), places, ground0(x, z) (the height grid),
// wlev (the lakes' and rivers' levels, Int16 hundredths), G (the ground picture's frame), idx (its kinds, paint.js
// KINDS, a byte a pixel: change them before paintBoard), cv (the canvas it is painted on) }
// breathe (slices.js): the board is loaded while the game runs: the array work in a worker of its own, the rest a band of
// the picture at a time. Its ground must not be changed before paintLoaded, as its colours come with it; edited: it will be (the
// main map's), and paintEdited works the colours out when it has been
const BAND = 64
function inWorker(job) {
  if (typeof Worker === 'undefined') return Promise.resolve(boardJob(job))
  return new Promise(ok => {
    const w = new Worker(new URL('./boardworker.js', import.meta.url), { type: 'module' })
    w.onmessage = e => { w.terminate(); ok(e.data) }
    // (no worker after all: here, with the frames it costs)
    w.onerror = w.onmessageerror = () => { w.terminate(); ok(boardJob(job)) }
    w.postMessage(job)
  })
}
// (rect, base: the board's frame and where its files are, for a map that isn't one of MAPS, the intro film's strip of the main one: cinematics/game-intro/film/world.js)
export async function loadBoard(id, onFile, { breathe = null, edited = false, rect = null, base = import.meta.env.BASE_URL + 'map/' + id + '/' } = {}) {
  const S = rect ?? MAPS[id]
  async function file(name) {
    const response = await fetch(base + name)
    if (!response.ok) throw new Error(`Map file ${id}/${name} returned HTTP ${response.status}`)
    return response
  }
  const meta = await (await file('meta.json')).json()
  let done = 0
  const files = meta.lanes ? 7 : 6
  const track = p => onFile ? p.then(v => { onFile(++done, files); return v }) : p
  const [N, hlist, places, hbuf, wbuf, image, lanes] = await Promise.all([
    track(file(meta.roads).then(r => r.json())),
    track(file(meta.houses).then(r => r.json())),
    track(file(meta.places).then(r => r.json())),
    // (heightBytes: a .bin as it is, or as base64 in a .json where a host serves no .bin files, the preview)
    track(heightBytes(file, meta.height.file).then(b => meta.height.deflated ? inflate(b) : b)),
    track(heightBytes(file, meta.water.file).then(b => meta.water.deflated ? inflate(b) : b)),
    track(loadImage(base + meta.ground.file)),
    meta.lanes ? track(file(meta.lanes).then(r => r.json())) : [],
  ])
  // (kept in hundredths of a unit: the grid is big; rough shorelines smoothed selectively before lookup)
  const H = meta.height, wlev = new Int16Array(wbuf), height = new Int16Array(hbuf)
  // the ground picture: its kinds in its red channel
  const G = meta.ground, cv = document.createElement('canvas')
  cv.width = G.w; cv.height = G.h
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(image, 0, 0)
  const idx = new Uint8Array(G.w * G.h)
  if (breathe) {
    for (let j = 0; j < G.h; j += BAND) {
      const n = Math.min(BAND, G.h - j), px = cx.getImageData(0, j, G.w, n).data
      for (let k = 0, o = j * G.w; k < n * G.w; k++) idx[o + k] = px[k * 4]
      await breathe()
    }
    const data = await inWorker({ part: edited ? 'heights' : 'all', meta, height, wlev, idx: edited ? null : idx })
    return { S, meta, N, hlist, lanes, places, ground0: makeGrid(H, data.heights, .01).at, wlev, G, idx, cv, cx, data }
  }
  const ground0 = makeGrid(H, boardHeights(meta, height, wlev), .01).at
  const raw = cx.getImageData(0, 0, G.w, G.h)
  for (let k = 0; k < idx.length; k++) idx[k] = raw.data[k * 4]
  return { S, meta, N, hlist, lanes, places, ground0, wlev, G, idx, cv, cx, raw }
}

// kindAt and water from the ground picture's kinds alone (no canvas: paintBoard's, and the tests')
export function waterOf(idx, G) {
  const kindAt = (x, z) => { const i = Math.floor(x - G.x0), j = Math.floor(z - G.z0); return i >= 0 && j >= 0 && i < G.w && j < G.h ? KIND_ALPHA[idx[j * G.w + i]] : 0 }
  return { kindAt, water: (x, z) => kindAt(x, z) === ALPHA.water }
}

// The ground picture coloured from its kinds (paint.js; depth(x, z): how deep the water is), and what is where:
// kindAt(x, z) (style.js ALPHA: water, forest, open, hard), water(x, z), wet(x, z) (0 on land to 1 in water, smooth
// across the shore), farm(x, z) (a field), waterY(x, z) (a lake's or river's level, else 0: the sea's)
export function paintBoard(B, depth) {
  const { G, idx, cx, raw } = B
  raw.data.set(paintColours(idx, G.w, G.h, G.x0, G.z0, depth))
  cx.putImageData(raw, 0, 0)
  return boardGround(B, boardWetness(idx, G))
}
// (the same for a board loaded with breathe: its colours laid on the canvas a band at a time)
export async function paintEdited(B, breathe) {
  Object.assign(B.data, await inWorker({ part: 'paint', meta: B.meta, heights: B.data.heights, idx: B.idx }))
  return paintLoaded(B, breathe)
}
export async function paintLoaded(B, breathe) {
  const { G, cx, data } = B
  for (let j = 0; j < G.h; j += BAND) {
    const n = Math.min(BAND, G.h - j), px = cx.createImageData(G.w, n)
    px.data.set(data.colours.subarray(j * G.w * 4, (j + n) * G.w * 4))
    cx.putImageData(px, 0, j)
    await breathe()
  }
  return boardGround(B, data.wet)
}
function boardGround({ G, idx, meta, wlev }, wetPx) {
  const at = (x, z) => { const i = Math.floor(x - G.x0), j = Math.floor(z - G.z0); return i >= 0 && j >= 0 && i < G.w && j < G.h ? j * G.w + i : -1 }
  const { kindAt, water } = waterOf(idx, G)
  const wet = fieldAt(wetPx, G.w, G.h, G.x0, G.z0, 1 / 255)
  const farm = (x, z) => { const k = at(x, z); return k >= 0 && KINDS[idx[k]]?.startsWith('farm') === true }
  const waterY = (x, z) => {
    const Wm = meta.water, i = Math.floor(x - Wm.x0), j = Math.floor(z - Wm.z0), v = i >= 0 && j >= 0 && i < Wm.w && j < Wm.h ? wlev[j * Wm.w + i] : -32768
    return v === -32768 ? 0 : v / 100
  }
  return { kindAt, water, wet, farm, waterY }
}

// the houses as the import lists them
// (from: where a house the map editor moved stood on the file's map, mapedit.js editHouses: what is drawn by lot for it,
// its garage, fence, shed and trees, is by that place, so it keeps them)
export const houseList = hlist => hlist.map(row => { const [kind, x, z, w, d, h, a, wall, roof, rh, style] = row, o = { kind, x, z, w, d, h, a, wall, roof, rh, style }; if (row.from) o.from = row.from; return o })
export const lotOf = h => h.from ?? [h.x, h.z]

// L.roadY(x, z, id): street id's own surface at its point nearest (x, z) (its line carries one at every point: a street
// is graded and bridged above the ground), else the ground's
export function roadSurface(L) {
  const byId = new Map(L.roads.map(r => [r.id, r.line]))
  L.roadY = (x, z, id) => {
    const P = id && byId.get(id)
    if (!P || P[0]?.y == null) return L.height(x, z) + .12
    let b = P[0], bd = Infinity
    for (const p of P) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; b = p } }
    return bd < 36 ? b.y : L.height(x, z) + .12
  }
}

// Östbanan's line (railLine, evenly spaced) over this board's ground (rail.js railProfile): up over the big roads (the
// motorway, its ramps and the tertiary streets and up), level with the rest. Sets L.railY, L.railD; returns railProfile's
// result (bankAt: the embankment's top). A road built in the map editor (mapedit.js) it goes over too, whatever its kind,
// and every small road (lanes: lanes.js) that crosses it. (Lovisa's: the main map's goes under
// everything instead, railway.js)
const BANK = 4.5
export function railOn(L, N, railLine, water, { lanes = [] } = {}) {
  const big = r => r.kind === 'e18' || r.segs.some(id => ['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'secondary', 'tertiary'].includes(N.segs[id]?.cls))
  const onLine = pointGrid(railLine), at = p => { let hit = false; onLine(p[0], p[1], 2, k => { hit ||= Math.hypot(railLine[k][0] - p[0], railLine[k][1] - p[1]) < 2 }); return hit }
  // (by where it crosses, the bridge is as long as the embankment beside it would lie on the road, however aslant: BANK)
  const under = (P, w) => { const X = P.filter(at); return X.length ? P.map(p => [p[0], p[1], p.y ?? L.height(p[0], p[1]), w / 2 + (X.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 20) ? BANK : 0), true]) : [] }
  const rp = L.roads.flatMap(r => {
    const drawn = r.segs.some(id => N.segs[id]?.built) ? under(r.line, r.w) : [], b = big(r)
    return drawn.length ? drawn : r.line.map(p => [p[0], p[1], p.y ?? L.height(p[0], p[1]), r.w / 2, b])
  }).concat(lanes.flatMap(l => under(spaced(l.pts, 1), l.w))), near = pointGrid(rp, 10)
  // (a road's surface where the line crosses one: its own height, as the roads are drawn)
  const roadAt = (x, z) => {
    let out = null
    near(x, z, 12, k => { const p = rp[k]; if (Math.hypot(p[0] - x, p[1] - z) < p[3] + 2.5 && (!out || p[4] > out.big || (p[4] === out.big && p[2] > out.y))) out = { y: p[2], big: p[4] } })
    return out
  }
  const R = railProfile(railLine, { ground: L.height, roadAt, water })
  L.railY = R.railY; L.railD = R.railD
  return R
}
