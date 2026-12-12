// A treat in the background of the scenes that otherwise look like Tjusterby.
import { rainbow, cumulus, flutter, sunflower } from '../art/dream.js'
import { range, sin } from '../art/workshop.js'

const surprises = {
  // [builder, then a pose from the shot's progress, the clock and the beat]
  earthworks(p) {
    rainbow(p, 0, -4, -180, 74)
    const friends = flutter(p, [0, 2, 1], 3, 12, 2)
    return (_u, t) => friends(t)
  },
  bovine(p) {
    rainbow(p, 0, -4, -180, 70)
    const friends = flutter(p, [0, 1.75, 0.3], 0.5, 6, 0.9)
    return (_u, t) => friends(t)
  },
  tailback(p) {
    for (let i = 0; i < 24; i++) sunflower(p, -30 + 3 * i, -5.6 - (i % 3), 2 + 0.4 * (i % 4), 0.5)
    return () => {}
  },
  homestead(p) {
    rainbow(p, 0, -4, -170, 70)
    return () => {}
  },
  eagle(p) {
    rainbow(p, 0, -6, -210, 100)
    return () => {}
  },
  convoy(p) {
    for (let i = 0; i < 26; i++) sunflower(p, -32 + 2.6 * i, -5.5 - (i % 3) * 0.8, 2.2 + 0.4 * (i % 4), 0.55)
    return () => {}
  },
  rush(p) {
    const sky = range(7, (i) => cumulus(p, -60 + 20 * i, 22 + 3 * sin(i * 3), -30 - 6 * (i % 3), 4, i + 70))
    return (u) => sky.forEach((c, i) => (c.position.x = -60 + 20 * i + 6 * u))
  },
  lastbus(p) {
    for (let i = 0; i < 9; i++) sunflower(p, -7 + 1.6 * i, -6 - (i % 3), 2.6 + 0.4 * (i % 3), 0.55)
    const friends = flutter(p, [-1.4, 2, 1], 1.4, 8, 1.2)
    return (_u, t) => friends(t)
  },
  elk(p) {
    rainbow(p, 10, -4, -190, 76)
    const friends = flutter(p, [-0.9, 2.6, 2.2], 0.9, 9, 1.4)
    return (_u, t) => friends(t)
  },
  quay(p) {
    rainbow(p, 20, -6, -200, 90)
    const sky = range(4, (i) => cumulus(p, -20 + 12 * i, 12 + sin(i), -30, 2.6, i + 60))
    return (u) => sky.forEach((v, i) => (v.position.x = -20 + 12 * i + 3 * u))
  },
  skerries(p) {
    rainbow(p, 10, -6, -210, 100)
    return () => {}
  },
}

export function surprise(env, id) {
  const place = surprises[id]
  if (!place) return
  const pose = place(env.world)
  const animate = env.animate
  env.animate = (cam, u, t, beat) => {
    pose(u, t, beat)
    animate(cam, u, t, beat)
  }
}
