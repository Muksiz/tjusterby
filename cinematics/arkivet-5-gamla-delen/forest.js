// The forest reclaiming the yard in decay.js. One instanced crown per tree, in staggered generations.
import * as T from 'three'
import { group, piece, cyl, round } from '../arkivet-lib/model.js'
import { random } from '../arkivet-lib/print.js'
import { ease } from '../arkivet-lib/reel.js'

function crown(rnd) {
  const pos = [], colors = []
  function triangle(a, b, c, k) {
    pos.push(...a, ...b, ...c)
    for (const v of [k, k * .74, k * .83]) colors.push(v, v, v)
  }
  for (let j = 0; j < 17; j++) {
    const y = .18 + .048 * j, r = (.024 + (1 - y) * .19) * (.8 + rnd() * .28)
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9 + j * 2.4
      const at = (da, d, h) => [Math.cos(a + da) * r * d, y + h, Math.sin(a + da) * r * d]
      const tip = at(0, .9 + rnd() * .34, -.035 - rnd() * .04)
      const peak = [0, y + .09, 0], middle = at(0, .64, .006)
      for (const side of [-1, 1]) {
        const edge = at(side * .48, .85, -.05)
        const left = side < 0 ? edge : middle, right = side < 0 ? middle : edge
        triangle(peak, right, left, .58 + y * .5)
        triangle(left, right, tip, .7 + y * .6)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

export function forest(g) {
  const rnd = random(228), needles = crown(rnd)
  const bark = 0x493027
  const layers = Array.from({ length: 5 }, () => group(g))
  function plant(parent, x, z, h) {
    const w = h * (.84 + .46 * rnd())
    cyl(parent, bark, x, h * .41, z, h * .009, h * .82)
    piece(parent, needles, [0x204934, 0x2d5535, 0x38613f, 0x1e4332][Math.floor(rnd() * 4)], x, 0, z, w, h, w).rotation.y = rnd() * 6
  }
  // An uneven shore, and a narrow strip of woodland outside the service road.
  for (let i = 0; i < 690; i++) {
    const x = rnd() * 320 - 109, z = i % 2 ? 33 + rnd() * 26 : -94 + rnd() * 17
    plant(g, x, z, 7 + rnd() * 17)
  }
  for (let i = 0; i < 80; i++) {
    const x = -115 + 4.7 * i, z = 78 + 11 * Math.sin(i * .22) + 8 * Math.cos(i * .41)
    round(g, i % 2 ? 0x58613b : 0x68724a, x, -1.6, z, 32, 6, 43)
    for (let k = 0; k < 8; k++) plant(g, x + rnd() * 6, z - 10 + rnd() * 21, 5 + rnd() * 11)
  }
  for (let i = 0; i < 21; i++) {
    const x = 245 + rnd() * 198, z = 40 + rnd() * 230
    round(g, 0x344c39, x, -3, z, 53 + rnd() * 81, 13 + rnd() * 12, 49)
  }
  for (let j = 0; j < 580; j++) {
    const x = rnd() * 155 - 96, z = rnd() * 59 - 36
    if ((Math.abs(x) < 9 && Math.abs(z) < 7) || (x < -6 && Math.abs(z - 9) < 4) ||
      (Math.abs(x - 48) < 10 && Math.abs(z - 2) < 8) || (z < -16 && z > -26 && x > -42 && x < 39)) continue
    plant(layers[j % layers.length], x, z, 6 + rnd() * 16)
  }
  // A mottled surface replaces the concrete gradually. The same noise breaks up the thaw.
  const data = new Uint8Array(256 * 256)
  for (let i = 0; i < data.length; i++) data[i] = rnd() * 256
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.magFilter = noise.minFilter = T.LinearFilter
  noise.needsUpdate = true
  const snow = { value: 0 }, spread = { value: 0 }
  const surface = new T.MeshStandardMaterial({ roughness: .94 })
  surface.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { snow, spread, field: { value: noise } })
    shader.vertexShader = 'varying vec2 yard;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nyard=position.xy;')
    shader.fragmentShader = 'uniform sampler2D field; uniform float snow, spread; varying vec2 yard;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
        vec2 p=yard/256.;
        float n=texture2D(field,p*.23).r*.52+texture2D(field,p).r*.31+texture2D(field,p*5.).r*.17;
        float seam=step(.026,min(fract(yard.x/5.),fract(yard.y/5.)));
        vec3 paving=vec3(.18,.175,.16)*(.54+.46*seam);
        vec3 moss=mix(vec3(.028,.052,.017),vec3(.16,.19,.05),n);
        vec3 ground=mix(paving,moss,smoothstep(.72,1.08,n+spread*.86));
        diffuseColor.rgb=mix(ground*(.56+.85*n),vec3(.74,.82,.90),smoothstep(.76,1.1,n+snow));
      `)
  }
  const ground = new T.Mesh(new T.PlaneGeometry(173, 64), surface)
  ground.rotation.x = -Math.PI / 2
  ground.position.set(-20, .012, -9)
  g.add(ground)
  return (age, winter) => {
    snow.value = winter
    spread.value = age
    layers.forEach((layer, i) => {
      const growth = ease((age - i * .12) / .56)
      layer.visible = growth > .01
      layer.scale.y = .005 + growth
    })
  }
}
