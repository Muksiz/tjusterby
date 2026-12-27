// The kneeling driver from Under raffinaderiet (arkivet-lib/actors.js), seated in Näste's van for rides.js.
// Van coordinates are metres, +x ahead and +z to the driver's right.
import * as THREE from 'three/webgpu'
import { MAT, merge, part } from '../../world/kit.js'
import { between, workerHead } from '../people/worker.js'
import { bakeModel } from './geometry.js'
import { RIM, VAN } from './van.js'

const BLUE = 0x1f4f9c, BAND = 0xf5ac27, GLOVE = 0xd29132

function seatedDriver() {
  const [x, y, z] = VAN.eye, [wx, wy, wz] = VAN.wheel
  const parts = workerHead(1, { hat: 0xe6e1d0, glasses: true, hair: 0x806344 })
  for (const g of parts) g.rotateY(Math.PI / 2).translate(x - .13, y - 1.574, z)
  const oval = (center, sx, sy, sz, color) => parts.push(part(new THREE.SphereGeometry(1, 10, 7), color, { ...center, sx, sy, sz }))
  const jacket = (height, h, r, color) => parts.push(part(new THREE.CylinderGeometry(r, r, h, 14), color, { x: .34, y: height, z, sx: .75 }))
  jacket(1.13, .52, .22, BLUE)
  for (const h of [.96, 1.135]) jacket(h, .053, .225, BAND)
  oval({ x: .34, y: 1.34, z }, .163, .135, .265, BLUE)
  parts.push(part(new THREE.BoxGeometry(.024, .044, .085), 0xe6e1d0, { x: .484, y: 1.32, z: z - .112 }))
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Vector3(.36, 1.36, z + side * .245)
    const elbow = new THREE.Vector3(.64, 1.11, z + side * .285)
    const grip = new THREE.Vector3(wx, wy, wz + side * RIM)
    const cuff = elbow.clone().lerp(grip, .66)
    oval(shoulder, .09, .09, .09, BLUE)
    oval(elbow, .079, .079, .079, BLUE)
    parts.push(between(shoulder, elbow, .088, .078, BLUE), between(elbow, grip, .078, .058, BLUE),
      between(cuff, cuff.clone().lerp(grip, .38), .068, .066, BAND))
    oval(grip, .059, .076, .056, GLOVE)
    oval({ x: wx - .029, y: wy + .028, z: grip.z - side * .042 }, .031, .044, .028, GLOVE)
    const hip = new THREE.Vector3(.34, .91, z + side * .104)
    const knee = new THREE.Vector3(.77, .935, hip.z)
    const ankle = new THREE.Vector3(.98, .59, hip.z)
    parts.push(between(hip, knee, .105, .086, BLUE), between(knee, ankle, .086, .066, BLUE))
    oval(knee, .086, .086, .086, BLUE)
    oval({ x: 1.03, y: .584, z: hip.z }, .14, .069, .076, 0x181b24)
  }
  return bakeModel(new THREE.Mesh(merge(parts), MAT.vc), { gloss: .15 })
}

// One shared mesh follows the occupied cab's suspension. Detach it entirely in first person.
export function createVanDriver(material, keep) {
  let driver
  return (ridden, outside) => {
    const seat = outside && ridden?.q.kind === 'van' ? ridden.near : null
    if (seat) {
      if (!driver) {
        driver = new THREE.Mesh(keep(seatedDriver()), material)
        driver.name = 'vanDriver'
      }
      if (driver.parent !== seat) seat.add(driver)
    } else if (driver?.parent) driver.removeFromParent()
  }
}
