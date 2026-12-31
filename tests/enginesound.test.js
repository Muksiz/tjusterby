import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createEngineSound } from '../src/audio/enginesound.js'
import { createCar, KMH } from '../src/world/walk.js'
import layout from '../src/audio/m5bank.json'
import { boxStep, drivetrain, rpmAt } from '../src/world/m5drive.js'

const layers = [layout.idle, ...layout.power, ...layout.coast]
const popStart = layers.reduce((sum, layer) => sum + layer[1], 0)

test('both local M5 banks fit the loop and pop boundaries without silent or clipped sections', () => {
  expect(layout.power.length).toBeGreaterThanOrEqual(12)
  expect(layout.coast.length).toBeGreaterThanOrEqual(5)
  expect(layout.pops).toBeGreaterThanOrEqual(12)
  for (const name of ['exterior', 'cabin']) {
    const wav = readFileSync(new URL('../public/audio/m5-' + name + '.wav', import.meta.url))
    expect(wav.readUInt32LE(24)).toBe(44100)
    const pcm = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2)
    expect(pcm.length).toBe((popStart + layout.pops * layout.popSeconds) * 44100)
    let start = 0
    const durations = layers.map(layer => layer[1])
    expect(Math.min(...durations)).toBeGreaterThanOrEqual(1)
    const distinct = new Set()
    for (const duration of [...durations, ...Array(layout.pops).fill(layout.popSeconds)]) {
      const end = start / 44100 + duration
      distinct.add(Bun.hash(pcm.subarray(start, end * 44100)))
      let peak = 0
      for (let i = start; i < end * 44100; i++) peak = Math.max(peak, Math.abs(pcm[i]))
      expect(peak).toBeGreaterThan(8000)
      expect(peak).toBeLessThan(32767)
      expect(Math.abs(pcm[start] - pcm[end * 44100 - 1])).toBeLessThan(1000)
      start = end * 44100
    }
    expect(distinct.size).toBe(layers.length + layout.pops)
  }
})

function fixture(kind = 'm5') {
  const sources = [], requests = []
  const early = [] // how far ahead of the clock each glide begins
  const param = () => ({ value: 0, setTargetAtTime(v, t) { this.value = v; early.push(t - ctx.currentTime) } })
  function node() {
    return {
      gain: param(), frequency: param(), playbackRate: param(), Q: param(),
      connect(to) { this.to = to; return to },
      start(...args) { this.args = args; sources.push(this) },
      stop(t) { this.end = t },
    }
  }
  const ctx = { currentTime: 1, sampleRate: 8000, createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }), createGain: node, createBiquadFilter: node, createBufferSource: node, createOscillator: node }
  const sound = createEngineSound(() => ({ ctx, out: {}, noise: {} }), async (_, cabin) => {
    requests.push(cabin)
    return cabin ? 'cabin' : 'exterior'
  }, () => .5)
  return { ctx, early, sources, requests, sound, car: createCar(0, 0, 0, 0, kind) }
}

test('lazy loading, late decode, camera change, exit and reuse', async () => {
  const { sound, car, sources, requests } = fixture()
  sound.update(null)
  expect(requests).toEqual([])
  sound.update(car)
  sound.update(car)
  sound.update(null)
  await Promise.resolve()
  expect(sources).toHaveLength(0)
  sound.update(car)
  const outside = sources.slice()
  expect(outside.filter(s => s.buffer === 'exterior')).toHaveLength(2)
  sound.update(car, true)
  expect(outside.every(s => !s.end)).toBe(true)
  await Promise.resolve()
  sound.update(car, true)
  expect(outside.every(s => s.end)).toBe(true)
  const cabin = sources.filter(s => s.buffer === 'cabin')
  expect(cabin).toHaveLength(2)
  expect(cabin[0].to.gain.value).toBeGreaterThan(0)
  expect(cabin[1].to.gain.value).toBe(0)
  sound.update(null)
  expect(sources.every(s => s.end)).toBe(true)
  sound.update(car)
  expect(requests).toEqual([false, true])
})

test('a loaded shift thumps once, coasting replaces power and adjacent pops vary', async () => {
  const { ctx, sound, car, sources } = fixture()
  sound.update(car)
  await Promise.resolve()
  sound.update(car)
  const playing = () => sources.filter(s => s.buffer === 'exterior' && s.loop && !s.end)
  const pops = () => sources.filter(s => s.buffer === 'exterior' && !s.loop && !s.to.type)
  expect(playing()[0].to.gain.value).toBeGreaterThan(.2)
  car.box.rnd = () => .1
  for (let i = 0; i < 80; i++) {
    ctx.currentTime += .02
    boxStep(car.box, 60, 1, .02)
    sound.update(car)
    expect(playing().filter(s => s.to.gain.value > 0).length).toBeLessThanOrEqual(4)
  }
  expect(playing().some(s => s.to.gain.value > .8)).toBe(true)
  boxStep(car.box, 63, 1, .02)
  sound.update(car)
  sound.update(car)
  expect(pops()).toHaveLength(1)
  expect(pops()[0].args[1]).toBeGreaterThanOrEqual(popStart)
  expect(sources.some(s => s.playbackRate.value === .68)).toBe(true)
  for (let i = 0; i < 50; i++) {
    ctx.currentTime += .02
    boxStep(car.box, 63, 0, .02)
    sound.update(car)
  }
  const coastStart = popStart - layout.coast.reduce((sum, layer) => sum + layer[1], 0)
  expect(playing().length).toBe(2)
  expect(playing().every(s => s.loopStart >= coastStart)).toBe(true)
  expect(pops().length).toBeGreaterThan(2)
  expect(pops()[0].args[1]).not.toBe(pops()[1].args[1])
})

