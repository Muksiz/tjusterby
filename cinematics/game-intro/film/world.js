// The world the intro film plays in (scene.js): a strip of the main map from Hindhår to Storkärr (cinematics/game-intro/map/,
// baked by scripts/intromap.js; served by the dev server, not in the build), on a clear winter night with a little snow in the air, drawn by the game's own modules. Only what the film's cameras
// see: the ground, the water, the roads, the houses with their yards, the trees, the signs, the bales and the boulders.
// No traffic, none of the game's places, no light in the houses or along the roads, only the car's own lamps.
import * as THREE from 'three/webgpu'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { INTRO_RECT } from './rect.js'
import { setBoard } from '../../../src/world/geo.js'
import { MAPS } from '../../../src/world/scale.js'
import { createWorldRenderer } from '../../../src/world/material.js'
import { loadBoard, paintBoard } from '../../../src/world/board.js'
import { useGamePlaces } from '../../../src/world/game.js'
import { buildRoads } from '../../../src/world/roads.js'
import { ringsOf } from '../../../src/world/roadland.js'
import { laneIndex } from '../../../src/world/lanes.js'
import { buildLanes } from '../../../src/world/lanemesh.js'
import { asphaltOn } from '../../../src/world/onasphalt.js'
import { createTerrain } from '../../../src/world/terrain.js'
import { createChunkPool } from '../../../src/world/chunkpool.js'
import { createStream, MAP_MS } from '../../../src/world/stream.js'
import { buildWater, dressWater } from '../../../src/world/water.js'
import { waterTime, waterSky, waterSun, waterGlow } from '../../../src/world/watershader.js'
import { createForest, buildHouses, buildRocks } from '../../../src/world/scenery.js'
import { plantChunk, houseGrid } from '../../../src/world/forest.js'
import { createYards } from '../../../src/world/yardmesh.js'
import { buildSigns } from '../../../src/world/places.js'
import { buildAirForest } from '../../../src/world/nature.js'
import { plotPoly } from '../../../src/world/airport.js'
import { runwayLocal, fromRunway } from '../../../src/world/land.js'
import { buildBales } from '../../../src/world/towns.js'
import { buildParticles } from '../../../src/world/particles.js'
import { buildChimneySmoke } from '../../../src/world/chimneys.js'
import { buildWinter, snowifyScene } from '../../../src/world/winter.js'
import { buildSky } from '../../../src/world/sky.js'
import { createWeather } from '../../../src/world/weather.js'
import { autumn, spring } from '../../../src/world/seasons.js'
import { targetOf } from '../../../src/world/daytime.js'
import { snapShadow } from '../../../src/world/camera.js'
import { createBudget } from '../../../src/world/budget.js'
import { NIGHT_MATS, MAT, clipUnderLots, updateLotClips } from '../../../src/world/kit.js'
import { windowMats } from '../../../src/assets/buildings/house.js'
import { surfaceSteps } from '../../../src/world/surface.js'
import { AIR } from '../../../src/world/data.js'
import { finish } from '../../../src/world/slices.js'
import { buildAurora } from './aurora.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
// the camera's near plane: far enough out that the depth stays fine far off (the film's cameras keep further than this
// from all they show)
const NEAR = 2
// how thick the snow falls (0–1): a few flakes from a clear sky
const FLAKES = .6
// the northern lights: how strong, how much of their green falls on the land (little: the car stays maroon), which way ([x, z]: over Tjusterby's sign, where the film looks, not in the north as in
// the game), and their clock: where in their drifting they start (seconds) and how fast. The film's own (aurora.js); the
// game's light the land and the water, but are not drawn
const AURORA = { amount: .9, light: .3, face: [.33, .944], from: 0, pace: .6 }

