// Water seen from below: light, weather and residents.
import {
  T,
  PI,
  sin,
  cos,
  tau,
  black,
  cream,
  finish,
  form,
  instances,
  lit,
  motes,
  node,
  oval,
  range,
  rng,
  surface,
  tube,
} from './workshop.js'

const web = `
 float web(vec2 p,float t){
   vec2 q=mod(p*6.2832,6.2832)-250.;
   vec2 i=q;float c=1.;
   for(int n=0;n<5;n++){
     float k=t*(1.-3.5/float(n+1));
     i=q+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));
     c+=1./length(vec2(q.x/(sin(i.x+k)/.005),q.y/(cos(i.y+k)/.005)));
   }
   c=1.17-pow(c/5.,1.4);
   return clamp(pow(abs(c),8.),0.,1.);
 }`

// Fog, background and colour for everything below the surface.
export function waterColumn(env, density = 0.02, day = 1) {
  env.sky.mesh.visible = false
  env.bloom = 0.07
  env.scene.fog.color.set(0x1d5f70).multiplyScalar(day)
  env.scene.fog.density = density
  const dome = new T.SphereGeometry(190, 32, 24)
  const n = dome.attributes.position.count
  const rgb = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const h = dome.attributes.position.getY(i) / 190
    new T.Color(0x1a5566)
      .lerp(new T.Color(h > 0 ? 0x6fa9a8 : 0x0d3442), Math.min(1, Math.abs(h) * 1.5))
      .multiplyScalar(day)
      .toArray(rgb, i * 3)
  }
  dome.setAttribute('color', new T.BufferAttribute(rgb, 3))
  const mesh = form(
    env.world,
    dome,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }),
  )
  mesh.castShadow = mesh.receiveShadow = false
  mesh.renderOrder = -1
  env.world.add(new T.HemisphereLight(0xc9fbff, 0x2a7f90, 0.55 * day))
  env.tick.push((_t, cam) => mesh.position.copy(cam.position))
}

// Rippled sand. The net of sunlight on it is computed in the shader, so it never repeats visibly.
export function seabed(p, y) {
  const clock = { value: 0 }
  const sand = finish(0x9fb08a, 0.95)
  sand.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 floorAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloorAt=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 floorAt;uniform float clock;' + web)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
 float near=web(floorAt.xz*.14,clock*.55)+.6*web(floorAt.zx*.093+.3,clock*.4);
 totalEmissiveRadiance+=vec3(.62,.95,.82)*near*.2;`,
      )
  }
  const g = new T.PlaneGeometry(150, 150, 150, 150).rotateX(-PI / 2)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    pos.setY(i, 0.12 * sin(x * 1.4 + sin(z * 0.6)) + 0.35 * sin(x * 0.13) * cos(z * 0.16) - 0.12)
  }
  g.computeVertexNormals()
  form(p, g, sand, 0, y, 0).castShadow = false
  return (t) => {
    clock.value = t
  }
}

// The surface from beneath: a bright, moving skin with the sun breaking through it.
export function ceiling(p, y) {
  const uniforms = { clock: { value: 0 }, eye: { value: new T.Vector3() } }
  const skin = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 at;void main(){at=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader: `uniform float clock;uniform vec3 eye;varying vec3 at;${web}
 void main(){
   float far=length(at-eye);
   vec2 q=at.xz+.5*vec2(sin(at.z*.7+clock),cos(at.x*.6+clock*.8));
   float w=web(q*.07,clock*.5)+.5*web(q.yx*.16,clock*.7);
   float sun=exp(-dot(at.xz-vec2(4.,-12.),at.xz-vec2(4.,-12.))*.011);
   vec3 c=mix(vec3(.06,.42,.56),vec3(.6,.95,.92),clamp(w*.8+sun*.75,0.,1.))+vec3(1.,.94,.7)*sun*sun*.2;
   gl_FragColor=vec4(c,.92*exp(-far*.02)*(1.-smoothstep(38.,74.,far)));
 }`,
  })
  const plane = form(p, new T.PlaneGeometry(170, 170).rotateX(-PI / 2), skin, 0, y, 0)
  plane.castShadow = plane.receiveShadow = false
  return (t, cam) => {
    uniforms.clock.value = t
    uniforms.eye.value.copy(cam.position)
  }
}

// Sunbeams. Each is a soft plane, leaning with the sun and fading as it sinks.
export function rays(p, n, height) {
  const clock = { value: 0 }
  const beams = range(n, (i) => {
    const m = new T.ShaderMaterial({
      uniforms: { clock, seed: { value: i * 1.7 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float clock,seed;varying vec2 q;void main(){
 float side=pow(max(0.,sin(q.x*3.1416)),2.)*(.7+.3*sin(q.x*23.+seed+clock*.6));
 float glow=side*pow(max(0.,q.y),1.4)*(.6+.4*sin(clock*.7+seed*3.));
 gl_FragColor=vec4(vec3(.62,.95,.86)*glow*.07,1.);}`,
    })
    const b = form(p, new T.PlaneGeometry(1.4 + (i % 4) * 0.8, height * 1.1), m)
    b.position.set(4 + 13 * sin(i * 2.4), height * 0.5, -10 + 9 * cos(i * 1.7))
    b.rotation.z = -0.3 + 0.1 * sin(i)
    b.castShadow = b.receiveShadow = false
    return b
  })
  return (t) => {
    clock.value = t
    beams.forEach((b, i) => (b.rotation.z = -0.3 + 0.1 * sin(i) + 0.03 * sin(t * 0.4 + i)))
  }
}

