// Offline compositor. The storyboard takes the canvas directly. For the encoder,
// preserve the bottom-up WebGL convention used by capture.js and opening.js.
import film from './film.js'
import { MUSIC, cuts, shotAt } from './film/edit.js'
import { mix } from './film/mix.js'
import { createReel } from './film/reel.js'
import { compose, WIPE } from './film/optics.js'
import '@fontsource/caveat/700.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/800.css'
import '@fontsource/rubik/600.css'
import '@fontsource/alfa-slab-one/400.css'

// Shots drawn by a world of the game's own, with its own renderer. Each is built when its shot begins and released after it.
// Nightfall's own camera and lighting, independent of any exported MP4. One flight over the refinery runs through
// `plant` and on inside Jani's credit.
async function nightfall(size) {
  const { init } = await import('../nightfall/main.js')
  const { shots: { plant: [start, end] } } = await import('../nightfall/plan.js')
  const world = await init({ ...size, quayView: true })
  const from = cuts.find(c => c.name === 'plant').start, to = cuts.find(c => c.name === 'jani').end
  return { ...world, frame: (_u, _s, t) => world.frame(start + (20 / 30 + t - from) / (20 / 30 + to - from) * (end - start)) }
}
const guests = {
  plant: nightfall,
  jani: nightfall,
  boat: async size => (await import('./film/emsalo.js')).init(size),
  gemini: async size => (await import('./film/memory.js')).init(size),
  homeDawn: async size => (await import('./film/home.js')).init(size),
  glide: async size => (await import('./film/glide.js')).init(size),
}

export async function init({ width, height, plan }) {
  await Promise.all(['700 52px Caveat', '500 42px Inter', '800 90px Inter', '600 98px Rubik', '400 120px "Alfa Slab One"'].map(f => document.fonts.load(f)))
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.imageSmoothingQuality = 'high'
  const reel = createReel(width, height)
  const village = cuts.find(c => c.name === 'homestead'), map = cuts.find(c => c.name === 'erik')
  const villageEnd = map.start + WIPE * (map.end - map.start)
  // A second, slower exposure for lights only. Sample at 15 Hz even on a seek.
  const glow = Object.assign(document.createElement('canvas'), { width: width / 3, height: height / 3 }).getContext('2d')
  const winter = g.createImageData(width, height)
  const stride = 4 * width
  function flip(src, dst) {
    for (let i = 0; i < src.length; i += stride) dst.set(src.subarray(i, i + stride), src.length - i - stride)
  }
  let raw, guest
  function readPixels(_x, _y, _w, _h, _format, _type, out) {
    if (raw) out.set(raw)
    else flip(g.getImageData(0, 0, width, height).data, out)
  }
  const renderer = { domElement: canvas, getContext: () => ({ readPixels }) }
  let drive
  const road = () => drive ??= import('./opening.js').then(m => m.opening({ width, height }))
  async function frame(t) {
    raw = null
    if (t < MUSIC) {
      const first = await road()
      await first.frame(t)
      // The drive is ready for the encoder as it stands.
      if (!plan) { raw = first.px; return }
      flip(first.px, winter.data)
      g.putImageData(winter, 0, 0)
      return
    }
    const s = shotAt(t), u = (t - s.start) / (s.end - s.start)
    if (guest && guest.make !== guests[s.name]) {
      guest.dispose()
      guest = null
    }
    if (guests[s.name]) {
      if (!guest) {
        const random = Math.random
        try {
          guest = { ...await guests[s.name]({ width, height }), make: guests[s.name] }
        } finally {
          Math.random = random
        }
      }
      await guest.frame(u, t - s.start, t)
      if (!['jani', 'gemini'].includes(s.name)) {
        g.drawImage(guest.renderer.domElement, 0, 0)
        return
      }
    }
    g.save()
    g.translate(width / 2, height / 2)
    g.scale(width / 1280, height / 720)
    if (t >= village.start && t < villageEnd) {
      const progress = (t - village.start) / (villageEnd - village.start)
      g.drawImage(reel.drawVillage(progress, t), -640, -360, 1280, 720)
    }
    if (['running', 'rush'].includes(s.name)) {
      // A half-frame shutter. Each sample has its own moving camera, wheels,
      // reflections and traffic. Keep the two tracking angles separate.
      for (let i = 0; i < 6; i++) {
        const dt = (i - 2.5) / (12 * film.fps)
        g.globalAlpha = 1 / (i + 1)
        g.drawImage(reel.draw(s.scene, u + dt / (s.end - s.start), t + dt), -640, -360, 1280, 720)
      }
      g.globalCompositeOperation = 'screen'
      const tick = Math.floor(t * 15) / 15
      for (let i = 0; i < 3; i++) {
        const at = Math.max(s.start, tick - i / 15)
        const plate = reel.draw(s.scene, (at - s.start) / (s.end - s.start), at)
        glow.filter = 'brightness(72%) contrast(340%)'
        glow.drawImage(plate, 0, 0, glow.canvas.width, glow.canvas.height)
        g.globalAlpha = [.46, .24, .12][i]
        g.filter = 'blur(' + (3 + 3 * i) * width / 1280 + 'px)'
        g.drawImage(glow.canvas, -640, -360, 1280, 720)
      }
      g.filter = 'none'
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
    } else if (s !== village) {
      compose(g, s.name, u, t, s.name === 'credit' ? null : guest ? guest.renderer.domElement : reel.draw(s.scene, s.offset + u * s.part, t))
    }
    const fade = film.fade(t)
    if (fade < 1) {
      g.fillStyle = 'rgba(0,0,0,' + (1 - fade) + ')'
      g.fillRect(-640, -360, 1280, 720)
    }
    g.restore()
  }
  async function audio(song) {
    return mix(await (await road()).audio(), song)
  }
  return { renderer, frame, audio }
}
