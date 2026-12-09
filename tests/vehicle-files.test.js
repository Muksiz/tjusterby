// Vehicles drawn in a modelling tool (src/assets/vehicles/, loaded by src/assets/vehicleFiles.js, built by fromFile in
// src/assets/vehicles.js): the lights found by colour, the settings (turn, length, placing on the ground), the bus's
// own file against the code's bus, and the code's model for a kind with no file.
import './canvas-stub.js'
import { describe, test, expect, afterEach } from 'bun:test'
import { readFileSync } from 'fs'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MODELS, buildFromScene, fromFile, LIGHT_COLORS } from '../src/assets/vehicles.js'
import { vehicleFile, setVehicleFile, parseObj } from '../src/assets/vehicleFiles.js'
import { MAT } from '../src/world/kit.js'

// (the model's own shape: its visible meshes, not the headlights' strips or the glows, which are hidden until lit)
const boxOf = o => { const b = new THREE.Box3(); o.updateMatrixWorld(true); o.traverse(c => { if (c.isMesh && c.visible) b.union(new THREE.Box3().setFromObject(c)) }); return b }
const read = async name => {
  const b = readFileSync(new URL(`../src/assets/vehicles/${name}`, import.meta.url))
  return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')).scene
}
const settings = name => JSON.parse(readFileSync(new URL(`../src/assets/vehicles/${name}`, import.meta.url), 'utf8'))
// a box of colour c at (x, y, z), w x h x d, as a modelling tool exports one shape
const shape = (c, [w, h, d], [x, y, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c })); m.position.set(x, y, z); return m }
// a small vehicle in the game's frame (+x forward, y up, +z its right): a body, two headlights, two tail lights,
// an indicator at each front corner
function toyCar() {
  const s = new THREE.Group()
  s.add(shape(0x2f6fb3, [4, 1.2, 1.8], [0, .8, 0]))
  for (const z of [.6, -.6]) s.add(shape(LIGHT_COLORS.head, [.1, .2, .3], [2.05, .9, z]), shape(LIGHT_COLORS.tail, [.1, .2, .3], [-2.05, .9, z]))
  for (const z of [.85, -.85]) s.add(shape(LIGHT_COLORS.blink, [.1, .15, .1], [2.05, 1.2, z]))
  return s
}
const lampsOf = (o, mat) => o.children.filter(c => c.isMesh && c.material === mat)

afterEach(() => setVehicleFile('buss', null))