export function kelp(p, x, y, z, h, seed = 0) {
  const strand = node(p, x, y, z)
  const shades = [0x4d6338, 0x6a6a30, 0x38533c]
  const ribbon = surface(3, 26, (u, v) => [
    (u - 0.5) * 0.3 * sin(PI * Math.min(1, v * 0.94 + 0.06)) ** 0.5 * (1 + 0.2 * sin(v * 31)),
    v * h,
    0.22 * sin(v * 5 + seed) * v,
  ])
  const m = finish(shades[seed % 3], 0.6, 0, { side: T.DoubleSide })
  for (let i = 0; i < 3; i++) {
    const r = form(strand, ribbon, m, 0.18 * sin(i * 2.1), 0, 0.18 * cos(i * 2.1))
    r.rotation.y = i * 2.1 + seed
    r.scale.y = 1 - 0.22 * i
  }
  return (t) => {
    strand.rotation.z = 0.13 * sin(t * 0.9 + x * 0.4 + seed)
    strand.rotation.x = 0.08 * cos(t * 0.7 + z)
  }
}

// Coral heads, fans and starfish over an area.
export function reef(p, x, y, z, w, d, n, seed) {
  const rand = rng(seed * 91 + 7)
  const paint = [0x6d5a48, 0x7a6a3c, 0x4c5a3a, 0x8a7a64, 0x5d4a44, 0x6f7a6a]
  const at = () => [x + (rand() - 0.5) * 2 * w, y, z + (rand() - 0.5) * 2 * d]
  const twigs = []
  for (let i = 0; i < n; i++) {
    const [cx, cy, cz] = at()
    const c = paint[Math.floor(rand() * paint.length)]
    if (i % 3 === 0) {
      const head = oval(p, finish(c, 0.8), cx, cy, cz, 0.3 + 0.5 * rand(), 0.3 + 0.3 * rand(), 0.3 + 0.5 * rand())
      head.rotation.y = rand() * 6
    } else if (i % 3 === 1) {
      const tall = 0.6 + rand()
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4,
          lean = 0.12 + 0.05 * k
        twigs.push({
          from: [cx, cy, cz],
          to: [cx + lean * tall * sin(a), cy + tall * (1 - 0.05 * k), cz + lean * tall * cos(a)],
          c,
        })
      }
    } else {
      for (let k = 0; k < 5; k++) {
        const a = (k * tau) / 5
        oval(p, finish(c, 0.7), cx + 0.13 * sin(a), cy + 0.05, cz + 0.13 * cos(a), 0.06, 0.04, 0.17).rotation.y = a
      }
    }
  }
  const up = new T.Vector3(0, 1, 0)
  instances(p, new T.CapsuleGeometry(0.05, 0.92, 4, 8), finish(0xffffff, 0.75), twigs.length, (o, i) => {
    const a = new T.Vector3(...twigs[i].from),
      b = new T.Vector3(...twigs[i].to)
    o.position.copy(a).lerp(b, 0.5)
    o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    o.scale.y = a.distanceTo(b)
    return new T.Color(twigs[i].c)
  })
}

