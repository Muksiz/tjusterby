// Sköldvik itself: the ground the game's refinery stands on, the sea beside it and the forest that was there first. The woods are
// felled a little before each piece of the plant is begun, the mud is paved, and the seasons pass over all of it.
import * as T from 'three'
import { FENCE } from '../../src/world/refineryplan.js'
import { X, Z, SEA, ROAD_RECTS, hill, inside, lift, pave, wooded } from '../../src/world/oil/oilplan.js'
import { noise } from '../../src/world/refinerygreen.js'
import { dSeg, smooth } from '../../src/world/geo.js'
import { random } from '../arkivet-lib/print.js'
import { clock, frost } from './build.js'
import { grove, spruceCrown, birchCrown } from './forest.js'
import { site as pump } from '../arkivet-lib/site.js'
import { cuts } from './plan.js'

// where the old yard's own set stands (decay.js): level, YARD.y over the site's zero
export const YARD = { x: pump.pump[0], y: 4.4, z: pump.pump[1] }
const FLAT = [[-216, 374, 12, 458], [-151, 287, 9, 380]]
const outOf = ([x0, z0, x1, z1], x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))
export const yardness = (x, z) => 1 - smooth(0, 16, Math.min(...FLAT.map(r => outOf(r, x, z))))
const fence = FENCE.map(([x, z]) => [X(x), Z(z)])
const offFence = (x, z) => fence.reduce((d, p, i) => Math.min(d, dSeg(x, z, p, fence[(i + 1) % fence.length])), 1e9)
// the shore keeps close to the fence on the east side
function shoreX(z) {
  const v = Math.max(-440, Math.min(438, z))
  let x = -1e9
  fence.forEach(([ax, az], i) => { const [bx, bz] = fence[(i + 1) % fence.length]; if ((az - v) * (bz - v) <= 0 && az !== bz) x = Math.max(x, ax + (bx - ax) * (v - az) / (bz - az)) })
  return x + 14 + (z < -440 ? (z + 440) * .3 : z > 438 ? (z - 438) * -.42 : 0) + (noise(z, 7, 60, 31) - .5) * 22
}
const shores = new Map()
const shore = z => { const k = Math.round(z / 4); if (!shores.has(k)) shores.set(k, shoreX(k * 4)); return shores.get(k) }
export function height(x, z) {
  const flat = yardness(x, z)
  let y
  if (inside(x, z)) y = hill(x, z) + lift(x, z)
  else {
    const d = offFence(x, z), far = smooth(4, 46, d)
    const land = 5 + (noise(x, z, 170, 710) * 42 + noise(x, z, 47, 3) * 13 - 12) * smooth(20, 260, d)
    y = lift(x, z) * (1 - far) + land * far
    const out = x - shore(z)
    y += (-24 - y) * smooth(-7, 15, out)
    // (islands, far out)
    if (out > 420) y = -24 + 46 * smooth(.6, .82, noise(x, z, 260, 91)) * smooth(420, 700, out)
  }
  return y * (1 - flat) + YARD.y * flat
}

const axis = (a, b, step, reach) => {
  const out = []
  for (let v = a; v <= b; v += step) out.push(v)
  for (let s = step, v = b; v < b + reach;) out.push(v += s *= 1.1)
  for (let s = step, v = a; v > a - reach;) out.unshift(v -= s *= 1.1)
  return out
}

