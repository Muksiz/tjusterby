// The refinery's side missions as they are seen, heard and played (rules: side.js, places: world/oil/oilside.js): what moves of
// them, what E does at each, and what the player does while in the drum under the pipe or on the bowling ramp (control). Part of
// nasteworld.js, loaded with the refinery. Whatever stands far off isn't drawn, and each game does its work only when near.
import * as THREE from 'three/webgpu'
import { texture, vec4 } from 'three/tsl'
import { bakeModel, bufGeometry } from '../assets/oil/geometry.js'
import { buildPoints } from '../assets/oil/glows.js'
import { birdParts, birdSize, part, pike } from '../assets/oil/animals.js'
import { BEAT, createCat } from '../assets/oil/cat.js'
import { rimAt, standBike, standVan } from '../assets/oil/rides.js'
import { STEERED } from '../assets/oil/van.js'
import { workerParts, WORKER_H } from '../assets/people/worker.js'
import { merge } from '../world/kit.js'
import { Buf, PAINT as C, paint } from '../world/oil/oilkit.js'
import { hill, lift } from '../world/oil/oilground.js'
import { barred } from '../world/oil/oilstory.js'
import { BIRDS, CAT_BED, CONE, DRUMS_AT, FAULTS, GOLD, GORAN, HIDES, LANE, LIFT, POSTERS, RACE, RACE_BOARD, SAUNA, SAUNA_THINGS, SPEAKER, TRAIL, TRAIL_ENDS, VALVES, VEST, saunaThing } from '../world/oil/oilside.js'
import { HEAP, TUB, bogie, tub as tubParts } from '../world/oil/oiltub.js'
import { HEAP_START_PITCH, HEAP_UP_TIME, TUB_IN_TIME, heapGetUp, tubClimbIn } from '../world/oil/oilanim.js'
import { BARREL, BIRD_SAYS, ENOUGH, FAULT_SAYS, FILMS, NOTES, ROUNDS, TUNE, bowlTable, clock, createArchive, createBowling, createCup, createDrums, createPaws, createRace, createTub, paceAt, raceTable, shows, turnValve } from './side.js'
import { drawBoard, drawPoster } from './papers.js'

const { sin, cos, PI, hypot, atan2, max, min, abs, exp } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v
const PAW = paint(0xb5a589, .5)

