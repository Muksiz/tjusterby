// The house and pool scenes for the opening montage.
// - `homeDawn`: Cozy sunlit dawn in the player's house (sleeping dog, red book, blue Supra outside)
// - `simhallRooms`: Rapid 3-room match cut through Borgå simhall's Kupolen, jellyfish hall & Frutiger Aero pool
import { T, PI, tau, node, form, slab, drum, oval, rod, finish, lit, motes, instances, light, shot, range, mix, sin, cos } from '../../trailer/art/workshop.js'
import { forFilm } from '../../trailer/art/gameModel.js'
import { supraCar } from '../../../src/assets/vehicles/supra.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { contact } from './shadow.js'

const ease = x => {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}

// The Player's House at Dawn — Sunbeams, Sleeping Dog, Red Book & Blue Supra
export function homeDawn(scene, { key, sky, rim }) {
  scene.background = new T.Color(0xf6c598)
  scene.fog = new T.FogExp2(0xf4cda4, .009)
  key.color.setHex(0xffd7a3)
  key.intensity = 2.45
  key.position.set(14, 18, -16)
  rim.color.setHex(0x9ec8ff)
  rim.intensity = .85
  sky.intensity = 1.1

  // Warm Nordic timber living room with pitched skylight ceiling and big panoramic garden window (-Z).
  const pineWood = finish(0xc49562, .68)
  const plankFloor = finish(0x9a6d42, .52)
  const plaster = finish(0xece3d2, .85)
  slab(scene, plankFloor, 0, -.05, 0, 10, .1, 8)
  slab(scene, plaster, -4.8, 2.2, 0, .2, 4.4, 8)
  slab(scene, plaster, 4.8, 2.2, 0, .2, 4.4, 8)
  // Panoramic back wall (-Z) framed around wide garden window.
  slab(scene, plaster, -3.5, 2.2, -3.4, 2.6, 4.4, .22)
  slab(scene, plaster, 3.5, 2.2, -3.4, 2.6, 4.4, .22)
  slab(scene, plaster, 0, .42, -3.4, 4.6, .84, .22)
  slab(scene, plaster, 0, 3.85, -3.4, 4.6, 1.1, .22)
  slab(scene, pineWood, 0, .86, -3.32, 4.8, .08, .32) // Window sill
  for (const x of [-2.2, 0, 2.2]) slab(scene, pineWood, x, 2.1, -3.4, .09, 2.5, .14)
  // Pitched timber roof beams with skylights letting golden dawn rays pour in.
  for (const z of [-2.2, 0, 2.2]) slab(scene, pineWood, 0, 4.15, z, 9.8, .18, .16)

  // Golden morning sunbeams slanting diagonally from roof window onto the floor.
  const sunbeamMat = new T.MeshBasicMaterial({ color: 0xffe4a8, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })
  for (const x of [-1.2, .4]) {
    const beam = form(scene, new T.PlaneGeometry(1.7, 5.4), sunbeamMat, x, 2.1, -.4)
    beam.rotation.set(.18, .25, -.42)
  }

  // Round fluffy dog bed & curled-up sleeping golden dog breathing gently in the sunbeam!
  const bed = node(scene, -1.15, 0, .25)
  drum(bed, finish(0x7c5a46, .95), 0, .08, 0, .62, .16)
  form(bed, new T.TorusGeometry(.56, .12, 12, 28).rotateX(PI / 2), finish(0xd8c8b0, .95), 0, .14, 0)
  const dog = node(bed, 0, .22, 0)
  const fur = finish(0xc48b4e, .9)
  oval(dog, fur, 0, .06, 0, .34, .18, .28)
  oval(dog, fur, .26, .08, .12, .15, .13, .14) // Head resting on paws
  oval(dog, finish(0x8c5a2c, .9), .23, .12, .22, .06, .09, .04) // Floppy ear
  oval(dog, finish(0x1f1916, .5), .39, .07, .14, .035, .028, .03) // Nose
  oval(dog, fur, -.28, .06, .14, .16, .06, .07).rotation.y = .6 // Tail

  // Coffee table with the ominous Red Book resting shut on top + steaming morning mug.
  const table = node(scene, 1.1, 0, .45)
  slab(table, pineWood, 0, .48, 0, 1.35, .06, .82)
  for (const x of [-.56, .56]) for (const z of [-.32, .32]) slab(table, pineWood, x, .24, z, .07, .48, .07)
  const book = node(table, -.18, .53, .04)
  book.rotation.y = .26
  slab(book, finish(0x8c191c, .65), 0, 0, 0, .32, .045, .42)
  slab(book, finish(0xd8a846, .35, .65), 0, .025, 0, .2, .004, .02) // Gold spine bar
  drum(table, finish(0xf0eadc, .5), .34, .58, -.1, .055, .13) // Morning mug

  // Outside the window: sunlit Finnish garden lawn, gravel drive & the player's baby-blue GR Supra!
  slab(scene, finish(0x5d8242, .92), 0, -.15, -18, 80, .1, 32)
  slab(scene, finish(0xb5a892, .92), 0, -.08, -10.5, 40, .08, 6.2)
  const supra = supraCar()
  const { exterior, flare } = supra.userData
  for (const sp of flare) sp.removeFromParent()
  const car = forFilm(exterior)
  car.position.set(.2, -.02, -9.8)
  car.rotation.y = -.32
  scene.add(car)
  contact(car, 0, .02, 0, 5.4, 2.5)
  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 28, (o, i) => {
    o.position.set((i - 14) * 3.4, -.2, -21 - (i % 3) * 4)
    o.scale.setScalar(6 + (i % 4) * 2)
  })
  const motesGold = motes(scene, 0xffe9bc, .024, 140, (i, t) => [
    ((i * 1.9) % 5) - 2.5, .4 + ((i * .7 + t * .15) % 3.2), ((i * 1.3) % 4) - 2,
  ])

  return (cam, _id, u, t) => {
    motesGold(t)
    // Gentle dog breathing.
    dog.scale.y = 1 + .055 * sin(t * 2.4)
    shot(cam, [mix(-1.85, .35, ease(u)), mix(.92, 1.48, ease(u)), mix(2.55, 2.15, ease(u))], [mix(-.5, .15, ease(u)), mix(.55, 1.25, ease(u)), mix(.2, -7.2, ease(u))], 44)
  }
}

