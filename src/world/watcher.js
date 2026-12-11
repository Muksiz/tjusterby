// The rare sighting in the Hindhår forest: some nights (sighting.js) a man sits on a stool in a gap between the trees
// round the airport plot, facing the nearest road. The model is src/assets/people/watcher.js.
import { rng } from './geo.js'
import { watcher } from '../assets/people/watcher.js'
import { HUMAN_H } from '../assets/people/person.js'
import { sighting, watcherSpots } from './sighting.js'

// seated on a stool (~78% of standing HUMAN_H), matching the rest of the game's people
export const WATCHER_SCALE = HUMAN_H * .78 / 5.5

// forest: buildAirForest's trees; polys: the forest's outline (sighting.js watcherSpots)
export function buildWatcher(L, scene, forest, polys) {
  const spots = watcherSpots(L, forest, rng(73), 12, polys)
  const man = watcher()
  man.scale.setScalar(WATCHER_SCALE); man.visible = false
  scene.add(man)
  const s = sighting({ spots: spots.length })
  return {
    spots, man, sighting: s,
    update(t, night, reduce) {
      const at = s.update(night)
      man.visible = at >= 0
      if (at < 0) return
      const p = spots[at]
      man.position.set(p.x, p.y, p.z); man.rotation.y = p.a
      man.userData.pose(reduce ? 0 : t)
    },
  }
}
