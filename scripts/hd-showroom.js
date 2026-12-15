// Makes the showroom snapshot for the compare page (src/assets-hd/area/showroom.json): one house of every style of the
// catalogue (homeStyles.js) on flat ground along a street, so every high-detail model can be seen next to its old one.
// Open /compare.html?area=showroom&view=house:3 (the fourth house). Usage: bun scripts/hd-showroom.js
import { writeFileSync, mkdirSync } from 'node:fs'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'

const names = Object.keys(HOME_STYLES), per = Math.ceil(names.length / 2), gap = 17, rows = [-15, 15]
const houses = names.map((style, i) => {
  const s = HOME_STYLES[style], row = i < per ? 0 : 1, col = row ? i - per : i
  return { kind: s.kind, x: 12 + col * gap, z: rows[row], y: 0, w: s.w, d: s.d, h: s.h, a: row ? Math.PI : 0, wall: s.walls[i % s.walls.length], roof: s.roofs[i % s.roofs.length], rh: -1, style }
})
// (and the plain blocks the map has with no style: a small block of flats, a shop, an open garage with its car)
const plain = [{ kind: 'block', w: 12, d: 8, h: 6, wall: 0xcfc6b0 }, { kind: 'block', w: 23, d: 14, h: 5, wall: 0xb9b3a4 }, { kind: 'garage', open: true, car: 0xb8322a, w: 3.6, d: 5.4, h: 2.45, wall: 0xf4f2ec }]
plain.forEach((p, i) => houses.push({ ...p, x: 12 + (per + i) * gap + (i ? 4 : 0) + (i > 1 ? 6 : 0), z: rows[1], y: 0, a: Math.PI, roof: -1, rh: -1 }))
const x1 = 12 + (per + 2) * gap + 24, n = Math.ceil(x1) + 1
const box = [0, -n / 2, n - 1, -n / 2 + n - 1]
const ground = Array.from({ length: n * n }, () => 0)
const roads = [{ id: 'show', name: 'Showroom', type: 'vag', w: 6, pts: Array.from({ length: Math.ceil(n / 4) + 1 }, (_, i) => [i * 4 - 2, 0, 0]) }]
const trees = []
for (let i = 0; i < 14; i++) trees.push({ x: 6 + i * 11, z: i % 2 ? -34 : 34, y: 0, kind: i % 3, s: 1.1, a: i })
mkdirSync('src/assets-hd/area', { recursive: true })
writeFileSync('src/assets-hd/area/showroom.json', JSON.stringify({ name: 'showroom', box, grid: { x0: box[0], z0: box[1], n }, houses, roads, trees, ground, order: [...names, 'blokk', 'blokk-shop', 'garage-open'] }))
console.log('showroom', names.length, 'houses', n, 'ground')
