// Old Borgå from the river in the last of the sun: the real bank with its red storehouses, the houses up the hill and the
// cathedral over them, all where the game has them (public/story/land.bin), and M/S J.L. Runeberg coming down to the quay.
import { T, PI, form, node, mist, shot, instances } from '../../trailer/art/workshop.js'
import { Water } from 'three/addons/objects/Water.js'
import { birch, conifer, ground, spruceGeometry } from '../../trailer/art/trees.js'
import { reeds } from '../../trailer/art/kit.js'
import { harbourGull } from '../../trailer/art/shore.js'
import { forFilm } from '../../trailer/art/gameModel.js'
import { loadPack, gridAt } from '../../../src/story/pack.js'
import { setupCinema } from '../../game-intro/film/setkit.js'
import { floodNormals } from '../../game-intro/film/projects.js'
import { CHURCH_SCALE } from '../../../src/world/oldstreets.js'
import { buildOldPorvooGroup } from '../../../src/assets/buildings/oldporvoo.js'
import { msruneberg } from '../../../src/assets/buildings/cityships.js'
import { cathedral } from '../../../src/assets/buildings/cathedral.js'
import { rowboat } from '../../../src/assets/nature/rowboat.js'
import { clamp, ease, hash, mix, puffs } from '../art.js'

