// The little fishing boat catches Eagle S's wake. Launch on beat two and land on seven.
import { T, node, shot, sin } from '../../trailer/art/workshop.js'
import { ripples } from '../../trailer/art/weather.js'
import { eagle } from '../../trailer/art/port.js'
import { setupCinema } from '../../game-intro/film/setkit.js'
import { playerBoat } from '../../../src/assets/vehicles/outboard.js'
import { ease, gameCar, hash, puffs } from '../art.js'

export function svall(scene, ctx) {
  const sun = setupCinema(scene, ctx, { sunAlt: 11, sunDir: [.4, .26, -.8], skyIntensity: 1.6, fogDensity: .006, shadowSpan: 47 })
  const tick = []
  ripples({ sky: { uniforms: { uSun: { value: sun.sun } } }, tick }, scene, new T.PlaneGeometry(460, 460), 0, 0, 0)
  eagle(node(scene, -4, 0, -38))
  const boat = gameCar(scene, playerBoat)
  boat.userData.driver.visible = true
  const spray = puffs(scene, 2500, 0xe7fbff, (i, t) => {
    const born = hash(i) * 3.2 - 1.2, age = t - born
    if (age < 0 || age > 1 || (born > .05 && born < 1.5)) return null
    const blast = born > 1.49 || born > -.12
    const y = age * (hash(i, 2) * (blast ? 5.2 : 2.45) - 4.9 * age)
    if (y < 0) return null
    const side = i % 2 ? 1 : -1
    return [born * 10 + hash(i, 3) * 2 - 1, y, side * (.48 + age * (1.3 + hash(i, 1) * 3.5)),
      .04 + hash(i, 4) ** 3 * .57, .72 * (1 - age)]
  })
  const foam = puffs(scene, 720, 0xd7fcfc, (i, t) => {
    const x = hash(i) * 2 - 1, z = hash(i, 1) * 22 - 14
    return [x - z * .5, .04 + .28 * hash(i, 3) + .1 * sin(t * 9 + z), z, .38 + .47 * hash(i, 2), .43]
  })
  return (cam, u, t) => {
    const b = u * 8 - 2, dt = .3 * b, x = dt * 10, air = Math.max(0, dt * (7.35 - 4.9 * dt))
    const turn = ease(b, -.5, 5)
    boat.position.set(x, air + .04 * sin(t * 12), 0)
    boat.rotation.z = .53 * ease(b, -.75, .6) - .81 * ease(b, .6, 4.8) + .36 * ease(b, 5, 5.7)
    boat.rotation.x = .18 * sin(t * 3)
    for (const move of tick) move(t)
    foam(dt); spray(dt)
    shot(cam, [x + 5.2 - turn * 6.9, .85 + turn * .35 + air * .61, 5 + 2.2 * turn], [x, .73 + .82 * air, 0], 38, .11 * sin(3 * dt))
    sun.update(cam, t)
  }
}
