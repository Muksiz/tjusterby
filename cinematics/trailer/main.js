import { loadGallery } from './art/gallery.js'
import '@fontsource/alfa-slab-one/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/rubik/600.css'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { buildPost } from '../intro/gfx/post.js'
import { T, bitmap } from './art/workshop.js'
import { at, fade, beat, musicStart } from './film.js'
import { loadMap, loadMoon } from './art/dream.js'
import { loadPainting } from './art/painting.js'
import { sequence } from './reels/index.js'
import { audio } from './sound.js'

const grade = {
  uniforms: {
    tDiffuse: { value: null },
  },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `
 uniform sampler2D tDiffuse;
 varying vec2 v;
 const vec3 W=vec3(.21,.72,.07);
 void main(){
 vec2 uv=v,c=v-.5;
 float edge=dot(c,c);
 vec3 rgb=texture2D(tDiffuse,uv).rgb;
 // Halation and a soft periphery from one spiral of taps.
 vec3 haze=vec3(0.),around=vec3(0.);
 for(int i=0;i<24;i++){
   float a=float(i)*2.39996,r=sqrt((float(i)+.5)/24.);
   vec2 o=vec2(cos(a),sin(a)*1.78)*r;
   around+=texture2D(tDiffuse,uv+o*.0085).rgb;
   vec3 s=texture2D(tDiffuse,uv+o*.03).rgb;
   haze+=s*smoothstep(.8,1.,dot(s,W));
 }
 around/=24.;haze/=24.;
 rgb=mix(rgb,around,.2*smoothstep(.2,.42,edge));
 rgb=1.-(1.-rgb)*(1.-haze*vec3(1.,.9,.74)*.05);
 float luma=dot(rgb,W);
 rgb=mix(vec3(luma),rgb,.95);
 rgb=(rgb-.42)*1.06+.42;
 // Cool shadows, slightly warm highlights.
 rgb+=mix(vec3(-.004,.002,.008),vec3(.012,.006,-.006),smoothstep(.1,.8,luma));
 gl_FragColor=vec4(rgb,1.);
 }`,
}
// Drawn at the size of the picture, one texel to a pixel, so nothing resamples the letters.
function lettering(title, width, height) {
  const map = bitmap(width, height, (g, w, h) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, w, h)
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    if (title) {
      // Echo the game's slab-serif masthead over the last piano notes.
      g.font = '400 ' + h * 0.134 + 'px "Alfa Slab One"'
      g.fillStyle = '#fff5db'
      g.fillText('Tjusterby', w / 2, h * 0.455)
      g.font = '600 ' + h * 0.046 + 'px Inter'
      const spacing = h * 0.038
      g.letterSpacing = spacing + 'px'
      g.fillStyle = '#e2bb79'
      g.fillText('TYCOON', (w + spacing) / 2, h * 0.596)
      for (const side of [-1, 1]) g.fillRect(w / 2 + side * h * 0.237, h * 0.596, side * h * 0.115, h * 0.002)
      return
    }
    g.font = '500 ' + h * 0.037 + 'px Inter'
    const track = h * 0.0165
    g.letterSpacing = track + 'px'
    g.fontKerning = 'normal'
    g.fillStyle = '#f1efea'
    g.fillText('GUPI GAMES PRESENTS', w / 2 + track / 2, h / 2)
  })
  map.magFilter = map.minFilter = T.NearestFilter
  map.generateMipmaps = false
  return map
}
function release(scene) {
  const resources = new Set()
  scene.traverse((o) => {
    o.shadow?.dispose()
    if (o.isReflector || o.isInstancedMesh) o.dispose()
    if (o.geometry) resources.add(o.geometry)
    if (o.material) {
      resources.add(o.material)
      if (o.material.map) resources.add(o.material.map)
    }
  })
  for (const r of resources) r.dispose()
}
export async function init({ width, height }) {
  await Promise.all([
    loadGallery(),
    loadMoon(),
    loadMap(),
    loadPainting(),
    document.fonts.load('600 96px Rubik'),
    document.fonts.load('400 96px "Alfa Slab One"'),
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
  const deck = { presents: lettering(false, width, height), title: lettering(true, width, height) }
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
    current.animate(cam, u, t, (t - musicStart) / beat)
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
