// The realistic-scale map (issue #89): 1 unit = 1 metre, built from the tiles under public/map/. Shown instead of
// the old board with ?map=ny while it is being built up; it answers the same calls as src/world/index.js
// (createWorld's API), the ones it has no answer to yet doing nothing.
import * as THREE from 'three'
import { MapControls } from 'three/addons/controls/MapControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OLD } from '../map/frame.js'
import { openMap } from '../map/store.js'
import { buildGround } from './terrain.js'
import { createTiles } from './tiles.js'
import { buildRoads } from './roads.js'
import { buildBuildings } from './buildings.js'
import { buildTrees } from './trees.js'

const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
// Tjusterby's middle (TJ in src/world/land.js, in the old board's units)
const HOME = [296 * OLD, 204 * OLD]

export async function createWorld(container, hooks, opts = {}) {
  const reduce = !!opts.reduceMotion
  const quality = opts.quality === 'low' ? 'low' : 'high'
  const progress = opts.onProgress || (() => {})
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'high' ? 2 : 1))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.domElement.className = 'gl3d'
  renderer.domElement.tabIndex = 0
  renderer.domElement.setAttribute('aria-label', '3D-karta över Tjusterby, Borgå och Sköldvik i verklig skala. Dra för att panorera, högerklicka och dra för att vrida, scrolla för att zooma.')
  container.prepend(renderer.domElement)
  const el = renderer.domElement

  const scene = new THREE.Scene()
  const bg = new THREE.Color(0xa9c4d6)
  scene.background = bg
  scene.fog = new THREE.Fog(bg, 4000, 30000)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture
  scene.environmentIntensity = .5

  const camera = new THREE.PerspectiveCamera(36, 1, 1, 90000)
  const controls = new MapControls(camera, el)
  controls.enableDamping = true
  controls.dampingFactor = .09
  controls.minDistance = 14
  controls.maxDistance = 42000
  controls.maxPolarAngle = 1.42
  controls.minPolarAngle = .1
  controls.zoomToCursor = true
  controls.zoomSpeed = 1.2
  controls.listenToKeyEvents(el)
  controls.keyPanSpeed = 22

  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x5d6b3a, .9)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff4e0, 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(quality === 'high' ? 4096 : 2048, quality === 'high' ? 4096 : 2048)
  sun.shadow.bias = -.0004
  sun.shadow.normalBias = .6
  scene.add(sun, sun.target)
  const SUN_DIR = new THREE.Vector3(.45, .78, .44).normalize()

  const paint = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)))
  progress('Läser kartan…', .15)
  await paint()
  const base = import.meta.env.BASE_URL + 'map/main/'
  const map = await openMap(f => fetch(base + f))
  progress('Mäter upp landskapet…', .55)
  await paint()
  const ground = await buildGround(scene, map, { low: quality === 'low', url: f => base + f })
  const layers = [ground.layer, buildRoads(map), buildBuildings(), buildTrees({ low: quality === 'low' })]
  const tiles = createTiles(map, scene, layers)
  const groundAt = (x, z) => tiles.groundAt(x, z) ?? Math.max(0, map.heights.at(x, z))

  // ---------- the camera ----------
  const view = (x, z, dist = 900, phi = .9, theta = 0) => ({ target: [x, groundAt(x, z), z], dist, phi, theta })
  function setView(v) {
    controls.target.set(...v.target)
    camera.position.setFromSpherical(new THREE.Spherical(v.dist, v.phi, v.theta)).add(controls.target)
    controls.update()
  }
  let fly = null
  function flyTo(v, dur = 1.8) {
    if (reduce) { setView(v); return }
    const sph = new THREE.Spherical().setFromVector3(new THREE.Vector3().subVectors(camera.position, controls.target))
    let dTheta = v.theta - sph.theta
    while (dTheta > Math.PI) dTheta -= Math.PI * 2
    while (dTheta < -Math.PI) dTheta += Math.PI * 2
    fly = { t: 0, dur, from: { target: controls.target.clone(), dist: sph.radius, phi: sph.phi, theta: sph.theta }, to: { target: new THREE.Vector3(...v.target), dist: v.dist, phi: v.phi, theta: sph.theta + dTheta } }
  }
  controls.addEventListener('start', () => { fly = null })
  const home = () => view(HOME[0], HOME[1], 1400, .95, .2)
  setView(home())

  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(container)
  resize()

  // ---------- every frame ----------
  let last = performance.now(), clock = 0, frames = 0, fpsAt = last, waiting = 0
  const off = new THREE.Vector3()
  function frame(now) {
    requestAnimationFrame(frame)
    const dt = Math.min(.1, (now - last) / 1000)
    last = now; clock += dt
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / fly.dur)
      const k = easeInOut(fly.t), a = fly.from, b = fly.to
      controls.target.lerpVectors(a.target, b.target, k)
      // (far flights rise on the way: the distance eases in the logarithm)
      const dist = Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * k)
      camera.position.setFromSpherical(new THREE.Spherical(dist, a.phi + (b.phi - a.phi) * k, a.theta + (b.theta - a.theta) * k)).add(controls.target)
      if (fly.t >= 1) fly = null
    }
    controls.update()
    // the point looked at rides on the ground
    const gy = groundAt(controls.target.x, controls.target.z)
    if (Math.abs(gy - controls.target.y) > .01) { const d = gy - controls.target.y; controls.target.y += d; camera.position.y += d }
    const dist = off.subVectors(camera.position, controls.target).length()
    // near and far follow the zoom, so the depth buffer is spent where the camera looks
    camera.near = clamp(dist / 150, .5, 60); camera.far = dist * 6 + 40000
    camera.updateProjectionMatrix()
    scene.fog.near = dist * 2.5 + 2500; scene.fog.far = dist * 7 + 26000
    // the sun's shadow covers what is in view round the point looked at
    const s = clamp(dist * .9, 120, 2600), sc = sun.shadow.camera
    if (Math.abs(sc.right - s) > s * .15 || sun.target.position.distanceTo(controls.target) > s * .25) {
      sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.near = 100; sc.far = 9000
      sc.updateProjectionMatrix()
      sun.target.position.copy(controls.target)
      sun.position.copy(controls.target).addScaledVector(SUN_DIR, 4000)
    }
    waiting = tiles.update(controls.target.x, controls.target.z, dist)
    ground.update(clock)
    renderer.render(scene, camera)
    frames++
    if (now - fpsAt > 1000) { api.fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now }
  }
  requestAnimationFrame(frame)

  const THEMES = { green: 0xa9c4d6, light: 0xd8dbcf, oled: 0x000000 }
  const noop = () => {}
  const api = {
    fps: 0,
    map,
    get info() { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, tiles: tiles.shown.size, waiting } },
    debug: import.meta.env.DEV ? { scene, camera, controls, tiles, THREE } : null,
    setView,
    home: () => flyTo(home()),
    // (x, z) in metres on this map
    flyTo: async (x, z, dist, phi, theta) => flyTo(view(x, z, dist, phi, theta)),
    travel: async () => {},
    get where() { return 'main' },
    get hasGolden() { return false },
    get roadEditor() { return null },
    get night() { return 0 },
    hear: () => ({ near: 0, sea: 0, forest: 0, field: 0, road: 0, dc: 0, pan: { sea: 0, forest: 0, field: 0, road: 0, dc: 0 }, night: 0, winter: 0 }),
    setTheme(name) { bg.set(THEMES[name] ?? THEMES.green) },
    setQuality(q) { renderer.setPixelRatio(Math.min(devicePixelRatio, q === 'high' ? 2 : 1)); resize() },
    screen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera), r = el.getBoundingClientRect(); return { x: r.left + (v.x * .5 + .5) * r.width, y: r.top + (-v.y * .5 + .5) * r.height } },
    kuvert: async () => null,
    spawnGolden: () => null,
    buildAirport: async () => {},
    endGem: async () => {},
  }
  api.setTheme(opts.theme)
  // what the old board answers and this map does not yet: nothing happens
  return new Proxy(api, { get: (t, k) => k in t ? t[k] : typeof k === 'string' && k !== 'then' ? noop : undefined })
}
