// The gravel pit after closing. Eight beats of tremors, twelve of pursuit and eight over the lip of the pit.
// The van travels towards +Z. Beat zero here is the return of the bass in trailer2/slam.
import { T, PI, tau, sin, cos, node, range, drum, form, shot, instances, finish, lit, mist, slab } from '../../trailer/art/workshop.js'
import { mill } from '../../game-intro/film/quarry.js'
import { setupCinema, gravelMat } from '../../game-intro/film/setkit.js'
import { nasteVan } from '../../../src/assets/vehicles/nasterides.js'
import { damageCar, resetCarDamage } from '../../../src/assets/vehicles/playercar.js'
import { clamp, contact, ease, gameCar, hash, mix, puffs } from '../art.js'

// The ground: flat where they drive, rising into banks on both sides and behind. It is drawn as a grid of CELL metres, and
// lay() is how high the drawn grid is at x, z: everything that stands in the pit is put there.
const CELL = 1.8
const bank = (x, z) => ease(Math.abs(x), 6, 48) * (8 + 4 * sin(x * .17 + z * .07) + 2 * cos(z * .2)) + ease(-z, 40, 100) * (10 + 3 * sin(x * .11))
function lay(x, z) {
  const a = Math.floor(x / CELL) * CELL, b = Math.floor(z / CELL) * CELL, u = (x - a) / CELL, v = (z - b) / CELL
  return mix(mix(bank(a, b), bank(a + CELL, b), u), mix(bank(a, b + CELL), bank(a + CELL, b + CELL), u), v)
}
// Stand something with this footprint (half its length and width) on the slope, turned by yaw.
function stand(o, x, z, yaw, long, wide) {
  const ahead = [cos(yaw), -sin(yaw)], side = [sin(yaw), cos(yaw)]
  const at = (d, k) => new T.Vector3(x + d[0] * k, lay(x + d[0] * k, z + d[1] * k), z + d[1] * k)
  const [f, b, r, l] = [at(ahead, long), at(ahead, -long), at(side, wide), at(side, -wide)]
  const X = f.clone().sub(b).normalize(), Y = r.clone().sub(l).cross(X).normalize()
  o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, X.clone().cross(Y)))
  // (a little into the sand, as heavy as it is)
  o.position.set(x, (f.y + b.y + r.y + l.y) / 4 - .07, z)
}

function pit(scene, ctx) {
  const sun = setupCinema(scene, ctx, {
    sunAlt: 3, sunDir: [.75, .32, -.67], clouds: .23, shadowSpan: 57, fogDensity: .009,
    fogColor: 0xe9a45f, envGround: 0x996134, keyColor: 0xffc777, keyIntensity: 4.2, skyIntensity: 1.25, rimIntensity: 1.1,
  })
  const sand = gravelMat({ color: 0xe3aa64, rx: 30, ry: 30 })
  const land = new T.PlaneGeometry(200 * CELL, 200 * CELL, 200, 200).rotateX(-PI / 2)
  const p = land.attributes.position
  for (let i = 0; i < p.count; i++) {
    p.setY(i, bank(p.getX(i), p.getZ(i)))
  }
  land.computeVertexNormals()
  form(scene, land, sand).castShadow = false
  mill(node(scene, 23, 1, -30))
  works(scene)
  instances(scene, new T.DodecahedronGeometry(1), sand, 550, (o, i) => {
    const x = (i % 2 ? -1 : 1) * (4 + 16 * hash(i)), z = hash(i, 2) * 124 - 40
    o.position.set(x, lay(x, z), z)
    o.scale.setScalar(.05 + hash(i, 3) ** 4 * .88)
  })
  return sun
}

