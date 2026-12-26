// Common 3D assembly kit for the archive films. Build rigid pieces in local metres and batch the identical shapes on each moving assembly.
import * as T from 'three'
export const steel = 0x75889a,
  yellow = 0xf5ac27,
  dark = 0x263244,
  white = 0xe6e1d0,
  red = 0xba4329,
  blue = 0x1f4f9c
const cube = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 24),
  ball = new T.SphereGeometry(0.5, 16, 12)
const metal = new T.MeshStandardMaterial({ roughness: 0.72, metalness: 0.085 })
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function piece(g, geom, color, x, y, z, w, h, d) {
  const m = new T.Object3D()
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  const batch = (g.userData.batch ??= new Map())
  if (!batch.has(geom)) batch.set(geom, [])
  batch.get(geom).push([m, color])
  return m
}
export function batch(scene) {
  scene.traverse(g => {
    if (!g.userData.batch) return
    for (const [geom, parts] of g.userData.batch) {
      const mesh = new T.InstancedMesh(geom, metal, parts.length)
      parts.forEach(([m, color], i) => {
        m.updateMatrix()
        mesh.setMatrixAt(i, m.matrix)
        mesh.setColorAt(i, new T.Color(color))
      })
      // Bound the complete load before the cargo animation reduces the instance count.
      mesh.computeBoundingSphere()
      g.add(mesh)
    }
    delete g.userData.batch
  })
}
export const box = (g, color, x, y, z, w, h, d) => piece(g, cube, color, x, y, z, w, h, d)
export const cyl = (g, color, x, y, z, r, h) => piece(g, tube, color, x, y, z, r * 2, h, r * 2)
export const round = (g, color, x, y, z, w, h = w, d = w) => piece(g, ball, color, x, y, z, w, h, d)
export function bar(g, color, a, b, r) {
  const p = new T.Vector3(...a),
    q = new T.Vector3(...b),
    mid = p.clone().lerp(q, 0.5)
  const m = cyl(g, color, ...mid, r, p.distanceTo(q))
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize())
}
const ring = new T.TorusGeometry(1, 0.012, 6, 56)
export function hoop(g, y, r) {
  piece(g, ring, yellow, 0, y, 0, r, r, r).rotation.x = Math.PI / 2
}
export function lanterns(g, points, size = 1) {
  const geo = new T.BufferGeometry().setFromPoints(points.map(p => new T.Vector3(...p)))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { size: { value: size } },
    vertexShader: `uniform float size;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(size*1500./(-p.z),4.,200.);
      }`,
    fragmentShader: `void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(vec3(1.,.66,.25)*(.35*pow(max(0.,1.-r),3.)+1.6*exp(-190.*r*r)),1.);
    }`,
  })
  const lights = new T.Points(geo, material)
  g.add(lights)
  return lights
}
