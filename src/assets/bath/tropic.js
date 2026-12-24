// The simhall's green things (issue #427): palms in pots, the winter garden's beds, flowers that hang from its roof, ferns
// among the stones. Built of cards cut from the painted sheet of leaves (greens.js), which sway in the air.
import { ITEMS, ROOMS } from '../../world/bath/bathplan.js'
import { rng } from '../../world/geo.js'
import { drum, piece, pipe, soft, turned } from '../home/pieces.js'
import { Cards, banana, broad, bush, fern, grass, hang, palm, tree } from './greens.js'

const SOIL = 0x3b2a20, UPPER = 4.8

export function plantUp(m, id, low = false) {
  const parts = [], C = new Cards(), r = rng(id.length * 71 + id.charCodeAt(0)), few = low ? .55 : 1
  for (const it of ITEMS) if (it.room === id && (it.kind === 'pot' || it.kind === 'bed' || it.kind === 'fallrock')) {
    const y = it.y ?? ROOMS[id].y, { x, z } = it, s = it.s ?? 1, seed = Math.round(Math.abs(x * 7 + z * 3))
    if (it.kind === 'pot') {
      const kind = it.palm ? 'palm' : ['fig', 'monstera', 'taro', 'banana', 'fern', 'bloom'][seed % 6], R = .33 * s, H = (kind === 'fern' || kind === 'bloom' ? .62 : .5) * s, top = y + H * .86
      parts.push(piece(turned([[0, 0], [R * .62, 0], [R * .7, .02], [R * .97, H * .7], [R * 1.02, H * .93], [R * 1.05, H * .95], [R * 1.05, H], [R * .95, H], [R * .9, H * .84], [0, H * .84]], 44), [0xefe9dc, 0xc9b79c, 0x9cc3bd, 0xb8694a][seed % 4], { x, y, z }, 'plaster', { rough: .5 }), piece(drum(R * .9, R * .9, .012, 28), SOIL, { x, y: top - .012, z }, 'soil', { relief: 1.3 }))
      if (kind === 'palm') { palm(parts, C, x, top, z, Math.min(ROOMS[id].h - 2.3, 2.3 * s), r, { n: low ? 10 : 16, len: 1.5 * s }); for (let i = 0; i < 6; i++) grass(C, x + Math.cos(i) * R * .5, top, z + Math.sin(i) * R * .5, .34 * s, r, { n: 2 }) }
      else if (kind === 'fig') tree(parts, C, x, top, z, Math.min(ROOMS[id].h - .9, 2.5 * s), r, { kind: 'gloss', n: Math.round(62 * few), crown: .27, big: 1.2 })
      else if (kind === 'banana') banana(parts, C, x, top, z, .95 * s, r, low ? 7 : 11)
      else if (kind === 'fern') { fern(C, x, top, z, 1.05 * s, r, low ? 12 : 22); fern(C, x, top + .05, z, .75 * s, r, 10) }
      else if (kind === 'bloom') { bush(C, x, top, z, .62 * s, r, { bloom: seed % 2 ? 'bloom' : 'white', n: Math.round(56 * few) }); for (let i = 0; i < 5; i++) hang(C, x + Math.cos(i * 1.3) * R, top + .08, z + Math.sin(i * 1.3) * R, r.range(.3, .55) * s, r, { wide: .3 }) }
      else { broad(parts, C, x, top, z, 1.25 * s, r, { kind, n: low ? 8 : 13 }); fern(C, x, top, z, .5 * s, r, 9) }
      if (kind !== 'fern' && kind !== 'bloom') for (let i = 0; i < 3; i++) hang(C, x + Math.cos(i * 2.1 + seed) * R * .98, top + .07, z + Math.sin(i * 2.1 + seed) * R * .98, r.range(.16, .36) * s, r, { wide: .24 })
    } else if (it.kind === 'fallrock') {
      for (let i = 0; i < 9; i++) { const a = i * 2.4; fern(C, x + Math.cos(a) * 1.7, y + .15 + (i % 3) * .35, z + Math.sin(a) * 1.1, r.range(.9, 1.3), r) }
      bush(C, x - 1.3, y + .6, z - .4, .7, r, { bloom: 'white' }); bush(C, x + 1.5, y + .4, z - .3, .65, r, { bloom: 'bloom' }); broad(parts, C, x - 1.7, y + .1, z + .5, 1.1, r, { kind: 'monstera' })
    } else bed(m, parts, C, r, it, few)
  }
  if (id === 'vinter') {
    // the blossom that hangs from the iron over the paths, and climbs its walls
    for (let x = -46; x < -10; x += .9) for (const z of [-71.2, -85.4]) for (let k = 0; k < 3 * few; k++) hang(C, x + r.range(-.4, .4), 6.1 + r.range(-.2, .2), z + r.range(-.4, .4), r.range(.6, 2), r, { bloom: Math.floor((x + 50) / 6) % 2 ? 'white' : 'bloom', wide: r.range(.4, .62) })
    for (const z of [-71.2, -85.4]) parts.push(piece(pipe([[-49, 6.1, z], [-28, 6.05, z], [-9, 6.1, z]], .03, 20, 8), 0xf4f1e6, {}, 'plain', { rough: .4 }))
    for (let i = 0; i < 34 * few; i++) hang(C, -49.7 + r.range(0, .3), 5.6 - r.range(0, .6), r.range(-90, -66), r.range(1.4, 3.8), r, { bloom: i % 3 ? 'bloom' : 'white', wide: .6 })
  }
  if (id === 'hall') { // green over the balcony's edge and the terraces', where it drips into the lagoon
    for (let x = -33; x < -7; x += .42) if (x < -32.4 || x > -23.6) hang(C, x + r.range(-.2, .2), UPPER - .02, -6.05 + r.range(-.05, .05), r.range(.5, 1.8), r, { bloom: x % 5 < 1.4 ? 'white' : null, wide: .5 })
    for (let x = -49.4; x < -38.6; x += .4) hang(C, x, 9, -48.55, r.range(.5, 2.2), r, { wide: .55 })
  }
  if (id === 'gron') for (let i = 0; i < 40 * few; i++) hang(C, i % 2 ? r.range(55.6, 74.4) : r() < .5 ? 56 : 74, 6.5, i % 2 ? (i % 4 < 2 ? -58 : -51) : r.range(-58, -51), r.range(.6, 2.2), r, { wide: .55, bloom: i % 7 ? null : 'white' })
  for (const g of parts) m.take(g)
  m.cards(C)
}

