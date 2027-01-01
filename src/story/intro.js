// The film the game starts with, every time the page is loaded: public/films/game-intro.mp4 (rendered by
// cinematics/game-intro/, its title cards and fades in it; not in git) over the whole window, while main.js loads the map behind it.
// Nothing else on the screen but that. Esc ends the film, and nothing says so. Browsers let a page start a film with sound only
// once the player has clicked or pressed a key there (some remember it from earlier visits): until then it plays silent,
// a line in the corner says so, and the first click or key turns its sound on. Where the film has not been rendered the game goes straight on to the map.
//   When the player goes to another window or tab the film waits (focus.js), and goes on when they are back.
//   Small, and started by start.js before main.js is fetched, so the film is up before three.js is there.

import { FILMED, MEET, TAKEOVER } from '../world/glide.js'
import { focus as gameFocus, frost } from './focus.js'

// how long the film may stand still (not come, or stop on the way) before the game goes on without it, ms
export const STUCK = 8000
// said to the page's next load: no film this once (the page loaded again by a setting, not by the player starting the game)
export const ONCE = 'tjusterby-no-intro'

// video: the element; page: the window; volume: 0..1; silent(on): it plays without its sound until the player clicks, or no longer; focus: whether the player is there (focus.js). Returns { on, over (a promise: how it ended, 'end', 'esc',
// 'failed'), escAt (Date.now() as Esc went down, 0 without) }; on is true until it is over
export function playIntro(video, { page = globalThis, volume = 1, silent = () => {}, focus = { away: false, on() {} }, now = () => performance.now(), after = (f, ms) => page.setInterval(f, ms), stop = id => page.clearInterval(id) } = {}) {
  let done, moved = now(), at = -1
  const I = { on: true, escAt: 0, over: new Promise(r => { done = r }) }
  function end(how) {
    if (!I.on) return
    I.on = false
    stop(watch)
    for (const [type, f] of heard) page.removeEventListener(type, f, true)
    video.pause(); silent(false)
    done(how)
  }
  // (told as it changes. With the volume at nothing there is no sound to click for)
  const mute = on => { video.muted = on; silent(on && volume > 0) }
  const sound = () => mute(false)
  // (the keys are the film's while it plays: the game behind it hears none of them)
  const heard = [
    ['keydown', e => {
      e.stopImmediatePropagation()
      if (e.key === 'Escape') { e.preventDefault(); I.escAt = Date.now(); end('esc') } else sound()
    }],
    ['pointerdown', sound],
  ]
  for (const [type, f] of heard) page.addEventListener(type, f, true)
  video.addEventListener('ended', () => end('end'))
  video.addEventListener('error', () => end('failed'))
  // (waiting for the player is not being stuck)
  const watch = after(() => {
    if (video.currentTime !== at || focus.away) { at = video.currentTime; moved = now() } else if (now() - moved > STUCK) end('failed')
  }, 500)
  video.volume = volume
  video.muted = false
  // (AbortError: it was paused again before it got going, by us or the browser. It is started again below)
  // (NotSupportedError: there is no such film, and no sound to ask for)
  const refused = then => err => { if (I.on && !focus.away && err?.name !== 'AbortError') return err?.name === 'NotSupportedError' ? end('failed') : then() }
  const play = () => Promise.resolve(video.play()).catch(refused(() => { mute(true); return video.play() })).catch(refused(() => end('failed')))
  // (browsers also pause it themselves: in a hidden tab, or when its sound comes on by a key that isn't enough for them)
  video.addEventListener('pause', () => { if (I.on && !video.ended && !focus.away) play() })
  const deaf = focus.on(away => { if (!I.on) return; if (away) video.pause(); else play() })
  I.over.then(() => deaf?.())
  if (!focus.away) play()
  return I
}

// whether this load is a start of the game: not the page loading itself again, nor a tool going straight to a place
export function wantsIntro(params, dev, session) {
  try { if (session.getItem(ONCE)) { session.removeItem(ONCE); return false } } catch { /* no storage */ }
  return !(dev && params.has('place'))
}
export const skipOnce = session => { try { session.setItem(ONCE, '1') } catch { /* no storage */ } }

// A film over the whole window, in box (.cinema in index.html: a video and the line that a click gives sound), the picture
// gone the way it ended: file (under public/), volume 0..1. Returns what playIntro does. Used by nightfall.js too
export function showFilm(box, file, volume) {
  const video = box.querySelector('video'), line = box.querySelector('p')
  // (named by who shows it and not in the page: the build would stop at a file that isn't there. Fetched already: left alone)
  const src = import.meta.env.BASE_URL + file
  if (video.getAttribute('src') !== src) video.src = src
  const film = playIntro(video, { volume, silent: on => { line.hidden = !on }, focus: gameFocus })
  frost(gameFocus.away)
  const deaf = gameFocus.on(away => { if (film.on) frost(away) })
  film.over.then(() => { deaf(); frost(false) })
  return film
}
// the film goes, in ms, and what is behind it comes up
export function lift(box, ms = 900) {
  const gone = () => box.remove()
  return box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : ms, easing: 'ease-in-out', fill: 'forwards' }).finished.then(gone, gone)
}

const NONE = { on: false, escAt: 0, over: Promise.resolve('none'), met: Promise.resolve(), meet: () => TAKEOVER }
function start() {
  const box = document.querySelector('#intro'), params = new URLSearchParams(location.search)
  if (!wantsIntro(params, params.has('dev'), sessionStorage)) { box.remove(); return NONE }
  let master = 100
  try { master = JSON.parse(localStorage.getItem('tjusterby-3d-prefs'))?.vol?.master ?? 100 } catch { /* as it is */ }
  const film = showFilm(box, 'films/game-intro.mp4', Math.max(0, Math.min(1, master / 100)))
  // Its last MEET seconds are the map's too (world/glide.js): met comes then, or as it is over. meet(): the map is there and goes
  // on from where the film is; the film fades over it, and what it answers is how far the scene has come, s. Else, at its end, what is behind it just comes up
  const video = box.querySelector('video'), left = () => film.on && video.duration > MEET ? Math.max(0, video.duration - video.currentTime) : 0
  let fading = false
  film.met = new Promise(ok => { const look = setInterval(() => { if (!film.on || video.duration > MEET && left() <= MEET) { clearInterval(look); ok() } }, 16) })
  film.meet = () => { const s = FILMED - left(); if (!film.on || fading) return TAKEOVER; fading = true; lift(box, left() * 1000); return s }
  // (no film: straight to what comes after it)
  film.over.then(how => { if (how === 'failed') box.remove(); else if (!fading) lift(box) })
  return film
}
export const intro = globalThis.document?.querySelector?.('#intro') ? start() : NONE
