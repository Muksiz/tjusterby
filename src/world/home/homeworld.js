// Dedicated lazy-loaded 3D scene for the player's starting house & fenced backyard: a first-person place (fpplaces.js).
// Built when the player first walks in, and kept while they are out on the map (story/keeper.js); disposed of before a level.
// 1 unit = 1 metre. Owns its own scene, sunlit skylight shadow lighting, first-person walking/sitting
// controls, interactive multi-person backyard swing, sunlit hammock, sauna löyly steam, and the dog’s daily routine.
import { viewHeight } from '../viewheight.js'
import { cameraPosition, exp, positionWorld, vec2, uniform, renderGroup, fog, lights, step, min, max } from 'three/tsl'
import { createSurfaces, loadLight, ROOM, paintSurfaces } from '../../assets/home/surfaces.js'
import { surroundingsSteps } from '../../assets/home/surroundings.js'
import { buildSky } from '../sky.js'
import { PLAYER_HOME } from '../playerhome.js'
import { homeClimate } from './homeclimate.js'
import * as THREE from 'three/webgpu'
import {
  CARS, HOME_INTERACTABLES, HOME_LAYOUT, HOME_SPAWN, HOME_WALKER, createHomeEnv, nearestHomeInteractable,
  stepHomeWalk, createHomeEdge, createSwingState, stepSwing, createHammockState, stepHammock, hammockRise, hammockSide, besideHammock, RISE_TIME,
  BED_EYE, BED_RISE_TIME, bedLie, bedLieTime, bedRise, besideBed,
  BEANBAG_SIT_TIME, BEANBAG_RISE_TIME, beanbagSit, beanbagRise,
  JACUZZI_FACE, JACUZZI_PITCH, JACUZZI_SPLASH_T, JACUZZI_SIT_TIME, JACUZZI_RISE_TIME, jacuzziSit, jacuzziRise,
  LOUNGER_SIT_TIME, LOUNGER_RISE_TIME, loungerSit, loungerRise,
  SWING_FACE, SWING_PITCH, SWING_SIT_TIME, SWING_RISE_TIME, swingSit, swingRise,
  createDogState, stepDog, spaOpen, spaSeat, deskSeat, pushSwing, seatOf,
} from './homeplan.js'
import { buildHomeArchitecture } from '../../assets/home/architecture.js'
import { buildHomeInterior } from '../../assets/home/interior.js'
import { buildHomeBackyard } from '../../assets/home/backyard.js'
import { buildDesk } from '../../assets/home/desk.js'
import { buildBag } from '../../assets/home/bag.js'
import { buildBoardGame } from '../../assets/home/boardgame.js'
import { buildRedBook } from '../../assets/home/redbook.js'
import { buildWardrobe } from '../../assets/home/wardrobe.js'
import { buildParkedCar } from '../../assets/home/parkedcars.js'
import { NO_ZOOM } from '../zoom.js'
import { nightExposure } from '../daytime.js'

// (where E does something else once it is done: open or shut, up or down)
const DOORS = { frontdoor: 'front', saunadoor: 'sauna' }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const LOOK = 0.0024
const PITCH_MAX = 1.48
// the hammock's length, which it swings round
const ALONG = new THREE.Vector3(Math.cos(HOME_LAYOUT.hammock.ry), 0, -Math.sin(HOME_LAYOUT.hammock.ry))
const WHITE = new THREE.Color(1, 1, 1), ROOM_EYE = new THREE.Vector3(...ROOM.at), GARDEN_EYE = new THREE.Vector3(-1, 1.7, -10.6)
export const HOME_FOV = 66
// how long one lies in the hammock before the way out of it is told, in seconds (E works from the start)
const REST = 10
// how far one sees: over the valley to the hills behind it (homevista.js REACH)
const FAR = 3600
// Getting up is by E, as sitting down was, and nothing says so but in the hammock: there the game starts, and nobody has
// pressed anything to get into it
const UP = 'Res dig ur hängmattan'

