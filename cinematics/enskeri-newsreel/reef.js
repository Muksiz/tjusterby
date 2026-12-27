// The colour reel's shallow reef. The sand plumes follow the same impact clock as the drums in main.js.
import * as T from 'three'
import { bar, round, piece } from '../arkivet-lib/model.js'
import { random } from '../arkivet-lib/print.js'

function sunlight(g) {
  // Shafts in the water behind the fish and two interfering wave patterns on the sand.
  const time = { value: 0 }
  for (const floor of [false, true]) {
    const m = new T.Mesh(new T.PlaneGeometry(34, 15), new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { time },
      vertexShader: `varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;
        uniform float time;
        void main(){
          float t=time*.7;
          ${floor ? `
          vec2 q=p*5.+sin(p.yx*3.+t)+.5*sin(p*2.7-t);
          float w=sin(q.x+t)+cos(q.y-t)+.55*cos(q.x+q.y*.7+t);
          float v=.21*exp(-12.*abs(w))+.06*exp(-3.*abs(w));
          gl_FragColor=vec4(1.,.96,.68,v);` : `
          float x=p.x-p.y*.52;
          float w=.5+.24*sin(x*2.+t)+.16*sin(x*4.3-t)+.1*sin(x*10.+t);
          gl_FragColor=vec4(.54,.96,1.,w*w*.52*smoothstep(-3.,4.,p.y));`}
        }`,
    }))
    m.position.set(0, floor ? 0.006 : 3.2, floor ? -4 : -7.5)
    if (floor) m.rotation.x = -Math.PI / 2
    g.add(m)
  }
  return time
}

export function reef(g) {
  const rnd = random(1975), time = sunlight(g)
  const rock = new T.DodecahedronGeometry(0.5)
  for (let i = 0; i < 240; i++) {
    const x = rnd() * 14 - 7, z = 1.4 - rnd() * 9
    const r = 0.035 + rnd() ** 3 * 0.14
    piece(g, rock, [0x6a726a, 0xdda86b, 0xead8ac, 0x9d7747][i % 4], x, 0.018, z, r, r * 0.62, r * 1.4).rotation.y = rnd() * 6
  }
  for (const [x, z] of [[-1.42, 0.12], [1.71, -0.07], [0.12, -1.17], [-2.32, -1.3]]) {
    round(g, 0xe36135, x, 0.05, z, 0.14, 0.08, 0.14)
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4 + z
      round(g, 0xe36135, x + Math.cos(a) * 0.093, 0.039, z + Math.sin(a) * 0.093, 0.21, 0.053, 0.062).rotation.y = -a
      round(g, 0xffc252, x + Math.cos(a) * 0.09, 0.067, z + Math.sin(a) * 0.09, 0.024)
    }
  }
  for (let i = 0; i < 28; i++) {
    const x = (i % 2 ? 1 : -1) * (1.92 + rnd() * 4.5), z = 0.45 - rnd() * 6
    piece(g, rock, 0x5d6655, x, 0.05, z, 0.6, 0.38, 0.5)
    const tint = [0xad3f63, 0xf18633, 0xe65542, 0x9962ac][i % 4]
    for (let j = 0; j < 5; j++) {
      const a = x + rnd() * 0.55 - 0.275, h = 0.25 + rnd() * 0.51
      bar(g, tint, [x, 0.11, z], [a, h, z], 0.035)
      for (const s of [-1, 1]) {
        bar(g, tint, [a, h, z], [a + s * 0.085, h + 0.135, z], 0.026)
        round(g, 0xffcc88, a + s * 0.085, h + 0.135, z, 0.055)
      }
    }
  }
  // Silt disperses in a ring, leaving the label readable.
  const dust = new T.MeshBasicMaterial({ color: 0xf1d49a, transparent: true, depthWrite: false })
  const particles = new T.IcosahedronGeometry(1, 0)
  function plume() {
    const cloud = new T.InstancedMesh(particles, dust.clone(), 42)
    const p = new T.Object3D()
    for (let i = 0; i < cloud.count; i++) {
      const r = 0.48 + rnd() * 0.42
      p.position.set(r * Math.cos(i * 2.4), rnd() * 0.24, r * Math.sin(i * 2.4))
      p.scale.setScalar(0.06 + rnd() * 0.15)
      p.updateMatrix()
      cloud.setMatrixAt(i, p.matrix)
    }
    g.add(cloud)
    return cloud
  }
  const plumes = []
  return {
    time,
    impact(i, x, z, age) {
      const cloud = plumes[i] ??= plume()
      cloud.visible = age >= 0 && age < 1.25
      if (!cloud.visible) return
      cloud.position.set(x, age * 0.17, z)
      const r = 0.34 + Math.sqrt(age) * 0.96
      cloud.scale.set(r, r * 0.8, r)
      cloud.material.opacity = 0.48 * (1 - age / 1.25) ** 2
    },
  }
}
