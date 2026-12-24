// What the first-person places show of the map round them (world/home/homeworld.js, world/oil/oilworld.js: surroundings), from the
// files scripts/storyview.js baked, so the story never has to build the board.
import { CHUNK } from '../world/treechunks.js'
import { KINDS as LANES } from '../world/lanes.js'
import { gridAt, loadPack } from './pack.js'

const base = import.meta.env?.BASE_URL ?? '/'
const treesOf = a => {
  const cells = new Map()
  for (let i = 0; i < a.length; i += 5) { const t = { x: a[i], z: a[i + 1], kind: a[i + 2], s: a[i + 3], a: a[i + 4] }, k = `${Math.floor(t.x / CHUNK)},${Math.floor(t.z / CHUNK)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t) }
  return (i, j) => cells.get(`${i},${j}`) ?? []
}

// round the player's house. pack: home.bin's; picture(rgb, w, h): a canvas of it
export function homeView({ meta, arrays }, picture) {
  const f = meta.free
  return {
    height: gridAt(meta.height, arrays.height, .01), houses: meta.houses, garages: meta.garages, roads: meta.roads, lanes: meta.lanes, G: meta.G, idx: arrays.kinds,
    plant: treesOf(arrays.trees), cv: picture(arrays.rgb, meta.G.w, meta.G.h),
    free(x, z) { const i = Math.round((x - f.x0) / f.step), j = Math.round((z - f.z0) / f.step); return i >= 0 && j >= 0 && i < f.w && j < f.w && arrays.free[j * f.w + i] === 1 },
  }
}
// the whole board, coarse, for the refinery. pack: land.bin's
export function landView({ meta, arrays }) {
  const { G, kindStep: K, height: { w } } = meta, idx = new Uint8Array(G.w * G.h)
  for (let j = 0; j < G.h; j++) for (let i = 0, o = j * G.w, r = Math.floor(j / K) * w; i < G.w; i++) idx[o + i] = arrays.kinds[r + Math.floor(i / K)]
  const box = ([x, z, w, d, h, rh, a, wall, roof]) => ({ x, z, w, d, h, rh, a, wall, roof })
  return { height: gridAt(meta.height, arrays.height, .01), houses: meta.houses.map(box), garages: meta.garages.map(box), roads: meta.roads, lanes: [], G, idx, plant: treesOf(arrays.trees), free: () => true, cv: null }
}
// the same for where one looks out on more than the woods, the player's house and the simhall: the houses' own sorts, the old
// town, the cathedral, the small roads, and the ground's picture. cv: map.webp, or none
export function townView(pack, cv = null) {
  const v = landView(pack), { town: t, lanes } = pack.meta, gravel = LANES.findIndex(k => k.tex === 1), paved = LANES.findIndex(k => k.tex === 0)
  if (t) v.houses.forEach((h, i) => { const [kind, style] = t.sorts[t.sort[i]]; if (kind) h.kind = kind; if (style) h.style = style })
  return { ...v, cv, oldTown: t?.old ?? [], church: t?.church ?? null, lanes: lanes.map(l => ({ w: l.w, kind: l.gravel ? gravel : paved, pts: l.line })) }
}

const canvas = (rgb, w, h) => {
  const c = document.createElement('canvas'), g = c.getContext('2d'), im = g.createImageData(c.width = w, c.height = h)
  for (let i = 0, o = 0; i < rgb.length; i += 3, o += 4) { im.data[o] = rgb[i]; im.data[o + 1] = rgb[i + 1]; im.data[o + 2] = rgb[i + 2]; im.data[o + 3] = 255 }
  g.putImageData(im, 0, 0)
  return c
}
let land = null
// (kept: the computer's map and the places all read it)
export const loadLand = () => land ??= loadPack(base + 'story/land.bin').catch(err => { land = null; throw err })
// (without what fails to come rather than not at all)
const orNone = p => p.catch(err => { console.error(err); return null })
const loadPicture = async () => { const im = new Image(); im.src = base + 'story/map.webp'; await im.decode(); return im }
export const loadTown = async () => { const [p, cv] = await Promise.all([orNone(loadLand()), orNone(loadPicture())]); return p && townView(p, cv) }
// the land round the house, and the rest of the board beyond it (world/home/homevista.js map.far)
export const loadHome = async () => { const [p, far] = await Promise.all([loadPack(base + 'story/home.bin'), loadTown()]), v = homeView(p, canvas); return far ? { ...v, far } : v }
