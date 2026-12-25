// Sköldvik refinery from the inside: the small things that stand about a plant that is lived in. Each unit's sign, its
// hydrants, fire monitors, emergency showers, hose reels, cable trays and beds of low pipe; the pipes from the tanks to
// their pumps; wind socks, containers, drums, bollards and the bones under the roofs. No DOM, no three.js.
import { BUNDS, CANOPY, GUARD, TANKS, UNITS, NASTE_CSS } from '../refineryplan.js'
import { PAINT as C, paint } from './oilkit.js'
import { pipeBed, unitAt } from './oillinks.js'
import { GATE_AT, PARK, R, S as K, X, Z, hill, inWild, inside, lift, nearRack, onRoad } from './oilground.js'

const TAU = Math.PI * 2, BOXES = [paint(0x9a3b2c, .3, { rust: .3 }), paint(0x2f5f8a, .3, { rust: .3 }), paint(0x3f7a55, .3, { rust: .3 }), paint(0xc9b48a, .3, { rust: .4 })], SOCK = [paint(0xe8622a, .1), paint(0xf0ece0, .1)]
// (too small to be missed from farther off)
const FEW = { near: 230 }
const NAMES = { cdu: 'RÅOLJEDESTILLATION', frame: 'DESTILLATION', fcc: 'KRACKER', reformer: 'REFORMER', hydro: 'AVSVAVLING', sulfur: 'SVAVELVERK' }

