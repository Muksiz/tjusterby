// The film in which night falls, once in a game: when the player gets into the car after having seen the men who smoke by the
// hole in the fence (drive.js says when, outside.js tells of it). public/story/nightfall.mp4, rendered by cinematics/nightfall/
// and not in git, over the whole window as the intro (intro.js), whose rules for Esc, sound and other windows it has. Where it
// has not been rendered there is only the black between day and night.
import { FADE } from './drive.js'
import { lift, showFilm } from './intro.js'

export const FILE = 'story/nightfall.mp4'

// hooks: volume() 0..1; stop(): the world out there stands still, behind the black; go(escAt): it goes on, by night (escAt: when
// the Esc that ended the film went down, 0 without); done(): the film is over and out of the way
export function createNightfall({ volume, stop, go, done, reduce = false }) {
  let box = null, on = false
  function make() {
    if (box) return
    box = document.createElement('div'); box.className = 'cinema'
    const video = document.createElement('video'), line = document.createElement('p')
    video.preload = 'auto'; video.playsInline = true; video.disablePictureInPicture = true; video.setAttribute('aria-label', 'Natten faller')
    video.src = import.meta.env.BASE_URL + FILE
    line.textContent = 'Klicka på videon för ljud'; line.hidden = true
    box.append(video, line)
  }
  return {
    // from the black until the film is out of the way
    get on() { return on },
    // the men have been seen: the film is fetched, to be there when it is to play
    ready: make,
    // the view goes black
    fade() {
      if (on) return
      make(); on = true
      document.body.append(box)
      // (the keyboard from the frame out there to this page, whose film hears Esc)
      document.activeElement?.blur(); window.focus()
      box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : FADE * 800, easing: 'ease-in', fill: 'backwards' })
    },
    async play() {
      if (!on) return
      stop()
      const film = showFilm(box, FILE, volume())
      await film.over
      go(film.escAt)
      // (what is behind it was still by day when it was last drawn)
      await new Promise(r => setTimeout(r, 250))
      const old = box
      box = null
      await lift(old)
      on = false; done()
    },
    // the player has left the map: no need to keep the film
    drop() { if (!on) box = null },
  }
}