function bed(m, parts, C, r, { x, z, w, d, k }, few) {
  const rim = { c: 0x8fc39a, s: 12, r: .14, v: .35, k: 'scale' }, h = .46, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2
  m.block([x0, x1, z0, z1], 0, h, rim, 'nsew'); for (const [a, b, c, e] of [[x0 - .04, x1 + .04, z0 - .04, z0 + .16], [x0 - .04, x1 + .04, z1 - .16, z1 + .04], [x0 - .04, x0 + .16, z0, z1], [x1 - .16, x1 + .04, z0, z1]]) parts.push(piece(soft(b - a, .06, e - c, .02), 0xf1ead9, { x: (a + b) / 2, y: h, z: (c + e) / 2 }, 'stone', { rough: .35 }))
  m.flat([[x0 + .1, z0 + .1], [x1 - .1, z0 + .1], [x1 - .1, z1 - .1], [x0 + .1, z1 - .1]], h - .03, { c: SOIL, surf: 'soil', r: 1 }, { ground: false })
  const spot = () => [x0 + .4 + r() * (w - .8), h - .04, z0 + .35 + r() * (d - .7)], big = w * d
  // palms and bananas at the back, broad leaves between, flowers and ferns along the front
  const back = (k === 4 || k === 5) ? z0 + .8 : k === 3 ? null : z, talls = Math.max(1, Math.round(big / 11))
  for (let i = 0; i < talls; i++) { const u = (i + .5) / talls, px = w > d ? x0 + w * u : x0 + (k === 3 ? .8 : w * .55), pz = w > d ? back ?? z : z0 + d * u; if (i % 3 !== 1 && k !== 7 && k !== 8) palm(parts, C, px, h - .05, pz, r.range(2.1, 3.9) * (k < 2 ? .8 : 1), r, { n: Math.round(16 * Math.max(few, .65)), len: r.range(1.8, 2.4) }); else banana(parts, C, px, h - .05, pz, r.range(.95, 1.45), r) }
  for (let i = 0; i < big / 4.5 * few; i++) { const [a, b, c] = spot(); broad(parts, C, a, b, c, r.range(.7, 1.1), r, { kind: i % 2 ? 'taro' : 'monstera', n: 9 }) }
  for (let i = 0; i < big / 2.8 * few; i++) { const [a, b, c] = spot(); fern(C, a, b, c, r.range(.6, .95), r, 11) }
  for (let i = 0; i < big / 1.9; i++) { const [a, b, c] = spot(); bush(C, a, b, c, r.range(.32, .55), r, { kind: i % 3 ? 'twig' : 'gloss', bloom: ['bloom', 'white', null, 'bloom'][Math.floor(r() * 4)], n: Math.round(30 * few) }) }
  for (let i = 0; i < big * 2 * few; i++) { const [a, b, c] = spot(); grass(C, a, b, c, r.range(.25, .5), r, { n: 2, kind: i % 6 ? 'grass' : 'heather' }) }
  // over the rim
  for (let i = 0; i < (w + d) * 1.6 * few; i++) { const side = r() < w / (w + d), a = side ? x0 + r() * w : r() < .5 ? x0 - .05 : x1 + .05, c = side ? r() < .5 ? z0 - .05 : z1 + .05 : z0 + r() * d; hang(C, a, h + .09, c, r.range(.2, .46), r, { wide: .34 }) }
}
