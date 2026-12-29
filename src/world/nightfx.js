// The northern lights and the meteor shower (world/nightevents.js says when), drawn additively on the sky dome's sphere.
// Each is one mesh, hidden unless its night is on, so they cost nothing the rest of the time. Both are children of the
// dome (atmosphere.js), which keeps them round the camera.
import * as THREE from 'three/webgpu'
import {
  uniform, renderGroup, attribute, positionGeometry, texture, varying, vec2, vec3, float,
  mix, smoothstep, max, abs, exp, dot, cross, sin, cos, atan, floor, fract,
} from 'three/tsl'
import { rng } from './geo.js'
import { FIREBALL_EVERY, FIREBALL_TIME } from './nightevents.js'

const U = value => uniform(value).setGroup(renderGroup)
const TURN = Math.PI * 2

// Tiling value noise, a different one in each channel: CELLS lattice cells across.
const SIZE = 256, CELLS = 32
function noiseTexture() {
  const rand = rng(5821), lattice = Array.from({ length: CELLS * CELLS * 4 }, () => rand()), data = new Uint8Array(SIZE * SIZE * 4)
  const at = (x, y, c) => lattice[((y % CELLS) * CELLS + x % CELLS) * 4 + c]
  const ease = t => t * t * (3 - 2 * t)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const gx = x * CELLS / SIZE, gy = y * CELLS / SIZE, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = ease(gx - x0), fy = ease(gy - y0)
    for (let c = 0; c < 4; c++) {
      const top = at(x0, y0, c) * (1 - fx) + at(x0 + 1, y0, c) * fx, bottom = at(x0, y0 + 1, c) * (1 - fx) + at(x0 + 1, y0 + 1, c) * fx
      data[(y * SIZE + x) * 4 + c] = 255 * (top * (1 - fy) + bottom * fy)
    }
  }
  const t = new THREE.DataTexture(data, SIZE, SIZE)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

function additive() {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  })
  mat.userData.noSnow = true
  return mat
}
function hidden(geo, mat, name) {
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = name
  mesh.frustumCulled = false
  mesh.visible = false
  return mesh
}

// Curtains of light hanging low over the horizon, brightest in the north: a sharp lower edge that waves, rays fading
// upwards from green to violet. shown(dir): 0..1 how much of the sky that way is open (clouds, moon).
export function aurora(shown) {
  const noise = noiseTexture()
  const amount = U(0), time = U(0), facing = U(new THREE.Vector2(0, -1))
  const dir = varying(positionGeometry).normalize()
  // (round the sky from where they are brightest, the north unless a film has them elsewhere: facing, set below)
  const ahead = dir.x.mul(facing.x).add(dir.z.mul(facing.y)), aside = dir.z.mul(facing.x).sub(dir.x.mul(facing.y))
  // 0 there, ±.5 opposite. (Whole multiples of it sample the noise, so there is no seam.)
  const az = atan(aside, ahead).div(TURN)
  const sample = (u, v) => texture(noise, vec2(u, v)).level(0)
  // one curtain: its lower edge's height, how far the edge waves, how fine its rays, how fast it drifts
  function curtain(base, sway, rays, speed, row) {
    // long uneven folds, with smaller ripples on them
    const round = az.mul(TURN)
    const wave = sin(round.mul(2).add(time.mul(speed * .09)).add(row * 17)).mul(.3)
      .add(sin(round.mul(5).sub(time.mul(speed * .13)).add(row * 41)).mul(.14))
      .add(sample(az.mul(1).sub(time.mul(speed * .02)), float(row + .37)).g.sub(.5).mul(.4))
    const x = dir.y.sub(wave.mul(sway).add(base))
    // a soft lower edge, and light thinning out a long way up
    const profile = smoothstep(-.008, .016, x).mul(exp(max(x, 0).mul(-19)))
    // the rays lean and slide along the curtain
    const u = az.mul(rays).add(wave.mul(1.2)).add(x.mul(.45))
    const fine = sample(u.add(time.mul(speed * .02)), float(row + .61)).b
      .mul(.65).add(sample(u.mul(3).sub(time.mul(speed * .03)), float(row + .13)).a.mul(.35))
    // stretches of each curtain fade right out
    const patch = smoothstep(.3, .75, sample(az.mul(2).sub(time.mul(speed * .017)), float(row + .81)).a)
    const light = profile.mul(smoothstep(.2, .8, fine).mul(.75).add(.35)).mul(patch)
    // oxygen's green, paler where it burns brightest, with a faint red and violet far up
    const green = mix(vec3(.16, .85, .38), vec3(.42, .95, .55), exp(x.sub(.012).mul(x.sub(.012)).mul(-6000)))
    const colour = mix(green, vec3(.32, .07, .2), smoothstep(.035, .13, x))
    return colour.mul(light)
  }
  const north = smoothstep(-.6, .9, ahead).mul(.8).add(.2)
  const curtains = curtain(.05, .075, 6, 1, .06).add(curtain(.095, .09, 4, -.7, .42).mul(.45)).add(curtain(.03, .05, 8, .5, .73).mul(.25))
  const haze = vec3(.012, .085, .045).mul(exp(dir.y.mul(-13)))
  const mat = additive()
  mat.colorNode = curtains.mul(.75).add(haze).mul(north).mul(smoothstep(.004, .03, dir.y)).mul(shown(dir)).mul(amount)
  const mesh = hidden(new THREE.SphereGeometry(1, 96, 12, 0, TURN, 0, Math.PI / 2), mat, 'aurora')
  mesh.renderOrder = 101
  return {
    mesh, noise,
    // face: the way they are brightest ([x, z], a unit vector)
    set(a, clock, face = null) {
      amount.value = a
      if (face) facing.value.set(...face)
      // (the curtains move at a fifth of the clock's pace: calm)
      time.value = clock * .2
      mesh.visible = a > .005
    },
  }
}