// areas, plants: what is built where and when, and what grows there today (refinery.js)
export function land(g, { areas, plants }) {
  const cleared = (x, z) => {
    const yard = x > -152 && x < 10 && z > 286 && z < 446 || x < 10 && x > -220 && z > 376 && z < 446
    if (yard) return .35 + (446 - z) * .009 + noise(x, z, 30, 5) * .5
    if (!inside(x, z)) return x > shore(z) - 34 && Math.abs(z + 20) < 60 ? cuts.hamn : 999
    let t = z > -40 ? cuts.kontroll + 1 : x > 34 ? cuts.cisterner + .6 : cuts.torn + .6
    for (const a of areas) if (x > a.x0 - 9 && x < a.x1 + 9 && z > a.z0 - 9 && z < a.z1 + 9 && !/^(fence|masts|marks|avenues|yard|canopies|stands)/.test(a.name)) t = Math.min(t, a.from - .9)
    return t - noise(x, z, 24, 8) * .5
  }
  const xs = axis(-248, 332, 4, 2600), zs = axis(-476, 480, 4, 2600), nx = xs.length, nz = zs.length
  const at = new Float32Array(nx * nz * 3), info = new Float32Array(nx * nz * 4), index = []
  for (let j = 0, o = 0; j < nz; j++) for (let i = 0; i < nx; i++, o++) {
    const x = xs[i], z = zs[j], near = inside(x, z)
    at.set([x, height(x, z), z], 3 * o)
    let road = 99
    for (const [x0, z0, x1, z1] of ROAD_RECTS) { const q = outOf([x0, z0, x1, z1], x, z); road = Math.min(road, q || -Math.min(x - x0, x1 - x, z - z0, z1 - z)) }
    info.set([near ? Math.max(-9, Math.min(9, pave(x, z))) : 9, Math.min(9, road), near || outOf([-248, -476, 332, 480], x, z) === 0 ? cleared(x, z) : 999, yardness(x, z)], 4 * o)
    if (i && j) index.push(o, o - nx, o - 1, o - 1, o - nx, o - nx - 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(at, 3))
  geo.setAttribute('info', new T.BufferAttribute(info, 4))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const rnd = random(228), data = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < data.length; i++) data[i] = rnd() * 256
  const field = new T.DataTexture(data, 256, 256)
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.magFilter = T.LinearFilter
  field.minFilter = T.LinearMipmapLinearFilter
  field.generateMipmaps = field.needsUpdate = true
  const spread = { value: 0 }, autumn = { value: 0 }
  const surface = new T.MeshStandardMaterial({ roughness: .95 })
  surface.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { clock, frost, spread, autumn, field: { value: field } })
    shader.vertexShader = 'attribute vec4 info; varying vec4 plot; varying vec3 spot;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nplot=info; spot=position;')
    shader.fragmentShader = 'uniform sampler2D field; uniform float clock,frost,spread,autumn; varying vec4 plot; varying vec3 spot;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      vec2 p=spot.xz/256.;
      float n=texture2D(field,p*.23).r*.52+texture2D(field,p).g*.31+texture2D(field,p*5.).b*.17;
      float grain=texture2D(field,p*8.).a;
      vec3 moss=mix(vec3(.026,.048,.016),vec3(.13,.155,.045),n);
      moss=mix(moss,vec3(.21,.13,.035),autumn*.5*n);
      vec3 lawn=mix(vec3(.07,.12,.03),vec3(.12,.17,.05),n);
      vec3 mud=mix(vec3(.12,.075,.04),vec3(.23,.155,.09),n)*(.7+.6*grain);
      // ruts of the machines, crossing
      vec2 wander=(texture2D(field,p*.31).xy-.5)*26.;
      float ruts=smoothstep(.8,1.,sin((spot.x+wander.x)*1.3)*.5+.5)*smoothstep(.45,.7,texture2D(field,p*.6).z)
        +smoothstep(.8,1.,sin((spot.x*.4+spot.z+wander.y)*1.2)*.5+.5)*smoothstep(.45,.7,texture2D(field,p*.6).w);
      mud*=1.-.22*min(1.,ruts);
      float bare=smoothstep(plot.z,plot.z+.35,clock+.3*(n-.5));
      float laid=smoothstep(plot.z+1.6,plot.z+2.1,clock+.9*(n-.5));
      vec3 gravel=vec3(.21,.2,.175)*(.72+.5*grain);
      float slab=step(.02,min(fract(spot.x/6.),fract(spot.z/6.)));
      vec3 asphalt=mix(vec3(.105,.11,.115),vec3(.16,.158,.15),n)*(.8+.3*grain)*(.75+.25*slab);
      vec3 hard=mix(asphalt,vec3(.062,.066,.071)*(.85+.3*grain),1.-smoothstep(-.2,.2,plot.y));
      vec3 used=mix(hard,mix(gravel,lawn,smoothstep(.6,3.,plot.x)),smoothstep(-.3,.4,plot.x));
      vec3 ground=mix(moss,mix(mud,used,laid),bare);
      // the old yard: slabs, its road and drain, given back to moss crack by crack (as in the first cut of this film)
      vec2 q=spot.xz-vec2(${YARD.x}.,${YARD.z}.);
      float seam=step(.026,min(fract(q.x/5.),fract(q.y/5.)));
      float industrial=step(-67.,q.x)*step(q.x,84.)*step(-83.,q.y)*step(q.y,20.);
      float road=max(step(abs(q.x+74.),7.2)*step(q.y,7.6),step(abs(q.y+71.6),7.2)*step(-74.,q.x)*step(q.x,90.));
      float path=step(abs(q.y-33.),4.2);
      float lane=step(abs(q.x+74.),.11)*step(.5,fract(q.y/8.))*step(q.y,7.);
      float stripe=step(abs(abs(q.y+11.)-3.1),.072)*step(-56.,q.x)*step(q.x,57.);
      float drain=step(abs(q.y+15.),.18)*step(-56.,q.x)*step(q.x,57.);
      vec3 paving=vec3(.18,.175,.16)*(.54+.46*seam);
      paving=mix(paving,vec3(.073,.078,.082),max(road,path));
      paving=mix(paving,vec3(.65,.62,.49),max(lane,stripe));
      paving*=1.-drain*.7;
      float reclaim=smoothstep(.72,1.08,n+spread*.86+.16*(1.-seam));
      float used2=max(max(industrial,road),path)*laid;
      float open=max(bare*(1.-smoothstep(0.,.16,spread))*(1.-path),0.);
      vec3 yard=mix(mix(moss,mud,open*(1.-laid*.55)),paving,mix(max(industrial,road)*(1.-reclaim),1.,path)*laid);
      float split=abs(texture2D(field,p*.58).b+.06*grain-.5);
      float cracks=(1.-smoothstep(.0,.038,split))*smoothstep(.24,.68,spread+n*.35);
      yard*=.72+.35*grain-.27*cracks*used2;
      ground=mix(ground,yard,smoothstep(.3,.7,plot.w));
      ground=mix(ground,vec3(.17,.15,.12)*(.7+.5*grain),smoothstep(-7.5,-10.,spot.y));
      float snow=smoothstep(.76,1.1,n+frost*.86-.1*(1.-smoothstep(0.,1.,plot.y)));
      diffuseColor.rgb=mix(ground*(.62+.75*n),vec3(.74,.82,.9),snow);
    `)
  }
  const sheet = new T.Mesh(geo, surface)
  sheet.userData.own = true
  sheet.receiveShadow = true
  g.add(sheet)
  const water = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.MeshStandardMaterial({ color: 0x16313c, roughness: .24, metalness: .35 }))
  water.material.onBeforeCompile = shader => {
    shader.uniforms.clock = clock
    shader.uniforms.field = { value: field }
    shader.vertexShader = 'varying vec3 wave;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwave=position;')
    shader.fragmentShader = 'uniform sampler2D field; uniform float clock; varying vec3 wave;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      vec2 w=wave.xy/256.;
      float fade=1./(1.+length(vViewPosition)*.004);
      vec2 chop=texture2D(field,w*2.1+clock*.07).rg+texture2D(field,w*5.3-clock*.09).ba-1.;
      normal=normalize(normal+vec3(chop*.34*fade,0.));`)
  }
  water.rotation.x = -Math.PI / 2
  water.position.y = SEA
  water.userData.own = water.userData.noCastShadow = true
  g.add(water)

  // ---------- the forest ----------
  const firs = [], birches = [], close = [], closeBirches = []
  const plant = (x, z, h, fall, pale) => {
    const near = Math.hypot(x - YARD.x, z - YARD.z - 10) < 96, y = height(x, z)
    if (y < SEA + 1.2) return
    const tints = pale ? [0x749e38, 0x507d31, 0x668d37, 0x44813c] : [0x214932, 0x284f32, 0x356042, 0x193e2f]
    ;(pale ? near ? closeBirches : birches : near ? close : firs).push({ x, y: y - .2, z, h, start: -1, fall, tint: tints[Math.floor(4 * rnd())], yaw: rnd() * 6.28, width: .72 + .5 * rnd() })
  }
  // (the woods that still stand on the refinery's hills)
  for (const p of plants) if (/^(spruce|pine|birch)$/.test(p.kind) && wooded(p.x, p.z) && yardness(p.x, p.z) < .1) plant(p.x, p.z, 8 + 7 * rnd(), 999, p.kind === 'birch')
  for (let x = -222; x < 300; x += 8.2) for (let z = -448; z < 450; z += 8.2) {
    const px = x + rnd() * 8, pz = z + rnd() * 8
    if (!inside(px, pz) || wooded(px, pz) && yardness(px, pz) < .1) continue
    plant(px, pz, 9 + rnd() * 13, cleared(px, pz), noise(px, pz, 40, 77) > .6)
  }
  // Close to the first camera the wood is thick
  for (let i = 0; i < 520; i++) { const x = -150 + rnd() * 156, z = 330 + rnd() * 112; plant(x, z, 8 + rnd() * 13, cleared(x, z), noise(x, z, 40, 77) > .56) }
  for (let i = 0; i < 9000; i++) {
    const a = rnd() * 6.28, r = 60 + 900 * rnd() ** 1.4, x = 20 + Math.cos(a) * (r + 190), z = Math.sin(a) * (r + 330)
    if (inside(x, z) || offFence(x, z) < 5 || Math.abs(z + 6) < 22 && x < -200 || noise(x, z, 90, 913) < .25) continue
    // (the first camera stands here)
    if (Math.hypot(x + 125, z - 480) < 34 || x > -140 && x < 20 && z > 446 && z < 476) continue
    if (x < shore(z) - 4) plant(x, z, 9 + rnd() * 14, 999, noise(x, z, 60, 77) > .56)
  }
  const groves = [
    grove(g, spruceCrown(random(9), 6, 6), firs, false), grove(g, birchCrown(random(8), 16, 5), birches, true),
    grove(g, spruceCrown(random(3)), close, false), grove(g, birchCrown(random(4)), closeBirches, true),
  ]
  return (t, { age = 0, winter = 0, fall = 0 }) => {
    spread.value = age
    autumn.value = fall
    for (const grow of groves) grow(1, winter, fall, t)
  }
}
