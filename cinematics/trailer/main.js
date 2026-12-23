import { loadGallery } from './art/gallery.js'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/rubik/600.css'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { buildPost } from '../intro/gfx/post.js'
import { grade, lettering, release } from '../lib/picture.js'
import { T } from './art/workshop.js'
import { at, fade, beatAt } from './film.js'
import { loadMap, loadMoon } from './art/dream.js'
import { loadPainting } from './art/painting.js'
import { sequence } from './reels/index.js'
import { audio } from './sound.js'

export async function init({ width, height }) {
  await Promise.all([
    loadGallery(),
    loadMoon(),
    loadMap(),
    loadPainting(),
    document.fonts.load('600 96px Rubik'),
    ...['500', '600'].map((w) => document.fonts.load(w + ' 96px Inter')),
  ])
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setSize(width, height, false)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const cam = new T.PerspectiveCamera(33, width / height, 0.013, 460)
  const screen = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 3)
  const deck = { presents: lettering('GUPI GAMES PRESENTS', width, height), title: lettering('TJUSTERBY TYCOON', width, height) }
  const card = new T.MeshBasicMaterial({ map: deck.presents, toneMapped: false })
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), card)
  plane.position.z = -1
  screen.add(plane)
  const empty = new T.Scene()
  const post = buildPost(renderer, empty, cam, width, height)
  const lens = new BokehPass(empty, cam, { maxblur: 0.013, aperture: 0.006 })
  const film = new ShaderPass(grade)
  post.composer.insertPass(lens, 1)
  post.composer.insertPass(film, 4)
  const retro = post.retro.uniforms
  post.bloom.threshold = 0.98
  retro.uBar.value = 0.116
  retro.uGrain.value = 0.023
  const pmrem = new T.PMREMGenerator(renderer)
  let current, reflection
  function load(cut) {
    if (current) release(current.scene)
    current = sequence(cut)
    cam.far = current.far ?? 460
    cam.updateProjectionMatrix()
    post.bloom.strength = Math.min(0.09, current.bloom ?? 0.09)
    const { scene, sky } = current
    post.composer.passes[0].scene = lens.scene = scene
    const env = new T.Scene()
    env.add(sky.mesh.clone())
    const bounce = new T.Mesh(new T.CircleGeometry(2400, 48), new T.MeshBasicMaterial({ color: 0x575041 }))
    bounce.rotation.x = -Math.PI / 2
    bounce.position.y = -1
    env.add(bounce)
    reflection = pmrem.fromScene(env, 0, 0.1, 4000, { renderTarget: reflection })
    bounce.geometry.dispose()
    bounce.material.dispose()
    scene.environment = reflection.texture
    scene.environmentIntensity = current.ambient ?? 0.39
  }
  function frame(t, sample) {
    const cut = at(t)
    if (deck[cut.id]) {
      card.map = deck[cut.id]
      card.color.setScalar(fade(t) ** 2.2)
      renderer.render(screen, flat)
      return
    }
    if (current?.id !== cut.id) load(cut)
    const u = (t - cut.start) / (cut.end - cut.start)
    current.animate(cam, u, t, beatAt(t))
    for (const run of current.tick) run(t, cam, u)
    retro.uFade.value = fade(t) * (current.fade?.(u) ?? 1)
    retro.uTime.value = t
    const d = cam.userData.focus
    lens.enabled = Boolean(d < 6 || current.blur) && !current.noDOF
    lens.uniforms.focus.value = d
    lens.uniforms.aperture.value = current.aperture ?? 0.006
    lens.uniforms.maxblur.value = current.blur ?? Math.min(0.012, (6 - d) * 0.006)
    if (sample) {
      sample.focus = d
      sample.triangles = 0
      current.scene.traverseVisible((o) => {
        if (!o.isMesh) return
        const g = o.geometry
        sample.triangles += ((g.index ?? g.attributes.position).count / 3) * (o.isInstancedMesh ? o.count : 1)
      })
    }
    post.composer.render(0)
  }
  return { cam, renderer, frame, audio }
}