// A worm after Dune's: ring upon ring of overlapping, cracked sand-coloured hide, three thick lips round a round mouth,
// and thousands of long thin teeth that lean into the dark of its throat. Sand pours off all of it.
const R = 11.6, LONG = 2.8
// a lump on the hide: the same at the seam, as it goes by the angle
const rough = (a, v, k) => .5 * sin(a * 7 + v * 3 + k) + .3 * sin(a * 17 - v * 5 + k * 2.3) + .2 * sin(a * 41 + v * 11 + k * 5)
// one collar: narrow at the front, flaring to a ragged lip at the back that overlaps the next
function collar(k, mat) {
  const profile = [[.9, 1.5], [.95, 1.1], [.965, .5], [.985, -.2], [1.02, -.9], [1.065, -1.45], [1.075, -1.7], [1.0, -1.72], [.9, -1.5]]
  const geo = new T.LatheGeometry(profile.map(([r, z]) => new T.Vector2(r * R, z * LONG / 2.35)), 180)
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), r = Math.hypot(x, z)
    const j = i % profile.length, lip = j >= 4 && j <= 7
    const crack = Math.abs(sin(a * 23 + sin(y * 2.4 + k) * 1.8)) < .13 ? 1 : 0
    const s = 1 + .022 * rough(a, y * 2, k) - .018 * crack
    const jag = lip ? .3 * Math.abs(sin(a * 31 + k * 2)) + .18 * rough(a, k, 3) : 0
    p.setXYZ(i, x / r * r * s, y - jag, z / r * r * s)
    c.set(0x8d7258).offsetHSL(0, 0, .055 * rough(a, y, k + 4) + (j === 6 ? .09 : 0) - (j > 6 || j < 2 ? .13 : 0) - .1 * crack)
    col.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3))
  geo.computeVertexNormals()
  geo.rotateX(PI / 2)
  return new T.Mesh(geo, mat)
}
function worm(scene) {
  const grain = gravelMat({ color: 0xffffff, rx: 24, ry: 3 })
  const hide = finish(0xffffff, .88, 0, { vertexColors: true, map: grain.map, bumpMap: grain.map, bumpScale: 2.5, side: T.DoubleSide })
  const bands = range(34, k => {
    const g = node(scene), o = collar(k, hide)
    o.castShadow = o.receiveShadow = true
    g.add(o)
    // warts and plates along each lip
    instances(g, new T.DodecahedronGeometry(1), finish(0x7a6047, .95, 0, { flatShading: true }), 70, (w, i) => {
      const a = i * tau / 70 + hash(i, k) * .06, r = R * (1.01 + hash(i, k + 1) * .05)
      w.position.set(r * sin(a), r * cos(a), -LONG * (.15 + hash(i, k + 2) * .5))
      w.rotation.set(hash(i, k) * 3, hash(i, 2) * 3, -a)
      w.scale.set(.2 + hash(i, k + 3) * .3, .12 + hash(i, k + 4) * .16, .3 + hash(i, 7) * .6)
      return new T.Color().setScalar(.7 + hash(i, k + 5) * .55)
    })
    return g
  })
  const jaw = node(bands[0], 0, 0, 1.7)
  // the throat: a dark funnel going back, ringed with ridges that fade into black
  const throat = form(jaw, new T.CylinderGeometry(R * .94, R * .12, 9, 96, 12, true).rotateX(PI / 2), finish(0x5a2418, .6, 0, { side: T.BackSide }), 0, 0, -3.4)
  throat.castShadow = false
  drum(jaw, 0x050202, 0, 0, -7.9, R * .14, .1, 'z')
  // the lips: three great flaps, thick and wrinkled, that meet in a round mouth
  for (let k = 0; k < 3; k++) {
    const arc = tau / 3 - .035
    for (const [r, thick, z, color] of [[R * .99, .95, .55, 0x967a5e], [R * .915, .5, 1.25, 0xa98566], [R * .86, .22, 1.6, 0x9c4a38]]) {
      const geo = new T.TorusGeometry(r, thick, 20, 140, arc), p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), q = 1 + .016 * sin(a * 53 + k) + .012 * rough(a, p.getZ(i), k)
        p.setXYZ(i, x * q, y * q, p.getZ(i) * (1 + .18 * sin(a * 67)) + .9 * Math.max(0, sin(PI * clamp(a / arc))) * (r / R) ** 4)
      }
      geo.computeVertexNormals()
      form(jaw, geo, finish(color, .75, 0, { bumpMap: grain.map, bumpScale: 2 }), 0, 0, z).rotation.z = k * tau / 3
    }
  }
  // teeth: long, thin and a little bent, row behind row into the dark
  const tooth = new T.ConeGeometry(1, 1, 5, 6, true).translate(0, .5, 0), q = tooth.attributes.position
  for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + 2.6 * q.getY(i) ** 2)
  tooth.computeVertexNormals()
  const ivory = finish(0xf3e2bd, .35, .05, { emissive: 0x4a2a12 })
  const rows = range(11, j => {
    const ring = node(jaw, 0, 0, 1.35 - j * .62), r = R * (.88 - j * .064), n = 190 - j * 11
    instances(ring, tooth, ivory, n, (o, i) => {
      const a = (i + hash(i, j) * .7) * tau / n, len = (2.1 + hash(i, j + 20) * 2.1) * (1 - .05 * j)
      o.position.set(r * -sin(a), r * cos(a), 0)
      o.rotation.set(.42 - hash(i, j + 40) * .24, 0, PI + a + .14 * (hash(i, j + 60) - .5), 'ZXY')
      o.scale.set(.085 * (1 - .04 * j), len, .085 * (1 - .04 * j))
      return new T.Color().setScalar((1 - j * .078) ** 2.4)
    })
    return ring
  })
  // sand pouring off the lips and flanks
  const pour = puffs(scene, 2600, 0xe4b87a, (i, b) => {
    const band = bands[(i % 7) * (i % 3 ? 1 : 2)]
    if (!band.visible) return null
    const age = (b * .42 + hash(i, 1)) % 1, a = (hash(i) * 1.5 - .75) * PI + (i % 2 ? PI : 0)
    const r = R * (1.03 + age * .04)
    const y = band.position.y + r * Math.abs(cos(a)) * (cos(a) > 0 && i % 5 ? -1 : cos(a) > 0 ? 1 : -1) * .96 - age * age * 9
    return y > 0 ? [band.position.x + r * sin(a), y, band.position.z + 1.4 + hash(i, 2), .16 + age * .7 + hash(i, 3) ** 3 * .5, .75 * (1 - age)] : null
  })
  return b => {
    const rise = 1 - Math.exp(-Math.max(0, b + .2) * .68)
    let x = -6 + 6 * ease(b, 5, 15), y = -12.5 + 31 * rise - 10 * ease(b, 6, 12), z = -18.5 + 3.5 * Math.max(0, b)
    for (const [i, band] of bands.entries()) {
      const tilt = mix(-.56, .18, ease(b, 0, 8)) - 1.6 * ease(i, 1, 20)
      band.position.set(x, y, z)
      const yaw = .24 + .85 * ease(i, 0, 8) + .12 * sin(b * .31)
      band.rotation.set(tilt, yaw, 0, 'YXZ')
      band.visible = y > -14
      band.scale.setScalar(1 - .008 * i + .022 * sin(i * 1.1 - b))
      y += LONG * sin(tilt)
      z -= LONG * cos(tilt) * cos(yaw)
      x -= LONG * cos(tilt) * sin(yaw)
    }
    rows.forEach((g, j) => { g.rotation.z = .025 * sin(b * .9 + j * .7) })
    pour(b)
  }
}

