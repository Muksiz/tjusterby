// Headless tests for the traffic lights' cycle in src/world/signal.js: run with `bun test`.
import { describe, test, expect } from 'bun:test'
import { GREEN, AMBER, ALLRED, CYCLE, HOLD_MAX, MIN_GREEN, MAX_GREEN, phaseState, newSignal, stepSignal, approachLoad, moverTakes, carTakes, oncomingMutual, mainStreets } from '../src/world/signal.js'

const run = (sig, secs, busy = () => false, dt = .1) => { for (let t = 0; t < secs; t += dt) stepSignal(sig, dt, busy(t)) }

describe('traffic light cycle', () => {
  test('one phase green at a time, with all-red between', () => {
    for (let tau = 0; tau < CYCLE; tau += .25) {
      const a = phaseState(tau, 0), b = phaseState(tau, 1)
      expect(a !== 'r' && b !== 'r').toBe(false)
    }
    expect(phaseState(1, 0)).toBe('g'); expect(phaseState(1, 1)).toBe('r')
    expect(phaseState(GREEN[0] + 1, 0)).toBe('y')
    expect(phaseState(GREEN[0] + AMBER + .5, 0)).toBe('r'); expect(phaseState(GREEN[0] + AMBER + .5, 1)).toBe('r')
    expect(phaseState(GREEN[0] + AMBER + ALLRED + 1, 1)).toBe('g')
  })
  test('with the box clear it runs like a clock', () => {
    const sig = newSignal(0)
    run(sig, CYCLE + 2)
    expect(sig.tau).toBeCloseTo(2, 3)
  })
  test('the all-red before a green holds while the box is busy, then goes on', () => {
    const sig = newSignal(0), end = GREEN[0] + AMBER + ALLRED
    // into phase 0's all-red, then a vehicle still in the box for 6 s
    run(sig, end - .5)
    const busyFor = 6
    run(sig, busyFor, t => true)
    expect(phaseState(sig.tau, 1)).toBe('r')
    expect(phaseState(sig.tau, 0)).toBe('r')
    expect(sig.held).toBeGreaterThan(busyFor - 1)
    run(sig, 1)
    expect(phaseState(sig.tau, 1)).toBe('g')
    expect(sig.held).toBe(0)
  })
  test('busy during green changes nothing', () => {
    const a = newSignal(0), b = newSignal(0)
    run(a, 10, () => true); run(b, 10)
    expect(a.tau).toBeCloseTo(b.tau, 6)
  })
  test('a box that never clears holds the light at most HOLD_MAX', () => {
    const sig = newSignal(CYCLE - ALLRED / 2)
    run(sig, HOLD_MAX + 3, () => true)
    expect(phaseState(sig.tau, 0)).toBe('g')
  })
})

describe('actuated green (the queues at the lights)', () => {
  // run with the queue on each phase given by want(t)
  const go = (sig, secs, want, dt = .1) => { for (let t = 0; t < secs; t += dt) stepSignal(sig, dt, false, want(t)) }
  test('a green holds past its time while a queue is still on it, so the line clears', () => {
    const sig = newSignal(0)
    go(sig, GREEN[0] + 5, () => [4, 3])
    expect(phaseState(sig.tau, 0)).toBe('g')
    // its queue gone: it ends (the other phase is waiting)
    go(sig, .5, () => [0, 3])
    expect(phaseState(sig.tau, 0)).toBe('y')
  })
  test('but not past MAX_GREEN when the other road is waiting', () => {
    const sig = newSignal(0)
    go(sig, MAX_GREEN[0] + 1, () => [9, 2])
    expect(phaseState(sig.tau, 0)).not.toBe('g')
  })
  test('it ends early when nothing comes on it and the other road waits, after MIN_GREEN', () => {
    const sig = newSignal(0)
    go(sig, MIN_GREEN - 1, () => [0, 2])
    expect(phaseState(sig.tau, 0)).toBe('g')
    go(sig, 1.5, () => [0, 2])
    expect(phaseState(sig.tau, 0)).toBe('y')
    // and the other road's green comes after the amber and all-red
    go(sig, AMBER + ALLRED + .3, () => [0, 2])
    expect(phaseState(sig.tau, 1)).toBe('g')
  })
  test('with no one waiting on the other road the green stays', () => {
    const sig = newSignal(0)
    go(sig, CYCLE * 3, () => [0, 0])
    expect(phaseState(sig.tau, 0)).toBe('g')
    go(sig, CYCLE * 3, () => [5, 0])
    expect(phaseState(sig.tau, 0)).toBe('g')
  })
  test('the side road gets its turn and gives it back', () => {
    const sig = newSignal(0)
    go(sig, MIN_GREEN + 1, () => [0, 3])
    go(sig, AMBER + ALLRED + .5, () => [0, 3])
    expect(phaseState(sig.tau, 1)).toBe('g')
    // the side road's queue cleared, the main road waiting: back to it
    go(sig, MIN_GREEN + AMBER + ALLRED + 1, () => [3, 0])
    expect(phaseState(sig.tau, 0)).toBe('g')
  })
  test('a way in counts what comes up to its stop line, not what leaves or comes the other way', () => {
    // the way in along -x towards the stop line at x 0 (traffic comes in going +x), two pieces of 10
    const way = [{ x: 0, z: 0, tx: 1, tz: 0, len: 10 }, { x: -10, z: 0, tx: 1, tz: 0, len: 10 }]
    const vs = [
      { x: -3, z: 1.2, hx: 1, hz: 0 }, // waiting at the line
      { x: -15, z: 1, hx: 1, hz: 0, w: 2 }, // a bus further back
      { x: -5, z: -1.3, hx: -1, hz: 0 }, // going the other way
      { x: 4, z: 1, hx: 1, hz: 0 }, // past the line, in the junction
      { x: -30, z: 1, hx: 1, hz: 0 }, // too far back
      { x: -5, z: 9, hx: 1, hz: 0 }, // on another road beside it
    ]
    expect(approachLoad(way, vs)).toBe(3)
  })
})

