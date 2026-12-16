import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { createEngineSound } from '../src/enginesound.js'
import { createCar } from '../src/world/walk.js'
import { boxStep } from '../src/world/m5drive.js'

test('both local M5 banks fit the loop and pop boundaries without silent or clipped sections', () => {
  for (const name of ['exterior', 'cabin']) {
    const wav = readFileSync(new URL('../public/audio/m5-' + name + '.wav', import.meta.url))
    expect(wav.readUInt32LE(24)).toBe(44100)
    const pcm = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2)
    expect(pcm.length).toBe(4.75 * 44100)
    let start = 0
    for (const end of [1.5, 2, 2.5, 3, 3.5, 4, 4.25, 4.5, 4.75]) {
      let peak = 0
      for (let i = start; i < end * 44100; i++) peak = Math.max(peak, Math.abs(pcm[i]))
      expect(peak).toBeGreaterThan(8000)
      expect(peak).toBeLessThan(32767)
      expect(Math.abs(pcm[start] - pcm[end * 44100 - 1])).toBeLessThan(1000)
      start = end * 44100
    }
  }
})

function fixture() {
  const sources = [], requests = []
  const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v } })
  function node() {
    return {
      gain: param(), frequency: param(), playbackRate: param(), Q: param(),
      connect(to) { this.to = to; return to },
      start(...args) { this.args = args; sources.push(this) },
      stop(t) { this.end = t },
    }
  }
  const ctx = { currentTime: 1, createGain: node, createBiquadFilter: node, createBufferSource: node, createOscillator: node }
  const sound = createEngineSound(() => ({ ctx, out: {}, noise: {} }), async (_, cabin) => {
    requests.push(cabin)
    return cabin ? 'cabin' : 'exterior'
  })
  return { sources, requests, sound, car: createCar(0, 0, 0, 0) }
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
  expect(outside.filter(s => s.buffer === 'exterior')).toHaveLength(6)
  sound.update(car, true)
  expect(outside.every(s => !s.end)).toBe(true)
  await Promise.resolve()
  sound.update(car, true)
  expect(outside.every(s => s.end)).toBe(true)
  expect(sources.filter(s => s.buffer === 'cabin')).toHaveLength(6)
  sound.update(null)
  expect(sources.every(s => s.end)).toBe(true)
  sound.update(car)
  expect(requests).toEqual([false, true])
})

test('RPM tracks a real upshift, exhaust fires once per event and lift blends to coast', async () => {
  const { sound, car, sources } = fixture()
  sound.update(car)
  await Promise.resolve()
  sound.update(car)
  const loops = sources.filter(s => s.buffer === 'exterior')
  const pops = () => sources.filter(s => s.buffer === 'exterior' && !s.loop)
  expect(loops[0].to.gain.value).toBeGreaterThan(.2)
  car.throttle = 1
  boxStep(car.box, 60, 1, .02)
  sound.update(car)
  const high = loops[4].playbackRate.value
  expect(loops[4].to.gain.value).toBeGreaterThan(.9)
  boxStep(car.box, 63, 1, .02)
  sound.update(car)
  sound.update(car)
  expect(loops[4].playbackRate.value).toBeLessThan(high)
  expect(pops()).toHaveLength(1)
  expect(pops()[0].args[1]).toBeGreaterThanOrEqual(4)
  expect(loops[5].to.gain.value).toBe(0)
  car.throttle = 0
  boxStep(car.box, 63, 0, .02)
  sound.update(car)
  expect(loops[5].to.gain.value).toBeGreaterThan(.4)
  expect(pops()).toHaveLength(2)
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
