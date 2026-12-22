// The intro film played live on its small map (world.js, scene.js, soundtrack.js), for tweaking it on the dev server:
// intro.html?live. Not in the build, where intro.html plays the video rendered from the same film (main.js,
// cinematics/drive745/).
import { BLACK } from './black.js'
import { createFilmWorld } from './world.js'
import { filmScene } from './scene.js'
import { filmSoundtrack } from './soundtrack.js'
import { engineAudio } from '../sound.js'

// stage: what its canvas goes in; veil: the black over it. Set up behind the black, then played from start() on: black() once
// its picture has gone, its engine still fading away; window.__film.seek = t holds it at time t, for stills
export async function liveFilm(stage, veil, black) {
  const world = await createFilmWorld(stage)
  const making = filmScene(world)
  let r
  while (!(r = making.next()).done);
  const film = r.value, W = window.__film = Object.assign({ world }, film)
  let f = 0, track = null, playing = false, gone = false
  world.cinematic(dt => {
    if (W.seek != null) { f = W.seek; W.seek = null; W.hold = true }
    else if (!W.hold && playing) f += dt
    if (playing && !gone && f >= film.end - BLACK) { gone = true; black() }
    const { view, fade } = film.frame(f, dt)
    veil.style.opacity = String(playing || W.hold ? fade : 1)
    const A = playing && !track && engineAudio()
    if (A && !film.sound(f).broke) track = filmSoundtrack(A, film)
    track?.update(f)
    return view
  })
  await world.start()
  return { start() { playing = true } }
}
