// The intro film's page (intro.html): the title cards on black while the film's video loads behind them
// (public/intro/intro745.mp4, rendered from the game by cinematics/drive745/: the old 745 sliding past Tjusterby's sign
// on a winter night), then the video, then the game (index.html) and its own loading screen. No map is loaded here.
// Browsers let only a silent video start by itself, so it starts muted: "Klicka för ljud", or any click or key, turns
// its sound on. "Hoppa över" (or Esc) goes straight to the game. On the dev server intro.html?live plays the film live
// instead (live.js), to tweak it.
import '@fontsource/inter/500.css'
import { titleFrame, TITLE_TOTAL } from '../intro/state.js'

const $ = s => document.querySelector(s)
const titleText = $('#title-text'), titleScreen = $('#title-screen'), veil = $('#fade-veil'), video = $('#film')

// where the game is: index.html beside this page, or where a <meta name="tjusterby-game"> says (a build that serves
// the film as its own index.html)
const GAME = document.querySelector('meta[name="tjusterby-game"]')?.content || './'
let gone = false
// to the game: its own loading screen, then the game (the query kept: ?dev and the like)
function toGame() {
  if (gone) return
  gone = true
  veil.style.opacity = '1'
  video.pause()
  location.href = GAME + location.search
}
$('#skip').addEventListener('click', toGame)
const soundBtn = $('#sound')
function soundOn() { video.muted = false; soundBtn.hidden = true }
addEventListener('pointerdown', e => { if (e.target.id !== 'skip') soundOn() })
addEventListener('keydown', e => { if (e.key === 'Escape') toGame(); else soundOn() })

// the film: { start() }, played to its end once the cards are done
let film
if (import.meta.env.DEV && new URLSearchParams(location.search).has('live')) {
  film = import('./live.js').then(m => m.liveFilm($('#stage'), veil, toGame))
} else {
  video.addEventListener('ended', toGame)
  // (no video, no film: on to the game once the cards are done)
  let failed = false, started = false
  video.addEventListener('error', () => { failed = true; if (started) toGame() })
  video.src = import.meta.env.BASE_URL + 'intro/intro745.mp4'
  film = Promise.resolve({
    start() {
      started = true
      if (failed) { toGame(); return }
      // (the fade up from black is in the video)
      veil.style.opacity = '0'
      // (a browser that lets no video start with sound: silent, then, and the button back)
      video.play().catch(() => { if (gone) return; video.muted = true; soundBtn.hidden = false; video.play().catch(toGame) })
    },
  })
}

const begun = performance.now()
;(function cards() {
  const t = (performance.now() - begun) / 1000, f = titleFrame(t)
  titleText.textContent = f.text
  titleText.style.opacity = String(f.opacity)
  if (t < TITLE_TOTAL) { requestAnimationFrame(cards); return }
  titleScreen.hidden = true
  film.then(m => { if (!gone) m.start() }, e => { console.error(e); toGame() })
})()
