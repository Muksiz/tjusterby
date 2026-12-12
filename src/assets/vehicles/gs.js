// Parked BMW R 1250 GS, front wheel along +x. Lean the bike onto its side stand before placing it.
import * as THREE from 'three/webgpu'
import { box, cyl, merge, part, wheel } from '../../world/kit.js'

export function parkedGS() {
  const rubber = 0x181a20, alloy = 0xbfc6ca, motor = 0x515863, gold = 0xe4ae45
  const blue = 0x1350ac, red = 0xe32c34, white = 0xf9faf8
  const parts = []
  const panel = (color, x, y, z, w, h, d, rz = 0) => {
    parts.push(part(box(w, h, d), color, { x, y, z, rz }))
  }
  const tube = (color, radius, a, b) => {
    const start = new THREE.Vector3(...a), delta = new THREE.Vector3(...b).sub(start)
    const rod = cyl(radius, radius, delta.length(), 6)
    rod.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()))
    parts.push(part(rod, color, start))
  }
  for (const x of [-.96, .96]) {
    const r = x > 0 ? .43 : .41
    parts.push(part(new THREE.TorusGeometry(r - .095, .095, 6, 20), rubber, { x, y: r }))
    parts.push(part(new THREE.TorusGeometry(r - .19, .026, 4, 20), gold, { x, y: r }))
    for (let i = 0; i < 6; i++) {
      const t = i * Math.PI / 6, dx = Math.cos(t) * (r - .19), dy = Math.sin(t) * (r - .19)
      tube(alloy, .012, [x - dx, r - dy, 0], [x + dx, r + dy, 0])
    }
    parts.push(part(wheel(.14, .12), motor, { x, y: r }), part(wheel(.066, .33), alloy, { x, y: r }))
  }
  panel(motor, -.52, .35, 0, 1, .14, .2, .08)
  panel(rubber, 0, .38, 0, .75, .53, .42)
  panel(alloy, .04, .32, 0, .64, .09, .43)
  panel(blue, .31, .87, 0, .68, .47, .55, .12)
  panel(white, .68, 1.05, 0, .48, .3, .46, .16)
  panel(blue, 1.01, 1.13, 0, .62, .09, .35, -.13)
  panel(rubber, .9, 1.21, 0, .22, .21, .42)
  panel(0xffedb5, 1.015, 1.24, 0, .03, .14, .36)
  panel(0x88bbca, .84, 1.42, 0, .055, .46, .39, .35)
  panel(white, .94, .92, 0, .53, .06, .25, -.07)
  panel(rubber, -.28, .98, 0, .68, .13, .39)
  panel(rubber, -.85, 1.08, 0, .55, .13, .44)
  panel(red, -.85, .96, 0, .73, .12, .4)
  panel(alloy, -1.16, 1.07, 0, .32, .055, .5)
  panel(red, -1.26, .97, 0, .1, .09, .31)
  tube(rubber, .035, [.5, 1.45, -.62], [.5, 1.45, .62])
  for (const s of [-1, 1]) {
    tube(gold, .044, [.96, .43, s * .14], [.55, 1.46, s * .14])
    tube(red, .04, [-.88, 1, s * .17], [-.19, .48, s * .17])
    tube(red, .04, [-.19, .48, s * .17], [.06, 1.04, s * .17])
    // Opposed cylinder heads, crash bars and the blue/white tank roundels.
    panel(alloy, .17, .54, s * .32, .4, .27, .33)
    panel(motor, .17, .58, s * .49, .31, .19, .045)
    tube(alloy, .026, [-.12, .46, s * .46], [.49, .46, s * .46])
    tube(alloy, .026, [.49, .46, s * .46], [.49, .95, s * .23])
    panel(white, .26, 1.01, s * .28, .56, .19, .03, .23)
    panel(red, .3, .96, s * .3, .48, .065, .025, .23)
    parts.push(part(wheel(.095, .04), rubber, { x: .42, y: 1.17, z: s * .31 }))
    for (let i = 0; i < 4; i++) {
      const badge = new THREE.CircleGeometry(.071, 5, i * Math.PI / 2, Math.PI / 2)
      parts.push(part(badge, i % 2 ? white : blue, { x: .42, y: 1.17, z: s * .333, ry: s < 0 ? Math.PI : 0 }))
    }
    tube(rubber, .018, [.5, 1.45, s * .39], [.48, 1.71, s * .54])
    panel(rubber, .48, 1.68, s * .54, .08, .11, .18)
    panel(white, .57, 1.41, s * .51, .08, .12, .25)
    panel(alloy, -.91, .69, s * .37, .56, .41, .29)
    panel(rubber, -.91, 1.08, s * .37, .59, .06, .32)
    panel(red, -1.2, .94, s * .37, .025, .08, .19)
  }
  tube(rubber, .03, [-.25, .48, .21], [-.42, .098, .51])
  return merge(parts).rotateX(.16)
}
