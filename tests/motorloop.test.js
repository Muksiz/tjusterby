// The engine made here (src/audio/motorloop.js): a loop without a seam that small speakers can play, and the revs of what passes
import { expect, test } from 'bun:test'
import { motorLoop, passingRevs } from '../src/audio/motorloop.js'

let seed = 1
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

test('the loop meets itself, is never clipped, and has a good part above what a small speaker starts at', () => {
  for (const o of [{ cylinders: 4 }, { cylinders: 6, body: 1.5 }, { cylinders: 6, body: .55 }, { cylinders: 8, body: .8 }]) {
    const d = motorLoop(16000, { ...o, rnd })
    let step = 0, peak = 0, all = 0, high = 0, low = 0
    for (let i = 1; i < d.length; i++) { step = Math.max(step, Math.abs(d[i] - d[i - 1])); peak = Math.max(peak, Math.abs(d[i])); low += (d[i] - low) * .046; all += d[i] ** 2; high += (d[i] - low) ** 2 }
    expect(peak).toBeLessThan(1); expect(Math.abs(d[0] - d.at(-1))).toBeLessThanOrEqual(step)
    expect(high / all).toBeGreaterThan(.33) // (the recordings at few revs: under a tenth)
  }
})

test('what passes changes up as it gains speed, idles when it stands, and does not hunt between two gears', () => {
  for (const heavy of [false, true]) {
    let gear = 0, changes = 0
    for (let v = 0; v < 24; v += .1) { const r = passingRevs(v, gear, heavy); expect(r.gear).toBeGreaterThanOrEqual(gear); expect(r.rpm).toBeGreaterThan(500); expect(r.rpm).toBeLessThan(3400); gear = r.gear }
    expect(gear).toBeGreaterThan(2)
    for (let i = 0; i < 40; i++) { const r = passingRevs(8.1 + .4 * Math.sin(i), gear, heavy); if (r.gear !== gear) changes++; gear = r.gear }
    expect(changes).toBeLessThan(3)
  }
})
