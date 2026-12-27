// The film in which night falls, once in a game: when the player gets into the car after having seen the men who smoke by the
// hole in the fence (drive.js says when, outside.js tells of it). public/films/nightfall.mp4, rendered by cinematics/nightfall/
// and not in git, over the whole window as the intro (intro.js), whose rules for Esc, sound and other windows it has. Behind it
// the map is left and the refinery loaded, so that the player is in there when it ends. Ended before that is done, by Esc or
// because it has not been rendered, it leaves the loading screen on show, as the intro does.
import { FADE } from './drive.js'
import { lift, showFilm } from './intro.js'

export const FILE = 'films/nightfall.mp4'

// hooks: volume() 0..1; leave(): off to the refinery, behind the film; over(escAt): the film has ended (escAt: when the Esc that
// ended it went down, 0 without)
export function createNightfall({ volume, leave, over, reduce = false, show = showFilm, off = lift, doc = globalThis.document, base = import.meta.env?.BASE_URL ?? '/' }) {
  let box = null, on = false
  function make() {
    if (box) return
    box = doc.createElement('div'); box.className = 'cinema'
    const video = doc.createElement('video'), line = doc.createElement('p')
    video.preload = 'auto'; video.playsInline = true; video.disablePictureInPicture = true; video.setAttribute('aria-label', 'Natten faller')
    video.src = base + FILE
    line.textContent = 'Klicka på videon för ljud'; line.hidden = true
    box.append(video, line)
  }
  return {
    // from the black until the film has ended
    get on() { return on },
    // the men have been seen: the film is fetched, to be there when it is to play
    ready: make,
    // the view goes black
    fade() {
      if (on) return
      make(); on = true
      doc.body.append(box)
      // (the keyboard from the frame out there to this page, whose film hears Esc)
      doc.activeElement?.blur(); doc.defaultView?.focus()
      box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : FADE * 800, easing: 'ease-in', fill: 'backwards' })
    },
    async play() {
      if (!on) return
      const film = show(box, FILE, volume()), old = box
      leave()
      await film.over
      box = null; on = false
      over(film.escAt)
      await off(old)
    },
    // the player has left the map: no need to keep the film
    drop() { if (!on) box = null },
  }
}
