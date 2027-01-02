// The story (index.html, docs/story-mode.md): the player's house, the computer in it, the way out on the
// real map and the missions. A renderer and a frame
// loop of its own for the first-person places (world/fpplaces.js), without the map: that one, with Tycoon, is a page in a
// frame while the player is out (outing.js).
import * as THREE from 'three/webgpu'
import '@fontsource/rubik/latin-400.css'
import '@fontsource/rubik/latin-500.css'
import '@fontsource/rubik/latin-600.css'
import '@fontsource/rubik/latin-700.css'
import '@fontsource/alfa-slab-one/latin-400.css'
import '@fontsource/source-serif-4/latin-400.css'
import '@fontsource/source-serif-4/latin-400-italic.css'
import '@fontsource/source-serif-4/latin-600.css'
import '@fontsource/source-serif-4/latin-700.css'
import '@fontsource/libre-franklin/latin-400.css'
import { TYCOON_SAVE, editions } from '../tycoon/bladet.js'
import { wornIn } from '../tycoon/extras.js'
import { climateOf, heldOf, readClock, seasonOf } from '../climate.js'
import { skyMaps } from './skymaps.js'
import { storyTimers } from './timers.js'
import { ambient, engineAudio, levelAudio, pauseAudio, setVolume, sfx, silenceAmbient } from '../audio/sound.js'
import { createVanSound } from '../audio/vansound.js'
import { RES_STEPS, createBudget, stepsFor } from '../world/budget.js'
import { PREFS, prefsOf } from '../prefs.js'
import { fairClouds } from '../world/cloudswitch.js'
import { createPlaceSwitch } from '../world/fpplaces.js'
import { PAINTINGS, PRINTS, homeArt, togglePrint } from '../world/home/homeart.js'
import { createKeys, keyTyping, menuKey } from '../world/keys.js'
import { createWorldRenderer, forgetDrawn } from '../world/material.js'
import { createMouseLock } from '../world/mouselock.js'
import { createZoom, upright } from '../world/zoom.js'
import { walkMatrices } from '../world/scenewalk.js'
import { autumn, spring } from '../world/seasons.js'
import { daylight } from '../world/sky.js'
import { createWeather } from '../world/weather.js'
import { createNightEvents } from '../world/nightevents.js'
import { snowFall } from '../world/speeds.js'
import { createComputer, drawScreen } from './computer.js'
import { showScenes, dropScenes } from '../entry.js'
import '../entry.css'
import { createTouch } from '../touch.js'
import '../touch.css'
import '../tycoon/bladet.css'
import { hasCamera } from './bensa.js'
import { createNaste, overText } from './naste.js'
import { CAR, CARS, CAR_NAMES, arrive, carHome, choose, give, has, place, recall, take } from './cars.js'
import { OIL_OUT } from '../world/oilentry.js'
import { PLACES } from './places.js'
import { createKeeper, roomForBoth } from './keeper.js'
import { createFrame, outingKey } from './outing.js'
import { createPause } from './pause.js'
import { createLeave } from './leave.js'
import { createCarBox } from './carbox.js'
import { createLevelMap } from './levelmap.js'
import { activitiesOf } from './activities.js'
import { journalOf, nextOf } from './journal.js'
import { visit } from './mapsheet.js'
import { followed, follow, wayTo } from './wayfind.js'
import { REGIONS } from './regions.js'
import { CLIMATE_ROWS, STORY_TOOLS, MAP_TOOLS, TELEPORTS, TOOLS, TRAFFIC_TOOLS, devQuery } from './devtools.js'
import { createFps } from './fps.js'
import { intro, skipOnce } from './intro.js'
import { promptAt, use } from './emsalo.js'
import { BOAT_OUT, HOLE_PARKED } from './drive.js'
import { createNightfall } from './nightfall.js'
import { createFilms } from './films.js'
import { focus, frost } from './focus.js'
import { keepPlace, takePlace } from './resume.js'
import { MISSIONS, SAVE, allOpen, byDay, eraseAll, lootOf, mustSleep, newGamePlus, newTycoon, nightAt, openOf, payCabin, payRun, readBoat, restoreStory, skipNaste, startsAt, stepHour, tickStory, wake } from './state.js'

const $ = s => document.querySelector(s), params = new URLSearchParams(location.search), DEV = params.has('dev'), HELD = DEV && params.has('nobudget')
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const read = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
let resetting = false
const KEY = SAVE + (DEV ? '-dev' : ''), S = restoreStory(read(KEY)), save = () => { if (resetting) return; try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* private mode, or full */ } }
// where the player was when a setting loaded the page again (resume.js), until they are back there; null: the game starts
let backTo = takePlace(sessionStorage, PLACES)
if (backTo) { S.tod = Number.isFinite(backTo.tod) ? backTo.tod : null; for (const k in backTo.cars) if (k in S.cars) S.cars[k] = backTo.cars[k] }
function putBack(p) {
  // (as near as can be: at worst the player stands where one comes in)
  if (backTo?.at) try { p.back?.(backTo.at) } catch (err) { console.error(err) }
  return p
}
// (the graphics, the sound and what hangs on the walls at home are shared with Tjusterby Tycoon)
const prefs = prefsOf(read(PREFS))
fairClouds.on = prefs.clouds
const initialQuality = prefs.quality
const initialRenderer = params.has('webgl') ? 'webgl' : prefs.renderer
// (noGpu: neither the browser nor the computer can do WebGPU: it runs on WebGL 2 whatever is chosen, and the choice is kept)
let quality = initialQuality, engine = initialRenderer, noGpu = false
const artNow = () => homeArt((read(PREFS) ?? prefs).homeArt)
const saveArt = art => keepPref('homeArt', art)
// (the camera in whatever one drives, the refinery's vans and, in the map's frame, the player's own car)
const carView = { get outside() { return (read(PREFS) ?? prefs).carView === 'outside' }, set outside(on) { keepPref('carView', on ? 'outside' : 'inside') } }
function keepPref(name, value) {
  const cur = read(PREFS) ?? { ...prefs }
  cur[name] = prefs[name] = value
  try { localStorage.setItem(PREFS, JSON.stringify(cur)) } catch { /* private mode, or full */ }
}
const level = v => (v ?? 100) / 100
setVolume({ master: level(prefs.vol.master) })