// Build the complete player house & fenced backyard scene (called lazily behind the loading screen). The place's
// contract (fpplaces.js): { scene, fov, update, interact, standUp, sitting, hear, setQuality, setBudget, state, dispose }.
// art: what hangs on the walls (homeart.js; setArt changes it), onCatalog(): its catalogue is to be opened; car: { kind, home, paint }: the player's vehicle, whether it stands at home (setCar changes it), and a truck's colour; onDrive(kind): got into it; onRecall(kind): the button in the garage, true if it was away and now is home; onFleet(): the clipboard with the vehicles is to be opened;
// computer (story/main.js): { draw(ctx, w, h): the picture on its screen, onOpen(rect): sat down at it, rect
// where its screen is in the view, 0..1: { x, y, w, h } }; bag: { there: whether it stands by the door just now, onTake() }, or none. book: { onOpen() }: the red book lies on the desk, or none. game: { there: whether GEM-1's board game lies on the coffee table, onPlay() }, or none. bed: { may: whether one can go to sleep in it just now, onSleep(): the player has lain down }, or none. wardrobe: { robe: Näste's hangs in it }; start: 'hammock': one lies in it. onState: the HUD's { sitting, prompt, promptId }; onSound(name): a sound effect (main.js sfx)
export async function buildHomeWorld({ el, keys, lock = null, zoom = NO_ZOOM, renderer = null, skyMaps = null, surroundings = null, quality = 'high', reduce = false, winter = false, dogSleep = false, art: chosen = null, computer = { draw() {}, onOpen() {} }, bag = null, book = null, game = null, bed = null, wardrobe: clothes = {}, car = { kind: CARS[0], home: true }, start = null, progress = () => {}, onExit, onDrive, onRecall, onFleet, onCatalog, onState, onSound }) {
  progress('Bygger huset och takfönstren…')
  await new Promise(r => requestAnimationFrame(r))

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x9bc4e8)
  scene.fog = new THREE.Fog(0xb9d6ec, 40, FAR)
  // The haze is outdoors only: the part of the line of sight inside the house gathers none, even when one looks out
  // through an open door from across the room.
  const thick = uniform(1 / 2300).setGroup(renderGroup)
  const tint = uniform(scene.fog.color).setGroup(renderGroup)
  const half = vec2(HOME_LAYOUT.house.x1, HOME_LAYOUT.house.z1)
  // how much comes through the air from p, 0..1
  const clear = p => {
    const ray = p.sub(cameraPosition)
    const delta = ray.xz.abs().max(.00001).mul(step(0, ray.xz).mul(2).sub(1))
    const a = half.negate().sub(cameraPosition.xz).div(delta)
    const b = half.sub(cameraPosition.xz).div(delta)
    const enter = min(a, b), exit = max(a, b)
    const indoors = min(1, min(exit.x, exit.y)).sub(max(0, max(enter.x, enter.y))).max(0)
    return exp(ray.length().mul(indoors.oneMinus()).mul(thick).negate())
  }
  scene.fogNode = fog(tint, clear(positionWorld).oneMinus())

  // What shines mirrors the place it stands in: a picture taken from the middle of the house once it is furnished, and one
  // from the garden (portraits below). Until then a plain sky over a wooden floor.
  const pmrem = renderer && new THREE.PMREMGenerator(renderer)
  const pictures = []
  if (pmrem) {
    const plain = new THREE.Scene()
    plain.background = new THREE.Color(0xc8dff2)
    const base = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a7a58 }))
    base.position.y = -2
    plain.add(base)
    pictures.push(pmrem.fromScene(plain, .04))
    base.geometry.dispose(); base.material.dispose()
      }

  const climate = { exposure: 1 }
  const frost = new THREE.Color(0xe0ebff)
  const ground = new THREE.Color(0xab855e)
  // Warm sunlit sky + bounce hemisphere light
  const hemi = new THREE.HemisphereLight(0xd4eaff, 0x808e5c, 0.98)
  scene.add(hemi)

  // One shadow map covers the house and fenced yard.
  const sun = new THREE.DirectionalLight(0xfff1d2, 2.45)
  sun.target.position.set(0, 1.5, -6.5)
  sun.castShadow = true
  // (drawn when asked: every frame, or every second one on a tight frame budget; its size halves with the budget's too)
  sun.shadow.autoUpdate = false
  if (renderer) renderer.shadowMap.enabled = true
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

  // Reuse the board's decoded images with independent GPU lifetimes. Rotate the
  // sky into the same local frame as the rooms and the shadow-casting light.
  const clouds = skyMaps?.clouds.clone() ?? new THREE.Texture()
  const deck = skyMaps?.deck.clone() ?? new THREE.Texture()
  const moonMap = skyMaps?.moonMap.clone() ?? new THREE.Texture()
  const sky = buildSky(scene, renderer, { hemi, sun, bg: scene.background, quality, clouds, deck, moonMap, air: { rise: 3.6, zenith: 0x2a70bd } })
  sky.dome.rotation.y = sky.stars.rotation.y = -PLAYER_HOME.house.a
  const skyState = { eye: null, at: sun.target.position, far: FAR, weather: climate, lit: [] }
  const toHouse = new THREE.Matrix4().makeRotationY(-PLAYER_HOME.house.a)

  // The surfaces, painted a few at a time behind the loading screen, and the baked light of the rooms and the yard
  progress('Hyvlar golvet och väver mattorna…')
  const light = typeof location === 'undefined' ? null : loadLight((import.meta.env?.BASE_URL ?? '/') + 'home/light.bin')
  const size = quality === 'low' ? 256 : 512, painter = paintSurfaces(size)
  let art = painter.next()
  for (let t = performance.now(); !art.done; art = painter.next()) {
    if (performance.now() - t > 40) { await new Promise(r => setTimeout(r)); t = performance.now() }
  }
  const S = createSurfaces({ size, painted: art.value, anisotropy: quality === 'low' ? 2 : 6, light: await light })
  S.lights = lights([sun]) // (it takes the moon's place by night)
  if (pictures[0]) S.setEnv(pictures[0].texture)

  const arch = buildHomeArchitecture(S)
  scene.add(arch.group)

  progress('Möblerar stugan och hänger upp tavlorna…')
  await new Promise(r => requestAnimationFrame(r))
  const interior = buildHomeInterior(S)
  scene.add(interior.group)
  interior.setArt(chosen)

  progress('Planterar trädgården och släpper ut hunden…')
  await new Promise(r => requestAnimationFrame(r))
  const backyard = buildHomeBackyard(S, winter ? 1 : 0, reduce, quality === 'low')
  scene.add(backyard.group)

  const desk = buildDesk(S, computer.draw)
  scene.add(desk.group)

  const bagged = bag && buildBag(S)
  if (bagged) scene.add(bagged)
  if (book) scene.add(buildRedBook(S))
  // (it may come while the player is at home, and is made then)
  let played = null, laying = false, gone = false
  async function layGame() { laying = true; try { const made = await buildBoardGame(S); if (gone) made.dispose(); else { scene.add((played = made).group); sun.shadow.needsUpdate = true } } catch (err) { console.error(err) } }
  if (game?.there) await layGame()

  // (Tjusterby itself, a piece a turn)
  let view = null
  if (surroundings) {
    progress('Rullar ut Tjusterby utanför staketet…')
    const { skyAbove, skyBelow } = S.uniforms, steps = surroundingsSteps(surroundings, { above: skyAbove, below: skyBelow, haze: tint, clear, low: quality === 'low' })
    let made = steps.next()
    for (let t = performance.now(); !made.done; made = steps.next()) if (performance.now() - t > 30) { await new Promise(r => setTimeout(r)); t = performance.now() }
    view = made.value
    scene.add(view.group)
  }
  const outdoors = { sun: new THREE.Color(), at: new THREE.Vector3(), zenith: new THREE.Color(), px: .002 }

  // Pure simulation state
  const wardrobe = buildWardrobe(S, clothes)
  scene.add(wardrobe.group)
  const env = createHomeEnv({ cars: { [car.kind]: car.home }, land: view?.vista.y, wet: view?.vista.wet })
  // (only the one that is the player's is there; another is made when it is chosen)
  const parked = {}
  let mine = car.kind, hue = car.paint ?? 0
  async function park(kind) {
    if (parked[kind]) return
    const model = await buildParkedCar(S, kind, hue)
    if (parked[kind]) return
    model.visible = false; scene.add(parked[kind] = model)
  }
  await park(mine)
  parked[mine].visible = car.home
  // the one chosen in the catalogue on the drive in the other's stead, or the same one home again
  function setCar(kind) {
    mine = kind
    if (parked[kind]) return stands()
    return park(kind).then(() => { if (mine === kind) stands() }, err => console.error(err))
  }
  function stands() {
    for (const k of CARS) { env.cars[k].home = k === mine; if (parked[k]) parked[k].visible = k === mine }
    sun.shadow.needsUpdate = true
    onSound?.('doorShut')
    pushState(true)
  }
  for (const k in env.doors) arch.shut(k, !env.doors[k].open, true)
  const me = { ...HOME_SPAWN }
  const swing = createSwingState()
  const hammock = createHammockState()
  const dog = createDogState()
  if (dogSleep) Object.assign(dog, { x: HOME_LAYOUT.dogBed.x, z: HOME_LAYOUT.dogBed.z, y: HOME_LAYOUT.house.floorY, yaw: -2.2, mode: 'sleep', rest: 1, timer: 999, route: [HOME_LAYOUT.dogBed], stop: 0 })
  let pictured = 0, picturedLamps = 0, settled = false, lastSun = null
  const exposure0 = renderer?.toneMappingExposure ?? 1
  let sitting = null // null | 'swing' | 'hammock' | 'beanbag' | 'jacuzzi' | 'stool' | 'bench' | 'lounger' | 'sofa' | 'toilet' | 'deckchair' | 'bed' | 'computer'
  let rested = 0 // seconds in the hammock
  const seat = { x: 0, y: 0, z: 0 } // the eyes of whoever sits in one of the others
  let blinds = false, tub = false // the blinds let down; the jacuzzi open (summer)
  const aim = { yaw: 0, y: 0, not: it => it.id === 'jacuzzi' && !tub || it.id === 'bag' && !bag?.there || it.id === 'bed' && !bed?.may || it.id === 'catalog' && !onCatalog || it.id === 'book' && !book || it.id === 'board' && !played || it.id in env.cars && !(onDrive && env.cars[it.id].home) || it.id === 'recall' && (!onRecall || it.car !== mine || env.cars[mine].home) || it.id === 'fleet' && !onFleet }
  const nearest = () => { aim.yaw = me.yaw; aim.y = me.y; return nearestHomeInteractable(me.x, me.z, aim) }
  let savedPos = null
  let exiting = false
  let lastHintKey = '', lastOn = null
  let drag = null

  const onBlur = () => { drag = null }
  addEventListener('blur', onBlur)

  const euler = new THREE.Euler(0, 0, 0, 'YXZ'), tilt = new THREE.Quaternion()
  const edge = createHomeEdge()
  const walkInput = { f: 0, s: 0, run: false, pump: false, jump: false, crouch: false }
  const noInput = { f: 0, s: 0, run: false, pump: false, jump: false, crouch: false }
  const isAnimatedSeat = id => id === 'beanbag' || id === 'jacuzzi' || id === 'lounger' || id === 'swing'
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
    if (sitting === 'computer') return
    me.yaw -= dx * LOOK * zoom.turn
    me.pitch = clamp(me.pitch - dy * LOOK * zoom.turn, -PITCH_MAX, PITCH_MAX)
  }
  el.addEventListener('pointerdown', onDown)
  addEventListener('pointerup', onUp)
  addEventListener('pointermove', onMove)

  // sitting down at the computer and getting up again: at 0..1 on the way, from where the eyes were
  const glide = { at: 0, from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, now: {}, told: false }
  function screenIn(camera) {
    const { screen, z } = HOME_LAYOUT.desk, p = new THREE.Vector3(), at = (dz, dy) => { p.set(screen.x, screen.y + dy, z + dz).project(camera); return [p.x / 2 + .5, .5 - p.y / 2] }
    camera.updateMatrixWorld()
    const [x0, y0] = at(screen.w / 2, screen.h / 2), [x1, y1] = at(-screen.w / 2, -screen.h / 2)
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
  }
  // getting up out of the hammock or bed: seconds on the way (-1: not), the side (hammock), how one looked when it began, the eyes now
  const rise = { t: -1, side: 1, from: { yaw: 0, pitch: 0 }, now: { yaw: 0, pitch: 0, roll: 0, tilt: 1 } }
  // embodied sit-down and stand-up transitions for beanbag, jacuzzi, lounger and swing, and lying down in bed
  const anim = { mode: null, t: 0, dur: 0, splashed: false, from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, to: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, now: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 } }
  function startSit(dur, target = null) {
    anim.mode = 'sit'; anim.t = 0; anim.dur = dur
    Object.assign(anim.from, { x: me.x, y: me.y + HOME_WALKER.eye + (me.lift ?? 0), z: me.z, yaw: me.yaw, pitch: me.pitch })
    if (target) Object.assign(anim.to, target)
    Object.assign(anim.now, anim.from); anim.now.roll = 0
  }
  // now: at once, with nothing of the way up shown
  function standUp(now = reduce) {
    if (!sitting) return false
    // (the eyes glide back first: update)
    if (sitting === 'computer' && now) { sitting = null; glide.at = 0; glide.dir = 0; pushState(true); return true }
    if (sitting === 'computer') { if (glide.dir > 0) { glide.dir = -1; pushState(true) } return true }
    // (on the way down into bed: lie down first)
    if (sitting === 'bed' && anim.mode && !now) return true
    if (sitting === 'hammock' || sitting === 'bed') {
      const hm = sitting === 'hammock'
      if (rise.t < 0) { rise.side = hm ? hammockSide(me.yaw) : 1; rise.from.yaw = rise.now.yaw = me.yaw; rise.from.pitch = rise.now.pitch = me.pitch }
      // (update takes it from here)
      if (!now) { if (rise.t < 0) { rise.t = 0; pushState(true) } return true }
      if (hm) { hammock.seated = false; hammock.pull = 0; besideHammock(rise.side, me) } else { besideBed(me); anim.mode = null; anim.now.roll = 0 }
      rise.t = -1
      me.y = env.floorAt(me.x, me.z, me.y)
    } else if (isAnimatedSeat(sitting)) {
      if (!now && savedPos) {
        if (anim.mode) return true
        anim.mode = 'rise'; anim.t = 0
        anim.dur = sitting === 'beanbag' ? BEANBAG_RISE_TIME : sitting === 'jacuzzi' ? JACUZZI_RISE_TIME : sitting === 'lounger' ? LOUNGER_RISE_TIME : SWING_RISE_TIME
        Object.assign(anim.from, { x: seat.x, y: seat.y, z: seat.z, yaw: me.yaw, pitch: me.pitch })
        Object.assign(anim.to, { x: savedPos.x, y: env.floorAt(savedPos.x, savedPos.z, savedPos.y) + HOME_WALKER.eye, z: savedPos.z })
        Object.assign(anim.now, anim.from); anim.now.roll = 0
        pushState(true)
        return true
      }
      if (sitting === 'swing') swing.seated = false
      anim.mode = null; anim.now.roll = 0
    }
    sitting = null
    if (savedPos) { me.x = savedPos.x; me.z = savedPos.z; me.y = env.floorAt(me.x, me.z, savedPos.y); savedPos = null }
    if (me.legs) Object.assign(me.legs, { h: 0, v: 0, arc: 0, up: false, duck: 0, tuck: 0, duck0: 0 })
    me.lift = 0
    pushState(true)
    return true
  }

  // into the hammock, on one's back, looking up at the roof
  function lieDown() {
    sitting = 'hammock'
    hammock.seated = true
    hammock.vel = 0.25
    // Gaze peacefully up through the big sunlit roof skylights!
    me.yaw = HOME_LAYOUT.hammock.ry + 0.8
    me.pitch = 0.95
    pushState(true)
  }

  function interact() {
    if (exiting) return false
    if (sitting) return standUp()
    const near = nearest()
    if (!near) return false
    const door = DOORS[near.id]
    if (door) {
      const d = env.doors[door]
      d.open = !d.open
      arch.shut(door, !d.open)
      onSound?.(d.open ? 'doorOpen' : 'doorShut')
      pushState(true)
      return true
    }
    if (near.id === 'blinds') {
      blinds = !blinds
      arch.shut('blinds', blinds)
      onSound?.('blinds')
      pushState(true)
      return true
    }
    if (near.id === 'wardrobe') { wardrobe.open = !wardrobe.open; onSound?.(wardrobe.open ? 'doorOpen' : 'doorShut'); pushState(true); return true }
    if (near.id === 'catalog') { onSound?.('paper'); onCatalog?.(); return true }
    if (near.id === 'bed') { goToBed(); return true }
    if (near.id === 'book') { onSound?.('paper'); book.onOpen(); return true }
    if (near.id === 'board') { onSound?.('paper'); game.onPlay(); return true }
    if (near.id === 'bag') { onSound?.('paper'); bag.onTake(); return true }
    return take(near)
  }
  // what one sits or lies down in, and the rest of what E does. instant: snap straight into the seat (reduce or back());
  // silent: no sound or initial kick (back())
  function take(near, instant = reduce, silent = false) {
    if (near.id === 'computer') {
      sitting = 'computer'
      Object.assign(glide, { at: instant ? 1 : 0, dir: 1, told: false }); Object.assign(glide.from, { x: me.x, y: me.y + HOME_WALKER.eye + (me.lift ?? 0), z: me.z, yaw: me.yaw, pitch: me.pitch })
      pushState(true)
      return true
    }
    if (near.id === 'beanbag' || near.id === 'lounger') {
      savedPos = { x: me.x, y: me.y, z: me.z }
      sitting = near.id
      seatOf(near, me, seat)
      if (instant) { anim.mode = null; me.yaw = seat.yaw; me.pitch = seat.pitch }
      else startSit(near.id === 'beanbag' ? BEANBAG_SIT_TIME : LOUNGER_SIT_TIME, seat)
      pushState(true)
      return true
    }
    if (near.id === 'stool' || near.id === 'bench' || near.id === 'sofa' || near.id === 'toilet' || near.id === 'deckchair') {
      savedPos = { x: me.x, y: me.y, z: me.z }
      sitting = near.id
      seatOf(near, me, seat)
      me.yaw = seat.yaw; me.pitch = seat.pitch
      pushState(true)
      return true
    }
    if (near.id === 'jacuzzi') {
      savedPos = { x: me.x, y: me.y, z: me.z }
      sitting = 'jacuzzi'
      spaSeat(0, seat)
      if (instant) {
        anim.mode = null
        me.yaw = JACUZZI_FACE; me.pitch = JACUZZI_PITCH
        if (!silent) onSound?.('splash')
      } else {
        startSit(JACUZZI_SIT_TIME)
        anim.splashed = false
      }
      pushState(true)
      return true
    }
    if (near.id === 'swing') {
      savedPos = { x: me.x, y: me.y, z: me.z }
      sitting = 'swing'
      if (instant) {
        anim.mode = null
        swing.seated = true
        if (!silent) swing.vel = -.55
        me.yaw = SWING_FACE; me.pitch = SWING_PITCH
      } else {
        swing.seated = false
        startSit(SWING_SIT_TIME)
      }
      pushState(true)
      return true
    }
    if (near.id === 'hammock') {
      lieDown()
      return true
    }
    if (near.id === 'sauna') {
      interior.triggerLoyly()
      onSound?.('loyly')
      return true
    }
    if (near.id === 'recall') {
      if (!onRecall(mine)) return false
      setCar(mine)
      return true
    }
    if (near.id === 'fleet') { onSound?.('paper'); onFleet(); return true }
    if (near.id in env.cars) {
      exiting = true
      onDrive(near.id)
      return true
    }
    return false
  }

  // F: into the car that is near, as E does. Returns whether it did
  const getInOut = () => !sitting && nearest()?.id in env.cars && interact()

  function pushState(force = false) {
    const near = sitting ? null : nearest(), door = near && DOORS[near.id]
    const on = near && (door ? env.doors[door].open : near.id === 'wardrobe' ? wardrobe.open : near.id === 'blinds' && blinds)
    // (told apart without a string each frame)
    const key = sitting ?? near
    if (on !== lastOn) force = true
    lastOn = on
    if (!force && key === lastHintKey) return
    lastHintKey = key
    onState?.({
      sitting,
      prompt: sitting ? sitting === 'hammock' && rested >= REST && rise.t < 0 ? UP : null : near ? Array.isArray(near.label) ? near.label[near.id === 'blinds' ? +!blinds : +on] : near.label : null,
      promptId: sitting ? 'stand' : near ? near.id : null, ...near && near.id in env.cars && { keys: 'EF' },
    })
  }

  function update(clock, dt, camera, conditions = {}) {
    const { night, winter, direct, fill, lamps, cloud, flash, mist, x, y, z } = homeClimate(climate, conditions, reduce)
    tub = spaOpen(climate)
    if (sitting === 'jacuzzi' && !tub) standUp(true)
    // 1. Read physical keyboard inputs (same keys helper as main world: keys.held is a Set of action names)
    const k = keys.held
    walkInput.f = (k.has('fwd') ? 1 : 0) - (k.has('back') ? 1 : 0)
    walkInput.s = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0)
    walkInput.run = !!keys.fast
    walkInput.pump = walkInput.jump = !!keys.jump
    walkInput.crouch = !!keys.crouch

    // 2. Step walking / sitting / swing / hammock / roaming dog
    const swPose = stepSwing(swing, sitting === 'swing' && anim.mode ? noInput : walkInput, dt, clock)

    const hmPose = stepHammock(hammock, walkInput, dt, clock, me.yaw)
    interior.hammock.swing.rotation.x = hmPose.angle
    if (sitting !== 'hammock') rested = 0
    else if (rested < REST && (rested += dt) >= REST) pushState(true)

    stepDog(dog, dt, env.solids, me, Math.random, night)
    backyard.dog.pose(dog, winter)

    if (anim.mode) {
      const { yaw, pitch } = anim.now
      anim.t += dt
      let p
      if (anim.mode === 'sit') {
        if (sitting === 'beanbag') p = beanbagSit(anim.t, anim.from, anim.to, anim.now)
        else if (sitting === 'bed') p = bedLie(anim.t, anim.from, anim.now)
        else if (sitting === 'lounger') p = loungerSit(anim.t, anim.from, anim.to, anim.now)
        else if (sitting === 'jacuzzi') {
          spaSeat(reduce ? 0 : clock, seat)
          p = jacuzziSit(anim.t, anim.from, seat, anim.now)
          if (!anim.splashed && anim.t >= JACUZZI_SPLASH_T) { anim.splashed = true; onSound?.('splash') }
        } else p = swingSit(swing, anim.t, anim.from, swPose.eye, anim.now)
      } else {
        if (sitting === 'beanbag') p = beanbagRise(anim.t, anim.from, anim.to, anim.now)
        else if (sitting === 'lounger') p = loungerRise(anim.t, anim.from, anim.to, anim.now)
        else if (sitting === 'jacuzzi') p = jacuzziRise(anim.t, anim.from, anim.to, anim.now)
        else p = swingRise(swing, anim.t, dt, anim.from, swPose.eye, anim.to, anim.now)
      }
      camera.position.set(p.x, p.y, p.z)
      // (turned by as much as the transition turns, so that one can look about meanwhile)
      me.yaw += p.yaw - yaw; me.pitch = clamp(me.pitch + p.pitch - pitch, -PITCH_MAX, PITCH_MAX)
      if (anim.t >= anim.dur) {
        if (anim.mode === 'sit') { anim.mode = null; anim.now.roll = 0; if (sitting === 'bed') bed.onSleep() }
        else standUp(true)
      }
    } else if (sitting === 'swing') {
      camera.position.set(swPose.eye.x, swPose.eye.y, swPose.eye.z)
    } else if (sitting === 'hammock' && rise.t >= 0) {
      const { yaw, pitch } = rise.now, p = hammockRise(hammock, rise.t += dt, rise.side, rise.from, hmPose.eye, rise.now)
      camera.position.set(p.x, p.y, p.z)
      // (turned by as much as the way up turns, so that one can look about meanwhile)
      me.yaw += p.yaw - yaw; me.pitch = clamp(me.pitch + p.pitch - pitch, -PITCH_MAX, PITCH_MAX)
      if (rise.t >= RISE_TIME) standUp(true)
    } else if (sitting === 'hammock') {
      camera.position.set(hmPose.eye.x, hmPose.eye.y, hmPose.eye.z)
    } else if (sitting === 'bed' && rise.t >= 0) {
      const { yaw, pitch } = rise.now, p = bedRise(rise.t += dt, rise.from, rise.now)
      camera.position.set(p.x, p.y, p.z)
      // (turned by as much as the way up turns, so that one can look about meanwhile)
      me.yaw += p.yaw - yaw; me.pitch = clamp(me.pitch + p.pitch - pitch, -PITCH_MAX, PITCH_MAX)
      if (rise.t >= BED_RISE_TIME) standUp(true)
    } else if (sitting === 'computer') {
      glide.at = clamp(glide.at + glide.dir * dt / .7, 0, 1)
      const p = deskSeat(glide.from, glide.at, glide.now)
      camera.position.set(p.x, p.y, p.z); me.yaw = p.yaw; me.pitch = p.pitch
      if (glide.dir < 0 && glide.at === 0) { sitting = null; pushState(true) }
    } else if (sitting) {
      if (sitting === 'jacuzzi') spaSeat(reduce ? 0 : clock, seat)
      camera.position.set(seat.x, seat.y, seat.z)
    } else {
      const { x, z } = me, leaving = edge.step(stepHomeWalk(me, walkInput, dt, env), me, x, z, walkInput)
      pushSwing(swing, me, dt)
      camera.position.set(me.x, me.y + HOME_WALKER.eye + me.lift, me.z)
      // (asked first: main.js askLeave)
      if (leaving && !exiting) onExit?.()
    }

    backyard.swing.pivot.rotation.x = -swing.angle

    const rising = (sitting === 'hammock' || sitting === 'bed') && rise.t >= 0
    euler.set(me.pitch, me.yaw, rising ? rise.now.roll : anim.mode ? anim.now.roll : 0, 'YXZ')
    camera.quaternion.setFromEuler(euler)
    // (the head goes half the way round with the cloth, the eyes make up for the rest)
    if (sitting === 'hammock') camera.quaternion.premultiply(tilt.setFromAxisAngle(ALONG, hmPose.angle * .5 * (rising ? rise.now.tilt : 1)))
    camera.near = 0.06
    camera.far = FAR
    camera.updateProjectionMatrix()
    if (sitting === 'computer' && glide.at === 1 && !glide.told) { glide.told = true; computer.onOpen(screenIn(camera)) }
    desk.update(lamps)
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
    sun.intensity = 3.4 * direct * (1 - winter * .22) + flash * 1.5
    // One light for both: when the moon outshines what is left of the sun, it is the moon that casts the shadows
    const byMoon = sky.moon.intensity > sun.intensity
    if (byMoon) {
      sun.position.copy(sky.moon.position).sub(sky.moon.target.position).setLength(32).add(sun.target.position)
      sun.color.copy(sky.moon.color)
      sun.intensity = sky.moon.intensity
    }
    // The map of the shadows is drawn again when that light has moved a little. On Hög also as the dog, the swing or the
    // hammock moves, every other frame; on Låg their shadows wait for the sun.
    const at = sun.position, moved = !lastSun || lastSun.distanceToSquared(at) > (quality === 'low' ? .3 : .08)
    const astir = quality !== 'low' && (dog.speed > .02 || Math.abs(swing.vel) + Math.abs(hammock.vel) > .02)
    const put = !!bagged && bagged.visible !== bag.there
    if (put) bagged.visible = bag.there
    if (!laying && game?.there) layGame()
    const doors = wardrobe.step(dt), swings = arch.step(dt) || doors || put
    if (moved || flash > 0 || swings || astir && shadowFrame++ % (shadowEvery * 2) === 0) {
      sun.shadow.needsUpdate = true
      lastSun = (lastSun ?? new THREE.Vector3()).copy(at)
    }
    // The sky's colour from above, and from below what the ground or the floor throws back of sun and sky
    const { skyAbove, skyBelow, lampLight, fireLight, shine, hearth } = S.uniforms, storm = flash * 2
    skyAbove.value.copy(hemi.color).lerp(WHITE, .45 * (1 - night)).multiplyScalar(.16 + 1.9 * fill + storm)
    skyBelow.value.copy(hemi.groundColor).lerp(ground, .62 * (1 - night)).lerp(frost, winter * .5 * (1 - night)).multiplyScalar(.1 + 1.7 * fill + 1.1 * direct + storm)
    lampLight.value.setRGB(1, .74, .46).multiplyScalar(.6 + lamps * 2.1)
    // (slow waves, seconds long: a glow that breathes. In the sauna it is all the light there is)
    const flicker = reduce ? 1 : 1 + Math.sin(clock * .9) * .05 + Math.sin(clock * 1.7 + 1) * .03
    fireLight.value.setRGB(1, .52, .2).multiplyScalar((.9 + lamps * 1.1) * flicker)
    hearth.value = winter > .5 ? 1 : 0
    // (the pictures were taken in one light: they fade as it does until the next are taken)
    const bright = .12 + fill + lamps * .25
    shine.value = pictured ? Math.min(1.6, bright / pictured) : .5
    // The eye takes a moment to get used to the rooms after the sunlit garden, and the other way round
    const p = camera.position, shade = Math.min(1, Math.max(0, (4.6 - Math.abs(p.x)) / .8)) * Math.min(1, Math.max(0, (6.4 - Math.abs(p.z)) / 1.6))
      + Math.min(1, Math.max(0, (p.x - 6.6) / .6)) * Math.min(1, Math.max(0, (12 - p.x) / .4)) * Math.min(1, Math.max(0, (6.4 - p.z) / 1.6)) * Math.min(1, Math.max(0, (p.z + 1.2) / .4))
    const wanted = 1 + shade * (.75 - night * .4)
    climate.exposure += (wanted - climate.exposure) * (settled ? 1 - Math.exp(-dt * 2.2) : 1)
    settled = true
    if (renderer) renderer.toneMappingExposure = exposure0 * climate.exposure * nightExposure(night)
    thick.value = 1 / ((2300 - cloud * 1100) * (1 - mist) ** 2 + 26 * mist)
    // (the land outside sees no shadow map: it is lit by whichever shines, sun or moon)
    if (view) {
      outdoors.at.copy(sun.position).sub(sun.target.position).normalize()
      outdoors.sun.copy(sun.color).multiplyScalar(sun.intensity)
      outdoors.zenith.copy(scene.background).lerp(hemi.color, .5).multiplyScalar(hemi.intensity * .8)
      outdoors.px = 2 * Math.tan(camera.fov * Math.PI / 360) / viewHeight(el)
      view.update(renderer, reduce ? 0 : clock, reduce ? 0 : dt, camera.position, climate, outdoors)
    }
    arch.glowMat.emissiveIntensity = .15 + lamps * 1.45
    arch.update(clock, climate, reduce)
    interior.update(reduce ? 0 : clock, dt, lamps, climate, conditions.tod, reduce ? 0 : dog.lap)
    backyard.update(clock, climate, camera.position)
    // What shines shows the room and the garden as they are now: taken on arrival, and again when the lamps have come on or gone out
    if (pmrem && (!pictured || Math.abs(lamps - picturedLamps) > .45)) {
      takePictures()
      pictured = bright; picturedLamps = lamps
    }
    pushState(false)
  }

  function takePictures() {
    const exposure = renderer.toneMappingExposure, still = [backyard.dog.root, sky.stars].filter(o => o.visible)
    for (const o of still) o.visible = false
    scene.updateMatrixWorld()
    const room = pmrem.fromScene(scene, .015, .1, 60, { size: 128, position: ROOM_EYE }), garden = pmrem.fromScene(scene, .015, .1, FAR, { size: 128, position: GARDEN_EYE })
    for (const o of still) o.visible = true
    renderer.toneMappingExposure = exposure
    S.setEnv(room.texture, garden.texture)
    for (const p of pictures.splice(0, pictures.length, room, garden)) p.dispose()
  }

  function dispose() {
    gone = true; played?.dispose()
    el.removeEventListener('pointerdown', onDown)
    removeEventListener('pointerup', onUp)
    removeEventListener('pointermove', onMove)
    removeEventListener('blur', onBlur)
    arch.dispose()
    interior.dispose()
    backyard.dispose()
    desk.dispose()
    view?.dispose()
    sky.disposeTextures()
    clouds.dispose(); deck.dispose(); moonMap.dispose()
    for (const p of pictures) p.dispose()
    pmrem?.dispose()
    S.dispose()
    const geos = new Set(), mats = new Set()
    scene.traverse(o => {
      if (o.isInstancedMesh) o.dispose()
      if (o.geometry) geos.add(o.geometry)
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) mats.add(m)
    })
    for (const g of geos) g.dispose()
    for (const m of mats) {
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose()
      m.dispose()
    }
    if (renderer) { renderer.toneMappingExposure = exposure0; renderer.shadowMap.enabled = quality !== 'low' }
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

  // (on one's back, the head on the pillow, looking up at the roof)
  function layInBed() {
    sitting = 'bed'
    Object.assign(seat, { x: BED_EYE.x, y: BED_EYE.y, z: BED_EYE.z }); me.yaw = BED_EYE.yaw; me.pitch = BED_EYE.pitch
  }
  // (asleep once the head is on the pillow)
  function goToBed(instant = reduce) {
    if (instant) { layInBed(); pushState(true); bed.onSleep(); return }
    startSit(0)
    anim.dur = bedLieTime(anim.from)
    sitting = 'bed'
    Object.assign(seat, { x: BED_EYE.x, y: BED_EYE.y, z: BED_EYE.z })
    pushState(true)
  }
  function keep() { return { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, sitting: sitting === 'computer' ? null : sitting, doors: Object.keys(env.doors).filter(k => env.doors[k].open), blinds, wardrobe: wardrobe.open } }
  function back(k) {
    for (const d in env.doors) { env.doors[d].open = k.doors.includes(d); arch.shut(d, !env.doors[d].open, true) }
    blinds = k.blinds; arch.shut('blinds', blinds, true); wardrobe.open = k.wardrobe
    standUp(true)
    Object.assign(me, { x: k.x, z: k.z, y: env.floorAt(k.x, k.z, k.y) })
    if (k.sitting === 'bed') layInBed()
    else if (k.sitting) { const it = HOME_INTERACTABLES.filter(o => o.id === k.sitting).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; if (it) take(it, true, true) }
    me.yaw = k.yaw; me.pitch = k.pitch
    pushState(true)
  }
  // (as it is for whoever comes in: again)
  const fresh = keep()
  // in the hammock, as it is for whoever wakes up there
  function nap() {
    standUp(true)
    // (where the walker is meanwhile: beside it)
    const { x, z } = HOME_LAYOUT.hammock
    Object.assign(me, { x: x - .75, z: z + 1.35 }); me.y = env.floorAt(me.x, me.z, me.y)
    lieDown()
  }
  if (start === 'hammock') nap()
  pushState(true)
  return {
    scene,
    fov: HOME_FOV,
    update,
    hear,
    // (the quality's shadow map size, and the frame budget's steps: budget.js settings)
    setQuality(q) { quality = q; lastSun = null; if (renderer) renderer.shadowMap.enabled = true; sky.setQuality(q); shadowBase = q === 'low' ? 1024 : 2048; sizeShadow() },
    setBudget(b) { shadowEvery = b.shadowEvery; shadowScale = b.shadowSize < 4096 ? 0.5 : 1; sizeShadow() },
    interact, getInOut, nap,
    standUp: () => standUp(),
    get sitting() { return sitting },
    setArt: art => interior.setArt(art),
    setCar,
    // the computer's screen drawn again
    refreshScreen: () => desk.refresh(),
    // stand the walker somewhere, looking some way (pictures and debugging)
    // (y: how high the feet are, for the loft and the benches)
    look(x, z, yaw = me.yaw, pitch = me.pitch, y = 0) {
      standUp(true)
      Object.assign(me, { x, z, y: env.floorAt(x, z, y), yaw, pitch })
    },
    // where the player is and what they have changed there, as JSON; and back to it in a place just built (story/resume.js)
    keep, back,
    // the house was kept while the player was out on the map (story/keeper.js): in again, as if it were built now. car: as above
    sleep() {},
    async again(car) {
      exiting = false; mine = car.kind; hue = car.paint ?? 0; parked.truck?.userData.repaint(hue)
      await park(mine)
      for (const c of CARS) { env.cars[c].home = c === mine && car.home; if (parked[c]) parked[c].visible = env.cars[c].home }
      sun.shadow.needsUpdate = true
      back(fresh)
    },
    state: () => ({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, sitting, dog: { x: dog.x, z: dog.z, mode: dog.mode }, swingAngle: swing.angle, haze: thick.value }),
    dispose,
  }
}
