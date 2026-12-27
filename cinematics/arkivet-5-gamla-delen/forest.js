// The forest reclaiming the yard in decay.js. One instanced crown per tree, in staggered generations.
import * as T from 'three'
import { group, piece } from '../arkivet-lib/model.js'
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

// A birch has a pale forked stem with sprays of hanging leaves. Use a single geometry for each grove.
function birch(rnd) {
  const pos = []
  for (let j = 0; j < 52; j++) {
    const a = j * 2.4, y = .4 + rnd() * .61, r = (.055 + rnd() * .13) * Math.sin((y - .26) * 3.97)
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    for (let k = 0; k < 8; k++) {
      const t = k * Math.PI / 4
      const ax = x + .055 * Math.cos(t), az = z + .055 * Math.sin(t)
      const bx = x + .055 * Math.cos(t + .79), bz = z + .055 * Math.sin(t + .79)
      pos.push(x, y + .064, z, ax, y, az, bx, y, bz, ax, y, az, x, y - .09 - rnd() * .07, z, bx, y, bz)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.computeVertexNormals()
  return geo
}

// Keep each sapling rooted. Its crown fills out as it gains height, without compressing the whole forest.
function grove(parent, shape, locations, deciduous) {
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .95, vertexColors: !!shape.attributes.color })
  const trees = new T.InstancedMesh(shape, material, locations.length)
  const trunks = new T.InstancedMesh(new T.CylinderGeometry(.005, .012, 1, 6), new T.MeshStandardMaterial(), locations.length)
  const pose = new T.Object3D()
  const color = new T.Color(), gold = new T.Color(0xff9232)
  parent.add(trees, trunks)
  trees.frustumCulled = trunks.frustumCulled = false
  locations.forEach(({ tint }, i) => {
    trees.setColorAt(i, color.set(tint))
    trunks.setColorAt(i, color.set(deciduous ? 0xbab5a4 : 0x513524))
  })
  return (age, winter, autumn) => {
    const leaf = deciduous ? .96 - winter * .42 : 1
    material.color.set(0xffffff)
    if (deciduous) material.color.lerp(gold, autumn)
    material.emissive.setScalar(winter * (deciduous ? .11 : .064))
    locations.forEach(({ x, z, h, start, yaw, width }, i) => {
      const growth = start < 0 ? 1 : ease((age - start) / .56)
      const height = h * growth + .001
      const r = width * height * leaf
      pose.position.set(x, 0, z)
      pose.rotation.y = yaw
      pose.scale.set(r, height, r)
      pose.updateMatrix()
      trees.setMatrixAt(i, pose.matrix)
      pose.position.y = height * .37
      pose.scale.set(height, height * .78, height)
      pose.updateMatrix()
      trunks.setMatrixAt(i, pose.matrix)
    })
    trees.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true
  }
}

