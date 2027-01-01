// The city the commits built: a tower for each day of the work, as it is in git, with one window for each commit, lit in the
// order they were made. By night, in the snow. Counted with:
//   git log --date=short --format=%ad | sort | uniq -c
import { T, PI, node, form, slab, drum, rod, finish, instances, lit, light, mist, motes, shot, surfaceMat } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { setupCinema, concreteMat, asphaltMat } from '../../game-intro/film/setkit.js'
import { SLAB, clamp, ease, face, hash, lettered, mix } from '../art.js'

const DAYS = [2, 53, 103, 130, 122, 111, 112, 80, 28, 56, 37, 38, 17, 17, 44, 66, 77, 116, 227, 206, 132, 156, 31, 27, 35, 48, 41]
const dateOf = i => i < 26 ? `${i + 6}.12` : '1.1'
// windows in a row on a front, a storey's height, how far apart the towers stand
const ROW = 6, FLOOR = 1.35, STEP = 11, WIDE = 8, DEEP = 8
const storeys = n => Math.ceil(n / ROW)

export function staden(scene, ctx) {
  const { random } = ctx
  const cinema = setupCinema(scene, ctx, {
    sunAlt: -11, sunDir: [.5, .5, .75], clouds: .3, crisp: .3, fogColor: 0x17223c, fogDensity: .0058, exposure: 1.15, envIntensity: .6, envGround: 0x51658a,
    shadowSpan: 60, stars: .9, keyColor: 0xa9c2ff, keyIntensity: .85, skyIntensity: .6, skyGround: 0x46587c, rimColor: 0xffa35c, rimIntensity: .25,
  })
  const snow = surfaceMat(0xd5e2f6, 'powder', 30, .9, .03)
  const ground = form(scene, new T.PlaneGeometry(620, 300), snow, 130, -.02); ground.rotation.x = -PI / 2; ground.castShadow = false
  const street = form(scene, new T.PlaneGeometry(520, 8), asphaltMat({ rx: 50, ry: 1, wet: .55 }), 130, 0, 9.5); street.rotation.x = -PI / 2; street.castShadow = false
  for (const z of [5.2, 13.8]) slab(scene, snow, 130, .1, z, 520, .34, 1, .16)

  // the towers stand in two rows with the street between: every other day across it
  const walls = [0x6f5a52, 0x55606d, 0x7a6a58, 0x47525c, 0x6b4a44].map((color, i) => concreteMat({ color, rx: 2, ry: 5, seed: 31 + i }))
  const capMat = finish(0x39424e, .7, .2), panes = [], towers = []
  DAYS.forEach((n, i) => {
    const far = i % 2 === 0, x = i * STEP, z = far ? -1.5 : 20.5, face1 = far ? 1 : -1, h = storeys(n) * FLOOR + 1.9
    const g = node(scene, x, 0, z)
    slab(g, walls[i % 5], 0, h / 2, 0, WIDE, h, DEEP)
    slab(g, capMat, 0, h + .12, 0, WIDE + .5, .24, DEEP + .5); slab(g, snow, 0, h + .3, 0, WIDE + .3, .18, DEEP + .3)
    slab(g, capMat, 1.6, h + .9, -1, 2, 1.5, 2); slab(g, snow, 1.6, h + 1.72, -1, 2.1, .16, 2.1)
    for (let k = 0; k < storeys(n); k++) slab(g, capMat, 0, 1.72 + k * FLOOR, face1 * (DEEP / 2 + .03), WIDE, .07, .08)
    towers.push({ g, h, x, z, far })
    // the date over the door
    const sign = face(g, lettered(512, 190, [[dateOf(i), 150, '#ffe9bd', SLAB]], { bg: '#20262f' }), 0, .86, face1 * (DEEP / 2 + .1), 3.1, 1.15, 1.1)
    if (!far) sign.rotation.y = PI
    for (let k = 0; k < n; k++) {
      const col = k % ROW, row = Math.floor(k / ROW)
      panes.push({ x: x + (col - (ROW - 1) / 2) * 1.22 * face1, y: 2.35 + row * FLOOR, z: z + face1 * (DEEP / 2 + .02), i, k, n })
    }
    // (and the ends, so that a tower seen from the side is no blank wall: windows of the same number of floors)
    for (const s of [-1, 1]) for (let k = 0; k < storeys(n) * 4; k++) if (hash(i * 50 + k, s) < .42) panes.push({ x: x + s * (WIDE / 2 + .02), y: 2.35 + Math.floor(k / 4) * FLOOR, z: z + (k % 4 - 1.5) * 1.6, i, k: k * 1.4, n, end: true })
  })
  const windows = instances(scene, new T.BoxGeometry(.82, .86, .05), new T.MeshBasicMaterial(), panes.length, (o, i) => {
    const p = panes[i]
    o.position.set(p.x, p.y, p.z)
    if (p.end) o.rotation.y = PI / 2
    return new T.Color(0x10151d)
  })
  windows.castShadow = false
  windows.frustumCulled = false
  const tints = [0xffc873, 0xffdba0, 0xffb257, 0xffe7c0, 0xbfe0ff].map(c => new T.Color(c)), off = new T.Color(0x131a24), c = new T.Color()

  // today's tower is not finished: a crane stands over it
  const last = towers.at(-1), yellow = finish(0xe6a81e, .5, .3), crane = node(scene, last.x + 7.5, 0, last.z)
  const mast = 25
  for (const [dx, dz] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) slab(crane, yellow, dx, mast / 2, dz, .14, mast, .14)
  for (let y = 0; y < mast; y += 1.6) { rod(crane, yellow, .05, [-.6, y, -.6], [.6, y + 1.6, -.6]); rod(crane, yellow, .05, [.6, y, .6], [-.6, y + 1.6, .6]); rod(crane, yellow, .05, [-.6, y, .6], [-.6, y + 1.6, -.6]); rod(crane, yellow, .05, [.6, y, -.6], [.6, y + 1.6, .6]) }
  const jib = node(crane, 0, mast + .6, 0)
  for (const [y, z] of [[0, -.5], [0, .5], [1.1, 0]]) slab(jib, yellow, -9, y, z, 34, .13, .13)
  for (let x = -26; x < 8; x += 1.4) for (const s of [-1, 1]) rod(jib, yellow, .045, [x, 0, s * .5], [x + .7, 1.1, 0])
  slab(jib, concreteMat({}), 7, -.5, 0, 2.6, 1.8, 1.2); slab(jib, finish(0xf2f4f5, .4), 0, -.9, 1.1, 1.6, 1.7, 1.3)
  const hook = node(jib, -16, 0, 0); rod(hook, finish(0x16191d, .5), .03, [0, 0, 0], [0, -5, 0])
  for (const s of [-1, 1]) rod(hook, finish(0x9aa2ab, .5), .035, [0, -5, 0], [s * .8, -6.2, 0])
  // (on the hook: the next window)
  slab(hook, finish(0xe8e2d2, .6), 0, -7.1, 0, 2, 2, .16); slab(hook, lit(0xffd58c, 1.5), 0, -7.1, 0, 1.7, 1.7, .2); slab(hook, finish(0xe8e2d2, .6), 0, -7.1, 0, .1, 1.8, .24)
  const red = mist(jib, 0xff3322, -26, 1.4, 0, 3, 3, .9); red.material.blending = T.AdditiveBlending

  // lamps along the street, cars parked in the snow, forest behind
  const post = finish(0x3c444e, .5, .5)
  for (let i = 0; i < 28; i++) {
    const x = i * STEP - 5.5, z = i % 2 ? 13.4 : 5.6, s = i % 2 ? -1 : 1
    drum(scene, post, x, 2.6, z, .06, 5.2); slab(scene, post, x, 5.2, z + s * .6, .08, .08, 1.3); slab(scene, lit(0xffc27a, 3), x, 5.13, z + s * 1.15, .3, .08, .7)
    const m = mist(scene, 0xffb469, x, 5, z + s * 1.15, 4.4, 3.4, .5); m.material.blending = T.AdditiveBlending
  }
  const near = [0, 1, 2].map(() => light(scene, 0xffb066, 60, 0, 4.8, 9.5))
  const fir = spruceGeometry(4), fc = fir.attributes.color
  for (let i = 0; i < fc.count; i++) { const b = fc.getY(i) * 4; fc.setXYZ(i, b * .72, b * .86, b) }
  instances(scene, fir, conifer, 520, (o, i) => { const s = i % 2 ? 1 : -1; o.position.set(random() * 420 - 70, -.3, s > 0 ? 36 + random() * 60 : -14 - random() * 70); o.scale.setScalar(8 + random() * 12); o.rotation.y = random() * 7 })
  const flakes = motes(scene, 0xdfe9ff, .07, 2600, (i, t) => [ctxX + ((hash(i, 1) * 60 + t * .6) % 60) - 12, (hash(i, 2) * 30 + 300 - t * 1.5) % 30, hash(i, 3) * 40 - 10])
  let ctxX = 0

  const total = 8
  return (cam, _u, t) => {
    cinema.update(cam, t)
    // along the street from the first two commits, rising with the work, to the crane over today's tower
    const k = ease(t, -1.4, total - .6), x = mix(-19, 246, k), up = ease(t, 2.6, 6.6)
    ctxX = x
    flakes(t)
    for (const [j, l] of near.entries()) l.position.x = (Math.round(x / STEP) + j) * STEP + 5.5
    // the days go on a little ahead of the camera, each window in its turn
    const day = (x + mix(40, 64, k)) / STEP
    for (let i = 0; i < panes.length; i++) {
      const p = panes[i], on = clamp((day - p.i - p.k / p.n * 1.3) * 7)
      c.copy(off).lerp(tints[Math.floor(hash(i, 9) * 5)], on * (.55 + .5 * hash(i, 4)))
      windows.setColorAt(i, c.multiplyScalar(1 + .9 * Math.exp(-(((day - p.i - p.k / p.n * 1.3) * 5 - 1) ** 2))))
    }
    windows.instanceColor.needsUpdate = true
    jib.rotation.y = -.9 + .16 * t
    red.material.opacity = .25 + .7 * Math.max(0, Math.sin(t * 4)) ** 3
    shot(cam, [x, mix(1.7, 21, up), mix(9.3, 9.6, up)], [x + mix(26, 30, up), mix(6.5, 16.5, up), mix(6.8, 9.4, up)], mix(56, 50, up), .02 * Math.sin(t * .7))
  }
}