// Where the shower comes from: high in the north
const RADIANT = vec3(0, .52, -.854)
export const METEORS = 115

// The shower: streaks falling away from the radiant, each on its own beat, a step round the sky each time, and every so
// often a fireball. All on the GPU: only the clock changes. One instance a meteor, a quad from tail to head.
export function meteors(shown) {
  const rand = rng(9043), start = new Float32Array(METEORS * 4), shape = new Float32Array(METEORS * 4), timing = new Float32Array(METEORS * 4)
  for (let i = 0; i < METEORS; i++) {
    // (the first is the fireball, whose beat fireballLight knows)
    const ball = i === 0
    const azimuth = ball ? 0 : rand() * TURN, height = ball ? .15 : rand.range(.045, .27)
    start.set([azimuth, height, ball ? 0 : rand.range(-.07, .07), +ball], i * 4)
    // length, half width, distance flown (radians), brightness
    // (most are faint, a few bright)
    shape.set(ball ? [.17, .0036, .24, 1.3] : [rand.range(.035, .11), rand.range(.001, .002), rand.range(.06, .14), .35 + 1.1 * rand() ** 3], i * 4)
    // period, how long it burns, its offset in the period (s), how far it steps round each time (radians)
    timing.set(ball ? [FIREBALL_EVERY, FIREBALL_TIME, 0, 2.4] : [rand.range(7, 17), rand.range(1.1, 2.1), rand() * 17, 2.39996], i * 4)
  }
  const geo = new THREE.InstancedBufferGeometry()
  // x: 0 at the tail, 1 at the head; y: across
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.setAttribute('mStart', new THREE.InstancedBufferAttribute(start, 4))
  geo.setAttribute('mShape', new THREE.InstancedBufferAttribute(shape, 4))
  geo.setAttribute('mTiming', new THREE.InstancedBufferAttribute(timing, 4))
  geo.instanceCount = METEORS

  const amount = U(0), time = U(0)
  const s = attribute('mStart', 'vec4'), q = attribute('mShape', 'vec4'), t = attribute('mTiming', 'vec4')
  const run = time.add(t.z).div(t.x), turn = floor(run)
  // 0..1 while it burns
  const life = fract(run).mul(t.x).div(t.y)
  // (the fireball stays in the north, where the camera starts off looking)
  const azimuth = mix(s.x.add(turn.mul(t.w)), sin(turn.mul(t.w)).mul(.45), s.w)
  const from = vec3(sin(azimuth).mul(cos(s.y)), sin(s.y), cos(azimuth).mul(cos(s.y)).negate())
  // away from the radiant along the sky, always falling
  const away = from.sub(RADIANT.mul(dot(from, RADIANT)))
  const down = vec3(away.x, abs(away.y).add(.25).negate(), away.z).normalize()
  const way = down.add(cross(from, down).mul(s.z)).normalize()
  const across = cross(from, way).normalize()
  const along = positionGeometry.x, side = positionGeometry.y
  // the head runs out, slowing a little, and the trail draws out behind it
  const flown = float(1).sub(float(1).sub(life.min(1)).pow(1.6))
  const reach = flown.mul(q.z).sub(float(1).sub(along).mul(q.x).mul(smoothstep(0, .5, life)))
  const p = from.add(way.mul(reach)).add(across.mul(side).mul(q.y)).normalize()

  const x = varying(along), y = varying(side), age = varying(life), bright = varying(q.w), ball = varying(s.w)
  const dir = varying(p).normalize()
  const core = float(1).sub(y.mul(y)).max(0)
  const tail = x.pow(1.7).mul(core.pow(2)).mul(smoothstep(.9, 1, x).oneMinus())
  // a small point of light at the head
  const gap = vec2(x.sub(.93).div(.07), y)
  const head = float(1).sub(dot(gap, gap)).max(0).pow(2)
  // (a white head running into a faint grey-green trail, the fireball's into amber)
  const hot = vec3(1, .96, .9), cool = mix(vec3(.3, .58, .55), vec3(.95, .5, .18), ball)
  const colour = mix(cool, hot, x.pow(4)).mul(tail).add(hot.mul(head).mul(.55))
  // swells and then lingers as it fades
  const flare = smoothstep(0, .22, age).mul(float(1).sub(smoothstep(.45, 1, age)))
  const mat = additive()
  mat.positionNode = p
  mat.colorNode = colour.mul(bright).mul(flare).mul(smoothstep(.006, .035, dir.y)).mul(shown(dir)).mul(amount)
  const mesh = hidden(geo, mat, 'meteors')
  mesh.renderOrder = 102
  return {
    mesh,
    // (with reduced motion the clock stands at 0: no streaks then)
    set(a, clock) {
      amount.value = a
      time.value = clock
      mesh.visible = a > .005 && clock > 0
    },
  }
}

// What both look through: cloudiness(uv) from the dome, and the moon's disc.
export function openSky({ fairLayer, cumulus, storm, moon, lit, radius, lift = 0 }) {
  return dir => {
    const u = atan(dir.z, dir.x.negate()).div(TURN)
    const cloud = fairLayer(dir, u, true).r
      .mul(smoothstep(.015 + lift, .08 + lift, dir.y)).mul(cumulus)
    const disc = smoothstep(.93, 1.04, float(1).sub(dot(dir, moon)).mul(2 / radius ** 2)).oneMinus().mul(lit)
    return float(1).sub(cloud).mul(float(1).sub(storm)).mul(float(1).sub(disc))
  }
}
