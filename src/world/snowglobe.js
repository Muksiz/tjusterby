// Snäckviken's snow globe on the map (issue #222): the model (assets/buildings/snowGlobe.js) in the bay, its glass, the
// snow that always falls inside it, whatever the season outside, and its lights after dark. Only the snow moves, and
// the last of the fire: its coals breathe, a few sparks rise, and its light wanders over the snow.
import * as THREE from 'three/webgpu'
import {
  uniform, Fn, float, vec2, vec3, sin, cos, dot, fract, abs, pow, sqrt, length, distance, atan, smoothstep, mix, max, clamp, uv,
  vertexColor, positionWorld, positionView, positionViewDirection, normalView, instancedBufferAttribute, varying,
} from 'three/tsl'
import { standardMat } from './material.js'
import { rng } from './geo.js'
import { GLOBE, FLAKE_R, flakeSeeds, emberLight } from './globeplan.js'
import { snowGlobe, plaqueTexture } from '../assets/buildings/snowGlobe.js'

const FLAKES = { high: 1100, low: 350 }, SPARKS = 22

// the materials. Inside the glass the seasons never reach (noSnow), and after dark the fire and the Christmas tree
// light what is round them: worked out in the shader from where they are, with no lights added to the scene
function globeMats(u) {
  const inside = m => { m.userData.noSnow = true; return m }
  const inner = inside(standardMat({ vertexColors: true, roughness: .88, flatShading: true }))
  const lit = (at, reach) => float(1).div(float(1).add(pow(distance(positionWorld, at).div(reach), 2)))
  // (the firelight falls in soft tongues that turn slowly round it, fading out right by the coals)
  const off = positionWorld.xz.sub(u.fire.xz), a = atan(off.y, off.x)
  const dance = sin(a.mul(3).add(u.t.mul(.8))).mul(sin(a.mul(2).sub(u.t.mul(.55)))).mul(smoothstep(.2, 1.6, length(off))).mul(.65).add(1)
  const fire = lit(u.fire, 2).mul(u.flick).mul(dance)
  const glow = vec3(1, .3, .04).mul(fire).mul(.85)
    .add(vec3(1, .78, .5).mul(lit(u.xmas, 6)).mul(.4)).add(vec3(.16, .2, .32).mul(.25))
  // (the snow is bright with moonlight already, so near the fire that turns orange too, or the firelight would drown in it)
  inner.colorNode = mix(vec3(1), vec3(.95, .5, .2), clamp(fire, 0, 1).mul(u.night).mul(.85))
  inner.emissiveNode = vertexColor().rgb.mul(glow).mul(u.night)
  // the coals: each patch glows and dims in its own slow time, by day too
  const embers = inside(standardMat({ vertexColors: true, roughness: 1, flatShading: true }))
  const breath = sin(positionWorld.x.mul(23).add(u.t.mul(.9))).mul(sin(positionWorld.z.mul(19).sub(u.t.mul(.7)))).mul(.4).add(.8)
  embers.emissiveNode = vertexColor().rgb.mul(breath).mul(u.flick).mul(mix(float(.8), float(1.25), u.night))
  // the fairy lights: lit a little by day too
  const lights = inside(standardMat({ vertexColors: true, roughness: .4 }))
  lights.emissiveNode = vertexColor().rgb.mul(mix(float(.4), float(1.9), u.night))
  return {
    inner, embers, lights,
    wood: standardMat({ color: 0x5e2015, roughness: .28, metalness: .08 }),
    brass: standardMat({ vertexColors: true, roughness: .26, metalness: .72 }),
    garland: standardMat({ vertexColors: true, roughness: .8, flatShading: true }),
    plaque: inside(standardMat({ map: plaqueTexture(), roughness: .34, metalness: .45 })),
  }
}

