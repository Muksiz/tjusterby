// Borgå Simhall on the real map (src/assets/buildings/swimHall.js, put there by src/world/sites.js): it stands on the slope
import '../scripts/lib/canvas-stub.js'
import { afterAll, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
import { swimHall } from '../src/assets/buildings/swimHall.js'
import { HALL_TURN } from '../src/world/bathentry.js'
import { SITES } from '../src/world/land.js'

afterAll(restoreMap)

test('no gap under it: right over the ground, all the way round, there is wall', () => {
  const { L } = mainMap(), [x, z] = SITES.swim, hall = swimHall(), ray = new THREE.Raycaster(), W = 12.5, D = 8
  hall.position.set(x, L.height(x, z), z); hall.rotation.y = HALL_TURN; hall.updateMatrixWorld(true)
  const open = [], look = (u, v, du, dv) => {
    // (from half a metre outside the wall, inwards)
    const from = hall.localToWorld(new THREE.Vector3(u, 0, v)), dir = new THREE.Vector3(du, 0, dv).transformDirection(hall.matrixWorld)
    const foot = from.clone().addScaledVector(dir, .5)
    from.y = L.height(foot.x, foot.z) + .05; ray.set(from, dir); ray.far = 1.2
    if (!ray.intersectObject(hall, true).length) open.push([u, v])
  }
  for (let u = -W + .1; u < W; u += .5) { look(u, D + .5, 0, -1); look(u, -D - .5, 0, 1) }
  for (let v = -D + .1; v < D; v += .5) { look(W + .5, v, -1, 0); look(-W - .5, v, 1, 0) }
  expect(open).toEqual([])
})
