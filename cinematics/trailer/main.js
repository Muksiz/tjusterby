import '@fontsource/rubik/500.css'
import '@fontsource/rubik/600.css'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { buildPost } from '../intro/gfx/post.js'
import { T, bitmap } from './art/workshop.js'
import { credits, at, fade, yearAt, beat } from './film.js'
import { sequence } from './reels/index.js'
import { audio } from './sound.js'

const grade = {
  uniforms: {
    tDiffuse: { value: null },
    tape: { value: 0 },
    clock: { value: null },
    seconds: { value: 0 },
    dream: { value: 1 },
  },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `
 uniform sampler2D tDiffuse,clock;
 uniform float tape,seconds,dream;
 varying vec2 v;
 const vec3 W=vec3(.21,.72,.07);
 void main(){
 vec2 uv=v;
 vec2 c=v-.5;
 float edge=dot(c,c);
 // The frame swims, only towards its edges, as if seen through still water.
 uv+=dream*edge*.006*vec2(sin(v.y*7.+seconds*.9),cos(v.x*6.+seconds*.7));
 if(tape>.5){
   uv.x=(uv.x-.5)/.75+.5;
   if(uv.x<0.||uv.x>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
   float drift=fract(uv.y-seconds*.21);
   uv.x+=.0012*sin(floor(uv.y*310.)*13.+seconds*35.)+.014*exp(-abs(drift-.65)*182.);
 }
 vec3 rgb=texture2D(tDiffuse,uv).rgb;
 // Halation and a soft periphery from one spiral of taps.
 vec3 haze=vec3(0.),around=vec3(0.);
 for(int i=0;i<24;i++){
   float a=float(i)*2.39996,r=sqrt((float(i)+.5)/24.);
   vec2 o=vec2(cos(a),sin(a)*1.78)*r;
   around+=texture2D(tDiffuse,uv+o*.0085).rgb;
   vec3 s=texture2D(tDiffuse,uv+o*.03).rgb;
   haze+=s*smoothstep(.48,1.,dot(s,W));
 }
 around/=24.;haze/=24.;
 rgb=mix(rgb,around,dream*(.06+.4*smoothstep(.16,.42,edge)));
 rgb=1.-(1.-rgb)*(1.-haze*vec3(1.,.9,.74)*.26*dream);
 float luma=dot(rgb,W);
 rgb=mix(vec3(luma),rgb,1.16);
 rgb=(rgb-.42)*1.05+.42;
 // A postcard: a little warmth all over, and brightness back in the corners.
 rgb+=dream*vec3(.03,.018,.004);
 rgb*=1.+dream*edge*.5;
 if(tape>.5){
   rgb.r=texture2D(tDiffuse,uv+vec2(.004,0.)).r;
   rgb=rgb*.83+.08+.053*sin(uv.y*1550.)+.1*step(.977,fract(uv.y-seconds*.21));
   vec4 stamp=texture2D(clock,v);
   rgb=mix(rgb,stamp.rgb,stamp.a);
 }
 gl_FragColor=vec4(rgb,1.);
 }`,
}
function lettering(text) {
  return bitmap(4096, 2304, (g, w, h) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, w, h)
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.font = '500 223px Rubik'
    g.letterSpacing = '12px'
    g.fontKerning = 'normal'
    g.fillStyle = '#fff9ed'
    g.fillText(text.toUpperCase(), w / 2, h / 2)
  })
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
  await Promise.all(['500', '600'].map((w) => document.fonts.load(w + ' 96px Rubik')))
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setSize(width, height, false)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const cam = new T.PerspectiveCamera(33, width / height, 0.013, 460)
  const screen = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 3)
  const deck = credits.map(lettering)
  const card = new T.MeshBasicMaterial({ map: deck[0], toneMapped: false })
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
  let current, reflection, lastStamp
  function load(cut) {
    if (current) release(current.scene)
    current = sequence(cut)
    post.bloom.strength = current.bloom ?? 0.285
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
    scene.environmentIntensity = 0.39
  }
  function frame(t, sample) {
    const cut = at(t)
    if (t < 6) {
      card.map = deck[+(t >= 3)]
      card.color.setScalar(fade(t) ** 2.2)
      renderer.render(screen, flat)
      return
    }
    if (current?.id !== cut.id) load(cut)
    const u = (t - cut.start) / (cut.end - cut.start)
    current.animate(cam, u, t, (t - 53.89) / beat)
    for (const run of current.tick) run(t, cam, u)
    const vhs = cut.id === 'tape'
    film.uniforms.tape.value = +vhs
    film.uniforms.seconds.value = t
    if (vhs) {
      const stamp = 'MIDSOMMAR  ' + yearAt(u) + '    22:16:' + String(40 + Math.floor(t - cut.start))
      if (stamp !== lastStamp) {
        film.uniforms.clock.value?.dispose()
        film.uniforms.clock.value = bitmap(1280, 720, (g) => {
          g.font = '600 25px monospace'
          g.fillStyle = 'white'
          g.shadowColor = 'black'
          g.shadowBlur = 5
          g.fillText(stamp, 193, 652)
        })
        lastStamp = stamp
      }
    }
    film.uniforms.dream.value = vhs ? 0.35 : 1
    retro.uBar.value = vhs ? 0 : 0.116
    retro.uFade.value = fade(t)
    retro.uTime.value = t
    const d = cam.userData.focus
    lens.enabled = d < 6 && !current.noDOF
    lens.uniforms.focus.value = d
    lens.uniforms.maxblur.value = Math.min(0.015, (6 - d) * 0.007)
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
