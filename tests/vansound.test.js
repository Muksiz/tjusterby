// Näste's van as it is heard and seen from its driver's seat: its recorded engine (audio/vansound.js), what it says of its
// gears (oildrive.js), and that the cab is closed all round.
import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import layout from '../src/audio/vanbank.json'
import { createVanSound } from '../src/audio/vansound.js'
import { VAN, buildVan } from '../src/assets/oil/van.js'
import { createRides, revsOf } from '../src/world/oil/oildrive.js'

// (what the loading promises have waiting, done)
const settled = () => new Promise(done => setTimeout(done))
const layers = [layout.idle, ...layout.power, ...layout.coast]

test.each(['cabin', 'exterior'])('the van\'s %s bank holds every loop, loud, unclipped and without a seam', name => {
  const wav = readFileSync(new URL(`../public/audio/van-${name}.wav`, import.meta.url)), rate = wav.readUInt32LE(24)
  const pcm = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2)
  expect(pcm.length).toBe(layers.reduce((n, l) => n + l[1], 0) * rate)
  let start = 0
  for (const [, seconds] of layers) {
    const end = start + seconds * rate
    let peak = 0, step = 0
    for (let i = start; i < end; i++) { peak = Math.max(peak, Math.abs(pcm[i])); if (i > start) step = Math.max(step, Math.abs(pcm[i] - pcm[i - 1])) }
    expect(peak).toBeGreaterThan(8000); expect(peak).toBeLessThan(32767)
    // (from its end back to its start is no more of a jump than there is inside it)
    expect(Math.abs(pcm[start] - pcm[end - 1])).toBeLessThan(step)
    start = end
  }
})

function fixture(load = async () => 'van') {
  const sources = []
  const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v } })
  const node = () => ({
    gain: param(), frequency: param(), playbackRate: param(), Q: param(),
    connect(to) { this.to = to; return to },
    start(...args) { this.args = args; sources.push(this) },
    stop(t) { this.end = t },
  })
  const ctx = { currentTime: 1, createGain: node, createBiquadFilter: node, createBufferSource: node }
  let on = true, loads = 0
  const sound = createVanSound(() => on ? { ctx, out: {}, noise: 'noise' } : null, (c, outside) => { loads++; return load(c, outside) })
  return { ctx, sound, sources, loops: (buffer = 'van') => sources.filter(s => s.buffer === buffer && !s.end), mute() { on = false }, get loads() { return loads } }
}
const IDLING = { rpm: 830, load: 0, speed: 0, slack: 0 }

test('the recording is fetched only once a van is driven, and all of it stops when one gets out', async () => {
  const f = fixture()
  f.sound.update(null)
  expect(f.loads).toBe(0)
  f.sound.update(IDLING); f.sound.update(IDLING); f.sound.update(null)
  await settled()
  expect(f.loads).toBe(1); expect(f.sources).toHaveLength(0)
  f.sound.update(IDLING)
  expect(f.loops().some(s => s.loopStart === 0 && s.to.gain.value > .2)).toBe(true)
  f.sound.update(null)
  expect(f.sources.every(s => s.end)).toBe(true)
  f.sound.update(IDLING); f.mute(); f.sound.update(IDLING)
  expect(f.sources.every(s => s.end)).toBe(true)
  expect(f.loads).toBe(1)
})

test('seen from outside it has a recording of its own, and the one before goes on until that is there', async () => {
  let there
  const f = fixture((_, outside) => outside ? new Promise(done => { there = done }) : Promise.resolve('van')), out = { ...IDLING, outside: true }
  f.sound.update(IDLING); await settled(); f.sound.update(IDLING)
  const n = f.loops().length
  f.sound.update(out); f.sound.update(out)
  expect([n > 0, f.loads, f.loops().length]).toEqual([true, 2, n])
  there('open'); await settled(); f.sound.update(out)
  expect([f.loops().length, f.loops('open').length]).toEqual([0, n])
  // (and back in without fetching anything again)
  f.sound.update(IDLING)
  expect([f.loops().length, f.loops('open').length, f.loads]).toEqual([n, 0, 2])
})

test('a recording that can\'t be fetched is tried again, not every frame', async () => {
  const warn = console.warn; console.warn = () => {}
  const f = fixture(async () => { throw new Error('no net') })
  for (let i = 0; i < 5; i++) { f.sound.update(IDLING); await settled() }
  expect(f.loads).toBe(1)
  f.ctx.currentTime = 12; f.sound.update(IDLING); await settled()
  expect(f.loads).toBe(2)
  console.warn = warn
})

