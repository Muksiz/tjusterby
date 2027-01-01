// What the map's houses are made of (src/world/facade.js): which vertices say what, for the old town, the blocks and the homes.
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { KIND, kindsOf } from '../src/world/facade.js'
import { blockGeos } from '../src/assets/buildings/block.js'
import { cathedral } from '../src/assets/buildings/cathedral.js'
import { homeModel } from '../src/assets/buildings/homes.js'
import { HOME_STYLES, roofMade, wallMade } from '../src/assets/buildings/homeStyles.js'
import { oldPorvooGeos } from '../src/assets/buildings/oldporvoo.js'

const c = new THREE.Color()
// the kinds the vertices painted `hex` have
const madeOf = (geo, hex) => {
  const { color, facade } = geo.attributes, found = new Set()
  c.set(hex)
  for (let i = 0; i < color.count; i++) if (Math.abs(color.getX(i) - c.r) + Math.abs(color.getY(i) - c.g) + Math.abs(color.getZ(i) - c.b) < 1e-4) found.add(facade.getX(i))
  return [...found]
}

describe('what the houses are made of', () => {
  test('a paint gives its kind, one not named none, and a range leaves the rest alone', () => {
    const at = hex => c.set(hex).toArray(), col = [...at(0xff0000), ...at(0x00ff00), ...at(0xff0000)]
    expect(kindsOf(col, [[0xff0000, KIND.brick]])).toEqual([KIND.brick, KIND.none, KIND.brick])
    expect(kindsOf(col, [[0xff0000, KIND.tin]], [KIND.stone], 1, 3)).toEqual([KIND.stone, KIND.none, KIND.tin])
  })
  test('old Borgå: boards, a plastered town hall, granite below and brick chimneys, each vertex with a kind', () => {
    const wall = 0xdca644, roof = 0x6b352a
    for (const [style, kind, w] of [['townhouse', KIND.boards, 7], ['mansion', KIND.clapboard, 12], ['hall', KIND.plaster, 12], ['storehouse', null, 8]]) {
      const { solid } = oldPorvooGeos({ x: 3, z: 4, w, d: 7, h: 5, rh: 3, style, wall, roof })
      expect(solid.attributes.facade.count).toBe(solid.attributes.position.count)
      expect(solid.attributes.facade.array.some(k => k === KIND.stone)).toBe(true)
      if (!kind) { expect(madeOf(solid, roof)).toEqual([KIND.sheet]); continue }
      expect(madeOf(solid, wall)).toEqual([kind])
      expect(madeOf(solid, roof)).toEqual([KIND.tiles])
      expect(madeOf(solid, 0x8b4232)).toEqual([KIND.brick])
      // (the white joinery stays as it is)
      expect(madeOf(solid, 0xf4efe3)).toEqual([KIND.none])
    }
  })
  test('the blocks are rendered, and the church too, with a roof of shingles', () => {
    expect([...blockGeos({ x: 0, z: 0, w: 14, d: 8, h: 9, wall: 0xd9d2c4 }).solid.attributes.facade.array]).toContain(KIND.plaster)
    const kinds = new Set()
    cathedral().traverse(o => o.geometry?.attributes.facade?.array.forEach(k => kinds.add(k)))
    expect([...kinds].sort()).toEqual([KIND.none, KIND.shingles, KIND.stone, KIND.brick, KIND.plaster].sort())
  })
  test('homes of one style can be of different stuff: it goes with the paint', () => {
    const { walls, roofs } = HOME_STYLES.radhus, brick = walls.find(w => wallMade('radhus', w) === 'brick'), wood = walls.find(w => wallMade('radhus', w) === 'boards')
    const tiles = roofs.find(r => roofMade(r) === 'tiles'), tin = roofs.find(r => roofMade(r) === 'sheet')
    const { homePaint, wallPaint, roofPaint } = homeModel('radhus', [{ wall: brick, roof: tiles }, { wall: wood, roof: tin }]).body.attributes
    expect([0, 1].map(i => wallPaint.getW(i))).toEqual([KIND.brick, KIND.boards])
    expect([0, 1].map(i => roofPaint.getW(i))).toEqual([KIND.tiles, KIND.sheet])
    // (only what has neither paint has a kind of its own)
    let own = 0
    for (let i = 0; i < homePaint.count; i++) if (homePaint.getZ(i)) { own++; expect(homePaint.getX(i) + homePaint.getY(i)).toBe(0) }
    expect(own).toBeGreaterThan(0)
  })
  test('every style and paint is made of something known', () => {
    for (const [name, { walls, roofs }] of Object.entries(HOME_STYLES)) for (const made of [...walls.map(w => wallMade(name, w)), ...roofs.map(roofMade)]) expect(KIND[made]).toBeGreaterThan(0)
  })
})
