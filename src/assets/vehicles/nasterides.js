// Näste's van and bicycle as the player drives them on the map and has them at home: the refinery's own models (assets/oil/van.js,
// bike.js, rides.js), whose light is that place's, in the map's materials and with the handles its cars have (playercar.js
// assembleCar), so that firstperson.js treats them alike. In metres, +x ahead, +z to the right.
// Loaded only once the player has one of them (world/firstperson.js prepare): never import it from what the map starts with.
import * as THREE from 'three/webgpu'
import { attribute, texture, uv, vec4 } from 'three/tsl'
import { MAT } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BIKE, buildBikeWheel, buildCrank, buildFarBike, buildFork, buildFrame } from '../oil/bike.js'
import { createVanDriver } from '../oil/driver.js'
import { picture } from '../oil/panels.js'
import { bikeStickers, dashboard, join, livery, rock, tilt, vanStickers } from '../oil/rides.js'
import { STEERED, VAN, buildSteering, buildVan, buildWheel } from '../oil/van.js'
import { nearEye } from './cabinparts.js'
import { addBeams } from './lights.js'
import { carMaterials } from './playercar.js'

// how far off (units) one is drawn as a single plain mesh, by its kind
const FAR = { van: 42, bike: 24 }
// one shining quad or disc, for the lamps
const disc = (x, y, z, r, ry) => new THREE.CircleGeometry(r, 14).rotateY(ry).translate(x, y, z)

// a piece as the refinery has it (geometry.js bufGeometry: nrm, col the square root of its colour with the gloss, aux) for the
// map's light: look: its gloss, and how much it shines by itself
function relit(from) {
  const { position, nrm, col, aux } = from.attributes, n = position.count, N = new Float32Array(n * 3), C = new Float32Array(n * 3), L = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { N[i * 3 + k] = nrm.array[i * 4 + k] / 127; C[i * 3 + k] = (col.array[i * 4 + k] / 255) ** 2 }
    L[i * 2] = col.array[i * 4 + 3] / 255; L[i * 2 + 1] = aux.array[i * 4] / 255
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', position); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('look', new THREE.BufferAttribute(L, 2)); g.setIndex(from.index)
  g.computeBoundingSphere()
  return g
}
const piece = bufs => relit(join(bufs))

// shared by the two, and by what they are drawn from inside with (near: drawn exactly, close to the eye)
function materials() {
  const M = carMaterials(), look = attribute('look', 'vec2')
  const paint = M.paint
  paint.metalness = .05
  paint.roughnessNode = look.x.oneMinus().mul(.75).add(.2)
  paint.emissiveNode = attribute('color', 'vec3').mul(look.y).mul(1.6)
  const glass = standardMat({ color: 0x0c1214, roughness: .06, metalness: .1, envMap: paint.envMap, envMapIntensity: .8, transparent: true, opacity: .42, depthWrite: false })
  glass.userData.noSnow = true; glass.userData.shine = .8
  return { paint, glass }
}
let shared = null
const lazy = () => {
  if (shared) return shared
  const L = livery(), tex = picture(L.cv), stick = standardMat({ map: tex, alphaTest: .5, roughness: .45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })
  stick.userData.noSnow = true
  return shared = { ...materials(), stick, L }
}
const solid = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; return o }
const NO_FIRE = { burn() {}, glow: [], mesh: null }

// what every one of them has (playercar.js assembleCar): tilt(car): its body as the car leans or rocks, in the group hull;
// sits(on): somebody drives it, seen from outside
function handles(car, more) {
  car.rotation.order = 'YZX'
  const rear = MAT.red.clone(); rear.userData.noSnow = true
  Object.assign(car.userData, {
    rear, reverse: null, fire: NO_FIRE, flames: null, glow: [], materials: lazy(), reflective: [lazy().paint, lazy().glass],
    damageMeshes: null, damaged: false, brokenFront: false, brokenRear: false, wheels: [], sits() {}, ...more(rear),
  })
  return car
}
// near and far, by the camera's distance
function detailed(near, far, kind) { const l = new THREE.LOD(); l.addLevel(near, 0); l.addLevel(far, FAR[kind], .1); return l }

export function nasteVan() {
  const { paint, glass, stick, L } = lazy(), car = new THREE.Group(), hull = new THREE.Group(), exterior = new THREE.Group(), near = new THREE.Group(), far = new THREE.Group()
  const v = buildVan(), low = buildVan({ low: true }), body = piece(v.body), pane = piece([v.glass]), rim = piece([buildWheel()]), steer = piece([buildSteering()])
  const bodyMesh = solid(body, paint), steering = solid(steer, paint, false)
  steering.position.set(...VAN.wheel); steering.rotation.order = 'ZXY'; steering.rotation.z = -VAN.lean
  const window = o => { o.renderOrder = 4; o.castShadow = false; return o }
  near.add(bodyMesh, window(solid(pane, glass)), solid(vanStickers(L), stick, false), steering)
  far.add(solid(piece(low.body), paint), window(solid(piece([low.glass]), glass)))
  const wheels = []
  for (const x of [VAN.front, VAN.back]) for (const e of [-1, 1]) {
    const pivot = new THREE.Group(), spin = new THREE.Group(), w = solid(rim, paint, false)
    pivot.position.set(x, VAN.r, e * VAN.track); if (e < 0) w.rotation.y = Math.PI
    spin.add(w); pivot.add(spin); pivot.userData.spin = spin; wheels.push(pivot); car.add(pivot)
  }
  exterior.add(detailed(near, far, 'van')); hull.add(exterior); car.add(hull)
  const driver = createVanDriver(paint, g => relit(g)), seat = { q: { kind: 'van' }, near }
  handles(car, rear => {
    const stop = new THREE.Mesh(mergeGeometries([-1, 1].map(e => new THREE.PlaneGeometry(.06, .28).rotateY(-Math.PI / 2).translate(-2.67, 1.34, e * .89))), rear)
    const lit = new THREE.Mesh(mergeGeometries([-1, 1].map(e => disc(2.606, .8, e * .76, .05, Math.PI / 2))), MAT.ledLamp); lit.visible = false
    exterior.add(stop, lit)
    return { ride: 'van', exterior, hull, wheels, wheelRadius: VAN.r, halfLen: 2.66, roofY: 2.2, damageMeshes: [bodyMesh], eye: VAN.eye, lit, tilt: q => rock(hull, q), sits: on => driver(on ? seat : null, true), body, glassOf: pane, steer }
  })
  addBeams(car, 2.6, .76, .8, true)
  exterior.add(...car.userData.flare)
  return car
}