// What Box Schakt has standing about: an excavator, wheel loader, floodlights, site cabins, drums, pipes, tyres,
// a fence and the ruts of a hundred loads. All of it well away from where the van drives.
function works(scene) {
  const yellow = finish(0xe8a317, .5, .25), dark = finish(0x24272c, .7, .35), glass = finish(0x27404f, .15, .6), steel = finish(0x8f969c, .45, .7)
  const track = (g, z) => {
    slab(g, dark, 0, .55, z, 4.6, 1.1, .8, .5)
    for (let i = 0; i < 5; i++) drum(g, steel, -1.7 + i * .85, .55, z, .34, .9, 'z')
    instances(g, new T.BoxGeometry(.16, .08, .9), steel, 22, (o, i) => o.position.set(-2.1 + (i % 11) * .42, i < 11 ? 1.13 : .03, z))
  }
  const digger = node(scene)
  stand(digger, -13, 20, -.5, 2.1, 1.5)
  contact(digger, -.1, .12, 0, 7.4, 5.4, .8)
  for (const z of [-1.3, 1.3]) track(digger, z)
  slab(digger, yellow, -.4, 1.75, 0, 3.6, 1.2, 2.6, .2)
  slab(digger, yellow, .45, 3, -.65, 1.5, 1.5, 1.1, .1)
  slab(digger, glass, .5, 3.1, -.65, 1.54, 1.05, 1.02)
  slab(digger, dark, -1.9, 2.1, 0, .8, 1.5, 2.65, .25)
  drum(digger, dark, -1.2, 3, .7, .13, 1.4)
  const arm = (a, b, w) => {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), mid = from.clone().add(to).multiplyScalar(.5), d = to.sub(from)
    const o = slab(digger, yellow, mid.x, mid.y, mid.z, d.length(), w, w * .8, .08)
    o.rotation.z = Math.atan2(d.y, d.x)
  }
  arm([.6, 2.2, .45], [3.6, 5.4, .45], .6)
  arm([3.6, 5.4, .45], [6, 2.2, .45], .42)
  arm([1.2, 2.2, .45], [2.7, 4.1, .45], .17)
  const bucket = form(digger, new T.CylinderGeometry(.9, .9, 1.4, 16, 1, false, 0, PI * 1.15).rotateX(PI / 2), dark, 6, 1.5, .45)
  bucket.rotation.z = -2.2
  for (let i = 0; i < 4; i++) slab(digger, steel, 6.85, .95, -.1 + i * .37, .35, .09, .09)
  const loader = node(scene)
  stand(loader, 14.5, 6, 2.4, 1.5, 1.2)
  contact(loader, .2, .12, 0, 6.4, 4.8, .8)
  for (const x of [-1.5, 1.5]) for (const z of [-1.2, 1.2]) {
    form(loader, new T.TorusGeometry(.68, .34, 12, 24), dark, x, .95, z)
    drum(loader, yellow, x, .95, z, .36, .5, 'z')
  }
  slab(loader, yellow, -.5, 1.7, 0, 3.8, .9, 1.7, .15)
  slab(loader, yellow, -.2, 2.95, 0, 1.7, 1.7, 1.6, .1)
  slab(loader, glass, -.2, 3.05, 0, 1.74, 1.2, 1.5)
  for (const z of [-.8, .8]) slab(loader, yellow, 1.9, 1.5, z, 2.3, .22, .18).rotation.z = -.3
  slab(loader, dark, 3.25, .8, 0, .9, 1.1, 2.9, .2)
  // floodlights on lattice masts
  for (const [x, z] of [[-17, 34], [17, 30], [-18, -6], [19, -8]]) {
    const y = lay(x, z) - .1
    for (const dx of [-.3, .3]) drum(scene, steel, x + dx, y + 6.5, z, .07, 13)
    for (let i = 0; i < 12; i++) slab(scene, steel, x, y + 1.6 + i, z, .82, .05, .05).rotation.z = i % 2 ? .9 : -.9
    slab(scene, dark, x, y + 13.2, z, 1.8, .7, .3)
    for (let i = 0; i < 4; i++) slab(scene, lit(0xfff0cc, 5), x - .65 + i * .43, y + 13.2, z + .17, .32, .4, .04)
  }
  // cabins with lit windows
  for (const [x, z, color] of [[-15, 40, 0x2c6a8f], [-15.5, 47, 0xb5432c], [18, 45, 0x37724f]]) {
    // (level, its uphill side dug in, on a footing down to the sand)
    const y = lay(x, z) + 1.45
    slab(scene, dark, x, y - 1.6, z, 2.7, 1.6, 5.7)
    slab(scene, color, x, y, z, 3, 2.6, 6, .05)
    for (let i = 0; i < 15; i++) slab(scene, color, x + (x < 0 ? 1.53 : -1.53), y, z - 2.8 + i * .4, .06, 2.5, .1)
    for (const dz of [-1.5, 1.2]) slab(scene, lit(0xffd48a, 2), x + (x < 0 ? 1.58 : -1.58), y + .3, z + dz, .02, .8, 1.1)
  }
  // oil drums, concrete pipes, spare tyres and a wire fence along both banks
  for (let i = 0; i < 26; i++) {
    const x = -9 - hash(i) * 3.5, z = 8 + hash(i, 1) * 34
    drum(scene, i % 3 ? 0x2b5f9e : 0xa8321f, x, lay(x, z) + .46, z, .36, 1)
    contact(scene, x, lay(x, z) + .05, z, 1.2, 1.2, .6)
  }
  for (let i = 0; i < 9; i++) {
    const up = Math.floor(i / 5), x = -10.5 - (i % 3) * .2 - up * .9, z = -22 + (i % 5) * 1.8
    const o = form(scene, new T.CylinderGeometry(.85, .85, 3, 28, 1, true), finish(0xb4aa9c, .9, 0, { side: T.DoubleSide }), x, lay(x, z) + .8 + up * 1.5, z)
    o.rotation.z = PI / 2
  }
  for (let i = 0; i < 12; i++) {
    const x = 10 + (i % 3) * 1.7, z = -5 - Math.floor(i / 3) % 2 * 1.8
    form(scene, new T.TorusGeometry(.75, .32, 10, 22).rotateX(PI / 2), dark, x, lay(x, z) + .28 + Math.floor(i / 6) * .62, z)
  }
  for (const x of [-20, 21]) {
    const foot = k => new T.Vector3(x, lay(x, -45 + k * 2.4), -45 + k * 2.4)
    instances(scene, new T.BoxGeometry(.12, 2.2, .12), dark, 60, (o, i) => o.position.copy(foot(i)).setY(foot(i).y + .95))
    // three wires from post to post
    instances(scene, new T.BoxGeometry(.03, .03, 1), steel, 177, (o, i) => {
      const k = Math.floor(i / 3), a = foot(k), b = foot(k + 1)
      o.position.copy(a).lerp(b, .5); o.position.y += .6 + (i % 3) * .65
      o.rotation.x = -Math.atan2(b.y - a.y, b.z - a.z); o.scale.z = a.distanceTo(b)
    })
  }
  instances(scene, new T.BoxGeometry(.34, .02, .16), finish(0x6a4526, .95), 900, (o, i) => {
    o.position.set((i % 4) * .62 + (i % 4 > 1 ? 1.4 : -.6) + .25 * sin(Math.floor(i / 4) * .09), .015, -42 + Math.floor(i / 4) * .36)
  }).castShadow = false
  instances(scene, new T.DodecahedronGeometry(1), finish(0x9a6d40, .95, 0, { flatShading: true }), 2600, (o, i) => {
    const x = (hash(i, 31) - .5) * 34, z = hash(i, 32) * 120 - 45
    o.position.set(x, lay(x, z) + .01, z)
    o.scale.setScalar(.02 + hash(i, 33) ** 4 * .14)
    o.rotation.set(hash(i, 34) * 3, hash(i, 35) * 3, 0)
  })
}