describe('room past a light', () => {
  // a bus (half 6.5 long, 1 wide either side) standing at (x, z), heading (hx, hz)
  const bus = (hx, hz, x = 10, z = 0) => ({ x, z, hx, hz, half: 6.5, hw: 1 })
  test('one coming the other way takes no room, even with the lanes close together', () => {
    // the point on the way out, at (10, 0), going +x; the bus faces -x, 1.2 to the side where the lanes close in (in
    // the game 1.3 against a reach of 1.31 held two buses facing each other across K5 for good)
    expect(moverTakes(10, 0, 1, 0, bus(-1, 0, 10, 1.2))).toBe(false)
    expect(carTakes(10, 0, 1, 0, { x: 10.5, z: 1.2, hx: -1, hz: 0 }, 1.8)).toBe(false)
  })
  test('one going the same way or across does', () => {
    expect(moverTakes(10, 0, 1, 0, bus(1, 0))).toBe(true)
    expect(moverTakes(10, 0, 1, 0, bus(0, 1, 10, 0))).toBe(true)
    expect(carTakes(10, 0, 1, 0, { x: 10.5, z: .5, hx: 1, hz: 0 }, 1.8)).toBe(true)
    expect(carTakes(10, 0, 1, 0, { x: 10.5, z: .5, hx: 0, hz: -1 }, 1.8)).toBe(true)
  })
  test('one clear of the point takes none', () => {
    expect(moverTakes(10, 0, 1, 0, bus(1, 0, 30, 0))).toBe(false)
    expect(moverTakes(10, 0, 1, 0, bus(1, 0, 10, 3))).toBe(false)
  })
})

describe('two big ones meeting in a bend', () => {
  test('each held up by the other, coming towards each other: they are meeting', () => {
    const a = {}, b = {}
    a.heldBy = b; b.heldBy = a
    // (headings 144° apart, as two dump trucks in the bend at K4 that stood for good)
    expect(oncomingMutual(a, b, Math.cos(144 / 57.3))).toBe(true)
    // once a moves it is no longer held by b
    a.heldBy = null
    expect(oncomingMutual(b, a, Math.cos(144 / 57.3))).toBe(false)
  })
  test('one behind another going the same way, or held by something else, still waits', () => {
    const a = {}, b = {}, c = {}
    a.heldBy = b; b.heldBy = a
    expect(oncomingMutual(a, b, .9)).toBe(false)
    a.heldBy = c
    expect(oncomingMutual(a, b, -1)).toBe(false)
    expect(oncomingMutual(a, null, -1)).toBe(false)
  })
})

