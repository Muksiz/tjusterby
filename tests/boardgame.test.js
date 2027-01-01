// Headless tests for Den försvunna kärnan, the board game of the data center's level: the board (src/world/boardgame/board.js), the rules
// (rules.js), the technicians (technician.js) and what the story keeps of it (src/story/boardrecord.js).
import { describe, expect, test } from 'bun:test'
import { BOARD, EXITS, LIFTS, NODES, PLACES, stepsTo } from '../src/world/boardgame/board.js'
import { DEEP, LIFT, LUCKY, PIPE, START, TILES, TURN, WORTH, act, choices, newGame, reach, restoreGame } from '../src/world/boardgame/rules.js'
import { pick } from '../src/world/boardgame/technician.js'
import { dieTurn } from '../src/world/boardgame/boardworld.js'
import { MEMORIES, freshBoard, nextMemory, restoreBoard } from '../src/story/boardrecord.js'
import { freshStory, inbox, missionsOf, restoreStory, tickStory } from '../src/story/state.js'
import { journalOf } from '../src/story/journal.js'
import { Vector3 } from 'three/webgpu'

const json = o => JSON.parse(JSON.stringify(o))
const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647
// a die that shows what it is told
const shows = (...n) => () => (n.shift() - .5) / 6
// a game with the player at a place and a tile of that kind under them
function at(id, kind, more = {}) {
  const G = newGame(seeded(4)), was = Object.keys(G.tiles).find(k => G.tiles[k] === kind && k !== id)
  if (was && G.tiles[id] !== kind) [G.tiles[was], G.tiles[id]] = [G.tiles[id], G.tiles[was]]
  Object.assign(G.players[0], { at: id, ...more }); return G
}

