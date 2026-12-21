// Dedicated lazy-loaded 3D scene for the player's starting house & fenced backyard: a first-person place (fpplaces.js).
// Built when the player walks in and disposed of on the way out; the map is unloaded while it is on show (index.js).
// 1 unit = 1 metre. Owns its own scene, sunlit skylight shadow lighting, first-person walking/sitting
// controls, interactive multi-person backyard swing, sunlit hammock, sauna löyly steam, and the dog’s daily routine.
import { cameraPosition, positionWorld, vec2, uniform, renderGroup, fog, smoothstep, step, min, max } from 'three/tsl'
import { buildSurroundings } from '../assets/home/surroundings.js'
import { buildSky } from './sky.js'
import { PLAYER_HOME } from './playerhome.js'
import { homeClimate } from './homeclimate.js'
import * as THREE from 'three/webgpu'
import {
  HOME_LAYOUT, HOME_SPAWN, HOME_WALKER, createHomeEnv, nearestHomeInteractable,
  stepHomeWalk, createSwingState, stepSwing, createHammockState, stepHammock,
  createDogState, stepDog,
} from './homeplan.js'
import { buildHomeArchitecture } from '../assets/home/architecture.js'
import { buildHomeInterior } from '../assets/home/interior.js'
import { buildHomeBackyard } from '../assets/home/backyard.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const LOOK = 0.0024
const PITCH_MAX = 1.48
export const HOME_FOV = 66
// what the HUD says (main.js placeUI): seated, and on foot
const SEATED = {
  swing: { prompt: 'Kliv av gungan', hint: '<b>Trädgårdsgunga</b> · W/S eller Mellanslag: ta fart · Musen: se dig omkring · E: kliv av · Esc: släpp musen, Esc igen: kliv av' },
  hammock: { prompt: 'Res dig ur hängmattan', hint: '<b>Hängmatta</b> · A/D: gunga försiktigt · Musen: se upp genom takfönstren · E: res dig · Esc: släpp musen, Esc igen: res dig' },
}
const WALK_HINT = '<b>Musen</b>: se dig omkring · WASD: gå · Shift: spring · E: interagera · Esc: släpp musen, Esc igen: gå ut till Tjusterby'
const EXIT = '← Gå ut till Tjusterby'