// K8 (r0×r9) and K7 (r0×r7) in Borgå stand 29 apart on r0, on one clock: a bus turning out of r9 that had to stop for
// K7's red was left in K8's box, and K8's all-red waited for it while K7 stayed red for the bus ahead of it
import { nextLight, linkClear, LINK_SPARE } from '../src/world/signal.js'
describe('lights close together', () => {
  const box = { stop: 8.5 }, K8 = { light: box, s: 100 }, K7 = { light: box, s: 129 }, far = { light: box, s: 300 }
  const Xs = [far, K7, K8]
  test('the next light along the path, either way, and the room between their boxes', () => {
    expect(nextLight(Xs, K8, 1).X).toBe(K7)
    expect(nextLight(Xs, K8, 1).room).toBeCloseTo(12)
    expect(nextLight(Xs, K7, -1).X).toBe(K8)
    expect(nextLight(Xs, far, 1)).toBeNull()
  })
  test('nothing goes through K8 on green when K7 ahead is red and the stretch between is too short for it', () => {
    const next = nextLight(Xs, K8, 1)
    // (a bus, 9.2 long, fits in the 12 between the boxes with LINK_SPARE over, stopped at K7's line: roomPast keeps a
    // second one out while it stands there; something longer doesn't fit at all)
    expect(linkClear(next, 9.2, true)).toBe(true)
    expect(linkClear(next, 11, true)).toBe(false)
    expect(linkClear(next, 11, false)).toBe(true)
    expect(linkClear(next, next.room - LINK_SPARE + .1, true)).toBe(false)
    // (where the next light is far, it waits there, clear of this one's box)
    expect(linkClear(nextLight(Xs, K7, 1), 11, true)).toBe(true)
    expect(linkClear(null, 11, true)).toBe(true)
  })
})

// K7 on r0 in Borgå runs on one clock with K8 and K5: its own other road (r7) empty, it kept r0 red all the same
// while the group's other-road green served the queue on r9 at K8
import { skipSide, skippedState, RIVAL_R } from '../src/world/signal.js'
describe('a light in a group skips its empty other road', () => {
  test('decided as the through road green ends, held until it is green again', () => {
    expect(skipSide(false, true, false, 0)).toBe(true)
    expect(skipSide(false, true, false, 2)).toBe(false)
    // (one who comes up meanwhile waits for the next cycle: it is decided only as the green ends)
    expect(skipSide(true, false, false, 3)).toBe(true)
    expect(skipSide(false, false, false, 0)).toBe(false)
    expect(skipSide(true, false, true, 0)).toBe(false)
  })
  test('next to a light with a bigger queue on its other road (the rival, closer than RIVAL_R), it skips too, until its own is the bigger', () => {
    // K7, 29 from K8: r9's queue of 9 at K8 lets out on to r0 towards K7
    expect(skipSide(false, true, false, 2, 9)).toBe(true)
    expect(skipSide(false, true, false, 9, 9)).toBe(false)
    expect(skipSide(false, true, false, 10, 9)).toBe(false)
    // and the rival itself (its own queue the bigger) does not
    expect(skipSide(false, true, false, 9, 2)).toBe(false)
  })
  test('skipping: the through road green, the other red', () => {
    expect(skippedState(0)).toBe('g')
    expect(skippedState(1)).toBe('r')
  })
  test('over a cycle with no one on its other road, the through road never turns red', () => {
    let sig = newSignal(0), skip = false, was = true, red = 0
    for (let t = 0; t < 2 * CYCLE; t += .1) {
      stepSignal(sig, .1, false)
      const g0 = phaseState(sig.tau, 0) === 'g'
      skip = skipSide(skip, was, g0, 0); was = g0
      if ((skip ? skippedState(0) : phaseState(sig.tau, 0)) !== 'g') red++
    }
    expect(red).toBe(0)
  })
})

