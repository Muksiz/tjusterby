// The story's frame rate counter (src/story/fps.js)
import { describe, expect, test } from 'bun:test'
import { createFps } from '../src/story/fps.js'

// frames every ms from t0 for a time: the rates told
const run = (f, t0, ms, dur) => { const out = []; for (let t = t0; t <= t0 + dur; t += ms) { const v = f.frame(t); if (v !== null) out.push(v) } return out }

describe('the story\'s frame rate', () => {
  test('told once a second, and right at any rate', () => {
    expect(run(createFps(), 500, 10, 3000)).toEqual([100, 100, 100])
    expect(run(createFps(), 0, 40, 2000)).toEqual([25, 25])
    expect(run(createFps(), 0, 1000 / 144, 2100)).toEqual([144, 144])
  })
  test('a pause or a hidden page does not count as slow frames', () => {
    const f = createFps()
    run(f, 0, 10, 500); f.reset()
    expect(run(f, 1500, 10, 1000)).toEqual([100])
    const g = createFps(); run(g, 0, 10, 500)
    expect(run(g, 9000, 10, 1000)).toEqual([100])
  })
})
