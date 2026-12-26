// The watchman's round. One continuous site in metres, with its own desk set above the skyline.
import * as T from 'three'
import { lens } from '../arkivet-lib/lens.js'
import { caption, clamp, paper, random, type } from '../arkivet-lib/print.js'
import { sound } from '../arkivet-lib/sound.js'
import { bar, batch, dark, round, group, lanterns, refinery, section } from './set.js'
import { desk, party } from './props.js'
import { beat, cuts as cut, duration, offset, text } from './plan.js'

function titles(renderer) {
  const c = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 }).getContext('2d')
  c.scale(1.5, 1.5)
  const map = new T.CanvasTexture(c.canvas)
  map.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, toneMapped: false }),
  )
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  lens.position.z = 1
  let previous
  return t => {
    const current = text.find(([a, b]) => t >= beat(a) && t < beat(b))
    if (!current) return
    if (previous !== current) {
      c.clearRect(0, 0, 1280, 720)
      const [a, , s, line] = current
      if (line || a === 5) {
        c.save()
        c.shadowBlur = 15
        c.shadowColor = '#030a18'
        c.shadowOffsetY = 4
        type(c, s, 640, 302, 76, paper, true)
        if (line) type(c, line, 640, 408, 51, paper)
        c.restore()
      } else caption(c, [s])
      map.needsUpdate = true
      previous = current
    }
    renderer.render(screen, lens)
  }
}
function shower(scene) {
  const rnd = random(581),
    vertices = []
  for (let i = 0; i < 1450; i++) {
    const x = rnd() * 34 - 17,
      y = rnd() * 28,
      z = rnd() * 34 - 17
    vertices.push(x, y, z, x + 0.04, y - 0.42, z)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const rain = new T.LineSegments(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float t;
    void main(){
      vec3 p=position;
      float tip=mod(float(gl_VertexID),2.)*.42;
      p.y=mod(p.y+tip-t*13.,28.)-14.-tip;
      p.x+=.12*sin(t+position.z);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: 'void main(){gl_FragColor=vec4(.64,.8,.99,.18);}',
      uniforms: { t: { value: 0 } },
    }),
  )
  rain.frustumCulled = false
  scene.add(rain)
  return rain
}
export async function init({ width, height }) {
  await Promise.all(['600 44px Rubik', '76px "Alfa Slab One"'].map(f => document.fonts.load(f)))
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  renderer.autoClear = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  const photograph = lens(renderer, width, height)
  const cam = new T.PerspectiveCamera(52, width / height, 0.035, 550)
  const scene = new T.Scene(),
    sky = new T.Color(),
    overlay = titles(renderer)
  scene.background = sky
  scene.fog = new T.FogExp2(0x243650, 0.0048)
  const hemi = new T.HemisphereLight(0xbfdfff, 0x443744, 1)
  const sun = new T.DirectionalLight(0xffdaae, 2)
  sun.position.set(-31, 44, 21)
  scene.add(hemi, sun)
  const site = group(scene),
    { units, north, rows } = refinery(site)
  const tower = Array.from({ length: 8 }, (_, i) => section(site, 8 * i, i === 7))
  const cables = group(site)
  for (const s of [-1, 1]) {
    bar(cables, dark, [s * 2.7, 0, 0], [0, 6, 0], 0.047)
    bar(cables, dark, [0, 6, 0], [0, 43, 0], 0.06)
  }
  const boots = group(site)
  for (const s of [-1, 1]) {
    round(boots, 0x593820, s * 0.21, 0, 0, 0.19, 0.16, 0.41)
    round(boots, dark, s * 0.21, 0.16, 0.13, 0.178, 0.43, 0.2)
  }
  const beacon = group(site)
  lanterns(beacon, [[0, 0, 0]], 1.6)
  const bulb = new T.PointLight(0xffb52b, 34, 10)
  beacon.add(bulb)
  const flash = new T.SpotLight(0xffeed4, 31, 38, 0.44, 0.77)
  scene.add(flash, flash.target)
  const dome = new T.Mesh(
    new T.SphereGeometry(425, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { dusk: { value: 0 } },
      vertexShader: 'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 ray; uniform float dusk;
      void main(){
        float h=max(0.,normalize(ray).y);
        vec3 day=mix(vec3(.16,.33,.62),vec3(.68,.81,.94),exp(-5.*h));
        vec3 night=mix(vec3(.013,.023,.047),vec3(.104,.16,.22),exp(-8.*h));
        gl_FragColor=vec4(mix(day,night,dusk),1.);
      }`,
    }),
  )
  dome.renderOrder = -19
  scene.add(dome)
  const rain = shower(scene),
    office = desk(scene),
    table = party(site)
  batch(scene)
  const day = new T.Color(0x9caec0),
    night = new T.Color(0x273546)
  function shot(eye, aim, fov = 52, roll = 0) {
    cam.position.set(...eye)
    cam.lookAt(...aim)
    cam.rotateZ(roll)
    cam.fov = fov
    cam.updateProjectionMatrix()
    flash.position.copy(cam.position)
    flash.target.position.set(...aim)
  }
  function frame(t) {
    const dusk = clamp((t - 7) / 3)
    sky.copy(day).lerp(night, dusk)
    scene.fog.color.copy(sky)
    hemi.intensity = 2.1 - 0.86 * dusk
    sun.intensity = 3.1 - 2.57 * dusk
    const inside = (t >= cut.list && t < cut.light) || (t >= cut.book && t < cut.end)
    site.visible = !inside
    office.g.visible = inside
    office.ledger.visible = t >= cut.book
    office.ticks.forEach(({ row, tick }, i) => {
      row.visible = i < 2 || t >= cut.book
      tick.visible = t >= [11.13, 12.41, 55.55][i]
    })
    north.visible = t >= cut.light
    rows.forEach((g, i) => (g.visible = t >= cut.light && t < cut.south + 0.6 + 0.55 * i))
    for (let i = 0; i < units.length; i++) units[i].scale.y = 0.04 + 0.96 * clamp((t - 1.9 - ((i * 17) % 11) * beat(1)) / 0.88)
    const second = t >= cut.second
    const start = second ? cut.second : cut.lift,
      u = t - start,
      level = second ? 56 : 48
    for (let i = 6; i < 8; i++) {
      const segment = tower[i],
        age = t - (i === 6 ? cut.lift : cut.second)
      segment.g.visible = age >= 0
      segment.g.position.y = 8 * i + 19 * (1 - clamp(age / 2.1)) ** 2
      segment.ladder.visible = age > 2
      segment.ladder.position.y = 7 * (1 - clamp((age - 2) / 0.67))
    }
    cables.visible = u >= 0 && u < 3.32
    cables.position.y = level + 8 + 19 * (1 - clamp(u / 2.1)) ** 2 + 12 * clamp(u - 2.25)
    table.g.visible = t >= cut.party && t < cut.north
    const offer = clamp((t - cut.party - 5.3) / 2)
    table.offer(offer)
    boots.visible = t >= cut.down && t < cut.lift
    boots.position.set(0.65, 44.82 + (t - cut.down) * 0.8, 3.8)
    table.crew.forEach((head, i) => {
      head.rotation.y = (1 - clamp((t - cut.party - i * 0.39) * 1.7)) * 0.43 + (i - 1) * 0.52 + 0.08 * Math.sin(2 * t + i)
      head.rotation.x = 0.06 * Math.sin(t * 3 + i)
    })
    const climbing = t >= cut.ladder && t < cut.party
    beacon.visible = t >= cut.light && t < cut.party
    const height = t < cut.ladder ? 40 + 1.9 * (t - cut.light) : t < cut.lift ? 48 : level + 8
    beacon.position.set(2.4 * Math.sin(t * 1.35), height + 0.68 + (u >= 0 ? 19 * (1 - clamp(u / 2.1)) ** 2 : 0), 3.98)
    rain.visible = !inside && t >= cut.light && t < cut.north
    rain.material.uniforms.t.value = t
    flash.visible = climbing
    if (t < cut.list) shot([66 - t * 3, 51 + t * 2, 139 - t * 4], [0, 20, -28], 46)
    else if (inside) {
      const x = t < cut.light ? 0.435 : -0.054
      shot([x, 151.23, 0.42 - 0.03 * Math.sin(t)], [x, 150, 0], t < cut.light ? 43 : 53, 0.052)
    } else if (t < cut.ladder) shot([7 - (t - cut.light), 2.3, 21 - t + cut.light], [0, 26 + 4 * (t - cut.light), 0], 55)
    else if (t < cut.down) {
      const y = 33 + (t - cut.ladder) * 1.45
      shot([0.08 * Math.sin(10 * t), y, 4.23], [0, y + 1.64, 2.77], 59, 0.024 * Math.sin(6 * t))
    } else if (t < cut.lift) shot([0.65, 46 + (t - cut.down) * 0.8, 4.1], [0, 3, 9], 68, (t - cut.down) * 0.22)
    else if (t < cut.rungs || (second && t < cut.last)) {
      shot([10 - u, level + 3, 17 - u], [0, level + 4 + 7 * (1 - clamp(u / 2)), 0], 48)
    } else if (t < cut.party) {
      const k = clamp((t - (second ? cut.last : cut.rungs)) / (second ? cut.party - cut.last : cut.second - cut.rungs))
      const y = level + 1 + k * 5.45
      shot([0.08 * Math.sin(t * 8), y, 4.13], [0, y + 1.23, 2.76], 58, 0.027 * Math.sin(t * 7))
    } else if (t < cut.north) {
      const a = t - cut.party,
        p = clamp(a / 1.26),
        q = clamp((a - 5.4) / 2.8)
      shot([0.15 * Math.sin(0.53 * a), 64.22 + p * 1.37, 3.57 - p * 0.84 - q * 1.43], [0, 65.02 - 0.11 * q, 0], 49 + q * 12)
    } else if (t < cut.south) shot([-4, 67, -5], [-29 + (t - cut.north) * 18, 21, -65], 70)
    else if (t < cut.end) shot([2, 65, 6], [1, 1, 64 - (t - cut.south) * 6], 54)
    else shot([32, 69, 55 - (t - cut.end) * 3], [0, 30, -68], 53)
    dome.position.copy(cam.position)
    dome.material.uniforms.dusk.value = dusk
    rain.position.copy(cam.position)
    photograph(scene, cam, t, inside ? 0.83 : 1)
    overlay(t)
  }
  return {
    renderer,
    cam,
    frame,
    audio: song => sound(song, offset, duration, { rain: true, stop: cut.party, hits: [cut.lift + 2.1, cut.second + 2.1] }),
  }
}
