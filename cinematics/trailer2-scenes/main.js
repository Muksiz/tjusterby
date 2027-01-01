// Draws the pool's scenes as the game's opening is drawn (../game-intro/film/reel.js): the same key, rim and sky lights, film
// tone mapping, and more pixels than the picture has, averaged down. A set is make(scene, ctx), which may be async, and returns
// pose(camera, u, t): u from 0 to 1 through the shot, t seconds into it, so that any frame can be drawn by itself.
// The places drawn by the game's own renderer (guests) return { renderer, frame(u, t), dispose() } instead.
import * as T from 'three'
import '@fontsource/alfa-slab-one/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/rubik/600.css'
import '@fontsource/rubik/800.css'
import { rng } from '../trailer/art/workshop.js'
import { release } from '../lib/picture.js'
import film, { shotAt } from './film.js'
import { vagen } from './sets/vagen.js'
import { staden } from './sets/staden.js'
import { kartan } from './sets/kartan.js'
import { buggar } from './sets/buggar.js'
import { forradet } from './sets/forradet.js'
import { wheelie, bakhjul } from './sets/wheelie.js'
import { avant } from './sets/avant.js'
import { garaget } from './sets/garaget.js'
import { borga } from './sets/borga.js'
import { pressen } from './sets/pressen.js'
import { balar, skorden, kon, ostbanan, brytning } from './sets/aker.js'
import { signalen, duellen, fartkamera, omkorning } from './sets/racet.js'
import { sedlar, valet, serverhallen } from './sets/valet.js'
import { masken, smallen } from './sets/masken.js'
import { kuppen, vittnet, festen } from './sets/kuppen.js'
import { historien } from './sets/historien.js'
import { svall } from './sets/svall.js'
import { varv, fikat } from './sets/teaser.js'

const sets = {
  varv, fikat,
  svall,
  historien,
  kuppen, vittnet, festen,
  masken, smallen,
  vagen, staden, kartan, buggar, forradet, wheelie, bakhjul, avant, garaget, borga, pressen,
  balar, skorden, kon, ostbanan, brytning, signalen, duellen, fartkamera, omkorning, sedlar, valet, serverhallen,
}
// (loaded when their shot comes: they bring the game's renderer and worlds)
const guests = {
  parkour: () => import('./sets/parkour.js'),
  karnan: () => import('./sets/karnan.js'),
  flykten: () => import('./sets/flykten.js'),
}
const OVER = 1.5

export async function init({ width, height }) {
  await Promise.all(['400 90px "Alfa Slab One"', '500 40px Inter', '600 90px Rubik', '800 90px Rubik'].map(f => document.fonts.load(f)))
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.imageSmoothingQuality = 'high'
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setSize(Math.round(width * OVER), Math.round(height * OVER), false)
  const camera = new T.PerspectiveCamera(39, width / height, .05, 650)
  let name, scene, pose, guest
  const cleanups = []
  function drop() {
    while (cleanups.length) cleanups.pop()()
    if (scene) release(scene)
    guest?.dispose()
    scene = pose = guest = null
  }
  async function load(id) {
    drop()
    name = id
    const random = Math.random
    try {
      if (guests[id]) { guest = await (await guests[id]()).init({ width, height }); return }
      renderer.shadowMap.enabled = false
      renderer.toneMapping = T.NoToneMapping
      renderer.toneMappingExposure = 1
      Object.assign(camera, { near: .05, far: 650 })
      scene = new T.Scene()
      const key = new T.DirectionalLight(0xffffff, 2.5), rim = new T.DirectionalLight(0xffffff, 1), sky = new T.HemisphereLight(0xffffff, 0x808080, 1)
      scene.add(key, key.target, rim, sky)
      pose = await sets[id](scene, { key, rim, sky, random: rng(id.length * 97 + 7), renderer, camera, onDrop: f => cleanups.push(f) })
    } finally { Math.random = random }
  }
  async function frame(t, sample) {
    const cut = shotAt(t), long = cut.end - cut.start, s = t - cut.start
    if (name !== cut.name) await load(cut.name)
    g.globalAlpha = 1
    if (guest) {
      await guest.frame(s / long, s)
      g.drawImage(guest.renderer.domElement, 0, 0, width, height)
      return
    }
    // half a frame's exposure, in as many samples as the shot asks for
    for (let i = 0; i < cut.blur; i++) {
      const at = Math.max(0, s + (i - (cut.blur - 1) / 2) / cut.blur * .5 / film.fps)
      pose(camera, at / long, at)
      renderer.render(scene, camera)
      g.globalAlpha = 1 / (i + 1)
      g.drawImage(renderer.domElement, 0, 0, width, height)
    }
    if (sample) sample.calls = renderer.info.render.calls
  }
  // (read top row first from the 2D canvas; the encoder wants WebGL's bottom row first)
  const stride = 4 * width
  function readPixels(_x, _y, _w, _h, _format, _type, out) {
    const { data } = g.getImageData(0, 0, width, height)
    for (let i = 0; i < data.length; i += stride) out.set(data.subarray(i, i + stride), data.length - i - stride)
  }
  return { renderer: { domElement: canvas, getContext: () => ({ readPixels }) }, frame, cam: camera }
}
