// Nightfall’s local score, or the sounds of the level on a machine without it. Keep the unmetered intro intact and let the last phrase die into black.
import { wav } from '../drive745/film/soundtrack.js'
import { beat, ease, fadeAt, FILM, filmAt } from './plan.js'

export async function renderSound(song, hear) {
  const rate = 48000, ctx = new OfflineAudioContext(2, Math.round(FILM * rate), rate)
  if (!song) return ambience(ctx, hear)
  const score = ctx.createBufferSource(), level = ctx.createGain()
  score.buffer = await ctx.decodeAudioData(song)
  if (score.buffer.duration < FILM) throw Error('Nightfall score ends before the last shot')
  level.gain.setValueAtTime(.82, 0)
  level.gain.setValueAtTime(.82, beat(120))
  level.gain.linearRampToValueAtTime(.08, beat(126))
  level.gain.linearRampToValueAtTime(0, FILM - .1)
  score.connect(level).connect(ctx.destination)
  score.start()
  return wav(await ctx.startRendering())
}

// As in the original Nightfall, let the game's soundscape run on the offline clock when rendering without music.
async function ambience(ctx, hear) {
  const out = ctx.createGain(), step = .1
  out.connect(ctx.destination)
  const held = new Proxy(ctx, {
    get(c, k) {
      if (k === 'state') return 'running'
      if (k === 'destination') return out
      const v = c[k]
      return typeof v === 'function' ? v.bind(c) : v
    },
  })
  const live = window.AudioContext
  window.AudioContext = function () { return held }
  try {
    const { ambient } = await import('../../src/audio/sound.js')
    dispatchEvent(new Event('pointerdown'))
    const update = t => {
      const { eye: [x, y, z], name } = filmAt(t)
      const scape = { ...hear({ x, y, z }) }
      if (name === 'fox' || name === 'car' || name === 'return') scape.forest = 1
      ambient({ night: ease((t - 5) / 14), winter: 0, scape, trains: false }, step)
      out.gain.setTargetAtTime(3 * fadeAt(t), t, .1)
    }
    out.gain.value = 0
    update(0)
    for (let i = 1; i * step < FILM; i++) ctx.suspend(i * step).then(() => { update(i * step); ctx.resume() })
    return wav(await ctx.startRendering())
  } finally { window.AudioContext = live }
}
