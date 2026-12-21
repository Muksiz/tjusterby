// Dedicated lazy-loaded 3D scene for the player's starting house & fenced backyard: a first-person place (fpplaces.js).
// Built when the player walks in and disposed of on the way out; the map is unloaded while it is on show (index.js).
// 1 unit = 1 metre. Owns its own scene, sunlit skylight shadow lighting, first-person walking/sitting
// controls, interactive multi-person backyard swing, sunlit hammock, sauna löyly steam, and aimless dog.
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
  swing: { prompt: 'Kliv av gungan', hint: '<b>Trädgårdsgunga</b> · W/S eller Mellanslag: ta fart · Håll musknappen nere: se dig omkring · E eller Esc: kliv av' },
  hammock: { prompt: 'Res dig ur hängmattan', hint: '<b>Hängmatta</b> · A/D: gunga försiktigt · Håll musknappen nere: se upp genom takfönstren · E eller Esc: res dig' },
}
const WALK_HINT = '<b>Håll musknappen nere</b> och dra för att se dig omkring · WASD: gå · Shift: spring · E: interagera · Esc: gå ut till Tjusterby'
const EXIT = '← Gå ut till Tjusterby'

// Build the complete player house & fenced backyard scene (called lazily behind the loading screen). The place's
// contract (fpplaces.js): { scene, fov, update, interact, standUp, sitting, hear, setQuality, setBudget, state, dispose }.
// onState: the HUD's { sitting, prompt, promptId, hint, exit }; onSound(name): a sound effect (main.js sfx)
export async function buildHomeWorld({ el, keys, renderer = null, quality = 'high', reduce = false, winter = false, progress = () => {}, onExit, onState, onSound }) {
  progress('Bygger huset och takfönstren…')
  await new Promise(r => requestAnimationFrame(r))

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x9bc4e8)
  scene.fog = new THREE.Fog(0xb9d6ec, 38, 108)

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

  // Radiant gradient sky dome (zenith -> sunlit horizon) so looking up through the big skylights feels expansive!
  const skyGeo = new THREE.SphereGeometry(92, 24, 16)
  const skyPos = skyGeo.attributes.position
  const skyCols = new Float32Array(skyPos.count * 3)
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyCols, 3))
  const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })
  const skyDome = new THREE.Mesh(skyGeo, skyMat)
  scene.add(skyDome)
  const zDay = new THREE.Color(0x4b8ad4), hDay = new THREE.Color(0xd2e7f7)
  const zEve = new THREE.Color(0x3a4d7c), hEve = new THREE.Color(0xf0a672)
  const zNight = new THREE.Color(0x091326), hNight = new THREE.Color(0x1f3152)
  const zCur = new THREE.Color(), hCur = new THREE.Color(), tmpC = new THREE.Color()
  function paintSky(night, twilight) {
    zCur.copy(zDay).lerp(zEve, clamp(twilight * 0.9, 0, 1)).lerp(zNight, clamp(night, 0, 1))
    hCur.copy(hDay).lerp(hEve, clamp(twilight * 0.95, 0, 1)).lerp(hNight, clamp(night, 0, 1))
    const colAttr = skyGeo.attributes.color
    for (let i = 0; i < skyPos.count; i++) {
      const t = clamp(skyPos.getY(i) / 80, 0, 1)
      tmpC.copy(hCur).lerp(zCur, Math.pow(t, 0.65))
      colAttr.setXYZ(i, tmpC.r, tmpC.g, tmpC.b)
    }
    colAttr.needsUpdate = true
  }
  paintSky(0, 0)

  // Warm sunlit sky + bounce hemisphere light
  const hemi = new THREE.HemisphereLight(0xd4eaff, 0x808e5c, 0.98)
  scene.add(hemi)

  // Dedicated directional sun angled to stream gloriously straight through the big tilted -X roof skylights!
  const sun = new THREE.DirectionalLight(0xfff1d2, 2.45)
  sun.position.set(-19, 23, 7)
  sun.target.position.set(0.5, 1.0, -2.0)
  sun.castShadow = true
  // (drawn when asked: every frame, or every second one on a tight frame budget; its size halves with the budget's too)
  sun.shadow.autoUpdate = false
  let shadowBase = quality === 'low' ? 1024 : 2048, shadowScale = 1, shadowEvery = 1, shadowFrame = 0
  const sizeShadow = () => {
    const n = shadowBase * shadowScale
    if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); sun.shadow.needsUpdate = true }
  }
  sizeShadow()
  sun.shadow.camera.left = -22
  sun.shadow.camera.right = 22
  sun.shadow.camera.top = 22
  sun.shadow.camera.bottom = -22
  sun.shadow.camera.near = 2
  sun.shadow.camera.far = 65
  sun.shadow.bias = -0.00045
  sun.shadow.normalBias = 0.02
  sun.shadow.radius = 2.4
  scene.add(sun, sun.target)

  // Subtle cozy interior accent lights (living skylight fill, Supra painting/bed accent, sauna/stove amber glow)
  const livingLight = new THREE.PointLight(0xffe7be, 2.4, 13, 1.4)
  livingLight.position.set(0.2, 3.4, 1.4)
  const bedLight = new THREE.PointLight(0xffe1ae, 2.6, 8.5, 1.5)
  bedLight.position.set(HOME_LAYOUT.painting.x, 2.75, HOME_LAYOUT.painting.z + 1.1)
  const saunaLight = new THREE.PointLight(0xffa752, 2.2, 7.5, 1.5)
  saunaLight.position.set(-2.9, 1.65, -4.5)
  const stoveLight = new THREE.PointLight(0xff8c38, 1.8, 6.5, 1.6)
  stoveLight.position.set(3.25, 0.95, 0.35)
  scene.add(livingLight, bedLight, saunaLight, stoveLight)

  const arch = buildHomeArchitecture()
  scene.add(arch.group)

  progress('Möblerar stugan och hänger upp Supran…')
  await new Promise(r => requestAnimationFrame(r))
  const interior = buildHomeInterior()
  scene.add(interior.group)

  progress('Planterar trädgården och släpper ut hunden…')
  await new Promise(r => requestAnimationFrame(r))
  const backyard = buildHomeBackyard(winter ? 1 : 0)
  scene.add(backyard.group)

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
  let lastNight = -1, lastTwil = -1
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
  const daySky = new THREE.Color(0x9bc4e8), eveSky = new THREE.Color(0xdc9368), nightSky = new THREE.Color(0x162238)
  const curSky = new THREE.Color()

  // Mouse look (supports both click-and-drag and pointer lock while holding mouse button, identical to firstperson.js)
  const onDown = e => {
    if (e.button !== 0) return
    drag = { x: e.clientX, y: e.clientY }
    if (document.pointerLockElement !== el) {
      try { el.requestPointerLock?.()?.catch?.(() => {}) } catch { /* fallback to drag */ }
    }
  }
  const onUp = () => {
    drag = null
    if (document.pointerLockElement === el) {
      try { document.exitPointerLock?.() } catch { /* ignore */ }
    }
  }
  const onMove = e => {
    let dx = 0, dy = 0
    if (document.pointerLockElement === el) {
      dx = e.movementX || 0; dy = e.movementY || 0
    } else if (drag) {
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

  function update(clock, dt, camera, { night = 0, twilight = 0, winterK = 0 } = {}) {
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

    stepDog(dog, dt, env.solids, me)
    backyard.dog.pose(dog)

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
    if (shadowFrame++ % shadowEvery === 0) sun.shadow.needsUpdate = true

    // 3. Natural daylight, radiant sky dome, golden skylight sunbeams, cozy night lighting & weather feel
    curSky.copy(daySky).lerp(eveSky, clamp(twilight * 0.85, 0, 1)).lerp(nightSky, clamp(night, 0, 1))
    scene.background.copy(curSky)
    scene.fog.color.copy(curSky)
    if (Math.abs(night - lastNight) > 0.004 || Math.abs(twilight - lastTwil) > 0.004) {
      lastNight = night; lastTwil = twilight
      paintSky(night, twilight)
    }

    const sunStrength = clamp(1 - night * 0.92, 0.08, 1)
    sun.intensity = 2.45 * sunStrength
    sun.color.setHex(twilight > 0.35 ? 0xffc688 : night > 0.6 ? 0x89a8d8 : 0xfff2d6)
    hemi.intensity = 0.32 + 0.72 * sunStrength
    scene.environmentIntensity = 0.25 + 0.45 * sunStrength
    arch.beamMat.opacity = reduce ? 0 : (0.14 * sunStrength * (1 - winterK * 0.25))
    arch.sunbeams.visible = arch.beamMat.opacity > 0.01
    arch.glowMat.emissiveIntensity = 0.55 + night * 1.4
    arch.update(clock, sunStrength, reduce)

    const lampBoost = 0.7 + night * 1.35
    livingLight.intensity = 1.9 * lampBoost
    bedLight.intensity = 2.2 * lampBoost
    saunaLight.intensity = 2.1 + Math.sin(clock * 3.1) * 0.15
    stoveLight.intensity = 1.55 + Math.sin(clock * 10.5) * 0.28 + Math.sin(clock * 17.3) * 0.14

    interior.update(clock, dt, night)
    backyard.update(clock, night, twilight, winterK, reduce)
    pushState(false)
  }

  function dispose() {
    el.removeEventListener('pointerdown', onDown)
    removeEventListener('pointerup', onUp)
    removeEventListener('pointermove', onMove)
    removeEventListener('keydown', onSpaceDown)
    removeEventListener('keyup', onSpaceUp)
    removeEventListener('blur', onBlur)
    if (document.pointerLockElement === el) {
      try { document.exitPointerLock?.() } catch { /* ignore */ }
    }
    arch.dispose()
    interior.dispose()
    backyard.dispose()
    skyGeo.dispose(); skyMat.dispose()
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
    setQuality(q) { shadowBase = q === 'low' ? 1024 : 2048; sizeShadow() },
    setBudget(b) { shadowEvery = b.shadowEvery; shadowScale = b.shadowSize < 4096 ? 0.5 : 1; sizeShadow() },
    interact,
    standUp,
    get sitting() { return sitting },
    state: () => ({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, sitting, dog: { x: dog.x, z: dog.z, mode: dog.mode }, swingAngle: swing.angle }),
    dispose,
  }
}