// the bicycle: its hull leans about the line it stands on, and all of it is seen from the saddle too
export function nasteBike() {
  const { paint, stick, L } = lazy(), car = new THREE.Group(), hull = new THREE.Group(), near = new THREE.Group(), exterior = new THREE.Group()
  // (the fork's own frame: its pivot on the head, leaning back)
  const hang = new THREE.Matrix4().makeTranslation(BIKE.head[0], BIKE.head[1], 0).multiply(new THREE.Matrix4().makeRotationZ(BIKE.tilt)), unhang = hang.clone().invert()
  const head = new THREE.Group(), fork = new THREE.Group(), forkMesh = solid(piece(buildFork()).applyMatrix4(unhang), paint)
  head.matrixAutoUpdate = false; head.matrix.copy(hang); head.add(fork)
  const wheelGeo = piece(buildBikeWheel()), front = solid(wheelGeo, paint), back = solid(wheelGeo, paint), crank = solid(piece(buildCrank()), paint, false)
  front.position.set(BIKE.front, BIKE.r, 0).applyMatrix4(unhang); back.position.set(BIKE.back, BIKE.r, 0); crank.position.set(...BIKE.crank, 0)
  const lit = new THREE.Mesh(disc(.596, BIKE.lamp[1], 0, .04, Math.PI / 2).applyMatrix4(unhang), MAT.lamp); lit.visible = false
  fork.add(forkMesh, front, lit)
  near.add(solid(piece(buildFrame()), paint), solid(bikeStickers(L), stick, false), head, back, crank)
  const far = new THREE.Group(); far.add(solid(piece(buildFarBike()), paint))
  hull.add(detailed(near, far, 'bike'), exterior); car.add(hull)
  handles(car, () => ({
    ride: 'bike', exterior, hull, wheelRadius: BIKE.r, halfLen: .9, roofY: 1, eye: BIKE.eye, lit,
    tilt: q => tilt(hull, q),
    // distance rolled (metres), and the handlebar
    roll(distance, steer, pedalling) {
      const a = distance / BIKE.r
      front.rotation.z -= a; back.rotation.z -= a; if (pedalling) crank.rotation.z -= a * .42
      fork.rotation.y = steer
    },
  }))
  addBeams(car, .6, .3, BIKE.lamp[1], true)
  for (const q of car.userData.flare) q.position.z = 0
  return car
}

// What is seen from its seat (cockpit.js createCockpit): the van's cab with its dash; from the saddle there is nothing more
// than the bicycle itself. Its group hangs in the model's hull
export function rideCockpit(car) {
  const u = car.userData, group = new THREE.Group(), windscreen = { update() {} }
  if (u.ride === 'bike') return { group, eye: u.eye, windscreen, update() {} }
  const { paint, glass } = materials(), clear = new THREE.MeshBasicMaterial({ color: 0x9fb4bc, transparent: true, opacity: .05, depthWrite: false })
  // (what a crash bends is the outside: its own copy of the sheet metal, as it was)
  const body = u.body.clone(), rest = u.restGeo?.[0]
  if (rest) for (const [name, k] of [['position', 'pos'], ['normal', 'norm'], ['color', 'col']]) body.attributes[name].array.set(rest[k])
  glass.dispose(); nearEye(paint); nearEye(clear)
  const pane = new THREE.Mesh(u.glassOf, clear), steering = new THREE.Mesh(u.steer, paint)
  pane.renderOrder = 4
  steering.position.set(...VAN.wheel); steering.rotation.order = 'ZXY'; steering.rotation.z = -VAN.lean
  // (the dash is painted and turned by rides.js, in the refinery's kind of geometry)
  const plain = nearEye(new THREE.MeshBasicNodeMaterial()); plain.colorNode = attribute('col', 'vec4').rgb.pow(2)
  const dim = [], dash = dashboard({
    paint: plain,
    picture(tex) { const m = nearEye(new THREE.MeshBasicNodeMaterial()); m.colorNode = vec4(texture(tex, uv()).rgb, 1); dim.push(m); return m },
  })
  group.add(new THREE.Mesh(body, paint), pane, steering, dash.group)
  const q = { v: 0, rpm: 0, gear: 1, lights: false, brake: false }
  return {
    group, eye: u.eye, windscreen,
    update(c) {
      steering.rotation.x = -c.steer * STEERED
      q.v = c.v * 1.35; q.rpm = c.box.rpm / 4150; q.gear = Math.max(1, c.box.gear); q.lights = c.box.lights; q.brake = !!c.braking
      dash.update(q)
    },
  }
}

export const RIDES = { van: nasteVan, bike: nasteBike }