export function details(s, r) {
  // is a w by d patch round (x, z) bare ground, off the roads, clear of what stands and hangs low
  const low = s.solids.filter(o => { const x = o.x ?? (o.ax + o.bx) / 2, z = o.z ?? (o.az + o.bz) / 2; return o.y0 < lift(x, z) + 2.6 }), ramps = s.ramps.filter(t => Math.min(t.y0, t.y1) < lift(t.x0, t.z0) + 2.4), laid = []
  const free = (x, z, w, d = w, m = .35) => {
    const x0 = x - w / 2 - m, x1 = x + w / 2 + m, z0 = z - d / 2 - m, z1 = z + d / 2 + m, hit = (a, b, c, e) => a < x1 && c > x0 && b < z1 && e > z0
    if (!inside(x, z) || inWild(x, z, -2) || [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [x, z]].some(p => onRoad(...p, .5))) return false
    if (low.some(o => o.ax !== undefined ? hit(Math.min(o.ax, o.bx), Math.min(o.az, o.bz), Math.max(o.ax, o.bx), Math.max(o.az, o.bz)) : hit(o.x - (o.r ?? o.hw), o.z - (o.r ?? o.hd), o.x + (o.r ?? o.hw), o.z + (o.r ?? o.hd)))) return false
    if (ramps.some(t => hit(Math.min(t.x0, t.x1) - 1, Math.min(t.z0, t.z1) - 1, Math.max(t.x0, t.x1) + 1, Math.max(t.z0, t.z1) + 1)) || laid.some(q => hit(...q))) return false
    return true
  }
  const lay = (x, z, w, d = w) => { laid.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); return true }
  // (put a piece at the unit's own (lx, lz) if there is room for it)
  const put = (lx, lz, w, d, fn, a = 0) => { const [x, , z] = s.world(lx, 0, lz), t = (s.turn + a) & 1; if (!free(x, z, t ? d : w, t ? w : d)) return false; lay(x, z, t ? d : w, t ? w : d); s.at(lx, .1, lz, a, fn); return true }

  UNITS.forEach((u, i) => {
    if (u.old) return
    const { x, z, q, L, D } = unitAt(u), W = L / 2, E = D / 2
    s.chunk(`kit${i}`, FEW); s.at(x, 0, z, q, () => {
      for (const lx of [-W + 9, W - 10, 0]) if (put(lx, E - 1, 3.4, .5, () => { for (const e of [-1.5, 1.5]) s.bar(e, 0, 0, e, 2.9, 0, .1, C.steel); s.sign(`ENHET ${i + 1}\n${NAMES[u.kind]}`, 0, 2.3, .08, 3.3, 1.1, 0, { bg: NASTE_CSS, fg: '#ffffff', glow: .5, double: true }); s.wall(0, 0, 3.2, .2, 0, 2.9) })) break
      for (const [a, b] of [[-W + 2, E - 2], [W - 2, -E + 2]]) put(a, b, 1, 1, () => hydrant(s))
      for (const [a, b] of [[W - 2, E - 2], [-W + 2, -E + 2], [-W + 2, 0]]) put(a, b, 1.6, 1.6, () => monitor(s, r() * TAU))
      for (const [a, b] of [[-W + 2, E - 6], [W - 2, 2]]) put(a, b, 1.4, 1.4, () => shower(s))
      for (const [a, b] of [[W - 1.6, E - 6], [-W + 1.6, -4]]) put(a, b, 1.3, 1, () => reel(s))
      for (let k = 0; k < 3; k++) put(r.range(-W + 3, W - 3), r.range(-E + 3, E - 3), 2.2, 2.2, () => drums(s, r))
      for (let k = 0; k < 9; k++) { const w = r.range(6, 13), d = r.range(1.7, 3); put(r.range(-W + 6, W - 6), r.range(-E + 3, E - 3), w + 1.6, d + 1, () => pipeBed(s, w, d, r), k % 2) }
      for (let k = 0; k < 5; k++) put(r.range(-W + 2, W - 2), r.range(-E + 2, E - 2), 1, .7, () => { s.box(0, 0, 0, .1, 1.1, .1, C.steel); s.box(0, 1, 0, .7, .8, .28, C.alu2); s.box(.18, 1.5, .145, .1, .1, .02, C.cool, { fine: true }); s.pipe([[-.2, 1, 0], [-.2, 0, 0]], .025, C.dark, { fine: true }); s.wall(0, 0, .7, .3, 0, 1.8) }, k % 4)
      for (const a of [-W + .7, W - .7]) for (const b of [-E + .7, E - .7]) put(a, b, .3, .3, () => bollard(s))
      // the cable tray along its back edge, on posts, a lamp on a hooked post at every other one
      s.at(0, .1, -E + .9, 0, () => { for (const e of [-.3, .3]) s.bar(-W + 2, 3.3, e, W - 2, 3.3, e, .06, C.alu, { h: .14 }); for (let k = -W + 2.4; k < W - 2; k += .6) s.bar(k, 3.26, -.3, k, 3.26, .3, .04, C.alu, { fine: true }); for (const e of [-.18, -.06, .07, .19]) s.bar(-W + 2, 3.33, e, W - 2, 3.33, e, .07, e > 0 ? C.black : C.orange, { fine: true }); s.wall(0, 0, W * 2 - 4, .66, 3.23, 3.38) })
      for (let k = -W + 3, n = 0; k < W - 2; k += 6, n++) put(k, -E + .9, .3, .3, () => { s.bar(0, 0, 0, 0, n % 2 ? 3.2 : 5.4, 0, .12, C.steel); s.post(0, 0, .1, 0, 3.2); if (n % 2 === 0) { s.pipe([[0, 5.3, 0], [0, 6, 0], [0, 6, .9], [0, 5.7, .9]], .05, C.steel); s.lamp(0, 5.6, .9, n % 4 ? 'cold' : 'sodium', 1) } })
    })
  })
  tankPipes(s, r)
  // wind socks, where all can see them
  s.chunk('socks'); for (const [x, z] of [[-60, -20], [-196, 38], [120, 14], [-106, 214], [212, 20], [-31, -332], [20, -20]]) if (free(x, z, .6) && lay(x, z, .6)) sock(s, x, hill(x, z), z)
  // containers and pallets, where the plant keeps what it has no room for
  s.chunk('yard')
  let n = 0; for (const [x, z, a] of [[PARK[2] + 9, 40, 1], [PARK[2] + 9, 60, 1], [PARK[2] + 9, 78, 1], [-128, 180, 0], [-128, 172, 0], [214, -10, 0], [-190, 300, 0], [-190, 308, 0]]) { const w = a ? 2.6 : 6.4, d = a ? 6.4 : 2.6; if (!free(x, z, w, d) || hill(x, z) > .5 || !lay(x, z, w, d)) continue; s.at(x, hill(x, z), z, a, () => { container(s, n); if (n % 3 === 0) s.at(.3, 2.62, 0, 0, () => container(s, n + 2)) }); n++ }
  canopies(s)
}
function hydrant(s) { s.lathe(0, 0, 0, [[.2, 0], [.2, .08], [.13, .08], [.13, .85], [.17, .88], [.12, 1.02], [0, 1.08]], C.red, { seg: 10 }); for (const e of [-1, 1]) s.lathe(0, .62, 0, [[.08, .1 * e], [.08, .26 * e], [0, .27 * e]].sort((a, b) => a[1] - b[1]), C.alu, { axis: 'x', seg: 8, fine: true }); s.post(0, 0, .2, 0, 1.08) }
function monitor(s, a) {
  // a water cannon on its stand, tilted at what might burn
  const c = Math.cos(a), w = Math.sin(a); s.box(0, 0, 0, 1.1, .16, 1.1, C.conc); s.lathe(0, .16, 0, [[.16, 0], [.09, .06], [.09, 1.1], [.15, 1.12], [.15, 1.24], [0, 1.24]], C.red, { seg: 10 }); s.bar(0, 1.3, 0, c * .5, 1.55, w * .5, .15, C.red); s.bar(c * .5, 1.55, w * .5, c * 1.1, 1.95, w * 1.1, .1, C.alu)
  s.lathe(0, 1, 0, [[.2, 0], [.23, .03], [.2, .06], [.17, .03], [.2, 0]], C.yellow, { seg: 12, fine: true }); s.wall(0, 0, 1.1, 1.1, 0, .16); s.post(0, 0, .24, 0, 1.5)
}
function shower(s) { s.pipe([[0, 0, 0], [0, 2.3, 0], [.55, 2.3, 0], [.55, 2.15, 0]], .04, C.naste); s.lathe(.55, 2.02, 0, [[.16, 0], [.03, .12]], C.naste, { seg: 10 }); s.lathe(.3, .92, 0, [[.05, 0], [.18, .1], [.16, .1], [0, .03]], C.yellow, { seg: 10 }); s.bar(0, .92, 0, .3, .92, 0, .04, C.naste); s.box(-.05, 2.5, 0, .06, .4, .5, C.naste); s.sign('NÖDDUSCH', -.05, 2.72, .28, .7, .22, 0, { bg: '#1a7f45', fg: '#ffffff', glow: .9 }); s.lamp(0, 2.95, 0, 'green', .5, { body: false }); s.post(0, 0, .1, 0, 2.3) }
function reel(s) { s.box(0, 0, 0, 1.1, 1.2, .5, C.red, { solid: true }); s.lathe(0, .62, .26, [[.42, 0], [.42, .05], [.36, .05], [.36, .02], [.1, .02], [.1, .08], [0, .08]], C.white, { axis: 'z', seg: 16, fine: true }); s.box(0, 1.2, 0, 1.2, .05, .6, C.red); s.sign('BRANDSLANG', 0, 1.08, .255, .9, .16, 0, { bg: null, fg: '#ffffff', glow: .5 }) }
function drums(s, r) { s.box(0, 0, 0, 1.3, .14, 1.3, paint(0x8a6a42, .1)); const p = [C.blue, C.red, C.green2, C.dark][r() * 4 | 0]; for (const [x, z] of [[-.32, -.32], [.32, -.32], [.32, .32], [-.32, .32]]) if (r() < .85) { s.lathe(x, .14, z, [[.29, 0], [.29, .28], [.31, .3], [.29, .32], [.29, .58], [.31, .6], [.29, .62], [.29, .88], [.27, .88], [.27, .86], [0, .86]], p, { seg: 12, sharp: true }); s.post(x, z, .33, 0, 1.02) } s.wall(0, 0, 1.3, 1.3, 0, .14) }
function bollard(s) { s.lathe(0, 0, 0, [[.1, 0], [.1, .95], [0, 1.03]], C.yellow, { seg: 8 }); s.lathe(0, .6, 0, [[.105, 0], [.105, .16]], C.black, { seg: 8, fine: true }); s.post(0, 0, .11, 0, 1) }
function sock(s, x, y, z) {
  s.lathe(x, y, z, [[.1, 0], [.05, 8.4]], C.white, { seg: 8 }); s.post(x, z, .12, y, y + 8); const n = 5; for (let k = 0; k < n; k++) { const at = t => .48 - t * .26, a = k / n, b = (k + 1) / n; s.lathe(x + .1, y + 8.1 - k * .13, z, [[at(a), a * 2.7], [at(b), b * 2.7]], SOCK[k % 2], { axis: 'x', seg: 10 }) }
  s.lamp(x, y + 8.6, z, 'red', .4); s.lamp(x + .8, y + 6.6, z, 'cold', .7, { body: false })
}
function container(s, n) { const p = BOXES[n % 4]; s.box(0, 0, 0, 6.1, 2.6, 2.44, p, { solid: true }); for (const e of [-1, 1]) for (let u = -2.9; u < 3; u += .3) s.box(u, .16, e * 1.24, .14, 2.28, .05, p, { fine: true }); for (const e of [-.6, .6]) { s.box(3.06, .1, e, .04, 2.4, 1.16, p); for (const q of [-.3, .3]) s.bar(3.1, .15, e + q, 3.1, 2.45, e + q, .035, C.steel, { fine: true }) } s.sign(n % 2 ? 'NÄSTE' : 'EVERGRÖN', 0, 1.5, 1.28, 3.2, .7, 0, { bg: null, fg: '#f4f1e6' }) }

