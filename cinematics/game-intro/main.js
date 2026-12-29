// Offline compositor. The storyboard takes the canvas directly. For the encoder,
// preserve the bottom-up WebGL convention used by capture.js and opening.js.
import film from './film.js'
import { FULL, THROUGH, shotAt } from './film/edit.js'
import { mix } from './film/mix.js'
import { createReel } from './film/reel.js'
import { titles, photographs } from './film/optics.js'
import '@fontsource/inter/500.css'
import '@fontsource/inter/800.css'
import '@fontsource/rubik/600.css'
import '@fontsource/alfa-slab-one/400.css'

export async function init({ width, height, plan }) {
  await Promise.all(['500 42px Inter', '800 90px Inter', '600 98px Rubik', '400 120px "Alfa Slab One"'].map(f => document.fonts.load(f)))
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const g = canvas.getContext('2d', { willReadFrequently: true })
  const reel = createReel(width, height), photo = await photographs()
  const winter = g.createImageData(width, height)
  const stride = 4 * width
  function flip(src, dst) {
    for (let i = 0; i < src.length; i += stride) dst.set(src.subarray(i, i + stride), src.length - i - stride)
  }
  let raw
  function readPixels(_x, _y, _w, _h, _format, _type, out) {
    if (raw) out.set(raw)
    else flip(g.getImageData(0, 0, width, height).data, out)
  }
  const renderer = { domElement: canvas, getContext: () => ({ readPixels }) }
  let drive
  const road = () => drive ??= import('./opening.js').then(m => m.opening({ width, height }))
  async function frame(t) {
    raw = null
    if (t < FULL) {
      const first = await road()
      await first.frame(t)
      // Until the sign appears the drive is ready for the encoder as it stands.
      if (t < THROUGH && !plan) { raw = first.px; return }
      flip(first.px, winter.data)
      g.putImageData(winter, 0, 0)
      if (t < THROUGH) return
    }
    const s = shotAt(t), u = (t - s.start) / (s.end - s.start)
    g.save()
    g.translate(width / 2, height / 2)
    g.scale(width / 1280, height / 720)
    if (!titles(g, s.name, u, t) && !photo(g, s.name, u, t)) {
      g.drawImage(reel.draw(s.name, u, t), -640, -360, 1280, 720)
    }
    const fade = film.fade(t)
    if (fade < 1) {
      g.fillStyle = 'rgba(0,0,0,' + (1 - fade) + ')'
      g.fillRect(-640, -360, 1280, 720)
    }
    g.restore()
  }
  return { renderer, frame, audio: async song => mix(await (await road()).audio(), song) }
}
