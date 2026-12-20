// Parts for tiled baths. Every geometry here has its UVs in metres, so one glaze fits floors, columns and curved walls.
import { Reflector } from 'three/addons/objects/Reflector.js'
import { T, V, PI, tau, rng, put, form, finish, bitmap, tube, node, drum } from './workshop.js'

// Square glazed tiles, `size` metres wide, with a darker joint.
export function glaze(color, size = 0.2, { joint = 0.62, rough = 0.3, vary = 0.05 } = {}) {
  const rand = rng((color & 1023) + 3)
  const map = bitmap(512, 512, (g) => {
    const c = new T.Color(color)
    g.fillStyle = '#' + c.clone().multiplyScalar(joint).getHexString()
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        g.fillStyle = '#' + c.clone().multiplyScalar(1 - vary * rand()).getHexString()
        g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60)
      }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.setScalar(1 / (8 * size))
  return finish(0xffffff, rough, 0, { map, side: T.DoubleSide })
}
const metric = (g, w, h) => {
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h)
  return g
}
export function pane(p, m, x, y, z, w, h, axis = 'z') {
  const o = form(p, metric(new T.PlaneGeometry(w, h), w, h), m, x, y, z)
  if (axis === 'x') o.rotation.y = PI / 2
  if (axis === 'y') o.rotation.x = -PI / 2
  return o
}
export const column = (p, m, x, y, z, r, h) =>
  form(p, metric(new T.CylinderGeometry(r, r, h, 64, 1, true), tau * r, h), m, x, y + h / 2, z)

// A smooth closed outline through [x, z] points.
export const outline = (points, n = 220) =>
  new T.CatmullRomCurve3(points.map(([x, z]) => V(x, 0, z)), true).getSpacedPoints(n)
export const circle = (r, n = 128) => Array.from({ length: n + 1 }, (_, i) => V(r * Math.cos((i * tau) / n), 0, r * Math.sin((i * tau) / n)))
// Flat ground inside `edge`, less the `holes`.
export function deck(p, m, y, edge, holes = []) {
  const flat = (line) => line.map((v) => new T.Vector2(v.x, -v.z))
  const shape = new T.Shape(flat(edge))
  shape.holes = holes.map((h) => new T.Path(flat(h)))
  return form(p, new T.ShapeGeometry(shape).rotateX(-PI / 2), m, 0, y, 0)
}
// An upright band that follows a line on the ground.
export function ribbon(p, m, line, y0, y1) {
  const at = [], uv = [], index = []
  let run = 0
  line.forEach((v, i) => {
    if (i) run += v.distanceTo(line[i - 1])
    at.push(v.x, y0, v.z, v.x, y1, v.z)
    uv.push(run, y0, run, y1)
    if (i) index.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i, 2 * i + 1, 2 * i - 1)
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return form(p, g, m)
}
// A wall with arched openings along it: [centre, half width, springing height].
export function arcade(p, m, length, height, openings, sill = 0, depth = 0.45) {
  const s = new T.Shape([[0, 0], [length, 0], [length, height], [0, height]].map((q) => new T.Vector2(...q)))
  for (const [x, r, top] of openings) {
    const hole = new T.Path()
    hole.moveTo(x - r, sill)
    hole.lineTo(x - r, top)
    hole.absarc(x, top, r, PI, 0, true)
    hole.lineTo(x + r, sill)
    s.holes.push(hole)
  }
  return form(p, new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 28 }), m)
}

