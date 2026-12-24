// The intro film's old page (intro.html). The film plays as the game starts now, on the game's own page (story.html,
// src/story/intro.js), so this one only leads there. On the dev server intro.html?live plays the film live instead of
// the video rendered from it (live.js), to tweak it, title cards and all; then render it again (cinematics/drive745/).
import '@fontsource/inter/500.css'
import { titleFrame, TITLE_TOTAL } from '../intro/state.js'

const $ = s => document.querySelector(s)
const titleText = $('#title-text'), titleScreen = $('#title-screen'), veil = $('#fade-veil')

function titles() {
  titleScreen.hidden = false
  const begun = performance.now()
  ;(function step() {
    const t = (performance.now() - begun) / 1000, f = titleFrame(t)
    titleText.textContent = f.text
    titleText.style.opacity = String(f.opacity)
    if (t < TITLE_TOTAL) requestAnimationFrame(step)
  })()
}

if (import.meta.env.DEV && new URLSearchParams(location.search).has('live')) {
  import('./live.js').then(m => m.liveFilm($('#stage'), veil, titles)).then(film => film.start())
} else location.replace('story.html' + location.search)
