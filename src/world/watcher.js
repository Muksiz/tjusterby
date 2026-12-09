// The rare sighting in the Hindhår forest: some nights (sighting.js) a man sits on a stool in a gap between the trees
// round the airport plot, facing the nearest road. The model is src/assets/people/watcher.js.
import { rng } from './geo.js'
import { watcher } from '../assets/people/watcher.js'
import { sighting, watcherSpots } from './sighting.js'

const SCALE = .6

// forest: buildAirForest's trees
export function buildWatcher(L, scene, forest) {
  const spots = watcherSpots(L, forest, rng(73))
  const man = watcher()
  man.scale.setScalar(SCALE); man.visible = false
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
