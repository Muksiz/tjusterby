// Sköldvik as it stands in the game: the same plan and models (src/world/places.js), with WebGL materials in place of
// the game's node materials.
import { buildRefinery } from '../../../src/world/places.js'
import { planRefinery } from '../../../src/world/refinery.js'
import { forFilm } from './gameModel.js'
import { node, oval, lit, range, sin } from './workshop.js'

// x runs along the site's long side; the shore with the tank farm faces +z. The middle of the site is at the origin.
export function skoldvik(p) {
  const site = node(p),
    plan = planRefinery()
  const { group, pools, flares, glow } = buildRefinery(site, plan, () => 0, null)
  glow.removeFromParent()
  pools.removeFromParent()
  for (const f of flares) f.fire.group.removeFromParent()
  forFilm(group)
  group.position.set(-868, 0, -1556)
  site.rotation.y = -Math.PI / 2
  const flames = flares.map((f) => range(2, (i) => oval(group, lit(i ? 0xffe3b0 : 0xff9f4a, 1.6), f.x, 35.5, f.z, 1)))
  return (t) =>
    flames.forEach((pair, j) =>
      pair.forEach((f, i) => f.scale.set(1.1 - 0.45 * i, (2.8 - 1.1 * i) * (1 + 0.14 * sin(t * 7 + i + j * 2)), 1.1 - 0.45 * i)),
    )
}
