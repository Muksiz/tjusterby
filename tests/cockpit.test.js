import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { createCockpit } from '../src/assets/vehicles/cockpit.js'
import { createWindscreen } from '../src/assets/vehicles/windscreen.js'
import { createCar } from '../src/world/walk.js'

for (const kind of ['m5', 'supra', 'avant', 'passat']) {
  test(`${kind}: no way to see out through the car when looking back over either shoulder`, () => {
    const { group, eye } = createCockpit(kind), ray = new THREE.Raycaster(), at = new THREE.Vector3(...eye), rad = Math.PI / 180
    group.updateMatrixWorld()
    const open = []
    // (yaw from straight ahead, as far as a wide window shows with the head turned all the way; below the windows' sills)
    for (const s of [-1, 1]) for (let yaw = 50; yaw <= 136; yaw += 4) for (let pitch = s > 0 ? -18 : -42; pitch >= -80; pitch -= 4) {
      const c = Math.cos(pitch * rad)
      ray.set(at, new THREE.Vector3(c * Math.cos(yaw * rad), Math.sin(pitch * rad), s * c * Math.sin(yaw * rad)))
      if (!ray.intersectObject(group).length) open.push([s * yaw, pitch])
    }
    expect(open).toEqual([])
  })

  test(`${kind}: everything inside is placed from the eye in 64 bits, so it holds still far out on the E18`, () => {
    const { group } = createCockpit(kind), found = []
    group.add(createWindscreen(kind).group)
    group.traverse(o => { if (o.isMesh) found.push(o.material.contextNode?.value.modelViewMatrix === THREE.TSL.highpModelViewMatrix) })
    expect(found.length).toBeGreaterThan(6)
    expect(found.every(Boolean)).toBe(true)
  })
}

test("the Supra's inside stays three draw calls and leaves out what the driver can't see", () => {
  const { group, screen, eye } = createCockpit('supra'), meshes = []
  group.traverse(o => { if (o.isMesh) meshes.push(o) })
  expect(meshes).toHaveLength(3)
  const trim = meshes.find(m => m !== screen && m.parent === group).geometry.attributes.position
  expect(trim.count / 3).toBeLessThan(26000)
  const t = new THREE.Triangle(), n = new THREE.Vector3(), at = new THREE.Vector3(...eye)
  for (let i = 0; i < trim.count; i += 3) {
    t.setFromAttributeAndIndices(trim, i, i + 1, i + 2).getNormal(n)
    expect(at.clone().sub(t.a).dot(n) > -.0501).toBe(true)
  }
})

test('the driver sees the cluster above the rotating wheel, updated at dashboard cadence', () => {
  const { group, screen, wheel, update } = createCockpit(), car = createCar(0, 0, 0)
  group.updateMatrixWorld()
  const eye = new THREE.Vector3(-.26, 1.273, -.36)
  const ray = new THREE.Raycaster()
  for (const z of [-.49, -.36, -.23, .1]) {
    ray.set(eye, new THREE.Vector3(.505, 1.028, z).sub(eye).normalize())
    expect(ray.intersectObject(group)[0].object === screen).toBe(true)
  }
  ray.set(eye, new THREE.Vector3(1, 0, 0))
  expect(ray.intersectObject(group)).toHaveLength(0)
  update(car, .016)
  const version = screen.material.map.version
  car.steer = -.2
  update(car, .016)
  expect(wheel.rotation.x).toBeGreaterThan(0)
  expect(screen.material.map.version).toBe(version)
  car.steer = .2
  update(car, .1)
  expect(wheel.rotation.x).toBeLessThan(0)
  expect(screen.material.map.version).toBe(version + 1)
})