// container: what the canvas goes in. onProgress(0–1) while it builds. capture: rendered frame by frame to a video
// (cinematics/game-intro/): WebGL, so its frames can be read back, one pixel a pixel, no loop of its own. Returns the
// world as the film uses it (scene.js), below
export async function createFilmWorld(container, { quality = 'high', onProgress = () => {}, capture = false } = {}) {
  const low = quality === 'low', S = { ...MAPS.main, ...INTRO_RECT }
  setBoard(S)
  const paint = p => { onProgress(p); return new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))) }
  const asked = new URLSearchParams(location.search)
  const { renderer } = await createWorldRenderer({ antialias: !low, forceWebGL: capture || asked.has('webgl') })
  // (the frame budget, as the game's: fewer pixels while the frame rate stays low)
  const budget = createBudget()
  const pixelRatio = () => capture ? 1 : Math.min(devicePixelRatio, low ? 1 : 2) * budget.settings.res
  renderer.setPixelRatio(pixelRatio())
  renderer.shadowMap.enabled = !low
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  container.prepend(renderer.domElement)

  const scene = new THREE.Scene(), bg = new THREE.Color(0xa9c4d6)
  scene.background = bg
  scene.fog = new THREE.Fog(bg, 1500, 9000)
  const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, .04).texture
  room.dispose(); pmrem.dispose()
  scene.environmentIntensity = low ? 0 : .5
  const camera = new THREE.PerspectiveCamera(36, 1, NEAR, 20000), target = new THREE.Vector3(), off = new THREE.Vector3()
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x5d6b3a, .9), sun = new THREE.DirectionalLight(0xfff4e0, 3)
  sun.castShadow = !low
  sun.shadow.autoUpdate = false
  sun.shadow.mapSize.set(4096, 4096)
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .4
  scene.add(hemi, sun, sun.target)

  // ---------- the land ----------
  await paint(.05)
  const base = '/cinematics/game-intro/map/'
  const [B, X] = await Promise.all([
    loadBoard('intro', (n, all) => onProgress(.05 + n / all * .2), { rect: S, base }),
    fetch(base + 'extras.json').then(r => { if (!r.ok) throw Error('extras.json: HTTP ' + r.status); return r.json() }),
  ])
  const { meta, N, places, ground0: natural, G, cv } = B
  useGamePlaces(S, places.game)
  const { kindAt, water, wet, waterY } = paintBoard(B, (x, z) => Math.max(0, -natural(x, z)))
  await paint(.35)
  const roads = buildRoads(scene, N, { natural, water, wet })
  roads.setQuality(low)
  const L = roads.L
  L.laneD = laneIndex(X.lanes).dist
  L.isWater = water
  await paint(.55)
  const height = (x, z) => L.height(x, z), pool = createChunkPool(), stream = createStream()
  const floorY = (x, z, q) => Math.min(height(x, z), roads.layer.floor.at(x, z, q))
  const terrain = createTerrain(scene, { rect: S, tex: { image: cv, ...G }, yAt: floorY, low, worker: pool, stream })
  const rings = ringsOf(N)
  buildLanes(scene, X.lanes, { height, asphalt: () => asphaltOn(L, rings) })
  buildWater(scene, B.wlev, meta.water, terrain.water.material, S)
  const waterLook = dressWater(terrain.water.material, S, (x, z) => { const lev = waterY(x, z); return natural(x, z) - lev > 2 ? 0 : lev - height(x, z) })
  await paint(.65)

  // ---------- what stands on it ----------
  const all = [...X.houses, ...X.garages], houses = buildHouses(scene, X.houses, height, X.garages)
  buildSigns(scene, X.signs, height)
  L.fields = X.fields
  buildBales(L, scene, { reach: Infinity })
  buildRocks(scene, X.rocks, height)
  const free = houseGrid([...all, ...X.clear]), notHouses = houseGrid(X.clear)
  const forest = createForest(scene, {
    yAt: height, rect: S, low, worker: pool, stream,
    plant: (ci, cj) => plantChunk(ci, cj, { kindAt, roadD: (x, z) => Math.min(L.roadD(x, z), L.laneD(x, z) + 1.8), water, houses: free, rect: S }),
  })
  // (the forest on the airport's plot outside Hindhår, standing: nature.js)
  const plot = { u0: -AIR.len / 2 - 10, u1: AIR.len / 2 + 10, v0: -82, v1: 22, local: runwayLocal, at: fromRunway }
  buildAirForest(Object.assign(Object.create(L), { haulD: () => 99, inField: () => false, keepOut: () => true, builtUp: () => false, nearSite: () => false, riverD: () => 99 }), scene, plot, [plotPoly(plot)])
  const yards = createYards(scene, { houses: X.houses, all, yAt: height, low, stream, free: (x, z) => L.roadD(x, z) > .6 && L.laneD(x, z) > .35 && notHouses.free(x, z, .5) && !water(x, z) })
  finish(yards.steps())
  const emit = buildParticles(scene)
  emit.setQuality(quality)
  const smoke = buildChimneySmoke(emit, houses.smokers)
  await paint(.8)
  // (the roads' markings stop at a roundabout's ring: kit.js. And whatever is drawn over something else by a polygon
  // offset, by its fixed part only: seen edge-on from far off, the slope part pulled a road climbing to a bridge many
  // units forwards, through the houses and trees in front of it)
  roads.group.traverse(o => { if (o.material?.polygonOffset) clipUnderLots(o.material) })
  updateLotClips()
  scene.traverse(o => { const m = o.material; if (o.isMesh && m?.polygonOffset && m.polygonOffsetFactor < 0) m.polygonOffsetFactor = 0 })

  // ---------- the winter night ----------
  const tex = name => new THREE.TextureLoader().load(import.meta.env.BASE_URL + name), moonMap = tex('moon.webp')
  moonMap.colorSpace = THREE.SRGBColorSpace
  const sky = buildSky(scene, renderer, { hemi, sun, bg, clouds: tex('clouds.webp'), deck: tex('clouds-deck.webp'), moonMap, quality })
  const aurora = buildAurora(AURORA.face), dome = scene.getObjectByName('sky'), painted = dome.getObjectByName('aurora')
  dome.add(aurora.mesh)
  const weather = createWeather(), tod = targetOf('night')
  weather.setMode('clear')
  spring.value = autumn.value = 0
  // (only the cars' lamps light up)
  const lamps = new Set([MAT.lamp, MAT.ledLamp, MAT.lampPark, MAT.ledLampPark, MAT.red, MAT.drl, MAT.fog])
  const lit = NIGHT_MATS.filter(([m]) => lamps.has(m))
  for (const m of [...windowMats, ...NIGHT_MATS.map(([m]) => m).filter(m => !lamps.has(m))]) m.emissiveIntensity = 0
  const winter = buildWinter(scene, { water: terrain.water, boats: [], quality, reduce: false, roads: true, renderer })
  winter.set(true, true)
  snowifyScene(scene)
  await paint(.9)

  let W = 1, H = 1, pxScale = 1
  function resize() {
    W = Math.max(1, container.clientWidth); H = Math.max(1, container.clientHeight)
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    pxScale = H / (2 * Math.tan(camera.fov * Math.PI / 360))
    emit.setScale(pxScale)
  }
  resize()
  if (!capture) addEventListener('resize', resize)

  // ---------- a frame ----------
  let last = performance.now(), clock = 0, night = 1, winterK = 1, waiting = 0, cine = null, noRender = false, res = 1, skyTime = 0
  const sph = new THREE.Spherical(), sunDir = new THREE.Vector3(), moonAt = new THREE.Vector3(), auroraWater = new THREE.Color(0x1fae7c)
  function look({ target: at, dist, phi, theta }) {
    target.set(...at)
    camera.position.setFromSpherical(sph.set(Math.max(2, dist), clamp(phi, .1, 1.51), theta)).add(target)
    camera.lookAt(target)
  }
  function frame(now) {
    if (!capture) requestAnimationFrame(frame)
    const t0 = performance.now(), elapsed = Math.max(0, (now - last) / 1000), dt = Math.min(.1, elapsed)
    last = now
    // (a capture takes its time: it builds all it can each frame)
    stream.begin(capture ? 1000 : MAP_MS)
    weather.update(dt, tod, 'winter', false)
    const view = cine?.(dt)
    if (view) look(view)
    const dist = off.subVectors(camera.position, target).length()
    camera.near = Math.max(NEAR, dist / 200); camera.far = dist * 6 + 9000
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const lights = sky.apply(tod, { far: camera.far, winter: winterK, weather, clock: AURORA.from + skyTime * AURORA.pace, aurora: AURORA.amount, auroraFace: AURORA.face, auroraLight: AURORA.light, at: target, eye: camera.position, lit })
    painted.visible = false
    aurora.set(AURORA.amount, AURORA.from + skyTime * AURORA.pace, moonAt.subVectors(sky.moon.position, sky.moon.target.position).normalize())
    const haze = Math.max(lights.twilight * .82, weather.cloud, weather.mist)
    scene.fog.near = dist * .81 + 330 * (1 - haze)
    scene.fog.far = dist * 1.42 + 4300 - 3440 * haze
    waterSun.value.copy(lights.disc)
    waterGlow.value.copy(lights.glow).multiplyScalar(5)
    waterSky.value.copy(scene.background).lerp(hemi.color, .5).multiplyScalar(hemi.intensity * .9)
    waterSky.value.lerp(auroraWater, AURORA.amount * AURORA.light * lights.night * .65)
    waterTime.value = clock
    waterLook.update(clock)
    night = lights.night
    sunDir.set(...lights.dir)
    if (sun.castShadow) {
      const s = clamp(dist * .75, 60, 650), sc = sun.shadow.camera
      if (Math.abs(sc.right - s) > s * .15 || sun.target.position.distanceTo(target) > s * .25) {
        sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.near = 10; sc.far = 3000
        sc.updateProjectionMatrix()
        snapShadow(target, sunDir, 2 * s / sun.shadow.mapSize.x, sun.target.position)
      }
      sun.shadow.needsUpdate = true
    } else sun.target.position.copy(target)
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 1200)
    emit.setLight(sky.tint)
    clock += dt
    winterK = winter.update(dt, camera, dist, pxScale, night, FLAKES)
    emit.update(dt, false)
    smoke(dt, camera.position, true)
    houses.updateDetails(camera.position)
    waiting = terrain.update(camera.position) + (+forest.update(target, dist, camera) || 0)
    yards.update(camera.position)
    if (noRender) return
    renderer.render(scene, camera)
    if (!capture && budget.frame(elapsed * 1000, performance.now() - t0) && budget.settings.res !== res) { res = budget.settings.res; renderer.setPixelRatio(pixelRatio()); resize() }
  }

  return {
    // the network its car drives on; the ground's height as drawn
    roadNet: N,
    groundAt: height,
    // the roads' surface as drawn near the points where near(x, z) holds (surface.js, a generator to step through: done,
    // it returns at(x, z, y), its height there under y)
    surface: near => surfaceSteps(roads.group, near),
    // its own objects in the scene; smoke and the like (particles.js puff)
    add: o => scene.add(o),
    puff: (x, y, z, o) => emit.puff(x, y, z, o),
    // fn(dt) returns the camera's view { target, dist, phi, theta } every frame
    cinematic(fn) { cine = fn },
    // the film's time (seconds), which the northern lights drift by: the same sky every time it is played
    setTime(f) { skyTime = f },
    // draw from now on: its shaders compiled first
    async start() {
      const view = cine?.(0)
      if (view) look(view)
      try { await renderer.compileAsync(scene, camera) } catch { /* compiled as they are first drawn */ }
      onProgress(1)
      last = performance.now()
      if (!capture) requestAnimationFrame(frame)
    },
    // a capture's frame, dt seconds after the last (draw: false updates without drawing); how much of the ground and the
    // trees round the camera is still to be built; the renderer, whose canvas it reads
    captureFrame(dt, draw = true) { noRender = !draw; frame(last + dt * 1000) },
    get waiting() { return waiting },
    renderer, scene, camera,
  }
}