// ---------- what is on the screen ----------
const veil = $('#veil'), text = (el, t) => { if (el.textContent !== t) el.textContent = t }
const cover = async (t, to = 'home') => { text($('#veilt'), backTo ? 'Laddar om…' : to === 'raffinaderi' && wayIn === 'port' ? 'Du går in genom porten…' : t); const shown = showScenes(veil, to); veil.classList.add('on'); await Promise.all([shown, !reduce && wait(420)]) }
const wait = ms => new Promise(r => setTimeout(r, ms))
function hud(st) {
  $('#prompt').hidden = !st?.prompt; if (!st?.prompt) return
  // (keys: those that do it, of E and F; out: out of what one rides)
  const by = st.keys ?? 'E'
  text($('#promptt'), st.prompt); $('#prompte').hidden = !by.includes('E'); $('#promptf').hidden = !by.includes('F'); $('#prompt').classList.toggle('ride', !!st.out)
}
// the speed and the gear of a van seen from outside, as out on the map
function showSpeed(say) { $('#speed').hidden = !say; if (say) { text($('#speedv'), say.speed); text($('#speedg'), say.gear) } }
const timers = storyTimers()
let lineFor = 0, noteFor = 0, asides = false
// (who: a person or an animal that speaks; a thing or a place gets no name, '')
function line([who, said], secs = 7) { asides = false; text($('#who'), who); text($('#said'), said); $('#line').hidden = false; timers.cancel(lineFor); lineFor = timers.after(() => { $('#line').hidden = true }, secs * 1000) }
// what a thing in the place answers when E is pressed at it: never over what somebody says in the story
function aside(words, secs) { if (!$('#line').hidden && !asides) return; line(words, secs); asides = true }
// (title: likewise only for one who speaks, or a stamp that is won)
function note(c) { text($('#notet'), c.title ?? ''); $('#notet').hidden = !c.title; text($('#noteb'), c.text); $('#note').hidden = false; timers.cancel(noteFor); noteFor = timers.after(closeNote, 14e3) }
// a paper of the refinery's (papers.js) or the cabin's (cabinpapers.js), to be read as long as one likes; next: another under it
let papers = null, cabinPapers = null, under = null
async function paper(what, next = null) {
  const at = switcher.id, cabin = at === 'emsalo'
  if (cabin) cabinPapers ??= await import('./cabinpapers.js'); else papers ??= await import('./papers.js')
  // (written by hand)
  if (cabin ? cabinPapers.byHand(what.kind) : what.kind === 'loggbok') { await import('@fontsource/caveat/latin-600.css'); await document.fonts.load('600 34px Caveat').catch(() => {}) }
  if (switcher.id !== at || at !== 'raffinaderi' && !cabin || busy) return
  if (cabin) cabinPapers.drawCabinPaper($('#paperc'), what); else papers.drawPaper($('#paperc'), what)
  under = next
  $('#paperc').setAttribute('aria-label', cabin ? cabinPapers.sayPaper(what) : [what.head, ...what.body ?? []].join('. ')); $('#paper').hidden = false
}
function meter(m) { const e = $('#meter'); e.hidden = !m; e.classList.toggle('bowling', !!m?.bowling); if (!m) return; text($('#metert'), m.text); $('#meterk').style.scale = `${m.k ?? 0} 1`; e.classList.toggle('low', !!m.low) }
function closeNote() { if (!$('#paper').hidden) { $('#paper').hidden = true; if (under) { sfx('page'); paper(under) } return true } if ($('#note').hidden) return false; timers.cancel(noteFor); $('#note').hidden = true; for (const l of queued.splice(0)) line(l); return true }
const queued = []
// (walking: in first person out there, not over the map; atWheel: the car driven, the last one after one has gone in
// somewhere, or null)
let film = false, walking = false, atWheel = null
function clearHud() { hideTodo(); for (const id of ['#artdlg', '#cardlg', '#bookdlg', '#puzzledlg']) if ($(id).open) $(id).close(); timers.clear(); hud(null); $('#line').hidden = $('#note').hidden = $('#shoot').hidden = $('#paper').hidden = $('#meter').hidden = true; for (const id of ['#black', '#flash']) for (const a of $(id).getAnimations()) a.cancel(); $('#black').style.opacity = 0; zoom.drop(); queued.length = 0; under = null }

// ---------- the renderer ----------
let renderer, camera, el, lock, budget = null, swim = null, res = 1, clock = 0, last = 0, naste = null, nasteWorld = null, shot = null, settling = null, frames = 0, busy = false
const keys = createKeys(), zoom = createZoom({ reduce, may: () => !!switcher.place && !switcher.place.frame && !switcher.place.table && !busy && !pc.open && !menuUp() })
const size = () => { const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 'high' ? 2 : 1) * res); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
// the hour, the season and the weather where the player is (climate.js). api.hour: another hour, for pictures
const weather = createWeather(), sky = { tod: 0, night: 0, twilight: 0, sun: null, winterK: 0, weather, snowFall: 0, autumn: 0, spring: 0, rare: null, lapse: null }
const rareNight = createNightEvents()
// (held: what developer mode's menu holds still)
const compiled = new WeakSet()
let skyOf = null, skyClock = null, held = heldOf(DEV ? prefs : null)
function conditions(dt = 0) {
  const { id } = switcher, clock = id === 'home' ? S.clock : null
  // (at home the hour and the season go on, once they go round)
  if (clock) stepHour(S, dt, held)
  // (the same sky as the map's: it goes on from where it was out there, and is handed back)
  // (a new S.clock is the map's word of it)
  if (clock && (skyOf?.id !== id || skyClock !== clock)) { weather.restore(clock.front); rareNight.restore(clock.rare); skyClock = clock }
  if (skyOf?.id !== id || skyOf.set !== S.tod || skyOf.held !== held || skyOf.runs !== !!clock || clock && !held.season && skyOf.season !== seasonOf(clock)) {
    const c = climateOf(id, S.tod, clock, held)
    if (skyOf?.season !== c.season) setSeason(c.season)
    if (skyOf?.weather !== c.weather) weather.setMode(c.weather)
    skyOf = { id, set: S.tod, held, runs: !!clock, ...c }
  }
  const tod = api.hour ?? swim?.tod ?? clock?.tod ?? skyOf.tod
  if (tod !== sky.tod || !sky.sun) { const d = daylight(tod); Object.assign(sky, { tod, night: d.night, twilight: d.twilight, sun: d.dir }) }
  weather.update(dt, tod, skyOf.season, reduce)
  sky.rare = clock ? rareNight(dt, sky.night) : null
  sky.snowFall = clock ? sky.winterK * snowFall(weather.time) : 0
  if (clock) { weather.keep(clock.front ??= {}); rareNight.keep(clock.rare ??= {}) }
  return sky
}
function setSeason(season) {
  autumn.value = sky.autumn = +(season === 'autumn'); spring.value = sky.spring = +(season === 'spring'); sky.winterK = +(season === 'winter')
}

// The house and the map stay loaded while the player goes between the two (keeper.js), where there is room for both.
// keyOf: what each is built from that can't be changed in it; builtFrom: what the ones there are were built from
const ROOM = roomForBoth({ coarse: matchMedia('(pointer: coarse)').matches, memory: navigator.deviceMemory })
const keeper = createKeeper({ may: () => ROOM }), builtFrom = {}
const winterAtHome = () => climateOf('home', S.tod, S.clock, held).season === 'winter'
const keyOf = { home: () => JSON.stringify([winterAtHome(), !!lootOf(S).book, !!lootOf(S).robe]), ute: () => outingKey(S, DEV) }
// where in the house the player stood as they went up to the Tycoon view from there, until they are back inside; null: inside the door
let stoodAt = null
function asStood(p) { if (stoodAt) try { p.back(stoodAt) } catch (err) { console.error(err) } stoodAt = null; return p }
// the kept one as the player comes into it again, or null: it has to be built
async function awake(id) {
  const p = keeper.take(id, builtFrom[id] = keyOf[id]())
  if (!p) return null
  try {
    if (id === 'home') { await p.again({ kind: S.garage.chosen, home: carHome(S), paint: S.garage.paint }); p.setQuality(quality); p.setArt(artNow()); p.refreshScreen(); return asStood(p) }
    if (await p.again({ at: outAt, drive: driving, progress: outward })) return p
  } catch (err) { console.error(err) }
  p.dispose()
  return null
}
// The map built ahead, while the player is at home: a little of each frame, more while the house stands still (the computer, the
// pause menu), and most of it behind a film. ms of each frame (tycoon/main.js UNSEEN). If it fails it is not tried again: it is built as the player goes out
const PACE = { walking: 4, still: 14, film: 30 }
let aheadFailed = false, tendIn = 0
function buildAhead() {
  const { place, ready } = createFrame({ box: $('#view'), S, at: 'hem', dev: DEV, tell: heardOutside, ahead: true })
  keeper.put('ute', place, keyOf.ute())
  ready.catch(err => { console.error(err); aheadFailed = true; if (keeper.peek('ute') === place) keeper.drop('ute') })
}
function tendAhead() {
  if (!ROOM || HELD || aheadFailed || switcher.id !== 'home' || busy) return
  // (the night slept through: another map, with Tycoon on it)
  if (!keeper.fits('ute', keyOf.ute())) keeper.drop('ute')
  if (!keeper.has('ute')) return buildAhead()
  keeper.peek('ute').pace(filming() ? PACE.film : pc.open || still() ? PACE.still : PACE.walking)
}
// (asleep: until the player's eyes open, toHammock)
const settled = p => { if (napping) { p.nap?.(); $('#black').style.opacity = 1 } return p }
const outward = p => text($('#veilt'), `${backTo ? 'Laddar om…' : PLACES.ute.entering} ${Math.round(p * 100)} %`)

