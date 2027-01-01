// The cabin on Emsalö as an escape room: its rules (src/story/emsalo.js), what its clues say and where they stand
// (src/world/cabin/cabinclues.js), and that the walker reaches them all.
import { describe, expect, test } from 'bun:test'
import { LAMPS, CODE, LIT, SPOTS, TUNE, spotsAt } from '../src/world/cabin/cabinclues.js'
import { PAGES, cluesOf, emsaloDone, emsaloGoal, freshEmsalo, guestsOf, lacks, mayLeave, promptAt, restoreEmsalo, strike, tryCode, use } from '../src/story/emsalo.js'
import { SPAWN, WATER } from '../src/world/cabin/cabinplan.js'
import { WALKER, createEnv } from '../src/world/cabin/cabinwalk.js'
import { trunks } from '../src/world/cabin/cabinvista.js'

const play = M => TUNE.reduce((n, k) => strike(M, n, k), 0)
const KEY = M => { use(M, 'gastbok'); play(M); use(M, 'panel'); use(M, 'bathus'); use(M, 'bathus'); use(M, 'bat') }
const FUEL = M => { use(M, 'burkar'); tryCode(M, CODE); use(M, 'skap') }
const CHART = M => { for (const id of ['rokpust', 'brasa', 'bin', 'bin', 'brunn', 'brunn', 'spis']) use(M, id) }
const LIGHTS = M => LIT.forEach((on, i) => { if (on !== M.lyktor[i]) use(M, `lykta${i}`) })

describe('the way out', () => {
  test('the three chains can be done in any order, and the boat leaves after them', () => {
    for (const order of [[KEY, FUEL, CHART], [CHART, FUEL, KEY], [FUEL, KEY, CHART], [FUEL, CHART, KEY]]) {
      const M = freshEmsalo()
      order.forEach((chain, i) => { chain(M); expect(M.sidor).toBe(i + 1); expect(mayLeave(M)).toBe(false) })
      if (M.bensin === 1) use(M, 'bat')
      expect(M.motor).toBe(2); expect(M.bensin).toBe(2)
      expect(lacks(M)).toMatch(/Ljusen/); expect(use(M, 'bat')).toMatchObject({ sit: true }); expect(M.done).toBe(false)
      LIGHTS(M)
      expect(promptAt(M, 'bat')).toBe('Starta motorn'); expect(use(M, 'bat')).toEqual({ leave: true }); expect(M.done).toBe(true)
    }
  })
  test('nothing opens before what it needs', () => {
    const M = freshEmsalo()
    for (const id of ['panel', 'brasa', 'spis']) expect(promptAt(M, id)).toBeNull()
    for (const id of ['bathus', 'bin', 'brunn', 'grind']) expect(use(M, id).said).toBeTruthy()
    expect(M).toMatchObject({ bathus: false, bin: false, brunn: false, motor: 0 })
    expect(use(M, 'panel')).toBeNull(); expect(M.nyckel).toBe(false)
  })
  test('the petrol waits for the motor', () => {
    const M = freshEmsalo(); FUEL(M)
    expect(promptAt(M, 'bat')).toBe('Kliv i båten'); use(M, 'bat'); expect(M.bensin).toBe(1)
    KEY(M); expect(promptAt(M, 'bat')).toBe('Tanka')
  })
  test('a light too many keeps the boat in', () => {
    const M = freshEmsalo(); KEY(M); FUEL(M); use(M, 'bat'); CHART(M); LIGHTS(M); expect(mayLeave(M)).toBe(true)
    use(M, `lykta${LIT.indexOf(false)}`); expect(mayLeave(M)).toBe(false)
  })
})

test('the piano: a wrong key begins the tune again, and the first key of it counts', () => {
  const M = freshEmsalo(), wrong = [0, 1, 2, 3, 4, 5, 6, 7].find(k => k !== TUNE[0] && k !== TUNE[2])
  let n = strike(M, strike(M, 0, TUNE[0]), TUNE[1]); expect(n).toBe(2)
  expect(strike(M, n, wrong)).toBe(0)
  if (TUNE[2] !== TUNE[0]) expect(strike(M, n, TUNE[0])).toBe(1)
  expect(M.panel).toBe(false); play(M); expect(M.panel).toBe(true)
})
test('the lock opens for the code alone', () => {
  const M = freshEmsalo()
  expect(tryCode(M, [...CODE].reverse())).toBe(false); expect(tryCode(M, [0, 0, 0, 0])).toBe(false); expect(M.skap).toBe(false)
  expect(tryCode(M, CODE)).toBe(true); expect(M.skap).toBe(true)
})
test("the last page puts the player's name in the guest book", () => {
  const M = freshEmsalo(), before = guestsOf(M).length
  KEY(M); FUEL(M); expect(guestsOf(M).length).toBe(before); CHART(M); expect(guestsOf(M).length).toBe(before + 1)
})
test('Dagbok tells of clues once they are seen, and never of the answers', () => {
  const M = freshEmsalo(); expect(cluesOf(M)).toEqual([]); expect(emsaloGoal(M)).not.toMatch(/motor|bensin|sjökort/)
  use(M, 'grind'); expect(emsaloGoal(M)).toMatch(/annan väg/); use(M, 'bat'); expect(emsaloGoal(M)).toBe('Hitta motor, bensin och sjökort till båten')
  KEY(M); expect(emsaloGoal(M)).toBe('Hitta bensin och sjökort till båten')
  FUEL(M); CHART(M); const said = JSON.stringify(cluesOf(M))
  expect(cluesOf(M).filter(c => c.id.startsWith('sida')).length).toBe(PAGES.length)
  expect(said).not.toContain(CODE.join('')); expect(emsaloDone(M)).toContain('Få fram sjökortet')
})
test('a kept mission comes back as it was, a broken one whole', () => {
  const M = freshEmsalo(); KEY(M); CHART(M); use(M, 'lykta2')
  expect(restoreEmsalo(JSON.parse(JSON.stringify(M)))).toEqual(M)
  for (const k of [null, 7, { motor: 9, lyktor: 'x', sidor: 40 }]) expect(restoreEmsalo(k)).toEqual(freshEmsalo())
})

test('every spot has a place to stand that the walker can get to', () => {
  const env = createEnv(trunks()), r = WALKER.r, step = .2, key = (x, z, y) => `${Math.round(x / step)},${Math.round(z / step)},${y > 2.3 ? 1 : 0}`
  const seen = new Set(), todo = [[SPAWN.x, SPAWN.z, SPAWN.y]], got = new Set(), at = [], _p = {}
  while (todo.length) {
    const [x, z, y] = todo.pop()
    for (const id of spotsAt(x, z, y, at)) got.add(id)
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const nx = x + dx, nz = z + dz, ny = env.floorAt(nx, nz, y), k = key(nx, nz, ny)
      if (seen.has(k) || Math.abs(ny - y) > WALKER.step || ny < WATER - .3 || Math.abs(nx) > 23.7 || nz > 22.9 || nz < -44) continue
      _p.x = nx; _p.z = nz; (ny > 2.2 && Math.abs(nx) < 7.2 && Math.abs(nz) < 5 ? env.upper : env.ground).push(nx, nz, r * .9, _p, ny + .14)
      if (Math.hypot(_p.x - nx, _p.z - nz) > .02) continue
      seen.add(k); todo.push([nx, nz, ny])
    }
  }
  expect(Object.keys(SPOTS).filter(id => !got.has(id))).toEqual([])
  expect(LAMPS.length).toBe(LIT.length)
}, 60000)