// the last-car rule: a green lasts until the cars it let go have left, late comers stop
import { wayPos, queueOn, markGreen, greenStep, toldStop, QUEUE_GAP, LAST_LEFT, LAST_EXT } from '../src/world/signal.js'
describe('last car', () => {
  // a straight way in along +x to a light at x = 0 (stop box 6): pieces from the stop line back
  const way = [0, 1, 2, 3, 4, 5].map(i => ({ x: -6 - i * 10, z: 0, tx: 1, tz: 0, len: 10 }))
  const ways = [{ way, x: 0, z: 0, stop: 6 }]
  const car = (d, id) => ({ x: -6 - d, z: 0, hx: 1, hz: 0, ref: id })
  test('wayPos: distance back from the stop line, heading in only', () => {
    expect(wayPos(way, car(0, 1))).toBeCloseTo(0)
    expect(wayPos(way, car(23, 1))).toBeCloseTo(23)
    expect(wayPos(way, { ...car(5, 1), hx: -1 })).toBeNull()
    expect(wayPos(way, { ...car(5, 1), z: 8 })).toBeNull()
    expect(wayPos(way, car(80, 1))).toBeNull()
  })
  test('queueOn: from the stop line back, broken by a gap', () => {
    const q = queueOn(way, [car(14, 'c'), car(2, 'a'), car(8, 'b'), car(14 + QUEUE_GAP + 5, 'far')])
    expect(q.map(o => o.v.ref)).toEqual(['a', 'b', 'c'])
    expect(queueOn(way, [car(30, 'x')])).toEqual([])
  })
  test('the green lasts until the last car marked has left', () => {
    const vs = [car(2, 'a'), car(8, 'b'), car(14, 'c')]
    const G = markGreen(0, ways, vs)
    expect(G.last[0]).toBe('c')
    expect(greenStep(G, ways, vs, 5)).toBe(3)
    // a and b through the junction and beyond its box
    vs[0].x = 20; vs[1].x = 12
    expect(greenStep(G, ways, vs, 5)).toBe(1)
    vs[2].x = 3   // c in the box: still to go
    expect(greenStep(G, ways, vs, 5)).toBe(1)
    vs[2].x = 15
    expect(greenStep(G, ways, vs, 5)).toBe(0)
  })
  test('a late comer stops when few are left; with more left it is the new last, at most LAST_EXT times', () => {
    const vs = Array.from({ length: LAST_LEFT + 2 }, (_, i) => car(2 + i * 6, 'q' + i))
    const G = markGreen(0, ways, vs)
    const late = []
    for (let k = 0; k < LAST_EXT + 1; k++) { const c = car(40 + k * 6, 'late' + k); late.push(c); vs.push(c); greenStep(G, ways, vs, 5) }
    late.slice(0, LAST_EXT).forEach(c => expect(toldStop(G, 0, c.ref)).toBe(false))
    expect(G.last[0]).toBe('late' + (LAST_EXT - 1))
    expect(toldStop(G, 0, late[LAST_EXT].ref)).toBe(true)
    // only for this phase
    expect(toldStop(G, 1, late[LAST_EXT].ref)).toBe(false)
    // with few left a new comer stops at once
    const G2 = markGreen(0, ways, [car(2, 'a')]), vs2 = [car(2, 'a'), car(30, 'b')]
    greenStep(G2, ways, vs2, 5)
    expect(toldStop(G2, 0, 'b')).toBe(true)
  })
  test('with no one waiting on the other road no one is stopped', () => {
    const vs = [car(2, 'a'), car(30, 'b')]
    const G = markGreen(0, ways, [vs[0]])
    greenStep(G, ways, vs, 5)
    expect(toldStop(G, 0, 'b')).toBe(true)
    expect(greenStep(G, ways, vs, 0)).toBe(2)
    expect(toldStop(G, 0, 'b')).toBe(false)
  })
})

describe('the through phase', () => {
  const deg = d => d * Math.PI / 180
  test('the through street alone where it runs through the junction', () => {
    const arms = [{ id: 'A', a: deg(0) }, { id: 'A', a: deg(180) }, { id: 'B', a: deg(90) }, { id: 'C', a: deg(-90) }]
    expect([...mainStreets(arms, 'A')]).toEqual(['A'])
  })
  test('where it ends, the street straight on from it too (a road that changes its name at the light)', () => {
    // (Helsingforsvägen at -36°, going on as Nya Borgåvägen at 147°, Sköldviksvägen off it at 55°)
    const arms = [{ id: 'H', a: deg(-36) }, { id: 'N', a: deg(147) }, { id: 'S', a: deg(55) }]
    expect([...mainStreets(arms, 'H')].sort()).toEqual(['H', 'N'])
    // (across the ±180° seam)
    expect([...mainStreets([{ id: 'H', a: deg(170) }, { id: 'N', a: deg(-15) }, { id: 'S', a: deg(80) }], 'H')].sort()).toEqual(['H', 'N'])
  })
  test('not a street that turns off: a T where the through street ends has no straight on', () => {
    const arms = [{ id: 'L', a: deg(-85) }, { id: 'M', a: deg(-168) }, { id: 'V', a: deg(-19) }]
    expect([...mainStreets(arms, 'L')]).toEqual(['L'])
  })
})
