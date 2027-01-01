// The sound of "I den här byn": lays the voice, the downloaded effects and the music on film.js's clock and writes out/mix.wav, which
// render.js takes with --song. The recordings lie in out/ (not in git; README.md says where they come from).
//
//   bun cinematics/in-this-town/mix.js
import { join } from 'node:path'
import { DIG, HUSS, LINES, POPS, ROUNDS, ZOOM, duration, start } from './film.js'
import { COINS } from './course.js'

const out = join(import.meta.dir, 'out')
// [file, when, from where in the file, how long, loudness, fade out]
const events = [
  ...LINES.map(([id, t, long]) => ['voice/' + id, t, 0, long + 0.1, 1.25]),
  ['sfx/whoosh', 0, 0, 1.1, 0.5],
  ['sfx/funk', 0, 3.65, start('festen'), 0.3],
  ...COINS.map(({ t }) => ['sfx/coin', t, 0.208, 0.35, 0.1, 0.2]),
  ...POPS.map((t) => ['sfx/pop', t, 0.333, 0.2, 0.5]),
  ['sfx/bong', 2.85, 0, 1.2, 0.4, 0.6],
  ['sfx/sixseven', start('sexsju'), 1.299, 0.64, 1],
  ['sfx/whoosh', start('datacenter') - 0.1, 1.661, 1.5, 0.35],
  ['sfx/ding', 5.4, 0.195, 0.7, 0.6, 0.3],
  ['sfx/boom', ZOOM, 0.264, 0.9, 0.7, 0.5],
  ['sfx/laser', ZOOM + 0.28, 0.124, start('festen') - ZOOM - 0.28, 0.35],
  ['sfx/moo', ZOOM + 0.2, 0.338, start('festen') - ZOOM - 0.2, 0.7],
  // the party is the same tune, louder, until the record stops
  ['sfx/funk', start('festen'), 3.65 + start('festen'), start('jag') - start('festen'), 0.6],
  ['sfx/airhorn', start('festen'), 0.434, 1.3, 0.35, 0.3],
  ['sfx/scratch', start('jag') - 0.03, 0.68, 0.62, 0.7],
  ['sfx/riser', start('tranar'), 5.2 - (HUSS[0] - start('tranar')), HUSS[0] - start('tranar'), 2.5],
  ...ROUNDS.map((t, i) => ['sfx/huss', t, 0, 0.94, 1.2 + i * 0.2]),
  ...ROUNDS.map((t) => ['sfx/boom', t + 0.126, 0.264, 0.8, 0.35, 0.5]),
  ['sfx/funk', HUSS[0], 3.65, start('dig') - HUSS[0], 0.7],
  // the cow finds the last rack; then nothing
  ['sfx/pipe', start('dig'), 1.331, 0.62, 1.8, 0.3],
  ['sfx/boom', DIG, 0.264, duration - DIG, 0.8, 0.15],
]
const RATE = 48000, ffmpeg = (args, stdin = 'ignore') => {
  const run = Bun.spawnSync(['ffmpeg', '-y', '-loglevel', 'error', ...args], { stdin, stderr: 'inherit' })
  if (run.exitCode) process.exit(run.exitCode)
  return run.stdout
}
// every recording as stereo floats, added up here: a filter graph with this many coins in it never comes back
const recordings = Object.fromEntries([...new Set(events.map(([f]) => f))].map((f) => {
  const raw = ffmpeg(['-i', join(out, f + '.wav'), '-ac', '2', '-ar', String(RATE), '-f', 'f32le', '-'])
  return [f, new Float32Array(new Uint8Array(raw).buffer)]
}))
const frames = Math.round(duration * RATE), sum = new Float32Array(frames * 2)
for (const [f, t, from, long, gain, fade = 0.03] of events) {
  const source = recordings[f], a = Math.round(t * RATE), b = Math.round(from * RATE), n = Math.min(Math.round(long * RATE), frames - a, source.length / 2 - b)
  for (let i = 0; i < n; i++) {
    const level = gain * Math.min(1, (long - i / RATE) / fade)
    sum[(a + i) * 2] += source[(b + i) * 2] * level
    sum[(a + i) * 2 + 1] += source[(b + i) * 2 + 1] * level
  }
}
ffmpeg(['-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', '-', '-af', 'alimiter=limit=0.8:level=0', join(out, 'mix.wav')], new Uint8Array(sum.buffer))