// from each tank two pipes, a valve on each, low over the ground and through the bund's wall to a pump outside it
function tankPipes(s, r) {
  BUNDS.forEach((b, bi) => {
    if (b.old) return
    const [, z0, , z1] = R(b.rect); s.chunk(`tankpipes${bi}`, FEW)
    for (const t of TANKS) if (t.bund === bi) {
      const x = X(t.x), z = Z(t.z), rad = t.r * K, up = z - z0 < z1 - z, e = up ? -1 : 1, wall = up ? z0 : z1, end = wall + e * 1.5
      if (Math.abs(wall - z) - rad > 16 || onRoad(x - rad * .3, end + e, .6) || TANKS.some(q => q !== t && q.bund === bi && Math.abs(X(q.x) - x + rad * .3) < q.r * K + 1.6 && (Z(q.z) - z) * e > 0)) continue
      for (const [k, w, p] of [[0, .24, C.silver], [1, .15, C.alu]]) {
        const px = x - rad * (.3 + .12 * k) - k * .5, a = z + e * Math.sqrt(Math.max(0, rad * rad - (px - x) ** 2)) - e * .1, pts = [[px, .7, a], [px, .7, wall - e * 1.2], [px, 1.5, wall - e * 1.2], [px, 1.5, end], [px, .3, end]]
        if (s.solids.some(o => o.ax === undefined && o.y0 < lift(px, wall) + 2 && Math.abs(o.x - px) < (o.r ?? o.hw) + .6 && o.y1 > lift(px, wall) + 1.6 && (o.z - a) * e > .8 && (wall - o.z) * e > .8 && (o.r ?? o.hd) < 4)) continue
        s.pipe(pts, w, p); s.valve(px, .7, a + e * 1.4, w, C.dark, 'z'); s.flange(px, .7, a + e * .5, w, p, 'z'); s.line(px, a, px, wall - e * 1.2, 0, .7 + w, w)
        if (!k && !nearRack(px, end)) { s.at(px, 0, end + e * .4, up ? 2 : 0, () => { s.box(0, -.2, .2, 1.3, .45, 2.4, C.conc); s.lathe(0, .62, -.3, [[.1, -.35], [.34, -.3], [.38, .1], [.16, .2], [.16, .45]], C.red, { axis: 'z', seg: 12 }); s.lathe(0, .62, .7, [[.26, -.45], [.28, .4], [.2, .5], [0, .5]], C.blue, { axis: 'z', seg: 12 }); for (let q = 0; q < 6; q++) s.box(0, .88, .35 + q * .12, .5, .05, .04, C.blue, { fine: true }); s.wall(0, .2, 1.3, 2.4, 0, .25); s.wall(0, .3, .7, 1.9, 0, .92) }) }
      }
      if (r() < .6) { s.lamp(x - rad * .3 + 1.4, 2.2, wall - e * .3, 'cold', .5); s.bar(x - rad * .3 + 1.4, 1.1, wall, x - rad * .3 + 1.4, 2.3, wall, .06, C.steel, { fine: true }) }
    }
  })
}
// beams, pipes and tubes of light under the roofs over the lanes, so that they aren't blank from below
function canopies(s) {
  s.chunk('canopies')
  const under = (x0, z0, x1, z1, h) => { for (let x = x0 + 1; x < x1; x += 3.6) s.bar(x, h - .22, z0 + .4, x, h - .22, z1 - .4, .18, C.steel, { h: .4 }); for (const e of [.2, .5, .8]) s.bar(x0 + .4, h - .5, z0 + (z1 - z0) * e, x1 - .4, h - .5, z0 + (z1 - z0) * e, .14, C.steel, { h: .24 }); for (const [e, w, p] of [[.33, .07, C.red], [.36, .05, C.alu], [.66, .07, C.red]]) s.pipe([[x0 + .5, h - .55, z0 + (z1 - z0) * e], [x1 - .5, h - .55, z0 + (z1 - z0) * e]], w, p); for (let x = x0 + 2.8; x < x1; x += 3.6) for (const e of [.33, .66]) s.lathe(x, h - .72, z0 + (z1 - z0) * e, [[.05, 0], [.02, .12]], C.red, { seg: 6, fine: true }) }
  const [a, b, c, d] = R(CANOPY); under(a, b, c, d, 7.28)
  const gx = X(GUARD.x), w = (GATE_AT.z1 - GATE_AT.z0 - 6) / 2; under(gx - 9, GATE_AT.z - w, gx + 5, GATE_AT.z + w, 7.6)
}
