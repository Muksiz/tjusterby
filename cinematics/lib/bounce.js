// How the trailers' sets are lit: the dark in their corners, and the light they throw on themselves. Goes with picture.js.
import { GTAOPass } from './gtao/GTAOPass.js'
import { T } from '../trailer/art/workshop.js'

// The corners' own dark, worked out from the solid things only: glass, water, flames and haze throw none.
export class Corners extends GTAOPass {
  _overrideVisibility() {
    this.scene.traverse((o) => {
      const see = o.isMesh && (o.isReflector || [o.material].flat().some((m) => m.transparent || m.blending === T.AdditiveBlending))
      if ((see || o.isPoints || o.isLine || o.isSprite || o.userData.unshaded || o.userData.surround) && o.visible) {
        o.visible = false
        this._visibilityCache.push(o)
      }
    })
  }
}

// The set lights itself: what it looks like from its middle is its own ambient light, twice over, for the second bounce.
export function bounce(renderer, set, cut) {
  const pmrem = new T.PMREMGenerator(renderer)
  const hidden = []
  set.scene.traverse((o) => {
    if ((o.isReflector || o.isPoints || o.isSprite || o.userData.unshaded) && o.visible) {
      o.visible = false
      hidden.push(o)
    }
  })
  const cam = new T.PerspectiveCamera()
  set.pose(cam, 0.1, 0.1 * (cut.end - cut.start))
  set.scene.environmentIntensity = set.ambient ?? 1
  let last
  for (let i = 0; i < (set.bounces ?? 2); i++) {
    const next = pmrem.fromScene(set.scene, 0, 0.05, 600, { size: 256, position: set.middle })
    last?.dispose()
    last = next
    set.scene.environment = next.texture
  }
  for (const o of hidden) o.visible = true
  pmrem.dispose()
  return last
}
