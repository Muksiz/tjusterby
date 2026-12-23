// The data center's surfaces, painted at load into two texture arrays (home/surfaces.js paintSurfaces): tone, warmth and
// roughness in one, relief in the other. One material reads them all.
import * as THREE from 'three/webgpu'
import { at, cellsAt, cloud, fr, noise, paintSurfaces, step } from '../home/surfaces.js'
import { DSURF, SURF_NAMES } from './surflist.js'

const cell = { d: 0, edge: 0, id: 0 }, edge = x => Math.min(x, 1 - x)
const PAINT = {
  plain(u, v, o) { const n = cloud(u, v, 5, 401); o.h = n; o.t = .98 + (n - .5) * .07; o.r = (cloud(u, v, 9, 404) - .5) * .16 },
  raised(u, v, o) { const x = fr(u * 2), y = fr(v * 2), id = at(Math.floor(u * 2), Math.floor(v * 2), 411), e = Math.min(edge(x), edge(y)), g = 1 - step(.004, .016, e), s = noise(u, v, 90, 90, 412), scuff = step(.62, .8, cloud(u, v, 4, 413)); o.h = .8 - g * .8 + s * .05; o.t = .97 + (id - .5) * .05 + (s - .5) * .1 - g * .55 - scuff * .08; o.r = scuff * .3 + g * .3 },
  vent(u, v, o) { const x = fr(u * 8), y = fr(v * 8), h = 1 - step(.2, .3, Math.hypot(x - .5, y - .5)), g = 1 - step(.004, .02, Math.min(edge(u), edge(v))); o.h = 1 - h - g * .5; o.t = 1 - h * .88 - g * .5; o.r = h * .4 },
  concrete(u, v, o) { const n = cloud(u, v, 3, 421), p = noise(u, v, 120, 120, 422), hole = step(.86, .92, noise(u, v, 60, 60, 423)), seam = 1 - step(.002, .006, Math.min(edge(fr(u * 2)), edge(v))), run = step(.55, .85, noise(u, v, 30, 2, 424)); o.h = .6 + n * .25 + p * .08 - hole * .3 - seam * .5; o.t = .9 + (n - .5) * .3 + (p - .5) * .08 - hole * .2 - seam * .35 - run * .1; o.w = run * .3; o.r = (n - .5) * .2 },
  ceiling(u, v, o) { const x = fr(u * 2), y = fr(v * 2), e = Math.min(edge(x), edge(y)), bar = 1 - step(.018, .024, e), pore = step(.72, .86, noise(u, v, 130, 130, 431)); o.h = bar ? .9 : .6 - pore * .5; o.t = .98 - pore * .26 * (1 - bar) - (1 - step(.022, .04, e)) * (1 - bar) * .3; o.r = -bar * .3 },
  carpet(u, v, o) { const a = noise(u, v, 70, 70, 441), b = noise(u, v, 26, 26, 442), id = (Math.floor(u * 2) + Math.floor(v * 2)) % 2; o.h = a; o.t = .72 + a * .3 + (b - .5) * .12 + id * .04 },
  wood(u, v, o) { const g = noise(u, v, 4, 70, 451), r = fr(v * 9 + cloud(u, v, 2, 452) * 1.6), l = step(0, .7, r) * (1 - step(.85, 1, r)); o.h = g; o.t = 1.02 - l * .18 + (g - .5) * .16; o.w = l * .4; o.r = (g - .5) * .15 },
  steel(u, v, o) { const g = noise(u, v, 3, 170, 461), c = cloud(u, v, 5, 462); o.h = g; o.t = .96 + (g - .5) * .09; o.r = (c - .5) * .3 + (g - .5) * .14 },
  panel(u, v, o) { const x = fr(u * 2), y = v, s = Math.min(edge(x) * .6, edge(y) * 2.4), g = 1 - step(.003, .01, s), screw = Math.min(...[.04, .96].flatMap(a => [.02, .98].map(b => Math.hypot((x - a) * .6, (y - b) * 2.4)))), d = 1 - step(.008, .014, screw); o.h = .8 - g * .8 + d * .2; o.t = .98 - g * .6 - d * .3 + (cloud(u, v, 4, 471) - .5) * .1; o.r = (cloud(u, v, 6, 472) - .5) * .2 },
  mesh(u, v, o) { const r = Math.floor(v * 6), x = fr(u * 6 + (r % 2) * .5), y = fr(v * 6), h = 1 - step(.28, .4, Math.hypot(x - .5, y - .5)); o.h = 1 - h; o.t = 1 - h * .9; o.r = h * .4 },
  cable(u, v, o) { const x = fr(v * 7 + noise(u, v, 3, 3, 481) * .5), c = Math.sin(x * Math.PI), id = at(Math.floor(v * 7), 0, 482); o.h = c; o.t = .5 + c * .5 + (id - .5) * .2; o.r = -.05 },
  pcb(u, v, o) {
    let line = 0, pad = 0
    for (let k = 0; k < 3; k++) { const n = [12, 24, 40][k], x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = at(i % n, j % n, 490 + k), hor = at(Math.floor(i / 4), j % n, 494 + k) > .55, ver = at(i % n, Math.floor(j / 4), 497 + k) > .62; if (hor && Math.abs(fr(y) - .5) < .13) line = 1; if (ver && Math.abs(fr(x) - .5) < .13) line = 1; if (a > .9) pad = Math.max(pad, 1 - step(.24, .32, Math.hypot(fr(x) - .5, fr(y) - .5))) }
    o.h = .3 + line * .3 + pad * .5; o.t = .84 + line * .34 + pad * .9 + noise(u, v, 60, 60, 489) * .06; o.w = pad * 1.6 + line * .15; o.r = -pad * .1
  },
  stone(u, v, o) { const r = Math.floor(v * 4), x = fr(u * 2 + (r % 2) * .5), y = fr(v * 4), id = at(Math.floor(u * 2 + (r % 2) * .5) % 2, r, 501), e = Math.min(edge(x) * 2, edge(y)), g = 1 - step(.01, .05, e), n = cloud(u, v, 7, 502); o.h = .7 - g * .7 + n * .3; o.t = .92 + (id - .5) * .16 + (n - .5) * .2 - g * .42; o.w = (id - .5) * .3 },
  grass(u, v, o) { const a = noise(u, v, 90, 40, 511), b = noise(u, v, 40, 90, 512), c = cloud(u, v, 4, 513); o.h = (a + b) / 2; o.t = .6 + (a + b) * .28 + (c - .5) * .3; o.w = (c - .5) * .7 },
  gravel(u, v, o) { cellsAt(u, v, 18, 521, cell); const s = 1 - step(.2, .62, cell.d); o.h = s * (.5 + cell.id * .5); o.t = .56 + s * (.34 + cell.id * .3); o.w = (cell.id - .5) * .5 },
  boards(u, v, o) { const x = fr(u * 5), id = at(Math.floor(u * 5), 0, 531), lap = 1 - step(.03, .09, edge(x)), g = noise(u, v, 60, 4, 532); o.h = .7 - lap * .7 + g * .12; o.t = .98 + (id - .5) * .14 + (g - .5) * .16 - lap * .45 },
  // a drift of paperclips seen from above: many layers of bent wire
  clips(u, v, o) {
    let h = 0, t = .25
    for (let k = 0; k < 7; k++) { const n = 5, a = k * .9 + .3, i0 = Math.floor(u * n), j0 = Math.floor(v * n); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const ci = (i0 + i + n) % n, cj = (j0 + j + n) % n, cx = i0 + i + at(ci, cj, 541 + k), cy = j0 + j + at(ci, cj, 551 + k), r = a + at(ci, cj, 561 + k) * 6.28, dx = u * n - cx, dy = v * n - cy, x = dx * Math.cos(r) + dy * Math.sin(r), y = -dx * Math.sin(r) + dy * Math.cos(r); let w = 9; for (const [L, R] of [[.42, .17], [.32, .1]]) { const q = Math.hypot(Math.max(0, Math.abs(x) - L), y); w = Math.min(w, Math.abs(q - R)) } if (w < .035) { h = .3 + k * .1; t = .75 + (1 - w / .035) * .5 } } }
    o.h = h; o.t = t; o.r = t < .4 ? .4 : 0
  },
  grid(u, v, o) { const e = Math.min(edge(u), edge(v)), x = Math.min(edge(fr(u * 4)), edge(fr(v * 4))); o.h = .5; o.t = .86 - (e < .008 ? .42 : 0) - (x < .012 ? .14 : 0) + ((Math.floor(u * 4) + Math.floor(v * 4)) % 2) * .05 },
  terrazzo(u, v, o) { cellsAt(u, v, 26, 571, cell); const s = 1 - step(.16, .26, cell.d); o.h = .5; o.t = .96 + s * (cell.id - .5) * .55; o.w = s * (cell.id - .4) * .9 },
  brick(u, v, o) { const r = Math.floor(v * 7), x = fr(u * 2 + (r % 2) * .5), y = fr(v * 7), e = Math.min(edge(x) * 3.6, edge(y)), b = step(.05, .14, e), id = at(Math.floor(u * 2 + (r % 2) * .5) % 2, r, 581), n = noise(u, v, 60, 60, 582); o.h = b * .8 + n * .15; o.t = b ? .86 + id * .24 + (n - .5) * .2 : 1.2; o.w = b ? .1 : -.4 },
  paper(u, v, o) { const l = noise(u, v, 2, 128, 591), k = noise(u, v, 1, 18, 592); o.h = l; o.t = .8 + l * .24 - step(.75, .9, k) * .16; o.w = (k - .5) * .4 },
  velvet(u, v, o) { const n = noise(u, v, 90, 90, 601), c = cloud(u, v, 3, 602); o.h = n; o.t = .8 + (c - .5) * .4 + n * .12 },
  leaf(u, v, o) { cellsAt(u, v, 11, 611, cell); const s = 1 - step(.1, .75, cell.d); o.h = s; o.t = .42 + s * (.5 + cell.id * .3); o.w = (cell.id - .5) * .7 },
  tile(u, v, o) { const e = Math.min(edge(fr(u * 2)), edge(fr(v * 2))), g = 1 - step(.012, .03, e); o.h = 1 - g; o.t = 1 - g * .4 + (at(Math.floor(u * 2), Math.floor(v * 2), 621) - .5) * .06; o.r = g * .7 },
  rust(u, v, o) { const n = cloud(u, v, 5, 631), s = step(.42, .62, n); o.h = .4 + n * .4; o.t = .98 - s * .36 + (noise(u, v, 70, 70, 632) - .5) * .2; o.w = s * 1.9; o.r = s * .3 },
}
export const dcPaintSteps = size => paintSurfaces(size, DSURF, SURF_NAMES.map(k => PAINT[k]))
export function surfaceArrays({ tone, relief }, size, anisotropy) {
  return [tone, relief].map(data => { const t = new THREE.DataArrayTexture(data, size, size, SURF_NAMES.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true; return t })
}
