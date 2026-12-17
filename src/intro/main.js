// Standalone playable intro sequence for Tjusterby Tycoon (served at /intro.html, separate from the main game).
// Starts with the trailer cinematic title cards ("Gupi Games Presents" -> "Tjusterby Tycoon"), wakes the player in
// first person in a dark, snowy Finnish forest during a howling blizzard with an empty "Whack Daniel's" bottle and BMW
// car keys at their feet, leads them by sound to the BMW M5 with its car thief alarm sounding, and lets them drive off
// along the snowy forest road onto the "Borgå 70 km" highway ramp as the snowstorm clears into a morning rose sky.
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/rubik/600.css'
import '@fontsource/rubik/700.css'
import * as THREE from 'three/webgpu'
import { createWorldRenderer } from '../world/material.js'
import { MAT } from '../world/kit.js'
import { playerCar, poseM5 } from '../assets/vehicles/m5.js'
import { createCockpit } from '../assets/vehicles/cockpit.js'
import { headlights } from '../assets/vehicles/lights.js'
import { driveKey, driveKeyUp, driveKeyClear } from '../world/m5drive.js'
import { createWalker, walkStep, createCar, driveStep, createChase, chaseStep } from '../world/walk.js'
import { createIntroLayout, MILESTONES } from './layout.js'
import { createIntroState, stepIntroState, interactIntro, titleFrame, wakePose, aimTarget, alarmPulse, WAKEUP_DUR } from './state.js'
import { buildWhiskeyBottle, buildCarKeys, buildRoadSigns, buildForestProps } from './props.js'
import { buildIntroTerrain } from './terrain.js'
import { buildIntroSky, buildIntroSnow } from './atmosphere.js'
import { createIntroAudio } from './audio.js'

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const CAR_SIZE = .9
const LOOK = .0023
const PITCH = 1.42
const FOV = { walk: 64, cockpit: 72, chase: 58 }

// Additive amber glow sprite texture for the parked BMW's flashing car-thief alarm hazard lights
function hazardGlowTex() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 64
  const g = cv.getContext('2d')
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  gr.addColorStop(0, 'rgba(255, 215, 110, 1)')
  gr.addColorStop(.25, 'rgba(255, 136, 16, .88)')
  gr.addColorStop(1, 'rgba(255, 90, 0, 0)')
  g.fillStyle = gr
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(cv)
}

// Attach 4 hazard indicator sprites + 2 lightweight amber point lights + 2 real non-shadow SpotLights to the M5
function attachCarIntroLights(carModel) {
  const glowTex = hazardGlowTex()
  const hazardMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffa020,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const corners = [
    [2.56, .74, -.82], [2.56, .74, .82],
    [-2.56, .92, -.85], [-2.56, .92, .85],
  ]
  const sprites = corners.map(([x, y, z]) => {
    const s = new THREE.Sprite(hazardMat)
    s.position.set(x, y, z)
    s.scale.set(1.15, 1.15, 1)
    s.visible = false
    carModel.add(s)
    return s
  })

  // Amber hazard flash point lights (castShadow = false for speed; illuminates nearby swirling snow & spruces!)
  const frontAlarmLight = new THREE.PointLight(0xff8414, 0, 26, 1.6)
  frontAlarmLight.position.set(2.8, .9, 0)
  const rearAlarmLight = new THREE.PointLight(0xff7210, 0, 22, 1.6)
  rearAlarmLight.position.set(-2.8, 1.0, 0)
  carModel.add(frontAlarmLight, rearAlarmLight)

  // Real 3D headlight SpotLights (no shadow map: lights up snowy spruce trees, Borgå 70 km signs & granite cliffs!)
  const spots = []
  for (const sz of [-.72, .72]) {
    const sp = new THREE.SpotLight(0xf6f9ff, 0, 130, .58, .55, 1.3)
    sp.position.set(2.45, .74, sz)
    sp.target.position.set(34, -.6, sz * 1.6)
    carModel.add(sp, sp.target)
    spots.push(sp)
  }

  return { hazardMat, sprites, alarmLights: [frontAlarmLight, rearAlarmLight], spots }
}

