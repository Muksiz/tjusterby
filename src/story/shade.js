// One translucent surface on the main board only. No depth writes, picking or collision.
import * as THREE from 'three/webgpu'
import { REGIONS } from './regions.js'

export function storyShade(clear) {
  const shapes = REGIONS.filter(r => !clear.includes(r.id)).map(r =>
    new THREE.Shape(r.poly.map(([x, z]) => new THREE.Vector2(x, -z))))
  const geometry = new THREE.ShapeGeometry(shapes)
  geometry.rotateX(-Math.PI / 2)
  const shade = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: 0x070d12, transparent: true, opacity: .7, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
  }))
  shade.renderOrder = 10000
  shade.raycast = () => {}
  return shade
}