test('switching view keeps the same driven car and restores its exterior on exit', async () => {
  const { createFirstPerson, FOV } = await import('../src/world/firstperson.js')
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera()
  const keys = { held: new Set(), clear() {} }, roads = []
  const old = document.addEventListener
  document.addEventListener = () => {}
  let fp
  try {
    fp = createFirstPerson({
      scene, camera, keys, hooks: {}, reduce: true, controls: { target: new THREE.Vector3(), update() {} },
      el: { addEventListener() {} }, letGo() {}, ground: () => 0, water: () => false,
      roads: () => roads, segments: () => ({}), solids: () => [], bounds: null,
      weather: { wet: 1 }, winter: () => 0, night: () => 1, fov: f => { camera.fov = f },
    })
  } finally {
    document.addEventListener = old
  }
  fp.setCars({ m5: { x: 2, z: 0, h: Math.PI / 2 }, supra: null })
  fp.enter(0, 0)
  fp.toggleCar()
  fp.frame(.016)
  const model = scene.children[0], car = fp.driven
  // (what presses the grass down: pressed.js)
  expect(fp.models).toEqual([model])
  const children = model.children.length - 1
  // (one gets in to the driver's own view)
  expect(fp.cockpit).toBe(true)
  expect(model.userData.exterior.visible).toBe(false)
  expect(model.userData.flare.every(f => f.parent === model.userData.exterior)).toBe(true)
  const [beam] = model.userData.beam
  expect(beam.visible && beam.parent === model).toBe(true)
  expect(beam.material.userData.rows.laid).toBe(true)
  expect(camera.fov).toBe(FOV.cockpit)
  expect(camera.getWorldDirection(new THREE.Vector3()).z).toBeLessThan(-.95)
  expect(car.grip).toBeCloseTo(.74)
  expect(model.children.length).toBe(children + 1)
  fp.toggleView()
  fp.frame(.016)
  expect(camera.fov).toBe(FOV.drive)
  expect(model.userData.flare.some(f => f.visible)).toBe(false)
  expect(fp.driven === car).toBe(true)
  expect(model.userData.exterior.visible).toBe(true)
  fp.toggleView()
  expect(model.children.length).toBe(children + 1)
  fp.toggleView()
  car.v = 10
  keys.held.add('back')
  fp.frame(.016)
  const reflection = scene.children.at(-1)
  expect(reflection.material.blending).toBe(THREE.AdditiveBlending)
  expect(reflection.visible).toBe(true)
  keys.held.clear()
  fp.frame(.016)
  expect(reflection.visible).toBe(false)
  fp.toggleView()
  car.box.charge = .54
  car.box.dsc = 1
  car.box.rpm = 4500
  car.box.launch = true
  fp.toggleCar()
  expect(fp.driven).toBeNull()
  expect(fp.audibleCar === car).toBe(true)
  expect(fp.engineDistance).toBeGreaterThan(0)
  expect(car.box.rpm).toBe(750)
  expect(car.box.charge).toBe(.54)
  expect(car.box.dsc).toBe(1)
  expect(car.box.launch).toBe(false)
  expect(fp.cockpit).toBe(false)
  expect(model.userData.exterior.visible).toBe(true)
  fp.toggleCar()
  expect(fp.driven === car).toBe(true)
  expect(fp.cockpit).toBe(true)
  expect(fp.engineDistance).toBe(0)
  fp.leave(true)
  expect(fp.audibleCar).toBeNull()
})

test("the camera chosen with C is the next car's too, whichever it is, and getting out chooses nothing", async () => {
  const { createFirstPerson } = await import('../src/world/firstperson.js')
  const old = document.addEventListener, camera = new THREE.PerspectiveCamera(), carView = { outside: false }
  document.addEventListener = () => {}
  let fp
  try {
    fp = createFirstPerson({
      scene: new THREE.Scene(), camera, carView, keys: { held: new Set(), clear() {} }, hooks: {}, reduce: true, controls: { target: new THREE.Vector3(), update() {} },
      el: { addEventListener() {} }, letGo() {}, ground: () => 0, water: () => false,
      roads: () => [], segments: () => ({}), solids: () => [], bounds: null,
      weather: { wet: 0 }, winter: () => 0, night: () => 0, fov: f => { camera.fov = f },
    })
  } finally {
    document.addEventListener = old
  }
  fp.setCars({ m5: { x: 2, z: 0, h: 0 }, supra: { x: 60, z: 0, h: 0 } })
  // (what the car is seen from, a frame after getting in: the eye is in it, or well behind it)
  const from = kind => { fp.leave(true); expect(fp.drive(kind, true)).toBe(true); fp.frame(.016); return Math.hypot(camera.position.x - fp.driven.x, camera.position.z - fp.driven.z) }
  expect(from('m5')).toBeLessThan(1.5); expect(fp.cockpit).toBe(true)
  fp.toggleCar(); expect(carView.outside).toBe(false)
  fp.toggleCar(); fp.toggleView(); expect(carView.outside).toBe(true)
  fp.toggleCar(); fp.toggleCar(); expect(fp.cockpit).toBe(false)
  expect(from('supra')).toBeGreaterThan(3); expect(fp.cockpit).toBe(false)
  fp.toggleView(); expect([fp.cockpit, carView.outside]).toEqual([true, false])
  expect(from('m5')).toBeLessThan(1.5)
  fp.leave(true)
})

