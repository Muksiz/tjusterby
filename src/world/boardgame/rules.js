// How Den försvunna kärnan is played (docs/story-mode.md): the one game of the data center level, in the manner of the old
// Finnish board game with a star to be found. The player is GEM-1, switched off and woken up without its core, which lies under one
// of the tiles; Googol's two technicians look for it too. Pure rules on a plain JSON state, which the story keeps: whoever plays
// (boardworld.js for the player, technician.js for the others) asks what may be done and does it. No DOM, no three.js (tests/boardgame.test.js).
import { EXITS, NODES, PLACES, stepsTo } from './board.js'

// what things cost, and what one begins with (in units of ström)
export const START = 3, TURN = 1, PIPE = 1, LIFT = 3
// what it takes on the die to turn a tile for nothing
export const LUCKY = 4
// The tiles: how many of each there are, and what a memory gives. What is left of the places lies empty
export const TILES = { karna: 1, minne3: 2, minne2: 3, minne1: 4, kort: 2, virus: 3 }
export const WORTH = { minne1: 3, minne2: 5, minne3: 8 }
export const isMemory = kind => kind in WORTH
// who plays, in turn; the first is the player
export const PLAYERS = [{ id: 'gem1', name: 'GEM-1' }, { id: 'goran', name: 'Göran' }, { id: 'anneli', name: 'Anneli' }]
const far = stepsTo(EXITS)
export const DEEP = PLACES.filter(id => far[id] >= 13)
const HOME = { gem1: 'vit', goran: 'entre', anneli: 'grus' }

// where: a node's id; power; card: an access card; core: carries the core
// tiles: { place: kind } of those not turned yet, turned: { place: kind } of the others
// turn: whose; phase: 'start' (roll, take the lift, or turn the tile one stands on by luck), 'move' (the die is thrown: die),
// 'tile' (arrived at a tile: pay or leave it), 'over'; found: the core has been; by: who won, how: 'karna' or 'kort'
export function newGame(rnd = Math.random) {
  const kinds = Object.entries(TILES).flatMap(([k, n]) => Array(n).fill(k))
  while (kinds.length < PLACES.length) kinds.push('tom')
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]] }
  // (the core lies deep: never near a way out, nor where the player wakes up)
  const core = kinds.indexOf('karna')
  if (!DEEP.includes(PLACES[core])) { const j = PLACES.indexOf(DEEP[Math.floor(rnd() * DEEP.length)]); [kinds[core], kinds[j]] = [kinds[j], kinds[core]] }
  return {
    v: 1, turn: 0, phase: 'start', die: 0, found: false, by: null, how: null, rounds: 0,
    players: PLAYERS.map(({ id }) => ({ id, at: HOME[id], power: START, card: false, core: false })),
    tiles: Object.fromEntries(PLACES.map((id, i) => [id, kinds[i]])), turned: {},
  }
}
export const current = G => G.players[G.turn]

// Where die steps from `at` lead: { id: path }, the path from the first step on. Never back the way one came within a move; one may stop
// at any place passed. Into a pipe costs PIPE, once for each pipe one goes into
export function reach(at, die, power) {
  const out = {}
  const walk = (id, from, left, paid, path, inPipe) => {
    for (const { to, pipe } of NODES[id].links) {
      if (to === from || path.includes(to) || to === at) continue
      const fee = paid + (pipe && !inPipe ? PIPE : 0)
      if (fee > power) continue
      const way = [...path, to], stays = pipe && !NODES[to].room && NODES[to].links.length === 2
      if (left === 1 || NODES[to].room) { const was = out[to]; if (!was || fee < was.fee || fee === was.fee && way.length < was.path.length) out[to] = { path: way, fee } }
      if (left > 1) walk(to, id, left - 1, fee, way, stays)
    }
  }
  // (one who stands in a pipe has paid for it)
  walk(at, null, die, 0, [], NODES[at].links.every(l => l.pipe) && !NODES[at].room)
  return out
}

// What whoever's turn it is may do now: a list of { do, ... } that act() takes
export function choices(G) {
  const p = current(G), at = NODES[p.at]
  if (G.phase === 'start') return [{ do: 'roll' }, ...(G.tiles[p.at] ? [{ do: 'luck' }] : []), ...(G.tiles[p.at] && p.power >= TURN ? [{ do: 'pay' }] : []), ...(p.power >= LIFT ? at.lifts.map(to => ({ do: 'lift', to })) : [])]
  if (G.phase === 'move') return Object.entries(reach(p.at, G.die, p.power)).map(([to, { path, fee }]) => ({ do: 'go', to, path, fee }))
  if (G.phase === 'tile') return [...(p.power >= TURN ? [{ do: 'pay' }] : []), { do: 'leave' }]
  return []
}