// Water that mirrors the room at a low angle and shows the bottom from above.
const surface = {
  name: 'Pond',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    time: { value: 0 },
    tint: { value: new T.Color() },
    body: { value: 0.5 },
    swell: { value: 1 },
  },
  vertexShader: `uniform mat4 textureMatrix;varying vec4 q;varying vec3 w;
  void main(){q=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 tint;uniform float time,body,swell;varying vec4 q;varying vec3 w;
  void main(){
    vec2 a=w.xz;
    vec2 n=vec2(sin(a.x*2.1+a.y*1.3+time*.9)+.6*sin(a.x*4.7-a.y*3.1-time*1.3)+.3*sin(a.y*9.+a.x*5.+time*2.),
                cos(a.y*2.4-a.x*1.1+time*.8)+.6*sin(a.y*5.3+a.x*2.9+time*1.1)+.3*sin(a.x*8.-a.y*6.-time*1.8))*swell;
    vec3 eye=normalize(cameraPosition-w);
    vec3 mirror=texture2D(tDiffuse,q.xy/q.w+n*vec2(.003,.007)).rgb;
    float up=clamp(eye.y+.012*(n.x+n.y),0.,1.);
    float f=.05+.87*pow(1.-up,3.2);
    float alpha=1.-(1.-body)*(1.-f);
    gl_FragColor=vec4((tint*body*(1.-f)+mirror*f)/alpha,alpha);
  }`,
}
export function pond(env, p, x, y, z, w, d, { tint = 0x0c5a4c, body = 0.45, swell = 1 } = {}) {
  const water = new Reflector(new T.PlaneGeometry(w, d), { shader: surface, textureWidth: 1280, textureHeight: 720 })
  water.rotation.x = -PI / 2
  water.material.transparent = true
  water.material.depthWrite = false
  const U = water.material.uniforms
  U.tint.value.set(tint)
  U.body.value = body
  U.swell.value = swell
  env.tick.push((t) => (U.time.value = t))
  return put(p, water, x, y, z)
}
// Sunlight thrown back by the water: a moving net, faded out at the edges of its plane.
export function caustics(env, p, x, y, z, w, h, axis, gain = 0.3, color = 0xffe2a6) {
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, gain: { value: gain }, tint: { value: new T.Color(color) }, size: { value: new T.Vector2(w, h) } },
    vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float time,gain;uniform vec3 tint;uniform vec2 size;varying vec2 q;
    void main(){
      vec2 p=q*size*2.6,i=p;float c=0.;
      for(int n=0;n<4;n++){float t=time*.55*(1.-.21*float(n));
        i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));
        c+=1./length(vec2(p.x/(sin(i.x+t)/.09),p.y/(cos(i.y+t)/.09))+.001);}
      float net=pow(1.-abs(sin(i.x*.9+i.y*.5)),7.)+pow(1.-abs(sin(i.y*.8-i.x*.6)),7.)+.03*min(c,3.);
      vec2 e=smoothstep(vec2(0.),vec2(.3),q)*smoothstep(vec2(0.),vec2(.3),1.-q);
      gl_FragColor=vec4(tint*net*gain*e.x*e.y,1.);
    }`,
  })
  env.tick.push((t) => (m.uniforms.time.value = t))
  const o = form(p, new T.PlaneGeometry(w, h), m, x, y, z)
  o.castShadow = o.receiveShadow = false
  if (axis === 'x') o.rotation.y = PI / 2
  if (axis === 'y') o.rotation.x = -PI / 2
  return o
}
const chrome = finish(0xe4e6e2, 0.3, 0.35)
// Two bent rails that go over the edge, facing +z into the water.
export function handrail(p, x, y, z, turn = 0) {
  const q = node(p, x, y, z)
  q.rotation.y = turn
  for (const s of [-0.28, 0.28]) {
    tube(q, chrome, 0.024, [s, 0, -0.55], [s, 0.55, -0.55], [s, 0.84, -0.44], [s, 0.88, -0.2], [s, 0.7, 0.1], [s, 0.2, 0.2], [s, -0.9, 0.2])
    drum(q, chrome, s, 0.012, -0.55, 0.055, 0.024)
  }
  for (const h of [-0.3, -0.6]) drum(q, chrome, 0, h, 0.2, 0.02, 0.56, 'x')
  return q
}
// Turn down what `env.set` hung up, for rooms with lamps of their own.
export function dim(env, sky, sun) {
  for (const o of env.scene.children) {
    if (o.isHemisphereLight) o.intensity *= sky
    else if (o.isDirectionalLight) o.intensity *= sun
  }
}
// A sun of the room's own, with shadows sharp enough for tile and mullion.
export function sunbeam(p, color, power, from, to, span) {
  const sun = put(p, new T.DirectionalLight(color, power), ...from)
  put(p, sun.target, ...to)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: 120 })
  sun.shadow.bias = -0.0003
  sun.shadow.normalBias = 0.02
  return sun
}
