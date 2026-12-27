// The red button in the control room and the flares (src/world/oil/oilflare.js): higher with every press up to a limit, and
// back to usual when it is left alone. And that what stands in that room is closed where one can look into it (oilkit.js bar).
import { expect, test } from 'bun:test'
import { MOST, createFlare } from '../src/world/oil/oilflare.js'
import { PAINT, createSite } from '../src/world/oil/oilkit.js'

const run = (f, secs, dt = 1 / 60) => { let top = 0; for (let t = 0; t < secs; t += dt) { f.step(dt); top = Math.max(top, f.k) } return top }
const mash = (f, n, every = .2) => { for (let i = 0; i < n; i++) { f.press(); run(f, every) } }

test('it burns as usual until somebody presses, and one press is seen', () => {
  const f = createFlare(); run(f, 5); expect(f.force).toBe(1)
  f.press(); expect(run(f, 3)).toBeGreaterThan(.7); expect(f.force).toBeGreaterThan(2)
})
test('the more presses, the higher', () => {
  const tops = [1, 2, 4, 8].map(n => { const f = createFlare(); mash(f, n); return run(f, 3) })
  for (let i = 1; i < tops.length; i++) expect(tops[i]).toBeGreaterThan(tops[i - 1] + .2)
})
test('never past the limit, however fast or long it is pressed, and however slow a frame is', () => {
  for (const [n, every] of [[400, .02], [200, .2]]) { const f = createFlare(); mash(f, n, every); expect(f.k).toBeGreaterThan(MOST * .95); expect(f.k).toBeLessThanOrEqual(MOST) }
  const f = createFlare(); for (let i = 0; i < 50; i++) { f.press(); f.step(3); expect(f.k).toBeLessThanOrEqual(MOST) }
})
test('left alone it settles all the way, never under the usual, and can be driven up again', () => {
  const f = createFlare(); mash(f, 40); const top = f.k
  run(f, 8); expect(f.k).toBeLessThan(top * .8); expect(f.k).toBeGreaterThan(0)
  run(f, 20); expect(f.k).toBeLessThan(.01); expect(f.k).toBeGreaterThanOrEqual(0)
  mash(f, 10); expect(f.k).toBeGreaterThan(2)
})

test('a closed bar has no edge left open, and all its sides face out, whichever way it lies', () => {
  for (const [a, e] of [[[0, 0, 0], [2, 0, 0]], [[1, 1, 2], [-1, 3, 5]], [[0, 0, 0], [0, 2, 0]], [[3, 1, 0], [3, 1, -4]]]) {
    const s = createSite(); s.chunk('x'); s.bar(...a, ...e, .5, PAINT.dark, { h: .3, cap: true })
    const { main: { m, pos, idx } } = s.chunks.get('x'), at = i => [0, 1, 2].map(k => pos[i * 3 + k]), mid = a.map((v, k) => (v + e[k]) / 2), edges = new Map()
    const key = p => p.map(v => (v + 0).toFixed(3).replace('-0.000', '0.000')).join()
    expect(m).toBe(36)
    for (let t = 0; t < m; t += 3) {
      const [p, q, r] = [0, 1, 2].map(k => at(idx[t + k])), u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
      expect(n.reduce((s, v, k) => s + v * (p[k] - mid[k]), 0)).toBeGreaterThan(0)
      for (const [c, d] of [[p, q], [q, r], [r, p]]) edges.set(key(c) + '>' + key(d), 1)
    }
    for (const g of edges.keys()) expect(edges.has(g.split('>').reverse().join('>'))).toBe(true)
  }
})