// One of those done. Returns what happened, in order: [{ on: 'roll' | 'move' | 'lift' | 'pay' | 'tile' | 'miss' | 'win' | 'next', ... }]
export function act(G, what, rnd = Math.random) {
  const p = current(G), out = [], who = G.turn, legal = choices(G).find(c => c.do === what.do && c.to === what.to)
  if (!legal) return out
  const throwDie = () => { G.die = 1 + Math.floor(rnd() * 6); return G.die }
  if (legal.do === 'roll') {
    out.push({ on: 'roll', who, die: throwDie() })
    G.phase = 'move'
    if (!choices(G).length) next(G, out)
  } else if (legal.do === 'luck') {
    const die = throwDie()
    out.push({ on: 'roll', who, die, luck: true })
    if (die >= LUCKY) turnTile(G, p, out)
    else out.push({ on: 'miss', who })
    next(G, out)
  } else if (legal.do === 'pay') {
    p.power -= TURN
    out.push({ on: 'pay', who, n: TURN })
    turnTile(G, p, out)
    next(G, out)
  } else if (legal.do === 'leave') next(G, out)
  else {
    const fee = legal.do === 'lift' ? LIFT : legal.fee
    p.power -= fee
    out.push({ on: legal.do === 'lift' ? 'lift' : 'move', who, from: p.at, path: legal.path ?? [legal.to], fee })
    p.at = legal.to
    arrive(G, p, out)
  }
  return out
}
function arrive(G, p, out) {
  if (EXITS.includes(p.at) && (p.core || p.card && G.found)) { G.phase = 'over'; G.by = G.turn; G.how = p.core ? 'karna' : 'kort'; out.push({ on: 'win', who: G.turn, how: G.how }); return }
  if (!G.tiles[p.at]) return next(G, out)
  G.phase = 'tile'
  // (nothing to choose between)
  if (p.power < TURN) next(G, out)
}
function turnTile(G, p, out) {
  const kind = G.tiles[p.at]
  delete G.tiles[p.at]; G.turned[p.at] = kind
  const e = { on: 'tile', who: G.turn, at: p.at, kind, power: 0 }
  if (kind === 'karna') { p.core = G.found = true }
  if (kind === 'kort') p.card = true
  if (isMemory(kind)) { e.power = WORTH[kind]; p.power += e.power }
  if (kind === 'virus') { e.power = -p.power; p.power = 0 }
  out.push(e)
}
function next(G, out) {
  G.turn = (G.turn + 1) % G.players.length; G.phase = 'start'; G.die = 0
  if (!G.turn) G.rounds++
  out.push({ on: 'next', who: G.turn })
}

// A kept game made whole, or null: there is none to go on with
export function restoreGame(k) {
  if (!k || k.v !== 1 || !Array.isArray(k.players) || k.players.length !== PLAYERS.length || !['start', 'move', 'tile'].includes(k.phase) || !PLAYERS[k.turn]) return null
  const kinds = [...Object.keys(TILES), 'tom'], tiles = {}, turned = {}
  for (const id of PLACES) {
    const face = k.tiles?.[id], up = k.turned?.[id]
    if (kinds.includes(face) === kinds.includes(up)) return null
    if (kinds.includes(face)) tiles[id] = face; else turned[id] = up
  }
  const all = [...Object.values(tiles), ...Object.values(turned)]
  if (Object.entries(TILES).some(([kind, n]) => all.filter(t => t === kind).length !== n)) return null
  const players = PLAYERS.map(({ id }, i) => { const p = k.players[i]; return p?.id === id && Object.hasOwn(NODES, p.at) && Number.isSafeInteger(p.power) && p.power >= 0 ? { id, at: p.at, power: p.power, card: !!p.card, core: !!p.core } : null })
  const found = Object.values(turned).includes('karna')
  if (players.includes(null) || players.filter(p => p.core).length !== +found) return null
  const G = { v: 1, turn: k.turn, phase: k.phase, die: Number.isInteger(k.die) && k.die >= 1 && k.die <= 6 ? k.die : 0, found, by: null, how: null, rounds: Number.isSafeInteger(k.rounds) && k.rounds > 0 ? k.rounds : 0, players, tiles, turned }
  if (G.phase === 'move' && !G.die) return null
  if (G.phase === 'tile' && !tiles[players[G.turn].at]) return null
  return G
}