describe('the board', () => {
  test('whoever has no power left gets everywhere along the cables', () => {
    for (const id of [...PLACES, ...EXITS]) expect(Object.keys(stepsTo([id], false)).length, id).toBeGreaterThanOrEqual(Object.values(NODES).filter(n => n.links.some(l => !l.pipe)).length)
  })
  test('nothing lies on something else, or outside it', () => {
    const all = Object.values(NODES)
    for (const a of all) {
      expect(a.x > .9 && a.x < BOARD.w - .9 && a.y > .9 && a.y < BOARD.h - .9, a.id).toBe(true)
      for (const b of all) if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} ${b.id}`).toBeGreaterThan(a.room || b.room ? .95 : .5)
    }
  })
  test('the lifts join places that have names', () => { for (const id of LIFTS.flat()) expect(NODES[id].room).toBe(true) })
})

describe('the rules', () => {
  test('all the tiles are laid out, the core far from the ways out', () => {
    for (let s = 1; s < 60; s++) {
      const G = newGame(seeded(s)), kinds = Object.values(G.tiles)
      expect(kinds).toHaveLength(PLACES.length)
      for (const k in TILES) expect(kinds.filter(t => t === k)).toHaveLength(TILES[k])
      expect(DEEP).toContain(Object.keys(G.tiles).find(id => G.tiles[id] === 'karna'))
    }
  })
  test('one goes as many steps as the die shows, or stops in a room on the way, and never turns round', () => {
    const r = reach('gang', 6, 0)
    for (const [to, { path }] of Object.entries(r)) { expect(path.length === 6 || NODES[to].room).toBe(true); expect(new Set(path).size).toBe(path.length); expect(path).not.toContain('gang') }
    expect(r.entre.path).toHaveLength(3)
  })
  test('a pipe is paid for once, on the way in, and not at all by whoever has nothing', () => {
    expect(reach('drift', 1, 0)['drift-kulvert-1']).toBeUndefined()
    expect(reach('drift', 1, PIPE)['drift-kulvert-1'].fee).toBe(PIPE); expect(reach('drift', 2, PIPE).kulvert.fee).toBe(PIPE)
    expect(reach('drift-kulvert-1', 1, 0).kulvert.fee).toBe(0)
    const G = at('drift', 'tom'); act(G, { do: 'roll' }, shows(2)); act(G, { do: 'go', to: 'kulvert' }); expect(G.players[0]).toMatchObject({ at: 'kulvert', power: START - PIPE })
  })
  test('a tile is turned for power, or for nothing by luck on a later turn', () => {
    const G = at('hall', 'minne2'); expect(act(G, { do: 'pay' }).find(e => e.on === 'tile')).toMatchObject({ kind: 'minne2', power: WORTH.minne2 })
    expect(G.players[0].power).toBe(START - TURN + WORTH.minne2); expect(G.turn).toBe(1); expect(G.tiles.hall).toBeUndefined()
    const P = at('hall', 'tom', { power: 0 }); expect(choices(P).map(c => c.do)).toEqual(['roll', 'luck'])
    act(P, { do: 'luck' }, shows(LUCKY - 1)); expect(P.tiles.hall).toBe('tom'); expect(P.turn).toBe(1)
    P.turn = 0; act(P, { do: 'luck' }, shows(LUCKY)); expect(P.turned.hall).toBe('tom')
  })
  test('a virus takes all the power there is', () => { const G = at('hall', 'virus', { power: 9 }); act(G, { do: 'pay' }); expect(G.players[0].power).toBe(0) })
  test('a lift goes straight there, for more', () => {
    const [a, b] = LIFTS[0], G = at(a, 'tom', { power: LIFT }); act(G, { do: 'lift', to: b }); expect(G.players[0]).toMatchObject({ at: b, power: 0 })
    const P = at(a, 'tom', { power: LIFT - 1 }); expect(choices(P).some(c => c.do === 'lift')).toBe(false); expect(act(P, { do: 'lift', to: b })).toEqual([])
  })
  test('the core brought to a way out wins; an access card does only once the core is found', () => {
    const out = more => { const G = at('gang', 'tom'); Object.assign(G.players[0], more.me); G.found = !!more.found; act(G, { do: 'roll' }, shows(3)); act(G, { do: 'go', to: 'entre' }); return G }
    expect(out({ me: { core: true }, found: true })).toMatchObject({ phase: 'over', by: 0, how: 'karna' })
    expect(out({ me: { card: true }, found: true })).toMatchObject({ phase: 'over', by: 0, how: 'kort' })
    expect(out({ me: { card: true } }).phase).not.toBe('over'); expect(out({ me: {}, found: true }).phase).not.toBe('over')
  })
  test('what may not be done changes nothing', () => { const G = newGame(seeded(2)), was = json(G); for (const c of [{ do: 'go', to: 'entre' }, { do: 'leave' }, { do: 'x' }]) expect(act(G, c)).toEqual([]); expect(json(G)).toEqual(was) })
})

describe('whole games', () => {
  const rnd = seeded(7), games = Array.from({ length: 150 }, () => { const G = newGame(rnd); let n = 0; while (G.phase !== 'over' && n++ < 3000) act(G, pick(G), rnd); return G })
  test('every one comes to an end, in a fair time', () => {
    expect(games.every(G => G.phase === 'over')).toBe(true)
    const rounds = games.map(G => G.rounds).sort((a, b) => a - b); expect(rounds[75]).toBeGreaterThan(14); expect(rounds[75]).toBeLessThan(36)
  })
  test('nobody always wins', () => { for (const who of [0, 1, 2]) { const n = games.filter(G => G.by === who).length; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(90) } })
  test('the technicians know no more than what lies open', () => {
    const G = newGame(seeded(3)), hide = G => ({ ...json(G), tiles: Object.fromEntries(Object.keys(G.tiles).map(id => [id, 'tom'])) })
    for (let i = 0; i < 200 && G.phase !== 'over'; i++) { const c = pick(G); expect(pick(hide(G))).toEqual(c); act(G, c, rnd) }
  })
})

describe('what is kept', () => {
  test('a game goes on where it was, whenever it was left', () => {
    const rnd = seeded(11), G = newGame(rnd)
    for (let i = 0; i < 400 && G.phase !== 'over'; i++) { const K = restoreGame(json(G)); expect(K).toEqual(json(G)); expect(choices(K)).toEqual(choices(G)); act(G, pick(G), rnd) }
    expect(restoreGame(json(G))).toBe(null)
  })
  test('a broken one is not gone on with', () => {
    const bad = change => { const G = json(newGame(seeded(5))); change(G); return restoreGame(G) }
    for (const change of [G => { delete G.tiles.hall }, G => { G.players.pop() }, G => { G.players[1].at = 'x' }, G => { G.players[0].power = -1 }, G => { G.turn = 9 }, G => { G.phase = 'move' }, G => { G.tiles.hall = 'x' }, G => { G.players[2].core = true }, G => { G.tiles = null }]) expect(bad(change)).toBe(null)
    for (const k of [null, 4, {}, []]) expect(restoreGame(k)).toBe(null)
    expect(restoreBoard({ won: -2, seen: ['datorn', 'x', 4], done: 'ja', game: {} })).toEqual({ ...freshBoard(), seen: ['datorn'] })
    expect(restoreStory(json({ ...freshStory(), missions: {} })).missions.datacenter).toEqual(freshBoard())
  })
  test('each memory is new as long as there are new ones', () => {
    const seen = [], rnd = seeded(8); while (seen.length < MEMORIES.length) { const m = nextMemory(seen, rnd); expect(seen).not.toContain(m.id); seen.push(m.id) }
    expect(MEMORIES).toContain(nextMemory(seen, rnd))
  })
})

describe('in the story', () => {
  test('GEM-1 writes once the mail of the cult has been read and the player has been out, and the game is no place on the map', () => {
    const S = freshStory(); S.missions.naste.done = S.missions.naste.slept = true; tickStory(S, 200); expect(S.mails.spel).toBeUndefined()
    S.started = true; tickStory(S, 1, true); tickStory(S, 1); tickStory(S, 1); expect(inbox(S)[0].id).toBe('stugan'); expect(S.mails.spel).toBeUndefined()
    // (the cabin's mail is read first)
    S.mails.stugan.read = true; tickStory(S, 1, true); expect(S.mails.spel).toBeUndefined(); tickStory(S, 1); expect(inbox(S)[0].id).toBe('spel')
    S.missions.datacenter.begun = S.missions.datacenter.done = true; expect(missionsOf(S).map(m => m.id)).not.toContain('datacenter')
  })
  test('Dagbok tells of it once it has been sat down to', () => {
    const S = freshStory(), section = () => journalOf(S).find(s => s.id === 'datacenter'); expect(section()).toBeUndefined()
    S.missions.datacenter.begun = true; expect(section().items.map(i => i.done)).toEqual([false]); S.missions.datacenter.done = true; expect(section().items.every(i => i.done)).toBe(true)
  })
})

test('the die lies with the number thrown upwards', () => {
  const on = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1], 3: [1, 0, 0], 4: [-1, 0, 0] }
  for (const n in on) expect(new Vector3(...on[n]).applyQuaternion(dieTurn(n)).y).toBeCloseTo(1)
})