export function jelly(p, color, size) {
  const root = node(p)
  root.scale.setScalar(size)
  const flesh = (opacity) =>
    finish(color, 0.25, 0, {
      transparent: true,
      opacity,
      side: T.DoubleSide,
      depthWrite: false,
      emissive: color,
      emissiveIntensity: 0.12,
    })
  const bell = node(root)
  const cap = form(bell, new T.SphereGeometry(0.6, 40, 20, 0, tau, 0, 1.75), flesh(0.5))
  const heart = form(bell, new T.SphereGeometry(0.34, 24, 14, 0, tau, 0, 1.6), flesh(0.6), 0, 0.06, 0)
  const tails = range(9, (i) => {
    const a = (i * tau) / 9
    const r = 0.36 + 0.1 * (i % 2)
    const path = range(8, (k) => [
      r * sin(a) + 0.06 * sin(k * 1.5 + i),
      -0.1 - k * 0.2,
      r * cos(a) + 0.06 * cos(k * 1.4),
    ])
    return tube(root, flesh(0.65), 0.016, ...path)
  })
  for (const m of [cap, heart, ...tails]) m.castShadow = m.receiveShadow = false
  return {
    root,
    pulse(t) {
      const k = sin(t * 2.6)
      bell.scale.set(1 + 0.1 * k, 1 - 0.13 * k, 1 + 0.1 * k)
      tails.forEach((l, i) => (l.rotation.x = 0.12 * sin(t * 1.5 + i)))
    },
  }
}

// A ringed seal, facing +x. Mostly belly.
export function seal(p, coat = 0x8aa0b4) {
  const root = node(p)
  const fur = finish(coat, 0.45),
    pale = finish(0xe7e6da, 0.5)
  oval(root, fur, 0, 0, 0, 0.72, 0.31, 0.32)
  oval(root, pale, 0.08, -0.08, 0, 0.6, 0.25, 0.27)
  const head = node(root, 0.74, 0.1, 0)
  oval(head, fur, 0, 0, 0, 0.23, 0.21, 0.21)
  oval(head, pale, 0.17, -0.05, 0, 0.1, 0.08, 0.12)
  oval(head, black, 0.265, -0.01, 0, 0.025, 0.02, 0.03)
  const shine = lit(cream, 1.4)
  for (const s of [-1, 1]) {
    oval(head, black, 0.15, 0.06, s * 0.125, 0.04, 0.045, 0.035)
    oval(head, shine, 0.18, 0.08, s * 0.135, 0.011)
    for (let i = 0; i < 3; i++)
      tube(
        head,
        cream,
        0.003,
        [0.23, -0.05, s * 0.07],
        [0.27, -0.06 - 0.02 * i, s * 0.18],
        [0.25, -0.08 - 0.04 * i, s * 0.27],
      )
  }
  tube(head, black, 0.006, [0.2, -0.08, -0.085], [0.265, -0.1, 0], [0.2, -0.08, 0.085])
  const rand = rng(coat & 1023)
  for (let i = 0; i < 16; i++) {
    const a = (rand() - 0.5) * 2.4,
      x = rand() - 0.6
    const k = Math.sqrt(Math.max(0.1, 1 - (x / 0.72) ** 2))
    oval(root, finish(0xdfe6ea, 0.6), x, 0.306 * k * cos(a), 0.316 * k * sin(a), 0.05, 0.012, 0.04).rotation.x = a
  }
  const flippers = [-1, 1].map((s) => {
    const f = node(root, 0.3, -0.14, s * 0.26)
    oval(f, fur, -0.07, -0.03, s * 0.16, 0.1, 0.025, 0.22)
    return f
  })
  const tail = node(root, -0.64, 0, 0)
  oval(tail, fur, -0.1, 0, 0, 0.24, 0.12, 0.14)
  for (const s of [-1, 1]) oval(tail, fur, -0.4, 0, s * 0.11, 0.2, 0.025, 0.09).rotation.y = -s * 0.4
  return {
    root,
    swim(t) {
      tail.rotation.y = 0.45 * sin(t * 6)
      flippers.forEach((f, i) => (f.rotation.x = (i ? 1 : -1) * 0.45 * sin(t * 3)))
      head.rotation.z = 0.1 * sin(t * 2)
    },
  }
}

