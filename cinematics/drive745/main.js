// The game's intro film for the renderer (cinematics/render.js): its small map built for capture (src/film/world.js:
// WebGL, one pixel a pixel, drawn frame by frame), its picture (src/film/scene.js) and its sound rendered offline
// (src/film/soundtrack.js).
import { createFilmWorld } from '../../src/film/world.js'
import { filmScene } from '../../src/film/scene.js'
import { renderSoundtrack } from '../../src/film/soundtrack.js'

const sleep = ms => new Promise(r => setTimeout(r, ms))

export async function init({ width, height }) {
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
  const renderer = {
    domElement: world.renderer.domElement,
    getContext: () => ({ RGBA: gl.RGBA, UNSIGNED_BYTE: gl.UNSIGNED_BYTE, readPixels: (_x, _y, _w, _h, _f, _t, out) => out.set(px) }),
  }
  return {
    renderer,
    // the film at time t: the car and the camera placed, a frame on from the last (the smoke and the world's clock), and
    // again with the clock held until the ground and trees round the camera are all built; then drawn
    async frame(t) {
      const dt = last == null || t <= last || t - last > .5 ? 1 / 30 : t - last
      last = t
      const now = scene.frame(t, dt)
      view = now.view
      // (black: nothing to draw; nor the world updated, whose uploads would pile up with no frame read back)
      if (now.fade >= 1) { px.fill(0); return }
      // (the waits not drawn: only the frame the capture takes)
      world.captureFrame(dt, false)
      for (let n = 0; world.waiting && n < 400; n++) { await sleep(15); world.captureFrame(0, false) }
      world.captureFrame(0)
      grab()
      // (the fade up from black, and the black at the end)
      if (now.fade) for (let i = 0; i < px.length; i++) if (i % 4 !== 3) px[i] *= 1 - now.fade
    },
    // the soundtrack, the length of the film (the engine bus's level in the game, sound.js MASTER)
    audio: () => renderSoundtrack(scene, { seconds: scene.end, fps: 30, gain: .275 }),
  }
}