const switcher = createPlaceSwitch(PLACES, {
  cover,
  uncover: () => { veil.classList.remove('on'); dropScenes(veil) },
  mapOff() {},
  keep: (p, id, to) => keeper.keep(id, p, builtFrom[id], to),
  async build(id) {
    clearHud()
    // (the place left is gone: nothing here holds on to it either. In the levels only the world the player is in is kept loaded)
    naste = nasteWorld = swim = atlas = steps = null
    if (!keyOf[id]) keeper.clear()
    // (at home the clock has the hour, whatever a level made of it)
    if (id === 'home') { S.tod = null; if (S.missions.naste.done) S.missions.naste.home = true }
    // (and after a swim the bag stands by the door again, for the next one)
    if (id === 'home' && S.missions.simmaren.begun) S.missions.simmaren.out = false
    if (id !== 'ute') nightfall.drop()
    else { lock.want(false); film = walking = false; atWheel = null; await pc.turnOff(); save() }
    if (keyOf[id]) { const p = await awake(id); if (p) return settled(p) }
    // (what was drawn of the house is still good while it is kept)
    if (!keeper.has('home')) forgetDrawn(renderer)
    const made = await PLACES[id].load(), make = async o => settled(putBack(await withSteps(await made(o), id)))
    atlas = PLACES[id].map ? await PLACES[id].map() : null
    const common = { el, keys, lock, zoom, renderer, quality, reduce, winter: id === 'home' && winterAtHome(), progress: t => text($('#veilt'), t), onState: hud, onLine: aside, onSound: (...a) => sfx(...a) }
    if (id === 'karnan') return make({ ...common, play: { record: S.missions.datacenter, save, sound: sfx, leave: leaveBoard, box: $('#boardbox') } })
    if (id === 'home') return asStood(await make({ ...common, skyMaps: skyMaps(), art: artNow(), onCatalog: openCatalog, computer: { draw: (g, w, h) => drawScreen(g, w, h, S), onOpen: sitDown }, bag: { get there() { return allOpen(S) && !S.missions.simmaren.out }, onTake: takeBag }, game: { get there() { return !!S.mails.spel }, onPlay: () => go('karnan') }, book: lootOf(S).book ? { onOpen: openBook } : null, bed: { get may() { return S.missions.naste.done && !S.missions.naste.slept }, onSleep: sleep }, wardrobe: { robe: lootOf(S).robe }, car: { kind: S.garage.chosen, home: carHome(S), paint: S.garage.paint }, onRecall: () => { const away = recall(S); save(); return away }, onFleet: openFleet, onDrive: driveOff, onExit: askLeave }))
    if (id === 'ute') return made({ box: $('#view'), S, kept: backTo?.at, at: outAt, drive: driving, come, dev: DEV, progress: outward, tell: heardOutside })
    if (id === 'emsalo') { S.missions.emsalo.begun = true; save(); return make({ ...common, skyMaps: skyMaps(), car: atWheel ?? S.garage.chosen, paint: S.garage.paint, escape: cabinEscape(), onExit: goHome }) }
    if (id === 'datacenter') return make({ ...common, onExit: goHome, onNote: note })
    if (id === 'simmaren') return make({ ...common, skyMaps: skyMaps(), parkour: await buildSwim(), onExit: leaveSwim })
    // (by day once that first night is over)
    const day = byDay(S)
    S.tod = day ? climateOf('ute').tod : climateOf('raffinaderi').tod
    if (!day) nightAt(S)
    naste = createNaste(S.missions.naste, {
      onStep: save,
    })
    naste.begin(!!backTo); save()
    nasteWorld = null
    return make({ ...common, audio: levelAudio, onSound: null, naste, day, carView, onExit: () => {}, hooks: { from: wayIn, ready: w => nasteWorld = w, line, tractors: () => read(TYCOON_SAVE + (DEV ? '-dev' : ''))?.own?.traktor ?? 0, kneel: on => { $('#shoot').hidden = on || !hasCamera(S.missions.naste) }, camera: on => { $('#shoot').hidden = !on }, photo: (id, dark) => { shot = { id, dark } }, save, paper, meter, films, taken: () => busy || !$('#paper').hidden || !$('#note').hidden || !$('#line').hidden && !!$('#who').textContent, dust: (c, ms, k = .75) => { const f = $('#flash'); f.style.background = c; f.animate([{ opacity: reduce ? k * .5 : k }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out' }).finished.finally(() => { f.style.background = '' }) }, black: k => { $('#black').style.opacity = k }, out: (how, ride, paint) => { naste.leave(); after = true; if (ride) take(S, ride, OIL_OUT, paint); leaveFor('ute', how, ride) } } })
  },
  async prepare(p) {
    if (p.frame) return
    freshBudget(p)
    zoom.reset(); size(); camera.fov = upright(p.fov ?? 60, camera.aspect); camera.updateProjectionMatrix(); walkMatrices(p.scene)
    if (compiled.has(p)) return
    compiled.add(p)
    const hidden = []; p.scene.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; hidden.push(o) } })
    try { await renderer.compileAsync(p.scene, camera) } catch { /* compiled when it is first drawn */ }
    for (const o of hidden) o.frustumCulled = true
  },
  show(p, id) { for (const h of document.querySelectorAll('.hud')) h.dataset.theme = id; $('#shoot').hidden = id !== 'raffinaderi' || !hasCamera(S.missions.naste) },
  hide() { hud(null) },
  mapOn() {},
  // (a few frames drawn behind the veil)
  settle: () => switcher.place?.frame ? null : new Promise(done => { const mine = settling = { n: 4, done }; setTimeout(() => { if (settling === mine) settling = null; done() }, 2500) }),
  failed(err) { console.error(err); text($('#veilt'), ''); $('#fail').hidden = false },
})
// ---------- the way there ----------
// (T: footsteps along the way to what the player follows, as chosen in Dagbok: footsteps.js, in the levels that say how one walks there)
let steps = null
async function withSteps(p, id) {
  if (!p.way) return p
  const { createFootsteps } = await import('./footsteps.js')
  steps = createFootsteps(p, { reduce, goal: me => wayTo(id, S, me, p.way.site) })
  return p
}
function showWay() { if (!steps) return; steps.press(); if (!$('#waytip').hidden) wayKnown() }
// ---------- what is next ----------
// (journal.js nextOf: always at the top left in first person, but not over the map seen from above nor while the player kneels.
// The first time in the refinery it says under it what T does, until T is pressed or for WAY_FOR s)
const WAY_FOR = 30
let todoIn = 0, wayFor = 0
function hideTodo() { $('#todo').hidden = $('#waytip').hidden = true; todoIn = wayFor = 0 }
function wayKnown() { timers.cancel(wayFor); $('#waytip').hidden = true; S.wayTold = true; save() }
function drawTodo() {
  const id = switcher.id, seen = !busy && !switcher.place?.table && (id === 'ute' ? walking && !film : !(id === 'raffinaderi' && nasteWorld?.cult.kneeling))
  const next = seen ? swim?.goal ?? nextOf(S, atlas ? id : null) : null
  $('#todo').hidden = !next
  if (!next) return
  text($('#todot'), next)
  $('#race').hidden = !swim
  if (swim) {
    text($('#raceScore'), swim.score)
    text($('#raceSplit'), swim.comparison)
    text($('#raceReward'), swim.reward)
    $('#raceReward').hidden = !swim.reward || swim.cleared
    $('#raceSplit').dataset.pace = swim.split == null || swim.cleared ? '' : swim.split <= 0 ? 'ahead' : 'behind'
    $('#raceProgress').style.transform = 'scaleX(' + swim.progress + ')'
    $('#raceFlow').style.transform = 'scaleX(' + swim.flow + ')'
    text($('#raceHint'), !swim.at && document.body.classList.contains('touching') ? 'Håll in Hoppa · Strafa: spaken och blicken åt samma håll' : swim.hint)
    $('#raceArrow').hidden = swim.cleared
    $('#raceArrow').style.rotate = swim.bearing + 'rad'
  }
  if (id === 'raffinaderi' && steps && !S.wayTold && $('#waytip').hidden) { $('#waytip').hidden = false; wayFor = timers.after(wayKnown, WAY_FOR * 1000) }
}
$('#waytip').addEventListener('click', e => { e.currentTarget.blur(); showWay() })
const followNow = () => steps ? followed(S, switcher.id, switcher.place.state())?.id ?? null : null
function followThis(id) { follow(S, switcher.id, id); save() }
// ---------- going places ----------
// where the player is on the map (places.js; out there, what the frame said last)
// (outKept: what the frame has to be told to come back to where the player was: resume.js)
let outYou = null, outKept = null
const youAt = () => switcher.id === 'ute' ? outYou?.board === 'main' ? [outYou.x, outYou.z] : null : PLACES[switcher.id]?.at ?? null
// out from home (wherever the car was left: whoever sets out from home has it, on the drive). drive: at its wheel; at: or on foot
// before the house ('grind'), or with the map seen from above first, there ('hem') or still in the house ('inne': drive.js START)
function setOff(at, drive = null) {
  if (busy) return
  recall(S); stoodAt = null
  // (the cult's mail read: the next ones may come, state.js MAILS)
  if (S.mails.gava?.read) S.started = true
  return leaveFor('ute', at, drive)
}
// into the car at home, and off
const driveOff = (kind = S.garage.chosen) => setOff('hem', kind)
// (the mouse is the view's, but at the board game's table, where it is free: p.table)
const takeMouse = () => { const { place } = switcher; lock.want(!place.table); if (place.table) el.focus({ preventScroll: true }) }
async function go(to) {
  if (busy) return
  busy = true; keys.clear()
  const ok = await switcher.enter(to)
  if (ok) { const p = switcher.place; if (p.frame) { lock.want(false); if (!filming()) p.focus() } else if (!filming()) takeMouse() }
  if (ok && !backTo) arrived(to)
  if (ok) switcher.place.start?.()
  backTo = null
  busy = false
  if (napping) { napping = false; $('#black').style.opacity = 0; if (ok) openEyes() }
  if (ok && to === 'ute' && come) await land()
}
// The map is there, and stands still until now: the camera comes down to it, from where the film is if one plays
async function land() {
  come = null
  await intro.met
  switcher.place?.land?.(intro.meet())
  if (!filming()) { switcher.place?.focus(); if (focus.away) freeze() }
}
function sitDown(rect) { keys.clear(); lock.want(false); hud(null); pc.turnOn(rect) }
async function standUp() {
  if (!pc.open) return
  const p = pc.turnOff(); switcher.place?.refreshScreen?.(); switcher.place?.setArt?.(artNow()); lock.want(true); await p; switcher.place?.standUp()
}
// out on the map: before the house (nothing said: seen from above first), outside the hole in the refinery's fence or its main gate..., or at the wheel of a car from home (drive)
let outAt = 'hem', driving = null
function leaveFor(to, at = 'hem', drive = null) { outAt = at; driving = drive; return go(to) }
// (developer mode's teleport and tools: the map seen from above)
function outTheDoor() { S.missions.simmaren.out = false; return leaveFor('ute') }
// home from a level, by car
const goHome = () => { recall(S); return go('home') }
// the way into the refinery ('hal', 'port': drive.js), and whether one comes out of it: that it is done is said once out
let wayIn = 'hal', after = false
// how the camera comes to the map seen from above: 'glide' as the game starts, on from the film's last scene (outing.js); null: it is just there
let come = null
// The eyes open, out of the black
const openEyes = () => $('#black').animate([{ opacity: 1 }, { opacity: .55, offset: .4 }, { opacity: .8, offset: .55 }, { opacity: 0 }], { duration: reduce ? 1 : 4200, easing: 'ease-in-out' })
// The first mission chosen in Tycoon's menu: the player wakes up in the hammock at home, the car on the drive, and its mail comes as they get up (state.js MAILS)
let napping = false
function toHammock() { if (busy) return setTimeout(toHammock, 100); recall(S); save(); stoodAt = null; napping = true; go('home') }
// in the bed at home: the eyes close, and it is the next morning (state.js wake)
async function sleep() {
  if (busy) return
  busy = true; keys.clear(); hud(null)
  const black = $('#black'), shut = black.animate([{ opacity: 0 }, { opacity: .5, offset: .4 }, { opacity: .2, offset: .6 }, { opacity: 1 }], { duration: reduce ? 1 : 3200, easing: 'ease-in-out', fill: 'forwards' })
  await shut.finished
  wake(S); save()
  await wait(1200)
  openEyes()
  shut.cancel(); keys.clear(); busy = false
}
const OVER = 'Välkommen till familjen · Uppdraget är klart'
function arrived(to) {
  if (to === 'ute' && after) {
    if (S.missions.naste.done && !S.missions.naste.told) { S.missions.naste.told = true; save(); timers.after(() => line([OVER, `${overText(S.missions.naste)}.`], 9), 1200) }
    after = false
  }
}

// ---------- the simhall's parkour (parkour.js) ----------
// The bag by the door taken: from now on the way in the car leads to the hall, and its doors are open (drive.js). The player
// stays where they are, and walks out to the car
function takeBag() { S.missions.simmaren.out = true; save() }
async function buildSwim() {
  const { createParkour } = await import('./parkour.js')
  S.tod = climateOf('simmaren').tod
  S.missions.simmaren.begun = true
  swim = createParkour(S.missions.simmaren, save, reduce, record => payRun(S, read(TYCOON_SAVE + (DEV ? '-dev' : '')), record))
  save()
  return swim
}
// up from the board game: by the coffee table at home
async function leaveBoard() { if (busy) return; await go('home'); if (switcher.id === 'home') switcher.place.look(2.7, 2.15, Math.PI, -.55) }
function leaveSwim() {
  const run = swim.keep()
  S.missions.simmaren.run = !swim.cleared && run.checkpoint ? run : null
  save(); leaveFor('ute', 'simhall')
}
// ---------- the cabin on Emsalö (emsalo.js) ----------
// what of its rules the place itself asks for (world/cabin/cabinworld.js)
let won = 0
const cabinEscape = () => ({
  M: S.missions.emsalo, promptAt,
  use(id) {
    const r = use(S.missions.emsalo, id)
    if (!r) return null
    // (kept at once, however this ends: the boat is out on the map, and the car taken home, as the player leaves by sea)
    if (r.leave) { won = payCabin(S, read(TYCOON_SAVE + (DEV ? '-dev' : ''))); S.boat = { ...BOAT_OUT }; recall(S) }
    save()
    if (r.sound) sfx(r.sound)
    if (r.said) aside(['', r.said], 4)
    if (r.paper) paper(r.paper, r.next)
    if (r.dialog) openPuzzle(r.dialog)
    return r
  },
  // the boat puts out: it goes black (secs from now), and then it is out on the map, the player at its motor
  async away(secs) {
    hideTodo()
    await wait((secs - 1.2) * 1000)
    if (switcher.id !== 'emsalo' || busy) return
    const black = $('#black').animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : 1200, easing: 'ease-in', fill: 'forwards' })
    await black.finished.catch(() => {})
    if (switcher.id !== 'emsalo' || busy) return
    save(); await leaveFor('ute', 'bat')
    if (switcher.id === 'ute') line(['', `+${won.toLocaleString('sv')} €`])
  },
})
let puzzles = null
async function openPuzzle(what) {
  keys.clear(); lock.want(false)
  const { createCabinDialogs } = await import('./cabindialogs.js')
  puzzles ??= createCabinDialogs($('#puzzledlg'), { sound: sfx, solved(kind) { save(); sfx(kind === 'las' ? 'locker' : 'doorOpen'); switcher.place?.changed?.(); if (kind === 'piano') aside(['', 'Det knäpper till uppe på loftet.'], 5) } })
  if (switcher.id === 'emsalo' && !busy && !still()) puzzles.open(what, S.missions.emsalo)
}
$('#puzzledlg').addEventListener('close', () => { if (switcher.id === 'emsalo' && !busy) lock.want(true) })
// The film in which night falls (nightfall.js): the map is left behind it, and the refinery loaded, in through the hole
const nightfall = createNightfall({
  reduce, volume: () => level(prefs.vol.master),
  leave() { hold(); wayIn = 'hal'; go('raffinaderi') },
  over(esc) { release(); filmOver(esc) },
})
// a film with a place loaded behind it is over: the mouse is the game's, once the Esc that ended it is up (and once the place is there: go)
function filmOver(esc) {
  last = tick = performance.now()
  if (esc) lock?.escHeld(esc)
  if (busy || pc.open || menuUp() || !switcher.place) return
  if (switcher.place.frame) switcher.place.focus(); else takeMouse()
}
// The refinery's films (films.js), over the place the player is in, which stands still meanwhile
const films = createFilms({
  reduce, volume: () => level(prefs.vol.master),
  stop() { lock.want(false); hold() },
  // (seen from the red book, one is back at it: the mouse stays free)
  go(esc) { if (redBook?.playing) { release(); return } if (esc) lock.escHeld(esc); goOn() },
})
// a film over everything: the intro, or one of those
const filming = () => intro.on || nightfall.on || films.on
// what the frame out there tells (outside.js)
function heardOutside(m) {
  // The initial walk state can arrive while the frame is still loading.
  if (m.walking !== undefined) { walking = m.walking; atWheel = m.car }
  if (switcher.id !== 'ute') return
  if (m.pause) { outYou = m.you ?? null; outKept = m.kept ?? null; return m.freed ? mouseFreed(openPause) : openPause(m.tab) }
  if (m.fps !== undefined) return text(fpsBox, `${m.fps} fps`)
  // (kept at once: it never plays again, however this ends)
  if (m.film === 'fade') { film = S.missions.naste.nightfall = true; save(); nightfall.fade() }
  if (m.film === 'play') { for (const k in m.cars) place(S, k, m.cars[k]); nightfall.play() }
  // (one of Näste's has come all the way to Tjusterby: the player's now)
  if (m.arrived) { const fresh = arrive(S, m.arrived); save(); if (fresh) line(['', `Nu är ${CAR_NAMES[m.arrived]} din. Byt fordon i garaget.`]) }
  // (one bought in Tycoon: in the garage's catalogue)
  if (m.bought && give(S, m.bought)) { save(); line(['', `Nu är ${CAR_NAMES[m.bought]} din. Byt fordon i garaget.`]) }
  if (m.boat) S.boat = readBoat(m.boat) ?? S.boat
  // (the clipboard in the garage out there)
  if (m.fleet && !busy && !still() && !dialogUp()) { switcher.place.hands(true); openFleet(); return }
  if (m.clock) { S.clock = readClock(m.clock) ?? S.clock }
  // (Tycoon's menu asks for the first mission: tycoon/game.js nasteDue)
  if (m.offered && !S.missions.naste.offered) { S.missions.naste.offered = true; save() }
  if (m.tod !== undefined) S.tod = m.tod
  if (m.seen && !S.missions.naste.seen) { S.missions.naste.seen = true; save() }
  if (m.mission) return toHammock()
  // (played again from an ending: a new game)
  if (m.again) return startOver()
  if (m.seen && !S.missions.naste.nightfall && !S.missions.naste.done) nightfall.ready()
  // (asked for while the veil is still going up, it is done after)
  if (m.go) { if (pause.open) resume(); for (const k in m.cars) place(S, k, m.cars[k]); save(); wayIn = m.by ?? 'hal'; if (m.by !== 'inne') stoodAt = null; const off = () => { if (busy) setTimeout(off, 100); else go(m.go) }; off() }
}
// (by touch: a key's name is not shown, the words themselves are pressed. touch.css)
$('#shoot').addEventListener('click', () => shoot())
const shoot = () => { if (switcher.id === 'raffinaderi' && !busy) nasteWorld?.shoot() }
$('#again').addEventListener('click', () => { skipOnce(sessionStorage); location.reload() })
$('#prompt').addEventListener('click', e => { e.currentTarget.blur(); const p = switcher.place; if (e.currentTarget.classList.contains('ride')) p?.getInOut?.(); else p?.interact() })
for (const id of ['#note', '#paper']) $(id).addEventListener('click', closeNote)

// The art catalogue by the bed at home (world/home/homeart.js): one painting over the bed, and any of the smaller pictures
// over the desk. Pictures only, in the pause menu's look (story.css); Esc closes it, as the browser does any dialog
function openCatalog() {
  keys.clear(); lock.want(false)
  const dlg = $('#artdlg'), base = import.meta.env.BASE_URL
  // (its pictures are fetched the first time it is opened)
  if (!$('#artbed').childElementCount) {
    const row = (type, name) => p => `<label style="--a:${p.aspect.toFixed(3)}"><input type="${type}" name="${name}" value="${p.id}"><img src="${base}${p.small}" alt="${p.title}"></label>`
    $('#artbed').innerHTML = PAINTINGS.map(row('radio', 'artbed')).join('')
    $('#artsmall').innerHTML = PRINTS.map(row('checkbox', 'artsmall')).join('')
  }
  const art = artNow()
  for (const i of dlg.querySelectorAll('input')) i.checked = i.type === 'radio' ? i.value === art.bed : art.prints.includes(i.value)
  if (!dlg.open) dlg.showModal()
}
$('#artdlg').addEventListener('change', e => {
  const { type, value } = e.target, art = type === 'radio' ? homeArt({ ...artNow(), bed: value }) : togglePrint(artNow(), value)
  saveArt(art)
  switcher.place?.setArt?.(art)
})
// The vehicles on the clipboard in the garage (cars.js): the one chosen stands on the drive. In the same look, pictures only;
// one the player has yet to bring home is dark. The pictures: scripts/garageart.js
function openFleet() {
  keys.clear(); lock.want(false)
  const dlg = $('#cardlg')
  $('#carpick').innerHTML = CARS.map(k => `<label class="${has(S, k) ? '' : 'none'}" style="--a:1.5"><input type="radio" name="car" value="${k}"${has(S, k) ? '' : ' disabled'}${k === S.garage.chosen ? ' checked' : ''}><img src="${import.meta.env.BASE_URL}garage/${k}.webp" alt="${has(S, k) ? CAR_NAMES[k] : 'Saknas'}"></label>`).join('')
  if (!dlg.open) dlg.showModal()
}
$('#cardlg').addEventListener('change', e => {
  if (!choose(S, e.target.value)) return
  atWheel = null; save(); switcher.place?.setCar?.(S.garage.chosen, S.garage.paint)
})
for (const id of ['#artdlg', '#cardlg']) {
  $(id).addEventListener('close', () => {
    if (switcher.id === 'home' && !pc.open && !busy) lock.want(true)
    else if (switcher.id === 'ute' && !busy && !frozen) { switcher.place.focus(); switcher.place.hands(false, escAt) }
  })
  $(id).addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close() })
}

