// Parked BMW R 1250 GS (Rallye-style blue/white/red), front wheel along +x. Lean the bike onto its side stand before placing it.
// Built from ellipsoids, capsules and tapered tubes so the tank, beak, cylinder heads and cases read round.
import * as THREE from 'three/webgpu'
import { cyl, merge, part, wheel } from '../../world/kit.js'

export function parkedGS() {
  const rubber = 0x181a20, alloy = 0xbfc6ca, motor = 0x515863, gold = 0xe4ae45, dark = 0x2a2e35
  const blue = 0x1350ac, red = 0xe32c34, white = 0xf9faf8, steel = 0x8d959a
  const parts = []
  const UP = new THREE.Vector3(0, 1, 0)
  // Rounded blob: unit sphere scaled to half-extents (a, b, c) along x, y, z.
  const blob = (color, x, y, z, a, b, c, rz = 0, ry = 0) => {
    parts.push(part(new THREE.SphereGeometry(1, 10, 7), color, { x, y, z, rz, ry, sx: a, sy: b, sz: c }))
  }
  // Tapered tube between two points, with rounded joints when `ends` is set.
  const tube = (color, r0, a, b, r1 = r0, seg = 8) => {
    const start = new THREE.Vector3(...a), delta = new THREE.Vector3(...b).sub(start)
    const rod = cyl(r1, r0, delta.length(), seg)
    rod.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, delta.clone().normalize()))
    parts.push(part(rod, color, start))
  }
  const knuckle = (color, r, p) => parts.push(part(new THREE.SphereGeometry(r, 8, 6), color, { x: p[0], y: p[1], z: p[2] }))

  // Wheels: fat knobby tyre, gold spoked rim, hub and brake disc.
  for (const x of [-.96, .96]) {
    const r = x > 0 ? .43 : .41
    parts.push(part(new THREE.TorusGeometry(r - .1, .1, 10, 32), rubber, { x, y: r }))
    parts.push(part(new THREE.TorusGeometry(r - .2, .022, 6, 32), gold, { x, y: r }))
    for (let i = 0; i < 10; i++) {
      const t = i * Math.PI / 10, dx = Math.cos(t) * (r - .2), dy = Math.sin(t) * (r - .2)
      tube(alloy, .008, [x - dx, r - dy, 0], [x + dx, r + dy, 0], .008, 4)
    }
    parts.push(part(wheel(.12, .12), motor, { x, y: r }), part(wheel(.09, .035), steel, { x, y: r, z: .08 }))
    parts.push(part(new THREE.CylinderGeometry(r * .62, r * .62, .012, 20).rotateX(Math.PI / 2), steel, { x, y: r, z: -.075 }))
  }

  // Front end: telelever fork in gold, rounded beak fender, round headlight with mask.
  for (const s of [-1, 1]) {
    tube(gold, .038, [.96, .43, s * .15], [.62, 1.3, s * .15], .046)
    tube(dark, .05, [.7, 1.07, s * .15], [.6, 1.34, s * .15], .056)
    knuckle(dark, .056, [.6, 1.34, s * .15])
    // Hand guards, mirrors and brake levers.
    tube(rubber, .02, [.5, 1.46, s * .4], [.52, 1.5, s * .62], .018)
    blob(blue, .5, 1.56, s * .6, .07, .1, .02, .3)
    tube(steel, .01, [.52, 1.47, s * .5], [.4, 1.7, s * .55], .008, 5)
    blob(dark, .38, 1.74, s * .55, .05, .035, .08)
  }
  parts.push(part(new THREE.CylinderGeometry(.034, .034, 1.3, 8).rotateX(Math.PI / 2), rubber, { x: .54, y: 1.46 }))
  blob(blue, 1.08, .97, 0, .3, .075, .13, -.4)         // beak
  blob(white, .88, .93, 0, .2, .04, .12, -.2)
  blob(dark, .78, 1.28, 0, .06, .2, .16, .1)            // fork cover / headlight holder
  parts.push(part(new THREE.CylinderGeometry(.115, .115, .13, 16).rotateZ(Math.PI / 2 - .12), rubber, { x: .91, y: 1.27 }))
  parts.push(part(new THREE.CylinderGeometry(.088, .088, .02, 16).rotateZ(Math.PI / 2 - .12), 0xffedb5, { x: .98, y: 1.27 }))
  blob(rubber, .85, 1.46, 0, .09, .1, .13, 0)           // gauge pod
  // Tall adjustable windscreen.
  blob(0x88bbca, .78, 1.58, 0, .03, .26, .2, .38)

  // Frame, boxer engine and drivetrain.
  blob(rubber, -.02, .4, 0, .42, .24, .2)               // crankcase / gearbox
  blob(alloy, .02, .27, 0, .34, .09, .2)                // sump
  blob(motor, -.28, .46, 0, .22, .2, .19)               // gearbox
  tube(motor, .06, [.2, .6, 0], [-.55, .38, .02], .08, 10)
  for (const s of [-1, 1]) {
    // Cylinder heads stick out sideways like real boxer pots, with valve covers.
    parts.push(part(new THREE.CylinderGeometry(.15, .16, .3, 14).rotateX(Math.PI / 2), alloy, { x: .17, y: .56, z: s * .39 }))
    parts.push(part(new THREE.CylinderGeometry(.14, .14, .06, 14).rotateX(Math.PI / 2), motor, { x: .17, y: .56, z: s * .57 }))
    blob(motor, .17, .56, s * .5, .13, .12, .08)
    for (let i = 0; i < 4; i++) parts.push(part(new THREE.CylinderGeometry(.14 + i * .004, .14 + i * .004, .012, 14).rotateX(Math.PI / 2), steel, { x: .17, y: .56, z: s * (.28 + i * .05) }))
    // Red trellis frame and rear subframe.
    tube(red, .028, [.5, 1.2, s * .17], [.06, .68, s * .17])
    tube(red, .028, [.06, .68, s * .17], [-.3, .64, s * .17])
    tube(red, .028, [-.3, .64, s * .17], [-.85, 1.0, s * .17])
    tube(red, .024, [.5, 1.2, s * .17], [-.2, 1.04, s * .17])
    // Crash bars.
    tube(alloy, .026, [-.12, .46, s * .5], [.49, .46, s * .5])
    tube(alloy, .026, [.49, .46, s * .5], [.55, .98, s * .3])
    knuckle(alloy, .026, [.49, .46, s * .5])
    // Tank sides with the blue/white roundel badges.
    for (let i = 0; i < 4; i++) {
      const badge = new THREE.CircleGeometry(.07, 12, i * Math.PI / 2, Math.PI / 2)
      parts.push(part(badge, i % 2 ? white : blue, { x: .4, y: 1.1, z: s * .3, ry: s < 0 ? Math.PI : 0 }))
    }
    // Cases: rounded aluminium panniers with a lid and tail light bits.
    blob(alloy, -.93, .72, s * .37, .3, .21, .15)
    blob(motor, -.93, .92, s * .37, .3, .05, .15)
    blob(red, -1.2, .98, s * .3, .035, .05, .07)
    // Footpegs and rear suspension.
    tube(steel, .016, [-.02, .26, s * .22], [-.02, .26, s * .42], .016, 6)
    tube(steel, .02, [-.9, .42, s * .13], [-.9, .96, s * .13])
  }
  // Right-side exhaust can and paralever shaft drive.
  parts.push(part(new THREE.CylinderGeometry(.055, .055, .58, 12).rotateZ(Math.PI / 2 - .12), steel, { x: -.78, y: .43, z: .26 }))
  tube(steel, .045, [.12, .38, .28], [-.45, .42, .28], .05)
  tube(motor, .042, [-.25, .38, -.18], [-.94, .4, -.18], .035)
  tube(motor, .03, [-.25, .38, .19], [-.95, .41, .19], .03)

  // Tank, a fat rounded teardrop in blue with a white flank stripe and red pinstripe.
  blob(blue, .38, 1.05, 0, .38, .24, .26, .12)
  blob(white, .38, 1.12, 0, .3, .08, .27, .12)
  blob(red, .36, 1.0, 0, .3, .03, .27, .12)
  blob(rubber, .46, 1.22, 0, .1, .05, .12, .12)         // filler cap
  // Seats: rounded two-tone dual seat, black rider seat with a grey passenger part.
  blob(rubber, -.2, 1.0, 0, .38, .09, .2, -.03)
  blob(dark, -.72, 1.1, 0, .3, .08, .21, .05)
  blob(red, -.73, 1.0, 0, .35, .05, .17)
  blob(alloy, -1.08, 1.09, 0, .2, .03, .2)              // luggage rack
  tube(steel, .015, [-.88, 1.1, -.2], [-1.25, 1.09, -.15], .015, 6)
  tube(steel, .015, [-.88, 1.1, .2], [-1.25, 1.09, .15], .015, 6)
  blob(rubber, -1.27, 1.0, 0, .08, .06, .16)            // tail
  blob(red, -1.34, .97, 0, .03, .04, .09)

  // Side stand.
  tube(rubber, .03, [-.25, .48, .21], [-.42, .098, .51], .025)
  return merge(parts).rotateX(.16)
}
