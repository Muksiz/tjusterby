import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/rubik/600.css'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { buildPost } from '../intro/gfx/post.js'
import { Corners, bounce } from '../lib/bounce.js'
import { grade, lettering, release } from '../lib/picture.js'
import { T } from '../trailer/art/workshop.js'
import { CARDS, at, cuts, fade } from './film.js'
import { audio } from './sound.js'
import { ringen } from './sets/ringen.js'
import { pelarsalen } from './sets/pelarsalen.js'
import { loadPictures, stugan } from './sets/stugan.js'
import { gemet } from './sets/gemet.js'
import { glaset } from './sets/glaset.js'
import { spegelytan } from './sets/spegelytan.js'
import { strommen } from './sets/strommen.js'
import { kontrollrummet } from './sets/kontrollrummet.js'
import { aulan } from './sets/aulan.js'
import { vinden } from './sets/vinden.js'
import { bryggan } from './sets/bryggan.js'
import { vantrummet } from './sets/vantrummet.js'
import { minnet } from './sets/minnet.js'
import { hissen } from './sets/hissen.js'

const sets = { glaset, ringen, kontrollrummet, aulan, pelarsalen, spegelytan, strommen, stugan, vinden, bryggan, vantrummet, minnet, gemet, hissen }

export async function init({ width, height }) {
  await Promise.all([loadPictures(), document.fonts.load('600 96px Rubik'), ...['500', '600'].map((w) => document.fonts.load(w + ' 96px Inter'))])
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setSize(width, height, false)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const cam = new T.PerspectiveCamera(33, width / height, 0.02, 700)

  const screen = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 3)
  const deck = Object.fromEntries(Object.entries(CARDS).map(([id, words]) => [id, lettering(words, width, height)]))
  // (other words for the first card, e.g. the teaser's release date: --q words=5.1.2027)
  const words = new URLSearchParams(location.search).get('words')
  if (words) deck.presents = lettering(words, width, height)
  const card = new T.MeshBasicMaterial({ map: deck.presents, toneMapped: false })
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), card)
  plane.position.z = -1
  screen.add(plane)

  const empty = new T.Scene()
  const post = buildPost(renderer, empty, cam, width, height)
  const corners = new Corners(empty, cam, width, height)
  corners.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1, scale: 1.15, samples: 16 })
  corners.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 })
  const lens = new BokehPass(empty, cam, { maxblur: 0.012, aperture: 0.004 })
  post.composer.insertPass(corners, 1)
  post.composer.insertPass(lens, 2)
  post.composer.insertPass(new ShaderPass(grade), 5)
  const retro = post.retro.uniforms
  post.bloom.threshold = 1
  post.bloom.radius = 0.7
  retro.uBar.value = 0.116
  retro.uGrain.value = 0.018

  // Most of what throws a shadow stands still: its shadows are drawn once, and again only when the set says so (`shadows(s)`
  // gives another answer), unless the set is `live`.
  function shade(s) {
    const now = current.shadows?.(s) ?? 0
    if (current.live || now === shaded) return
    shaded = now
    current.scene.traverse((o) => {
      if (!o.castShadow || !o.shadow) return
      o.shadow.autoUpdate = false
      o.shadow.needsUpdate = true
    })
  }

  let current, light, id, shaded
  function load(cut) {
    if (current) release(current.scene)
    light?.dispose()
    current = sets[cut.id]()
    // what a set wants to see of the others (`views`: which, how far into it): each is built, lit, photographed and let go
    current.show?.(current.views.map(([other, u]) => {
      const set = sets[other](), scene = cuts.find((c) => c.id === other), lamp = bounce(renderer, set, scene), eye = new T.PerspectiveCamera(33, 1.5, 0.02, 700)
      set.pose(eye, u, u * (scene.end - scene.start))
      const picture = new T.WebGLRenderTarget(1536, 1024, { type: T.HalfFloatType, samples: 4 })
      renderer.setRenderTarget(picture)
      renderer.clear()
      renderer.render(set.scene, eye)
      renderer.setRenderTarget(null)
      release(set.scene)
      lamp.dispose()
      return picture.texture
    }))
    id = cut.id
    shaded = null
    light = bounce(renderer, current, cut)
    for (const pass of [post.composer.passes[0], lens, corners]) pass.scene = current.scene
    corners.blendIntensity = current.corners ?? 0.9
    post.bloom.strength = current.bloom ?? 0.12
  }
  function frame(t, sample) {
    const cut = at(t)
    if (deck[cut.id]) {
      card.map = deck[cut.id]
      card.color.setScalar(fade(t) ** 2.2)
      renderer.render(screen, flat)
      return
    }
    if (id !== cut.id) load(cut)
    const s = t - cut.start
    current.pose(cam, s / (cut.end - cut.start), s)
    shade(s)
    const { focus = 0, aperture = 0 } = cam.userData
    renderer.toneMappingExposure = current.exposure ?? 1
    lens.enabled = aperture > 0.0002
    lens.uniforms.focus.value = focus
    lens.uniforms.aperture.value = aperture
    retro.uFade.value = fade(t)
    retro.uTime.value = t
    if (sample) sample.focus = focus
    post.composer.render(0)
  }
  return { cam, renderer, frame, audio }
}