// K: kept.side; hooks: line, paper(what or null), meter(null or { text, k }), save, dust(colour, ms), black, films (films.js), taken(): the mission or
// something said has the player just now, knelt(): one of the cult
export function createSideWorld(K, hooks) {
  let ctx = null, S = null, points = null, clockNow = 0, me = null, eye = null, riding = null, vWas = 0, xWas = 0, zWas = 0, roar = 0, burn = 1, tolled = 0, meterWas = null, brim = null
  const throws = [], spots = {}, say = (who, text, secs = 6) => hooks.line([who, text], secs), tell = (text, secs = 6) => say('', text, secs), sound = (n, ...a) => ctx.sound(n, ...a), kept = () => hooks.save()
  const near = (x, z, r) => abs(eye.x - x) < r && abs(eye.z - z) < r
  const loud = (x, z, r) => clamp(1 - hypot(eye.x - x, eye.z - z) / r, 0, 1) ** 1.6
  const y0 = (x, z) => lift(x, z) + hill(x, z)
  // meshes of the refinery's own stuff
  const mesh = b => { const g = new THREE.Group(); for (const k of [].concat(b)) if (k.m) g.add(new THREE.Mesh(bufGeometry(k), ctx.air.solid)); return g }
  const put = (g, x, y, z, a = 0) => { g.position.set(x, y, z); g.rotation.y = a; ctx.scene.add(g); return g }
  const person = (i, pose, x, y, z, a) => put(new THREE.Mesh(bakeModel(new THREE.Mesh(merge(workerParts(i, pose).map(g => g.scale(1.8 / WORKER_H, 1.8 / WORKER_H, 1.8 / WORKER_H))), new THREE.MeshBasicMaterial({ vertexColors: true })), { gloss: .15 }), ctx.air.solid), x, y, z, a)
  // a picture on a board
  function board(w, h, draw, x, y, z, a, glow = .62) {
    const c = document.createElement('canvas'); draw(c)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    const m = ctx.air.material(); m.colorNode = vec4(texture(t).rgb.mul(glow), 1); throws.push(t)
    const o = put(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, a); o.again = d => { d(c); t.needsUpdate = true }
    return o
  }
  // what the player holds, before the camera
  const held = { group: null, what: null, things: {} }
  function hold(what) { held.what = what; for (const k in held.things) held.things[k].visible = k === what }

  // ----- the archive -----
  const archive = createArchive(K, hooks.films ?? { state: () => 'saknas', play: async () => {}, drop() {} }, n => { kept(); sound('chime'); tell(`Arkivet 1975 — ${n + 1} av ${FILMS.length}`) })
  const waits = []
  const later = (s, f) => waits.push([s, f])

  // ----- the coffee -----
  const cup = createCup()
  function talk() {
    if (K.coffee === 'klar') return say('Göran', 'Hissen går till toppen. Säg inte att det var jag.')
    if (!K.coffee) { K.coffee = 'fraga'; kept(); return say('Göran', 'Där är du! Den nya. Automaten står i kontrollhuset, en trappa upp. Svart. Och spill inte.', 9) }
    if (!cup.warm) return say('Göran', 'Kaffet? Kontrollhuset, längst i väster. En trappa upp. Jag väntar.')
    if (cup.full < ENOUGH) { cup.drop(); hold(null); K.coffee = 'fraga'; kept(); return say('Göran', 'Det här är en fläck i en mugg. En gång till. Och gå den här gången.', 7) }
    const f = cup.full; cup.drop(); hold(null); K.coffee = 'klar'; K.card = true; kept(); sound('win'); say('Göran', f > .85 ? 'Inte en droppe! Du är bättre än Kaj. Här, ta mitt kort till personalhissen vid facklan.' : 'Halvfull. Som jag. Här, ta mitt kort till personalhissen vid facklan.', 10)
  }
  function pour() { if (K.coffee !== 'fraga' && K.coffee !== 'kopp') return false; cup.fill(); K.coffee = 'kopp'; kept(); hold('kopp'); sound('coffee'); return true }

  // ----- the lift -----
  const lifted = { to: 0, cage: null, ding: false }
  function callLift(s) {
    if (!K.card) return tell('Kortläsaren blinkar rött.', 4)
    const c = ctx.site.cage, at = c.y > (c.y0 + c.y1) / 2 ? 1 : 0, in_ = abs(me.x - LIFT.x) < .7 && abs(me.z - LIFT.z) < .75
    if (!hooks.topped()) return tell('Kortet blinkar grönt, men hissen är låst uppifrån. Någon måste upp den andra vägen först.', 8)
    lifted.to = in_ ? 1 - at : s.up ? 1 : 0; lifted.ding = true; sound('liftOn')
  }

  // ----- the flare -----
  const wheels = {}
  function turn(s) {
    const how = turnValve(K, s.n); wheels[s.n].left = PI * 3; sound('valve')
    if (how === 'ratt') sound('hissDown'); else if (how === 'fel') { roar = 6; sound('flareUp'); } else if (how === 'slut') { sound('blowOut'); K.note = true } else { roar = 3; sound('flareUp'); }
    kept()
  }

  // ----- the race -----
  const pace = { x: 0, z: 0 }, race = createRace((what, t) => {
    if (what === 'start') sound('bell'); else if (what === 'port') sound('tick2'); else if (what === 'mal') { const best = !K.race || t < K.race; if (best) { K.race = Math.round(t * 10) / 10; kept(); boards.race.again(raceBoard) } sound(best ? 'win' : 'chime'); const n = raceTable(K.race).findIndex(r => r.you) + 1; tell(`${clock(t)}. ${best ? `Plats ${n} på tavlan${n === 1 ? '. Siv blir galen' : ''}.` : `Ditt bästa är ${clock(K.race)}.`}`, 7) } else tell(what === 'av' ? 'Man måste sitta på cykeln.' : 'Kaj var snabbare.', 4)
  }), boards = {}
  const raceBoard = c => drawBoard(c, 'RÖRLOPPET', raceTable(K.race).map(r => [r.name, clock(r.time), r.you]), 'Start vid kritstrecket. Bara Nästecykel.'), bowlBoard = c => drawBoard(c, 'NATTSKIFTETS BOWLING', bowlTable(K.bowl).map(r => [r.name, String(r.points), r.you]), bowl.playing ? `Omgång ${bowl.round}/${ROUNDS}:  ${bowl.rows.map(r => r.join(' ')).join('  |  ')}` : '')

  // ----- the drum under the pipe -----
  // (hiss: the steam out of the last valve hit, how much is left of it and where)
  const tub = { group: null, bogie: null, swing: null, seat: null }, hiss = { left: 0, x: 0, y: 0, z: 0, wet: false }
  const tubIn = { t: 0, dropped: false, from: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, seat: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, now: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sway: 0 } }
  const heapUp = { active: false, t: 0, from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, now: { x: 0, y: 0, z: 0, pitch: 0, roll: 0 } }
  const down = createTub((what, a, hits) => {
    if (what === 'small') { sound('bump', 1); sound('dong', 180, .5); sound('hissDown'); const o = down.o, h = hypot(o.tx, o.tz) || 1; Object.assign(hiss, { left: 1, x: o.x - o.tz / h * sin(a.a) * TUB.wheel, y: o.y - cos(a.a) * TUB.wheel, z: o.z + o.tx / h * sin(a.a) * TUB.wheel }) }
    else if (what === 'forbi') sound('whoosh', clamp(down.v / 24, .2, 1)); else if (what === 'skarv') sound('bump', clamp(down.v / 50, .05, .28)); else if (what === 'stopp') sound('bump', .5)
    else if (what === 'slut') { sound('dong', 110, .8); sound('whoosh', 1) } else {
      const best = !K.ride || a < K.ride; if (best) K.ride = Math.round(a * 10) / 10; if (!hits) K.clean = true; kept(); hooks.dust('#e6cf2a', 1500); sound('thud'); sound(hits ? 'chime' : 'win')
      const tx = HEAP.x + HEAP.r * 1.08, tz = HEAP.z, ty = y0(HEAP.x + HEAP.r, HEAP.z)
      Object.assign(me, { x: tx, z: tz, y: ty, yaw: PI / 2, pitch: ctx.reduce ? 0 : HEAP_START_PITCH, smooth: 0 })
      if (!ctx.reduce) {
        heapUp.active = true; heapUp.t = 0
        Object.assign(heapUp.from, { x: tx - .55, y: ty, z: tz + .25 }); Object.assign(heapUp.to, { x: tx, y: ty, z: tz })
        heapGetUp(0, heapUp.from, heapUp.to, heapUp.now)
      }
      tell(`${clock(a)}, ${hits || 'inga'} ${hits === 1 ? 'ventil' : 'ventiler'}`, 7)
    }
  })
  // the drum where it is: its rollers along the pipe, what hangs from them swung out, the drum itself nearly level
  function placeTub(t) {
    const g = tub.group, o = down.o; g.visible = near(o.x, o.z, 260); if (!g.visible) return
    g.position.set(o.x, o.y, o.z); g.rotation.set(0, atan2(-o.tz, o.tx), 0); const slope = Math.asin(clamp(o.ty, -1, 1)); tub.bogie.rotation.z = slope
    tub.swing.rotation.set(down.on ? -down.a : -down.a + (ctx.reduce ? 0 : sin(t * 1.3) * .015), 0, slope * .35)
  }

  // ----- the bowling -----
  const pins = [], lane = { barrel: null, base: 0 }, bowl = createBowling((what, a, b) => {
    if (what === 'rulla') sound('rollBarrel', a) ; else if (what === 'kagla') sound('pins', clamp(a / 9, .15, 1)); else if (what === 'ranna') sound('thud'); else if (what === 'vagg') sound('dong', 92, .5); else if (what === 'slag') { if (b) sound('win'); tell(b === 'strike' ? 'STRIKE! 10 + 10' : b === 'sparr' ? `Spärr! ${a} + 5` : a ? `${a} ${a === 1 ? 'kona' : 'koner'}` : 'Ränna.', 2.6); boards.bowl.again(bowlBoard) } else if (what === 'klar') {
      const best = a > K.bowl; if (best) { K.bowl = a; kept() } boards.bowl.again(bowlBoard); sound(best ? 'win' : 'chime'); tell(`${a} poäng. ${a > 78 ? 'Siv får fikat betalt i en månad. Av dig.' : best ? 'Personbästa.' : `Ditt bästa är ${K.bowl}.`}`, 7)
    }
  })

  // ----- the tanks -----
  const ringing = DRUMS_AT.map(() => 0), drums = createDrums((what, k) => {
    if (what === 'spelad') { K.tune = true; K.heard = true; kept(); later(1.6, () => play(.42, 1)); later(8, () => sound('win')) } else if (what === 'fel') tell(k > 1 ? 'Fel ton. Raden från början.' : 'Fel ton. Från början.', 3)
  })
  function strike(i, loudness = 1) { ringing[i] = 1; sound('tank', NOTES[i] / 2, loudness) }
  function play(gap, from) { TUNE.forEach((n, k) => later(k * gap + (k >= 7 ? gap : 0), () => { if (from) strike(n, max(.25, loud(DRUMS_AT[n].x, DRUMS_AT[n].z, 160))); else { sound('speaker', NOTES[n]); ringing[n] = max(ringing[n], .45) } })) }

  // ----- the cat -----
  // (bike and van: groups that follow the one ridden, basket and cab: what in it leans. drives: her will at the wheel)
  const cat = { her: null, bike: null, basket: null, van: null, cab: null, holds: [new THREE.Vector3(), new THREE.Vector3()], drives: createPaws(), told: 0, paws: [], run: 0, from: null, to: null, meow: 4 }
  const HIDE = { efterlyst: 0, spar1: 1, spar2: 2, hungrig: 2, fisk: 2 }
  // at the wheel of a van: on the driver's lap, across from the right, a paw on each side of the rim's top. She looks where she steers
  const LAP = { x: .87, y: .92, z: -.39, a: .4 }, inv = new THREE.Matrix4()
  function sitAtWheel(q, t) {
    standVan(cat.van, cat.cab, q); const g = cat.her.root; g.updateMatrix(); inv.copy(g.matrix).invert()
    const turned = clamp(q.steer * STEERED, -.5, .5)
    cat.holds.forEach((h, i) => rimAt(q, (i ? .5 : -.5) + q.steer * STEERED - turned, .012, h).applyMatrix4(inv))
    cat.her.pose({ t, holds: cat.holds, look: clamp(-LAP.a + turned * .9 + sin(t * .7) * .12, -1, .6) })
  }
  // what she turns the wheel by, as the player's own keys do (input.s)
  function paws(dt, q, s) {
    if (held.what !== 'katt') { cat.drives.rest(); return 0 }
    const pull = cat.drives.step(dt, q.v, s)
    if (cat.drives.grabbed) { if (!cat.told) say('Bensa', 'Mjau. (Det betyder: jag kör.)', 5); if (cat.told++ % 4 === 0) sound('meow', .7) }
    return pull
  }
  function lure(i) {
    if (K.cat === 'fisk') { hold('katt'); K.cat = 'famnen'; kept(); sound('purr'); return say('Bensa', 'Prrr.', 4) }
    if (i === 2) { if (K.cat !== 'hungrig') { K.cat = 'hungrig'; kept() } sound('meow', 1); return say('Bensa', 'Mjau. (Det betyder: gädda.)', 5) }
    sound('hiss'); cat.from = HIDES[i]; cat.to = HIDES[i + 1]; cat.run = .001; K.cat = i ? 'spar2' : 'spar1'; kept()
  }

  // ----- the sauna -----
  const sauna = { door: null, open: 0, things: {}, people: [], steam: 0 }
  function knock() {
    if (K.bathed || K.sauna.length === SAUNA_THINGS.length) { if (!sauna.want) { sauna.want = true; sound('grind'); tell('Handduk, skopa, vihta. Kom in, stäng dörren, det drar.', 6) } return }
    K.knocked = true; kept(); sound('dong', 140, .5); const miss = SAUNA_THINGS.filter(t => !K.sauna.includes(t.id)).map(t => ({ handduk: 'handduk', skopa: 'skopa', vihta: 'björkvihta' }[t.id]))
    later(.9, () => tell(`Det är tomt här. ${K.sauna.length ? 'Och du saknar' : 'Man behöver'} ${miss.join(miss.length === 2 ? ' och ' : ', ').replace(/, ([^,]*)$/, ' och $1')}.`, 7))
  }
  const STONES = { x: SAUNA.x + 3.4, z: SAUNA.z + 1.6 }
  const BASTU = ['Bra bad. Ett till.', 'Känner du? Så luktar 1975.', 'Tre bad! Nu är du en av oss. Alltså i bastun. Inte det andra gänget.']
  function throwWater() { if (sauna.steam > .2) return; sauna.steam = 1; K.bathed++; kept(); sound('loyly'); hooks.dust('#f4f1ea', 5200, .8); later(2.4, () => say('Kalle', BASTU[min(K.bathed, 3) - 1], 6)); if (K.bathed === 3) later(3, () => sound('win')) }

  // ----- the inspector, and the camera -----
  const vest = { mesh: null }
  function report() {
    if (K.diploma) return hooks.paper(DIPLOMA)
    if (K.faults.length < FAULTS.length) return tell(`Rapporten ska ha ${FAULTS.length} bilder. Du har ${K.faults.length}.`, 5)
    sound('page'); K.diploma = true; kept(); later(.8, () => sound('win')); hooks.paper(DIPLOMA)
  }
  const DIPLOMA = { kind: 'diplom', head: 'Årets skyddsinspektör', body: ['Tio tokigheter fotograferade.', 'Antal rapporterade: 0.', 'Näste tackar för gott samarbete.', 'Rapporten har arkiverats i pannan.'], art: 'helmet' }
  const birds = BIRDS.map(b => ({ id: b.id, at: b.at, n: 0, fly: 0, x: 0, y: 0, z: 0, yaw: 0, look: 0, hoot: 3 + b.at[0][0] % 7, parts: null, size: birdSize(b.id) }))
  const perch = (b, n) => { const [x, z, h] = b.at[n]; return [x, y0(x, z) + h, z] }
  // a picture taken: true if it was of something here
  function shoot(camera) {
    if (!eye) return false
    const e = { x: eye.x, y: eye.y, z: eye.z, yaw: me.yaw, pitch: me.pitch, fov: camera?.fov ?? 68 }
    // (a bird too small in the picture: not one to keep, nor one of the ship)
    let small = false
    for (const b of birds) {
      const s = b.fly ? null : shows(e, { x: b.x, y: b.y + b.size * .5, z: b.z }, b.size, .06); if (!s) continue
      if (s === 'liten') { small = true; continue }
      const first = !K.birds.includes(b.id); if (first) { K.birds.push(b.id); kept(); sound(K.birds.length === BIRDS.length ? 'win' : 'chime') }
      const [n, t] = BIRD_SAYS[b.id]; tell(`${n}. ${first ? t : 'Den är redan med. Den vet om det.'}`, 7); return true
    }
    if (K.vest) for (const f of FAULTS) {
      const s = shows(e, { x: f.x, y: y0(f.x, f.z) + f.y, z: f.z }, 1.7, .11); if (!s || s === 'liten') continue
      const first = !K.faults.includes(f.id); if (first) { K.faults.push(f.id); kept(); sound('stamp') }
      const [n, t] = FAULT_SAYS[f.id]; tell(`${n}, ${K.faults.length} av ${FAULTS.length}. ${first ? t : 'Redan noterad.'}`, 7); return true
    }
    return small
  }
  function fly(b) { if (b.at.length < 2 || b.fly) return; b.fly = .001; b.p = perch(b, b.n); b.n = 1 - b.n; b.q = perch(b, b.n); sound('flap', loud(b.x, b.z, 60)) }

  // ---------- begun ----------
  function start(c) {
    ctx = c; S = c.site; points = buildPoints(c.air, 52); c.scene.add(points.mesh); points.off = () => { for (let i = 0; i < 52; i++) points.set(i, 0, -50, 0, 0, 0, 0, 0); points.send() }; points.off()
    for (const s of S.spots) (spots[s.id] ??= []).push(s)
    held.group = new THREE.Group(); c.scene.add(held.group)
    const things = { kopp: part(s => { s.lathe(0, 0, 0, [[0, .004], [.032, .004], [.04, .09], [.037, .09], [.03, .012], [0, .012]], C.white, { seg: 18 }); s.lathe(0, .072, 0, [[.036, 0], [0, 0]], paint(0x24140c, .9), { seg: 16 }); s.pipe([[.038, .074, 0], [.066, .068, 0], [.062, .03, 0], [.036, .026, 0]], .006, C.white, { seg: 6 }); s.lathe(0, .03, 0, [[.0352, 0], [.0368, .02]], C.naste, { seg: 18, fine: true }) }), fisk: pike(), hjalm: null }
    for (const [k, b] of Object.entries(things)) if (b) { const g = mesh(b); g.visible = false; held.group.add(held.things[k] = g) }
    { const g = new THREE.Group(); g.visible = false; held.group.add(held.things.katt = g) }
    { const b = new Buf(), at = (k, r, y) => b.v(cos(PI * k / 24) * r, y, -sin(PI * k / 24) * r, 0, -1, 0, GOLD); for (let k = 3; k < 21; k++) { b.q(at(k, .15, .012), at(k + 1, .15, .012), at(k + 1, .215, 0), at(k, .215, 0)); b.q(at(k, .215, 0), at(k + 1, .215, 0), at(k + 1, .222, .014), at(k, .222, .014)) } brim = mesh(b) }
    brim.visible = false; c.scene.add(brim)
    // Göran, and the ones in the sauna
    const goran = person(1, 'stand', GORAN.x, .15, GORAN.z, GORAN.a); goran.name = 'goran'; cat.goran = goran
    for (const [i, x, z, y, a] of [[2, -2.4, -4.6, .9, .4], [3, .6, -5, .9, 0], [0, 2.7, -3.6, .45, -.6]]) sauna.people.push(person(i, 'stand', SAUNA.x + x, lift(SAUNA.x, SAUNA.z) + y, SAUNA.z + z, a))
    sauna.door = put(mesh(part(s => { s.box(-.82, 0, 0, 1.62, 2.12, .12, C.white); for (const y of [.3, 1.7]) s.box(-.82, y, .08, 1.5, .1, .06, C.dark); s.lathe(-1.35, 1.1, .1, [[.11, 0], [.11, .03], [0, .03]], C.red, { seg: 12, axis: 'z' }); s.box(-.82, 1.45, .07, .4, .08, .02, C.black) })), SAUNA.x + .81, lift(SAUNA.x, SAUNA.z) + .05, SAUNA.z + SAUNA.r - .05)
    for (const t of SAUNA_THINGS) { const y = t.y ?? y0(t.x, t.z), g = put(mesh(part(s => saunaThing(s, t.id))), t.x, y, t.z, t.id === 'vihta' ? .6 : 0); g.visible = !K.sauna.includes(t.id); sauna.things[t.id] = g; const s = { id: 'bastusak', x: t.x, y, z: t.z, label: { handduk: 'Ta handduken', skopa: 'Ta skopan', vihta: 'Ta björkvihtan' }[t.id], r: 1.7, clue: true, n: t.id }; S.spots.push(s) }
    // the lift, the valves' wheels
    lifted.cage = put(mesh(part(s => { const h = LIFT.half - .06; s.box(0, -.04, 0, h * 2, .08, h * 2, C.grate); s.box(0, 2.3, 0, h * 2, .08, h * 2, C.yellow); for (const x of [-h, h]) { for (const z of [-h, h]) s.bar(x, 0, z, x, 2.3, z, .06, C.yellow); s.bar(x, 1.05, -h, x, 1.05, h, .05, C.yellow) } s.box(h - .06, 1.1, .3, .06, .3, .2, C.dark); s.box(h - .1, 1.25, .3, .03, .06, .06, C.hot) })), LIFT.x, S.cage.y, LIFT.z)
    for (const v of VALVES) { const g = put(mesh(part(s => { s.ring(0, 0, 0, .34, .06, C.red, { seg: 20 }); for (let k = 0; k < 3; k++) { const a = k * PI / 3; s.bar(cos(a) * .34, 0, sin(a) * .34, -cos(a) * .34, 0, -sin(a) * .34, .04, C.red) } s.cyl(0, -.12, 0, .05, .16, C.steel, { seg: 8 }) })), v.x, y0(v.x, v.z) + 1.42, v.z); g.left = 0; wheels[v.id] = g }
    { const g = tub.group = new THREE.Group(); g.add(tub.bogie = mesh(part(bogie)), tub.swing = mesh(part(tubParts))); c.scene.add(g) }
    // the boards and posters
    { const { x, z } = RACE_BOARD; boards.race = board(2.6, 1.62, raceBoard, x, y0(x, z) + 1.8, z + .045, 0) } boards.bowl = board(7.4, 4.62, bowlBoard, LANE.x + LANE.l + .98, y0(LANE.x + LANE.l, LANE.z) + 2.45, LANE.z, -PI / 2)
    for (const p of POSTERS) board(.62, .83, drawPoster, p.x + sin(p.a) * .06, y0(p.x, p.z) + 1.45, p.z + cos(p.a) * .06, p.a, .75)
    // the bowling's barrel and cones
    lane.base = y0(LANE.x, LANE.z) + .02; const rollG = part(s => { s.lathe(0, 0, 0, [[0, -BARREL.half], [BARREL.r, -BARREL.half], [BARREL.r, BARREL.half], [0, BARREL.half]], C.red, { seg: 18, axis: 'z' }); for (const e of [-.16, .16]) s.lathe(0, 0, e, [[BARREL.r + .015, -.02], [BARREL.r + .015, .02]], C.yellow, { seg: 18, axis: 'z' }); s.cyl(.15, .14, 0, .04, .2, C.white, { seg: 8 }) })
    lane.barrel = put(mesh(rollG), 0, -50, 0); lane.barrel.visible = false
    const cone = part(s => { s.box(0, 0, 0, .4, .035, .4, C.black); s.lathe(0, .03, 0, [[.15, 0], [.035, .62], [0, .63]], CONE, { seg: 14 }); s.lathe(0, .03, 0, [[.112, .22], [.083, .37]], C.white, { seg: 14, fine: true }) }), one = mesh(cone)
    for (let k = 0; k < 10; k++) { const g = k ? one.clone() : one; pins.push(put(g, 0, -50, 0)) }
    // the cat, her prints
    cat.her = createCat(mesh); cat.bike = new THREE.Group(); cat.basket = new THREE.Group(); cat.bike.add(cat.basket); cat.van = new THREE.Group(); cat.cab = new THREE.Group(); cat.van.add(cat.cab); c.scene.add(cat.her.root, cat.bike, cat.van)
    TRAIL_ENDS.forEach((to, i) => {
      const b = new Buf(), dot = (x, z, r) => { const y = y0(x, z) + .05, v = (a, d) => b.v(x + cos(a) * d, y, z + sin(a) * d, 0, 1, 0, PAW), m = v(0, 0); for (let k = 0; k < 6; k++) b.t(m, v(k / 6 * PI * 2, r), v((k + 1) / 6 * PI * 2, r)) }
      for (let k = i ? TRAIL_ENDS[i - 1] : 0; k < to; k++) { const [ax, az] = TRAIL[k], [bx, bz] = TRAIL[k + 1], l = hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l; for (let d = 0, n = 0; d < l; d += .55, n++) { const w = sin(d * .23 + k) * .5, e = n % 2 ? .13 : -.13, x = ax + ux * d - uz * (w + e), z = az + uz * d + ux * (w + e); dot(x, z, .085); for (const q of [-.09, -.03, .03, .09]) dot(x + ux * (.12 - abs(q) * .3) - uz * q, z + uz * (.12 - abs(q) * .3) + ux * q, .034) } }
      const m = new THREE.Mesh(bufGeometry(b), c.air.solid); m.visible = false; c.scene.add(m); cat.paws.push(m)
    })
    // the vest on its post
    vest.mesh = put(mesh(part(s => { s.rbox(0, 1.25, .1, .46, .6, .14, .06, paint(0xf0dc1e, .3)); for (const y of [1.12, 1.32]) s.box(0, y, .1, .47, .05, .15, C.silver); s.lathe(0, 1.72, .08, [[.17, 0], [.14, .1], [.07, .15], [0, .16]], GOLD, { seg: 18 }); s.lathe(0, 1.71, .1, [[0, 0], [.21, .012]], GOLD, { seg: 18 }) })), VEST.x, y0(VEST.x, VEST.z), VEST.z)
    // the birds
    for (const b of birds) { const P = birdParts(b.id), g = new THREE.Group(), h = mesh(P.head), w = [-1, 1].map(e => { const m = mesh(P.wing(e)); m.position.set(e * .12 * P.k, .4 * P.k, -.01); g.add(m); return m }); h.position.y = P.neck; g.add(mesh(P.body), h); [b.x, b.y, b.z] = perch(b, 0); g.position.set(b.x, b.y, b.z); b.yaw = b.x % 3; g.rotation.y = b.yaw; c.scene.add(g); b.parts = { g, h, w } }
    if (K.coffee === 'kopp') K.coffee = 'fraga'; if (K.cat === 'famnen') hold('katt'); else if (K.cat === 'fisk') hold('fisk')
    c.scene.updateMatrixWorld(true)
  }

  // is a spot not for now?
  function off(s) {
    switch (s.id) {
      case 'coffee': return K.coffee === 'kopp' && cup.full > .9
      case 'katt': return cat.run > 0 || HIDE[K.cat ?? 'efterlyst'] !== s.n
      case 'korg': return K.cat !== 'famnen'
      case 'vast': return K.vest
      case 'rapport': return !K.vest
      case 'bastu': return !!sauna.want
      case 'loyly': return !sauna.want || sauna.steam > .2
      case 'bastusak': return K.sauna.includes(s.n)
      case 'hiss': return abs(S.cage.y - (lifted.to ? S.cage.y1 : S.cage.y0)) > .01
      case 'rutsch': return !!held.what || !down.home
      case 'bowla': return !!held.what
      default: return false
    }
  }
  // E at one: true if it was one of these
  function use(s) {
    switch (s.id) {
      case 'goran': talk(); return true
      case 'coffee': return pour()
      case 'hiss': callLift(s); return true
      case 'lapp': K.note = true; kept(); sound('page'); hooks.paper({ head: 'Till den som kan stänga den satans facklan', body: ['Jag sover i vindskyddet. Försöker.', 'Tre ventiler. Först den som SJUNGER. Sen den som GRÅTER. Sist den som FRYSER.', 'Söder om kloten, bakom aulan, öster om lastbilarna. Tar du fel ordning så hör vi det allihop. /Kalle'] }); return true
      case 'ventil': turn(s); return true
      case 'rutsch': {
        const seatYaw = atan2(-down.o.tx, -down.o.tz)
        heading = seatYaw
        if (ctx.reduce) { down.start(false); me.yaw = seatYaw; me.pitch = -.1; sound('grind') } else {
          down.start(true); const o = down.o
          tubIn.t = 0; tubIn.dropped = false
          Object.assign(tubIn.from, { x: eye ? eye.x : me.x, y: eye ? eye.y : me.y + 1.66, z: eye ? eye.z : me.z, yaw: me.yaw, pitch: me.pitch })
          Object.assign(tubIn.seat, { x: o.x - o.tx * TUB.back, y: o.y - TUB.eye, z: o.z - o.tz * TUB.back, yaw: seatYaw, pitch: -.1 })
          tubClimbIn(0, tubIn.from, tubIn.seat, tubIn.now); sound('step')
        }
        return true
      }
      case 'bowla': bowl.start(); me.yaw = -PI / 2; me.pitch = -.14; boards.bowl.again(bowlBoard); return true
      case 'cistern': strike(s.n); if (!waits.some(w => w[2])) drums.hit(s.n); return true
      case 'hogtalare': K.heard = true; kept(); play(.5, 0); tell('Och nu, för nattskiftet: Blinka lilla fackla.', 6); return true
      case 'affisch': if (!K.cat) { K.cat = 'efterlyst'; kept() } sound('page'); hooks.paper({ head: 'Bortsprungen: Bensa', body: ['Röd, rund, lyssnar inte. Gillar gädda.', 'Sågs senast vid matsalen. Följ tassarna.', 'Hittelön: hennes tacksamhet (0 euro).'], art: 'bensa' }); return true
      case 'katt': lure(s.n); return true
      case 'coldroom': if (K.cat !== 'hungrig') return false; K.cat = 'fisk'; hold('fisk'); kept(); sound('page'); return true
      case 'korg': K.cat = 'hemma'; hold(null); kept(); sound('purr'); later(1.5, () => sound('win')); return true
      case 'bastu': knock(); return true
      case 'loyly': throwWater(); return true
      case 'bastusak': K.sauna.push(s.n); sauna.things[s.n].visible = false; kept(); sound('chime'); return true
      case 'vast': K.vest = true; vest.mesh.visible = false; kept(); sound('zip'); return true
      case 'rapport': report(); return true
      default: return false
    }
  }

  // the player's own hands taken over: in the drum under the pipe, and at the bowling. True while it lasts; sets the eyes
  const v3 = new THREE.Vector3()
  let heading = 0
  function control(dt, input, eyes, view) {
    if (down.on && down.boarding) {
      const o = down.o, h = hypot(o.tx, o.tz) || 1, rx = -o.tz / h, rz = o.tx / h
      const prevYaw = tubIn.now.yaw, prevPitch = tubIn.now.pitch
      tubIn.t += dt
      if (!tubIn.dropped && tubIn.t >= .58) { tubIn.dropped = true; down.rock(dt, 1.35); sound('bump', .32) } else down.rock(dt, 0)
      tubIn.seat.x = o.x + rx * sin(down.a) * TUB.eye - o.tx * TUB.back
      tubIn.seat.y = o.y - cos(down.a) * TUB.eye
      tubIn.seat.z = o.z + rz * sin(down.a) * TUB.eye - o.tz * TUB.back
      const p = tubClimbIn(tubIn.t, tubIn.from, tubIn.seat, tubIn.now)
      eyes.set(p.x, p.y, p.z)
      me.x = eyes.x; me.y = eyes.y - TUB.floor + TUB.eye; me.z = eyes.z
      me.yaw += p.yaw - prevYaw; me.pitch = clamp(me.pitch + p.pitch - prevPitch, -1.5, 1.5)
      view.roll = p.roll + down.a * .4 * cos(me.yaw - heading) * p.sway; view.pitch = view.yaw = 0
      if (tubIn.t >= TUB_IN_TIME) { down.launch(); sound('grind') }
      return true
    }
    if (down.on) {
      down.step(dt, input.s)
      if (!down.on) {
        if (heapUp.active) { eyes.set(heapUp.now.x, heapUp.now.y, heapUp.now.z); view.roll = heapUp.now.roll; view.pitch = view.yaw = 0; return true }
        view.roll = view.pitch = view.yaw = 0; return true
      }
      const o = down.o, h = hypot(o.tx, o.tz) || 1, rx = -o.tz / h, rz = o.tx / h, k = ctx.reduce ? 0 : down.shake
      if (down.air) eyes.set(down.air.x, down.air.y, down.air.z)
      else eyes.set(o.x + rx * sin(down.a) * TUB.eye - o.tx * TUB.back, o.y - cos(down.a) * TUB.eye, o.z + rz * sin(down.a) * TUB.eye - o.tz * TUB.back)
      me.x = eyes.x; me.y = eyes.y - TUB.floor + TUB.eye; me.z = eyes.z
      // (the look turns with the drum, and is the player's own to turn from there)
      const now = atan2(-o.tx, -o.tz); me.yaw += atan2(sin(now - heading), cos(now - heading)); heading = now
      view.roll = ctx.reduce || down.air ? 0 : down.a * .4 * cos(me.yaw - heading); view.pitch = sin(clockNow * 61) * .03 * k; view.yaw = sin(clockNow * 47) * .02 * k
      return true
    }
    if (heapUp.active) {
      const prevPitch = heapUp.now.pitch
      heapUp.t += dt
      const p = heapGetUp(heapUp.t, heapUp.from, heapUp.to, heapUp.now)
      eyes.set(p.x, p.y, p.z)
      me.pitch = clamp(me.pitch + p.pitch - prevPitch, -1.5, 1.5)
      view.roll = p.roll; view.pitch = view.yaw = 0
      if (heapUp.t >= HEAP_UP_TIME) { heapUp.active = false; view.roll = view.pitch = view.yaw = 0 }
      return true
    }
    if (bowl.playing) {
      view.roll = view.pitch = view.yaw = 0; const aim = clamp(atan2(sin(-PI / 2 - me.yaw), cos(-PI / 2 - me.yaw)), -.16, .16); bowl.steer(dt, input.s, aim); bowl.step(dt)
      if (bowl.phase === 'sikta') me.yaw = -PI / 2 - aim; else me.yaw += atan2(sin(-PI / 2 - me.yaw), cos(-PI / 2 - me.yaw)) * min(1, dt * 3)
      me.x = LANE.x + LANE.stand; me.z = LANE.z + bowl.side; me.y = lane.base + LANE.high; const f = bowl.phase === 'sikta' ? 0 : clamp(bowl.barrel.u - 5, 0, 13)
      v3.set(me.x - .3 + f, me.y + 1.66 - min(.9, f * .1), me.z * (1 - min(1, f / 8)) + LANE.z * min(1, f / 8)); if (eyes.distanceTo(v3) > 30) eyes.copy(v3); else eyes.lerp(v3, 1 - exp(-dt * 7))
      if (!bowl.playing) boards.bowl.again(bowlBoard)
      return true
    }
    return false
  }
  const busy = { prompt: null }
  const world = {
    start, off, use, control, shoot, paws,
    // what the prompt says while it lasts, or null
    get busy() {
      if (down.on || heapUp.active) { busy.prompt = null; return busy }
      if (bowl.playing) { busy.prompt = bowl.phase === 'sikta' ? 'Rulla' : null; return busy }
      return null
    },
    press() { if (bowl.phase === 'sikta') bowl.roll(); return true },
    quit() { if (!bowl.playing) return false; bowl.stop(); boards.bowl.again(bowlBoard); return true },
    // the sauna's door
    push: (o, y, r) => sauna.open < .7 && y < lift(SAUNA.x, SAUNA.z) + 3 && barred(o, { x: SAUNA.x, z: SAUNA.z + SAUNA.r, ux: 0, uz: -1 }, -.1, .1, .9, r),
    breath: dt => { burn += ((K.dark ? 0 : 1) - burn) * min(1, dt * (K.dark ? 1.1 : 2.5)); roar = max(0, roar - dt); return burn * (1 + min(1, roar) * 1.4) },
    get fire() { return burn },
    update(dt, t, eyes, camera, body, ride, keys) {
      clockNow = t; me = body; eye = eyes; riding = ride
      for (let i = waits.length; i--;) if ((waits[i][0] -= dt) <= 0) waits.splice(i, 1)[0][1]()
      if (bowl.playing && keys?.back) world.quit()
      const v = ride ? ride.v : 0, walked = ride ? 0 : hypot(me.x - xWas, me.z - zWas) / max(dt, .001), hit = ride && abs(vWas) - abs(v) > 2.2 && !ride.brake ? abs(vWas) - abs(v) : 0; vWas = v; xWas = me.x; zWas = me.z
      // the films
      archive.step(dt, me, { free: !ride && !me.on && !me.move && !world.busy && !hooks.taken?.(), air: !!me.legs?.up, knelt: !!hooks.knelt?.() })
      // the coffee
      if (cup.warm && held.what === 'kopp') { if (cup.step(dt, { run: walked > 5 && walked < 12, land: me.legs?.landed, climb: !!me.on, speed: ride ? abs(v) : 0, hit })) sound('spill') }
      // the lift
      { const c = S.cage, to = lifted.to ? c.y1 : c.y0, d = to - c.y; if (abs(d) > .005) { c.y += clamp(d, -LIFT.speed * dt, LIFT.speed * dt); if (abs(to - c.y) <= .005) { c.y = to; if (lifted.ding) { lifted.ding = false; sound('ding') } } } lifted.cage.position.y = c.y; lifted.cage.visible = near(LIFT.x, LIFT.z, 190) }
      for (const id in wheels) { const g = wheels[id]; g.visible = near(g.position.x, g.position.z, 90); if (g.left > 0) { const d = min(g.left, dt * 7); g.left -= d; g.rotation.y -= d } }
      // the race: rings of light at the next gate, Siv's lamp ahead
      race.step(dt, me, ride?.kind === 'bike', v)
      let send = false
      if (race.on) { const g = RACE[race.next], y = y0(g.x, g.z), time = min(raceTable(K.race)[0].time, 1e3); for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2 + t * .8, r = g.r * .8; points.set(k, g.x + cos(a) * r, y + .5 + (k % 3) * .7 + sin(t * 3 + k) * .1, g.z + sin(a) * r, .8, 2.2, 1.7, .9) } paceAt(race.time, time, pace); points.set(12, pace.x, y0(pace.x, pace.z) + 1, pace.z, race.time < time ? 2.6 : 0, 1.6, 2.4, 1.6); send = true; world.lit = true } else if (world.lit) { world.lit = false; points.off() }
      // the tanks that ring: light runs round them
      let any = false
      for (let i = 0; i < 6; i++) if (ringing[i] > 0) { any = true; ringing[i] = max(0, ringing[i] - dt * .9) }
      if (any || world.rang) { let i = 0, b = 0; for (let k = 0; k < 6; k++) if (ringing[k] > b) { b = ringing[k]; i = k } const d = DRUMS_AT[i], y = lift(d.x, d.z); for (let k = 0; k < 20; k++) { const a = k / 20 * PI * 2 + t, r = d.r + .4 + (1 - b) * 3; points.set(14 + k, d.x + cos(a) * r, y + d.h * (.35 + .6 * (1 - b)), d.z + sin(a) * r, any ? 1.6 * b : 0, 1.8 * b, 1.4 * b, .5 * b) } world.rang = any; send = true }
      // the steam off the sauna's stones: rolls up under the roof and out over the benches
      if (sauna.steam > 0 || world.damp) { const y = lift(SAUNA.x, SAUNA.z), k = 1 - sauna.steam; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = (.3 + k * 3.6) * (.5 + (i % 4) * .22), b = sauna.steam > 0 ? .16 * Math.sqrt(sauna.steam) : 0; points.set(40 + i, STONES.x + cos(a) * r - k * 1.5, y + 1.1 + min(1.5, k * 5) + (i % 3) * .3, STONES.z + sin(a) * r - k * 1.2, b ? 1.6 + k * 3.4 : 0, b, b * .94, b * .84) } world.damp = sauna.steam > 0; send = true }
      // the drum: back up when nobody is in it; steam out of a valve that was hit
      down.back(dt); placeTub(t)
      if (hiss.left > 0 || hiss.wet) { hiss.left = max(0, hiss.left - dt * .55); const k = 1 - hiss.left; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = (.15 + k * 1.6) * (.4 + (i % 4) * .2), b = hiss.left > 0 ? .3 * hiss.left : 0; points.set(i, hiss.x + cos(a) * r, hiss.y - .3 + k * 1.4 + (i % 3) * .2, hiss.z + sin(a) * r, b ? .5 + k * 2 : 0, b, b, b * .95) } hiss.wet = hiss.left > 0; send = true }
      if (send) points.send()
      // the bowling lane
      const byLane = near(LANE.x + 15, LANE.z, 110); lane.barrel.visible = byLane && bowl.playing
      for (let k = 0; k < 10; k++) { const p = bowl.pins[k], g = pins[k]; g.visible = byLane; if (byLane) { const q = p.tip * 1.45; g.position.set(LANE.x + p.u, lane.base + sin(q) * .1, LANE.z + p.v); g.rotation.set(sin(p.dir) * q, 0, -cos(p.dir) * q, 'XYZ') } }
      if (lane.barrel.visible) { const b = bowl.barrel, h = b.u < 0 || bowl.phase === 'sikta' ? LANE.high : 0; lane.barrel.position.set(LANE.x + (bowl.phase === 'sikta' ? -1.9 : b.u), lane.base + BARREL.r + h * (bowl.phase === 'sikta' ? 1 : clamp(-b.u / 1.6, 0, 1)) - (b.gone ? .1 : 0), LANE.z + b.v); lane.barrel.rotation.set(0, bowl.phase === 'sikta' ? -bowl.aim : -atan2(b.dv, max(b.du, 1)), -b.spin, 'YXZ') }
      // the cat
      stepCat(dt, t); stepBirds(dt, t)
      // the sauna
      { const by = near(SAUNA.x, SAUNA.z, 70); if (sauna.want && sauna.open < 1) sauna.open = min(1, sauna.open + dt / 1.1); const k = sauna.open * sauna.open * (3 - 2 * sauna.open); sauna.door.rotation.y = -k * 1.9; sauna.door.visible = by; sauna.people.forEach((p, i) => { p.visible = by; p.rotation.z = sin(t * .7 + i) * .02 }); sauna.steam = max(0, sauna.steam - dt * .2) }
      for (const id in sauna.things) if (!K.sauna.includes(id)) sauna.things[id].visible = near(sauna.things[id].position.x, sauna.things[id].position.z, 60)
      if (cat.goran) { cat.goran.visible = near(GORAN.x, GORAN.z, 60); const w = atan2(eye.x - GORAN.x, eye.z - GORAN.z); if (hypot(eye.x - GORAN.x, eye.z - GORAN.z) < 6) cat.goran.rotation.y += atan2(sin(w - cat.goran.rotation.y), cos(w - cat.goran.rotation.y)) * min(1, dt * 3) }
      vest.mesh.visible = !K.vest && near(VEST.x, VEST.z, 90)
      // the hands
      // (not before the camera behind a van)
      held.group.visible = !keys?.outside; held.group.position.copy(camera.position); held.group.quaternion.copy(camera.quaternion)
      const bob = ride ? 0 : sin((me.stride ?? 0) * 4) * .006
      if (held.what === 'kopp') { const g = held.things.kopp; g.position.set(.2, -.25 + bob, -.42); g.rotation.set(0, .6, ctx.reduce ? 0 : sin(t * 3) * .02) }
      if (held.what === 'fisk') { const g = held.things.fisk; g.position.set(.2, -.27 + bob, -.62); g.rotation.set(.15, 2.75, .3) }
      if (held.what === 'katt') { const g = held.things.katt; if (ride?.kind === 'bike') { standBike(cat.bike, cat.basket, ride); cat.her.pose({ t, look: sin(t * .6) * .7 }) } else if (ride) sitAtWheel(ride, t); else { g.position.set(.06, -.4 + bob, -.46); g.rotation.set(0, 2.2, .1); cat.her.pose({ t, look: sin(t * .7) * .4 }) } if (hit > 3) { sound('meow', 1); say('Bensa', 'MJAU!', 2.5) } }
      brim.visible = K.vest && !K.diploma && !down.on && !keys?.outside; if (brim.visible) { brim.quaternion.copy(camera.quaternion); brim.position.copy(camera.position).add(v3.set(0, .155, -.03).applyQuaternion(camera.quaternion)) }
      // what is counted on the screen
      const m = race.on ? { text: `${clock(race.time)} · ${race.left} portar kvar`, k: 1 - race.left / (RACE.length + 1) } : cup.warm && held.what === 'kopp' ? { text: `Koppen ${Math.round(cup.full * 100)} %`, k: cup.full, low: cup.full < ENOUGH } : bowl.playing ? { text: `Omgång ${bowl.round} av ${ROUNDS} · ${bowl.points} poäng${bowl.phase === 'sikta' ? ' · Kraft' : ''}`, k: bowl.phase === 'sikta' ? bowl.power : 0 } : down.on && !down.boarding ? { text: `${clock(down.t)} · ${Math.round(down.v * 3.6)} km/h`, k: down.k } : null
      if (m || meterWas) hooks.meter(m); meterWas = m
      // (the loudspeaker plays now and then by itself)
      if ((tolled += dt) > 75 && !waits.length && near(SPEAKER.x, SPEAKER.z, 70)) { tolled = 0; play(.5, 0) }
    },
    dispose() { hooks.films?.drop(); for (const t of throws) t.dispose() },
  }

  function stepCat(dt, t) {
    const i = K.cat === 'hemma' ? -1 : HIDE[K.cat ?? 'efterlyst'], h = i === undefined ? null : i < 0 ? { x: CAT_BED.x, z: CAT_BED.z, y: .1 } : HIDES[i]
    cat.paws.forEach((m, k) => { m.visible = K.cat !== 'hemma' && k <= { efterlyst: 0, spar1: 1, spar2: 2, hungrig: 2, fisk: 2 }[K.cat ?? 'efterlyst'] && near((TRAIL[k ? TRAIL_ENDS[k - 1] : 0][0] + TRAIL[TRAIL_ENDS[k]][0]) / 2, 190, 120) })
    const g = cat.her.root, basket = riding?.kind === 'bike', van = riding?.kind === 'van', up = K.cat !== 'famnen' ? ctx.scene : basket ? cat.basket : van ? cat.cab : held.things.katt
    // (carried: in one's arms, in the bicycle's basket with her paws on its rim, or at a van's wheel. Posed with the hands, in update)
    if (g.parent !== up) { up.add(g); if (basket) g.position.set(.74, 1, 0); else if (up === cat.cab) g.position.set(LAP.x, LAP.y, LAP.z); else g.position.set(0, 0, 0); g.rotation.set(0, up === cat.cab ? LAP.a : 0, up === cat.basket ? .3 : 0) }
    if (!h) { g.visible = true; return }
    if (cat.run > 0) {
      cat.run += dt; const { from, to } = cat, d = hypot(to.x - from.x, to.z - from.z), k = cat.run * 8.5, a = atan2(-(to.z - from.z), to.x - from.x), x = from.x + cos(a) * k, z = from.z - sin(a) * k
      g.visible = true; g.position.set(x, y0(x, z) + abs(sin(cat.run * BEAT)) * .16 + max(0, from.y * (1 - cat.run * 3)), z); g.rotation.set(0, a, sin(cat.run * BEAT) * .14); cat.her.pose({ t, run: cat.run, near: near(x, z, 16) })
      if (cat.run > 4.5 || k > d) cat.run = 0
      return
    }
    g.visible = near(h.x, h.z, 80); if (g.visible) { g.position.set(h.x, y0(h.x, h.z) + h.y, h.z); g.rotation.set(0, i === -1 ? .7 : .4, 0); const a = atan2(-(eye.z - h.z), eye.x - h.x) - .4; cat.her.pose({ t, asleep: i === -1, look: clamp(atan2(sin(a), cos(a)), -1.3, 1.3), near: near(h.x, h.z, 16) }) }
    if ((cat.meow -= dt) < 0) { cat.meow = 6 + (t * 7 % 5); const k = loud(h.x, h.z, 75); if (k > .04) sound(i === -1 ? 'purr' : 'meow', k) }
  }
  function stepBirds(dt, t) {
    const rush = riding ? abs(riding.v) > 5 : me.legs && me.stride !== undefined && hypot(me.x - (stepBirds.x ?? me.x), me.z - (stepBirds.z ?? me.z)) / max(dt, .001) > 5; stepBirds.x = me.x; stepBirds.z = me.z
    for (const b of birds) {
      const { g, h, w } = b.parts, d = hypot(b.x - eye.x, b.z - eye.z); g.visible = d < 190
      if (b.fly) {
        b.fly += dt / 4.5; const k = min(1, b.fly), e = k * k * (3 - 2 * k), [p, q] = [b.p, b.q]; b.x = p[0] + (q[0] - p[0]) * e; b.z = p[2] + (q[2] - p[2]) * e; b.y = p[1] + (q[1] - p[1]) * e + sin(k * PI) * 5; b.yaw = atan2(q[0] - p[0], q[2] - p[2]); if (k === 1) b.fly = 0
        g.position.set(b.x, b.y, b.z); g.rotation.set(k < 1 ? .9 : 0, b.yaw, 0, 'YXZ'); w.forEach((m, i) => { m.visible = true; m.rotation.set(0, 0, (i ? 1 : -1) * sin(t * 17) * .75) }); if (!b.fly) g.rotation.x = 0
        continue
      }
      if (!g.visible) continue
      // folded; the head follows whoever comes near, as only an owl's can
      w.forEach((m, i) => { m.rotation.set(.1, 0, (i ? -1 : 1) * 1.45) })
      const a = atan2(eye.x - b.x, eye.z - b.z) - b.yaw, to = d < 45 ? clamp(atan2(sin(a), cos(a)), -2.6, 2.6) : sin(t * .23 + b.yaw * 9) * 1.4; b.look += (to - b.look) * min(1, dt * 2.2); h.rotation.y = b.look; h.rotation.z = d < 45 ? sin(t * .5 + b.yaw) * .22 : 0
      if (d < (rush ? 13 : 4.5) && abs(eye.y - b.y) < 14) fly(b)
      if ((b.hoot -= dt) < 0) { b.hoot = 9 + (t * 13 + b.x) % 8; const k = loud(b.x, b.z, 110); if (k > .03) sound(b.id === 'havsorn' ? 'eagle' : 'hoot', k, 1 / b.size) }
    }
  }
  return world
}
