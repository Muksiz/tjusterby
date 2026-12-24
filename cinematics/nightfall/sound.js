// The night falling film's sound: the game's own soundscape (src/audio/sound.js: birds by day, owls and crickets by night, the
// sea, the leaves and the refinery) as its camera hears it, rendered offline on the film's clock.
import { daylight } from '../../src/world/sky.js'
import { wav } from '../drive745/film/soundtrack.js'
import { FILM, PLANT, SHOTS, fadeAt, filmTod } from './plan.js'

const RATE = 48000, STEP = 1 / 10
// louder than the game has it, where it lies under all the rest
const GAIN = 2.2
const near = (d, r) => 1 / (1 + (d / r) ** 2)

// hear(t): what the world's camera hears t seconds in (world/index.js hear), with its eye
export async function renderSound({ hear }) {
  const ctx = new OfflineAudioContext(2, Math.ceil(FILM * RATE), RATE), out = ctx.createGain()
  out.connect(ctx.destination)
  // sound.js makes its context itself, at the first key or click, and plays only while it runs: it gets this one, held at
  // each step while what is heard next is set
  const held = new Proxy(ctx, {
    get(c, k) { if (k === 'state') return 'running'; if (k === 'destination') return out; const v = c[k]; return typeof v === 'function' ? v.bind(c) : v },
  })
  window.AudioContext = function () { return held }
  const { ambient, sfx } = await import('../../src/audio/sound.js')
  dispatchEvent(new Event('pointerdown'))
  const calls = [[SHOTS.fox + 6.4, 'hoot', .5]]
  const step = t => {
    const { eye, ...scape } = hear(t), { night } = daylight(filmTod(t)), d = Math.hypot(eye.x - PLANT.x, eye.y - 20, eye.z - PLANT.z)
    ambient({ night, winter: 0, scape: { ...scape, plant: near(d, 170), flare: .35 * near(d, 140) }, trains: false }, STEP)
    while (calls[0]?.[0] <= t) sfx(...calls.shift().slice(1))
    out.gain.setTargetAtTime(GAIN * fadeAt(t + .15), t, .12)
  }
  out.gain.value = 0
  for (let i = 1; i * STEP < FILM; i++) ctx.suspend(i * STEP).then(() => { step(i * STEP); ctx.resume() })
  step(0)
  return wav(await ctx.startRendering())
}
