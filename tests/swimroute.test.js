// Play through the changing connections with both sets of lockers and the simhall's actual floors and openings.
import { expect, test } from 'bun:test'
import { createSwimRoute } from '../src/story/swimroute.js'
import { PORTALS, ROOM_IDS, SPIRAL, TOP, createBather, floorAt, roomAt, stepBather } from '../src/world/bath/bathplan.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { mulberry } from './swimrnd.js'

const env = createBathEnv()
function through(route, from, to) {
  const p = PORTALS.find(p => !p.see && (p.low === from && p.high === to || p.low === to && p.high === from))
  const mid = (p.lo + p.hi) / 2, d = from === p.low ? .1 : -.1
  const side = v => p.at === 'x' ? { x: mid + v, z: p.c, y: p.y } : { x: p.c, z: mid + v, y: p.y }
  const { x, z, y } = side(-d)
  return route.cross(x, z, y, side(d))
}
function walkIn(route, side) {
  const path = ['aula', 'gang', side + 'Omk', side + 'Dusch', 'hall']
  for (let i = 1; i < path.length; i++) expect(through(route, path[i - 1], path[i])).toBeNull()
}
function tryLeaving(route, side) {
  expect(through(route, 'hall', side + 'Dusch')).toBeNull()
  expect(through(route, side + 'Dusch', side + 'Omk')).toBeNull()
  return through(route, side + 'Omk', 'gang')
}
const room = at => roomAt(at.x, at.z, at.y)?.id

for (const side of ['d', 'h']) test(side + ': repeated attempts bring you back around the hall and cover every room', () => {
  const route = createSwimRoute(mulberry(18)), visited = new Set(['aula', 'gang', 'hall', side + 'Dusch', side + 'Omk'])
  walkIn(route, side)
  let last, returns = 0
  for (let i = 0; i < 60 && (visited.size < ROOM_IDS.length || room(last) !== 'hall'); i++) {
    let at = tryLeaving(route, side)
    expect(room(at)).not.toBe('hall')
    for (let n = 0; n < 10 && room(at) !== 'hall'; n++) {
      const id = room(at)
      expect(visited.has(id), id).toBe(false)
      visited.add(id)
      if (id === 'lykta') at = route.cross(SPIRAL.x + 2, SPIRAL.z, TOP - .9, { x: SPIRAL.x + 2, z: SPIRAL.z, y: TOP - 1.1 })
      else {
        const p = PORTALS.find(p => !p.see && (p.low === id || p.high === id) && !(id.endsWith('Dusch') && p.a.endsWith('Omk')))
        at = through(route, id, p.low === id ? p.high : p.low)
      }
    }
    expect(room(at)).toBe('hall')
    expect(at).not.toEqual(last)
    last = at
    returns++
  }
  expect(visited.size).toBe(ROOM_IDS.length)
  expect(returns).toBeGreaterThan(2)
  expect(room(tryLeaving(route, side))).toBe('hall')
  expect(room(through(route, 'hall', 'dom'))).toBe('aula')
})

test('a settings reload keeps the remaining rooms and the last return', () => {
  const route = createSwimRoute(mulberry(7))
  walkIn(route, 'h')
  tryLeaving(route, 'd')
  const copy = createSwimRoute(mulberry(8))
  copy.back(JSON.parse(JSON.stringify(route.keep())))
  expect(copy.keep()).toEqual(route.keep())
  expect(copy.goal).toBe(route.goal)
})

test('each destination has a stable landing, including water and the upper floor', () => {
  for (const id of ROOM_IDS.filter(id => !['aula', 'gang'].includes(id))) {
    for (const r of [0, .25, .5, .75, .999]) {
      const route = createSwimRoute(() => r)
      route.back({ active: true, left: 1, unseen: id === 'hall' ? [] : [id] })
      const at = through(route, 'dOmk', 'gang')
      expect(room(at)).toBe(id)
      const me = createBather({ ...at, pitch: 0, y: floorAt(at.x, at.z, at.y) })
      for (let i = 0; i < 10; i++) stepBather(me, {}, 1 / 30, env)
      expect(Number.isFinite(me.y), id).toBe(true)
      expect(Math.hypot(me.x - at.x, me.z - at.z), id).toBeLessThan(.05)
    }
  }
})

test('the real walker crosses the upstairs showers and lockers without triggering doors below them', () => {
  const route = createSwimRoute(mulberry(42))
  function walk(x, z, y, yaw) {
    const me = createBather({ x, z, y, yaw, pitch: 0 })
    for (let i = 0; i < 10; i++) {
      const { x, z, y } = me
      stepBather(me, { f: 1, run: true }, 1 / 30, env)
      const at = route.cross(x, z, y, me)
      if (at) return room(at)
    }
    return room(me)
  }
  expect(walk(-14, 1.4, 4.8, 0)).toBe('hall')
  expect(walk(-42.5, -.8, 4.8, Math.PI)).toBe('hDusch')
  expect(walk(-42.5, 10.6, 4.8, Math.PI)).toBe('hOmk')
  const id = walk(-39.5, 22.2, 4.8, Math.PI)
  expect(ROOM_IDS.includes(id)).toBe(true)
  expect(['gang', 'hall', 'hOmk', 'hDusch']).not.toContain(id)
})

test('turning around inside the wet passage counts only after crossing its middle, even diving', () => {
  const route = createSwimRoute(mulberry(3))
  walkIn(route, 'd')
  const before = route.keep()
  expect(route.cross(20, 23.45, -2.17, { x: 20, z: 23.65, y: -2.17, dive: 1 })).toBeNull()
  expect(route.keep()).toEqual(before)
  expect(route.cross(20, 23.65, -2.17, { x: 20, z: 23.9, y: -2.17, dive: 1 })).toBeTruthy()
})