test('it pulls louder than it idles, eases off for a change of gear and coasts on loops of its own', async () => {
  const f = fixture(), loud = () => Math.max(...f.loops().map(s => s.to.gain.value))
  const pull = { rpm: 3000, load: 1, speed: .5, slack: 0 }
  f.sound.update(IDLING); await settled()
  f.sound.update(IDLING); const idle = loud()
  f.sound.update(pull); const hard = loud()
  expect(hard).toBeGreaterThan(idle * 1.5)
  f.sound.update({ ...pull, slack: 1 }); expect(loud()).toBeLessThan(hard * .8)
  f.sound.update({ ...pull, load: 0 })
  const coast = layers.slice(0, 1 + layout.power.length).reduce((n, l) => n + l[1], 0)
  expect(f.loops().length).toBeGreaterThan(0)
  expect(f.loops().filter(s => s.to.gain.value > 0).every(s => s.loopStart >= coast)).toBe(true)
})

test('a truck\'s engine is the same recording at half the pace: as many bangs a second as its own revs have', async () => {
  const f = fixture(), rate = m => { f.sound.update(m); return Math.max(...f.loops().filter(s => s.to.gain.value > .2).map(s => s.playbackRate.value)) }
  f.sound.update(IDLING); await settled()
  const pull = { rpm: 2400, load: 1, speed: .3, slack: 0 }, van = rate(pull); expect(rate({ ...pull, pitch: .5 })).toBeCloseTo(van / 2, 5)
})

const flat = { ground: () => 0, floorAt: () => 0, push: (x, z, y, o) => Object.assign(o, { x, z }), pushWide: (x, z, a, b, o) => Object.assign(o, { x, z }) }
test('its revs climb through the gears, with the clutch down at each change', () => {
  const R = createRides({ env: flat, gate: -1e9 }), q = R.list.find(o => o.kind === 'van')
  R.list.splice(0, R.list.length, q); q.home = { x: 0, z: 0, h: 0 }; R.park(q); R.enter(q)
  const go = f => { const g = q.gear; R.drive({ f, s: 0 }, 1 / 60); return q.gear !== g }
  for (let i = 0; i < 60; i++) go(0)
  expect(revsOf(q)).toBeGreaterThan(780); expect(revsOf(q)).toBeLessThan(900)
  let changes = 0, top = 0
  for (let i = 0; i < 900; i++) {
    if (go(1)) { changes++; expect(q.slack).toBe(1) }
    top = Math.max(top, revsOf(q))
  }
  expect(changes).toBe(4); expect(q.slack).toBe(0)
  expect(top).toBeGreaterThan(3000); expect(top).toBeLessThan(4300)
})

test('nothing of the world shows through the cab but through its windows', () => {
  const { body } = buildVan(), [ex, ey, ez] = VAN.eye, tris = []
  for (const b of body) for (let i = 0; i < b.m; i += 3) {
    const [a, c, d] = [0, 1, 2].map(k => { const j = b.idx[i + k] * 3; return [b.pos[j] - ex, b.pos[j + 1] - ey, b.pos[j + 2] - ez] })
    const u = c.map((v, k) => v - a[k]), w = d.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    // (only faces turned to the driver are drawn)
    if (n[0] * a[0] + n[1] * a[1] + n[2] * a[2] < 0) tris.push([a, c, d])
  }
  const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])
  const closed = r => tris.some(([a, b, c]) => { const p = det(r, a, b), q = det(r, b, c), s = det(r, c, a); return (p >= -1e-9 && q >= -1e-9 && s >= -1e-9 || p <= 1e-9 && q <= 1e-9 && s <= 1e-9) && r[0] * a[0] + r[1] * a[1] + r[2] * a[2] > 0 })
  const open = []
  // round the edge of the roof and behind the seats (yaw 0: ahead, 90: to the right), where the sky once showed
  for (let yaw = -180; yaw < 180; yaw += 6) for (const pitch of [28, 36, 44, 55, 70, 88]) {
    const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180
    // (up through the windscreen and the driver's own window one does see out)
    if (yaw > -90 && yaw < 60 && pitch < 40) continue
    if (!closed([Math.cos(p) * Math.cos(y), Math.sin(p), Math.cos(p) * Math.sin(y)])) open.push([yaw, pitch])
  }
  expect(open).toEqual([])
})