// Borgå Simhall: The Impossible Rooms (3-Beat Match Cut!)
export function simhallRooms(scene, { key, sky, rim }) {
  scene.background = new T.Color(0x0c2436)
  scene.fog = new T.FogExp2(0x164458, .014)
  key.color.setHex(0xd4f4ff)
  key.intensity = 1.9
  rim.color.setHex(0x62e8ff)
  rim.intensity = 1.6
  sky.intensity = 1.15

  // Room A: Kupolen — sunlit tiled dome with bright oculus beam over circular turquoise pool.
  const kupolen = node(scene)
  form(kupolen, new T.SphereGeometry(13, 36, 20, 0, tau, 0, PI / 2), finish(0x88bfc8, .35, .1, { side: T.BackSide }), 0, 0, 0)
  drum(kupolen, lit(0xfff6db, 3.5), 0, 12.6, 0, 2.8, .3)
  const oculusBeam = form(kupolen, new T.CylinderGeometry(2.6, 5.4, 13, 28, 1, true), new T.MeshBasicMaterial({ color: 0xcff8ff, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), 0, 6.2, 0)
  drum(kupolen, finish(0x1a9db5, .12, .25), 0, 0, 0, 9.2, .12)
  form(kupolen, new T.TorusGeometry(9.4, .45, 12, 48).rotateX(PI / 2), finish(0xdde8e8, .35), 0, .15, 0)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    drum(kupolen, finish(0xd4e2e4, .4), cos(a) * 10.6, 3.6, sin(a) * 10.6, .48, 7.2)
  }
  const ripples = range(3, () => form(kupolen, new T.RingGeometry(.94, 1, 64).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xc8ffff, transparent: true, opacity: .45, side: T.DoubleSide }), 0, .09, 0))

  // Room B: Bioluminescent Jellyfish Hall with glowing translucent jellyfish & curving aqua water slide!
  const jellyHall = node(scene)
  slab(jellyHall, finish(0x0b2238, .4, .2), 0, -.1, 0, 30, .2, 30)
  drum(jellyHall, finish(0x0e4d6c, .15, .3), 0, .02, 0, 11, .08)
  // Spiral glowing water slide descending into the pool.
  const slidePts = range(24, i => {
    const k = i / 23, a = k * tau * 1.1
    return new T.Vector3(-4 + cos(a) * 3.6, 6.2 * (1 - k) + .35, -3 + sin(a) * 3.6)
  })
  form(jellyHall, new T.TubeGeometry(new T.CatmullRomCurve3(slidePts), 64, .58, 12), finish(0x30c8e8, .25, .15, { emissive: 0x0e5c78, emissiveIntensity: .6 }))
  const jellies = range(14, i => {
    const j = node(jellyHall, cos(i * 2.1) * (3 + (i % 4) * 1.7), 1.6 + (i % 5) * 1.1, sin(i * 2.1) * (3 + (i % 3) * 1.8) - 2)
    const col = [0xff6be6, 0x58e8ff, 0x9882ff][i % 3]
    const mat = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .78, blending: T.AdditiveBlending })
    form(j, new T.SphereGeometry(.55, 16, 12, 0, tau, 0, PI * .58), mat)
    for (let k = 0; k < 5; k++) {
      const a = (k * tau) / 5
      rod(j, mat, .022, [cos(a) * .25, 0, sin(a) * .25], [cos(a) * .35, -1.35, sin(a) * .35])
    }
    return { j, y0: j.position.y, phase: i * .9 }
  })
  light(jellyHall, 0x62d8ff, 48, 0, 5, 0)

  // Room C: Frutiger Aero sunlit turquoise pool room with glossy glass bubbles, white arches & palms!
  const aero = node(scene)
  slab(aero, finish(0xffffff, .2, .05), 0, 0, -14, 34, 16, .3)
  slab(aero, lit(0x66e0ff, 1.4), 0, 7.5, -13.7, 28, 9, .1) // Bright azure sky window wall
  slab(aero, finish(0x28d6cc, .08, .22), 0, -.02, 0, 24, .1, 22)
  for (let i = -2; i <= 2; i++) {
    form(aero, new T.TorusGeometry(6.5, .45, 12, 36, PI), finish(0xf4f9fc, .25), 0, 0, i * 4.5 - 4)
  }
  const bubbles = range(18, i => {
    const r = .32 + (i % 4) * .22
    const b = form(aero, new T.SphereGeometry(r, 20, 16), new T.MeshPhysicalMaterial({ color: 0x9cf8ff, roughness: .05, metalness: .1, transparent: true, opacity: .65, clearcoat: 1 }), (i % 6 - 2.5) * 2.3, 1.4 + (i % 4) * 1.3, -2 - (i % 5) * 2.2)
    return { b, y0: b.position.y, phase: i * 1.1 }
  })

  return (cam, _id, u, t) => {
    const mode = u < .34 ? 0 : u < .67 ? 1 : 2
    kupolen.visible = mode === 0
    jellyHall.visible = mode === 1
    aero.visible = mode === 2
    if (mode === 0) {
      const k = u / .34
      scene.background.setHex(0x164458)
      scene.fog.color.setHex(0x1b5266)
      oculusBeam.rotation.y = t * .4
      ripples.forEach((r, i) => { const f = (t * .55 + i / 3) % 1; r.scale.setScalar(.8 + 7.5 * f); r.material.opacity = .5 * (1 - f) })
      shot(cam, [mix(-7.2, 6.5, k), mix(1.8, 3.2, k), 8.2], [0, mix(4.2, 8.6, k), 0], 58)
    } else if (mode === 1) {
      const k = (u - .34) / .33
      scene.background.setHex(0x061428)
      scene.fog.color.setHex(0x081e38)
      jellies.forEach(({ j, y0, phase }) => {
        j.position.y = y0 + .42 * sin(t * 2.4 + phase)
        const pulse = 1 + .14 * sin(t * 3.8 + phase)
        j.scale.set(pulse, 1 / pulse, pulse)
      })
      shot(cam, [mix(6.2, -3.5, k), mix(2.4, 4.4, k), mix(8.4, 6.4, k)], [-1, 3.1, -2], 52, -.04 + .08 * k)
    } else {
      const k = (u - .67) / .33
      scene.background.setHex(0x56d8f8)
      scene.fog.color.setHex(0x7be6ff)
      bubbles.forEach(({ b, y0, phase }) => { b.position.y = y0 + .55 * sin(t * 2.1 + phase) })
      shot(cam, [mix(-4.5, 4.5, k), mix(1.9, 3.1, k), mix(7.8, 3.2, k)], [0, 3.2, -8], 56)
    }
  }
}
