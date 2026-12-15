// Nordic trees and ground. Foliage is many small leaves, so crowns have a broken edge and light falls through them.
import { T, PI, tau, sin, cos, rng, node, tube, instances, finish, surfaceMat } from './workshop.js'

function leaves(n, seed, size, flat = 1) {
  const rand = rng(seed),
    at = [],
    normals = []
  const q = new T.Quaternion(),
    e = new T.Euler()
  for (let i = 0; i < n; i++) {
    const a = rand() * tau,
      y = rand() * 2 - 1,
      r = Math.cbrt(rand()),
      k = Math.sqrt(1 - y * y)
    const c = new T.Vector3(r * k * cos(a), r * y * flat, r * k * sin(a))
    q.setFromEuler(e.set(rand() * 6, rand() * 6, rand() * 6))
    const corner = (u, v) => new T.Vector3(u * size * 0.62, v * size, 0).applyQuaternion(q).add(c)
    const [p0, p1, p2, p3] = [corner(0, -1), corner(1, 0), corner(0, 1), corner(-1, 0)]
    const out = c.clone().setLength(1).add(new T.Vector3(0, 0.5, 0)).normalize()
    for (const v of [p0, p1, p2, p0, p2, p3]) {
      at.push(v.x, v.y, v.z)
      normals.push(out.x, out.y, out.z)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return g
}
// Leaves facing either way take the light from outside the crown.
const foliage = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide })
foliage.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);')
}
const spray = leaves(26, 5, 0.17),
  needles = leaves(34, 9, 0.12, 0.5)
const bark = surfaceMat(0xd9d5ca, 'stucco', 2, 0.9, 0.004),
  scar = finish(0x2b2825, 0.95),
  pineBark = surfaceMat(0x8a5638, 'earth', 2, 0.95, 0.01)

// `crown` sets the season: how many leaves and their colour.
export function birch(p, x, z, h = 8, crown = {}) {
  const { count = 620, color = [0.16, 0.25, 0.065], vary = 0.14 } = crown
  const tree = node(p, x, 0, z)
  const seed = Math.abs(Math.round(x * 31 + z * 17)) + 3,
    rand = rng(seed)
  const lean = (rand() - 0.5) * 0.07 * h
  const trunk = (k) => [lean * k * k + 0.012 * h * sin(k * 5 + seed), h * k, 0.01 * h * cos(k * 4 + seed)]
  for (let i = 0; i < 4; i++) {
    const a = i / 4
    tube(tree, bark, h * 0.018 * (1 - 0.72 * a), trunk(a * 0.94), trunk((a + 0.13) * 0.94), trunk((a + 0.26) * 0.94))
  }
  instances(tree, new T.BoxGeometry(1, 1, 1), scar, 22, (o) => {
    const k = 0.03 + 0.6 * rand(),
      [tx, ty, tz] = trunk(k * 0.94),
      a = rand() * tau,
      r = h * 0.0155 * (1 - 0.7 * k)
    o.position.set(tx + r * sin(a), ty, tz + r * cos(a))
    o.rotation.y = a
    o.scale.set(h * 0.012 * rand() + 0.02, h * 0.0022, h * 0.004)
  })
  const twigs = []
  for (let i = 0; i < 17; i++) {
    const k = 0.3 + 0.64 * (i / 17),
      a = i * 2.4 + rand(),
      reach = h * 0.25 * sin(PI * (k * 0.86 + 0.08)) ** 0.8 * (0.7 + 0.5 * rand())
    const [tx, ty, tz] = trunk(k * 0.94)
    const path = (s) => [
      tx + reach * s * sin(a),
      ty + h * 0.13 * s - h * 0.11 * s ** 3,
      tz + reach * s * cos(a),
    ]
    tube(tree, scar, h * 0.0032 * (1.3 - k), path(0), path(0.5), path(1))
    twigs.push(path)
  }
  const tone = rand() * vary
  if (count) instances(tree, spray, foliage, count, (o, i) => {
    const s = 0.22 + 0.86 * Math.sqrt(rand()),
      [bx, by, bz] = twigs[i % 17](s)
    o.position.set(
      bx + (rand() - 0.5) * 0.1 * h,
      by + (rand() - 0.62) * 0.13 * h,
      bz + (rand() - 0.5) * 0.1 * h,
    )
    o.scale.setScalar(h * (0.03 + 0.026 * rand()))
    o.rotation.set(rand() * 6, rand() * 6, 0)
    const b = 0.55 + 0.5 * rand()
    return new T.Color((color[0] + tone) * b, color[1] * b, color[2] * b)
  })
  return tree
}

