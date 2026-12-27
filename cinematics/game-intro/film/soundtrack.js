// The intro film's sound (scene.js; cinematics/game-intro/ renders it with the picture): the old diesel (diesel.js), its
// revs and load from the drive, as loud as the camera is near; the bumper scraping the gravel (scrape.js); the engine
// seizing; and the winter night's wind under it all. Rendered offline, frame by frame on the film's clock.
import { createDiesel } from './diesel.js'
import { scrape } from './scrape.js'
import { BLACK } from './route.js'
import { SCRAPE_FULL } from './scene.js'

// how the snow on the ground dulls the car: the treble shelf (dB), the low-pass (Hz) with the car `from` units off or
// nearer, how fast it closes and the level falls further off (powers of the distance), and the least it closes to
const SNOW = { shelf: -4, near: 8500, from: 9, close: 1.25, fade: .3, least: 1300 }
// the low-pass out of the way (Hz)
const OPEN = 20000

// the sound on an audio graph A ({ ctx, out, noise }: out where it goes, noise a buffer of white noise), for a film
// scene: update(f) at each frame's time f, in order
export function filmSoundtrack({ ctx, out, noise }, scene) {
  // (all of it through one gain, which fades it in at the start)
  const all = ctx.createGain(), A = { ctx, out: all, noise }
  all.gain.value = 0
  // (and out through the snow: deep and fresh all round, it swallows the treble, more of it the further off the car is, by
  // a shelf and a low-pass. Only at the start and once the car is gone, scene.js dull; open in between: update below)
  const shelf = ctx.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 1800; shelf.gain.value = 0
  const hush = ctx.createBiquadFilter(); hush.type = 'lowpass'; hush.frequency.value = OPEN; hush.Q.value = .5
  all.connect(shelf).connect(hush).connect(out)
  const diesel = createDiesel(A)
  // the wind, very low: noise, low-passed
  const src = A.ctx.createBufferSource(); src.buffer = A.noise; src.loop = true
  const lp = A.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380
  const wind = A.ctx.createGain(); wind.gain.value = 0
  src.connect(lp).connect(wind).connect(A.out); src.start()
  wind.gain.value = .05
  // the tyres sliding on the snow: the same noise, a gritty band of it, as far as the tail is out
  const slide = A.ctx.createBufferSource(); slide.buffer = A.noise; slide.loop = true; slide.playbackRate.value = .8
  const band = A.ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 850; band.Q.value = .7
  const snow = A.ctx.createGain(); snow.gain.value = 0
  slide.connect(band).connect(snow).connect(A.out); slide.start()
  let broke = false, lastS = -1, calm = false
  return {
    update(f) {
      const { s, v, rpm, load, level, loose, limited, up, dist, dull, broke: down } = scene.sound(f)
      const far = Math.max(1, dist / SNOW.from)
      all.gain.setTargetAtTime(up * far ** (-SNOW.fade * dull), ctx.currentTime, .02)
      shelf.gain.setTargetAtTime(SNOW.shelf * dull, ctx.currentTime, .05)
      hush.frequency.setTargetAtTime(OPEN * (Math.max(SNOW.least, SNOW.near * far ** -SNOW.close) / OPEN) ** dull, ctx.currentTime, .05)
      if (!broke) { diesel.set(rpm, load, level); diesel.limiter(limited) }
      snow.gain.setTargetAtTime(.32 * loose * level, A.ctx.currentTime, .06)
      // the bumper catching the gravel (scene.js scrapes): as the car comes to each, a clunk and the stones scraping
      // for as long as it drags (only going forwards: not on a cut back)
      if (lastS >= 0 && s > lastS && s - lastS < 2) {
        for (const e of scene.scrapes) if (e.from > lastS && e.from <= s) scrape(A, (e.to - e.from) / Math.max(1, v) + .12, Math.min(1, e.deep / SCRAPE_FULL) * level)
      }
      lastS = s
      // the breakdown: the engine seizing (diesel.js seize: the revs sag, it labours, it locks, and then silence)
      if (!broke && down) { broke = true; diesel.seize() }
      if (!calm && f > scene.end - BLACK) { calm = true; wind.gain.setTargetAtTime(.02, A.ctx.currentTime, .8) }
    },
  }
}

// The soundtrack of a film scene rendered offline: `seconds` long at `rate` samples a second, updated `fps` times a
// second (each update at its frame's time). Returns a 16-bit stereo WAV (an ArrayBuffer)
export async function renderSoundtrack(scene, { seconds = scene.end, rate = 48000, fps = 30, gain = 1 } = {}) {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate)
  const noise = ctx.createBuffer(1, rate * 2, rate), d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const out = ctx.createGain(); out.gain.value = gain; out.connect(ctx.destination)
  const track = filmSoundtrack({ ctx, out, noise }, scene)
  // (each frame's update at its time: the context suspended there, updated, resumed)
  const n = Math.floor(seconds * fps)
  for (let i = 1; i < n; i++) ctx.suspend(i / fps).then(() => { track.update(i / fps); ctx.resume() })
  track.update(0)
  return wav(await ctx.startRendering())
}

// an AudioBuffer as a 16-bit PCM WAV
export function wav(buf) {
  const ch = buf.numberOfChannels, n = buf.length, data = new DataView(new ArrayBuffer(44 + n * ch * 2))
  const str = (o, t) => { for (let i = 0; i < t.length; i++) data.setUint8(o + i, t.charCodeAt(i)) }
  str(0, 'RIFF'); data.setUint32(4, 36 + n * ch * 2, true); str(8, 'WAVE'); str(12, 'fmt ')
  data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, ch, true); data.setUint32(24, buf.sampleRate, true)
  data.setUint32(28, buf.sampleRate * ch * 2, true); data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true)
  str(36, 'data'); data.setUint32(40, n * ch * 2, true)
  const chans = Array.from({ length: ch }, (_, c) => buf.getChannelData(c))
  for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < ch; c++, o += 2) data.setInt16(o, Math.max(-1, Math.min(1, chans[c][i])) * 32767, true)
  return data.buffer
}
