// The game's intro film for the renderer (cinematics/render.js): its small map built for capture (cinematics/drive745/film/world.js:
// WebGL, one pixel a pixel, drawn frame by frame), its picture (cinematics/drive745/film/scene.js) and its sound rendered offline
// (cinematics/drive745/film/soundtrack.js); then the trailer's two title cards (cinematics/drive745/film/titles.js titleFrame).
import { createFilmWorld } from './film/world.js'
import { filmScene } from './film/scene.js'
import { renderSoundtrack } from './film/soundtrack.js'
import { titleFrame, TITLE_CARDS } from './film/titles.js'
import '@fontsource/inter/500.css'

// (chance the same in every render: the snow and the soot of a part rendered by itself, --from, go on from the last)
function seed(a) { Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

const sleep = ms => new Promise(r => setTimeout(r, ms))

export async function init({ width, height }) {
  seed(1)
  const box = document.createElement('div')
  box.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px`
  document.body.style.margin = '0'
  document.body.append(box)
  const world = await createFilmWorld(box, { capture: true })
  // the film set up (how the car sits on the road worked out: scene.js rideOf), a slice at a time
  const making = filmScene(world)
  let r
  while (!(r = making.next()).done) await sleep(0)
  const scene = r.value
  let view = null, last = null
  world.cinematic(() => view)
  await world.start()
  // (each frame read back from the canvas as soon as it is drawn: the renderer's own framebuffer bindings left as they
  // were; the capture reads it through a stand-in for the context)
  const gl = world.renderer.getContext(), px = new Uint8Array(width * height * 4)
  const grab = () => {
    const was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, px)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, was)
  }
  // the title cards, each drawn once: how white each pixel is, from the bottom row up as WebGL reads them
  await document.fonts.load('500 40px Inter')
  const cards = Object.fromEntries(TITLE_CARDS.map(text => {
    const c = Object.assign(document.createElement('canvas'), { width, height }), g = c.getContext('2d', { willReadFrequently: true }), gap = height * .0165
    g.translate(0, height); g.scale(1, -1)
    g.font = `500 ${height * .037}px Inter`; g.letterSpacing = `${gap}px`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f1efea'
    g.fillText(text.toUpperCase(), width / 2 + gap / 2, height / 2)
    return [text, g.getImageData(0, 0, width, height).data]
  }))
  const title = t => {
    const { text, opacity } = titleFrame(t), card = cards[text]
    for (let i = 3; i < px.length; i += 4) px[i] = 255
    if (!card || !opacity) { px.fill(0); return }
    for (let i = 0; i < px.length; i += 4) { const k = card[i + 3] / 255 * opacity; px[i] = card[i] * k; px[i + 1] = card[i + 1] * k; px[i + 2] = card[i + 2] * k }
  }
  const renderer = {
    domElement: world.renderer.domElement,
    getContext: () => ({ RGBA: gl.RGBA, UNSIGNED_BYTE: gl.UNSIGNED_BYTE, readPixels: (_x, _y, _w, _h, _f, _t, out) => out.set(px) }),
  }
  // the film at time t: the car and the camera placed, a frame on from the last (the smoke and the world's clock), and
  // again with the clock held until the ground and trees round the camera are all built; then drawn (draw)
  async function step(t, draw) {
    seed(Math.round(t * 6000) + 7)
    const dt = last == null || t <= last || t - last > .5 ? 1 / 30 : t - last
    last = t
    const now = scene.frame(t, dt)
    view = now.view
    if (!draw) { world.captureFrame(dt, false); return }
    // (black: nothing to draw; nor the world updated, whose uploads would pile up with no frame read back)
    if (now.fade >= 1) { px.fill(0); return }
    // (the waits not drawn: only the frame the capture takes)
    world.captureFrame(dt, false)
    for (let n = 0; world.waiting && n < 400; n++) { await sleep(15); world.captureFrame(0, false) }
    world.captureFrame(0)
    grab()
    // (the fade up from black, and the black at the end)
    if (now.fade) for (let i = 0; i < px.length; i++) if (i % 4 !== 3) px[i] *= 1 - now.fade
  }
  // (a still is drawn as it is asked for, a video's frames follow each other)
  const q = new URLSearchParams(location.search), fps = q.has('stills') || q.has('review') ? 0 : Number(q.get('fps'))
  return {
    renderer,
    // the film at time t: the drive, then the cards
    async frame(t) {
      if (t >= scene.end) { title(t - scene.end); return }
      // (a video's part: all before it gone through first, undrawn)
      if (last == null && t > 0 && fps) for (let i = 0; i < Math.round(t * fps); i++) { await step(i / fps, false); if (i % 20 === 0) { gl.finish(); await sleep(0) } }
      await step(t, true)
    },
    // the soundtrack, the length of the drive: the cards are silent (the engine bus's level in the game, sound.js MASTER)
    audio: () => renderSoundtrack(scene, { seconds: scene.end, fps: 30, gain: .275 }),
  }
}