// Build the complete player house & fenced backyard scene (called lazily behind the loading screen). The place's
// contract (fpplaces.js): { scene, fov, update, interact, standUp, sitting, hear, setQuality, setBudget, state, dispose }.
// onState: the HUD's { sitting, prompt, promptId, hint, exit }; onSound(name): a sound effect (main.js sfx)
export async function buildHomeWorld({ el, keys, lock = null, renderer = null, skyMaps = null, surroundings = null, quality = 'high', reduce = false, winter = false, progress = () => {}, onExit, onState, onSound }) {
  progress('Bygger huset och takfönstren…')
  await new Promise(r => requestAnimationFrame(r))

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x9bc4e8)
  scene.fog = new THREE.Fog(0xb9d6ec, 55, 144)
  // Clip the line of sight against the floor plan. Only the part in outdoor air
  // gathers mist, even when looking through an open door from across the room.
  const range = uniform(new THREE.Vector2()).setGroup(renderGroup)
  const tint = uniform(scene.fog.color).setGroup(renderGroup)
  const half = vec2(HOME_LAYOUT.house.x1, HOME_LAYOUT.house.z1)
  const ray = positionWorld.sub(cameraPosition)
  const delta = ray.xz.abs().max(.00001).mul(step(0, ray.xz).mul(2).sub(1))
  const a = half.negate().sub(cameraPosition.xz).div(delta)
  const b = half.sub(cameraPosition.xz).div(delta)
  const enter = min(a, b), exit = max(a, b)
  const indoors = min(1, min(exit.x, exit.y)).sub(max(0, max(enter.x, enter.y))).max(0)
  scene.fogNode = fog(tint, smoothstep(range.x, range.y, ray.length().mul(indoors.oneMinus())))

  // Soft warm PMREM environment map so brass, chrome, glass, copper & the Supra oil painting gleam richly!
  let envRT = null
  if (renderer) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer)
      const envScene = new THREE.Scene()
      envScene.background = new THREE.Color(0xc8dff2)
      const envHemi = new THREE.HemisphereLight(0xfff4dd, 0x6f8454, 1.4)
      const envFloor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xb68a58 }))
      envFloor.position.y = -2
      envScene.add(envHemi, envFloor)
      envRT = pmrem.fromScene(envScene, 0.04)
      scene.environment = envRT.texture
      scene.environmentIntensity = 0.65
      envFloor.geometry.dispose(); envFloor.material.dispose(); pmrem.dispose()
    } catch { /* fallback without PMREM */ }
  }

  const climate = {}
  const frost = new THREE.Color(0xe0ebff)
  const ground = new THREE.Color(0xab855e)
  // Warm sunlit sky + bounce hemisphere light
  const hemi = new THREE.HemisphereLight(0xd4eaff, 0x808e5c, 0.98)
  scene.add(hemi)

  // One shadow map covers the house and fenced yard.
  const sun = new THREE.DirectionalLight(0xfff1d2, 2.45)
  sun.target.position.set(0, 1.5, -3.5)
  sun.castShadow = true
  // (drawn when asked: every frame, or every second one on a tight frame budget; its size halves with the budget's too)
  sun.shadow.autoUpdate = false
  let shadowBase = quality === 'low' ? 1024 : 2048, shadowScale = 1, shadowEvery = 1, shadowFrame = 0
  const sizeShadow = () => {
    const n = shadowBase * shadowScale
    if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); sun.shadow.needsUpdate = true }
  }
  sizeShadow()
  sun.shadow.camera.left = -20
  sun.shadow.camera.right = 20
  sun.shadow.camera.top = 20
  sun.shadow.camera.bottom = -20
  sun.shadow.camera.near = 2
  sun.shadow.camera.far = 65
  sun.shadow.bias = -0.00045
  sun.shadow.normalBias = 0.02
  sun.shadow.radius = 2.4
  scene.add(sun, sun.target)

  // Reuse the board's decoded images with independent GPU lifetimes. Rotate the
  // sky into the same local frame as the rooms and the shadow-casting light.
  const clouds = skyMaps?.clouds.clone() ?? new THREE.Texture()
  const deck = skyMaps?.deck.clone() ?? new THREE.Texture()
  const moonMap = skyMaps?.moonMap.clone() ?? new THREE.Texture()
  const sky = buildSky(scene, renderer, { hemi, sun, bg: scene.background, quality, clouds, deck, moonMap })
  sky.dome.rotation.y = sky.stars.rotation.y = -PLAYER_HOME.house.a
  const skyState = { eye: null, at: sun.target.position, far: 160, weather: climate, lit: [] }
  const toHouse = new THREE.Matrix4().makeRotationY(-PLAYER_HOME.house.a)

  // Subtle cozy interior accent lights (living skylight fill, Supra painting/bed accent, sauna/stove amber glow)
  const livingLight = new THREE.PointLight(0xffe7be, 2.4, 13, 1.4)
  livingLight.position.set(-2.12, 2.26, 1.48)
  const bedLight = new THREE.PointLight(0xffe1ae, 2.6, 8.5, 1.5)
  bedLight.position.set(HOME_LAYOUT.painting.x, 2.75, HOME_LAYOUT.painting.z + 1.1)
  const saunaLight = new THREE.PointLight(0xffa752, 2.2, 7.5, 1.5)
  saunaLight.position.set(-2.9, 1.65, -4.5)
  const stoveLight = new THREE.PointLight(0xff8c38, 1.8, 6.5, 1.6)
  stoveLight.position.set(3.25, 0.95, 0.35)
  const patio = new THREE.PointLight(0xffb565, 0, 5, 1.6)
  patio.position.set(0, 2.2, -8.1)
  scene.add(livingLight, bedLight, saunaLight, stoveLight, patio)

  const arch = buildHomeArchitecture()
  scene.add(arch.group)

  progress('Möblerar stugan och hänger upp Supran…')
  await new Promise(r => requestAnimationFrame(r))
  const interior = buildHomeInterior()
  scene.add(interior.group)

  progress('Planterar trädgården och släpper ut hunden…')
  await new Promise(r => requestAnimationFrame(r))
  const backyard = buildHomeBackyard(winter ? 1 : 0, reduce)
  scene.add(backyard.group)

  const view = surroundings ? buildSurroundings(surroundings, quality === 'low') : null
  if (view) scene.add(view.group)

  // Pure simulation state
  const env = createHomeEnv()
  const me = { ...HOME_SPAWN }
  const swing = createSwingState()
  const hammock = createHammockState()
  const dog = createDogState()
  let sitting = null // null | 'swing' | 'hammock'
  let savedPos = null
  let exiting = false
  let lastHintKey = ''
  let drag = null
  let spaceHeld = false

  const onSpaceDown = e => { if (e.code === 'Space') spaceHeld = true }
  const onSpaceUp = e => { if (e.code === 'Space') spaceHeld = false }
  const onBlur = () => { drag = null; spaceHeld = false }
  addEventListener('keydown', onSpaceDown)
  addEventListener('keyup', onSpaceUp)
  addEventListener('blur', onBlur)

  const euler = new THREE.Euler(0, 0, 0, 'YXZ')
  const walkInput = { f: 0, s: 0, run: false, pump: false }
  // Mouse look: the mouse captured (lock: mouselock.js, wanted by index.js for as long as the place is on show), or a
  // drag where it is not (a touch screen, or before the click that captures it)
  const captured = () => !!lock?.locked
  const onDown = e => {
    if (e.button !== 0 || captured()) return
    drag = { x: e.clientX, y: e.clientY }
  }
  const onUp = () => { drag = null }
  const onMove = e => {
    let dx = 0, dy = 0
    if (captured()) {
      dx = e.movementX || 0; dy = e.movementY || 0
    } else if (drag && e.buttons) {
      dx = e.clientX - drag.x; dy = e.clientY - drag.y
      drag.x = e.clientX; drag.y = e.clientY
    } else return
    me.yaw -= dx * LOOK
    me.pitch = clamp(me.pitch - dy * LOOK, -PITCH_MAX, PITCH_MAX)
  }
  el.addEventListener('pointerdown', onDown)
  addEventListener('pointerup', onUp)
  addEventListener('pointermove', onMove)

  function standUp() {
    if (!sitting) return false
    if (sitting === 'swing') swing.seated = false
    if (sitting === 'hammock') hammock.seated = false
    sitting = null
    if (savedPos) { me.x = savedPos.x; me.z = savedPos.z; me.y = env.floorAt(me.x, me.z); savedPos = null }
    pushState(true)
    return true
  }

  function interact() {
    if (exiting) return false
    if (sitting) return standUp()
    const near = nearestHomeInteractable(me.x, me.z)
    if (!near) return false
    if (near.id === 'swing') {
      savedPos = { x: me.x, z: me.z }
      sitting = 'swing'
      swing.seated = true
      swing.vel = 0.55 // friendly initial push!
      // Face out from the swing bench toward the lush garden & house
      me.yaw = Math.atan2(-Math.sin(HOME_LAYOUT.swing.ry), -Math.cos(HOME_LAYOUT.swing.ry))
      me.pitch = -0.06
      pushState(true)
      return true
    }
    if (near.id === 'hammock') {
      savedPos = { x: me.x, z: me.z }
      sitting = 'hammock'
      hammock.seated = true
      hammock.vel = 0.25
      // Gaze peacefully up through the big sunlit roof skylights!
      me.yaw = HOME_LAYOUT.hammock.ry + 0.8
      me.pitch = 0.55
      pushState(true)
      return true
    }
    if (near.id === 'sauna') {
      interior.triggerLoyly()
      onSound?.('loyly')
      return true
    }
    if (near.id === 'exit') {
      exiting = true
      onExit?.()
      return true
    }
    return false
  }

  function pushState(force = false) {
    const near = sitting ? null : nearestHomeInteractable(me.x, me.z)
    const key = `${sitting ?? ''}|${near?.id ?? ''}`
    if (!force && key === lastHintKey) return
    lastHintKey = key
    onState?.({
      sitting,
      prompt: sitting ? SEATED[sitting].prompt : near ? near.label : null,
      promptId: sitting ? 'stand' : near ? near.id : null,
      hint: sitting ? SEATED[sitting].hint : WALK_HINT,
      exit: EXIT,
    })
  }

  function update(clock, dt, camera, conditions = {}) {
    const { night, winter, direct, fill, lamps, cloud, flash, mist, x, y, z } = homeClimate(climate, conditions, reduce)
    // 1. Read physical keyboard inputs (same keys helper as main world: keys.held is a Set of action names)
    const k = keys.held
    walkInput.f = (k.has('fwd') ? 1 : 0) - (k.has('back') ? 1 : 0)
    walkInput.s = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0)
    walkInput.run = !!keys.fast
    walkInput.pump = spaceHeld

    // 2. Step walking / sitting / swing / hammock / roaming dog
    const swPose = stepSwing(swing, walkInput, dt, clock)
    backyard.swing.pivot.rotation.x = -swPose.angle

    const hmPose = stepHammock(hammock, walkInput, dt, clock)
    interior.hammock.swing.rotation.x = hmPose.angle

    stepDog(dog, dt, env.solids, me, Math.random, night)
    backyard.dog.pose(dog, winter)

    if (sitting === 'swing') {
      camera.position.set(swPose.eye.x, swPose.eye.y, swPose.eye.z)
    } else if (sitting === 'hammock') {
      camera.position.set(hmPose.eye.x, hmPose.eye.y, hmPose.eye.z)
    } else {
      const hitExit = stepHomeWalk(me, walkInput, dt, env)
      camera.position.set(me.x, me.y + HOME_WALKER.eye, me.z)
      if (hitExit && !exiting) {
        exiting = true
        onExit?.()
      }
    }

    euler.set(me.pitch, me.yaw, sitting === 'hammock' ? hmPose.angle * 0.35 : 0, 'YXZ')
    camera.quaternion.setFromEuler(euler)
    camera.near = 0.06
    camera.far = 160
    camera.updateProjectionMatrix()
    if (shadowFrame++ % shadowEvery === 0 && (direct > 0 || flash > 0)) sun.shadow.needsUpdate = true

    skyState.eye = camera.position
    skyState.clock = reduce ? 0 : clock
    skyState.winter = winter
    skyState.autumn = climate.autumn
    skyState.spring = climate.spring
    skyState.lapse = conditions.lapse
    skyState.blood = conditions.rare?.blood
    skyState.aurora = conditions.rare?.aurora
    skyState.meteors = conditions.rare?.meteors
    sky.apply(conditions.tod ?? .34, skyState)
    // The map lowers its sun disc to keep it in the aerial view. Here the disc
    // seen through the glass must line up with the actual light through the pane.
    if (conditions.sun) sky.disc.fromArray(conditions.sun)
    sky.moon.position.sub(sky.moon.target.position).applyMatrix4(toHouse).add(sky.moon.target.position)
    sun.position.set(x, y, z).multiplyScalar(32).add(sun.target.position)
    sun.intensity = (quality === 'low' ? 1.05 : 2.8) * direct + flash * 1.5
    hemi.groundColor.lerp(ground, .52 * (1 - night)).lerp(frost, winter * .62 * (1 - night))
    hemi.intensity = .22 + .83 * fill + flash * 2
    scene.environmentIntensity = .1 + .32 * fill
    scene.fog.near = (55 - cloud * 28) * (1 - mist) + 2 * mist
    scene.fog.far = (144 - cloud * 47) * (1 - mist) + 26 * mist
    range.value.set(scene.fog.near, scene.fog.far)
    view?.update(climate)
    arch.glowMat.emissiveIntensity = .15 + lamps * 1.45
    arch.update(clock, climate, reduce)
    livingLight.intensity = .48 + lamps * 3.6
    bedLight.intensity = .6 + lamps * 2.8
    patio.intensity = lamps * lamps * 5
    saunaLight.intensity = reduce ? 2.1 : 2.1 + Math.sin(clock * 3.1) * 0.15
    stoveLight.intensity = reduce ? 1.55 : 1.55 + Math.sin(clock * 10.5) * 0.28 + Math.sin(clock * 17.3) * 0.14

    interior.update(reduce ? 0 : clock, dt, lamps)
    backyard.update(clock, climate)
    pushState(false)
  }

  function dispose() {
    el.removeEventListener('pointerdown', onDown)
    removeEventListener('pointerup', onUp)
    removeEventListener('pointermove', onMove)
    removeEventListener('keydown', onSpaceDown)
    removeEventListener('keyup', onSpaceUp)
    removeEventListener('blur', onBlur)
    arch.dispose()
    interior.dispose()
    backyard.dispose()
    view?.dispose()
    sky.disposeTextures()
    clouds.dispose(); deck.dispose(); moonMap.dispose()
    envRT?.dispose()
    const geos = new Set(), mats = new Set()
    scene.traverse(o => {
      if (o.geometry) geos.add(o.geometry)
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) mats.add(m)
    })
    for (const g of geos) g.dispose()
    for (const m of mats) {
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose()
      m.dispose()
    }
    sun.shadow?.map?.dispose?.()
    scene.clear()
  }

  // what is heard (index.js hear, for main.js ambient): the garden's sounds, muffled indoors
  const scape = { sea: 0, leaves: 0, crickets: 0, road: 0, dc: 0, gulls: 0, birds: 0, owls: 0, pan: 0, night: 0, winter: 0, rain: 0, thunder: 0, autumn: 0 }
  function hear(eye, { night = 0, winter: w = 0, weather = null, autumn = 0 } = {}) {
    const inside = Math.abs(eye.x) < 4.9 && Math.abs(eye.z) < 5.9, k = inside ? 0.35 : 1
    scape.leaves = 0.4 * k; scape.crickets = 0.45 * k; scape.road = 0.04 * k
    scape.birds = 0.65 * k; scape.owls = 0.35 * k
    scape.night = night; scape.winter = w; scape.autumn = autumn
    scape.rain = (weather?.rain ?? 0) * k; scape.thunder = (weather?.thunder ?? 0) * (inside ? 0.6 : 1)
    return scape
  }

  pushState(true)
  return {
    scene,
    fov: HOME_FOV,
    update,
    hear,
    // (the quality's shadow map size, and the frame budget's steps: budget.js settings)
    setQuality(q) { quality = q; sky.setQuality(q); shadowBase = q === 'low' ? 1024 : 2048; sizeShadow() },
    setBudget(b) { shadowEvery = b.shadowEvery; shadowScale = b.shadowSize < 4096 ? 0.5 : 1; sizeShadow() },
    interact,
    standUp,
    get sitting() { return sitting },
    state: () => ({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, sitting, dog: { x: dog.x, z: dog.z, mode: dog.mode }, swingAngle: swing.angle }),
    dispose,
  }
}
