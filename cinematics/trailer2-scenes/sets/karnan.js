// GEM-1's board game (src/world/boardgame/): the die falls, the piece walks out over the board of the data center, and the tile it
// turns over is its own lost core. The board, the pieces and their moves are the game's; the camera is the film's.
import * as THREE from 'three/webgpu'
import { buildBoardWorld, place } from '../../../src/world/boardgame/boardworld.js'
import { BOARD, NODES } from '../../../src/world/boardgame/board.js'
import { newGame, reach } from '../../../src/world/boardgame/rules.js'
import { rng } from '../../trailer/art/workshop.js'
import { STEP, clockwork, gameRenderer } from '../guest.js'
import { ease, mix } from '../art.js'

const DIE = 5, FROM = 'vit'
export async function init({ width, height }) {
  const renderer = await gameRenderer({ width, height }, 23), world = await buildBoardWorld({ renderer })
  const G = newGame(rng(5))
  // the farthest place the throw reaches
  const ways = Object.entries(reach(FROM, DIE, 0)).filter(([id]) => NODES[id].room && !NODES[id].exit && G.tiles[id]).sort((a, b) => b[1].path.length - a[1].path.length)
  const [goal, { path }] = ways[0] ?? Object.entries(reach(FROM, 6, 9)).find(([id]) => G.tiles[id])
  G.tiles[goal] = 'karna'
  const [gx, gz] = place(NODES[goal].x, NODES[goal].y), [sx, sz] = place(NODES[FROM].x, NODES[FROM].y)
  const pace = 2.05 / path.length
  const own = new THREE.PerspectiveCamera(34, width / height, 1, 400), cam = new THREE.PerspectiveCamera(34, width / height, .3, 260)
  const piece = world.scene.getObjectByName('gem1'), seen = new THREE.Vector3(), eye = new THREE.Vector3(), fog = new THREE.Color(0x0a0b10)
  world.scene.fog = new THREE.Fog(fog, 34, 70)
  const beats = [[.15, () => world.throwDie(DIE)], [1.5, () => world.walk(0, path, pace)], [3.85, () => world.turn(goal, 'karna')], [5.35, () => world.collect(0, 'karna')]]
  let done = 0
  const run = clockwork(() => { done = 0; world.set(G); world.whose(0) }, async t => {
    while (done < beats.length && t >= beats[done][0]) beats[done++][1]()
    world.update(t, STEP, own)
    // (what one move ends with starts the next)
    await new Promise(r => setTimeout(r))
  })
  return {
    renderer,
    dispose() { world.dispose?.(); renderer.dispose() },
    async frame(_u, s) {
      await run(s)
      const p = piece.position, walk = ease(s, .95, 2.15), look = ease(s, 3.5, 4.9), end = ease(s, 5.2, 7)
      // low over the die, along behind the piece, and up before the tile as it turns
      const dx = gx - sx, dz = gz - sz, l = Math.hypot(dx, dz) || 1
      seen.set(mix(14, mix(p.x, gx, look), walk), mix(.9, mix(1.1, 3, look), walk) - .5 * end, mix(BOARD.h / 2 + .6, mix(p.z, gz + .8, look), walk))
      const back = mix(9.5, mix(7.4, 9.4, look), walk) + 2.2 * end, side = mix(.5, -.55, walk) + .12 * s * .6
      eye.set(seen.x - dx / l * back * .55 + Math.sin(side) * back * .6, mix(3.4, mix(4, 5.2, look), walk) + .6 * end, seen.z + back * .82 - dz / l * 1.2)
      cam.position.copy(eye); cam.lookAt(seen); cam.fov = 36; cam.updateProjectionMatrix(); cam.updateMatrixWorld()
      renderer.render(world.scene, cam)
    },
  }
}
