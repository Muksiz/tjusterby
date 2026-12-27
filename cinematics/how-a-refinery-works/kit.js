// What the model is made of: painted wood, enamel, glass and cotton wool. Small helpers that put one piece at a time on a group.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const cream = 0xf3e8d0, blue = 0x1f4f9c, walnut = 0x6a4027, brown = 0x4a2f20, mustard = 0xd9a62e, orange = 0xe0762c,
  steel = 0x9aa3a6, dark = 0x2c2a2b, red = 0xb8402c, sage = 0xa3a878, sand = 0xdccfae, white = 0xfaf4e6

const shelf = new Map()
export function paint(color, { rough = 0.5, metal = 0, glow = 0, coat = 0, side = T.FrontSide } = {}) {
  const key = [color, rough, metal, glow, coat, side].join()
  if (!shelf.has(key))
    shelf.set(key, new T.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, clearcoat: coat, clearcoatRoughness: 0.12, side, ...(glow ? { emissive: color, emissiveIntensity: glow } : {}) }))
  return shelf.get(key)
}
// clear glass, seen by its edges and by the lamp in it. Deep in colour it is liquid
export function glass(color = 0x9db9b6, body = 0.045, edge = 0.62) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.FrontSide,
    uniforms: { tint: { value: new T.Color(color) }, body: { value: body }, edge: { value: edge } },
    vertexShader: `varying vec3 n,v;void main(){vec4 p=vec4(position,1.);vec3 m=normal;
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;
      #endif
      vec4 w=modelMatrix*p;n=normalize(mat3(modelMatrix)*m);v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 n,v;uniform vec3 tint;uniform float body,edge;void main(){
      vec3 a=normalize(n),b=normalize(v);float f=1.-abs(dot(a,b));
      vec3 h=normalize(b+normalize(vec3(-.45,.8,.55)));
      float s=pow(max(dot(a,h),0.),90.)+.35*smoothstep(.955,.985,dot(a,normalize(b+vec3(.9,.25,.2))));
      gl_FragColor=vec4(mix(tint*.8,vec3(1.35,1.3,1.2),clamp(s,0.,1.)),clamp(body+edge*pow(f,2.2)+s*.8,0.,1.));}`,
  })
}
export const clear = glass()

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export function mesh(g, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, typeof mat === 'number' ? paint(mat) : mat)
  m.position.set(x, y, z)
  const solid = !m.material.transparent
  m.castShadow = solid && !m.material.isMeshBasicMaterial
  m.receiveShadow = solid
  g.add(m)
  return m
}
// x, z: its middle; y: its underside
export const box = (g, mat, x, y, z, w, h, d, r = 0.08) =>
  mesh(g, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat, x, y + h / 2, z)
export const cyl = (g, mat, x, y, z, r, h, r1 = r, seg = 40) => mesh(g, new T.CylinderGeometry(r1, r, h, seg), mat, x, y + h / 2, z)
export const ball = (g, mat, x, y, z, r) => mesh(g, new T.SphereGeometry(r, 32, 20), mat, x, y, z)
export const lathe = (g, mat, profile, x = 0, y = 0, z = 0, from = 0, turn = Math.PI * 2, seg = 56) =>
  mesh(g, new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), seg, from, turn), mat, x, y, z)
export function rod(g, mat, a, b, r = 0.07) {
  const p = new T.Vector3(...a), q = new T.Vector3(...b), m = mesh(g, new T.CylinderGeometry(r, r, p.distanceTo(q), 10), mat)
  m.position.copy(p).lerp(q, 0.5)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize())
  return m
}
// a line through the points with its corners rounded; getPointAt goes along it evenly
export function route(points, bend = 1) {
  const p = points.map(a => new T.Vector3(...a)), path = new T.CurvePath()
  let from = p[0]
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i].clone().sub(p[i - 1]), b = p[i + 1].clone().sub(p[i]), k = Math.min(bend, a.length() / 2, b.length() / 2)
    const u = p[i].clone().addScaledVector(a.normalize(), -k), v = p[i].clone().addScaledVector(b.normalize(), k)
    path.add(new T.LineCurve3(from, u))
    path.add(new T.QuadraticBezierCurve3(u, p[i], v))
    from = v
  }
  path.add(new T.LineCurve3(from, p.at(-1)))
  path.arcLengthDivisions = 400
  return path
}
// a pipe along a route, with rings where its lengths are joined
export function pipe(g, mat, path, r, { rings = 0, ring = blue, seg = 200 } = {}) {
  const m = mesh(g, new T.TubeGeometry(path, seg, r, 24), mat)
  const n = rings ? Math.max(1, Math.round(path.getLength() / rings)) : 0
  for (let i = 0; i <= n && rings; i++) {
    const u = i / n, f = lathe(g, ring, [[r, -r * 0.17], [r * 1.24, -r * 0.17], [r * 1.24, r * 0.17], [r, r * 0.17], [r, -r * 0.17]], 0, 0, 0, 0, Math.PI * 2, 32)
    f.position.copy(path.getPointAt(u))
    f.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), path.getTangentAt(u))
  }
  return m
}
export function plate(g, w, h, px, draw, x, y, z, { lit = false } = {}) {
  const canvas = Object.assign(document.createElement('canvas'), { width: px, height: Math.round((px * h) / w) })
  draw(canvas.getContext('2d'), canvas.width, canvas.height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const m = mesh(g, new T.PlaneGeometry(w, h), lit ? new T.MeshBasicMaterial({ map }) : new T.MeshStandardMaterial({ map, roughness: 0.75 }), x, y, z)
  m.castShadow = false
  return m
}
export const sign = (g, text, x, y, z, w, h, bg = '#1f4f9c', fg = '#fbf3df', font = '600 {}px Rubik') =>
  plate(g, w, h, 1024, (c, W, H) => {
    c.fillStyle = bg
    c.fillRect(0, 0, W, H)
    c.fillStyle = fg
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = font.replace('{}', Math.round(H * 0.66))
    c.fillText(text, W / 2, H * 0.54, W * 0.88)
  }, x, y, z)
// a tuft of cotton wool, for vapour and smoke
export const cotton = (() => {
  const g = new T.SphereGeometry(1, 40, 28), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const k = 0.88 + 0.16 * Math.sin(x * 4.1 + 2 * Math.sin(y * 3.7)) * Math.sin(y * 4.3 + z * 2.1) + 0.08 * Math.sin(x * 9.7 + z * 3) * Math.sin(z * 10.3 + y * 8.1)
    p.setXYZ(i, x * k, y * k, z * k)
  }
  g.computeVertexNormals()
  return g
})()
// many small balls or blocks of one kind: set(i, x, y, z, size, colour)
export function swarm(g, geo, mat, n) {
  const m = new T.InstancedMesh(geo, typeof mat === 'number' ? paint(mat) : mat, n), at = new T.Object3D(), c = new T.Color()
  m.frustumCulled = false
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return {
    mesh: m,
    set(i, x, y, z, s, turn = 0) {
      at.position.set(x, y, z)
      at.scale.setScalar(Math.max(1e-4, s))
      at.rotation.set(turn, turn * 1.7, 0)
      at.updateMatrix()
      m.setMatrixAt(i, at.matrix)
      m.instanceMatrix.needsUpdate = true
    },
    tint(i, color) { m.setColorAt(i, c.set(color)); m.instanceColor.needsUpdate = true },
  }
}
