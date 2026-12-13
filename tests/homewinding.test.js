// The house styles' models: roofs that face outwards (a face wound the wrong way is culled, and the house looks
// open) and joinery with some depth to it.
import { test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { homeGeos, homeSteps, SKIRT } from '../src/assets/buildings/homes.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'

// where a ray from outside, along `axis` towards the middle, first meets a front face of the geometry
function firstHit(geo, axis, side, y) {
  const from = new THREE.Vector3(0, y, 0)
  from[axis] = side * 50
  const to = new THREE.Vector3()
  to[axis] = -side
  const hit = new THREE.Raycaster(from, to).intersectObject(new THREE.Mesh(geo, new THREE.MeshBasicMaterial()))[0]
  return hit ? hit.point[axis] * side : null
}

// the styles with a gable at both ends of their main roof: the axis the ridge runs along
const GABLED = { stuga: 'x', aframe: 'z', frontman: 'z', allmoge: 'x', mansard: 'x', gambrel: 'x', bungalow: 'x', nordic: 'x', parhus: 'x', lamell: 'x' }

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
  trim.computeBoundingBox()
  expect(trim.boundingBox.max.z).toBeCloseTo(d / 2 + .2, 4)
  expect(trim.boundingBox.min.z).toBeCloseTo(-d / 2 - .2, 4)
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