// the glass: clear where you look straight through it, whiter towards its edge, with a window reflected in it as on
// every globe on a windowsill. Drawn in two halves, the far side first, with the snow between them
function glass(u) {
  const geo = new THREE.SphereGeometry(GLOBE.R, 64, 40, 0, Math.PI * 2, 0, Math.acos((GLOBE.FLOOR - GLOBE.CY) / GLOBE.R))
  const half = (side, order) => {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side })
    const front = side === THREE.FrontSide
    const rim = pow(float(1).sub(abs(dot(normalView, positionViewDirection))), front ? 2.6 : 3.2)
    let shine = float(0)
    if (front) {
      // four panes, bent with the glass, up on the left; a soft crescent of light opposite
      const p = normalView.xy.sub(vec2(-.5, .5)), q = vec2(p.x.sub(p.y).mul(.707), p.x.add(p.y).mul(.707))
      const bend = vec2(q.x, q.y.add(q.x.mul(q.x).mul(.9)))
      const box = (v, h) => float(1).sub(smoothstep(h - .02, h + .012, abs(v)))
      const bar = v => smoothstep(.006, .018, abs(v))
      const pane = box(bend.x, .2).mul(box(bend.y, .115)).mul(bar(bend.x)).mul(bar(bend.y))
      const l = length(normalView.xy)
      const moon = smoothstep(.84, .9, l).mul(float(1).sub(smoothstep(.92, .965, l))).mul(smoothstep(.75, 1, dot(normalView.xy, vec2(.64, -.77)).div(max(l, .01))))
      shine = pane.mul(.3).add(moon.mul(.4))
    }
    const a = rim.mul(front ? .62 : .3).add(front ? .035 : .02)
    m.colorNode = mix(vec3(.78, .88, .96), vec3(1), clamp(shine.mul(3), 0, 1)).mul(mix(float(1), float(.5), u.night))
    m.opacityNode = clamp(a.add(shine), 0, .9)
    const o = new THREE.Mesh(geo, m)
    o.position.y = GLOBE.CY; o.renderOrder = order
    return o
  }
  return [half(THREE.BackSide, 3), half(THREE.FrontSide, 6)]
}

// (sprites of a size in pixels: three's raycast would take each as a square that grows with the camera's distance,
// and find the globe under a pointer anywhere on the map)
const noPick = () => {}

function flakes(u, n) {
  const seedAttr = new THREE.InstancedBufferAttribute(flakeSeeds(n), 3), seed = instancedBufferAttribute(seedAttr)
  const mat = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, fog: false, sizeAttenuation: false })
  mat.positionNode = Fn(() => {
    // each falls in its own column (globeplan.js flakeColumn) while the whole fall slowly turns, so none leaves the glass
    const d = length(seed.xz), half = sqrt(max(0, float(FLAKE_R ** 2).sub(d.mul(d))))
    const lo = max(float(GLOBE.FLOOR), float(GLOBE.CY).sub(half)), hi = half.add(GLOBE.CY)
    const speed = float(.8).add(fract(seed.x.mul(7.13)).mul(.7))
    const y = fract(seed.y.sub(u.t.mul(speed).div(hi.sub(lo))))
    const a = u.t.mul(.05).add(sin(u.t.mul(.7).add(seed.z)).mul(.035)), c = cos(a), s = sin(a)
    return vec3(seed.x.mul(c).sub(seed.z.mul(s)), mix(lo, hi, y), seed.x.mul(s).add(seed.z.mul(c)))
  })()
  mat.sizeNode = clamp(u.px.mul(float(.15).add(fract(seed.z.mul(3.7)).mul(.13))).div(max(float(1), positionView.z.negate())), 1, 7)
  mat.colorNode = vec3(.97, .985, 1).mul(mix(float(1), float(.6), u.night))
  mat.opacityNode = float(.92).mul(float(1).sub(smoothstep(.28, .5, length(uv().sub(.5)))))
  const o = new THREE.Sprite(mat)
  o.count = n; o.frustumCulled = false; o.renderOrder = 5; o.raycast = noPick
  return o
}