describe('vehicles from files', () => {
  test('the lights are found by colour, the rest is the body in its own colours', () => {
    const o = buildFromScene(toyCar())
    expect(lampsOf(o, MAT.lamp).length).toBe(1)
    expect(lampsOf(o, MAT.red).length).toBe(1)
    const body = o.children.find(c => c.isMesh && c.material === MAT.vcShiny)
    expect(body.geometry.attributes.color).toBeDefined()
    // the headlights' strips start at the front of the white lamps, as far out as their middles
    expect(o.userData.beam.length).toBe(2)
    expect(o.userData.beam[0].position.x).toBeCloseTo(2.1 + .2, 1)
    expect(Math.abs(o.userData.beam[0].position.z)).toBeCloseTo(.6, 1)
  })
  test('the indicators blink on one side at a time: left on -z, right on +z', () => {
    const o = buildFromScene(toyCar())
    const blinkers = o.children.filter(c => c.isMesh && c.visible && c.material !== MAT.vcShiny && c.material !== MAT.lamp && c.material !== MAT.red)
    expect(blinkers.length).toBe(2)
    const left = blinkers.find(m => boxOf(m).max.z < 0), right = blinkers.find(m => boxOf(m).min.z > 0)
    o.userData.blink(-1, 0)
    expect(left.material.emissive.getHex()).toBeGreaterThan(0)
    expect(right.material.emissive.getHex()).toBe(0)
    o.userData.blink(0, 0)
    expect(left.material.emissive.getHex()).toBe(0)
  })
  test('a light colour a little off still counts; a colour near it does not', () => {
    const s = toyCar()
    s.add(shape(0xfafafa, [.1, .2, .3], [2.05, .5, 0]), shape(0xffb02e, [.1, .2, .3], [2.05, .3, 0]))
    const o = buildFromScene(s)
    const head = lampsOf(o, MAT.lamp)[0], bodyCount = o.children.find(c => c.material === MAT.vcShiny).geometry.attributes.position.count
    // the near-white one joined the headlights; the orange-yellow one (a destination sign's colour) is body
    expect(head.geometry.attributes.position.count).toBe(3 * 36)
    expect(bodyCount).toBe(2 * 36)
  })
  test('a light that comes with vertex colours all alike still counts; a mesh in mixed colours is body', () => {
    const s = toyCar(), lamp = shape(0xffffff, [.1, .2, .3], [2.05, .5, 0]), n = lamp.geometry.attributes.position.count
    lamp.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3))
    const mixed = shape(0xffffff, [.1, .2, .3], [2.05, .3, 0]), mc = new Float32Array(n * 3).fill(1); mc[0] = 0
    mixed.geometry.setAttribute('color', new THREE.BufferAttribute(mc, 3))
    s.add(lamp, mixed)
    const o = buildFromScene(s)
    expect(lampsOf(o, MAT.lamp)[0].geometry.attributes.position.count).toBe(3 * 36)
  })
  test('settings turn a model exported z-up in millimetres to face +x on the ground, at its length', () => {
    // as a CAD tool might give it: z up, in millimetres, and off somewhere
    const s = new THREE.Group(), car = toyCar()
    car.rotation.x = Math.PI / 2; car.scale.setScalar(250); car.position.set(3000, -800, 120)
    s.add(car)
    const o = buildFromScene(s, { rotate: [-90, 0, 0], length: 4.2 })
    const b = boxOf(o)
    expect(b.max.x - b.min.x).toBeCloseTo(4.2, 1)
    expect(b.min.y).toBeCloseTo(0, 2)
    expect((b.min.x + b.max.x) / 2).toBeCloseTo(0, 2)
    expect((b.min.z + b.max.z) / 2).toBeCloseTo(0, 2)
    // still facing +x: the headlights at the front, left indicator still on -z
    expect(o.userData.beam[0].position.x).toBeGreaterThan(2)
    expect(b.max.y - b.min.y).toBeLessThan(b.max.x - b.min.x)
  })
  test('offset moves it after placing; place: false leaves it where the file has it', () => {
    const a = buildFromScene(toyCar(), { offset: [0, .5, 0] })
    expect(boxOf(a).min.y).toBeCloseTo(.5, 2)
    const s = toyCar(); s.position.y = 3
    expect(boxOf(buildFromScene(s, { place: false })).min.y).toBeCloseTo(3.2, 2)
  })
  test('an OBJ from Tinkercad: z up, colours from its material names or the .mtl, one mesh a material', () => {
    // a box body (blue) and two lamps, one object in two materials: as Tinkercad writes them, z up, in millimetres
    const quad = (x0, x1, y0, y1, z) => `v ${x0} ${y0} ${z}\nv ${x1} ${y0} ${z}\nv ${x1} ${y1} ${z}\nv ${x0} ${y1} ${z}`
    const obj = ['mtllib obj.mtl', 'o obj_0', quad(-20, 20, -8, 8, 0), quad(-20, 20, -8, 8, 12), 'usemtl color_3108787',
      'f 1 2 3', 'f 1 3 4', 'f 5 7 6', 'f 5 8 7', 'f 1 5 6', 'f 1 6 2', 'f 3 7 8', 'f 3 8 4',
      'o obj_1', quad(20, 21, -6, -3, 4), quad(20, 21, -6, -3, 6), quad(-21, -20, -6, -3, 4), quad(-21, -20, -6, -3, 6),
      'usemtl color_16777215', 'f 9 10 11', 'f 9 11 12', 'f 13 14 15', 'usemtl tail', 'f 17 18 19', 'f 17 19 20', 'f 21 22 23'].join('\n')
    const sc = parseObj(obj, 'newmtl tail\nKd 1 0 0\n')
    const meshes = []; sc.traverse(o => { if (o.isMesh) meshes.push(o) })
    expect(meshes.map(m => m.material.color.getHex()).sort()).toEqual([0x2f6fb3, 0xff0000, 0xffffff].sort())
    const o = buildFromScene(sc, { obj: true, length: 4 }), b = boxOf(o)
    // stood up (z was up), 4 long along x, the headlights (at +x in the file) at the front
    expect(b.max.y - b.min.y).toBeCloseTo(12 * 4 / 42, 2)
    expect(b.max.x - b.min.x).toBeCloseTo(4, 1)
    expect(lampsOf(o, MAT.lamp).length).toBe(1)
    expect(o.userData.beam[0].position.x).toBeGreaterThan(1.9)
  })
  test('without rotate a model is turned to face +x: its long side along x, the headlights at the front', () => {
    // the toy car built backwards and sideways: headlights towards -z
    const s = new THREE.Group(), car = toyCar(); car.rotation.y = -Math.PI / 2; s.add(car)
    const o = buildFromScene(s), b = boxOf(o)
    expect(b.max.x - b.min.x).toBeGreaterThan(b.max.z - b.min.z)
    expect(o.userData.beam[0].position.x).toBeGreaterThan(2)
    const back = new THREE.Group(), c2 = toyCar(); c2.rotation.y = Math.PI; back.add(c2)
    expect(buildFromScene(back).userData.beam[0].position.x).toBeGreaterThan(2)
    // turn: false leaves it as it is
    expect(buildFromScene(back, { turn: false }).userData.beam[0].position.x).toBeLessThan(-1.5)
  })
  test('a kind with no file is built from the code', () => {
    expect(vehicleFile('buss')).toBeNull()
    expect(fromFile('buss')).toBeNull()
    const o = MODELS.buss()
    expect(o.userData.fromFile).toBeUndefined()
    expect(typeof o.userData.blink).toBe('function')
  })
  test('the bus from its file is the code bus: its size, lamps, beams and indicators', async () => {
    const code = boxOf(MODELS.buss())
    setVehicleFile('buss', await read('buss.glb'), settings('buss.json'))
    const o = MODELS.buss(), b = boxOf(o)
    expect(o.userData.fromFile).toBe(true)
    for (const k of ['x', 'y', 'z']) {
      expect(b.min[k]).toBeCloseTo(code.min[k], 1)
      expect(b.max[k]).toBeCloseTo(code.max[k], 1)
    }
    expect(lampsOf(o, MAT.lamp).length).toBe(1)
    expect(lampsOf(o, MAT.red).length).toBe(1)
    expect(o.userData.beam[0].position.x).toBeCloseTo(5.35 + .2, 1)
    o.userData.blink(1, 0)
    expect(o.children.filter(c => c.isSprite && c.visible).length).toBeGreaterThan(0)
  })
})