export function forest(g, tanks) {
  const rnd = random(228)
  const birches = [], firs = []
  const plant = (x, z, h, start) => {
    const pale = rnd() + .21 * Math.sin(x * .2 + z * .07) < .33
    const colors = pale ? [0x749e38, 0x507d31, 0x668d37, 0x44813c] : [0x214932, 0x284f32, 0x356042, 0x193e2f]
    const tint = colors[Math.floor(4 * rnd())]
    const trees = pale ? birches : firs
    trees.push({ x, z, h, start, tint, yaw: rnd() * 6.28, width: .68 + .52 * rnd() })
  }
  // Beyond the fence and around the operating plant. The abandoned access road follows z = -71.6.
  for (let j = 0; j < 1300; j++) {
    const x = rnd() * 400 - 156, z = rnd() * 184 - 144
    if (x < -134 || x > 155 || (z > 24 && x > 7)) plant(x, z, 7 + rnd() * 17, -1)
  }
  for (let j = 0; j < 920; j++) {
    const x = rnd() * 154 - 70, z = rnd() * 105 - 85
    if ((Math.abs(x) < 8 && Math.abs(z) < 6) || (x < -6 && Math.abs(z - 9) < 4) ||
      (Math.abs(x - 48) < 10 && Math.abs(z - 2) < 8) ||
      tanks.some(t => Math.hypot(x - t.x, z - t.z) < t.r + 1)) continue
    // Clear the path along the fallen shell, the tank stairs and the sight line into the pump house.
    const low = (z > 6 && x < 8) || (z < -25 && z > -41) || (z > -24 && Math.abs(x + .86 * z) < 9)
    const h = (low ? 2 + rnd() * 5 : 6 + rnd() * 14) * (z < -59 ? 1.16 : 1)
    plant(x, z, h, .065 + rnd() * .48)
  }
  // Scrub either side of the fence, with the old maintenance corridor left open.
  for (let i = 0; i < 430; i++) {
    const x = rnd() * 196 - 95, z = 22 + rnd() * 31
    if (z > 27 && z < 40) continue
    const h = x < -55 || x > 12 ? 5 + rnd() * 13 : 1 + rnd() * 5
    plant(x, z, h, i % 3 === 0 ? -1 : rnd() * .6)
  }
  for (let i = 0; i < 190; i++) plant(-65 + rnd() * 153, -62 + rnd() * 3, 5 + rnd() * 11, rnd() * .48)
  for (let j = 0; j < 570; j++) {
    const x = rnd() * 400 - 162, z = -235 + rnd() * 31
    plant(x, z, 10 + rnd() * 19, -1)
  }
  const evergreen = grove(g, crown(rnd), firs, false)
  const leaves = grove(g, birch(rnd), birches, true)
  const undergrowth = group(g)
  const blade = new T.ConeGeometry(.42, 1, 5)
  for (let i = 0; i < 4200; i++) {
    const x = rnd() * 163 - 73, z = rnd() * 96 - 64
    if (Math.abs(x - 48) < 9 && Math.abs(z - 2) < 7) continue
    const h = .32 + rnd() ** 2 * 1.42
    for (const side of [-1, 0, 1]) {
      const stem = piece(undergrowth, blade, [0x416331, 0x799040, 0x506f25][i % 3],
        x + .28 * side, h * .38, z + side * .11, .59, h, .55)
      stem.rotation.z = -.59 * side
    }
  }
  // Ivy follows seams around the tank shell. Build in tiers so it climbs from the ground rather than sliding up.
  const ivy = Array.from({ length: 10 }, () => group(g))
  const tuft = new T.DodecahedronGeometry(.5)
  for (const { x, z, r, h } of tanks) {
    for (let j = 0; j < 42; j++) {
      const a = rnd() * 6.28, high = h * (.13 + .78 * rnd() ** 2)
      for (let y = .15; y < high; y += .22) {
        const angle = a + .04 * Math.sin(y * 1.9) + rnd() * .064
        const w = rnd() * .55 + .3
        piece(ivy[Math.floor(y / h * 10)], tuft, j % 3 ? 0x29461c : 0x55722a,
          x + Math.cos(angle) * (r + .08), y, z + Math.sin(angle) * (r + .08), w, .46, w)
      }
    }
  }
  // Fireweed and pale seed heads follow the broken asphalt at the edge of the road.
  const flowers = group(g)
  const flower = new T.OctahedronGeometry(.5)
  for (let j = 0; j < 130; j++) {
    const x = rnd() * 116 - 61, z = j % 3 ? 15 + rnd() * 6 : rnd() * 35 - 30
    for (let i = 0; i < 10; i++) {
      const px = x + rnd() * 1.8, pz = z + rnd(), h = .46 + rnd() * .91
      piece(flowers, blade, 0x637b32, px, h * .46, pz, .22, h, .21)
      piece(flowers, flower, j % 4 ? 0xc0778c : 0xe7d59e, px, h, pz, .12, .38, .12)
    }
  }
  // The downed column accumulates moss and a row of seedlings along the upper seam.
  const colonists = group(g)
  for (let i = 0; i < 155; i++) {
    const x = -50.9 + rnd() * 41.7, dz = Math.sin(i * 1.7) * .96
    const y = 1.75 + Math.sqrt(2.3 ** 2 - dz ** 2)
    piece(colonists, tuft, i % 4 ? 0x3e5a29 : 0x789036, x, y, 9 + dz, .36 + rnd() * .72, .24, .69)
    if (i % 5 === 0) piece(colonists, blade, 0x567c2d, x, y + .24, 9 + dz, .42, .79, .37)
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
        vec2 q=vec2(yard.x,-yard.y);
        float industrial=step(-67.,q.x)*step(q.x,84.)*step(-83.,q.y)*step(q.y,20.);
        float road=max(step(abs(q.x+74.),7.2)*step(q.y,7.6),
          step(abs(q.y+71.6),7.2)*step(-74.,q.x)*step(q.x,178.));
        float path=step(abs(q.y-33.),4.2);
        float lane=step(abs(q.x+74.),.11)*step(.5,fract(q.y/8.))*step(q.y,7.);
        float stripe=step(abs(abs(q.y+11.)-3.1),.072)*step(-56.,q.x)*step(q.x,57.);
        float drain=step(abs(q.y+15.),.18)*step(-56.,q.x)*step(q.x,57.);
        vec3 paving=vec3(.18,.175,.16)*(.54+.46*seam);
        paving=mix(paving,vec3(.073,.078,.082),max(road,path));
        paving=mix(paving,vec3(.65,.62,.49),max(lane,stripe));
        paving*=1.-drain*.7;
        vec3 moss=mix(vec3(.028,.052,.017),vec3(.16,.19,.05),n);
        float reclaim=smoothstep(.72,1.08,n+spread*.86+.16*(1.-seam));
        vec3 ground=mix(moss,paving,max(max(industrial,road)*(1.-reclaim),path));
        float grain=texture2D(field,p*8.).g;
        float split=abs(texture2D(field,p*.58).b+.06*grain-.5);
        float cracks=(1.-smoothstep(.0,.038,split))*smoothstep(.24,.68,spread+n*.35);
        ground*=.72+.35*grain-.27*cracks;
        float spill=smoothstep(.57,.77,n+.11*grain)*industrial;
        ground*=1.-spill*.44;
        float yardEdge=smoothstep(180.,250.,abs(q.y));
        float thaw=clamp(snow-.12*road-.21*path-.07*grain,0.,1.);
        diffuseColor.rgb=mix(ground*(.56+.85*n),vec3(.74,.82,.90),smoothstep(.76,1.1,n+thaw)*(1.-yardEdge));
      `)
  }
  const ground = new T.Mesh(new T.PlaneGeometry(660, 510, 32, 24), surface)
  ground.rotation.x = -Math.PI / 2
  ground.position.set(0, .012, 0)
  g.add(ground)
  return (age, winter, autumn, after) => {
    colonists.visible = after > 0
    colonists.scale.y = .001 + ease(after / 5.3)
    snow.value = winter
    spread.value = age
    evergreen(age, winter, autumn)
    leaves(age, winter, autumn)
    flowers.scale.y = .001 + ease((age - .2) / .4) * (1 - winter * .95)
    undergrowth.scale.y = .001 + ease((age - .02) / .47)
    ivy.forEach((layer, i) => {
      const growth = ease((age - .23 - i * .06) / .19)
      layer.visible = growth > .01
      layer.scale.y = .01 + .99 * growth
    })
  }
}