export function masken(scene, ctx) {
  const sun = pit(scene, ctx), breach = worm(scene)
  const van = nasteVan(), driver = van.userData
  driver.sits(true)
  gameCar(scene, () => van)
  const shade = contact(scene, 0, .02, 0, 3.5, 6.8)
  for (const s of [-1, 1]) mist(van, 0xffe6bc, 2.68, .8, s * .76, 1.1, .7, .85).material.blending = T.AdditiveBlending
  // The cut to the bank is from the other side of the ramp, as the front axle leaves it.
  const ramp = slab(scene, gravelMat({ color: 0xbe8a52 }), 2, -.47, 39.6, 8, 4.2, 8)
  ramp.rotation.x = -.46
  slab(scene, 0x905837, 2, .57, 40, 7.3, 1.14, 3.8)
  const dust = puffs(scene, 1700, 0xeeb370, (i, b) => {
    const born = -9 + hash(i) * 28, age = b - born
    if (age < 0 || age > 5) return null
    const a = hash(i, 2) * tau, r = (born < 0 ? 1.6 : 8) + age * 1.7
    return [-6 + cos(a) * r, age * hash(i, 4) * (born < 0 ? .4 : 2.6), -17 + born * 3.5 + sin(a) * r,
      (born < 0 ? 2 : 5) + age, .54 * (1 - age / 5)]
  })
  const gravel = puffs(scene, 1500, 0x633824, (i, b) => {
    const t = (b - hash(i, 2) * 2) * .36
    if (t < 0) return null
    const a = hash(i) * tau, r = 7 + t * (2 + 6 * hash(i, 1)), y = t * (8 + 14 * hash(i, 3) - 4.9 * t)
    return y > 0 ? [-6 + r * cos(a), y, -16 + r * sin(a), .07 + hash(i, 4) ** 3 * .55, 1] : null
  })
  const trail = puffs(scene, 450, 0xf2bc80, (i, b) => {
    const age = i / 150, birth = b - age
    if (birth > 12) return null
    return [2 + (hash(i) - .5) * (2 + age * 2), age * .8 + 3 * ease(birth, 9.5, 12),
      6 + birth * 3 - 2, .65 + age * 1.5, .44 * (1 - age / 3)]
  })
  return (cam, u, t) => {
    const b = u * 28 - 8, air = Math.max(0, b - 12) * .21, z = 6 + 3 * b
    const h = Math.max(0, z - 35) * .49
    const y = b < 12 ? h : 3.43 + air * (7 - 4.9 * air)
    van.position.set(2, y + .025 + .14 * ease(b, 9.3, 10.1), z)
    van.rotation.set(.025 * cos(t * 19), -PI / 2, .46 * ease(b, 9.1, 10.22) - air * .55, 'YZX')
    for (const w of driver.wheels) w.userData.spin.rotation.z = -z / driver.wheelRadius
    shade.position.z = z
    shade.position.x = 2
    shade.material.opacity = .8 * (1 - ease(y, 0, 1))
    breach(b)
    dust(b); gravel(b); trail(b)
    const reveal = ease(b, -2, 3), kick = Math.exp(-Math.abs(b) * .9)
    if (b < 7) {
      shot(cam, [mix(6, 3, reveal), 1.05 + .23 * kick * sin(t * 67), z + 8 + reveal * 6],
        [mix(2, -.55, reveal), 1.16 + reveal * (4.6 - 1.9 * ease(b, 6, 11)) + y, z - 3], 40 + 15 * reveal, -.05 * kick)
    } else if (b < 12) {
      shot(cam, [14, 1 + .68 * (b - 7), z + 6], [1, y + 1.8, z - 2], 39, .07)
    } else {
      const pass = ease(b, 12, 20)
      shot(cam, [mix(11, 4.2, pass), 1.2, 62], [2, y + 1.2, Math.min(60, z)], 43 + 29 * pass, -.09)
    }
    sun.update(cam, t)
  }
}