test('the rev limiter keeps the same loops running instead of starting them again at every bounce', async () => {
  for (const kind of ['m5', 'supra']) {
    const { ctx, sound, car, sources } = fixture(kind), S = drivetrain(kind)
    sound.update(car)
    await Promise.resolve()
    Object.assign(car.box, { manual: true, gear: 3 })
    const kmh = 100 * S.redline / rpmAt(100, 3, S)
    const run = n => { for (let i = 0; i < n; i++) { ctx.currentTime += 1 / 60; boxStep(car.box, kmh, 1, 1 / 60); sound.update(car) } }
    run(60)
    const loops = () => sources.filter(s => s.loop && s.buffer === 'exterior').length, before = loops()
    let low = Infinity, high = 0
    for (let i = 0; i < 120; i++) { run(1); low = Math.min(low, car.box.rpm); high = Math.max(high, car.box.rpm) }
    expect(high - low, kind).toBeGreaterThan(80)
    expect(loops(), kind).toBe(before)
    sound.update(null)
    expect(sources.every(s => s.end), kind).toBe(true)
  }
})

test('every glide begins ahead of the clock: one that begins in the past is a step, and crackles in Firefox', async () => {
  const { ctx, early, sound, car } = fixture('supra')
  sound.update(car, true)
  await Promise.resolve()
  for (let i = 0; i < 60; i++) { ctx.currentTime += 1 / 60; boxStep(car.box, 60, i < 40 ? 1 : 0, 1 / 60); sound.update(car, true) }
  sound.update(null)
  expect(early.length).toBeGreaterThan(500)
  expect(Math.min(...early)).toBeGreaterThan(.03)
})

test('tyre squeal tracks a skid, softens on snow and stops at rest', async () => {
  const { sound, car, sources } = fixture()
  sound.update(car)
  await Promise.resolve()
  sound.update(car)
  const scrub = sources.find(s => s.to.Q?.value === 16).to.to.gain
  expect(scrub.value).toBe(0)
  car.v = 16
  car.skid = .9
  sound.update(car)
  const loud = scrub.value
  expect(loud).toBeGreaterThan(0)
  car.winter = 1
  sound.update(car)
  expect(scrub.value).toBeLessThan(loud)
  car.v = 0
  sound.update(car)
  expect(scrub.value).toBe(0)
})

test('launch control chirps briefly after release, never while staged or on a normal start', async () => {
  const { sound, car, sources } = fixture()
  sound.update(car)
  await Promise.resolve()
  sound.update(car)
  const scrub = sources.find(s => s.to.Q?.value === 16).to.to.gain
  function step(kmh, handbrake = false) {
    car.v = kmh / KMH
    boxStep(car.box, kmh, 1, 1 / 60, handbrake)
    sound.update(car)
    return scrub.value
  }
  expect(step(6)).toBe(0)
  for (let i = 0; i < 60; i++) expect(step(0, true)).toBe(0)
  expect(car.box.launch).toBe(true)
  const peak = step(12)
  expect(peak).toBeGreaterThan(1)
  expect(peak).toBeLessThan(1.65)
  expect(step(14)).toBeGreaterThan(0)
  expect(step(16)).toBeLessThan(peak)
  expect(step(21)).toBeGreaterThan(0)
  expect(step(25)).toBe(0)
})

test('parked idle fades with distance and returns without doubling the engine', async () => {
  const { sound, car, sources } = fixture()
  sound.update(car)
  await Promise.resolve()
  sound.update(car)
  const idle = sources.find(s => s.buffer === 'exterior' && s.loopStart === 0)
  const master = idle.to.to.to.gain
  sound.update(car, false, 2)
  const near = master.value
  expect(near).toBeGreaterThan(.5)
  sound.update(car, false, 18)
  expect(master.value).toBeLessThan(near / 4)
  sound.update(car)
  expect(master.value).toBe(1)
  expect(sources.filter(s => s.buffer === 'exterior' && s.loopStart === 0)).toHaveLength(1)
  sound.update(car, false, 50)
  expect(idle.end).toBeGreaterThan(0)
})

test('V8 stays active in Sport Plus and DSC torque cut softens engine output', async () => {
  const { sound, car, sources } = fixture()
  sound.update(car)
  await Promise.resolve()
  const voices = () => sources.filter(s => s.buffer === 'exterior' && s.loop && !s.end)
  boxStep(car.box, 0, .36, .1)
  sound.update(car)
  expect(voices().length).toBeGreaterThan(0)
  boxStep(car.box, 5, 1, .1)
  sound.update(car)
  const before = voices()[0].to.gain.value
  expect(before).toBeGreaterThan(0)
  car.box.cut = .6
  sound.update(car)
  expect(voices()[0].to.gain.value).toBeLessThan(before)
})

test('Supra, Avant and S1000RR rely on their real low-rev banks without a synthetic motor loop, while M5 keeps its low-rev fill', async () => {
  for (const [kind, wantsFill] of [['supra', false], ['avant', false], ['s1000rr', false], ['m5', true]]) {
    const f = fixture(kind)
    f.sound.update(f.car, false)
    await Promise.resolve()
    f.sound.update(f.car, false)
    expect(f.sources.some(s => s.to?.type === 'highpass'), kind).toBe(wantsFill)
  }
})
