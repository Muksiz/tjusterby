import '@fontsource/alfa-slab-one'
import * as T from 'three'
import { buildPost, titleTexture } from '../intro/gfx/post.js'
import { wav } from '../intro/audio.js'
import film, { edit, pulse } from './film.js'
import { stage } from './stage.js'

async function audio(bytes) {
  const ctx = new OfflineAudioContext(2, 48000 * film.duration, 48000)
  if (bytes) {
    const music = ctx.createBufferSource(),
      gain = ctx.createGain()
    music.buffer = await ctx.decodeAudioData(bytes)
    music.connect(gain).connect(ctx.destination)
    gain.gain.setValueAtTime(0.94, film.duration - 5.41)
    gain.gain.linearRampToValueAtTime(0, film.duration)
    music.start()
  }
  return wav(await ctx.startRendering())
}

export async function init({ width, height }) {
  await document.fonts.load('400 40px "Alfa Slab One"')
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  renderer.toneMapping = T.ACESFilmicToneMapping
  const cam = new T.PerspectiveCamera(42, width / height, 0.035, 400)
  const scene = new T.Scene()
  const { composer, retro } = buildPost(renderer, scene, cam, width, height)
  const titles = [
    titleTexture([
      ['Gupi Games Studio', 510, 196, 5],
      ['presenterar', 750, 100, 12],
    ]),
    titleTexture(),
  ]
  const sets = new Map()
  function frame(t) {
    const { name, start, end } = edit.findLast((c) => c.start <= t)
    const u = (t - start) / (end - start)
    if (!sets.has(name)) sets.set(name, stage(name))
    const { root, pose, fog } = sets.get(name)
    if (root.parent !== scene) {
      scene.clear()
      scene.add(root)
      scene.fog = fog
    }
    pose(cam, u, t, (t - 14.23) / pulse)
    const r = retro.uniforms,
      title = titles[+(name === 'title')]
    r.tTitle.value = title.tex
    r.uTitleAspect.value = title.aspect
    r.uTitleA.value = ['studio', 'title'].includes(name) ? Math.max(0, Math.min(1, u * 6, (1 - u) * 7)) : 0
    r.uTitleS.value = 0.89 + 0.15 * u
    r.uShine.value = 3 * u - 0.6
    r.uTime.value = t
    r.uFade.value = film.fade(t)
    composer.render(0)
  }
  return { renderer, cam, frame, audio }
}