const AT = [1712, 306]
export async function borga(scene, ctx) {
  const cinema = setupCinema(scene, ctx, {
    sunAlt: 5.5, sunDir: [-.8, .24, .42], clouds: .5, crisp: .35, fogColor: 0xe0b08c, fogDensity: .0042, exposure: 1.25, envIntensity: .6, envGround: 0x54607a,
    shadowSpan: 62, far: 600, keyColor: 0xffc890, keyIntensity: 3.5, skyIntensity: 1.05, skyGround: 0x6a5a48, rimColor: 0xffb080, rimIntensity: .4,
  })
  const land = await loadPack('/story/land.bin'), { town, height } = land.meta
  const H = gridAt(height, land.arrays.height, .01), X = x => x - AT[0], Z = z => z - AT[1]
  // the ground by the old town's own streets; under the river's level, its bed
  const geo = new T.PlaneGeometry(300, 260, 240, 208).rotateX(-PI / 2), p = geo.attributes.position
  for (let i = 0; i < p.count; i++) { const h = H(p.getX(i) + AT[0], p.getZ(i) + AT[1]); p.setY(i, h < .25 ? h - .35 : h - .05) }
  geo.computeVertexNormals()
  form(scene, geo, ground(0x52682f, 0x7f8c44, 0x9b8a58)).castShadow = false
  scene.add(forFilm(buildOldPorvooGroup(town.old.map(o => ({ ...o, x: X(o.x), z: Z(o.z), y: H(o.x, o.z) }))), { shadows: true }))
  const church = forFilm(cathedral(), { shadows: true })
  church.scale.setScalar(CHURCH_SCALE); church.position.set(X(town.church[0]), H(town.church[0], town.church[1]) - .1, Z(town.church[1])); church.rotation.y = town.church[2]
  scene.add(church)
  // some of the windows are lit already
  scene.traverse(o => { if (o.name === 'oldporvoo-glassWarm') { o.material.emissive.set(0xffb858); o.material.emissiveIntensity = .9 } })

  const normals = floodNormals()
  const water = new Water(new T.PlaneGeometry(300, 260), { textureWidth: 1024, textureHeight: 1024, waterNormals: normals, distortionScale: 1.1, waterColor: 0x1b3a3e, sunColor: 0xffb868, sunDirection: cinema.sun, fog: true })
  water.rotation.x = -PI / 2; water.position.y = .12; water.material.uniforms.size.value = 5
  scene.add(water)
  ctx.onDrop(() => { water.material.uniforms.mirrorSampler.value?.dispose(); normals.dispose() })

  // woods on the far bank and behind, where it is dry and nothing stands
  const taken = (x, z) => town.old.some(o => Math.hypot(o.x - x, o.z - z) < 6.5) || Math.hypot(town.church[0] - x, town.church[1] - z) < 19, spots = []
  for (let i = 0; i < 6000 && spots.length < 520; i++) { const x = AT[0] - 140 + 290 * hash(i, 1), z = AT[1] - 125 + 235 * hash(i, 2), edge = Math.hypot(x - 1706, z - 318); if (H(x, z) > 1.1 && !taken(x, z) && edge > 12 && !(x > 1704 && x < 1775 && z > 225 && z < 335)) spots.push([x, z]) }
  const fir = spots.filter((_, i) => i % 4)
  instances(scene, spruceGeometry(4), conifer, fir.length, (o, i) => { const [x, z] = fir[i]; o.position.set(X(x), H(x, z) - .2, Z(z)); o.scale.setScalar(5 + 5 * hash(i, 4)); o.rotation.y = hash(i, 5) * 7 })
  for (const [i, [x, z]] of spots.filter((_, i) => i % 4 === 0).slice(0, 26).entries()) birch(node(scene, 0, H(x, z) - .1, 0), X(x), Z(z), 4.5 + 2.5 * hash(i, 7))
  for (const [i, [x, z]] of [[1727, 291], [1733, 302], [1742, 290], [1726, 316], [1749, 276], [1715, 279]].entries()) birch(node(scene, 0, H(x, z) - .1, 0), X(x), Z(z), 4.4 + 1.6 * hash(i, 8))
  reeds(scene, [X(1697), X(1703), Z(306), Z(330)], 260, { h: 1, y: -.1 })

  const ship = node(scene), hull = forFilm(msruneberg(), { shadows: true })
  hull.scale.setScalar(.55); ship.add(hull)
  for (const s of [-1, 1]) { const q = mist(ship, 0xffd9a0, 1, 1.5, s * .9, 1.6, .8, .35); q.material.blending = T.AdditiveBlending }
  const bow = puffs(scene, 90, 0xf4ece0, (i, t) => { const born = -2 + i / 90 * 9.5, age = t - born; if (age < 0 || age > 2) return null; const [x, z, a] = way(born), s = i % 2 ? 1 : -1, d = 4 - age * .5; return [x + Math.cos(a) * d + Math.sin(a) * s * (.5 + age * .9), .16, z - Math.sin(a) * d + Math.cos(a) * s * (.5 + age * .9), .35 + age * .6, .24 * (1 - age / 2)] })
  const smoke = puffs(scene, 60, 0x6f6862, (i, t) => { const born = -4 + i / 60 * 11, age = t - born; if (age < 0 || age > 3.4) return null; const [x, z] = way(born); return [x + age * .5 + .2 * Math.sin(i), 4.1 + age * .8, z - age * .3, .35 + age * .6, .2 * (1 - age / 3.4)] })
  // down the middle of the river (x, z, heading), round the bend by the storehouses
  const river = new T.CatmullRomCurve3([[1686, 285], [1697, 293], [1704.5, 301], [1708.5, 311], [1711, 322], [1715, 333]].map(([x, z]) => new T.Vector3(X(x), 0, Z(z))))
  const way = t => { const k = clamp(.22 + .066 * t), q = river.getPointAt(k), d = river.getTangentAt(k); return [q.x, q.z, Math.atan2(-d.z, d.x)] }
  const punts = [[1713.2, 316, 1.3], [1715.5, 323.5, 1.1]].map(([x, z, a], i) => { const b = forFilm(rowboat(i), { shadows: true }); b.scale.setScalar(.55); b.position.set(X(x), .1, Z(z)); b.rotation.y = -a; scene.add(b); return b })
  const gulls = [0, 1, 2].map(() => node(scene))
  for (const g of gulls) harbourGull(g, .5)
  return (cam, _u, t) => {
    cinema.update(cam, t)
    water.material.uniforms.time.value = t * .45
    const [x, z, a] = way(t)
    ship.position.set(x, .1 + .03 * Math.sin(t * 1.4), z); ship.rotation.set(.012 * Math.sin(t * 1.1), a, .008 * Math.sin(t * 1.7), 'YXZ')
    bow(t); smoke(t)
    punts.forEach((b, i) => { b.rotation.x = .035 * Math.sin(t * 1.5 + i * 2); b.position.y = .1 + .02 * Math.sin(t * 1.9 + i) })
    gulls.forEach((g, i) => { g.position.set(-8 + i * 7 + 2.2 * t, 9 + i + Math.sin(t + i), -8 - i * 5); g.rotation.y = .3 })
    ctx.key.target.position.set(8, 0, -14)
    ctx.key.position.copy(ctx.key.target.position).addScaledVector(cinema.sun, 120)
    // from the water, rising past the ship until the cathedral stands over the roofs
    const k = ease(t, -.5, 7.2)
    shot(cam, [mix(-1.5, 1.2, k), mix(.95, 6.2, k), mix(22, 24, k)], [mix(-2, 4.5, k), mix(3.4, 5.4, k), mix(-8, -18, k)], mix(46, 44, k))
  }
}
