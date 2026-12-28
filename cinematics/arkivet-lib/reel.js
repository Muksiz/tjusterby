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
      for (const [, , s, line, dy = 0] of active) {
        c.save()
        c.translate(0, dy)
        if (line === 'date') {
          c.font = '600 29px Rubik'
          const w = c.measureText(s).width + 36
          c.fillStyle = '#752b1f'
          c.fillRect(72, 52, w, 52)
          type(c, s, 72 + w / 2, 80, 29, paper)
        } else if (line === 'speech') {
          const rows = s.split('\n')
          c.shadowBlur = 14
          c.shadowColor = '#06070d'
          c.shadowOffsetY = 3
          rows.forEach((row, i) => type(c, row, 640, 636 - (rows.length - 1) * 26 + i * 52, 42, '#fff9ec'))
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
function environment(renderer, mode) {
  const pmrem = new T.PMREMGenerator(renderer)
  const envScene = new T.Scene()
  const sky = new T.Mesh(
    new T.SphereGeometry(20, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        mode === 'dark'
          ? `varying vec3 p;void main(){
              vec3 n=normalize(p);float h=n.y;
              vec3 top=vec3(.06,.09,.17), band=vec3(.55,.32,.12), bot=vec3(.08,.06,.05);
              vec3 col=h>0.?mix(band,top,smoothstep(0.,.65,h)):mix(band*.6,bot,smoothstep(0.,.5,-h));
              gl_FragColor=vec4(col,1.);}`
          : `varying vec3 p;void main(){
              vec3 n=normalize(p);float h=n.y;
              vec3 top=vec3(.36,.62,1.), hor=vec3(.96,.92,.82), bot=vec3(.34,.31,.24);
              vec3 col=h>0.?mix(hor,top,smoothstep(0.,.75,h)):mix(hor*.55,bot,smoothstep(0.,.4,-h));
              gl_FragColor=vec4(col,1.);}`,
    }),
  )
  envScene.add(sky)
  const tex = pmrem.fromScene(envScene, 0.04).texture
  sky.geometry.dispose()
  sky.material.dispose()
  pmrem.dispose()
  return tex
}
function weather(scene, shadows) {
  const defaultSun = new T.Vector3(-0.44, 0.125, -1.0).normalize()
  const state = { light: { value: 1 }, gold: { value: 0 }, time: { value: 0 }, sunDir: { value: defaultSun.clone() } }
  const dome = new T.Mesh(
    new T.SphereGeometry(1300, 48, 32),
    new T.ShaderMaterial({
      uniforms: state,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 ray;uniform float light,gold,time;uniform vec3 sunDir;
      void main(){
        vec3 n=normalize(ray);float h=max(n.y,0.);
        float sun=max(0.,dot(n,sunDir));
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
  dome.userData.noShadow = true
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
  rain.userData.noShadow = true
  scene.add(rain)
  const sun = new T.DirectionalLight(0xffedcd),
    fill = new T.HemisphereLight(0xcbe1ff, 0x645751)
  sun.position.set(-32, 50, 21)
  if (shadows) {
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.bias = -0.0005
    sun.shadow.normalBias = 0.025
    sun.shadow.camera.near = 0.5
    sun.shadow.camera.far = 220
  }
  scene.add(sun, sun.target, fill)
  const day = new T.Color(0xb7c9d7),
    night = new T.Color(0x263957),
    amber = new T.Color(0xe4a266)
  scene.fog = new T.FogExp2()
  return (
    cam,
    t,
    {
      light = 1,
      gold = 0,
      sleet = false,
      haze = 0.0027,
      sky = true,
      sunDir,
      sunIntensity,
      fillIntensity,
      fillSky,
      fillGround,
      fogColor,
      shadowCenter,
      shadowRange = 18,
      sunDistance = 75,
      envIntensity,
    },
  ) => {
    state.light.value = light
    state.time.value = t
    state.gold.value = gold
    dome.visible = sky
    dome.position.copy(cam.position)
    rain.position.copy(cam.position)
    rain.visible = sleet
    if (sunDir) {
      state.sunDir.value.set(...sunDir).normalize()
      const c = shadowCenter ?? [0, 0, 0]
      sun.target.position.set(c[0], c[1], c[2])
      sun.position.set(c[0] + state.sunDir.value.x * sunDistance, c[1] + Math.max(state.sunDir.value.y, 0.08) * sunDistance, c[2] + state.sunDir.value.z * sunDistance)
    } else {
      state.sunDir.value.copy(defaultSun)
      const c = shadowCenter ?? [0, 0, 0]
      sun.target.position.set(c[0], c[1], c[2])
      sun.position.set(c[0] - 32, c[1] + 50, c[2] + 21)
    }
    if (shadows) {
      sun.shadow.camera.left = -shadowRange
      sun.shadow.camera.right = shadowRange
      sun.shadow.camera.top = shadowRange
      sun.shadow.camera.bottom = -shadowRange
      // (a whole site in one picture needs its sun further off)
      sun.shadow.camera.far = Math.max(220, sunDistance * 2.4)
      sun.shadow.camera.updateProjectionMatrix()
      sun.target.updateMatrixWorld()
    }
    sun.intensity = sunIntensity ?? 0.44 + light * 2.35
    fill.intensity = fillIntensity ?? 1.09 + light * 0.83
    fill.color.set(fillSky ?? 0xcbe1ff)
    fill.groundColor.set(fillGround ?? 0x645751)
    sun.color.set(0xffedcd).lerp(amber, gold)
    scene.fog.density = haze
    if (fogColor != null) scene.fog.color.set(fogColor)
    else
      scene.fog.color
        .copy(day)
        .lerp(amber, gold)
        .lerp(night, 1 - light)
    if (scene.environment) scene.environmentIntensity = envIntensity ?? 0.35
  }
}
export async function shoot({ width, height, plan }, config, filmPlan, build, opts = {}) {
  await Promise.all(['600 44px Rubik', '74px "Alfa Slab One"', '600 44px Caveat'].map(f => document.fonts.load(f).catch(() => {})))
  if (plan?.model && opts.models?.[plan.model]) {
    const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
    renderer.setPixelRatio(1)
    renderer.setSize(width, height)
    renderer.toneMapping = T.ACESFilmicToneMapping
    const target = await opts.models[plan.model](plan.frames?.[0]?.t ?? 0, renderer)
    batch(target)
    return { renderer, target }
  }
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(width, height)
  renderer.autoClear = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  if (opts.shadows) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
  }
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(48, width / height, 0.035, 1600)
  if (opts.env) scene.environment = environment(renderer, opts.envMode)
  const climate = weather(scene, Boolean(opts.shadows)),
    photograph = lens(renderer, width, height),
    text = lettering(renderer, filmPlan.lines)
  const sets = []
  const stage = () => {
    const g = group(scene)
    sets.push(g)
    return g
  }
  const animate = build(stage, renderer)
  // A location rendered by the game's WebGPU renderer still gets the archive lettering.
  const plate = opts.location && new T.CanvasTexture(opts.location.canvas)
  if (plate) {
    plate.colorSpace = T.SRGBColorSpace
    plate.generateMipmaps = false
    plate.minFilter = T.LinearFilter
  }
  const screen = plate && new T.Mesh(new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ map: plate, depthTest: false, toneMapped: false }))
  const flat = plate && new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  batch(scene)
  if (opts.shadows) {
    for (const set of sets)
      set.traverse(o => {
        if (!o.isMesh || o.userData.noShadow) return
        const opaque = o.material && !o.material.transparent
        if (opaque && !o.userData.noCastShadow) o.castShadow = true
        if (opaque || o.userData.receiveShadow) o.receiveShadow = true
      })
  }
  const shots = Object.entries(config.shots)
  // Allocate the multisample target before the first requested frame, even on a seek.
  cam.position.set(0, 0, 1)
  climate(cam, 0, {})
  photograph(scene, cam, 0)
  return {
    renderer,
    cam,
    audio: opts.audio ?? (song => sound(song, filmPlan.offset, config.duration, filmPlan.mix)),
    frame(t) {
      const [name, [a, b]] = shots.find(([, range]) => t < range[1]) ?? shots.at(-1)
      const p = (t - a) / (b - a)
      if (plate && opts.location.draw(name, t, p, t - a)) {
        plate.needsUpdate = true
        renderer.render(screen, flat)
        text(t)
        return
      }
      for (const set of sets) set.visible = false
      const view = (set, eye, target, fov = 48, options = {}) => {
        set.visible = true
        cam.position.set(...eye)
        cam.lookAt(...target)
        cam.rotateZ(options.roll ?? 0)
        cam.fov = fov
        cam.updateProjectionMatrix()
        climate(cam, t, options)
        photograph(scene, cam, t, options.exposure ?? 1, options)
        text(t)
      }
      animate({ view, name, t, p, u: t - a })
    },
  }
}