// what rises from the coals: a soft glow over them, and a few orange sparks that drift up, sway and go out
function fireGlow(u) {
  // (blended, not added: over white snow added light would only turn white)
  const soft = { transparent: true, depthWrite: false, fog: false }
  const haze = new THREE.SpriteNodeMaterial(soft)
  haze.colorNode = vec3(1, .3, .05)
  haze.opacityNode = pow(clamp(float(1).sub(length(uv().sub(.5)).mul(2)), 0, 1), 2.2).mul(u.flick).mul(mix(float(.2), float(.5), u.night))
  const glow = new THREE.Sprite(haze)
  glow.scale.set(1.9, 1.5, 1); glow.position.y = .18; glow.renderOrder = 4

  const r = rng(58), seed = instancedBufferAttribute(new THREE.InstancedBufferAttribute(Float32Array.from({ length: SPARKS * 3 }, () => r()), 3))
  const mat = new THREE.PointsNodeMaterial({ ...soft, sizeAttenuation: false })
  // (life: 0 as it leaves the coals, 1 as it goes out, five to ten seconds later)
  const life = fract(seed.y.add(u.t.mul(float(.1).add(seed.z.mul(.1)))))
  mat.positionNode = Fn(() => {
    const a = seed.x.mul(6.283), d = sqrt(seed.z).mul(.2), sway = sin(u.t.mul(.8).add(seed.x.mul(40)).add(life.mul(5))).mul(life).mul(.22)
    return vec3(cos(a).mul(d.add(life.mul(.18))).add(sway), life.mul(float(1).add(seed.x.mul(1.1))), sin(a).mul(d.add(life.mul(.18))).add(sway.mul(.6)))
  })()
  mat.sizeNode = clamp(u.px.mul(float(.035).add(seed.x.mul(.025))).div(max(float(1), positionView.z.negate())), 1, 6)
  mat.colorNode = mix(vec3(1, .36, .04), vec3(.85, .1, .01), varying(life))
  const out = varying(smoothstep(0, .08, life).mul(float(1).sub(smoothstep(.45, 1, life))).mul(float(.75).add(sin(u.t.mul(3.1).add(seed.y.mul(60))).mul(.25))))
  mat.opacityNode = out.mul(float(1).sub(smoothstep(.2, .5, length(uv().sub(.5)))))
  const sparks = new THREE.Sprite(mat)
  sparks.name = 'sparks'
  sparks.count = SPARKS; sparks.frustumCulled = false; sparks.renderOrder = 4; sparks.raycast = noPick
  const g = new THREE.Group()
  g.add(glow, sparks)
  return { group: g, sparks }
}

// at: [x, z] on the map. update(dt, { pxScale, night, dark }); dark: the map isn't open there (unseen.js), and the glass, the
// snow and the fire, which take no fog and would shine in the black, aren't drawn; reduce: the snow hangs still, and no sparks rise
export function buildSnowGlobe(scene, [x, z], { quality = 'high', reduce = false } = {}) {
  const u = { t: uniform(0), night: uniform(0), flick: uniform(1), px: uniform(1), fire: uniform(new THREE.Vector3()), xmas: uniform(new THREE.Vector3()) }
  const g = snowGlobe(globeMats(u)), { fire, xmas } = g.userData
  g.position.set(x, 0, z)
  u.xmas.value.set(x + xmas[0], xmas[1], z + xmas[2])
  const [back, front] = glass(u), snow = flakes(u, FLAKES.high)
  const ember = fireGlow(u)
  ember.group.position.set(...fire); ember.sparks.visible = !reduce
  const airy = new THREE.Group()
  airy.name = 'glass'
  airy.add(back, ember.group, snow, front)
  g.add(airy)
  scene.add(g)
  const setQuality = q => { snow.count = FLAKES[q] ?? FLAKES.high }
  setQuality(quality)
  let t = 0
  return {
    group: g, setQuality,
    get time() { return t },
    update(dt, { pxScale = 1, night = 0, dark = false } = {}) {
      airy.visible = !dark
      if (!reduce) t += dt
      u.t.value = t; u.px.value = pxScale; u.night.value = night
      const e = emberLight(t)
      u.flick.value = e.k
      u.fire.value.set(x + fire[0] + e.dx, fire[1] + .3, z + fire[2] + e.dz)
    },
  }
}