// The red book on the desk at home (redbook.js), whose pages play the films again
let redBook = null
async function openBook() {
  keys.clear(); lock.want(false)
  const { createRedBook } = await import('./redbook.js')
  redBook ??= createRedBook($('#bookdlg'), { films, sound: sfx, closed() { if (switcher.id === 'home' && !pc.open && !busy) lock.want(true) } })
  // (fetched the first time: the player may have paused or left meanwhile)
  if (switcher.id === 'home' && !busy && !pc.open && !still()) redBook.open()
}

// ---------- the frame rate ----------
// in the corner unless the settings say no, but not in the films or the pause menu (story.css hides it there); out on
// the map the frame tells it its own
const fps = createFps(), fpsBox = $('#fps')
let fpsLook = ''
function countFrame(now, p) {
  const out = p?.frame, tab = pc.open ? pc.tab : ''
  const look = prefs.storyFps === 'off' || !p || busy || out && film || switcher.id === 'raffinaderi' && nasteWorld?.cult.kneeling ? 'off' : tab && tab !== 'map' ? 'over ink' : tab ? 'over' : 'on'
  if (look !== fpsLook) { fpsLook = look; fpsBox.hidden = look === 'off'; fpsBox.className = `fps ${look}`; if (busy) fpsBox.textContent = '' }
  if (look === 'off' || out || still()) { fps.reset(); return }
  const v = fps.frame(now)
  if (v !== null) text(fpsBox, `${v} fps`)
}

