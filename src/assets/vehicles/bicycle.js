// A parked bicycle along x, front wheel towards +x, standing on y = 0: two open wheels, a frame in its colour, a saddle
// and bars. Its parts, for the caller to place and merge (the market's hoops, the bus station's rack).
import * as THREE from 'three/webgpu'
import { part, cyl, ball } from '../../world/kit.js'

const R = .31, STEEL = 0x9aa0a4, UP = new THREE.Vector3(0, 1, 0)
// a round tube from a to b
function tube(a, b, r, color) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = cyl(r, r, d.length(), 4)
  return part(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())), color, { x: a[0], y: a[1], z: a[2] })
}

export function bicycle(color) {
  const back = [-.5, R, 0], front = [.52, R, 0], crank = [-.02, .3, 0], seat = [-.16, .9, 0], head = [.38, .88, 0]
  return [
    ...[back, front].flatMap(([x, y]) => [
      part(new THREE.TorusGeometry(R, .028, 4, 14), 0x1d1d1f, { x, y }),
      part(cyl(.03, .03, .08, 6).translate(0, -.04, 0).rotateX(Math.PI / 2), STEEL, { x, y }),
    ]),
    tube(back, seat, .022, color), tube(seat, crank, .022, color), tube(crank, back, .022, color),
    tube(seat, head, .022, color), tube(crank, head, .026, color),
    tube(head, front, .018, STEEL), tube(seat, [-.18, 1, 0], .015, STEEL),
    part(ball(.07, 0), 0x2a2622, { x: -.19, y: 1.02, sx: 1.8, sy: .5 }),
    tube([.38, .93, -.24], [.38, .93, .24], .014, 0x2a2a2e),
  ]
}
