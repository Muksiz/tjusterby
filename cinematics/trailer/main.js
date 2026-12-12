import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import '@fontsource/rubik/400.css'
import '@fontsource/rubik/600.css'
import * as T from 'three'
import { buildPost } from '../intro/gfx/post.js'
import { wav } from '../intro/audio.js'
import film, { edit, pulse, cards } from './film.js'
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
  await Promise.all([400, 600].map((w) => document.fonts.load(w + ' 40px "Rubik"')))
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.setSize(width, height)
  renderer.toneMapping = T.ACESFilmicToneMapping
  const cam = new T.PerspectiveCamera(42, width / height, 0.035, 400)
  const scene = new T.Scene()
  const { composer, retro, bloom } = buildPost(renderer, scene, cam, width, height)
  const focus = new BokehPass(scene, cam, { maxblur: 0.011, aperture: 0.004 })
  composer.insertPass(focus, 1)
  bloom.strength = 0.285
  bloom.threshold = 1.04
  retro.uniforms.uGrain.value = 0.021
  // Compose in display space so that the black cards stay free of grain and bloom.
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const titles = new T.Scene()
  const labels = {}
  for (const [key, text] of Object.entries(cards)) {
    const c = document.createElement('canvas')
    c.width = 3840
    c.height = 2160
    const ctx = c.getContext('2d')
    const game = key === 'title'
    ctx.fillStyle = 'black'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.font = game ? '600 210px Rubik' : '400 104px Rubik'
    ctx.letterSpacing = game ? '5px' : '13px'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = game ? '#fff5df' : '#f1f0eb'
    ctx.fillText(text, 1920, 1080)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    labels[key] = map
  }
  const card = new T.MeshBasicMaterial({ toneMapped: false })
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), card)
  plane.position.z = -1
  titles.add(plane)
  const env = new T.Scene()
  const pmrem = new T.PMREMGenerator(renderer)
  let reflection
  const sets = new Map()
  function frame(t) {
    const { name, start, end } = edit.findLast((c) => c.start <= t)
    if (cards[name]) {
      card.map = labels[name]
      card.color.setScalar(film.fade(t) ** 2.2)
      renderer.render(titles, flat)
      return
    }
    const u = (t - start) / (end - start)
    if (!sets.has(name)) sets.set(name, stage(name))
    const { root, pose, fog } = sets.get(name)
    if (root.parent !== scene) {
      scene.clear()
      scene.add(root)
      scene.fog = fog
      env.clear()
      const dome = sets.get(name).sky.mesh.clone()
      dome.position.set(0, 0, 0)
      dome.material.uniforms.uCloudT.value = start * 0.012
      env.add(dome)
      reflection = pmrem.fromScene(env, 0, 0.1, 3100, { renderTarget: reflection })
      scene.environment = reflection.texture
      scene.environmentIntensity = 0.38
    }
    pose(cam, u, t, (t - 14.23) / pulse)
    focus.enabled = cam.userData.focus < 6.4 && !['swim', 'fishing', 'street'].includes(name)
    focus.uniforms.focus.value = cam.userData.focus
    focus.uniforms.maxblur.value = 0.012 * (1 - T.MathUtils.smoothstep(cam.userData.focus, 4.7, 6.4))
    const r = retro.uniforms
    r.uTime.value = t
    r.uFade.value = film.fade(t)
    composer.render(0)
  }
  return { renderer, cam, frame, audio }
}
