// What every set starts from, and the things that return in all of them.
import { T, V, PI, tau, node, put, form, turn, finish } from '../../trailer/art/workshop.js'
import { skin } from './skin.js'

export function stage(fog, density) {
  const scene = new T.Scene()
  if (density) scene.fog = new T.FogExp2(fog, density)
  return { scene, world: node(scene), middle: V(0, 1.6, 0) }
}
// eye and target as [x, y, z]; `sharp` is how far off the focus lies, `aperture` how shallow it is (0: all sharp)
export function look(cam, eye, target, fov, { sharp = 0, aperture = 0, roll = 0 } = {}) {
  cam.fov = fov
  cam.updateProjectionMatrix()
  cam.position.set(...eye)
  cam.lookAt(...target)
  if (roll) cam.rotateZ(roll)
  cam.updateMatrixWorld()
  cam.userData.focus = sharp || V(...target).distanceTo(cam.position)
  cam.userData.aperture = aperture
}
// a smooth path through points, by progress from 0 to 1
export function rail(...points) {
  const line = new T.CatmullRomCurve3(points.map((v) => V(...v)), false, 'centripetal')
  return (k) => line.getPoint(Math.min(1, Math.max(0, k))).toArray()
}
export const hand = (cam, t, k = 1) => {
  cam.position.x += 0.004 * k * Math.sin(t * 0.83)
  cam.position.y += 0.005 * k * Math.sin(t * 0.61 + 1.3)
  cam.rotateZ(0.003 * k * Math.sin(t * 0.47 + 0.4))
}
export function sun(p, color, power, from, to, span, { size = 4096, far = 120, bias = -0.0002, normal = 0.02, soft = 2.5 } = {}) {
  const s = put(p, new T.DirectionalLight(color, power), ...from)
  put(p, s.target, ...to)
  s.castShadow = true
  s.shadow.mapSize.set(size, size)
  Object.assign(s.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far })
  s.shadow.bias = bias
  s.shadow.normalBias = normal
  s.shadow.radius = soft
  return s
}
export function spot(p, color, power, from, to, angle, { blur = 0.6, shadow = 0, reach = 0 } = {}) {
  const s = put(p, new T.SpotLight(color, power, reach, angle, blur), ...from)
  put(p, s.target, ...to)
  if (shadow) {
    s.castShadow = true
    s.shadow.mapSize.set(shadow, shadow)
    s.shadow.bias = -0.0006
    s.shadow.normalBias = 0.01
    s.shadow.camera.near = 0.05
    s.shadow.radius = 3
  }
  return s
}

// The glass of water that stands in every place, always full: a real tumbler, which bends what is behind it.
export function glassOfWater(p, x, y, z, s = 1) {
  const g = node(p, x, y, z)
  g.scale.setScalar(s)
  const line = 0.1, wide = (h) => 0.0308 + (0.0062 * h) / 0.12
  // glass and water as one body up to the line, the thin wall over it, and the water's own face
  const body = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 0.055 * s, ior: 1.34, attenuationColor: 0xbfe0e2, attenuationDistance: 0.5, specularIntensity: 1, envMapIntensity: 1.6 })
  const wall = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.13, depthWrite: false, side: T.DoubleSide, envMapIntensity: 3 })
  lathe(g, body, 0, 0, 0, [[0, 0.001], [0.029, 0.001], [wide(0), 0.004], [wide(0.02), 0.02], [wide(0.06), 0.06], [wide(line), line], [wide(line) - 0.002, line + 0.0012], [wide(line) - 0.004, line], [0, line - 0.0004]], 72)
  lathe(g, wall, 0, 0, 0, [[wide(line), line], [wide(0.12), 0.119], [wide(0.12) - 0.0008, 0.12], [wide(0.12) - 0.0018, 0.119], [wide(line) - 0.0018, line]], 72).renderOrder = 3
  const rim = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.55, envMapIntensity: 3 })
  for (const h of [0.1196, line + 0.0006]) form(g, new T.TorusGeometry(wide(h) - 0.0009, 0.0009, 8, 72).rotateX(PI / 2), rim, 0, h, 0)
  for (const o of g.children) o.castShadow = false
  // (what it throws on the table: a bright crescent)
  const caustic = new T.Mesh(
    new T.PlaneGeometry(0.2, 0.2).rotateX(-PI / 2),
    new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 q;void main(){float r=length(q);float a=smoothstep(.12,0.,abs(length(q-vec2(.22,0.))-.3))*smoothstep(.0,.6,q.x)+.35*smoothstep(.5,.0,length(q-vec2(.25,0.)));gl_FragColor=vec4(vec3(1.,.9,.72)*a*.22*smoothstep(1.,.7,r),1.);}',
    }),
  )
  put(g, caustic, 0, 0.0012, 0)
  return g
}
export const lathe = (p, m, x, y, z, profile, seg = 64) => form(p, new T.LatheGeometry(profile.map((v) => new T.Vector2(...v)), seg), m, x, y, z)
export { T, V, PI, tau, node, put, form, turn, finish, skin }
