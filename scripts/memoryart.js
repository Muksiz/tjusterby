// What GEM-1 remembers in Den försvunna kärnan (src/story/boardrecord.js MEMORIES, LAST): the pictures its cameras took in the places the player has been,
// as public/memories/<id>.webp, 960 by 540. Taken with scripts/look.js's browser; the simhall and the E18 are cut out of their
// loading screens' pictures (public/entry/). Run again after a place changes:
//
//   bun scripts/memoryart.js [id...]    (none: all of them)
import { mkdirSync, rmSync, statSync } from 'fs'
import { join } from 'path'

const ROOT = join(import.meta.dir, '..'), OUT = join(ROOT, 'public/memories'), RAW = join(ROOT, 'shots/memories'), W = 960, H = 540
// look: where look.js stands; before, after: run in the page before it is taken, and once it is there; gamma: over 1 lifts the dark; from, crop: out of a picture there is
const SHOTS = {
  hangmattan: { look: ['--in', 'home', '-2.7,4.6', '--up', '2.3', '--heading', '32', '--pitch', '-26', '--fov', '75'] },
  datorn: { look: ['--in', 'home', '1.2,-2.6', '--up', '2.3', '--heading', '300', '--pitch', '-32', '--fov', '75'] },
  infarten: { look: ['--in', 'home', '6.9,7.2', '--up', '2.6', '--heading', '140', '--pitch', '-24', '--fov', '75'] },
  halet: { look: ['--in', 'raffinaderi', '4.6,435', '--up', '2.2', '--heading', '185', '--pitch', '-14', '--time', 'night', '--fov', '75'], gamma: 1.5 },
  tunnorna: { look: ['--in', 'raffinaderi', '244,30', '--up', '8', '--heading', '60', '--pitch', '-20', '--fov', '75'] },
  baten: { look: ['--in', 'raffinaderi', '249,-30', '--up', '38', '--heading', '108', '--pitch', '-12', '--time', 'night', '--fov', '42'] },
  simhallen: { from: 'public/entry/simhall.webp' },
  vagen: { from: 'public/entry/supra-e18.webp' },
  stugan: { look: ['--software', '--in', 'emsalo', '-6.5,4.5', '--up', '2.2', '--heading', '62', '--pitch', '-24', '--time', 'evening', '--fov', '75'] },
  // (the board lies on the table once its mail has been read, and the home built again)
  soffbordet: { look: ['--in', 'home', '.85,4.3', '--up', '2.1', '--heading', '56', '--pitch', '-40', '--fov', '50'], home: true, before: `__story.S.mails.spel = { read: true }; await new Promise(r => setTimeout(r, 6000)); return 1`, after: `return (${someone})(W.debug.place().scene, THREE)` },
}

// The player on the sofa, bent over the board: dark hair, a grey jumper, seen only from behind. The home's light is baked, so the
// figure has some of its own. (in the page, so nothing from outside it)
function someone(scene, THREE) {
  scene.getObjectByName('someone')?.removeFromParent()
  const board = scene.getObjectByName('boardgame')
  if (!board) throw new Error('no board on the table')
  const g = new THREE.Group(), b = board.getWorldPosition(new THREE.Vector3()), y = b.y, mat = (c, r = .95) => new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: new THREE.Color(c).multiply(new THREE.Color(.62, .46, .3)) }), knit = mat(0x59626b), skin = mat(0xd9a888, .7), hair = mat(0x2b1d15, .8), jeans = mat(0x2c3c57)
  const ball = (m, p, s) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), m); o.position.set(...p); o.scale.set(...s); g.add(o); return o }
  const limb = (m, p, q, r) => { const a = new THREE.Vector3(...p), d = new THREE.Vector3(...q).sub(a), o = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 10, 24), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(o) }
  // (x towards the table, from the sofa's seat; y over the table's top)
  limb(knit, [-.95, .2, -.06], [-.72, .5, -.06], .15); limb(knit, [-.95, .2, .06], [-.72, .5, .06], .15)
  limb(knit, [-.69, .53, -.17], [-.69, .53, .17], .085)
  for (const e of [-1, 1]) { limb(jeans, [-.9, .08, e * .1], [-.46, .1, e * .15], .085); limb(jeans, [-.46, .1, e * .15], [-.44, -.36, e * .15], .065); limb(knit, [-.68, .52, e * .22], [-.5, .24, e * .25], .055) }
  limb(knit, [-.5, .24, -.25], [-.3, .13, -.13], .044); limb(knit, [-.5, .24, .25], [-.2, .12, .12], .044)
  ball(skin, [-.25, .11, -.1], [.05, .026, .035]); ball(skin, [-.14, .09, .1], [.055, .024, .035])
  limb(skin, [-.66, .6, 0], [-.6, .68, 0], .052); ball(skin, [-.545, .735, 0], [.105, .115, .085]); ball(hair, [-.57, .765, 0], [.118, .115, .098])
  g.position.set(b.x, y, b.z); g.name = 'someone'
  g.traverse(o => { o.castShadow = o.receiveShadow = true })
  scene.add(g)
  return 1
}

const run = (...a) => {
  const p = Bun.spawnSync(['bun', join(ROOT, 'scripts/look.js'), ...a], { cwd: ROOT, stderr: 'pipe' })
  if (p.exitCode) throw new Error(`look.js ${a[0]}: ${p.stdout}${p.stderr}`)
}
const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SHOTS)
mkdirSync(OUT, { recursive: true }); mkdirSync(RAW, { recursive: true })
for (const id of ids) {
  const s = SHOTS[id], raw = s.from ? join(ROOT, s.from) : join(RAW, `${id}.png`), out = join(OUT, `${id}.webp`), take = () => run(...s.look, '--size', `${W}x${H}`, '--out', RAW, '--name', id)
  if (s.look) { if (s.home) take(); if (s.before) run('eval', s.before); if (s.home) take(); if (s.after) { run('eval', s.after); take() } else if (!s.home) take() }
  const p = Bun.spawnSync(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-vf', `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},eq=gamma=${s.gamma ?? 1}`, '-c:v', 'libwebp', '-quality', '80', out], { stderr: 'pipe' })
  if (p.exitCode) throw new Error(`${id}: ${p.stderr}`)
  console.log(`public/memories/${id}.webp  ${Math.round(statSync(out).size / 1024)} kB`)
}
rmSync(RAW, { recursive: true })