// Take the firm's name and motto off the van: of its stickers (livery, src/assets/oil/rides.js) only the plates stay.
function plain(van) {
  van.traverse(o => {
    const g = o.geometry, uv = g?.attributes.uv
    if (!o.isMesh || o.material.map?.image?.width !== 1024 || o.material.map.image.height !== 512 || !g.index) return
    const plate = i => uv.getX(i) > .5 && uv.getX(i) < .75 && uv.getY(i) > .4 && uv.getY(i) < .52
    o.geometry = g.clone().setIndex([...g.index.array].filter((_, k, all) => [0, 1, 2].every(n => plate(all[k - k % 3 + n]))))
  })
}

// After surviving the worm, the van meets the one unbreakable bollard in the quarry.
export function smallen(scene, ctx) {
  const sun = pit(scene, ctx), van = nasteVan()
  van.userData.sits(true)
  gameCar(scene, () => van)
  plain(van)
  const { wheels, wheelRadius } = van.userData
  const { damageMeshes, glassOf } = van.userData
  van.traverse(o => { if (o.geometry === glassOf) damageMeshes.push(o) })
  const shade = contact(scene, 0, .02, 0, 7, 3.3)
  const loose = wheels[0].userData.spin.children[0].clone()
  scene.add(loose)
  const tire = contact(scene, 0, .03, 0, 1, .6)
  drum(scene, 0xbc1d0c, 1.6, .59, 0, .2, 1.18)
  for (const y of [.42, .94]) drum(scene, 0xfff5dc, 1.6, y, 0, .21, .19)
  contact(scene, 1.6, .02, 0, 1, 1)
  const dust = puffs(scene, 470, 0xdbc2a4, (i, t) => {
    const age = t - hash(i, 1) * 2.4
    if (age < 0 || age > 1.6) return null
    return [.95 - t * .46 + (hash(i) - .5) * (1 + age), .73 + age * 1.6, (hash(i, 2) - .44) * (1 + age * 1.5),
      .37 + age * 2, .28 * (1 - age / 1.6)]
  })
  const sparks = puffs(scene, 320, 0xffde6a, (i, t) => {
    const dt = t - .22 * hash(i, 1)
    if (dt < 0) return null
    const y = .64 + dt * (5 * hash(i) - 7 * dt)
    return y > 0 ? [1.32 + dt * (hash(i, 2) - .45) * 9, y, dt * (hash(i, 3) - .6) * 12, .09, 1] : null
  })
  return (cam, u, t) => {
    const b = u * 12 - 2.5, dt = Math.max(0, b * .27)
    if (b < 0) resetCarDamage(van)
    else if (!van.userData.damaged) damageCar(van, { lx: 2.6, lz: -.1, severity: 1, fatal: true })
    const bounce = Math.max(0, dt - 1.12)
    const pitch = Math.max(0, dt * (1.84 - 1.64 * dt)) + Math.max(0, bounce * (.65 - 2 * bounce))
    const x = -1.24 + 3.6 * Math.min(b, 0) + .32 * ease(dt, 0, .09) - 1.32 * ease(dt, .09, 1.65)
    const lift = Math.max(0, -b - 1) * .68
    van.position.set(x, lift + 1.78 * sin(pitch), 0)
    van.rotation.z = -.16 * lift - pitch
    shade.position.x = x
    shade.material.opacity = .85 - .42 * (pitch + lift)
    for (const w of wheels) w.userData.spin.rotation.z = -x / wheelRadius
    wheels[0].visible = b < 0
    loose.visible = tire.visible = b >= 0
    const hop = Math.max(0, dt - 1.4)
    const h = Math.max(0, dt * (6.86 - 4.9 * dt)) + Math.max(0, hop * (3.4 - 4.9 * hop))
    loose.position.set(.5 + dt * 1.46, wheelRadius + h, -.86 - dt * 1.48)
    loose.rotation.set(.35 * cos(dt * 8), PI - .62, dt * 10)
    tire.position.set(loose.position.x, .03, loose.position.z)
    tire.material.opacity = .8 / (1 + h)
    dust(b * .27); sparks(b * .27)
    const shake = b < 0 ? 0 : .29 * Math.exp(-dt * 4)
    const follow = Math.min(0, b) * 2.5
    shot(cam, [follow + 4.7 - 1.8 * u, 1.22 + shake * sin(t * 67), -8.7 + 1.2 * u],
      [follow, 1.34 + pitch + shake * cos(t * 53), 0], 38, .1 * (1 - u) + shake * .33 * sin(t * 41))
    sun.update(cam, t)
  }
}