// ---------- a frame ----------
const vanSound = createVanSound(engineAudio)
// a place's frame budget, from the start: all of the resolution, and whether it may be lowered (the caller sets the size)
function freshBudget(p) { budget = createBudget({ steps: stepsFor(RES_STEPS, prefs.dynamicRes) }); res = 1; p.setBudget?.(budget.settings) }
function frame(now) {
  requestAnimationFrame(frame)
  const t0 = performance.now(), gone = Math.max(0, Math.min(1, (now - last) / 1000)), dt = Math.min(.1, gone); last = now
  const p = switcher.place
  countFrame(now, p)
  vanSound.update(p?.motor ?? null)
  // (the place built behind a film waits for it to end, once its first frames are drawn)
  if ((intro.on || nightfall.on) && !settling) return
  // (behind the computer's window there is nothing to see: the room waits)
  if (!p || p.frame || pc.open || api.paused || still()) return
  clock += dt
  // (the camera drawn in, and out again: the place puts it to use)
  zoom.step(dt)
  camera.fov = zoom.lens(upright(p.fov ?? 60, camera.aspect), p.zoomed)
  p.update(clock, dt, camera, conditions(dt))
  steps?.update(dt, renderer.toneMappingExposure)
  // (api.noRender: scripts/look.js waiting, the place updating without being drawn)
  if (!api.noRender) { walkMatrices(p.scene); renderer.render(p.scene, p.renderCamera ?? camera); frames++ }
  if (shot) { photo(shot.id, shot.dark); shot = null }
  if (settling && --settling.n <= 0) { settling.done(); settling = null }
  if (!HELD && budget.frame(gone * 1000, performance.now() - t0)) { const b = budget.settings; if (b.res !== res) { res = b.res; size() } p.setBudget?.(b) }
}
// the picture just drawn, small, for the article (id: null for one not worth keeping)
function photo(id, dark = false) {
  if (switcher.place?.playSound) switcher.place.playSound('shutter')
  else sfx('shutter')
  // (down in the dark the flash is in the place itself)
  if (!reduce && !dark) $('#flash').animate([{ opacity: .85 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' })
  if (!id) return
  const c = document.createElement('canvas'), w = c.width = 384, h = c.height = 256, W = el.width, H = el.height, k = Math.min(W / w, H / h)
  c.getContext('2d').drawImage(el, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k, 0, 0, w, h)
  S.missions.naste.photos[id] = c.toDataURL('image/jpeg', .72); save()
}

// the post, and the sound of where one is
let tick = performance.now()
setInterval(() => {
  const now = performance.now(), dt = Math.min(1, (now - tick) / 1000); tick = now
  const p = switcher.place
  showSpeed(p?.speedo ?? null)
  touch.mode(touchMode(), !!steps)
  if ((tendIn -= dt) <= 0) { tendIn = .5; tendAhead() }
  if (focus.away) freeze()
  else if (atWheel === CAR && !S.carTold) tellCar()
  if (!p || still() || filming()) return
  timers.step(dt * 1000)
  if ((todoIn -= dt) <= 0) { todoIn = swim ? .1 : .4; drawTodo() }
  if (switcher.id === 'home' && !document.hidden) {
    const came = tickStory(S, dt, ['bed', 'hammock'].includes(switcher.place.state().sitting))
    if (came.length) { save(); pc.arrived(); switcher.place.refreshScreen?.(); sfx('mail') }
  }
  if (pc.open || p.frame) return
  lookRound()
  const scape = p.hear?.(camera.position, sky)
  if (scape) ambient({ night: sky.night, winter: sky.winterK, scape, trains: false }, dt)
  else silenceAmbient()
}, 100)
setInterval(save, 5000)
document.addEventListener('visibilitychange', () => { tick = last = performance.now(); if (document.hidden) { keys.clear(); save() } })

// ---------- the levels' own maps ----------
// (atlas: the map of the level one is in: places.js map; what has been visited of it is on it, and kept in the save)
let atlas = null
const levelMap = createLevelMap({ onYou: () => resume(), reduce })
function lookRound() { const at = atlas?.where(switcher.place.state()); if (at && visit(S.maps, switcher.id, at.id)) save() }
// at: the id of an activity to open it at
function showMap(box, at) {
  levelMap.hide()
  if (!atlas) return pc.pauseMap(box)
  if (!box) return
  lookRound()
  const look = S.maps.looks, id = switcher.id
  if (atlas.lies) { S.maps.looks++; save() }
  const marks = activitiesOf(id, S)
  levelMap.show(box, floor => atlas.sheet({ marks, seen: S.maps.seen[id] ?? [], st: switcher.place.state(), look, floor }), marks.find(m => m.id === at), marks)
}

// ---------- the pause menu ----------
const pause = $('#pause')
// the art catalogue or the red book is open; the house goes on behind it
const dialogUp = () => $('#artdlg').open || $('#cardlg').open || $('#bookdlg').open || $('#puzzledlg').open
// the pause menu, the question at the edge of the garden or the car's keys are up; the game stands still, behind one of them or because the player is away
const menuUp = () => pause.open || leave.open || carBox.open, still = () => menuUp() || frozen || films.on
let frozenEffects = [], resizePending = false, pausedAt = -1e9
// Esc held since (0: not): the frame out on the map must not take the mouse before it is up, and never saw it go down
let escAt = 0
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.repeat) escAt = Date.now() }, true)
document.addEventListener('keyup', e => { if (e.key === 'Escape') { escAt = 0; switcher.place?.escUp?.() } }, true)
// tab: what it opens at, 'map' or 'journal'
function openPause(tab = 'map') {
  const { place } = switcher
  if (!place || busy || still() || filming() || pc.open || dialogUp() || veil.classList.contains('on')) return
  if (!place.frame) lock.want(false)
  hold()
  pausedAt = performance.now()
  // (no Tycoon view in the night after the first mission: state.js mustSleep)
  menu.show(switcher.id, mustSleep(S) ? null : switcher.id === 'home' || switcher.id === 'ute' && walking ? 'above' : switcher.id === 'ute' ? 'below' : null, tab)
}
// the scene, its sounds and its effects stop (the frame loop and the timers look at still()), and go on
function hold() {
  keys.clear(); zoom.drop(); switcher.place.drop?.()
  if (switcher.place.frame) switcher.place.rest(true)
  pauseAudio(true)
  // Let the loading veil finish fading even if Esc arrives on the first playable frame.
  frozenEffects = [$('#black'), $('#flash')].flatMap(el => el.getAnimations()).filter(a => a.playState === 'running')
  for (const effect of frozenEffects) effect.pause()
}
function release() {
  for (const effect of frozenEffects) effect.play()
  frozenEffects = []
  if (resizePending) { size(); resizePending = false }
  last = tick = performance.now()
  pauseAudio(false)
}
function resume() { menu.close(); goOn() }
function goOn() {
  setVolume({ master: level(prefs.vol.master) })
  release()
  const p = switcher.place
  if (p.frame) { p.focus(); p.rest(false, escAt) }
  else { el.focus(); takeMouse() }
}
// Off the edge of the garden at home: whether to leave the house. Yes: on foot before it out on the map, the car on the drive; no: the player stands where they were
const leave = createLeave($('#leave'), { escaping: () => lock.escaping, answer(yes) { goOn(); if (yes) setOff('grind') } })
function askLeave() {
  if (busy || still() || veil.classList.contains('on')) return
  lock.want(false)
  hold()
  leave.ask()
}
// The first time at the wheel of the player's own car out on the map: what its keys do, once there is nothing in the way of it
// (?nobudget: not in scripts and measurements)
const carBox = createCarBox($('#carbox'), { closed: goOn })
function tellCar() {
  if (HELD || switcher.id !== 'ute' || busy || film || still() || filming() || veil.classList.contains('on')) return
  S.carTold = true; save()
  hold()
  carBox.show(atWheel)
}
// The player looks at another window or tab (focus.js): everything stands still under a blur until they are back. What is
// being loaded goes on, and is frozen once it is there (the timer above asks again); the pause menu stands still already.
// (?nobudget: scripts and measurements, in windows nobody has clicked)
let frozen = false
function freeze() {
  if (frozen || HELD || !switcher.place || busy || filming() || menuUp() || veil.classList.contains('on')) return
  frozen = true
  hold(); frost(true)
}
function thaw() {
  if (!frozen) return
  frozen = false
  frost(false); release()
  const p = switcher.place
  if (p?.frame) { p.rest(false); if ($('#cardlg').open) p.hands(true); else p.focus() }
  // (going away freed the mouse. A browser that wants a click for it gets one on the view: mouselock.js)
  else if (lock.wanted) lock.want(true)
}
focus.on(away => away ? freeze() : thaw())
// The mouse let go by the browser: the player's Esc, or the window left, which is told a moment before or after it
function mouseFreed(esc) {
  const times = focus.times
  focus.check()
  if (focus.away) return
  setTimeout(() => { focus.check(); if (!focus.away && focus.times === times) esc() }, 100)
}
// ---------- the keys ----------
const typing = e => keyTyping(e, document.activeElement, !!document.activeElement?.matches?.(':focus-visible'))
addEventListener('keydown', e => {
  const p = switcher.place
  if (!p || p.frame || pc.open || busy || menuUp() || dialogUp()) return
  // (at the board game's table the keys are its own, but for those of the pause menu)
  if (p.press?.(e)) { e.preventDefault(); return }
  if (swim && !typing(e) && !e.metaKey && !e.altKey) {
    if (e.code === 'ControlLeft' || e.code === 'ControlRight') keys.control = true
    if (e.code === 'Space' && (!e.ctrlKey || keys.control)) {
      if (!e.repeat) swim.tap()
      if (e.ctrlKey) { keys.legs({ code: 'Space' }); e.preventDefault(); return }
    }
  }
  if (swim && e.code === 'KeyR' && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    if (!e.repeat) swim.restart()
    return
  }
  if (e.code === 'KeyP' && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (!e.repeat) shoot(); return }
  if (e.code === 'KeyE' && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (!e.repeat && !closeNote()) p.interact(); return }
  if (e.code === 'KeyX' && p.quitGame && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (!e.repeat) p.quitGame(); return }
  // (into a car, van or bicycle, as E; out of it only F)
  if (e.code === 'KeyF' && p.getInOut && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (!e.repeat) p.getInOut(); return }
  // (in a van: seen from inside or outside, as the player's own car)
  if (e.code === 'KeyC' && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey && p.motor) { e.preventDefault(); if (!e.repeat) p.toggleView(); return }
  if (e.code === 'KeyB' && p.recover && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (!e.repeat) p.recover(); return }
  if (e.code === 'KeyT' && steps && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (!e.repeat) showWay(); return }
  if (e.code === 'KeyZ' && switcher.id === 'raffinaderi' && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) { zoom.hold(true); return }
  if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat && !lock.escaping) openPause(); return }
  if (menuKey(e) && !typing(e)) { e.preventDefault(); if (!e.repeat && !(swim && menuKey(e) === 'map')) openPause(menuKey(e)); return }
  if (keys.legs(e, typing(e)) || keys.down(e, typing(e))) e.preventDefault()
})
addEventListener('keyup', e => { if (e.code === 'KeyZ') zoom.hold(false); if (e.code === 'KeyE') switcher.place?.letGo?.(); keys.up(e) })
addEventListener('blur', () => keys.clear())
// (the view isn't turned blind behind the veil, nor by the jump some browsers tell of as the mouse is captured)
let caughtAt = -1e9
// Browsers can consume Esc to release pointer lock without sending a keydown.
document.addEventListener('pointerlockchange', () => {
  caughtAt = performance.now()
  if (lock.wanted && !lock.locked && !busy && !pc.open && !menuUp()) mouseFreed(() => { if (lock.wanted && !lock.locked) openPause() })
})
for (const type of ['mousemove', 'pointermove']) addEventListener(type, e => { if (e.target === el && (busy || performance.now() - caughtAt < 150)) e.stopImmediatePropagation() }, true)
addEventListener('contextmenu', e => { if (e.target === el) e.preventDefault() })

