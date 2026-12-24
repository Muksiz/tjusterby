// The small things of every room, set out along its walls, in the corners of its mazes and on its ceiling, where there is
// room for them: nothing is put in a doorway, in another thing or where one could no longer get by. No three.js.
import { dice } from '../../world/datacenter/dckit.js'
import { roomGrid } from '../../world/datacenter/dcrooms.js'
import { ODD, OSIZE } from './odd.js'
import { SIZE } from './props.js'

const OFFICE = ['monstera', 'vantstol', 'vattenautomat', 'arkivskap', 'fikus', 'skrivare', 'hylla', 'kaffehorna', 'papperskorg', 'yucca', 'vantstol1', 'kladhangare', 'brandslackare', 'dokument', 'kartonger', 'golvlampa']
const SHOP = ['kartonger', 'brandslackare', 'kabelvinda', 'verktyg', 'vattenflaskor', 'pall', 'stadvagn', 'kon', 'vantstol1', 'bordsflakt', 'halka', 'hink', 'skap', 'visnad']
// along: what stands along the walls, a gap of so many metres between; corners: what is in a maze's cells, and how often;
// hung: what is on the walls; roof: what is on the ceiling; at: [thing, x, z, turned] set out by hand; wait: where the chair is
export const DRESS = {
  entre: { along: ['fikus', 'vantstol', 'vattenautomat', 'monstera', 'kladhangare', 'vantstol', 'akvarium', 'yucca', 'brandslackare', 'soffbord', 'automat'], gap: 1.1, hung: ['anslagstavla', 'uttag2', 'kamera', 'ramtavla'], roof: 1, at: [['soffbord', 8.6, 90.2, .1], ['vantstol', -10, 84, 0], ['vantstol', -10, 87, Math.PI], ['soffbord', -10, 85.5, 0], ['monstera', -11.6, 85.5, 0], ['halka', -3.2, 81.6, .6], ['hink', -3.8, 81.1, 0], ['vaska', -9.6, 83.3, .3]], wait: [12.6, 76, -.5] },
  hall: { corners: SHOP, share: .3, hung: ['kamera', 'lapp3', 'uttag2'], roof: 1, wait: [-22.5, 46.6, 0] },
  gang: { hung: [], roof: 0 },
  drift: { along: OFFICE, gap: 1, hung: ['kamera', 'ramtavla', 'uttag2', 'lapp1'], roof: 1, wait: [-46, -48.8, -.8] },
  schakt: { along: ['brandslackare', 'vantstol', 'kartonger', 'monstera', 'verktyg', 'vattenautomat', 'kabelvinda', 'kon', 'visnad'], gap: 2.2, hung: ['kamera', 'lapp2'], wait: [-12.6, 12.6, 2.4] },
  kontor: { lean: 1, along: OFFICE, gap: .7, hung: ['anslagstavla', 'uttag2', 'ramtavla', 'brytare', 'barn', 'lapp1'], roof: 1, scatter: [['papperskorg', 8], ['monstera', 9], ['fikus', 6], ['vattenautomat', 5], ['vattenflaskor', 3], ['kartonger', 5], ['skor', 3], ['vaska', 5], ['vantstol1', 4], ['arkivskap', 6], ['kladhangare', 3]], wait: [-22.6, -10, .6] },
  vant: { lean: 1, along: ['vantstol', 'monstera', 'vattenautomat', 'vantstol', 'soffbord', 'automat', 'fikus', 'vantstol', 'papperskorg', 'akvarium', 'yucca', 'kladhangare', 'brandslackare', 'kaffehorna'], gap: .5, hung: ['anslagstavla', 'barn', 'lapp1', 'uttag2'], roof: 1, scatter: [['vaska', 7], ['skor', 6], ['vattenflaskor', 1]] },
  arkiv: { lean: 1, corners: null, hung: [], scatter: [['kartong', 14], ['vantstol1', 4], ['golvlampa', 5], ['kartonger', 6], ['papperskorg', 4], ['visnad', 4], ['blommor', 4], ['skor', 1], ['hink', 2]], wait: [9, -24, 2.2] },
  papper: { corners: ['kartong', 'kartonger', 'dokument', 'vantstol1', 'visnad', 'golvlampa', 'papperskorg', 'kaktus', 'vattenflaskor', 'arkivskap'], share: .34, hung: ['lapp1', 'lapp3', 'barn'], wait: [-25.5, -22.4, 0] },
  trapp1: { hung: [], at: [['fikus', -3.4, 18.6, 0], ['papperskorg', 3.6, 18.4, 0]] },
  skog: { scatter: [['campingstol', 3], ['tomte', 6], ['vantstol1', 5], ['kabelvinda', 7], ['vattenautomat', 3], ['kon', 4], ['monstera', 12], ['fikus', 6], ['brevlada', 1], ['bank', 2], ['verktyg', 2], ['skor', 1]], at: [['campingstol', -59.6, 18.4, -2.4], ['campingstol', -64.6, 14.2, 1], ['vattenflaskor', -65, 17.6, 1], ['skor', -60.8, 19.6, .4]], wait: [-39, 2.4, 1] },
  falt: { corners: ['hobal', 'skottkarra', 'vattenautomat', 'bank', 'hink', 'monstera', 'cykel', 'tomte', 'vantstol', 'kaktus'], share: .16, thin: .7, wait: [36, -18, 1.2] },
  sjo: { quay: [['livboj', -4.6, -21.6, 2.3], ['bank', 4.4, -19.4, -.3], ['vattenautomat', -4.6, -19, .4], ['hink', 3, -21.4, 0], ['halka', -2.6, -20.4, .5], ['yucca', 5.4, -21.4, 0], ['livboj', 4.4, -87, 0], ['vantstol', -3.6, -89.4, 0], ['brandslackare', 31.2, -67, 0], ['bank', 32.6, -60.4, Math.PI], ['monstera', -33.2, -48.4, 0], ['stadvagn', -31.6, -54.6, 0]], ducks: 1, wait: [3.2, -88.8, -.4] },
  krymp: {},
  ror: { corners: SHOP, share: .24, hung: ['lapp2'], wait: [40.5, -44.3, 0] },
  kulvert: { corners: ['hink', 'kon', 'visnad', 'vantstol1', 'kartong', 'halka', 'skor', 'vattenflaskor', 'badanka'], share: .4, hung: ['lapp3', 'barn'], wait: [-40.5, -57.2, 0] },
  kated: { lean: 1, along: ['blommor', 'urna', 'vantstol', 'monstera', 'blommor', 'golvlampa', 'vattenautomat', 'urna', 'fikus', 'kladhangare'], gap: 1.6, hung: ['psalmtavla', 'lapp1'], scatter: [['blommor', 14]], wait: [12.4, -30, -1.2] },
  by: { scatter: [['brevlada', 9], ['cykel', 6], ['skottkarra', 4], ['bank', 7], ['tomte', 14], ['urna', 9], ['hobal', 6], ['vattenautomat', 4], ['monstera', 5], ['vantstol', 3], ['hink', 4], ['vaska', 2]], wait: [53, 3.4, 2.4] },
  olad: { scatter: [['vantstol1', 6], ['monstera', 8], ['vattenautomat', 5], ['kontorslada', 0], ['fikus', 5], ['kon', 8], ['cykel', 2]], wait: [-30, -9, 1] },
  kontor2: { lean: 1, scatter: [['monstera', 5], ['vattenautomat', 2], ['skor', 3], ['papperskorg', 4]], wait: [11.6, 58, -2] },
  hack: { corners: ['bank', 'urna', 'tomte', 'vantstol1', 'skottkarra', 'fontan', 'blommor', 'hink', 'monstera'], share: .3, wait: [22.5, -45.4, 0] },
  gem: { scatter: [['vantstol1', 6], ['monstera', 7], ['vattenautomat', 4], ['skrivare', 3], ['papperskorg', 5], ['kartonger', 5], ['skor', 2], ['fikus', 3], ['kon', 4]], sunk: 1, wait: [-38, 5, 1.4] },
  kret: { scatter: [['skor', 1], ['vantstol1', 2]], wait: [31, 6.5, 2.6] },
  rod: { along: ['vantstol', 'monstera', 'golvlampa', 'vantstol1', 'blommor', 'urna'], gap: 2.6 },
  glas: { corners: ['vantstol1', 'monstera', 'vattenautomat', 'kaktus', 'akvarium', 'blommor', 'golvlampa'], share: .22, wait: [13.5, -46.4, 0] },
  trapp4: { hung: [], at: [['visnad', -3.4, 18.6, 0], ['vantstol1', 3.5, 18.5, 0]] },
  vit: { at: [['vattenautomat', -4.5, 9, .5]], wait: [-7, 2, 1.1] },
}
const HALF = { hall: .6, papper: .5, ror: .56, kulvert: .3, hack: .5, glas: .1, falt: .85 }
export function dress(K, r, doors) {
  const D = DRESS[r.id]
  if (!D) return
  const rnd = dice(r.box[0] * 7 + r.box[3] + 311), [x0, x1, z0, z1] = r.box, G = 2, grid = new Map(), keep = []
  const add = s => { for (let i = Math.floor(s.x0 / G); i <= Math.floor(s.x1 / G); i++) for (let k = Math.floor(s.z0 / G); k <= Math.floor(s.z1 / G); k++) { const q = i * 4096 + k; let l = grid.get(q); if (!l) grid.set(q, l = []); l.push(s) } }
  // (the levels' heights are the world's, but a room is laid out from 0: what is met is compared from its floor)
  const y0 = K.world(0, 0, 0)[1]
  for (const s of r.solids) if (s.y1 > y0 + .06 && s.y0 < y0 + 1.9) add(s)
  for (const m of r.movers ?? []) add({ x0: m.x - 1.4, x1: m.x + 4.4, z0: m.z - .6, z1: m.z + .6 })
  for (const d of doors) keep.push([d.side === 'w' ? x0 : d.side === 'e' ? x1 : d.at, d.side === 'n' ? z0 : d.side === 's' ? z1 : d.at, 1.2 + d.w / 2])
  for (const s of r.spots) keep.push([s.x, s.z, Math.min(.9, s.r * .5)])
  // room for w × d round (x, z), and to get by it
  const free = (x, z, w, d, gap = .08) => {
    if (x - w / 2 < x0 || x + w / 2 > x1 || z - d / 2 < z0 || z + d / 2 > z1 || keep.some(([a, b, q]) => Math.hypot(Math.max(0, Math.abs(a - x) - w / 2), Math.max(0, Math.abs(b - z) - d / 2)) < q)) return false
    for (let i = Math.floor((x - w / 2 - gap) / G); i <= Math.floor((x + w / 2 + gap) / G); i++) for (let k = Math.floor((z - d / 2 - gap) / G); k <= Math.floor((z + d / 2 + gap) / G); k++) for (const s of grid.get(i * 4096 + k) ?? []) if (x + w / 2 + gap > s.x0 && x - w / 2 - gap < s.x1 && z + d / 2 + gap > s.z0 && z - d / 2 - gap < s.z1) return false
    return true
  }
  const put = (m, x, z, ry, o = {}) => { const [w, d] = SIZE[m], t = Math.abs(Math.sin(ry)) > .7, a = t ? d : w, b = t ? w : d, h = r.ground ? Math.max(0, r.ground(x, z)) : 0; K.put(m, x, h - (o.sunk ?? 0), z, { ry, rz: o.rz ?? 0 }); add({ x0: x - a / 2, x1: x + a / 2, z0: z - b / 2, z1: z + b / 2 }) }
  // the strange ones first, each as near to where it was thought as there is room (odd.js)
  for (const [m, ax, az, ry, o = {}] of ODD[r.id] ?? []) {
    if (o.level !== undefined && o.level !== y0) continue
    const [w, d] = OSIZE[m] ?? SIZE[m] ?? [1, 1], k = o.s ?? 1, t = Math.abs(Math.sin(ry)), c = Math.abs(Math.cos(ry)), a = (w * c + d * t) * k, b = (w * t + d * c) * k, up = o.y ?? 0
    let x = ax, z = az
    if (!o.free) { let ok = false; for (let q = 0; q < 420 && !ok; q++) { const e = q * .055, f = q * 2.4; x = ax + Math.cos(f) * e; z = az + Math.sin(f) * e; ok = free(x, z, a, b, o.gap ?? .72) } if (!ok) throw new Error(`no room for ${m} in ${r.id}`) }
    const h = r.ground && !o.level ? Math.max(0, r.ground(x, z)) : 0
    K.put(m, x, h + up, z, { ry: o.live === 'foljer' ? 0 : ry, rx: o.rx ?? 0, rz: o.rz ?? 0, s: k, tint: o.tint, group: o.live, solid: !o.free && !o.live })
    if (!o.free) add({ x0: x - a / 2, x1: x + a / 2, z0: z - b / 2, z1: z + b / 2 })
    if (o.say) { const [prompt, title, text] = o.say, e = o.free ? .1 : (d * k) / 2 + .55, sx = x + Math.sin(ry) * e, sz = z + Math.cos(ry) * e; K.spot(`udda ${m}`, sx, r.ground ? Math.max(0, r.ground(sx, sz)) : 0, sz, o.r ?? 1.4, prompt, { title, text }) }
  }
  if (D.wait) { const [x, z, ry] = D.wait; put('vantplats', x, z, ry); K.spot(`vanta`, x + Math.sin(ry) * .6, r.ground ? Math.max(0, r.ground(x, z)) : 0, z + Math.cos(ry) * .6, 1.1, 'Rör vid vattenglaset', { title: 'Väntplatsen', text: WAIT[Object.keys(DRESS).indexOf(r.id) % WAIT.length] }) }
  for (const [m, x, z, ry] of [...D.at ?? [], ...D.quay ?? []]) put(m, x, z, ry)
  // round the walls
  const sides = [[x0, x1, z0, 0, 1], [x0, x1, z1, 0, -1], [z0, z1, x0, 1, 0], [z0, z1, x1, -1, 0]]
  let n = Math.floor(rnd() * 5)
  if (D.along) for (const [a, b, w, nx, nz] of sides) for (let t = a + .7; t < b - .7;) {
    const m = D.along[n % D.along.length], [l, d] = SIZE[m], u = t + l / 2, x = nx ? w + nx * (d / 2 + .05) : u, z = nx ? u : w + nz * (d / 2 + .05), ry = nx ? nx * Math.PI / 2 : nz > 0 ? 0 : Math.PI
    if (free(x, z, nx ? d : l, nx ? l : d, .04) && free(x + nx * .8, z + nz * .8, .6, .6, 0)) { put(m, x, z, ry); n++; t += l + D.gap * (.5 + rnd()) } else t += .5
  }
  if (D.hung?.length) for (const [a, b, w, nx, nz] of sides) for (let t = a + 1.5; t < b - 1; t += 2.2 + rnd() * 3) {
    const m = D.hung[n++ % D.hung.length], x = nx ? w + nx * .012 : t, z = nx ? t : w + nz * .012
    if (keep.some(([p, q, e]) => Math.hypot(p - x, q - z) < e + .3)) continue
    K.put(m, x, { uttag2: .32, brytare: 1.15, kamera: Math.min(r.h - .45, 3.2) }[m] ?? 1.62, z, { ry: nx ? nx * Math.PI / 2 : nz > 0 ? 0 : Math.PI })
  }
  // in the mazes: beside a wall, never so that the way is shut
  if (D.corners && r.walls) {
    const { p } = roomGrid(r), H = HALF[r.id]
    for (const [list, across] of [[r.walls.x, true], [r.walls.z, false]]) for (const [i, j] of list) for (const s of [-1, 1]) {
      if (rnd() > D.share) continue
      const m = D.corners[n++ % D.corners.length], [l, d] = SIZE[m]; if (d > p - H * 2 - .75) continue
      const off = (rnd() - .5) * Math.max(0, p - l - 1.4), a = H + d / 2 + .04, x = x0 + (across ? (i + .5) * p + off : (i + 1) * p + s * a), z = z0 + (across ? (j + 1) * p + s * a : (j + .5) * p + off), t = !across
      if (!free(x, z, t ? d : l, t ? l : d, .02)) continue
      // (0.75 m left to pass in, on its open side)
      const e = d / 2 + .4; if (!free(x + (t ? s * e : 0), z + (t ? 0 : s * e), .72, .72, 0)) continue
      put(m, x, z, across ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2)
    }
  }
  if (D.scatter) for (const [m, count] of D.scatter) for (let i = 0, k = 0; i < count && k < 60; k++) {
    const [w, d] = SIZE[m] ?? [1, 1], e = Math.hypot(w, d), x = x0 + 1 + rnd() * (x1 - x0 - 2), z = z0 + 1 + rnd() * (z1 - z0 - 2)
    if (!free(x, z, e, e, D.lean ? .1 : .72)) continue
    // indoors nobody leaves a thing in the middle of the floor: it is pushed up against what is nearest on one side
    if (D.lean) {
      const side = Math.floor(rnd() * 4), ry = side * Math.PI / 2, dx = Math.round(Math.sin(ry)), dz = Math.round(Math.cos(ry)), a = side % 2 ? d : w, b = side % 2 ? w : d
      let u = 0; while (u < 5 && free(x - dx * (u + .08), z - dz * (u + .08), a, b, .03)) u += .08
      const X = x - dx * u, Z = z - dz * u
      if (u < 5 && free(X, Z, a, b, .03) && free(X + dx * (a + .8) / 2, Z + dz * (b + .8) / 2, .8, .8, 0)) { put(m, X, Z, ry); i++ }
      continue
    }
    put(m, x, z, rnd() * 6.28, D.sunk ? { sunk: rnd() * .3, rz: (rnd() - .5) * .5 } : {}); i++
  }
  if (D.ducks) for (let i = 0; i < 9; i++) { const x = x0 + 6 + rnd() * 56, z = z0 + 8 + rnd() * 56; K.put('badanka', x, r.water - .02, z, { ry: rnd() * 6, s: i ? 1 : 9, solid: false }) }
  if (D.roof) for (let x = x0 + 1.5, i = 0; x < x1; x += 3.6) for (let z = z0 + 1.1; z < z1; z += 3.6, i++) K.put(['rokdetektor', 'sprinkler', 'ventil', 'sprinkler', 'hogtalare', 'sprinkler'][i % 6], x, r.h - .001, z)
  // the way out is lit, over every door but those that aren't supposed to be found
  if (!['by', 'falt', 'vit', 'krymp', 'gang', 'hack', 'kret', 'skog', 'trapp1', 'trapp4'].includes(r.id)) for (const d of doors) { if (d.lift || d.y) continue; const s = { n: [0, .05, 0], s: [0, -.05, Math.PI], w: [.05, 0, Math.PI / 2], e: [-.05, 0, -Math.PI / 2] }[d.side], x = d.side === 'w' ? x0 : d.side === 'e' ? x1 : d.at, z = d.side === 'n' ? z0 : d.side === 's' ? z1 : d.at; if (d.h + .5 < r.h) K.at(x + s[0], d.h + .34, z + s[1], s[2], () => K.box(0, -.11, 0, .56, .23, .05, [0x14171a, 'plain']).card(0, 0, .03, .54, .215, 0, 'exit', { glow: .75 })) }
}
const WAIT = ['En stol, en växt, ett glas vatten. Glaset är fyllt till brädden. Ingen har varit här på länge.', 'Samma stol. Samma växt. Vattnet darrar, som om någon just har rest sig.', 'Stolen är varm.', 'Glaset är fullt. Du dricker ur det och ställer tillbaka det. Det är fullt.', 'Växten har vänt sig mot dig sedan sist.', 'Under glaset ligger en lapp: ”Du är strax framme”. Lappen är gammal.', 'Vattnet är exakt lika kallt som i det förra rummet.', 'Någon har satt en lapp på stolen med ditt namn. Handstilen är din.']
