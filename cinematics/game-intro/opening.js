// The opening shot and diesel sound from the small winter map. main.js takes over at the sign.
import { DRIVE_IN, MUSIC } from './film/edit.js'
import { createFilmWorld } from './film/world.js'
import { filmScene } from './film/scene.js'
import { renderSoundtrack } from './film/soundtrack.js'
import { readback, seed, sleep } from '../lib/readback.js'

export async function opening({ width, height }) {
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
  const { px, grab, fade } = readback(world.renderer, width, height), gl = world.renderer.getContext()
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
    const elapsed = t - DRIVE_IN
    fade(Math.max(now.fade, 1 - elapsed * 30 / 16, 1 - (MUSIC - elapsed) * 30 / 18))
  }
  // (a still is drawn as it is asked for, a video's frames follow each other)
  const q = new URLSearchParams(location.search), fps = q.has('stills') || q.has('review') ? 0 : Number(q.get('fps'))
  return {
    px,
    async frame(time) {
      const t = time + DRIVE_IN
      // (a video's part: all before it gone through first, undrawn)
      if (last == null && t > 0 && fps) for (let i = 0; i < Math.round(t * fps); i++) { await step(i / fps, false); if (i % 20 === 0) { gl.finish(); await sleep(0) } }
      await step(t, true)
    },
    // mix.js trims the engine to the same section as the picture.
    audio: () => renderSoundtrack(scene, { seconds: scene.end, fps: 30, gain: .275 }),
  }
}