async function start() {
  const Q = new URLSearchParams(location.search)
  const skipTitles = Q.has('skipTitles')
  const forceWebGL = Q.has('webgl')
  const reduce = matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

  // Ensure fonts match trailer cinematic lettering (Inter 500) and highway signs (Rubik)
  await Promise.all([
    document.fonts.load('500 48px Inter'),
    document.fonts.load('600 48px Inter'),
    document.fonts.load('600 48px Rubik'),
    document.fonts.load('700 48px Rubik'),
  ]).catch(() => {})

  const elCanvasWrap = document.getElementById('stage')
  const elTitleScreen = document.getElementById('title-screen')
  const elTitleText = document.getElementById('title-text')
  const elFadeVeil = document.getElementById('fade-veil')
  const elReticle = document.getElementById('reticle')
  const elPrompt = document.getElementById('prompt')
  const elHint = document.getElementById('controls-hint')
  const elEndScreen = document.getElementById('end-screen')
  const elReplay = document.getElementById('replay-btn')
  const elMute = document.getElementById('mute-btn')

  // WebGPU renderer with automatic WebGL 2 fallback (identical to main game!)
  const { renderer } = await createWorldRenderer({ antialias: true, forceWebGL })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.setSize(window.innerWidth, window.innerHeight)
  elCanvasWrap.appendChild(renderer.domElement)
  const canvas = renderer.domElement

  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x070d1b, .058)

  const camera = new THREE.PerspectiveCamera(FOV.walk, window.innerWidth / window.innerHeight, .08, 2800)
  scene.add(camera)

  // Lights
  const hemi = new THREE.HemisphereLight(0x28385c, 0x182032, .25)
  const sun = new THREE.DirectionalLight(0x7c92c4, .22)
  scene.add(hemi, sun, sun.target)

  // Build intro world
  const layout = createIntroLayout()
  const terrain = buildIntroTerrain(layout)
  scene.add(terrain)
  scene.add(buildForestProps(layout))
  scene.add(buildRoadSigns(layout.signs))

  // Empty "Whack Daniel's" bottle & BMW car keys lying in the snow at the player's feet
  const bottleMesh = buildWhiskeyBottle()
  bottleMesh.position.set(layout.bottle.x, layout.bottle.y, layout.bottle.z)
  bottleMesh.rotation.y = layout.bottle.rotY
  bottleMesh.matrixAutoUpdate = false
  bottleMesh.updateMatrix()
  scene.add(bottleMesh)

  const keysMesh = buildCarKeys()
  keysMesh.position.set(layout.keys.x, layout.keys.y, layout.keys.z)
  keysMesh.rotation.y = layout.keys.rotY
  scene.add(keysMesh)

  // Parked BMW M5 on the snowy shoulder of the forest road (reusing src/assets/vehicles/m5.js + cockpit.js!)
  const carModel = playerCar()
  carModel.scale.setScalar(CAR_SIZE)
  const interior = createCockpit()
  interior.group.visible = false
  interior.screen.visible = false
  carModel.add(interior.group)
  const carLights = attachCarIntroLights(carModel)
  scene.add(carModel)

  // Sky dome (night -> morning rose sky) & wind-driven blizzard snowfall
  const sky = buildIntroSky()
  scene.add(sky.group)
  const snow = buildIntroSnow(reduce ? 2500 : 10000)
  scene.add(snow.mesh)

  // Audio
  const audio = createIntroAudio()
  let muted = false
  elMute.addEventListener('click', e => {
    e.stopPropagation()
    audio.unlock()
    muted = !muted
    audio.setMuted(muted)
    elMute.textContent = muted ? 'Ljud av' : 'Ljud på'
  })

  // Pre-compile WebGPU / WebGL 2 pipelines before starting animation
  await renderer.compileAsync?.(scene, camera)?.catch(() => {})

  // ---------- Game state & physics entities ----------
  let state, walker, car, chase, cockpitView, walkedDist, lastPrompt, lastHint, lastTitle, lastTitleOp
  const env = {
    solids: layout.solids,
    surface: layout.surface,
    water: null,
    bounds: layout.bounds,
    vehicles: null,
    parkedCar: null,
    wet: 0,
    winter: .85,
  }
  const parkedBox = { x: 0, y: 0, z: 0, hx: 1, hz: 0, half: 2.3, hw: .95, vx: 0, vz: 0, mass: 1.5, kind: 'car', ref: null }

  function resetIntro(skip = false) {
    state = createIntroState({ skipTitles: skip })
    walker = createWalker(layout.wake.x, layout.wake.z, layout.wake.y, layout.wake.yaw, -.45)
    car = createCar(layout.car.x, layout.car.z, layout.car.y, layout.car.h)
    car.winter = .85
    chase = createChase()
    cockpitView = true
    walkedDist = 0
    lastPrompt = lastHint = lastTitle = ''
    lastTitleOp = -1

    keysMesh.visible = true
    interior.group.visible = false
    interior.screen.visible = false
    carModel.userData.exterior.visible = true
    carModel.position.set(car.x, car.y, car.z)
    carModel.rotation.set(0, car.h, 0)
    carModel.updateMatrixWorld(true)

    elEndScreen.hidden = true
    elTitleScreen.hidden = skip
    elTitleText.textContent = ''
    elTitleText.style.opacity = '0'
    elFadeVeil.style.opacity = '1'
    elFadeVeil.hidden = false
    elReticle.hidden = true
    elPrompt.textContent = ''
    elPrompt.hidden = true
  }

  resetIntro(skipTitles)
  elReplay.addEventListener('click', () => {
    audio.unlock()
    resetIntro(false)
  })

  // ---------- Input handling (NO map view; pointer lock + drag fallback + WASD + E + C) ----------
  const held = new Set()
  const locked = () => document.pointerLockElement === canvas
  let drag = null

  function unlockAudioOnce() {
    audio.unlock()
  }

  function applyLook(dx, dy) {
    if (state.phase === 'titles' || state.phase === 'wakeup' || state.phase === 'done') return
    if (!state.inCar) {
      walker.yaw -= dx * LOOK
      walker.pitch = clamp(walker.pitch - dy * LOOK, -PITCH, PITCH)
    } else {
      chase.orbit -= dx * LOOK
      if (cockpitView) chase.orbit = clamp(chase.orbit, -1.25, 1.25)
      chase.tilt = clamp(chase.tilt + dy * LOOK, -.2, .75)
    }
  }

  canvas.addEventListener('pointerdown', e => {
    unlockAudioOnce()
    if (state.phase === 'titles' || state.phase === 'done') return
    drag = { x: e.clientX, y: e.clientY }
    if (e.pointerType === 'mouse' && !locked()) {
      try { canvas.requestPointerLock?.()?.catch?.(() => {}) } catch { /* drag fallback */ }
    }
  })
  addEventListener('pointermove', e => {
    if (locked()) applyLook(e.movementX, e.movementY)
    else if (drag && e.buttons) {
      applyLook(e.clientX - drag.x, e.clientY - drag.y)
      drag.x = e.clientX; drag.y = e.clientY
    }
  })
  addEventListener('pointerup', () => { drag = null })
  addEventListener('pointercancel', () => { drag = null })

  function setCockpit(inside) {
    cockpitView = inside
    interior.group.visible = inside
    carModel.userData.exterior.visible = !inside
    chase.orbit = chase.tilt = 0
    chase.fresh = true
  }

  function triggerEvents(events) {
    for (const ev of events) {
      if (ev === 'keys_picked') {
        keysMesh.visible = false
        audio.playKeysPickup()
      } else if (ev === 'entered_car') {
        audio.playEnterCar()
        setCockpit(true)
        interior.screen.visible = false
        // Shut off hazard lights immediately when alarm stops
        carLights.hazardMat.opacity = 0
        for (const s of carLights.sprites) s.visible = false
        for (const l of carLights.alarmLights) l.intensity = 0
      } else if (ev === 'engine_crank') {
        audio.playEngineCrank()
        interior.screen.visible = true
      } else if (ev === 'intro_done') {
        if (locked()) document.exitPointerLock?.()
        elEndScreen.hidden = false
      }
    }
  }

  addEventListener('keydown', e => {
    unlockAudioOnce()
    if (e.ctrlKey || e.metaKey || e.altKey) return
    held.add(e.code)
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()

    // E interacts before driving: pick up keys, get into BMW, start engine!
    if (e.code === 'KeyE' && !e.repeat && state.phase !== 'driving') {
      triggerEvents(interactIntro(state))
      return
    }
    // Pressing W/Up while sitting in the off car also helpfully reminds or starts on E; keep E explicit as prompted
    if (state.inCar && e.code === 'KeyC' && !e.repeat && (state.phase === 'driving' || state.phase === 'in_car_off' || state.phase === 'starting')) {
      setCockpit(!cockpitView)
      return
    }
    if (state.inCar && state.engineRunning) {
      driveKey(car.box, e.code, e.repeat)
    }
  })
  addEventListener('keyup', e => {
    held.delete(e.code)
    if (state.inCar && state.engineRunning) driveKeyUp(car.box, e.code)
  })
  addEventListener('blur', () => { held.clear(); driveKeyClear(car.box); drag = null })

  addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  })

  // ---------- Frame loop (zero per-frame allocations in hot path) ----------
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ')
  const _q = new THREE.Quaternion()
  const _lookDir = new THREE.Vector3()
  const _eyeObj = { x: 0, y: 0, z: 0 }
  const _carPos = new THREE.Vector3()
  const _chaseLook = new THREE.Vector3()
  const walkInput = { f: 0, s: 0, run: false }
  const driveInput = { f: 0, s: 0, handbrake: false }
  let beamY = 0
  function beamHeight(d) {
    return beamY = layout.surface.at(car.x + d * Math.cos(car.h), car.z - d * Math.sin(car.h), beamY + 1.5)
  }

  let prevTime = performance.now()
  let carRoadHint = -1

  function setFov(target) {
    if (Math.abs(camera.fov - target) > .02) {
      camera.fov = target
      camera.updateProjectionMatrix()
    }
  }

  function frame(now) {
    requestAnimationFrame(frame)
    const dt = Math.min(.05, Math.max(.001, (now - prevTime) / 1000))
    prevTime = now

    // Track car progress along the road spline
    const nrCar = layout.road.nearest(car.x, car.z, carRoadHint)
    carRoadHint = nrCar.i

    // Step state machine
    const events = stepIntroState(state, dt, { roadS: nrCar.s })
    triggerEvents(events)

    // 1. Trailer title cards phase ("Gupi Games Presents" -> "Tjusterby Tycoon" -> black)
    if (state.phase === 'titles') {
      const tf = titleFrame(state.phaseT)
      elTitleScreen.hidden = false
      if (tf.text !== lastTitle) { elTitleText.textContent = tf.text; lastTitle = tf.text }
      const op = tf.opacity.toFixed(3)
      if (op !== lastTitleOp) { elTitleText.style.opacity = op; lastTitleOp = op }
      elFadeVeil.hidden = true
      elReticle.hidden = true
      elPrompt.hidden = true
      elHint.textContent = audio.isRunning() ? '' : 'Klicka eller tryck på valfri tangent för ljud'
      audio.update({ dt, t: state.t, state, camera, car, carPos: _carPos, insideCar: false, walkedDist, running: false })
      return
    }
    if (!elTitleScreen.hidden) elTitleScreen.hidden = true

    // 2. Movement & physics
    const fwd = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0)
    const side = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0)
    const fast = held.has('ShiftLeft') || held.has('ShiftRight')
    const handbrake = fast || held.has('Space')

    if (!state.inCar) {
      // Keep the parked BMW solid while walking on foot
      parkedBox.x = car.x; parkedBox.y = car.y; parkedBox.z = car.z
      parkedBox.hx = Math.cos(car.h); parkedBox.hz = -Math.sin(car.h)
      env.parkedCar = parkedBox

      if (state.phase === 'wakeup') {
        const wp = wakePose(Math.min(1, state.phaseT / WAKEUP_DUR))
        camera.position.set(walker.x, walker.eyeY + wp.eyeOffset, walker.z)
        walker.pitch = wp.pitch
        _euler.set(wp.pitch, walker.yaw, wp.roll)
        camera.quaternion.setFromEuler(_euler)
        setFov(FOV.walk)
      } else {
        walkInput.f = fwd
        walkInput.s = side
        walkInput.run = fast
        const ox = walker.x, oz = walker.z
        walkStep(walker, walkInput, dt, env)
        const moved = Math.hypot(walker.x - ox, walker.z - oz)
        walkedDist += moved
        const bob = reduce ? 0 : Math.sin(walkedDist * 3.1) * Math.min(1, moved / (dt * 2.5)) * .038
        camera.position.set(walker.x, walker.eyeY + bob, walker.z)
        _euler.set(walker.pitch, walker.yaw, 0)
        camera.quaternion.setFromEuler(_euler)
        setFov(FOV.walk)
      }
      camera.near = .08
    } else {
      env.parkedCar = null
      env.winter = Math.max(.3, state.atmo.snow * .85)
      env.wet = .18 * (1 - state.atmo.snow)

      if (state.phase === 'driving') {
        driveInput.f = fwd
        driveInput.s = side
        driveInput.handbrake = handbrake
        driveStep(car, driveInput, dt, env)
        // Guardrail / cliff scrapes stay gentle in the intro — never trigger fatal crash-to-map!
        if (car.impact && car.impact.speed > 10) {
          audio.playBump(car.impact.severity)
        }
        if (car.crashed) {
          car.crashed = false
          car.v *= .35
          car.airY = car.airVy = 0
          car.damage.total = Math.min(car.damage.total, .3)
        }
      } else if (state.phase === 'ending') {
        // Coast serenely forward into the morning rose sunrise while fading out
        driveInput.f = car.v < 22 ? .32 : .08
        driveInput.s = 0
        driveInput.handbrake = false
        driveStep(car, driveInput, dt, env)
      } else {
        // Sitting inside parked BMW before/during ignition start
        car.v = 0
      }

      // Update BMW exterior & cockpit
      carModel.position.set(car.x, car.y, car.z)
      carModel.rotation.set(-car.roll, car.h, car.pitch)
      const braking = state.phase === 'driving' && (handbrake || fwd * car.v < 0)
      const wheelSpeed = car.v < 0 ? car.v : car.wheelKmh / 4.86
      poseM5(carModel, wheelSpeed * dt / CAR_SIZE, car.steer, braking, state.engineRunning ? car.box : null, state.atmo.night)

      // Smoothly recenter chase orbit while driving
      if (Math.abs(car.v) > 2 && !drag) {
        const k = 1 - Math.exp(-2.2 * dt)
        chase.orbit -= Math.atan2(Math.sin(chase.orbit), Math.cos(chase.orbit)) * k
        chase.tilt -= chase.tilt * k
      }

      if (cockpitView) {
        interior.update(car, dt, state.atmo.night * .85)
        const gHead = reduce ? 0 : Math.max(0, Math.min(1, (car.gSmooth || 0) / 10)) * .022
        camera.position.set(-.26 - gHead, 1.273, -.36).multiplyScalar(CAR_SIZE).applyQuaternion(carModel.quaternion).add(carModel.position)
        _euler.set(-.18 - chase.tilt, -Math.PI / 2 + chase.orbit, 0)
        camera.quaternion.copy(carModel.quaternion).multiply(_q.setFromEuler(_euler))
        camera.near = .05
        setFov(FOV.cockpit)
      } else {
        chaseStep(chase, car, dt, env)
        camera.position.set(chase.x, chase.y, chase.z)
        camera.up.set(0, 1, 0)
        camera.lookAt(_chaseLook.set(chase.tx, chase.ty, chase.tz))
        camera.near = .15
        setFov(FOV.chase)
      }
    }

    // 3. BMW lights (headlights once started, flashing amber hazard lights while car thief alarm sounds!)
    carModel.updateMatrixWorld(true)
    const carHeadlightsOn = state.engineRunning || (state.phase === 'starting' && state.phaseT > .62)
    const lampStrength = carHeadlightsOn ? Math.max(.22, state.atmo.night) : 0
    MAT.ledLamp.emissiveIntensity = carHeadlightsOn ? 2.4 : (state.alarmOn ? alarmPulse(state.alarmT) * .7 : .02)
    carModel.userData.rear.emissiveIntensity = carHeadlightsOn
      ? (state.phase === 'driving' && (handbrake || fwd * car.v < 0) ? 4 : 2.2)
      : (state.alarmOn ? alarmPulse(state.alarmT) * 1.8 : 0)

    beamY = car.y
    headlights(carModel, lampStrength, 0, 0, beamHeight)
    const spotInt = carHeadlightsOn ? 95 * Math.max(.18, state.atmo.night) : 0
    for (const sp of carLights.spots) sp.intensity = spotInt

    // Pulsing amber car-thief alarm hazard lights on the parked BMW
    const alarmFlash = state.alarmOn ? alarmPulse(state.alarmT) : 0
    carLights.hazardMat.opacity = alarmFlash * .95
    for (const s of carLights.sprites) s.visible = alarmFlash > .02
    carLights.alarmLights[0].intensity = alarmFlash * 28
    carLights.alarmLights[1].intensity = alarmFlash * 22

    // Subtle metallic key glint pulse in the snow so you can find them at your feet
    if (keysMesh.visible) {
      const glint = .55 + .45 * Math.sin(state.t * 3.2)
      keysMesh.userData.ledMat.emissiveIntensity = 1.2 + glint * 1.6
      keysMesh.userData.haloMat.opacity = (state.target === 'keys' ? .38 : .16) * (.7 + .3 * glint)
    }

    // 4. First-person aim target check (keys, Whack Daniel's bottle, parked BMW)
    camera.updateMatrixWorld(true)
    if (!state.inCar && (state.phase === 'forest' || state.phase === 'find_car')) {
      camera.getWorldDirection(_lookDir)
      _eyeObj.x = camera.position.x; _eyeObj.y = camera.position.y; _eyeObj.z = camera.position.z
      state.target = aimTarget(_eyeObj, _lookDir, state, layout)
    } else {
      state.target = null
    }

    // 5. Sky dome, lights, fog, spatially culled forest chunks, and blowing blizzard snowstorm
    _carPos.set(car.x, car.y, car.z)
    sky.update({ atmo: state.atmo, t: state.t, camera, hemi, sun, fog: scene.fog })
    terrain.userData.updateForest(camera.position.x, camera.position.z, scene.fog.density)
    snow.update({
      dt,
      t: state.t,
      atmo: state.atmo,
      camera,
      px: window.innerHeight * renderer.getPixelRatio(),
      carModel,
      carOn: carHeadlightsOn,
      alarmPos: _carPos,
      alarmGlow: alarmFlash,
      insideCar: state.inCar && cockpitView,
    })

    // 6. Audio update (wind, snow footsteps, 3D spatial alarm, M5 engine)
    audio.update({
      dt,
      t: state.t,
      state,
      camera,
      car,
      carPos: _carPos,
      insideCar: state.inCar && cockpitView,
      walkedDist,
      running: fast,
    })

    // 7. HUD updates (DOM writes only when values actually change!)
    const veilOp = state.fadeBlack
    if (veilOp > .002) {
      elFadeVeil.hidden = false
      elFadeVeil.style.opacity = veilOp.toFixed(3)
    } else if (!elFadeVeil.hidden) {
      elFadeVeil.hidden = true
    }

    const showReticle = !state.inCar && (state.phase === 'forest' || state.phase === 'find_car')
    elReticle.hidden = !showReticle
    if (showReticle) elReticle.classList.toggle('hot', !!state.target)

    const pText = state.prompt
    if (pText !== lastPrompt) {
      elPrompt.textContent = pText
      elPrompt.hidden = !pText
      lastPrompt = pText
    }

    let hint = ''
    if (state.phase === 'forest' || state.phase === 'find_car') {
      hint = locked()
        ? 'WASD Gå · Shift Snabbare · E Interagera'
        : 'Klicka för att se dig omkring · WASD Gå · E Interagera'
    } else if (state.phase === 'in_car_off') {
      hint = 'E Starta motorn · C Byt kamera'
    } else if (state.phase === 'driving' && state.phaseT < 14) {
      hint = 'WASD Kör · Mellanslag Handbroms · R Automat/Manuell · Q/E Farthållare/Växla · C Kamera · V Antisladd'
    }
    if (hint !== lastHint) { elHint.textContent = hint; lastHint = hint }

    renderer.render(scene, camera)
  }

  // Dev inspection handle (mirrors window.__world)
  window.__intro = {
    get state() { return state },
    get layout() { return layout },
    get car() { return car },
    get walker() { return walker },
    teleportToHighway(s = MILESTONES.rampSignS - 20) {
      const pt = layout.road.point(s, -1.5)
      state.hasKeys = true; state.alarmOn = false; state.inCar = true; state.engineRunning = true; state.phase = 'driving'; state.phaseT = 0
      car.x = pt.x; car.z = pt.z; car.y = pt.y; car.h = pt.p.heading; car.v = 12
      setCockpit(true); interior.screen.visible = true
      elTitleScreen.hidden = true; elFadeVeil.hidden = true
    },
  }

  requestAnimationFrame(frame)
}

start().catch(err => {
  console.error(err)
  const el = document.getElementById('prompt')
  if (el) { el.hidden = false; el.textContent = 'Kunde inte starta introt: ' + err.message }
})