export function pine(p, x, z, h = 12) {
  const tree = node(p, x, 0, z)
  const rand = rng(Math.abs(Math.round(x * 13 + z * 29)) + 1)
  const top = [(rand() - 0.5) * 0.08 * h, h * 0.96, (rand() - 0.5) * 0.08 * h]
  tube(tree, pineBark, h * 0.016, [0, 0, 0], [top[0] * 0.2 + 0.01 * h, h * 0.45, top[2] * 0.3], top)
  instances(tree, needles, foliage, 190, (o) => {
    const k = 0.5 + 0.5 * rand(),
      a = Math.floor(rand() * 11) * 2.4,
      r = h * 0.2 * (1 - (k - 0.5) * 1.5) * Math.sqrt(rand())
    o.position.set(top[0] * k + r * sin(a), h * k + 0.2 * r, top[2] * k + r * cos(a))
    o.scale.setScalar(h * (0.035 + 0.03 * rand()))
    o.rotation.y = rand() * 6
    const b = 0.6 + 0.55 * rand()
    return new T.Color(0.07 * b, 0.135 * b, 0.065 * b)
  })
  return tree
}

// A spruce one unit tall: drooping boughs round a trunk, dark inside and lighter at the tips.
export function spruceGeometry(seed) {
  const rand = rng(seed * 131),
    at = [],
    tint = [],
    normals = []
  const quad = (a, b, c, d, n, inner, outer) => {
    for (const [v, t] of [
      [a, inner],
      [b, inner],
      [c, outer],
      [a, inner],
      [c, outer],
      [d, outer],
    ]) {
      at.push(...v)
      normals.push(...n)
      tint.push(0.05 * t, 0.078 * t, 0.043 * t)
    }
  }
  for (let i = 0; i < 30; i++) {
    const y = 0.07 + 0.9 * (i / 30) ** 0.94,
      reach = (0.205 * (1 - y) ** 0.82 + 0.008) * (0.82 + 0.36 * rand())
    const n = i < 21 ? 10 : 6
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5 * (i % 2) + 0.5 * rand()) * tau) / n,
        l = reach * (0.7 + 0.5 * rand()),
        w = 0.012 + l * 0.15
      const [s, c] = [sin(a), cos(a)]
      const lift = (rand() - 0.5) * 0.05
      const p = (r, side, drop) => [r * s + side * c, y + lift - drop, r * c - side * s]
      const up = new T.Vector3(s * 0.75, 0.62, c * 0.75).normalize().toArray()
      const mid = l * 0.55
      quad(p(0, -w * 0.4, 0), p(0, w * 0.4, 0), p(mid, w, l * 0.2), p(mid, -w, l * 0.2), up, 0.35, 0.95)
      quad(p(mid, -w, l * 0.2), p(mid, w, l * 0.2), p(l, w * 0.15, l * 0.36), p(l, -w * 0.15, l * 0.36), up, 0.95, 1.5)
      quad(p(0, 0, 0.01), p(0, 0, 0.045), p(l * 0.92, 0, l * 0.4 + 0.03), p(l, 0, l * 0.34), up, 0.3, 0.9)
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = (i * PI) / 3,
      [s, c] = [0.016 * sin(a), 0.016 * cos(a)]
    quad([-s, 0.9, -c], [s, 0.9, c], [0, 1.02, 0], [0, 1.02, 0], [c * 40, 0.6, -s * 40], 0.7, 1.2)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  return g
}
export const conifer = foliage.clone()
conifer.vertexColors = true
conifer.onBeforeCompile = foliage.onBeforeCompile

const soil = `
 float gh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
 float gf(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*gn(p);p=mat2(.8,.6,-.6,.8)*p*2.07+3.1;a*=.5;}return s;}`
// Ground coloured in world space, so large fields have no tile seams. `scale` is metres per scene unit.
export function ground(low, high, dry, scale = 1) {
  const m = finish(0xffffff, 0.97)
  m.onBeforeCompile = (s) => {
    s.uniforms.low = { value: new T.Color(low) }
    s.uniforms.high = { value: new T.Color(high) }
    s.uniforms.dry = { value: new T.Color(dry) }
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 landAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nlandAt=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 landAt;uniform vec3 low,high,dry;' + soil)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec2 g=landAt.xz*${scale.toFixed(3)};
 float far=length(fwidth(g));
 float broad=gf(g*.035),patchy=gf(g*.31+7.),fine=mix(gf(g*5.),.47,smoothstep(.03,.35,far));
 vec3 land=mix(low,high,smoothstep(.25,.7,patchy*.6+broad*.4));
 land=mix(land,dry,.6*smoothstep(.45,.75,broad*.7+patchy*.3));
 diffuseColor.rgb=land*(.6+.85*fine);`,
      )
  }
  return m
}
