// The house styles' models: roofs that face outwards (a face wound the wrong way is culled, and the house looks
// open) and joinery with some depth to it.
import { test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { homeGeos, homeModel, homeSteps, SKIRT } from '../src/assets/buildings/homes.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'

// where a ray from outside, along `axis` towards the middle, first meets a front face of the geometry
function firstHit(geo, axis, side, y, x = 0) {
  const from = new THREE.Vector3(x, y, 0)
  from[axis] = side * 50
  const to = new THREE.Vector3()
  to[axis] = -side
  const hit = new THREE.Raycaster(from, to).intersectObject(new THREE.Mesh(geo, new THREE.MeshBasicMaterial()))[0]
  return hit ? hit.point[axis] * side : null
}

// the styles with a gable at both ends of their main roof: the axis the ridge runs along
const GABLED = { stuga: 'x', aframe: 'z', frontman: 'z', allmoge: 'x', mansard: 'x', gambrel: 'x', bungalow: 'x',
  nordic: 'x', parhus: 'x', lamell: 'x', torp: 'x', veranda: 'x', parstuga: 'x', herrgard: 'x', tradgard: 'x', egnahem: 'x' }

for (const [name, axis] of Object.entries(GABLED)) {
  test(`${name}: the gable ends are walls seen from outside`, () => {
    const { w, d, h } = HOME_STYLES[name], half = (axis === 'x' ? w : d) / 2
    const { wall } = homeGeos(name)
    for (const side of [-1, 1]) expect(firstHit(wall, axis, side, h + .2)).toBeCloseTo(half, 4)
  })
}

test('the eaves have an edge seen from outside', () => {
  const { d, h } = HOME_STYLES.stuga, over = .4, rise = 1.3
  const y = h - over * rise / Math.hypot(d / 2, rise) + .1
  const { roof } = homeGeos('stuga')
  for (const side of [-1, 1]) expect(firstHit(roof, 'z', side, y)).toBeGreaterThan(d / 2)
})

test('window sills and frames stand out from the wall', () => {
  const { d } = HOME_STYLES.stuga
  const { trim } = homeGeos('stuga')
  // The planter projects beyond the sill. Sample the sill at its end, clear of the flowers.
  expect(firstHit(trim, 'z', 1, .67, .8)).toBeCloseTo(d / 2 + .27, 4)
  expect(firstHit(trim, 'z', 1, .89, 1.46)).toBeCloseTo(d / 2 + .2, 4)
  expect(firstHit(trim, 'z', -1, .91)).toBeCloseTo(d / 2 + .2, 4)
  expect(firstHit(trim, 'z', 1, 1.4, .8 + .55 + .045)).toBeGreaterThan(d / 2 + .1)
})

test('high walls close both directions of mono-pitch and glass closes the riverside gable', () => {
  for (const [name, side] of [['pulpet', 1], ['solhus', -1]]) {
    const { d, h } = HOME_STYLES[name]
    expect(firstHit(homeGeos(name).wall, 'z', side, h + .42)).toBeCloseTo(d / 2)
  }
  const { d, h } = HOME_STYLES.strandhus, { wall, fixed } = homeGeos('strandhus')
  expect(firstHit(wall, 'z', -1, h + .6, .25)).toBeCloseTo(d / 2)
  expect(firstHit(fixed, 'z', 1, h + .6, .25)).toBeCloseTo(d / 2)
})

test('each unit of the garden row, duplex and timber block has its own stair', () => {
  for (const [name, n] of [['kedja', 3], ['trahus', 2], ['parhus', 2], ['tradgard', 2], ['radhus', 3]]) {
    expect(new Set(homeSteps(name).map(s => s.x)).size).toBe(n)
  }
})

test('the night glass is clear of the walls and the smoke comes from exposed chimney tops', () => {
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
  const p = new THREE.Vector3(), direction = new THREE.Vector3()
  for (const [name, s] of Object.entries(HOME_STYLES)) {
    const { body, lit, flues } = homeModel(name, [{ wall: s.walls[0], roof: s.roofs[0] }])
    const mesh = new THREE.Mesh(body, mat)
    // Sample the centre of each pane triangle from just outside, underneath the porch roof.
    const { position, normal } = lit.attributes
    const ray = new THREE.Raycaster()
    ray.far = .217
    for (let i = 0; i < position.count; i += 3) {
      p.fromBufferAttribute(position, i).add(direction.fromBufferAttribute(position, i + 1))
        .add(direction.fromBufferAttribute(position, i + 2)).divideScalar(3)
      direction.fromBufferAttribute(normal, i)
      ray.set(p.addScaledVector(direction, .22), direction.negate())
      expect(ray.intersectObject(mesh), name).toHaveLength(0)
    }
    ray.far = Infinity
    for (const [x, y, z] of flues) {
      ray.set(p.set(x, y + 10, z), direction.set(0, -1, 0))
      expect(ray.intersectObject(mesh)[0].point.y, name).toBeCloseTo(y, 3)
    }
  }
})

test('every style has steps from its front door down to the foot of the house', () => {
  for (const name of Object.keys(HOME_STYLES)) {
    const flights = homeSteps(name), { fixed } = homeGeos(name), mesh = new THREE.Mesh(fixed, new THREE.MeshBasicMaterial())
    expect(flights.length).toBeGreaterThan(0)
    for (const { x, z0, z1, top } of flights) {
      // (the lowest step is at most a step over the ground a house on a slope may stand out from)
      const hit = new THREE.Raycaster(new THREE.Vector3(x, top, z1 - .1), new THREE.Vector3(0, -1, 0)).intersectObject(mesh)[0]
      expect(z1).toBeGreaterThan(z0)
      expect(hit.point.y).toBeLessThan(-SKIRT + .4)
    }
  }
})
