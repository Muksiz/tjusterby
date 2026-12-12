import { expect, test } from 'bun:test'
import { reviewPlan } from '../../lib/review.js'
import { loadFilm } from '../../lib/film.js'
import { at, beat, credits, cuts, duration, fade } from '../film.js'
import { headroom, mixFoley } from '../foley.js'

test('both title cards use a three-second fade on black at the start', () => {
  expect(credits).toEqual(['Gupi Games Presents', 'Tjusterby Tycoon'])
  expect(cuts.slice(0, 3).map((c) => c.start)).toEqual([0, 3, 6])
  for (const t of [0, 3, 6, duration]) expect(fade(t)).toBe(0)
  for (const t of [1.5, 4.5]) expect(fade(t)).toBe(1)
  for (const t of [0.325, 2.675, 3.325, 5.675]) expect(fade(t)).toBeCloseTo(0.5)
})

test('the picture runs past the old recording and allocates every frame exactly once', async () => {
  const film = await loadFilm('trailer')
  expect(duration).toBeGreaterThan(288.7335)
  const plan = reviewPlan(film, 'render-film')
  expect([plan.from, plan.to, plan.fps]).toEqual([0, 7218, 24])
  expect(Object.keys(film.shots)).toHaveLength(cuts.length + 1)
  let frame = 0
  for (const c of cuts) {
    expect(at(c.start)).toBe(c)
    expect(at(c.end - 1e-6)).toBe(c)
    const section = reviewPlan(film, 'preview-film', c.id, { fps: film.fps })
    expect(section.from).toBe(frame)
    frame = section.to
    expect(film.beats.some(([t, name]) => t > c.start && t < c.end && name === c.id)).toBe(true)
  }
  expect(frame).toBe(plan.to)
})

test('nine flashes land on a sixteen-beat solo drive at exactly frame 816', () => {
  const flashes = cuts.filter((c) => c.start >= 30.84 && c.start < 34)
  expect(flashes).toHaveLength(9)
  for (const c of flashes) expect(c.end - c.start).toBeLessThan(0.5)
  expect(at(815 / 24)).toBe(flashes.at(-1))
  const drive = at(816 / 24)
  expect(drive.id).toBe('drift')
  expect(drive.start).toBe(34)
  expect(Math.abs(drive.end - drive.start - 16 * beat)).toBeLessThan(1 / 24)
  expect(cuts.filter((c) => c.start >= 34 && c.start < 65).map((c) => c.id)).toEqual([
    'drift',
    'inlet',
    'skyfish',
    'poolrooms',
    'counter',
  ])
  for (const id of ['broadcast', 'lastbus', 'bales', 'cumulus', 'sunflowers'])
    expect(cuts.some((c) => c.id === id)).toBe(false)
})
test('the server push and every angle of the drive past Googol have review frames', () => {
  const pulse = at(141.15)
  expect(pulse.id).toBe('pulse')
  expect(pulse.end - pulse.start).toBeCloseTo(10.18)
  const angles = at(200.07).samples.map((u) => [0.27, 0.52, 0.77].filter((cut) => cut < u).length)
  expect(at(200.07).id).toBe('googol')
  expect(angles).toEqual([0, 1, 2, 3])
  expect(at(duration - 0.01).id).toBe('midnight')
})
test('the stairs, the car and the garage keep their places, and the bay has two underwater scenes', () => {
  expect(at(92.32).id).toBe('tumble')
  expect(at(100.46).id).toBe('garage')
  expect(at(154.04).id).toBe('reef')
  expect(at(163.87).id).toBe('city')
})
test('foley follows the track level and leaves a silent tail silent', () => {
  const rate = 2000
  const length = Math.ceil(duration * rate)
  const l = new Float32Array(length),
    r = new Float32Array(length)
  l.fill(0.11, 6 * rate, 24 * rate)
  const gain = headroom(l, r, rate, true)
  expect(gain(12 * rate)).toBeGreaterThan(0)
  expect(gain(284 * rate)).toBe(0)
  mixFoley(l, r, rate, true)
  expect(r.some((x) => x !== 0)).toBe(true)
  expect(r.subarray(25 * rate).every((x) => x === 0)).toBe(true)
  expect(l.every((x) => Math.abs(x) < 1)).toBe(true)
})

test('old sound effects cannot bleed into new silent scenes', () => {
  const rate = 2000
  const l = new Float32Array(duration * rate),
    r = l.slice()
  mixFoley(l, r, rate, false)
  for (const id of [
    'tractor',
    'flashlift',
    'inlet',
    'counter',
    'garage',
    'cooling',
    'hold',
    'laundry',
    'snigel',
    'lift',
  ]) {
    const c = cuts.find((c) => c.id === id)
    for (const channel of [l, r])
      expect(channel.subarray(Math.round(c.start * rate), Math.round(c.end * rate)).every((x) => x === 0)).toBe(true)
  }
})
