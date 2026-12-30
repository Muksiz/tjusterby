// Display the rooms joined by swimroute.js together. Render relative to the occupied room so water,
// sunlight and reflections can keep using the hall's baked coordinates. The player camera stays in world space.
import * as THREE from 'three/webgpu'
import { slidingDoors } from '../../assets/bath/doors.js'
import { fillRect } from './bathsight.js'
import { wings } from '../../story/swimroute.js'
import { ROOM_IDS, ROOMS } from './bathplan.js'

export function shiftingHall(route, rooms) {
  const door = slidingDoors(rooms), view = new THREE.PerspectiveCamera()
  const up = new THREE.Vector3(0, 1, 0)
  // A new neighbour can extend right through the lawn or a row of houses. Cut that volume out of the
  // town only, including the space between the two door frames. The planes face away from the room.
  const town = new THREE.ClippingGroup(), bounds = new THREE.Box3()
  town.clipIntersection = true
  const planes = town.clippingPlanes = [new THREE.Plane(), new THREE.Plane(), new THREE.Plane(), new THREE.Plane()]
  function clearSite(link) {
    if (!link) { planes[0].setComponents(1, 0, 0, 1e5); return }
    const { id, p, q } = link, b = ROOMS[id].box, group = rooms[id].group
    bounds.min.set(b[0], 0, b[2]); bounds.max.set(b[1], 0, b[3])
    if (wings[id]) {
      const w = ROOMS[wings[id]].box
      bounds.min.x = Math.min(b[0], w[0]); bounds.min.z = Math.min(b[2], w[2])
      bounds.max.x = Math.max(b[1], w[1]); bounds.max.z = Math.max(b[3], w[3])
    }
    group.updateMatrix()
    bounds.applyMatrix4(group.matrix).expandByScalar(.3 + (p.hi - p.lo + q.hi - q.lo) / 2)
    planes[0].setComponents(-1, 0, 0, bounds.min.x)
    planes[1].setComponents(1, 0, 0, -bounds.max.x)
    planes[2].setComponents(0, 0, -1, bounds.min.z)
    planes[3].setComponents(0, 0, 1, -bounds.max.z)
  }
  let previous, attached
  function place(id, x, y, z, angle) {
    const group = rooms[id].group
    group.position.set(x, y, z); group.rotation.y = angle
    if (wings[id]) place(wings[id], x, y, z, angle)
  }
  function show(id, seen, rects) {
    seen.add(id); fillRect(rects[id])
    if (wings[id]) show(wings[id], seen, rects)
  }
  return {
    view, town,
    layout(seen, rects) {
      const { room, link, base } = route
      if (previous !== room || attached !== link) {
        if (attached) place(attached.id, 0, 0, 0, 0)
        if (link) {
          const f = link.other, dx = f.x - base.x, dz = f.z - base.z
          place(link.id, base.c * dx - base.s * dz, f.y - base.y, base.s * dx + base.c * dz, f.yaw - base.yaw)
        }
        clearSite(link)
        for (const id of ROOM_IDS) {
          rooms[id].extra.fixed.visible = !room
          door(id, !!room, null, null)
        }
        previous = room; attached = link
      }
      if (!room) return
      seen.clear()
      show(room, seen, rects)
      if (link) {
        show(link.id, seen, rects)
        door(room, true, link.p, link)
        door(link.id, true, link.q, link)
      }
    },
    reflect(set) {
      if (!route.room) return
      set.clear()
      set.add(route.room)
      if (wings[route.room]) set.add(wings[route.room])
      if (route.link) { set.add(route.link.id); if (wings[route.link.id]) set.add(wings[route.link.id]) }
    },
    camera(camera) {
      const { x, y, z, yaw } = route.base
      camera.near = view.near; camera.far = view.far; camera.updateProjectionMatrix()
      camera.position.copy(view.position).applyAxisAngle(up, yaw)
      camera.quaternion.copy(view.quaternion)
      camera.position.x += x; camera.position.y += y; camera.position.z += z
      camera.rotateOnWorldAxis(up, yaw)
      camera.updateMatrixWorld()
    },
  }
}