// A whale, facing −x.
export function whale(p) {
  const root = node(p)
  const hide = finish(0x3f525e, 0.6),
    belly = finish(0x9aa5a6, 0.7)
  oval(root, hide, 0, 0, 0, 5.2, 1.8, 2)
  oval(root, belly, -0.7, -0.5, 0, 4.3, 1.42, 1.72)
  for (const s of [-1, 1]) {
    oval(root, black, -3.6, 0.1, s * 1.42, 0.09, 0.08, 0.06)
    tube(root, 0x2b3942, 0.03, [-4.7, -0.35, s * 0.85], [-4, -0.5, s * 1.35], [-3.3, -0.15, s * 1.6])
  }
  const fins = [-1, 1].map((s) => {
    const f = node(root, -1.4, -0.8, s * 1.6)
    oval(f, hide, 0.4, -0.2, s * 0.9, 0.6, 0.12, 1.3)
    return f
  })
  const tail = node(root, 4.2, 0.1, 0)
  oval(tail, hide, 1, 0.1, 0, 1.8, 0.55, 0.6)
  for (const s of [-1, 1]) oval(tail, hide, 2.8, 0.3, s * 0.9, 0.75, 0.13, 1.2).rotation.y = s * 0.5
  return {
    root,
    swim(t) {
      tail.rotation.z = 0.2 * sin(t * 1.6)
      fins.forEach((f, i) => (f.rotation.x = (i ? 1 : -1) * 0.25 * sin(t * 1.3)))
    },
  }
}

export function bubbles(p, n, [x, y, z], [w, h, d]) {
  const fine = motes(p, 0xe8ffff, 0.07, n, (i, t) => {
    const a = (i * 0.618 + t * (0.05 + 0.04 * ((i * 0.37) % 1))) % 1
    return [
      x + w * (((i * 0.755) % 1) - 0.5) + 0.12 * sin(t * 3 + i),
      y + h * (a - 0.5),
      z + d * (((i * 0.57) % 1) - 0.5),
    ]
  })
  const skin = finish(0xffffff, 0.02, 0, { transparent: true, opacity: 0.32, depthWrite: false })
  const round = range(40, (i) => {
    const b = oval(p, skin, 0, 0, 0, 0.03 + 0.06 * ((i * 0.618) % 1))
    b.castShadow = false
    return b
  })
  return (t) => {
    fine(t)
    round.forEach((b, i) => {
      const a = (i * 0.618 + t * 0.11) % 1
      const c = i % 5
      b.position.set(x + w * 0.4 * sin(c * 2.4) + 0.25 * sin(t * 2 + i), y + h * (a - 0.5), z + d * 0.35 * cos(c * 1.9))
    })
  }
}