// by touch (touch.js): what there is to steer just now, if anything. Out on the map the frame has its own
const touch = createTouch({ view: () => el })
function touchMode() {
  const p = switcher.place
  if (p?.table && !busy && !still() && !veil.classList.contains('on')) return 'above'
  if (!p || p.frame || busy || pc.open || still() || filming() || dialogUp() || veil.classList.contains('on')) return null
  if (!$('#prompt').hidden && $('#prompt').classList.contains('ride')) return p.motor ? 'van' : 'ride'
  return swim ? 'parkour' : switcher.id === 'raffinaderi' ? 'camera' : 'walk'
}

// ---------- the start ----------
const pc = createComputer($('#pc'), { story: () => S, open: () => DEV ? REGIONS.map(r => r.id) : openOf(S), issues: () => editions(read(TYCOON_SAVE + (DEV ? '-dev' : ''))), leave: standUp, you: youAt, changed: save, sfx, reduce })
const menu = createPause(pause, {
  skin: () => wornIn(read(TYCOON_SAVE + (DEV ? '-dev' : ''))),
  showMap, journal: () => swim ? [{ title: MISSIONS.simmaren.title, items: [{ text: swim.goal }] }] : journalOf(S, atlas ? switcher.id : null, atlas?.where(switcher.place.state())?.id), followed: followNow, follow: followThis, resume, // (the frame's Esc handed on to this page: not a second one)
  escaping: () => lock.escaping || switcher.place?.frame && performance.now() - pausedAt < 300,
  settings: () => ({ quality, renderer: noGpu ? 'webgl' : engine, dynamicRes: prefs.dynamicRes ? 'on' : 'off', storyFps: prefs.storyFps, autoFollow: prefs.autoFollow ? 'on' : 'off', clouds: prefs.clouds ? 'on' : 'off', dev: DEV ? 'on' : 'off', debug: prefs.debug ? 'on' : 'off', stress: String(prefs.debugStress ?? 1), ...Object.fromEntries(Object.entries(held).map(([k, v]) => [`hold-${k}`, v ?? ''])), noGpu, master: prefs.vol.master, restart: quality !== initialQuality || engine !== initialRenderer }),
  change(name, value) {
    if (name === 'dev') { switchDev(value === 'on'); return true }
    const next = read(PREFS) ?? {}
    if (name === 'master') prefs.vol = next.vol = { master: value }
    // (whether Tycoon's camera goes to what happens: the frame hears of it from the storage)
    else if (name === 'autoFollow') prefs.autoFollow = next.autoFollow = value === 'on'
    // (the map in its frame hears of it from the storage too)
    else if (name === 'clouds') fairClouds.on = prefs.clouds = next.clouds = value === 'on'
    else if (name === 'dynamicRes') {
      prefs.dynamicRes = next.dynamicRes = value === 'on'
      if (!switcher.place.frame) { freshBudget(switcher.place); resizePending = true }
    }
    else if (name === 'debug') prefs.debug = next.debug = value === 'on'
    // (the map in its frame hears of it from the storage)
    else if (name.startsWith('hold-')) { prefs.hold = next.hold = { ...prefs.hold, [name.slice(5)]: value }; held = heldOf(prefs) }
    else if (name === 'stress') prefs.debugStress = next.debugStress = +value
    else {
      next[name] = value
      if (name === 'quality') { quality = value; switcher.place.setQuality?.(value); resizePending = true }
      else if (name === 'storyFps') prefs.storyFps = value
      else engine = value
    }
    try { localStorage.setItem(PREFS, JSON.stringify(next)); return true } catch { return false }
  },
  // (from home it is out on the map, and back into first person from there where the player stood in the house)
  above: () => { if (switcher.id !== 'home') return switcher.place?.above?.(); const at = switcher.place.keep(), off = setOff('inne'); stoodAt = at; return off },
  below: () => switcher.place?.back?.(),
  dev: DEV && {
    teleports: TELEPORTS, tools: TOOLS, climateRows: CLIMATE_ROWS, storyTools: STORY_TOOLS, mapTools: MAP_TOOLS, trafficTools: TRAFFIC_TOOLS,
    go: id => id === 'ute' ? outTheDoor() : go(id),
    does: () => !S.missions.naste.slept,
    do() { skipNaste(S); save(); skipOnce(sessionStorage); location.reload() },
    // (the map's own: out there first, if need be)
    async use(id) { if (switcher.id !== 'ute') await outTheDoor(); switcher.place?.tool?.(id) },
    async open({ href, built }) {
      const url = built && !import.meta.env.DEV ? built : href
      try { if (built && !(await fetch(url, { cache: 'no-store' })).ok) return false } catch { return false }
      save(); location.href = url
      return true
    },
  },
  reload() {
    save(); skipOnce(sessionStorage); stayHere()
    const url = new URL(location.href)
    if (engine === 'webgpu') url.searchParams.delete('webgl')
    location.replace(url.href)
  },
  newGame: { open: () => allOpen(S), start: startOver },
  reset() {
    resetting = true
    // (Tycoon saves as its frame goes, so that first)
    if (switcher.place?.frame) switcher.place.dispose()
    keeper.clear()
    eraseAll(localStorage, sessionStorage)
    // (as if opened for the first time: the film, and out of developer mode)
    location.replace(location.pathname)
  },
})
// A new game, for whoever wants another ending: the story and Tycoon from their start, with all of it open (state.js newGamePlus)
function startOver() {
  resetting = true
  if (switcher.place?.frame) switcher.place.dispose()
  keeper.clear()
  newTycoon(localStorage, TYCOON_SAVE + (DEV ? '-dev' : ''))
  try { localStorage.setItem(KEY, JSON.stringify(newGamePlus(S))) } catch { /* private mode, or full */ }
  skipOnce(sessionStorage); location.reload()
}
// the next load goes on from here
function stayHere() {
  const p = switcher.place
  keepPlace(sessionStorage, { place: switcher.id, tod: S.tod, cars: S.cars, at: p.frame ? outKept : p.keep?.() ?? null })
}
// developer mode is ?dev in the address, with saves of its own: the page is loaded again into the other ones
function switchDev(on) {
  save(); skipOnce(sessionStorage); stayHere()
  location.replace(location.pathname + devQuery(location.search, on))
}
// (hour: a time of day to hold instead of the story's, for pictures: scripts/look.js)
const api = { S, pc, switcher, keys, sky, THREE, hour: null, setSeason, setWeather: mode => weather.setMode(mode), paused: false, noRender: false, go, keeper, buildAhead, driveOff, sitDown, get camera() { return camera }, get renderer() { return renderer }, get frames() { return frames }, get naste() { return naste }, get swim() { return swim }, get steps() { return steps }, get budget() { return budget } }
async function boot() {
  try {
    const made = await createWorldRenderer({ antialias: quality === 'high', forceWebGL: initialRenderer === 'webgl' })
    renderer = made.renderer
    if (initialRenderer === 'webgpu') noGpu = made.backend !== 'webgpu'
    // (on WebGL 2 by choice: asked, so the menu doesn't offer what isn't there)
    else Promise.resolve(navigator.gpu?.requestAdapter()).catch(() => null).then(a => { noGpu = !a })
  } catch (err) { console.error(err); $('#fail').hidden = false; return }
  renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05
  el = renderer.domElement; el.tabIndex = 0; el.setAttribute('aria-label', 'Spelet i första person'); $('#view').append(el)
  camera = new THREE.PerspectiveCamera(66, 1, .06, 9000)
  lock = createMouseLock(el)
  addEventListener('resize', () => { if (still()) resizePending = true; else size() }); size()
  last = performance.now(); requestAnimationFrame(frame)
  if (DEV || import.meta.env.DEV) window.__story = api
  // (a mission left half way is taken up again from the computer)
  // (the texts drawn on the computer's screen wait for their letters)
  let at = backTo ? backTo.place : DEV && Object.hasOwn(PLACES, params.get('place')) ? params.get('place') : 'ute'
  if (at === 'ute' && !backTo) {
    const from = startsAt(S)
    if (from === 'ute') come = 'glide'; else if (from === 'hal') { outAt = 'hal'; place(S, S.garage.chosen, HOLE_PARKED) } else at = 'home'
  }
  await Promise.all([go(at), document.fonts.load('600 20px Rubik').catch(() => {})])
  switcher.place?.refreshScreen?.()
}
intro.over.then(() => filmOver(intro.escAt))
boot()
