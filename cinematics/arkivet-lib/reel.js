// Archive 3D camera, atmosphere, titling and cut clock. Every shot can be visited in any order.
import * as T from 'three'
import { caption, clamp, paper, type, random } from './print.js'
import { batch, group } from './model.js'
import { lens } from './lens.js'
import { sound } from './sound.js'

export const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
function lettering(renderer, lines) {
  const c = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 }).getContext('2d')
  c.scale(1.5, 1.5)
  const map = new T.CanvasTexture(c.canvas)
  map.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, toneMapped: false }),
  )
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  camera.position.z = 1
  let last
  return t => {
    const active = lines.filter(([a, b]) => t >= a && t < b)
    if (!active.length) return
    const key = active.map(row => row[2]).join('|')
    if (last !== key) {
      c.clearRect(0, 0, 1280, 720)
      for (const [, , s, line] of active) {
        c.save()
        if (line === 'date') {
          c.font = '600 29px Rubik'
          const w = c.measureText(s).width + 36
          c.fillStyle = '#752b1f'
          c.fillRect(72, 52, w, 52)
          type(c, s, 72 + w / 2, 80, 29, paper)
        } else if (line) {
          c.shadowBlur = 14
          c.shadowColor = '#080a15'
          c.shadowOffsetY = 3
          type(c, s, 640, 309, 67, paper, true)
          if (line !== true) type(c, line, 640, 406, 48, paper)
        } else caption(c, s.split('\n'))
        c.restore()
      }
      map.needsUpdate = true
      last = key
    }
    renderer.render(screen, camera)
  }
}
function weather(scene) {
  const state = { light: { value: 1 }, gold: { value: 0 }, time: { value: 0 } }
  const dome = new T.Mesh(
    new T.SphereGeometry(1300, 48, 32),
    new T.ShaderMaterial({
      uniforms: state,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 ray;uniform float light,gold,time;
      void main(){
        vec3 n=normalize(ray);float h=max(n.y,0.);
        float sun=max(0.,dot(n,normalize(vec3(-.44,.125,-1.))));
        float band=sin(52.*h+3.*sin(n.x*8.+time*.03)+sin(n.z*22.));
        vec3 day=mix(vec3(.073,.25,.6),vec3(.69,.86,1.),exp(-4.3*h));
        vec3 dusk=mix(vec3(.144,.144,.28),vec3(1.75,.55,.105),exp(-5.*h));
        vec3 sky=mix(vec3(.012,.025,.052)+vec3(.1,.14,.19)*exp(-7.*h),mix(day,dusk,gold),light);
        sky+=light*(.019*band+vec3(1.,.61,.26)*(pow(sun,30.)*.67+pow(sun,1700.)*4.+step(.99944,sun)*12.));
        gl_FragColor=vec4(sky,1.);
      }`,
    }),
  )
  dome.renderOrder = -19
  scene.add(dome)
  const rnd = random(694),
    vertices = []
  for (let i = 0; i < 2400; i++) {
    const x = rnd() * 26 - 13,
      y = rnd() * 22,
      z = rnd() * 26 - 13
    vertices.push(x, y, z, x + 0.034, y - 0.17, z)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const rain = new T.LineSegments(
    geo,
    new T.ShaderMaterial({
      uniforms: state,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time;void main(){vec3 p=position;float tip=mod(float(gl_VertexID),2.)*.17;
    p.y=mod(p.y+tip-time*7.,22.)-11.-tip;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: 'void main(){gl_FragColor=vec4(.7,.81,.97,.29);}',
    }),
  )
  rain.frustumCulled = false
  scene.add(rain)
  const sun = new T.DirectionalLight(0xffedcd),
    fill = new T.HemisphereLight(0xcbe1ff, 0x645751)
  sun.position.set(-32, 50, 21)
  scene.add(sun, fill)
  const day = new T.Color(0xb7c9d7),
    night = new T.Color(0x263957),
    amber = new T.Color(0xe4a266)
  scene.fog = new T.FogExp2()
  return (cam, t, { light = 1, gold = 0, sleet = false, haze = 0.0027 }) => {
    state.light.value = light
    state.time.value = t
    state.gold.value = gold
    dome.position.copy(cam.position)
    rain.position.copy(cam.position)
    rain.visible = sleet
    sun.intensity = 0.44 + light * 2.35
    fill.intensity = 1.09 + light * 0.83
    sun.color.set(0xffedcd).lerp(amber, gold)
    scene.fog.density = haze
    scene.fog.color
      .copy(day)
      .lerp(amber, gold)
      .lerp(night, 1 - light)
  }
}
export async function shoot({ width, height }, config, plan, build) {
  await Promise.all(['600 44px Rubik', '74px "Alfa Slab One"'].map(f => document.fonts.load(f)))
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  renderer.autoClear = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(48, width / height, 0.035, 1600)
  const climate = weather(scene),
    photograph = lens(renderer, width, height),
    text = lettering(renderer, plan.lines)
  const sets = []
  const stage = () => {
    const g = group(scene)
    sets.push(g)
    return g
  }
  const animate = build(stage)
  batch(scene)
  const shots = Object.entries(config.shots)
  // Allocate the multisample target before the first requested frame, even on a seek.
  cam.position.set(0, 0, 1)
  climate(cam, 0, {})
  photograph(scene, cam, 0)
  return {
    renderer,
    cam,
    audio: song => sound(song, plan.offset, config.duration, plan.mix),
    frame(t) {
      const [name, [a, b]] = shots.find(([, range]) => t < range[1]) ?? shots.at(-1)
      const p = (t - a) / (b - a)
      for (const set of sets) set.visible = false
      const view = (set, eye, target, fov = 48, options = {}) => {
        set.visible = true
        cam.position.set(...eye)
        cam.lookAt(...target)
        cam.rotateZ(options.roll ?? 0)
        cam.fov = fov
        cam.updateProjectionMatrix()
        climate(cam, t, options)
        photograph(scene, cam, t, options.exposure ?? 1)
        text(t)
      }
      animate({ view, name, t, p, u: t - a })
    },
  }
}