test('the M5 cluster uses English for all driving conditions and surfaces', () => {
  const create = document.createElement, labels = new Set(), car = createCar(0, 0, 0)
  document.createElement = () => {
    const canvas = create('canvas'), ctx = create('canvas').getContext('2d')
    canvas.getContext = () => new Proxy(ctx, {
      get: (target, key) => key === 'fillText' ? value => { if (typeof value === 'string') labels.add(value) } : target[key],
    })
    return canvas
  }
  let cockpit
  try { cockpit = createCockpit() } finally { document.createElement = create }
  const { update } = cockpit
  for (const [surface, wet, winter] of [['asphalt', 0, 0], ['gravel', 1, 0], ['ground', 0, 1]]) {
    Object.assign(car, { surface, wet, winter })
    update(car, .1)
  }
  expect(labels).toEqual(new Set(['km/h', 'D1', 'M5', 'RPM', 'DSC ON', 'V8  80%', 'POWER', 'Dry', 'Wet', 'Snow',
    'Asphalt', 'Gravel', 'Off-road', 'GRIP', 'SLIP']))
})

test('the M5 cluster keeps road speed during wheelspin and flashes ABS under hard braking', () => {
  const create = document.createElement, seen = [], car = createCar(0, 0, 0)
  document.createElement = () => {
    const canvas = create('canvas'), ctx = create('canvas').getContext('2d')
    canvas.getContext = () => new Proxy(ctx, {
      get: (target, key) => key === 'fillText' ? value => { seen.push(value) } : target[key],
    })
    return canvas
  }
  let cockpit
  try { cockpit = createCockpit() } finally { document.createElement = create }
  const { update } = cockpit
  // Wheelspin must not inflate the speedometer
  car.v = 3 // ~15 km/h
  car.wheelKmh = 78
  car.box.cut = .3
  car.abs = true
  seen.length = 0
  update(car, .09) // flash on (flashT = 0.09 -> floor(0.54) = 0 -> on)
  expect(seen).toContain(15)
  expect(seen).not.toContain(78)
  expect(seen).toContain('ABS')
  expect(seen).toContain('DSC')
  seen.length = 0
  update(car, .1) // flash off (flashT = 0.19 -> floor(1.14) = 1 -> off)
  expect(seen).not.toContain('ABS')
  expect(seen).not.toContain('DSC')
})

test('both cockpits show manual gears (M1..M8) and CC speed', () => {
  for (const kind of ['m5', 'supra']) {
    const create = document.createElement, seen = [], car = createCar(0, 0, 0, 0, kind)
    document.createElement = () => {
      const canvas = create('canvas'), ctx = create('canvas').getContext('2d')
      canvas.getContext = () => new Proxy(ctx, {
        get: (target, key) => key === 'fillText' ? value => { seen.push(value) } : target[key],
      })
      return canvas
    }
    let cockpit
    try { cockpit = createCockpit(kind) } finally { document.createElement = create }
    car.box.cruise = 90
    cockpit.update(car, .1)
    expect(seen).toContain('D1')
    expect(seen).toContain('CC 90')
    seen.length = 0
    car.box.cruise = 0
    car.box.manual = true
    car.box.gear = 4
    cockpit.update(car, .1)
    expect(seen).toContain('M4')
    expect(seen).not.toContain('CC 90')
  }
})
