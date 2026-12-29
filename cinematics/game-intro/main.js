// Offline compositor. Keep WebGL readback in the renderer's bottom-up order. After
// the sign the winter world never has to draw again, including on an inspect seek.
import film from './film.js'
import { FULL, THROUGH, shotAt } from './film/edit.js'
import { mix } from './film/mix.js'
import { createReel } from './film/reel.js'
import { titles, photographs } from './film/optics.js'
import '@fontsource/inter/500.css'
import '@fontsource/inter/800.css'
import '@fontsource/rubik/600.css'
import '@fontsource/alfa-slab-one/400.css'

export async function init({ width, height }) {
  await Promise.all(['500 42px Inter', '800 90px Inter', '600 98px Rubik', '400 120px "Alfa Slab One"'].map(f => document.fonts.load(f)))
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const g = canvas.getContext('2d', { willReadFrequently: true })
  const reel = createReel(width, height), photo = await photographs()
  const px = new Uint8Array(width * height * 4)
  const gl = { readPixels: (_x, _y, _w, _h, _f, _t, out) => out.set(px) }
  const renderer = { domElement: canvas, getContext: () => gl }
  let drive
  const road = () => drive ??= import('./opening.js').then(m => m.opening({ width, height }))
  async function frame(t) {
    if (t < FULL) {
      const first = await road()
      await first.frame(t)
      px.set(first.px)
      if (t < THROUGH) return
      g.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), width, height), 0, 0)
    }
    const s = shotAt(t), u = (t - s.start) / (s.end - s.start)
    g.save()
    g.translate(width / 2, height / 2)
    g.scale(width / 1280, -height / 720)
    if (!titles(g, s.name, u, t) && !photo(g, s.name, u, t)) {
      g.drawImage(reel.draw(s.name, u, t), -640, -360, 1280, 720)
    }
    const fade = film.fade(t)
    if (fade < 1) {
      g.fillStyle = 'rgba(0,0,0,' + (1 - fade) + ')'
      g.fillRect(-640, -360, 1280, 720)
    }
    g.restore()
    px.set(g.getImageData(0, 0, width, height).data)
  }
  return { renderer, frame, audio: async song => mix(await (await road()).audio(), song) }
}
