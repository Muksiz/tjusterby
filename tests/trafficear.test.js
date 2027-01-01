// Headless tests for what is heard round the camera: the vehicles that pass (src/world/trafficear.js), their voices
// (src/audio/trafficsound.js), and a town and the places with a sound of their own (src/world/listen.js). Run with `bun test`.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { BOARD, setBoard } from '../src/world/geo.js'
import { buildListener } from '../src/world/listen.js'
import { createTrafficEar, SLOTS } from '../src/world/trafficear.js'
import { createTrafficSound } from '../src/audio/trafficsound.js'

const car = (x, z, v = 14, o = {}) => ({ x, y: 0, z, vx: v, vz: 0, half: 1.6, kind: 'car', ref: o.ref ?? {}, ...o }), eye = { x: 0, y: 1.5, z: 0 }

describe('the vehicles that are heard', () => {
  test('nearer and faster is louder, on its own side, and lower once it has gone by', () => {
    const hear = createTrafficEar(), of = o => ({ ...hear([o], eye, 1, 0).find(s => s.ref === o.ref) })
    expect(of(car(6, 0)).gain).toBeGreaterThan(of(car(30, 0)).gain * 3)
    expect(of(car(8, 0)).gain).toBeGreaterThan(of(car(8, 0, 2)).gain * 2)
    expect(of(car(12, 0)).pan).toBeGreaterThan(.5); expect(of(car(-12, 0)).pan).toBeLessThan(-.5)
    expect(of(car(-20, 3)).rate).toBeGreaterThan(1); expect(of(car(20, 3)).rate).toBeLessThan(1)
  })
  test('no more than there are voices for; each keeps its own while it is heard, and far off or parked is silent', () => {
    const hear = createTrafficEar(), list = Array.from({ length: 20 }, (_, i) => car(4 + i, 0))
    const slots = hear(list, eye, 1, 0), at = slots.map(s => s.ref)
    expect(new Set(at).size).toBe(SLOTS); expect(at).toEqual(expect.arrayContaining([list[0].ref, list[5].ref]))
    // (the next one a little nearer does not take a slot over at once)
    list[6].x = 8.6; expect(hear(list, eye, 1, 0).map(s => s.ref)).toEqual(at)
    expect(hear([car(400, 0), car(5, 0, 0, { kind: 'mover' })], eye, 1, 0).every(s => !s.ref && s.gain === 0)).toBe(true)
  })
  test('a road with many cars is busy; one car alone, parked ones and those far off are not', () => {
    const hear = createTrafficEar(), busy = (...list) => { hear(list, eye, 1, 0); return hear.busy }, many = Array.from({ length: 8 }, (_, i) => car(10 + 8 * i, 5))
    expect(busy()).toBe(0); expect(busy(car(5, 0))).toBe(0)
    expect(busy(car(5, 0), car(6, 4, 0, { kind: 'mover' }))).toBe(0)
    expect(busy(...many)).toBe(1); expect(busy(car(5, 0), car(20, 0))).toBeGreaterThan(.5)
    expect(busy(car(5, 0), car(700, 0))).toBeLessThan(.05)
  })
  test('a voice is made for the first car heard, and goes down before it takes another', () => {
    const made = [], param = v => ({ value: v, setTargetAtTime(x) { expect(Number.isFinite(x)).toBe(true); this.value = x } })
    const node = () => { const n = { gain: param(1), frequency: param(0), Q: param(0), pan: param(0), playbackRate: param(1), connect: d => d, start() {} }; made.push(n); return n }
    const ctx = { currentTime: 0, sampleRate: 8000, createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }), createGain: node, createBiquadFilter: node, createStereoPanner: node, createBufferSource: node, createOscillator: node }
    const sound = createTrafficSound({ ctx, out: node(), noise: {}, brown: {} }), hear = createTrafficEar(), a = car(5, 0), b = car(6, 0)
    sound.update(hear([], eye, 1, 0)); expect(sound.size).toBe(0)
    sound.update(hear([a], eye, 1, 0)); expect(sound.size).toBe(1)
    const level = made[1]; expect(level.gain.value).toBeGreaterThan(.3)
    sound.update(hear([b], eye, 1, 0)); expect(level.gain.value).toBe(0)
    ctx.currentTime = 1; sound.update(hear([b], eye, 1, 0)); expect(level.gain.value).toBeGreaterThan(.3)
    sound.quiet(); expect(level.gain.value).toBe(0)
  })
})

describe('a town and the places with a sound of their own', () => {
  const was = { ...BOARD }
  beforeAll(() => setBoard({ x0: 0, x1: 1200, z0: 0, z1: 1200 }))
  afterAll(() => setBoard(was))
  test('heard where they are and silent far off', () => {
    const houses = []; for (let x = 540; x < 660; x += 8) for (let z = 540; z < 660; z += 8) houses.push({ x, z })
    const hear = buildListener({ sdf: () => 1, farm: () => false, e18Line: [] }, [], [], { houses, heard: [{ kind: 'plant', x: 200, z: 200, r: 16, size: 10 }] })
    const at = (x, z) => hear(x, z, 5, 1, 0, [x, 2, z], 0)
    expect(at(600, 600).town).toBeGreaterThan(.6); expect(at(1000, 1000).town).toBe(0)
    expect(at(206, 200).plant).toBeGreaterThan(.9); expect(at(240, 200).plant).toBeLessThan(at(222, 200).plant); expect(at(400, 200).plant).toBe(0)
    expect(at(216, 200).pan.plant).toBeLessThan(0)
  })
})
