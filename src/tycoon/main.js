import { debugOn, debugLines, debugFleet, HELD, stressOf } from '../devtools/debug.js'
import { junctionEditor, MAP_EDITS } from '../devtools/junctionedit.js'
import { lessTaken } from '../world/taken.js'
import TAKEN from '../world/taken.json'
import { mapCheck } from '../devtools/mapcheck.js'
import { PINNED, heldOf, readClock, worldClimate } from '../climate.js'
import { PREFS, prefsOf } from '../prefs.js'
import { fairClouds } from '../world/cloudswitch.js'
import { createBreather } from '../world/slices.js'
import { MENU_AT, REST, RISE, RISE_MENU_AT, SHAPE, TAKEOVER, glideAt, lensAt, riseAt } from '../world/glide.js'
import { keyTyping, menuKey } from '../world/keys.js'
import { createTouch } from '../touch.js'
import '../touch.css'
import { sightOf } from '../world/sights.js'
import '@fontsource/rubik/latin-400.css'
import '@fontsource/rubik/latin-500.css'
import '@fontsource/rubik/latin-600.css'
import '@fontsource/rubik/latin-700.css'
import '@fontsource/rubik/latin-800.css'
import '@fontsource/rubik/latin-500-italic.css'
import '@fontsource/alfa-slab-one/latin-400.css'
import '../entry.css'
import '../placethemes.css'
import './bladet.css'
import './style.css'
import {
  BUILD, PROJECTS, POLITICIANS, fresh, restore, donate, startMoney, nasteDue, DONATION, collect, tick, buy, project, bribe, canBribe, dinner,
  buildCost, dcInfl, projInfl, kuvertCost, kuvertGain, dinnerCost, unlocked, stopped, canBuy, unitRate, rate, incomeFactor,
  visibleProjects, nextStep, FIRST_EARNED, canProject, lobbyRate, councilOn, blocked, moodFx, MOOD_DINNER,
  COUNCIL, moodAvg, yesCount, votesYes, projSrc, adCost, canAd, advertise, exposeDue, SUSP_DIG, SUSP_CLOSE, SUSP_AD,
  MOOD_YES, EXPOSE_MOOD, devFill, EXPOSE_JAIL, flooded, krepBuilt, gupiOnAir,
  contractStep, acceptOffer, declineOffer, contractsOpen, busyTrains, OFFER_TIME, CONTRACT_ANG, allMul, digShort, haulShort, jokeritStep, laxfest, laxFestDue, LAX_FEST, LAX_MOOD, cruise, cruiseOpen, cruiseReady, cruiseCost, villeOpen, villeCost, villeGain, sendVille, villeStep, VILLE_TRIP, villeCrash, VILLE_CRASH_INFL, CRUISE_MOOD, benkkuStep, gravelStep, acceptGravel, declineGravel, gravelOpen, haxRisky, GRAVEL_OFFER, GRAVEL_TRIP, HAX_TRIP, gravelTrip, HAX_BREAK, dumpState, DUMP_SHIFT, stromOn, stromRate, toggleStrom, STROM_UPKEEP, STROM_INFL, SPEED,
  lovisaOpen, lovisaRise, lfest, lfestCost, LFEST_ANG, albertStep, rioting, RIOT, ALBERT_T, klagStep, cleanUp, ignoreKlag, klagOpen, KLAG_OFFER, KLAG_CALM, KLAG_ANG,
  schaktOpen, sopStep, acceptSop, declineSop, sopOpen, SOP_OFFER, SOP_TRIP, SOP_ANG, SOP_MIN, protestStep, villageCauses, talk, VILLAGES, NICE, nice, niceCost, niceOn, canNice,
} from './game.js'
import { angriest, canTalk, roadFactor, WATCH } from './villages.js'
import { freightShown } from './caps.js'
import { thing, things, move, movable } from './placed.js'
import { createPlaceMode } from './placemode.js'
import { speedo } from './speedo.js'
import { createExtras } from './extraspanel.js'
import { drivetrain } from '../world/m5drive.js'
import { OWN } from '../world/home/homelayout.js'
import { ICONS } from './icons.js'
import { SECRET_FILM, addEnding, allEndings, readEndings } from './endings.js'
import { freshPaper, note, publish } from './paper.js'
import { TYCOON_SAVE, face, paperPage } from './bladet.js'
import { eur, nf0, nf1 } from './euro.js'
import { darkness } from '../story/regions.js'
import { storyTimers } from '../story/timers.js'
import { sfx, ambient, pauseAudio, setVolume, bedLevels, engineAudio, preloadCrashAudio } from '../audio/sound.js'
import { BOAT } from '../world/boatride.js'
import { createEngineSound } from '../audio/enginesound.js'
import { radio, radioNews, radioListener, radioPoor, stationName, setStation } from '../audio/radio.js'
import { createLoadState, isMapLoading } from './loader.js'
import { showScenes, dropScenes } from '../entry.js'

const $ = s => document.querySelector(s)
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
// developer mode: endless resources (devFill), saved apart from the real game, which it leaves alone. On with ?dev in the
// URL, which the pause menu's Utvecklarläge adds and removes (story/main.js)
const DEV = new URLSearchParams(location.search).has('dev')
// The map is a part of the game's page (index.html): it runs there in a frame (?story=ute, src/story/outing.js) while the
// player is out. By itself (OUT false) only for tools: ?dev, ?bench and ?nobudget (map.html's head)
const OUT = new URLSearchParams(location.search).get('story') === 'ute'
// how the camera comes to the map (world/glide.js): 'glide', as the game starts, or 'rise', out of the refinery when the first mission is done; null: it is there.
// Until the story's page says so (land) everything stands still at the first picture of it, with the panel away
let arriving = OUT ? new URLSearchParams(location.search).get('come') : null
// (the hour, the season and the weather go round by themselves, from where the story's clock is)
const CLOCK = OUT ? (([tod, year]) => readClock({ tod: +tod, year: +year }))((new URLSearchParams(location.search).get('clock') ?? 'x').split(',')) : null
// (the regions of the map that are open, story/regions.js: the rest is black. null: nothing is, as in developer mode)
const OPEN = OUT ? window.frameElement?.dataset.open?.split(',') ?? null : null
let outside = null, outing = null, outsideLocked = false
// (built while the player is still at home, story/outing.js: it stands still from the start, and is built in the time the
// page gives it of each frame, ms)
const AHEAD = OUT && new URLSearchParams(location.search).has('ahead')
let pace = 4
const SAVE = TYCOON_SAVE + (DEV ? '-dev' : '')
const JED_PAGE = new URLSearchParams(location.search).get('korsningar')
// (the map check's page, src/devtools/mapcheck.js: the map as it is, none of the player's roads on it, on a clear summer's day)
const CHECK_PAGE = DEV && new URLSearchParams(location.search).has('karta')
// what developer mode's menu holds still of the hour, the season and the weather (climate.js), at once when it is changed there
const heldNow = () => heldOf(DEV ? prefs : null)
function holdClimate() { const c = worldClimate(CLOCK, heldNow()); world?.setTime(c.time); world?.setSeason(c.season); world?.setWeather(c.weather) }
const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)) } catch { return null } }
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)) } catch { /* private mode */ } }
// the endings reached over all games (src/tycoon/endings.js), kept when a new game replaces the save
const ENDS = SAVE + '-endings'
let endings = (() => { try { return readEndings(JSON.parse(localStorage.getItem(ENDS))) } catch { return [] } })()
function keepEnding() {
  endings = addEnding(endings, S)
  try { localStorage.setItem(ENDS, JSON.stringify(endings)) } catch { /* private mode */ }
}
const newGame = () => Object.assign(fresh(), { paper: freshPaper() })
let S = restore(newGame(), load())
// which board is on show, and the train home from Lovisa's map, once Östbanan goes there (by car one drives back)
let onMain = true
function travelButton() { $('#travel').hidden = onMain || !lovisaOpen(S) }
// A restart replaces S. Ignore callbacks scheduled by a previous game.
function inGame(fn) {
  const game = S
  return (...args) => { if (S === game) return fn(...args) }
}
// (paused: the page's pause menu is up. The game stands still, its delayed events too)
const delays = storyTimers()
let paused = AHEAD || !!arriving
if (paused) pauseAudio(true)
const later = (fn, delay) => delays.after(inGame(fn), delay)
const prefs = prefsOf((() => { try { return JSON.parse(localStorage.getItem(PREFS)) } catch { return null } })())
fairClouds.on = prefs.clouds
prefs.folded = prefs.folded && typeof prefs.folded === 'object' ? prefs.folded : {}
// (the camera in the cars: world/firstperson.js, C)
const carView = { get outside() { return prefs.carView === 'outside' }, set outside(on) { prefs.carView = on ? 'outside' : 'inside'; savePrefs() } }
const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)) } catch { /* private mode */ } }
// the panel is hidden with the arrow at its top (#hidep) and brought back from the screen's left edge (#showp). The edge
// only lights up when hovered, with no arrow and no hint: the arrow is the panel's own, there only while the panel is out.
// It works both ways: with the panel out, a click there hides it too. (Then the edge is left out of the tab order: #hidep does the same for the keyboard.)
// On a phone the panel is a sheet over the bottom of the map: the same arrow folds it down to its top row, the money (--peek)
// and opens it again, as does a tap on the bar.
let panelShown = false
const setPanel = (shown, focus) => {
  panelShown = shown
  const p = $('#panel'), head = p.querySelector('.head')
  if (PHONE.matches && !shown) { p.scrollTop = 0; $('.game').style.setProperty('--peek', `${p.querySelector('.bank').offsetTop + head.offsetTop + head.offsetHeight + 14}px`) }
  $('.game').classList.toggle('nopanel', !shown)
  $('#hidep').setAttribute('aria-expanded', String(shown))
  const edge = $('#showp'), label = shown ? 'Göm panelen' : 'Visa panelen'
  $('#hidep').setAttribute('aria-label', label); $('#hidep').title = shown ? label : ''
  edge.setAttribute('aria-label', label)
  edge.setAttribute('aria-expanded', String(shown))
  edge.tabIndex = shown ? -1 : 0
  if (focus) $(shown || PHONE.matches ? '#hidep' : '#showp').focus()
  setMapCover(mapCover())
}
// the map fills the window and the panel floats over it: how many px of the map it covers, so the camera frames the rest
// (world/view.js). Read from the layout, not the panel's sliding transform, so the camera eases along on its own.
const PHONE = matchMedia('(max-width: 820px)')
// (world.setCover once the map is up; `world` itself is declared further down)
let setMapCover = () => {}
function mapCover(shown = panelShown) {
  const p = $('#panel')
  // (in first person the panel is put away: the map has the whole window)
  if ($('.game').classList.contains('walking')) return {}
  // (nor is it there on the map tools' own pages)
  if (CHECK_PAGE || JED_PAGE != null) return {}
  if (PHONE.matches) return { bottom: !shown ? parseFloat($('.game').style.getPropertyValue('--peek')) || 64 : Math.max(0, innerHeight - p.offsetTop) }
  if (!shown) return {}
  // the panel's right edge, and the same gap again beyond it
  return { left: p.offsetLeft * 2 + p.offsetWidth }
}
addEventListener('resize', () => setMapCover(mapCover(), true))
const keepPanel = () => { prefs.panel = panelShown; savePrefs() }
$('#hidep').addEventListener('click', () => { setPanel(PHONE.matches && !panelShown, true); keepPanel() })
// (on a phone, a tap on the folded sheet's top row opens it)
$('#panel .head').addEventListener('click', e => { if (PHONE.matches && !panelShown && !e.target.closest('#hidep')) { setPanel(true); keepPanel() } })
PHONE.addEventListener('change', () => setPanel(panelShown))
$('#showp').addEventListener('click', () => { const show = !panelShown; setPanel(show, show); keepPanel() })
$('.game').classList.toggle('arriving', !!arriving)
setPanel(!arriving && prefs.panel !== false)
// graphics quality: 'high' by default, or 'low'; the world is built at the quality it has at load
const quality = prefs.quality
const urlWebGL = new URLSearchParams(location.search).has('webgl')
const bootRenderer = urlWebGL ? 'webgl' : prefs.renderer
const setVols = () => setVolume({ master: paused ? 0 : prefs.vol.master / 100 })
setVols()

// ---------- formatting ----------
const eurFloor = n => n >= 1e6 ? eur(n) : `${nf0.format(Math.floor(n))} €`
const mmss = t => `${Math.floor(t / 60)} min ${Math.floor(t % 60)} s`

// ---------- copy ----------
// Radio Gupi bought after Hammars has sunk (game.js GUPI_LATE): the mast is forgotten, and comes by boat
const GUPI_FORGOT = 'Radio Gupis station på Teleberget är klar, men byggarna glömde masten på stranden i Gammelbacka.'
let gupiWaiting = false
const GUPI_MAST = 'Masten har kommit fram till Teleberget i en roddbåt från Hammars båtuthyrning. Radio Gupi sänder!'
const MSG = {
  p_press: 'Dubbla balar per traktor.',
  p_lastbil: 'Åkeriet i Kullo öppnar. Köp lastbilar!',
  p_schakt: 'Box Schakt är ditt.',
  p_turbo: 'Turbotraktorerna väcker hela byn klockan fem.',
  p_buss: 'Bengt skrev under busstillståndet i bastun.',
  p_kuvert: 'Kuverten blir tjockare.',
  p_diesel: 'Sköldvik säljer diesel billigt.',
  p_hockey: 'Hockeylaget spelar i din logga.',
  p_kaffe: 'Gratis kaffe på bussen!',
  p_ensilage: 'Ensilaget går på export till Sverige.',
  p_strom: 'Fisktrappan i Strömsberg är din.',
  p_haxvag: 'Haxvägen är asfalterad!',
  p_damm: 'Googol dämmer Borgå å vid Strömsberg.',
  p_benkku: 'Benkku står i guld.',
  p_gupi: 'Radio Gupi sänder från Teleberget!',
  p_biltema: 'Biltema öppnar i Kungsporten.',
  p_kross: 'Bergkrossen dånar.',
  p_plog: 'Kommunen betalar dina lastbilar för att ploga E18.',
  p_nattbuss: 'Nattbussen från Borgå går halv tre.',
  p_godstag: 'Godstågen från Sköldvik dånar förbi hela natten.',
  p_dubbel: 'Dubbelspåret till Kervo är klart.',
  p_snabb: 'Snabbtåget till Kotka susar genom Tjusterby i 200 km/h.',
  p_bastu: 'Bastukväll med fullmäktige. Googol bjuder på allt.',
  p_kylning: 'Datacentren kyls med vatten från Borgåfjärden.',
  p_val: 'Bengt blir omvald med 104 % av rösterna.',
  p_ostbanan: 'Östbanan byggs!',
  p_pendel: 'Pendeltåget går var tionde minut.',
  p_arskort: 'Hela fullmäktige får årskort i första klass.',
  p_station: 'Tjusterby C öppnar.',
  p_kiosk: 'Hökiosken säljer slut på en timme.',
  p_air0: 'Motorsågarna går i Hindhår: skogen fälls för flygplatsen.',
  p_air1: 'Grävmaskinerna rullar in på hygget.',
  p_air2: 'Landningsbanan asfalteras.',
  p_air3: 'Terminalen reser sig.',
  p_air4: 'Flygledartornet är klart.',
  p_flyg: 'Bandet klipps.',
  p_googol: 'Avtalet är klart. Googol bygger datacenter, och fullmäktige ska godkänna vart och ett.',
  p_klickai: 'En AI säljer ditt hö dygnet runt.',
  p_marbella: 'Fullmäktige spelar golf i Marbella.',
  p_varme: 'Simhallen i Borgå håller 31 grader.',
  p_styrelse: 'Hela fullmäktige sitter nu i Googols styrelse.',
  p_lobby: 'Googols lobbyist flyttar in.',
  p_hk: 'Tjusterby Hö har ett nytt huvudkontor.',
  p_krep1: 'Kreppelby Tower reser sig över åkrarna.',
  p_krep2: 'Jackarby Trade Center invigs.',
  p_krep3: 'Kreppelby Heights står klart.',
  p_krepst: 'Kreppelby station öppnar. Första tåget har 400 pendlare med portföljer.',
  p_krep4: 'Burj Kreppelby är Nordens högsta hus.',
  p_ville: 'Ville putsar taxin och köper en ny portfölj.',
  p_lovisa: 'Östbanan går nu ända till Lovisa. Åk dit och se dig om: kraftverket på Hästholmen är till salu.',
  p_karn: 'Kärnkraftverket i Lovisa är ditt, och datacentret bredvid surrar igång.',
  p_sophamn: 'Valkom tar emot hela Nylands sopor. Köp sopbilar, så kör de dit.',
  p_sopsort: 'Valkom sorterar soporna.',
}
// Neste's cargo: what it is, where it goes
const CARGO_TO = { diesel: 'diesel till Kotka hamn', bensin: 'bensin till Helsingfors', flygbränsle: 'flygbränsle till flygplatsen', asfalt: 'asfalt till landningsbanan', propan: 'propan till Kervo' }
const ELECTION = 'Kommunalvalet är avgjort! Byborna får inte säga något på fyra år. Från och med nu är det fullmäktige som räknas.'
const FLOOD_BOX = 'Box Schakts expanderande gruvverksamhet har orsakat höjningar i havsnivån. Men bara i Hammars.'
const FLOOD = 'Datacentren har värmt upp klimatet. Havet stiger, men av någon anledning bara i Hammars.'
const TRIAL = 'Åklagaren har läst Borgåbladet och inlett en förundersökning om kuverten. Ett avslöjande till, och det blir rättegång.'
const BOYCOTT = 'Fullmäktige bojkottar dig.'
const DINNER = [
  'Hummermiddag på Wärdshuset.',
  'Pirjo får sin hummer flamberad.',
  'Rauno tar med sig resten i en doggybag.',
  'Ulf håller tal om transparens.',
  'Greta låtsas inte känna dig.',
]
const FIRST = { lastbil: 'Första lastbilen kör från Sköldvik.', grav: 'Box Schakt har fått sin första grävmaskin.', dumper: 'Första dumpern rullar ut från Box.', buss: 'Bussen till Borgå går nu från Tjusterby.', dc: 'Googols första datacenter surrar.', tag: 'Första tåget susar förbi Tjusterby.' }
const NAMES = { traktor: 'Traktor', lastbil: 'Lastbil', grav: 'Grävmaskin', dumper: 'Dumper', buss: 'Buss', tag: 'Tåg', dc: 'Datacenter', flyg: 'Flygplan', sopbil: 'Sopbil' }

// ---------- news ----------
// what has just happened, newest first. It is not shown on screen (the ticker is gone, #106; Borgåbladet is read from its
// button): Radio Gupi reads the newest line as its news bulletin while a vehicle is followed (radioStep)
const news = t => { S.news = [t, ...(S.news || [])].slice(0, 4) }

// ---------- panel ----------
// a project's effect on the villagers' anger before the election, on the council's mood after it
const signed = v => `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v))}`
// the excavators a big project needs, as a chip beside its price (kept up to date in update())
const digChip = p => (p.dig ? `<span class="cost dig" data-d="${p.id}"></span>` : '') + (p.haul ? `<span class="cost dig" data-h="${p.id}"></span>` : '')
function desc(p) {
  const ang = p.fx?.ang || 0, mood = moodFx(ang, p.fx?.mood || 0, projSrc(p))
  const t = [councilOn(S) ? (mood ? `Fullmäktige ${signed(mood)}` : '') : (ang ? `Grannarna blir ${ang > 0 ? 'sura' : 'glada'}` : ''), p.fx?.susp ? `Granskningen ${signed(p.fx.susp)}` : ''].filter(Boolean).join(', ')
  if (!p.d || !t) return p.d || t
  return p.d.endsWith('.') ? `${p.d} ${t}` : `${p.d}. ${t}`
}
let facesSig = ''
function faces() {
  const moods = S.cm
  const sig = moods.map(m => m >= 60 ? 2 : m >= 30 ? 1 : 0).join('')
  if (sig === facesSig) return
  facesSig = sig
  $('#faces').innerHTML = moods.map((m, i) => face(m, POLITICIANS[i])).join('')
}
// the next step, which isn't on offer yet (game.js nextStep): the one locked row, among the buildings or the projects
const MANY = { traktor: ['traktor', 'traktorer'], lastbil: ['lastbil', 'lastbilar'], grav: ['grävmaskin', 'grävmaskiner'], buss: ['buss', 'bussar'], tag: ['tåg', 'tåg'], dc: ['datacenter', 'datacenter'] }
const NASTE = $('#mission b').textContent
function nextWhen({ after, need }) {
  if (after) return `Öppnas efter ${PROJECTS.find(p => p.id === after).n}`
  if (!need) return `Öppnas när du har tjänat ${eur(FIRST_EARNED)}`
  const [id, n] = need
  return n === 1 ? `Öppnas med en ${MANY[id][0]}` : `Öppnas med ${n} ${MANY[id][1]} (${S.own[id]}/${n})`
}
// The story's first mission, which the menu asks for (game.js nasteDue). It is told of in the story too from then on (story/main.js), and the GPS leads there.
// Pressed, it puts the player at the wheel of their car
let asked = false
function askNaste() {
  const due = OUT && nasteDue(S)
  hidden($('#missec'), !due)
  if (due === asked) return
  asked = due
  if (!due) return
  $('#panel').scrollTop = 0
  if (!paused) sfx('paper')
  tellNaste()
}
// (said again as the game starts, for a save that had come this far: the page hears nothing before that)
function tellNaste() { if (asked) { outside?.tellParent({ offered: true }); outing?.call() } }
$('#mission').addEventListener('click', () => {
  if (!outing || paused || world.filming || world.walking) return
  tellNaste(); placeMode.end(); outing.setOff()
})
// envelopes: on offer once something takes influence
const kuvertOn = () => S.kuvert > 0 || S.route === 'googol' || visibleProjects(S).some(p => p.i)
let sig = '', placeMode = null, armedFork = null, cfaces = []
function structure() {
  const vis = visibleProjects(S), forks = vis.filter(p => p.fork), plain = vis.filter(p => !p.fork), next = nextStep(S)
  const s = JSON.stringify([vis.map(p => p.id), BUILD.map(b => unlocked(S, b.id) + stopped(S, b.id)), next?.id, kuvertOn(), niceOn(S), S.won, S.route, councilOn(S), armedFork, contractsOpen(S), !!S.offer, !!S.contract, gravelOpen(S), !!S.gravel.offer, !!S.gravel.job, !!S.done.p_haxvag, lovisaOpen(S), !!lovisaRise(S), klagOpen(S), !!S.klag.offer, sopOpen(S), !!S.sop.offer, !!S.sop.job, S.own.sopbil > 0])
  if (s === sig) return
  sig = s

  // the fork
  $('#forksec').hidden = !forks.length
  $('#fork').innerHTML = forks.map(p => `<button class="fcard ${p.fork}${armedFork === p.id ? ' armed' : ''}" data-p="${p.id}" type="button">
      <span class="fi">${ICONS[p.fork === 'ostbanan' ? 'tag' : 'dc']}</span>
      <b>${p.n}</b><span class="fd">${desc(p)}</span>
      <span class="fc">${p.m ? `<span class="cost">${eur(p.m)}</span>` : '<span class="cost">0 €</span>'}<span class="cost infl" data-i="${p.id}"></span>${digChip(p)}</span>
      <span class="fa">${armedFork === p.id ? 'Klicka igen för att välja. Det går inte att ångra.' : 'Välj'}</span></button>`).join('')

  // Neste's contracts (Östbanan)
  $('#gosec').hidden = !contractsOpen(S) || !S.contract && !S.offer // (there only while Neste wants something)
  $('#gods').innerHTML = S.contract
    ? `<div class="gcard on"><b>${S.contract.n} tåg kör ${CARGO_TO[S.contract.cargo]}</b><span id="gtext"></span><span class="gbar"><i id="gbar"></i></span></div>`
    : S.offer
      ? `<div class="gcard"><b>Neste behöver ${S.offer.n} tåglaster ${CARGO_TO[S.offer.cargo]}</b><span id="gtext"></span><span class="gbar offer"><i id="gbar"></i></span>
          <span class="gbtns"><button class="btn" id="gyes" type="button">Ta uppdraget</button><button class="btn ghost" id="gno" type="button">Nej tack</button></span></div>`
      : ''

  // gravel orders (Hax: high risk, high pay)
  const G = S.gravel
  $('#haxsec').hidden = !gravelOpen(S) || !G.job && !G.offer
  $('#haxjob').innerHTML = G.job
    ? `<div class="gcard on"><b>En dumper kör grus till ${G.job.where}</b><span id="htext"></span><span class="gbar"><i id="hbar"></i></span></div>`
    : G.offer
      ? `<div class="gcard${G.offer.place === 'hax' && haxRisky(S) ? ' risky' : ''}"><b>${G.offer.from} vill ha grus</b><span id="htext"></span><span class="gbar offer"><i id="hbar"></i></span>
          <span class="gbtns"><button class="btn" id="hyes" type="button">Kör dit</button><button class="btn ghost" id="hno" type="button">Nej tack</button></span></div>`
    : ''

  // Lovisa: its own anger, crayfish parties, and complaints about the rubbish
  const K = S.klag
  $('#lovsec').hidden = !lovisaOpen(S)
  travelButton()
  // rubbish contracts from the towns of Nyland (once there are a few rubbish trucks)
  const J = S.sop
  $('#sop').innerHTML = !S.done.p_sophamn ? ''
    : !sopOpen(S) ? `<p class="gnote">${S.own.sopbil ? `Med ${SOP_MIN} sopbilar` : 'Med sopbilar'} kan du ta sopkontrakt från kommunerna i Nyland.</p>`
    : J.job ? `<div class="gcard"><b>Sopor från ${J.job.from}</b><span id="stext"></span><span class="gbar"><i id="sbar"></i></span></div>`
    : J.offer ? `<div class="gcard"><b>${J.offer.from} vill bli av med sina sopor</b><span id="stext"></span><span class="gbar offer"><i id="sbar"></i></span>
          <span class="gbtns"><button class="btn" id="syes" type="button">Kör dit</button><button class="btn ghost" id="sno" type="button">Nej tack</button></span></div>`
    : ''
  $('#klag').innerHTML = !klagOpen(S) ? ''
    : K.offer
      ? `<div class="gcard risky"><b>${K.offer.from} klagar</b><span class="kq">”${K.offer.what}.”</span><span id="ktext"></span><span class="gbar offer"><i id="kbar"></i></span>
          <span class="gbtns"><button class="btn" id="kyes" type="button">Städa upp</button><button class="btn ghost" id="kno" type="button">Strunta i det</button></span></div>`
      : ''

  // projects
  const building = BUILD.find(b => b.id === next?.id), nextProj = next && !building
  $('#projsec').hidden = !plain.length && !nextProj
  $('#projects').innerHTML = plain.map(p => `<button class="proj${p.win ? ' final' : ''}" data-p="${p.id}" type="button">
      <span class="pt"><b>${p.n}</b><span>${desc(p)}</span></span>
      <span class="pc"><span class="cost">${eur(p.m)}</span>${p.i ? `<span class="cost infl" data-i="${p.id}"></span>` : ''}${digChip(p)}</span></button>`).join('') +
    (nextProj ? `<div class="proj locked"><span class="pt"><b>${next.id === 'naste' ? NASTE : next.id === 'fork' ? 'Vägskäl' : PROJECTS.find(p => p.id === next.id).n}</b><span id="nextwhen"></span></span></div>` : '')

  // shop
  // (what is sold no more isn't there)
  const shown = BUILD.filter(b => unlocked(S, b.id) && !stopped(S, b.id))
  $('#shop').innerHTML = shown.map(b => `<button class="row" data-b="${b.id}" type="button">
      <span class="ic">${ICONS[b.id]}</span>
      <span class="rt"><b>${b.n}</b><span>${b.d}</span></span>
      <span class="rc"><span class="cost${b.id === 'dc' ? ' infl' : ''}" id="c-${b.id}"></span><span class="own" id="o-${b.id}"></span></span></button>`).join('') +
    (building ? `<div class="row locked"><span class="ic">${ICONS[building.id]}</span><span class="rt"><b>${building.n}</b><span id="nextwhen"></span></span></div>` : '')

  // what calms a village, once one of them stands by the road
  $('#bysec').hidden = !niceOn(S)
  $('#nice').innerHTML = !niceOn(S) ? '' : NICE.map(n => `<button class="row" data-n="${n.id}" type="button">
      <span class="ic">${ICONS[n.id]}</span>
      <span class="rt"><b>${n.n}</b><span>${n.d}</span></span>
      <span class="rc"><span class="cost" id="nc-${n.id}"></span></span></button>`).join('')

  // politics
  $('#polsec').hidden = !councilOn(S) && !kuvertOn()
  $('#dinner').hidden = !councilOn(S)
  // after the election every envelope goes to a councillor of your choice
  $('#kuvert').hidden = councilOn(S) || !kuvertOn()
  $('#council').hidden = !councilOn(S)
  $('#council').innerHTML = councilOn(S) ? '<p class="cnote" id="cnote"></p>' + COUNCIL.map((c, i) => `<div class="cm" id="cm${i}">
      <span class="cface" id="cf${i}"></span>
      <span class="cn"><b>${POLITICIANS[i]}</b><span>${c.t}</span></span>
      <span class="cv"><span class="bar"><i id="cb${i}"></i></span><b id="cv${i}"></b></span>
      <button class="kbtn" data-k="${i}" type="button"${c.kuvert ? '' : ' disabled'} aria-label="Ge ${POLITICIANS[i]} ett kuvert">Kuvert<span id="ck${i}">${c.kuvert ? '' : 'nej tack'}</span></button></div>`).join('') : ''
  cfaces = []
  $('#dcnote').hidden = S.route !== 'googol'
}
// The panel ticks ten times a second. Avoid replacing unchanged text nodes and attributes.
function text(el, value) { if (el.textContent !== value) el.textContent = value }
function disabled(el, value) { if (el.disabled !== value) el.disabled = value }
function hidden(el, value) { if (el.hidden !== value) el.hidden = value }
// the cars the player has, as the story tells as they come out (have: outing.js); by itself the map has only the first
const have = new Set(OWN)
const mine = createExtras($('#panel'), {
  game: () => S, have,
  changed(what, id) {
    if (what !== 'wear') sfx('buy')
    afterChange()
    if (what === 'car') outside?.tellParent({ bought: id })
  },
})
function update() {
  structure(); placeMode?.mark()
  mine.update()
  if (S.contract && $('#gtext')) {
    text($('#gtext'), `Tågen bär inga passagerare nu. Leverans om ${Math.ceil(S.contract.left)} s: +${eur(S.contract.pay)}`)
    $('#gbar').style.width = `${(1 - S.contract.left / S.contract.dur) * 100}%`
  } else if (S.offer && $('#gtext')) {
    text($('#gtext'), `${S.offer.n} av dina ${S.own.tag} tåg i ${S.offer.dur} s, sedan +${eur(S.offer.pay)}. Pendlarna blir sura (${councilOn(S) ? 'fullmäktige' : 'ilskan'} ${signed(councilOn(S) ? moodFx(CONTRACT_ANG, 0, 'tag') : CONTRACT_ANG)}). Svara inom ${Math.ceil(S.offer.left)} s.`)
    $('#gbar').style.width = `${S.offer.left / OFFER_TIME * 100}%`
  }
  if (S.gravel.job && $('#htext')) {
    const j = S.gravel.job
    text($('#htext'), j.place === 'hax' ? `På väg. Framme om ${Math.ceil(j.left)} s: +${eur(j.pay)}` : `${j.left > GRAVEL_TRIP / 2 ? 'På väg' : 'På väg hem'}. Tillbaka om ${Math.ceil(j.left)} s: +${eur(j.pay)}`)
    $('#hbar').style.width = `${(1 - j.left / gravelTrip(j.place)) * 100}%`
  } else if (S.gravel.offer && $('#htext')) {
    const o = S.gravel.offer
    text($('#htext'), `+${eur(o.pay)} när ${o.place === 'hax' ? 'gruset är framme' : 'dumpern är tillbaka'}. ${o.place !== 'hax' ? 'Bra väg hela vägen.' : haxRisky(S) ? `Haxvägen är full av gropar: ${Math.round(HAX_BREAK * 100)} % risk att dumpern blir skrot.` : 'Haxvägen är nyasfalterad.'} Svara inom ${Math.ceil(o.left)} s.`)
    $('#hbar').style.width = `${o.left / GRAVEL_OFFER * 100}%`
  }
  if (S.sop.job && $('#stext')) {
    const j = S.sop.job
    text($('#stext'), `${j.n} sopbilar kör åt ${j.from} och tjänar inget annat. Klart om ${Math.ceil(j.left)} s: +${eur(j.pay)}`)
    $('#sbar').style.width = `${(1 - j.left / SOP_TRIP) * 100}%`
  } else if (S.sop.offer && $('#stext')) {
    const o = S.sop.offer
    text($('#stext'), `${o.n} av dina ${S.own.sopbil} sopbilar i ${SOP_TRIP} s, sedan +${eur(o.pay)}. Mer sopor genom stan: Lovisas ilska +${SOP_ANG}. Svara inom ${Math.ceil(o.left)} s.`)
    $('#sbar').style.width = `${o.left / SOP_OFFER * 100}%`
  }
  if (S.klag.offer && $('#ktext')) {
    const o = S.klag.offer
    text($('#ktext'), `Städningen kostar ${eur(o.cost)}: Lovisas ilska −${KLAG_CALM}. Struntar du i det: +${KLAG_ANG}. Svara inom ${Math.ceil(o.left)} s.`)
    $('#kbar').style.width = `${o.left / KLAG_OFFER * 100}%`
    disabled($('#kyes'), S.money < o.cost)
  }
  const r = rate(S)
  text($('#money'), eurFloor(S.money - ticking))
  askNaste()
  text($('#rate'), `${eur(r)} per sekund`)
  const council = councilOn(S)
  hidden($('#moodp'), !council)
  hidden($('#inflp'), !kuvertOn())
  text($('#infl'), nf0.format(Math.floor(S.infl)))
  if (council) {
    faces()
    const avg = moodAvg(S), yes = yesCount(S)
    text($('#mood'), `${yes} av 5 ja`)
    $('#moodbar').style.width = `${avg}%`
    $('#moodbar').classList.toggle('hot', avg < 30 || yes < 3)
    text($('#cnote'), `Ett kuvert kostar ${eur(kuvertCost(S))}. Ledamöter under ${MOOD_YES} % humör röstar nej, och det behövs tre ja-röster.`)
    COUNCIL.forEach((c, i) => {
      const m = S.cm[i], how = m >= 60 ? 2 : m >= 30 ? 1 : 0
      if (cfaces[i] !== how) { cfaces[i] = how; $(`#cf${i}`).innerHTML = face(m, POLITICIANS[i]) }
      $(`#cm${i}`).classList.toggle('no', !votesYes(S, i))
      $(`#cb${i}`).style.width = `${m}%`
      text($(`#cv${i}`), `${Math.round(m)} % · ${votesYes(S, i) ? 'ja' : 'nej'}`)
      if (c.kuvert) {
        text($(`#ck${i}`), `+${kuvertGain(S, i)} infl.`)
        disabled($(`[data-k="${i}"]`), !canBribe(S, i))
      }
    })
  }
  // the reporter
  const dig = !S.won && S.susp >= SUSP_DIG
  hidden($('#suspp'), !dig)
  text($('#susp'), `${Math.round(S.susp)} %`)
  $('#suspbar').style.width = `${S.susp}%`
  $('#suspbar').classList.toggle('hot', S.susp >= SUSP_CLOSE)
  hidden($('#annons'), !dig || S.ads > 0)
  if (dig && !S.ads) text($('#annonsc'), `${eur(adCost(S))} · granskningen −${SUSP_AD}, sedan växer den hälften så fort i fem minuter`)
  disabled($('#annons'), !canAd(S))
  // Strömsberg's fish ladder: the upkeep can be stopped and started again
  hidden($('#strom'), !S.done.p_strom)
  if (S.done.p_strom) {
    const on = stromOn(S)
    $('#strom').classList.toggle('off', !on); $('#strom').setAttribute('aria-pressed', String(on))
    text($('#stromc'), on ? `Underhåll ${Math.round(STROM_UPKEEP * 100)} % av inkomsten · +${nf1.format(stromRate(S) * 60)} inflytande/min. Klicka för att sluta betala`
      : `Underhållet är stoppat. Klicka för att betala igen: +${nf1.format(STROM_INFL * SPEED * 60)} inflytande/min`)
  }
  // the salmon are back: a Laxfest in Saxby
  hidden($('#laxfest'), !laxFestDue(S))
  if (laxFestDue(S)) text($('#laxfestc'), `${Math.floor(S.lax)} laxar har klättrat · gratis · ${councilOn(S) ? `fullmäktige +${LAX_MOOD}` : 'Saxby blir glatt'}`)
  // Kreppelby's night cruise, once a tower stands: at most every CRUISE_EVERY seconds
  hidden($('#cruise'), !cruiseOpen(S))
  if (cruiseOpen(S)) {
    const wait = Math.ceil(S.cruiseT)
    text($('#cruisec'), wait > 0 ? `Nästa cruisingkväll om ${wait >= 60 ? `${Math.floor(wait / 60)} min ${wait % 60} s` : `${wait} s`}`
      : `${eur(cruiseCost(S))} · ${councilOn(S) ? `fullmäktige +${CRUISE_MOOD}` : 'Kreppelby blir glatt'}`)
    disabled($('#cruise'), !cruiseReady(S) || S.money < cruiseCost(S))
  }
  if (lovisaOpen(S)) {
    text($('#lang'), `${Math.floor(S.lang)} %`)
    $('#langbar').style.width = `${S.lang}%`
    $('#langbar').classList.toggle('hot', S.lang >= RIOT)
    text($('#lfestc'), `${eur(lfestCost(S))} · Lovisas ilska −${LFEST_ANG}`)
    disabled($('#lfest'), S.money < lfestCost(S) || S.lang < 1)
  }
  // Ville and his briefcase: one trip to Gupittaa at a time
  hidden($('#ville'), !villeOpen(S))
  if (villeOpen(S)) {
    const away = Math.ceil(S.villeT)
    text($('#villec'), away > 0 ? `Ville är i Gupittaa · tillbaka om ${away} s` : `${eur(villeCost(S))} · +${villeGain(S)} inflytande, nästan ingen granskning`)
    disabled($('#ville'), away > 0 || S.money < villeCost(S))
  }
  const loss = Math.round((1 - incomeFactor(S) / roadFactor(S)) * 100), warn = []
  if (rioting(S) && !S.jailed) warn.push(`Kravaller i Lovisa! Albert har setts nära kärnkraftverket. Lugna staden inom ${Math.max(0, Math.ceil(ALBERT_T - S.riotT))} s, annars saboterar han det.`)
  else if (lovisaRise(S) && S.lang >= RIOT - 15) warn.push('Lovisaborna är nära kravaller. Bjud på kräftskiva eller städa upp soporna!')
  if (blocked(S)) warn.push(`Bara ${yesCount(S)} av 5 i fullmäktige röstar ja, så inget som kräver inflytande går igenom. Bjud på hummer eller ge kuvert!`)
  if (!S.won && S.susp >= SUSP_CLOSE) warn.push(`Borgåbladet har nästan hela historien om kuverten. ${S.ads ? 'Håll inne med kuverten!' : 'Köp en annons innan de publicerar!'}`)
  if (!S.won && S.exposed >= EXPOSE_JAIL - 1 && S.susp >= SUSP_DIG) warn.push('Åklagaren läser Borgåbladet. Ett avslöjande till, och du hamnar i fängelse.')
  if (loss >= 5) warn.push(`Fullmäktige drar ut på dina tillstånd. Det kostar ${loss} % av inkomsten.`)
  hidden($('#warn'), !warn.length)
  text($('#warn'), warn.join(' '))
  for (const b of BUILD) {
    const c = $(`#c-${b.id}`)
    if (!c) continue
    text(c, b.id === 'dc' ? `${dcInfl(S)} inflytande` : eur(buildCost(S, b.id)))
    text($(`#o-${b.id}`), `${S.own[b.id]} st · +${eur(unitRate(S, b.id))}/s`)
    disabled(c.closest('button'), !canBuy(S, b.id))
  }
  if (niceOn(S)) for (const n of NICE) { text($(`#nc-${n.id}`), eur(niceCost(S, n.id))); disabled($(`[data-n="${n.id}"]`), !canNice(S, n.id)) }
  const next = $('#nextwhen')
  if (next) text(next, nextWhen(nextStep(S)))
  for (const el of document.querySelectorAll('[data-p]')) disabled(el, !canProject(S, PROJECTS.find(p => p.id === el.dataset.p)))
  for (const el of document.querySelectorAll('[data-d]')) {
    const p = PROJECTS.find(p => p.id === el.dataset.d)
    text(el, `${Math.min(S.own.grav, p.dig)}/${p.dig} ${p.dig === 1 ? 'grävmaskin' : 'grävmaskiner'}`)
    el.classList.toggle('short', digShort(S, p) > 0)
  }
  for (const el of document.querySelectorAll('[data-h]')) {
    const p = PROJECTS.find(p => p.id === el.dataset.h)
    text(el, `${Math.min(S.own.dumper, p.haul)}/${p.haul} ${p.haul === 1 ? 'dumper' : 'dumprar'}`)
    el.classList.toggle('short', haulShort(S, p) > 0)
  }
  for (const el of document.querySelectorAll('[data-i]')) text(el, `${projInfl(S, PROJECTS.find(p => p.id === el.dataset.i))} inflytande`)
  if (S.route === 'googol') {
    const lob = lobbyRate(S)
    text($('#dcnote'), `Googol bygger gratis, men fullmäktige måste godkänna varje datacenter. Nästa kräver ${dcInfl(S)} inflytande.${lob ? ` Lobbyisten ger ${nf1.format(lob * 60)} inflytande per minut.` : ''}`)
  }
  // the single envelope button, before the election (after it each councillor has their own: see faces above)
  if (!council) {
    text($('#kuvertc'), `${eur(kuvertCost(S))} · +${kuvertGain(S)} inflytande`)
    disabled($('#kuvert'), !canBribe(S))
  }
  if (council) {
    text($('#dinnerc'), `${eur(dinnerCost(S))} · fullmäktige +${MOOD_DINNER}`)
    disabled($('#dinner'), S.money < dinnerCost(S) || S.cm.every(m => m >= 100))
  }
}

// ---------- the 3D world ----------
let world = null, booted = false, airState = S.won ? 'done' : null
// has the player been to Lovisa this session (the first visit makes the news)
let lovisaSeen = false
// were the Lovisaborna rioting at the last tick
let riotWas = false
// the villages that stand by the road, as the map shows them (world/index.js syncVillages). Its anger only to the nearest ten, as
// many as it takes to draw one more of them
const upset = () => S.jailed ? [] : VILLAGES.filter(v => S.villages[v.id].a >= WATCH || S.villages[v.id].block > 0).map(v => ({ v, a: Math.round(S.villages[v.id].a / 10) * 10, out: S.villages[v.id].block > 0, talk: canTalk(S, v.id) }))
const worldState = () => withDebug({
  things: things(S), schakt: schaktOpen(S),
  traktor: S.own.traktor, lastbil: S.own.lastbil, grav: S.own.grav, dumper: S.own.dumper, jok: S.jokIdx, jokBust: S.jokBust, dumpMode: dumpState(S), biltema: !!S.done.p_biltema, lax: stromOn(S) && S.lax >= 1, damm: !!S.done.p_damm, benkku: S.done.p_benkku ? (S.benkkuDown ? 'down' : 'up') : null, gupi: S.done.p_gupi ? (S.gupiLate > 0 ? 'hut' : 'mast') : null, haxPaved: !!S.done.p_haxvag, grus: !!S.gravel.job?.from?.includes('väglag'), kross: !!S.done.p_kross, strom: !!S.done.p_strom, buss: S.own.buss, tag: S.own.tag, dc: S.own.dc,
  rail: !!S.done.p_ostbanan, station: !!S.done.p_station, air: airState, done: Object.keys(S.done).filter(k => S.done[k]),
  railPlan: !S.route && visibleProjects(S).some(p => p.id === 'p_ostbanan'), airPlan: S.route === 'ostbanan' && !!S.done.p_ostbanan && !S.won,
  depot: !!S.done.p_lastbil, rink: !!S.done.p_hockey, swim: !!S.done.p_varme, busStops: !!S.done.p_buss, turbo: !!S.done.p_turbo,
  villages: upset(), animate: booted, krep: krepBuilt(S), hq: !!S.done.p_hk, krepSt: !!S.done.p_krepst,
  freight: freightShown(busyTrains(S), S.own.tag), snabb: !!S.done.p_snabb, airLevel: PROJECTS.filter(p => p.air && S.done[p.id]).length, airCut: !!(S.done.p_air0 || S.done.p_air1 || S.won), blockade: S.blockade && !S.jailed, flood: flooded(S), police: !!S.jailed && !S.albert,
  lovisa: { open: lovisaOpen(S), karn: !!S.done.p_karn, sophamn: !!S.done.p_sophamn, sopbil: S.own.sopbil, lang: S.lang, riot: rioting(S), albert: !!S.albert },
  ville: S.villeT > 0 ? S.villeT : null, villeTrip: VILLE_TRIP,
})
// (debug mode: every vehicle the map holds, src/devtools/debug.js debugFleet; only what is drawn, not the game)
function withDebug(G) { return debugOn(DEV, prefs) ? debugFleet(G) : G }
const drawWorld = () => { if (world) world.sync(worldState()) }

// income one vehicle brings home per trip, shown as a pop when it arrives (throttled per kind)
const TRIP = { lastbil: 46, dumper: 30, buss: 28, tag: 36, sopbil: 90 }, SHOWN = { lastbil: 14, dumper: 10, buss: 8, tag: 4, sopbil: 12 }
const lastPop = {}
function tripText(k) {
  const now = performance.now()
  if (now - (lastPop[k] || 0) < 1200 || !S.own[k]) return null
  lastPop[k] = now
  const shown = Math.min(S.own[k], SHOWN[k])
  return `+${eur(unitRate(S, k) * incomeFactor(S) * TRIP[k] * S.own[k] / shown)}`
}
// where the dump truck drivers are in their shift, for the tooltips
const shift = () => {
  const m = dumpState(S)
  if (!S.own.dumper) return ''
  if (m === 'tired') return '<br>Förarna har lagt av: ingen kaffe'
  if (m === 'break') return '<br>Kaffepaus vid Biltema'
  return `<br>Kaffepaus om ${Math.ceil((DUMP_SHIFT - S.dumpT) / 60)} min`
}
// what Borgå torg sells through the year (world/marketplan.js)
const MARKET_TIPS = {
  spring: 'Tulpaner, plantor och vappenballonger.',
  summer: 'Jordgubbar säljs per liter.',
  autumn: 'Lingon, kantareller och pumpor.',
  winter: 'Julmarknad kring granen: glögg, pepparkakor och ullsockor.',
}
function tip(kind, h) {
  const own = k => `${S.own[k]} st · +${eur(unitRate(S, k) * incomeFactor(S))}/s var`
  switch (kind) {
    case 'playerHome': return '<b>Ditt hus</b>'
    case 'protest': {
      const id = h.obj.userData.village, w = wants(id)
      return `<b>${villageName(id)} ${S.villages[id].block > 0 ? 'blockerar vägen' : 'är missnöjt'}</b>${w.length ? `Arga på: ${w.join(', ')}` : ''}`
    }
    case 'traktor': case 'lastbil': case 'buss': case 'tag': return `<b>${NAMES[kind]}</b>${own(kind)}<i>Klicka för att följa</i>`
    case 'sopbil': return `<b>Sopbil</b>Nylands sopor till Valkom · ${own('sopbil')}${S.sop.job ? `<br>${S.sop.job.n} kör åt ${S.sop.job.from}` : ''}<i>Klicka för att följa</i>`
    case 'ville': return `<b>Ville</b>${h?.obj?.userData.out ? 'På väg till Gupittaa' : 'På väg hem från Gupittaa'} · ${S.villes} ${S.villes === 1 ? 'resa' : 'resor'} hittills<i>Klicka för att följa</i>`
    case 'cruise': return `<b>Nattcruising i Kreppelby</b>${S.cruises} ${S.cruises === 1 ? 'kväll' : 'kvällar'} hittills<i>Klicka för att följa</i>`
    case 'mås': return '<b>Gråtrut</b><i>Klicka för att följa</i>'
    case 'tanker': return '<b>Tankern</b>Lastar vid Sköldvik<i>Klicka för att följa</i>'
    case 'segelbåt': return '<b>Segelbåt</b><i>Klicka för att följa</i>'
    case 'motorbåt': return '<b>Motorbåt</b><i>Klicka för att följa</i>'
    case 'kanot': return '<b>Kanot</b><i>Klicka för att följa</i>'
    case 'roddbåt': return '<b>Roddbåt</b><i>Klicka för att följa</i>'
    case 'flyg': return '<b>Tjusterby Air</b>Till Tel Aviv<i>Klicka för att följa</i>'
    case 'dc': return h?.obj?.userData.brand === 'microslop' ? `<b>Microslop datacenter</b>Googol hyr ut platsen<br>${own('dc')}` : `<b>Googol datacenter</b>${own('dc')}`
    case 'depot': return '<b>Åkeri i Kullo</b>'
    case 'strom': return S.done.p_damm ? '<b>Strömsbergs kraftverk</b>Googols damm stänger Borgå å.'
      : `<b>Strömsbergs kraftverk</b>Fisktrappan i Borgå å, i Saxby${S.done.p_strom ? (stromOn(S) ? ` · du betalar underhållet, +${nf1.format(stromRate(S) * 60)} inflytande/min` : ' · underhållet är stoppat') : ''}${S.lax >= 1 ? `<br>${Math.floor(S.lax)} laxar har klättrat` : ''}`
    case 'dumper': return `<b>Dumper</b>${h?.obj?.userData.jokerit ? 'Sponsrad av Jokerit.' : 'Sponsrad av IFK'}<br>${own('dumper')}${shift()}<i>Klicka för att följa</i>`
    case 'benkku': return '<b>Benkku-statyn</b>'
    case 'gupi': return S.gupiLate > 0 ? '<b>Radio Gupi 104,2</b>Utan mast.' : '<b>Radio Gupi 104,2</b>Your local gupi dealer. Från Teleberget'
    case 'biltema': return `<b>Biltema</b>I Kungsporten.${shift()}`
    case 'schakt': return `<b>Box Schakt</b>${S.own.grav ? `${S.own.grav} ${S.own.grav === 1 ? 'grävmaskin' : 'grävmaskiner'} · +${eur(unitRate(S, 'grav') * incomeFactor(S))}/s var` : 'Inga grävmaskiner än'}${S.done.p_kross ? '<br>Med egen bergkross' : ''}`
    case 'grav': return `<b>Grävmaskin</b>${own('grav')}`
    case 'thing': return `<b>${nameOf(h?.obj?.userData.id)}</b>`
    case 'rink': return '<b>Hinthaaran Junnut</b>Hockeylaget med din logga på tröjan'
    case 'refinery': return '<b>Sköldviks raffinaderi</b>Nattskiftet pågår'
    case 'swim': return `<b>Simhallen</b>${S.done.p_varme ? '31 grader' : 'Borgå Simhall'}`
    case 'football': return '<b>Tolkis bollplaner</b>På sommaren spelar byn fotboll här.'
    case 'station': return '<b>Tjusterby C</b>23 minuter till Helsingfors'
    case 'snigel': return '<b>Snigel</b>Bensinstationen vid E18.'
    case 'globe': return '<b>Snäckviken</b>Här är det alltid vinter.'
    case 'sight': { const s = sightOf(h?.obj?.userData.sight); return s ? `<b>${s.name}</b>${s.tip}` : null }
    case 'market': return `<b>Borgå torg</b>${MARKET_TIPS[world?.season] ?? MARKET_TIPS.summer}`
    case 'kungsporten': return '<b>Kungsporten</b>Kuninkaanportti, köpcentret vid E18.'
    case 'gods': return S.contract ? `<b>Nestes godståg</b>${S.contract.n} av dina tåg kör ${CARGO_TO[S.contract.cargo]} · leverans om ${Math.ceil(S.contract.left)} s<i>Klicka för att följa</i>` : '<b>Godståg</b>På väg hem till depån'
    case 'hq': return '<b>Tjusterby Hö</b>Huvudkontoret.'
    case 'krep': return `<b>Metropolen Kreppelby</b>${krepBuilt(S)} av 4 skyskrapor${krepBuilt(S) >= 4 ? ' · metropol' : ''} · all inkomst +${Math.round((allMul(S) - 1) * 100)} %`
    case 'krepSt': return '<b>Kreppelby station</b>Östbanan stannar vid skyskraporna'
    case 'borgaSt': return `<b>Borgå station</b>Östbanan mot Helsingfors, Lovisa och Kotka${lovisaOpen(S) ? '' : S.route === 'ostbanan' ? '<br>Lovisa: tågen går dit när Östbanan förlängs, efter godstågen från Sköldvik' : ''}`
    // Lovisa (the second board)
    case 'lovisaSt': return '<b>Lovisa station</b>Östbanan mot Borgå och Kotka'
    case 'lovisaKyrka': return '<b>Lovisa kyrka</b>Rött tegel och ett grönt torn'
    case 'lovisaRadhus': return '<b>Lovisa rådhus</b>Vid torget.'
    case 'valkom': return S.done.p_sophamn ? `<b>Sophamnen i Valkom</b>Hela Nylands sopor går ut härifrån.${S.klag.ignored ? `<br>${S.klag.ignored} obesvarade klagomål` : ''}` : '<b>Valkom hamn</b>Sågat virke ut'
    case 'karnkraft': return S.albert ? '<b>Lovisa kärnkraftverk</b>Brinner.' : S.done.p_karn ? `<b>Lovisa kärnkraftverk</b>Ditt. Lovisaborna är ${Math.floor(S.lang)} % arga${rioting(S) ? '<br>Albert stryker omkring vid stängslet' : ''}` : '<b>Lovisa kärnkraftverk</b>På Hästholmen.'
    case 'lovisaDc': return S.albert ? '<b>Datacentret i Lovisa</b>Utbränt' : '<b>Datacentret i Lovisa</b>Går på kärnkraftverkets ström'
    case 'svartholm': return '<b>Svartholm</b>Sjöfästningen vid inloppet till Lovisaviken'
    case 'pernaKyrka': return '<b>Pernå kyrka</b>Gråsten från 1400-talet.'
    case 'bonde': return '<b>Traktor</b>En Lovisabo på sin egen åker.<i>Klicka för att följa</i>'
    case 'lovisaGods': return '<b>Godståg</b>Gamla banan från Lahtis ner till Valkom hamn<i>Klicka för att följa</i>'
    case 'airport': return '<b>Helsingfors-Tjusterby flygplats</b>Du byggde den.'
    default: return null
  }
}
// following a vehicle turns on Radio Gupi (radio.js), once its mast is built (p_gupi; before that the vehicle's worn
// cassette plays, far worse); the chip shows what it plays, and the news breaks in now and then
let newsIn = 0, newsRead = null
// During Kreppelby's night cruise (cruiseMusic: seconds left) the radio plays the cruise's synth covers whether a
// vehicle is followed or not, and the chip says so; following something else switches to its station meanwhile
let followObj = null, followKind = null, cruiseMusic = 0, onAir = false
// only a Jokerit dump truck has a bad radio
const jokRadio = () => followKind === 'dumper' && !!followObj?.userData.jokerit
const FOLLOW_NAME = { bil: 'bilen', traktor: 'traktorn', bonde: 'traktorn', lastbil: 'lastbilen', dumper: 'dumpern', buss: 'bussen', tag: 'tåget', flyg: 'planet', gods: 'godståget', lovisaGods: 'godståget', sopbil: 'sopbilen', cruise: 'amerikanaren', ville: 'Villes taxi', 'mås': 'måsen', tanker: 'tankern', 'segelbåt': 'segelbåten', 'motorbåt': 'motorbåten', kanot: 'kanoten', 'roddbåt': 'roddbåten' }
function followChip(kind, obj = null) {
  followObj = obj; followKind = kind
  $('#follow').hidden = !kind && cruiseMusic <= 0
  if (kind) $('#followk').textContent = kind === 'dumper' ? (obj?.userData.jokerit ? 'Jokerits dumper' : 'IFK:s dumper') : kind === 'korsning' ? `korsning ${obj?.userData.junction?.id ?? ''}` : FOLLOW_NAME[kind] || ''
  $('#followt').hidden = !kind; $('#fstop').hidden = !kind
  // (no station before the mast is up: the vehicles play their cassettes, and the cruise's cars theirs)
  onAir = gupiOnAir(S); setStation(onAir)
  // (a junction followed in debug mode has no radio)
  const rk = kind === 'korsning' ? null : kind
  radio(rk && (onAir || cruiseMusic <= 0) ? rk : cruiseMusic > 0 ? 'cruise' : null, jokRadio()); newsIn = 35
}
radioListener(now => {
  const r = $('#radio')
  r.hidden = !now
  // a Jokerit truck's radio is a wreck (radioPoor)
  if (now) r.textContent = `${stationName()}${now.poor ? ' · 📶 usel mottagning' : now.tape ? ' · slitet band' : ''} · ${now.news ? `Nyheter: ${now.news}` : `♪ ${now.title} – ${now.artist}`}`
})
// what the newsreader reads: the latest news if there is any it hasn't read, else the weather or the traffic
const plain = h => h.replace(/<[^>]*>/g, '')
const RADIO_FILL = [
  'Vädret: mulet över Tjusterby.', 'Trafiken: köbildning på E18 vid Kullo.',
  'Vädret: sol i Saxby, blåsigt i Hax.', 'Trafiken: en traktor på väg 170.',
  'Vädret: dimma över Borgå å i kväll.', 'Lyssnarhälsning: Kullbert på granngården hälsar.',
]
// Radio Gupi reads Tjusterby Hö's press releases as news
const GUPI_FILL = [
  'Radio Gupi, your local gupi dealer. Tjusterby Hö meddelar att allt går bra.', 'Pressmeddelande från Tjusterby Hö: fullmäktige är nöjda.',
  'Radio Gupi, your local gupi dealer. Lyssnarhälsning från Teleberget.', 'Trafiken: inga problem någonstans.',
]
function radioStep(dt) {
  // (the mast goes up while a vehicle is followed: the radio comes on)
  if (gupiOnAir(S) !== onAir) followChip(followKind, followObj)
  if (cruiseMusic > 0 && (cruiseMusic -= dt) <= 0) followChip(followKind, followObj)
  if ($('#follow').hidden) return
  // the followed dump truck turns IFK when Jokerit is bust and it is back at the yard: a better radio
  radioPoor(jokRadio())
  if (followKind === 'dumper') $('#followk').textContent = followObj?.userData.jokerit ? 'Jokerits dumper' : 'IFK:s dumper'
  if ((newsIn -= dt) > 0) return
  const top = S.news?.[0] && plain(S.news[0])
  const fill = Math.random() < .6 ? GUPI_FILL : RADIO_FILL
  const text = top && top !== newsRead ? top : fill[Math.floor(Math.random() * fill.length)]
  if (radioNews(text)) { newsRead = top; newsIn = 50 + Math.random() * 30 } else newsIn = 5
}
// the chip's arrows: the next or previous type of vehicle (world.followCycle)
$('#fprev').addEventListener('click', () => world?.followCycle(-1))
$('#fnext').addEventListener('click', () => world?.followCycle(1))
$('#fstop').addEventListener('click', () => { world?.stopFollow(); followChip(null) })
// Out on the map Esc pauses the game (index.html's menu), on foot and in the car as over the map. The browser can consume
// Esc to release pointer lock: that release is the Esc. Ignore any duplicate key event (world/mouselock.js).
// (freed: known only by the mouse let go, which leaving the window does too: story/main.js tells them apart)
// (tab: what it is opened at, 'map' or 'journal': M and J)
const outsideEscape = (freed = false, tab = 'map') => outside?.tellParent({ pause: true, freed, tab, you: outing?.you(), kept: outing?.keep() })
addEventListener('keydown', e => {
  if (OUT && menuKey(e) && !e.repeat && !keyTyping(e, document.activeElement) && !paperOpen && !roadEd && !$('dialog[open]')) { e.preventDefault(); outsideEscape(false, menuKey(e)); return }
  if (e.key !== 'Escape' || world?.mouseEscaping || (OUT && e.repeat)) return
  if (paperOpen) closePaper()
  else if (OUT && !roadEd && !$('dialog[open]')) outsideEscape()
  else if (world?.walking) world.leaveWalk()
  else if (followKind || OUT) { world?.stopFollow(); followChip(null) }
})
// first person (world/firstperson.js): the car button on the right (F too) and the keys at the bottom; null: back on the map
// (the panel is put away while walking or driving, whatever prefs.panel says, and back as it was on the map)
// by touch (touch.js): on foot or at the wheel; over the map in the story there is only the way to the pause menu
let steering = null, touch = null
function touchUI() {
  touch ??= createTouch({ view: () => $('.gl3d') })
  touch.mode(paused ? null : steering && steering !== 'crash' && steering !== 'leave' ? steering : OUT ? 'above' : null)
}
function walkUI(st) {
  const game = $('.game')
  const immersive = !!st
  if (OUT) {
    document.body.classList.toggle('ute', immersive)
    outside?.tellParent({ walking: !!st, car: st?.mode === 'drive' ? st.carKind : null })
  }
  if (game.classList.contains('walking') !== immersive) {
    if (immersive && $('#panel').contains(document.activeElement)) document.activeElement.blur()
    game.classList.toggle('walking', immersive)
    $('#panel').inert = immersive
    setMapCover(mapCover())
  }
  const crashed = st?.mode === 'crash'
  steering = st?.mode ?? null
  // (Näste's van and bicycle have the buttons they have at the refinery; S1000RR has Wheelie instead of clutch: touch.js)
  if (steering === 'drive') steering = { van: 'van', truck: 'van', bike: 'ride', s1000rr: 'moto' }[st.carKind] ?? steering
  if (steering === 'boat') steering = 'bat'
  touchUI()
  const boat = st?.mode === 'boat', drive = st?.mode === 'drive' || boat
  // (on foot only beside a car of one's own; a crash shows no words at all)
  // (out of the boat only by the shore)
  $('#fpbar').hidden = crashed || (boat || !drive) && !st?.near
  if (!st || crashed) return
  $('#fpcar').setAttribute('aria-pressed', String(drive))
  const kind = boat ? 'bat' : drive ? st.carKind : st.near, bike = kind === 'bike', moto = kind === 's1000rr'
  $('#fpcart').textContent = drive ? (bike || moto) ? 'Kliv av' : 'Kliv ur' : bike ? 'Cykla' : 'Kör'
  // (both E and F get in; only F gets out)
  $('#fpcare').hidden = drive
}
$('#fpcar').addEventListener('click', e => { world?.toggleCar(); e.currentTarget.blur() })
// a car wrecked or stuck: black for a moment, in which it is stood on the road again (then), and light
function recoverUI(then) {
  const el = $('#black'), secs = reduce ? 0 : .35
  el.style.transitionDuration = `${secs}s`
  el.classList.add('on')
  later(() => { then(); later(() => el.classList.remove('on'), 180) }, secs * 1000 + 40)
}

// on foot on the map, by a way in: its prompt (null: none)
function doorUI(text) {
  $('#placeprompt').hidden = !text
  if (text) $('#placepromptt').textContent = text
}
$('#placeprompt').addEventListener('click', e => { world?.goIn(); e.currentTarget.blur() })

const loadState = createLoadState()
const setLoading = on => $('.game').classList.toggle('loading', on)
function renderLoad(snap) {
  if (isMapLoading(snap)) setLoading(true)
  else if (snap.error) setLoading(false)
  const loader = $('#loader')
  if (!loader) return
  loader.classList.toggle('err', snap.error)
  outside?.tellParent(snap.error ? { failed: true } : { progress: snap.pct / 100 })
  $('#loadmsg').textContent = snap.message
  const pct = $('#loadpct')
  if (pct) pct.textContent = `${snap.pct} %`
  const bar = $('#loadbar')
  if (bar) bar.setAttribute('aria-valuenow', String(snap.pct))
}
function hideLoader() {
  setLoading(false)
  const loader = $('#loader')
  if (!loader || loader.hidden) return
  // (in the game's frame the page round it has the pictures up, and takes them away: nothing of this one is to be seen)
  if (reduce || OUT) { loader.hidden = true; dropScenes(loader, true); return }
  loader.classList.add('out')
  let done = false
  const finish = () => { if (done) return; done = true; loader.hidden = true; dropScenes(loader, true) }
  loader.addEventListener('transitionend', e => { if (e.target === loader) finish() }, { once: true })
  setTimeout(finish, 700)
}
// the map editor's edits not yet saved to src/world/mapedits.json (developer mode only)
function mapEditsKept() {
  if (!DEV) return {}
  // (less those in the file since: taken.js)
  try { return lessTaken(JSON.parse(localStorage.getItem(MAP_EDITS) || '{}') || {}, TAKEN) } catch { return {} }
}
// (ms of each frame: with this much for the building a film is playing over the house, story/main.js PACE)
const UNSEEN = 20
// (the page's next frame, not this one's: Firefox gives a hidden frame hardly any. Let go of meanwhile, the building stops there)
const pageFrame = fn => { if (!window.frameElement?.isConnected) return; if (parent.document.hidden) setTimeout(fn, 16); else parent.requestAnimationFrame(() => fn()) }
const nextFrame = () => new Promise(r => requestAnimationFrame(r))

const engine = createEngineSound(engineAudio)
// Näste's own out on the map sound as they do at the refinery: the diesel (loaded with the van or the truck), the horn, the
// bell, the air brake and the freewheel (ridesound.js, loaded with any of them)
let diesel = null, rides = null, boatSound = null
const motor = { rpm: 0, load: 0, speed: 0, slack: 0, outside: false, pitch: 1 }
function rideSound(car, cockpit, distance) {
  const mine = car && !distance ? car : null, truck = mine?.kind === 'truck', van = truck || mine?.kind === 'van'
  if (van && !diesel) diesel = import('../audio/vansound.js').then(m => { diesel = m.createVanSound(engineAudio) })
  if (mine && !rides) rides = import('../audio/ridesound.js').then(m => { rides = m.createRideSound(engineAudio) })
  if (van) { const b = mine.box; motor.pitch = truck ? .5 : 1; motor.rpm = b.rpm / motor.pitch; motor.load = b.load; motor.speed = Math.abs(mine.v) * 1.35 / 23; motor.slack = b.age < b.duration ? 1 : 0; motor.outside = !cockpit }
  diesel?.update?.(van ? motor : null)
  rides?.update?.(mine)
}
const cabinAudio = new URLSearchParams(location.search).has('cabinAudio')

async function boot() {
  if (OUT) outside = await import('../story/outside.js')
  renderLoad(loadState.snapshot())
  // what the player has done to the roads (S.roads, a list of actions by board): replayed on each board as it is built
  const plans = CHECK_PAGE ? {} : S.roads || {}
  try {
    // the world: the real map at about 1:6 (src/world/index.js), in a chunk of its own
    const worldCode = import('../world/index.js')
    worldCode.catch(() => {}) // (reported below, where it is awaited)
    // (the first picture, but never waiting long for it, and two frames, so it comes up before the world's work holds up the page.
    // In the game's frame they are up already, on the page round it: story/main.js)
    if (!OUT) { await showScenes($('#loader')); await nextFrame(); await nextFrame() }
    const { createWorld } = await worldCode
    world = await createWorld($('#mapbox'), {
      dark: OPEN && darkness(OPEN), tripText,
      // (a level one can travel to says so)
      tip: (kind, h) => { const t = tip(kind, h); return t && world?.guest?.travels(kind) ? `${t}<i>Klicka för att åka hit</i>` : t },
      onFollow: followChip,
      onThing: thingPressed,
      onWalk: walkUI,
      onMouseLock: ({ wanted, locked }) => {
        if (OUT && outsideLocked && wanted && !locked) outsideEscape(true)
        outsideLocked = locked },
      onDoor: doorUI,
      onTalk: talkTo,
      onRecover: recoverUI,
      onDrive: (car, cockpit, distance) => {
        if (car) preloadCrashAudio()
        const ride = car && drivetrain(car.kind).plain
        rideSound(ride ? car : null, cockpit, distance)
        engine.update(ride ? null : car, cockpit || (cabinAudio && !distance), distance)
      },
      onBoat: boat => {
        if (boat && !boatSound) boatSound = import('../audio/boatsound.js').then(m => { boatSound = m.createBoatSound(engineAudio) })
        boatSound?.update?.(boat, BOAT.top)
      },
      onImpact: imp => sfx(imp.fatal ? 'carCrash' : 'carBump', imp.severity),
      onSplash: k => sfx('carSplash', k),
      // the raggare's meetup at Kungsporten (vehicles.js): only the news
      onMeet: place => { const N = MEET_NEWS[place] ?? MEET_NEWS.kungsporten; news(N[Math.floor(Math.random() * N.length)]) },
      // Ville's taxi overtook blind and a car coming the other way ended in the ditch (vehicles.js): the toll, and the paper
      onVilleCrash: () => {
        if (!villeCrash(S)) return
        sfx('crash'); note(S.paper, 'flags', 'villekrasch')
        news(`Ville körde om i full fart och en mötande bil hamnade i diket. Två döda. −${VILLE_CRASH_INFL} inflytande, och ${councilOn(S) ? 'fullmäktige är upprört' : 'byborna är rasande'}.`)
        later(() => extraEdition(s => s.flags.includes('villekrasch')), 4000)
        afterChange()
      },
      // (the map editor, developer mode: its edits kept in the browser until saved to the file, junctionedit.js)
      onMapAdding: on => jed.mapAdding(on),
      onMapLift: dy => mck.lift(dy),
      onMapChoose: t => mck.chosen(t),
      onMapSay: t => mck.says(t),
      onMapDraw: s => { jed.mapDrawn(s); mck.drawn(s) },
      onMapMark: pts => mck.marked(pts),
      onMapEdit: local => { try { localStorage.setItem(MAP_EDITS, JSON.stringify(local)) } catch { /* full */ } jed.mapChanged(); mck.changed() },
      onRailDone: () => news('Östbanan är klar! 23 minuter till Helsingfors.'),
      // the train to Lovisa and back (click Borgå station, or Lovisa station to come home)
      // (byCar: the panel with the train may not be there yet, so it is told as news)
      onTravelError: (failed, byCar) => { if (byCar) news('Lovisa kunde inte laddas, så du står vid E18 i Borgå igen. Kör dit en gång till för att försöka på nytt.'); else $('#travelError').hidden = !failed },
      onTravel: () => sfx('train'),
      // (byCar: along the E18, tripdrive.js)
      onMap: (m, byCar) => {
        if (roadEd) closeRoads() // (the editor works on the board it was opened on)
        onMain = m !== 'lovisa'
        travelButton()
        $('#golovisab').textContent = onMain ? 'Åk till Lovisa' : 'Tillbaka till Borgå'
        $('#golovisac').textContent = onMain ? 'Tåget från Borgå station' : 'Tåget från Lovisa station'
        if (m === 'lovisa' && !lovisaSeen) { lovisaSeen = true; news(byCar ? 'E18 går hela vägen till Lovisa.' : 'Östbanan går hela vägen till Lovisa.') }
      },
    }, { ...(AHEAD && { breathe: createBreather(() => pace, { frame: pageFrame }) }), ...(OUT && { fenceHoles: [outside.HOLE] }), reduceMotion: reduce, carView, autoFollow: prefs.autoFollow, dynamicRes: prefs.dynamicRes, quality, forceWebGL: bootRenderer === 'webgl', ...worldClimate(CLOCK, heldNow()), ...(arriving && { weather: heldNow().weather ?? 'clear' }), ...(CHECK_PAGE && { time: 'day', season: 'summer', weather: 'clear' }), cover: mapCover(), things: CHECK_PAGE ? [] : things(S), roads: plans, mapEdits: mapEditsKept(), onProgress: (_m, p) => renderLoad(loadState.update(undefined, p)) })
    // (developer mode: shift-click a truck to send it to its depot, a bus to the bus station)
    world.setDev?.(DEV)
    setDebug()
    if (paused && !arriving) world.paused = true
    setMapCover = (c, now) => world.setCover(c, now)
  } catch (err) {
    console.error(err)
    // A renderer or network failure says nothing about either board's saved edits.
    renderLoad(loadState.fail('Kartan kunde inte laddas. Du kan fortsätta spela i panelen.'))
    dropScenes($('#loader'), true)
    $('#fallback').hidden = false
    $('#golovisa').disabled = true
    return
  }
  if (import.meta.env.DEV) { window.__world = world; window.__sound = bedLevels }
  drawWorld()
  if (OUT) await comeOut(new URLSearchParams(location.search))
  // (drawn for the first time now, which holds up the page for a moment, only if nobody notices)
  if (AHEAD && paused && pace >= UNSEEN) { world.paused = false; await drawn(2); world.paused = paused }
  // (the first picture of the way here, whole, before anybody sees it)
  if (arriving) {
    const t0 = performance.now(), over = () => performance.now() - t0
    await drawn(4); while (world.info.waiting && over() < 2e4) await drawn(2)
    // (and the forest as it is close up, where the camera comes to and then here: none of it grows once it is seen)
    const most = over() + GROW
    for (const end of [true, false]) { if (arriving) hover(end); await drawn(3); while (arriving && world.info.planting && over() < most) await drawn(2) }
    if (arriving && paused) world.paused = true
  }
  renderLoad(loadState.finish())
  booted = true
  // wait two animation frames so initial LOD chunks, forest and shaders have rendered before lifting the veil
  await nextFrame()
  await nextFrame()
  hideLoader()
  if (OUT) outside.tellParent({ ready: true })
  touchUI()
  // the junction editor's own page (map.html?dev&korsningar[=K12]): the editor beside the map, the game's panels hidden
  if (DEV && JED_PAGE != null) jed.page(JED_PAGE)
  if (CHECK_PAGE) mck.page()
}

// ---------- actions ----------
$('#retryMap').addEventListener('click', () => { save(); location.reload() })
let forkTimer = 0
// at: where on the map it was put down (none: the game finds it a place, placed.js)
function buyUnit(id, at = null) {
  // (who votes for it, before it makes them angry)
  const yes = POLITICIANS.filter((_, i) => !councilOn(S) || votesYes(S, i))
  if (!buy(S, id, at)) return false
  note(S.paper, 'buy', id); sfx('buy')
  if (S.own[id] === 1 && FIRST[id]) news(FIRST[id])
  else if (id === 'dc') news(`${yes[(S.own.dc - 1) % yes.length]} röstar ja. Googol bygger datacenter nummer ${S.own.dc}.`)
  afterChange()
  return true
}
function buyProject(id, at = null) {
  const pr = PROJECTS.find(x => x.id === id)
  if (!project(S, id, at)) return false
  armedFork = null
  note(S.paper, 'proj', id); sfx('project')
  // (Radio Gupi after Hammars has sunk: the builders forget the mast)
  if (id === 'p_gupi' && S.gupiLate > 0) note(S.paper, 'flags', 'gupiGlomd')
  news(id === 'p_gupi' && S.gupiLate > 0 ? GUPI_FORGOT : MSG[id] ?? pr.n); afterChange(); world?.project(id)
  // the fork gets an extra edition
  if (pr.fork) later(() => extraEdition(s => s.proj.includes(id)), 6000)
  if (id === 'p_flyg') win()
  return true
}
// What is picked in the menu comes in hand, and is paid for as it is put down on the map (placemode.js). Where that can't
// be done (no map, Lovisa on show, first person) it is bought at once
const nameOf = kind => NAMES[kind] ?? BUILD.find(b => b.id === kind)?.n ?? PROJECTS.find(p => p.id === kind)?.n ?? NICE.find(n => n.id === kind)?.n ?? ''
placeMode = createPlaceMode({
  bar: $('#putbar'),
  start: (kind, on, moved) => booted ? world?.place(kind, on, moved) ?? null : null,
  // (a phone's panel lies over the map)
  fold: (() => { let was = false; return on => { if (!PHONE.matches) return; if (on) { was = panelShown; if (was) setPanel(false) } else if (was) { was = false; setPanel(true) } } })(),
  rows: () => document.querySelectorAll('[data-b],[data-p],[data-n]'),
})
function pick(kind, unit, keys) {
  if (placeMode.kind === kind) return placeMode.end()
  const put = at => unit ? (buyUnit(kind, at) ? canBuy(S, kind) : null) : buyProject(kind, at) ? false : null
  if (!placeMode.take({ kind, name: nameOf(kind), put }, { keys })) put(null)
}
// the same for what calms a village. Without the map it goes to the angriest one
function pickNice(kind, keys) {
  if (placeMode.kind === kind) return placeMode.end()
  const put = at => {
    const v = VILLAGES.find(v => v.id === angriest(S).id), by = nice(S, kind, at ?? { x: v.x, z: v.z, a: 0 })
    if (!by) return null
    if (kind === 'grill') note(S.paper, 'fest')
    sfx(kind === 'grill' ? 'party' : 'project'); afterChange()
    return false
  }
  if (!placeMode.take({ kind, name: nameOf(kind), put }, { keys })) put(null)
}
// something that stands on the map was pressed (id; null: anything else)
function thingPressed(id) {
  const t = id == null ? null : thing(S, id)
  if (!t || !movable(t.kind) || (t.kind === 'p_benkku' && S.benkkuDown)) return placeMode.choose(null)
  const name = nameOf(t.kind)
  placeMode.choose({ name, move: () => placeMode.take({ kind: t.kind, name, put: at => { if (move(S, id, at)) { sfx('buy'); afterChange(); return false } return null } }, { thing: t }) })
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-b]'), p = e.target.closest('[data-p]'), n = e.target.closest('[data-n]')
  if (n && canNice(S, n.dataset.n)) pickNice(n.dataset.n, !e.detail)
  // (detail 0: by Enter or Space)
  if (b) { if (canBuy(S, b.dataset.b)) pick(b.dataset.b, true, !e.detail) } else if (p) {
    const id = p.dataset.p, pr = PROJECTS.find(x => x.id === id)
    if (!canProject(S, pr)) return
    // choosing a route takes two clicks: there is no way back
    if (pr.fork && armedFork !== id) {
      armedFork = id; update()
      delays.cancel(forkTimer)
      forkTimer = later(() => { armedFork = null; update() }, 4000)
      return
    }
    pick(id, false, !e.detail)
  }
})
// what each councillor does with an envelope
const TAKES = [
  'Bengt Brännvinsson stoppar kuvertet i innerfickan.',
  'Pirjo Pykälä tar emot kuvertet.',
  'Ulf Ulfsson tar emot kuvertet.',
  'Rauno Rahakas tar emot kuvertet.',
]
function giveKuvert(i) {
  const g = bribe(S, i)
  if (!g) return
  note(S.paper, 'kuvert'); sfx('kuvert')
  news(councilOn(S) ? `${TAKES[i]} +${g} inflytande.` : `${POLITICIANS[(S.kuvert - 1) % POLITICIANS.length]} tar emot ett kuvert. +${g} inflytande.`)
  afterChange()
  world?.kuvert().then(inGame(p => world.pop(p, `+${g} inflytande`, 'infl')))
}
$('#kuvert').addEventListener('click', () => giveKuvert(0))
$('#council').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) giveKuvert(+b.dataset.k) })
$('#gods').addEventListener('click', e => {
  if (e.target.id === 'gyes' && acceptOffer(S)) {
    note(S.paper, 'gods'); sfx('train')
    news(`Du lånar ut ${S.contract.n} tåg till Neste. De kör ${CARGO_TO[S.contract.cargo]}.`)
    afterChange()
  }
  if (e.target.id === 'gno' && declineOffer(S)) { news('Du tackar nej.'); afterChange() }
})
$('#haxjob').addEventListener('click', e => {
  if (e.target.id === 'hyes' && acceptGravel(S)) {
    const j = S.gravel.job
    sfx('buy'); news(j.place === 'hax' ? (haxRisky(S) ? 'En dumper kör grus till Hax.' : 'En dumper kör grus till Hax, på ny asfalt.') : `En dumper kör grus till ${j.where}.`)
    if (j.place === 'hax') world?.haxGo(HAX_TRIP)
    afterChange()
  }
  if (e.target.id === 'hno' && declineGravel(S)) { news('Du tackar nej.'); afterChange() }
})
$('#lfest').addEventListener('click', () => {
  if (lfest(S)) { note(S.paper, 'flags', 'lfest'); sfx('party'); news('Kräftskiva på Lovisa torg!'); afterChange() }
})
$('#sop').addEventListener('click', e => {
  if (e.target.id === 'syes') {
    const o = S.sop.offer
    if (o && acceptSop(S)) { sfx('buy'); news(`${o.n} sopbilar kör ${o.from}s sopor till Valkom.`); afterChange() }
  }
  if (e.target.id === 'sno' && declineSop(S)) { news('Du tackar nej.'); afterChange() }
})
// the train to Lovisa, or back to Borgå
$('#golovisa').addEventListener('click', () => world?.travel(onMain ? 'lovisa' : 'main'))
$('#klag').addEventListener('click', e => {
  if (e.target.id === 'kyes') {
    const o = S.klag.offer
    if (o && cleanUp(S)) { sfx('buy'); news('Du skickar en städpatrull till Valkom.'); afterChange() }
  }
  if (e.target.id === 'kno' && ignoreKlag(S)) { klagged(); afterChange() }
})
// a complaint ignored (or left to run out) ends up in Borgåbladet
function klagged() {
  const o = S.klag.last
  note(S.paper, 'flags', 'klag')
  news(`Ingen bryr sig om ${o.from}s klagomål. Lovisa blir argare.`)
}
$('#annons').addEventListener('click', () => {
  if (advertise(S)) {
    note(S.paper, 'annons'); sfx('paper')
    news(S.ads <= 2 ? 'Du köper en helsidesannons i Borgåbladet.'
      : 'Du köper en helsidesannons till.')
    afterChange()
  }
})
$('#strom').addEventListener('click', () => {
  if (toggleStrom(S)) {
    news(stromOn(S) ? 'Du betalar underhållet av fisktrappan i Strömsberg igen.'
      : 'Du slutar betala för fisktrappan i Strömsberg.')
    afterChange()
  }
})
$('#laxfest').addEventListener('click', () => {
  if (laxfest(S)) {
    note(S.paper, 'flags', 'laxfest'); sfx('party')
    news('Laxfest i Saxby!')
    afterChange(); world?.laxfest()
  }
})
// what a village wants gone, and what it says about it: the worst thing near it first
const villageName = id => VILLAGES.find(v => v.id === id).n
const wants = id => villageCauses(S, id).slice(0, 2).map(([k]) => nameOf(k)).filter(Boolean)
const protestNews = id => { const w = wants(id); return w.length ? `${villageName(id)} blockerar vägen. De är arga på: ${w.join(' och ')}.` : `${villageName(id)} blockerar vägen.` }
// somebody on the map speaks: their name and their words, for a few seconds
let sayTimer = 0
function mapSay(who, words) {
  const el = $('#mapsay')
  el.querySelector('b').textContent = who; el.querySelector('span').textContent = words; el.hidden = false
  delays.cancel(sayTimer)
  sayTimer = later(() => { el.hidden = true }, 5000)
}
// the player goes up to them on foot and talks
function talkTo(id) {
  if (!talk(S, id)) return
  const w = wants(id)
  mapSay(villageName(id), w.length ? `${w[0]}? Inte i vår by!` : 'Låt vår by vara ifred!')
  afterChange()
}
// what Ville says when he comes back from Gupittaa with nothing
// the raggare's meetups at Kungsporten (the map's old cars, vehicles.js meetStep)
const MEET_NEWS = {
  kungsporten: [
    'Raggarträff på Kungsportens parkering!',
    'Raggarna samlas vid Kungsporten igen.',
    'Det mullrar vid Kungsporten: raggarträff.',
  ],
  snigel: [
    'Raggarträff på Snigels nya parkering!',
    'Raggarna har hittat Snigel.',
    'Snigel bjuder raggarna på kaffe så länge de inte varvar vid pumparna.',
  ],
}
const VILLE_LOST_NEWS = [
  'Ville är tillbaka från Gupittaa utan portföljen. Inflytande: noll.',
  'Ville kom hem med en ny tatuering och ett kvitto på 40 kebaber.',
  'Ville tog fel tåg och hamnade i Nådendal.',
]
// how long the cars cruise on the map (the game's effect is instant)
const CRUISE_SHOW = 45
$('#cruise').addEventListener('click', () => {
  if (cruise(S)) {
    note(S.paper, 'flags', 'cruise'); sfx('party')
    news('Nattcruising i Kreppelby!')
    afterChange(); world?.cruise(CRUISE_SHOW)
    cruiseMusic = CRUISE_SHOW; followChip(followKind, followObj)
  }
})
$('#ville').addEventListener('click', () => {
  if (sendVille(S)) {
    sfx('kuvert')
    news(`Ville kör till Gupittaa med en portfölj i baksätet. Han är tillbaka om ${VILLE_TRIP} sekunder.`)
    afterChange()
  }
})
$('#dinner').addEventListener('click', () => {
  if (dinner(S)) { note(S.paper, 'dinner'); sfx('dinner'); news(DINNER[(S.dinner - 1) % DINNER.length]); afterChange(); world?.dinner() }
})
// played again from an ending
function restart() {
  // (in the story the whole game begins again: story/main.js startOver)
  if (OUT) return outside?.tellParent({ again: true })
  // a new game has the map's own roads: a board built from the player's roads is built again
  if (Object.keys(S.roads || {}).length) { S = newGame(); save(); location.reload(); return }
  placeMode.end()
  world?.travel('main', true)
  S = newGame(); armedFork = null; airState = null; sig = ''; wasCouncil = false; boycott = false; digging = false; dumpWas = 'work'; laxWas = false; jailing = false
  riotWas = false; gupiWaiting = false; lovisaSeen = false; newsRead = null
  if (cruiseMusic > 0) { cruiseMusic = 0; followChip(null) }
  $('#travelError').hidden = true
  $('#ov').hidden = true; paperOpen = false
  start()
  afterChange()
  world?.home()
}
// (params: what the story's page says as the player comes out, outing.js)
function start(params = new URLSearchParams(location.search)) {
  for (const kind of params.get('have')?.split(',') ?? []) have.add(kind)
  startMoney(S)
  // (by itself, for tools, there is no story to play)
  if (!OUT || params.get('all') === '1' && arriving !== 'rise') S.naste = true
  if (arriving !== 'rise' && params.get('gift') === '1') gift()
  // (and what has been won in the story's levels since last time: story/state.js payRun)
  const won = collect(S, +params.get('prizes'))
  if (won) { news(`Tjusterby Hö har fått ${eur(won)} i prispengar.`); save() }
}
// the cult's donation, once its mission is done
function gift() {
  if (donate(S)) { news(`Tjusterby Hö har fått en gåva på ${eur(DONATION)} av en anonym givare i Sköldvik.`); save() }
}
function afterChange() { update(); drawWorld(); save() }

// ---------- map tools ----------
$('#travel').addEventListener('click', () => world?.travel('main'))

// ---------- ledger: sticky compact bank & collapsible sections ----------
const panelEl = $('#panel')
panelEl.addEventListener('scroll', () => {
  const y = panelEl.scrollTop
  if (y > 90) panelEl.classList.add('scrolled')
  else if (y < 24) panelEl.classList.remove('scrolled')
}, { passive: true })
for (const btn of panelEl.querySelectorAll('.sec .sech')) {
  const sec = btn.closest('.sec'), id = sec.id
  const setFold = on => { sec.classList.toggle('collapsed', on); btn.setAttribute('aria-expanded', String(!on)) }
  if (id && prefs.folded[id]) setFold(true)
  btn.addEventListener('click', () => {
    const next = !sec.classList.contains('collapsed')
    setFold(next)
    if (id) { if (next) prefs.folded[id] = true; else delete prefs.folded[id]; savePrefs() }
  })
}

// ---------- the road tools (Vägbygge) ----------
// Build, rebuild and bulldoze roads on the board on show (world/roadtool.js, on the road network of world/roadgraph.js),
// live. Free for now. Each change is saved with the game (S.roads: a list of actions by board) and replayed on load.
let roadEd = null
const rbox = $('#roadbox')
function roadUi(st) {
  for (const b of rbox.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(b.dataset.tool === st.tool))
  for (const b of rbox.querySelectorAll('[data-type]')) b.setAttribute('aria-pressed', String(b.dataset.type === st.type))
  $('.roadbox .kinds').hidden = st.tool === 'bulldoze'
}
function roadStatus(text, bad) { const p = $('#rstatus'); p.textContent = text; p.classList.toggle('bad', !!bad) }
function roadAct(a) {
  S.roads = { ...S.roads }
  S.roads[roadEd.board] = [...(S.roads[roadEd.board] || []), a]
  save()
}
function openRoads() {
  if (!world || roadEd) return
  roadEd = world.openRoads({ status: roadStatus, change: roadUi, act: a => roadAct(a) })
  rbox.hidden = false
  roadUi(roadEd.state())
}
function closeRoads() {
  world?.closeRoads(); roadEd = null
  rbox.hidden = true
}
rbox.addEventListener('click', e => {
  const b = e.target.closest('button')
  if (!b || !roadEd) return
  if (b.dataset.tool) roadEd.setTool(b.dataset.tool)
  else if (b.dataset.type) roadEd.setType(b.dataset.type)
})
$('#rcancel').addEventListener('click', closeRoads)
// every road on this board back as the map has it: the saved changes go, and the board is built again
$('#rreset').addEventListener('click', () => {
  if (!roadEd || !S.roads?.[roadEd.board]?.length) return roadStatus('Vägarna är redan som på kartan.')
  if (!confirm('Riva allt du byggt och återställa kartans egna vägar? Kartan laddas om.')) return
  S.roads = { ...S.roads }; delete S.roads[roadEd.board]; save()
  renderLoad(loadState.reset('Återställer vägarna'))
  $('#loader').classList.remove('out', 'err')
  $('#loader').hidden = false
  location.reload()
})

// ---------- frame rate ----------
// (the map counts it once a second: world/index.js api.fps)
setInterval(() => {
  if (!world?.fps || CHECK_PAGE) return
  // (out on the map in the story: its page shows it)
  if (OUT) { outside?.tellParent({ fps: world.fps }); return }
  // (the map by itself, for development: the same counter, from the same setting)
  $('#fps').hidden = prefs.storyFps === 'off'
  $('#fps').textContent = `${world.fps} fps`
}, 500)

// ---------- speedometer ----------
// while driving in first person and seeing the car from outside, words alone like the other notices (speedo.js: what
// they say). Only written when it changes
setInterval(() => {
  const say = speedo(world?.driveSpeed ?? null, world?.driveBox, world?.cockpit)
  hidden($('#speed'), !say)
  if (!say) return
  text($('#speedv'), say.speed)
  text($('#speedg'), say.gear)
  text($('#speedm'), say.systems)
}, 100)

// ---------- debug mode ----------
// Felsökningsläge (src/devtools/debug.js): only in developer mode, whose tools in the pause menu (story/devtools.js) have its
// switch and the stress test; saved in prefs.debug. The collision boxes on the map and a
// readout in the corner (#dbg), refreshed twice a second while it is on
// (the readout folds away with its header's button, #dbgfold; prefs.debugFold keeps that)
let dbgTimer = 0
function setDebug() {
  const on = debugOn(DEV, prefs), box = $('#dbg')
  // (no bad ending while debugging: game.js S.noEnd; also set each tick)
  S.noEnd = on
  world?.setDebug?.(on)
  // (the stress test: more vehicles than normal play's caps, caps.js; only in debug mode)
  world?.setStress?.(on ? stressOf(prefs) : 1)
  drawWorld()
  box.hidden = !on
  // (the game's build and project buttons put away: the game is endless then anyway; style.css)
  document.body.classList.toggle('dbgmode', on)
  // (folded to start with on a phone, where it would cover most of the map)
  foldDebug(prefs.debugFold ?? matchMedia('(max-width:820px)').matches)
  clearInterval(dbgTimer)
  if (!on) { $('#jedlg')?.close(); return }
  drawDebug(); dbgTimer = setInterval(drawDebug, 500)
}
function drawDebug() {
  if (prefs.debugFold) return
  const st = world?.debugStats?.(HELD)
  // (the junction the tools act on, and how many were summoned there)
  const j = world?.debugSelected?.(), n = world?.debugSummoned?.() ?? 0
  $('#dbgtext').textContent = [`Verktygen gäller ${j ? `${j.id}: ${j.name}` : 'ingen korsning (flytta vyn till en)'}${n ? ` · ${n} tillkallade` : ''}`, ...debugLines(st, st?.sel)].join('\n')
}
function foldDebug(fold) {
  prefs.debugFold = fold
  $('#dbg').classList.toggle('fold', fold)
  $('#dbgfold').setAttribute('aria-expanded', String(!fold))
  $('#dbgfold').title = fold ? 'Visa felsökningen' : 'Dölj felsökningen'
  $('#dbgfh').textContent = fold ? 'Visa' : 'Dölj'
}
$('#dbgfold').addEventListener('click', () => { foldDebug(!prefs.debugFold); savePrefs(); drawDebug() })
// the traffic log (src/devtools/debuglog.js): saved as a JSON file with instructions for whoever reads it, and the game's state
// (first asking the person what they saw: their own words go at the top of the file, details)
const dbgDlg = $('#dbgdlg')
// (two steps: what they saw, then the log itself to copy, or to download where the page may: an app's web view may not)
// The picture of the map (world.debugShot: the view with the vehicles' ids and the junctions' K tags drawn in) is taken
// the moment Spara trafiklogg is chosen, as the person saw it, and offered beside the log under the same name (.jpg), its
// name in the log (details.screenshot); shared together where the page may (a phone's share sheet)
let dbgLog = null, dbgShot = null, dbgStamp = ''
const dbgStep = out => { $('#dbgform').hidden = out; $('#dbgout').hidden = !out; if (!out) { dbgLog = null; $('#dbgjson').value = ''; $('#dbgcopied').textContent = '' } }
const dbgName = ext => `tjusterby-trafiklogg-${dbgStamp}.${ext}`
const dbgFiles = async () => [
  new File([JSON.stringify(dbgLog, null, 1)], dbgName('json'), { type: 'application/json' }),
  ...(dbgShot ? [new File([await (await fetch(dbgShot)).blob()], dbgName('jpg'), { type: 'image/jpeg' })] : []),
]
const dbgDownload = (blob, name) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
function saveLog() {
  if (!world?.debugLog) return
  try { dbgShot = world.debugShot?.() ?? null } catch { dbgShot = null }
  const sel = world.debugStats?.(HELD)?.sel
  $('#dbgfollowed').textContent = sel ? `Du följer ${sel.name}${sel.id ? ` (${sel.id})` : ''}: det kommer med i loggen.` : ''
  dbgStep(false)
  dbgDlg.showModal()
  $('#dbgdetails').focus()
}
for (const b of ['#dbgcancel', '#dbgcancelx', '#dbgdone']) $(b).addEventListener('click', () => dbgDlg.close())
dbgDlg.addEventListener('close', () => dbgStep(false))
$('#dbgform').addEventListener('submit', e => {
  e.preventDefault()
  const text = $('#dbgdetails').value.trim()
  if (!text) return
  const data = world?.debugLog?.({ game: { own: S.own, route: S.route ?? null, ang: Math.round(angriest(S).a) } }, text)
  if (!data) return
  dbgStamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)
  if (data.details) data.details.screenshot = dbgShot ? dbgName('jpg') : null
  dbgLog = data
  $('#dbgjson').value = JSON.stringify(data)
  $('#dbgshotfig').hidden = $('#dbgimgdl').hidden = !dbgShot
  if (dbgShot) $('#dbgimg').src = dbgShot
  $('#dbgshare').hidden = !(navigator.canShare && navigator.canShare({ files: [new File([''], 'x.json', { type: 'application/json' })] }))
  $('#dbgdetails').value = ''
  dbgStep(true)
  $('#dbgcopy').focus()
})
$('#dbgcopy').addEventListener('click', async () => {
  const ta = $('#dbgjson'), say = t => { $('#dbgcopied').textContent = t }
  try { await navigator.clipboard.writeText(ta.value); say('Kopierad. Klistra in den i chatten.'); return } catch { /* no clipboard here: select it instead */ }
  ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length)
  let ok = false
  try { ok = document.execCommand('copy') } catch { ok = false }
  say(ok ? 'Kopierad. Klistra in den i chatten.' : 'Kunde inte kopiera. Texten är markerad: håll fingret på den och välj Kopiera.')
})
$('#dbgdl').addEventListener('click', () => { if (dbgLog) dbgDownload(new Blob([JSON.stringify(dbgLog, null, 1)], { type: 'application/json' }), dbgName('json')) })
$('#dbgimgdl').addEventListener('click', async () => { if (dbgShot) dbgDownload(await (await fetch(dbgShot)).blob(), dbgName('jpg')) })
$('#dbgshare').addEventListener('click', async () => {
  if (!dbgLog) return
  try { await navigator.share({ files: await dbgFiles(), title: 'Tjusterby trafiklogg' }) } catch { /* cancelled, or not allowed here */ }
})
// the junction editor (src/devtools/junctionedit.js): the junction the tools act on, drawn from above and tuned live
const jed = junctionEditor({ $, world: () => world, dev: DEV })
const mck = mapCheck({ $, world: () => world })
// developer mode's tools that work on the map itself, chosen in the pause menu (story/devtools.js MAP_TOOLS, TRAFFIC_TOOLS)
const summon = (kind, n) => () => world?.debugSummon?.(kind, n)
const DEV_TOOLS = {
  roads: () => openRoads(),
  junction: () => jed.open(),
  lastbil: summon('lastbil', 10), buss: summon('buss', 10), dumper: summon('dumper', 10), bil: summon('bil', 20),
  queue: () => world?.debugQueueAll?.(8),
  forward: () => world?.debugStep?.(30, .1),
  unsummon: () => world?.debugUnsummon?.(),
  log: saveLog,
  clear: () => world?.debugLogClear?.(),
}
function devTool(id) {
  if (!DEV || !Object.hasOwn(DEV_TOOLS, id)) return
  DEV_TOOLS[id]()
  drawDebug()
}

// ---------- the good ending ----------
function win() {
  keepEnding()
  airState = 'building'; drawWorld()
  const done = world ? world.buildAirport() : new Promise(r => setTimeout(r, 600))
  done.then(inGame(() => {
    airState = 'done'; drawWorld(); sfx('win')
    news('Helsingfors-Tjusterby flygplats är invigd!')
    save()
    later(showWin, reduce || !world ? 300 : 11000)
  }))
}
const score = extra => `<div class="score"><div><b>${mmss(S.wonAt || S.t)}</b>speltid</div><div><b>${S.kuvert}</b>kuvert</div>${extra}</div>${secretRow()}`
// once every ending has been reached: the secret film (nothing hints at it here before that)
const secretRow = () => {
  keepEnding() // (a game that ended before the endings were kept)
  return SECRET_FILM && allEndings(endings) ? '<button class="btn secret" id="secret" type="button">Visa den hemliga filmen</button>' : ''
}
function showSecret() {
  const v = document.createElement('video')
  v.className = 'secretfilm'; v.src = import.meta.env.BASE_URL + SECRET_FILM; v.controls = true; v.playsInline = true
  const back = document.activeElement
  const close = () => { v.pause(); v.remove(); removeEventListener('keydown', esc, true); setVols(); back?.focus() }
  const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close() } }
  v.addEventListener('ended', close); v.addEventListener('error', close)
  addEventListener('keydown', esc, true)
  setVolume({ master: 0 })
  document.body.append(v); v.focus()
  v.play().catch(() => { /* its own controls start it */ })
}
function showWin() {
  paperOpen = false
  $('#ov').innerHTML = `<div class="paper" role="dialog" aria-modal="true" aria-labelledby="wh">
    <div class="mast">Borgåbladet</div>
    <div class="dl"><span>Extranummer</span><span>Nr ${S.paper.no + 1}</span><span>2,50 €</span></div>
    <div class="stamp">BRA SLUT</div>
    <h2 id="wh">Flygplatsen i Tjusterby är invigd</h2>
    <p>Östbanan tar resenärerna till terminalen på 23 minuter, och första planet lyfter mot Tel Aviv över höfälten.</p>
    ${score(`<div><b>${eur(rate(S))}</b>per sekund</div>`)}
    <div class="two"><button class="btn" id="again" type="button">Spela igen</button><button class="btn ghost" id="stay" type="button">Titta på modellen</button></div></div>`
  $('#ov').hidden = false
  $('#again').focus()
}

// ---------- Albert's ending: Lovisa's riots went on too long ----------
function albert() {
  keepEnding()
  S.wonAt = S.t
  sfx('crash'); later(() => sfx('siren'), reduce ? 0 : 900)
  news('Albert har tagit sig in på Hästholmen. Det brinner i kärnkraftverket och i ditt datacenter.')
  afterChange()
  if (lovisaSeen) world?.albert()
  later(showAlbert, reduce || !world ? 600 : 9000)
}
function showAlbert() {
  paperOpen = false
  $('#ov').innerHTML = `<div class="paper bladet jail" role="dialog" aria-modal="true" aria-labelledby="ah">
    <div class="mast">Borgåbladet</div>
    <div class="dl"><span>Extranummer</span><span>Nr ${S.paper.no + 1}</span><span>2,50 €</span></div>
    <div class="stamp jailst">SABOTAGE</div>
    <div class="kick">Kravallerna i Lovisa</div>
    <h2 id="ah">Albert släckte Lovisa</h2>
    <p class="lead">Efter ${Math.round(ALBERT_T)} sekunder av kravaller på torget tog sig Albert, en arg Lovisabo, in på Hästholmen i natt. Kärnkraftverket står still och datacentret bredvid är utbränt. Ingen kom till skada, men Hökungens imperium går inte längre på någon ström. Strålningen ligger enligt Strålsäkerhetscentralen på normal nivå.</p>
    <p class="byline">Text: Nina Nyfiken</p>
    <div class="cols">
      <section><h3>Lovisaborna kommenterar</h3><ul>
        <li><b>Albert:</b> ”Jag sa att jag skulle stänga av det.”</li>
        <li><b>En granne i Valkom:</b> ”Nu luktar det rök i stället för sopor.”</li>
        <li><b>Lovisa stadsstyrelse:</b> ”Vi har aldrig fått något kuvert.”</li>
      </ul></section>
      <section><h3>Insändare</h3><blockquote><p>${S.klag.ignored ? `Jag ringde om soporna ${S.klag.ignored > 1 ? `${S.klag.ignored} gånger` : 'en gång'}. Ingen svarade.` : 'Han bjöd på kräftor.'}</p><cite>Fortfarande arg, Lovisa</cite></blockquote></section>
    </div>
    ${score(`<div><b>${S.lfests}</b>kräftskivor</div>`)}
    <div class="two"><button class="btn" id="again" type="button">Spela igen</button><button class="btn ghost" id="stay" type="button">Titta på modellen</button></div></div>`
  $('#ov').hidden = false
  $('#again').focus({ preventScroll: true })
}
// ---------- the Borgåbladet ending: the third exposé, and prison ----------
let jailing = false
function jail() {
  if (jailing) return
  jailing = true
  keepEnding()
  S.wonAt = S.t
  news('Borgåbladet avslöjar kuverten igen. Åklagaren har allt hon behöver.')
  afterChange()
  later(() => sfx('siren'), reduce ? 0 : 1200)
  later(() => { showJail(); sfx('clang') }, reduce || !world ? 600 : 7000)
}
// the sentence: eight months, and six weeks more for every envelope, up to the four years the law allows
function sentence() {
  const m = Math.min(48, 8 + Math.round(S.kuvert * 1.5)), y = Math.floor(m / 12), r = m % 12
  return [y ? `${y} år` : '', r ? `${r} månader` : ''].filter(Boolean).join(' och ')
}
const JAIL_PIC = `<svg class="jailpic" viewBox="0 0 400 220" role="img" aria-label="En fängelsecell med galler, en brits och en höbal som kudde">
  <defs><pattern id="brick" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#b9b3a6"/><path d="M0 .5H40M0 10.5H40M20 .5V10.5M.5 10.5V20M40 10.5V20" stroke="#8e887c" stroke-width="1.4"/></pattern></defs>
  <rect width="400" height="220" fill="url(#brick)"/>
  <rect y="170" width="400" height="50" fill="#6e6a62"/>
  <rect x="250" y="34" width="70" height="52" fill="#9fc4dc" stroke="#4a463e" stroke-width="4"/>
  <path d="M268 34V86M285 34V86M302 34V86" stroke="#3a3832" stroke-width="5"/>
  <path d="M70 60V96M78 60V96M86 60V96M94 60V96M60 70L104 86" stroke="#4a463e" stroke-width="2.4" stroke-linecap="round"/>
  <rect x="40" y="132" width="180" height="16" fill="#7a5a3a"/><rect x="40" y="122" width="180" height="12" fill="#e9e2d0"/>
  <path d="M48 148V172M212 148V172" stroke="#4a3a2a" stroke-width="6"/>
  <g transform="translate(64 108)"><rect width="46" height="24" rx="12" fill="#d8bf6a" stroke="#9a7f2a" stroke-width="2"/><path d="M8 4V20M16 3V21M30 3V21M38 4V20" stroke="#b39a46" stroke-width="2"/></g>
  <path d="M300 160h26v14h-26z" fill="#9aa3a8" stroke="#5a6066" stroke-width="2"/><path d="M326 164q9 2 0 8" fill="none" stroke="#5a6066" stroke-width="2.4"/>
  <g stroke="#2b2b2b" stroke-width="7">${Array.from({ length: 12 }, (_, i) => `<path d="M${16 + i * 34} 0V220"/>`).join('')}</g>
  <path d="M0 30H400M0 196H400" stroke="#2b2b2b" stroke-width="8"/>
</svg>`
function showJail() {
  paperOpen = false
  const dub = S.done.p_dubbel ? '' : S.route === 'ostbanan' ? ', dit tåget går, med byte' : ', dit det inte går något tåg'
  $('#ov').innerHTML = `<div class="paper bladet jail" role="dialog" aria-modal="true" aria-labelledby="jh">
    <div class="mast">Borgåbladet</div>
    <div class="dl"><span>Extranummer</span><span>Nr ${S.paper.no + 1}</span><span>2,50 €</span></div>
    <div class="stamp jailst">FÄNGELSE</div>
    <div class="kick">Andra avslöjandet</div>
    <h2 id="jh">Hökungen döms till fängelse</h2>
    <figure class="jailfig">${JAIL_PIC}<figcaption>Hökungens nya adress.</figcaption></figure>
    <p class="lead">Tingsrätten i Borgå dömde i dag Tjusterbys hökung till ${sentence()} fängelse för grovt givande av muta. Enligt domen har ${S.kuvert} bruna kuvert bytt ägare i stadshusets korridorer. Straffet avtjänas i Kervo fängelse${dub}.</p>
    <p class="byline">Text: Nina Nyfiken</p>
    <div class="cols">
      <section><h3>Fullmäktige kommenterar</h3><ul>
        <li><b>Bengt Brännvinsson:</b> ”Jag minns inga kuvert.”</li>
        <li><b>Rauno Rahakas:</b> ”Jag fick flest.”</li>
        <li><b>Greta Grönkvist:</b> ”Jag sa ju det.”</li>
      </ul></section>
      <section><h3>Insändare</h3><blockquote><p>Äntligen blev det tyst på höfälten.</p><cite>Utvilad, Tjusterby</cite></blockquote></section>
    </div>
    ${score(`<div><b>${S.exposed}</b>avslöjanden</div>`)}
    <div class="two"><button class="btn" id="again" type="button">Spela igen</button><button class="btn ghost" id="stay" type="button">Titta på modellen</button></div></div>`
  $('#ov').hidden = false
  $('#again').focus({ preventScroll: true })
}

$('#ov').addEventListener('click', e => {
  if (e.target.id === 'again') restart()
  if (e.target.id === 'secret') showSecret()
  if (e.target.id === 'stay') $('#ov').hidden = true
  if (e.target.id === 'pclose') closePaper()
})

// ---------- Borgåbladet ----------
let paperOpen = false // an edition is over the map
function newEdition(extra) {
  if (S.won || S.jailed) return
  const ed = publish(S, S.paper, extra)
  sfx('paper')
  news(`Borgåbladet${extra ? ', extranummer' : ` nr ${ed.no}`}: ”${ed.head}”`)
  save()
  return ed
}
// an extra edition, unless a regular one has carried the story already
function extraEdition(pending) { if (pending(S.paper.since)) newEdition(true) }
// the edition that is news in itself, over the map (the others are read on the computer at home)
function showPaper(ed) {
  paperOpen = true
  $('#ov').innerHTML = `<div class="paper bladet" role="dialog" aria-modal="true" aria-labelledby="ph">${paperPage(ed, '<button class="btn" id="pclose" type="button">Stäng</button>')}</div>`
  $('#ov').hidden = false
  $('#pclose').focus({ preventScroll: true })
}
function closePaper() { paperOpen = false; $('#ov').hidden = true }

// ---------- loops ----------
let last = performance.now(), wasCouncil = councilOn(S), boycott = blocked(S)
let digging = S.susp >= SUSP_DIG, dumpWas = dumpState(S), laxWas = laxFestDue(S)
setInterval(() => {
  const now = performance.now(), dt = Math.min(1, (now - last) / 1000)
  last = now
  // (nor does the game go on, or sound, on the map check's page)
  if (paused || CHECK_PAGE) return
  delays.step(dt * 1000)
  if (ticking > 0) ticking = Math.max(0, ticking - DONATION * dt / 1.6)
  // the soundscape follows the camera (world.hear); without the map there is only the wind
  const scape = booted ? world.hear(S.route === 'googol' ? S.own.dc : 0) : null
  ambient({
    night: scape ? scape.night : +(PINNED.time === 'night'), winter: scape ? scape.winter : +(PINNED.season === 'winter'), scape,
    trains: S.route === 'ostbanan' && S.own.tag > 0,
  }, dt)
  radioStep(dt)
  if (S.jailed) return
  // the reporter publishes the moment suspicion hits 100, before it has a chance to sink again
  // (debug mode: no bad ending, game.js S.noEnd)
  S.noEnd = debugOn(DEV, prefs)
  const exposed = exposeDue(S), adOn = S.adT > 0
  tick(S, dt)
  if (adOn && !S.adT) news('Annonsen i Borgåbladet är glömd.')
  if (DEV) devFill(S)
  // Jokerit's dump trucks: Pedro sabotages one, and the club is gone
  const jc = jokeritStep(S, dt).crash
  if (jc) {
    sfx('crash'); note(S.paper, 'flags', 'jokerit')
    news(`Pedro saboterade en lastbil! Jokerit-dumpern brann upp, och du har en dumper mindre${jc.infl ? `. Polisen ställer frågor: −${jc.infl} inflytande` : ''}.`)
    world?.jokeritCrash(jc.truck)
    later(() => { news('Jokerit har gått i konkurs!'); extraEdition(s => s.flags.includes('jokerit')) }, 5000)
    afterChange()
  }
  // the dump truck drivers' coffee (see dumpState)
  const dm = dumpState(S)
  if (dm !== dumpWas) {
    if (dm === 'tired') news('Dumperförarna har lagt av. Dumprarna står parkerade på Box Schakts gård tills de får en paus.')
    else if (dm === 'break') news('Kaffepaus! Dumprarna står vid Biltema i Kungsporten en minut.')
    else if (dumpWas === 'break') news('Kaffet är slut. Dumprarna kör igen.')
    dumpWas = dm; drawWorld()
  }
  // Benkku: the villagers have had enough
  const bk = benkkuStep(S, dt)
  if (bk.paid) { sfx('buy'); news(`Tel Aviv är imponerat av Benkku, och turisterna strömmar till: +${eur(bk.paid)}.`) }
  if (bk.fell) {
    sfx('crash'); note(S.paper, 'flags', 'benkku'); world?.benkkuFall()
    news(`Tjusterbyborna drog omkull Benkku. ${councilOn(S) ? 'Fullmäktige rasar över kaoset' : 'Kaoset sprider sig i byn'}, och halva ditt inflytande är borta.`)
    later(() => extraEdition(s => s.flags.includes('benkku')), 4000)
    afterChange()
  }
  // the salmon: a Laxfest can be held
  if (laxFestDue(S) !== laxWas) { laxWas = laxFestDue(S); if (laxWas) { sfx('paper'); news(`Laxen är tillbaka! ${LAX_FEST[S.laxFests]} laxar har klättrat upp för fisktrappan i Strömsberg.`) } afterChange() }
  // Ville back from Gupittaa
  const vs = villeStep(S, dt)
  if (vs?.infl) { sfx('buy'); note(S.paper, 'flags', 'ville'); news(`Ville är tillbaka från Gupittaa. Styrelsen är med på noterna: +${vs.infl} inflytande.`); afterChange() }
  if (vs?.lost) { sfx('crash'); news(VILLE_LOST_NEWS[(S.villeLost - 1) % VILLE_LOST_NEWS.length]); afterChange() }
  // gravel orders, and the Hax road
  const hx = gravelStep(S, dt)
  if (hx.offered) { sfx('paper'); news(`Telefonen ringer: ${S.gravel.offer.from} vill ha grus, ${eur(S.gravel.offer.pay)}. Svara inom ${GRAVEL_OFFER} sekunder.`); afterChange() }
  if (hx.expired) { news('Ingen svarade.'); afterChange() }
  if (hx.paid) { sfx('buy'); news(`Gruset är levererat: +${eur(hx.paid)}.`); afterChange() }
  if (hx.broke) {
    sfx('crash'); note(S.paper, 'flags', 'haxbroke'); world?.haxBreak()
    news('Krasch! Dumpern bröt axeln i en grop på Haxvägen och är skrot. Du har en dumper mindre, och Haxborna är sura för att vägen är blockerad.')
    afterChange()
  }
  // Lovisa: rubbish contracts, complaints about the rubbish, the riots, and Albert
  const so = sopStep(S, dt)
  // the forgotten mast arrives (GUPI_LATE)
  if (gupiWaiting && !(S.gupiLate > 0)) { news(GUPI_MAST); afterChange() }
  gupiWaiting = S.gupiLate > 0
  if (so.offered) { sfx('paper'); news(`${S.sop.offer.from} ringer: de vill skeppa ut sina sopor via Valkom, ${eur(S.sop.offer.pay)}. Svara inom ${SOP_OFFER} sekunder.`); afterChange() }
  if (so.expired) { news('Ingen svarade.'); afterChange() }
  if (so.paid) { sfx('buy'); note(S.paper, 'flags', 'sopor'); news(`${so.from}s sopor är på väg ut från Valkom: +${eur(so.paid)}.`); afterChange() }
  const kl = klagStep(S, dt)
  if (kl.offered) { sfx('paper'); news(`${S.klag.offer.from} i Lovisa ringer och klagar på soporna. Svara inom ${KLAG_OFFER} sekunder.`); afterChange() }
  if (kl.expired) { klagged(); afterChange() }
  if (rioting(S) !== riotWas) {
    riotWas = rioting(S)
    if (riotWas) { note(S.paper, 'flags', 'kravall'); sfx('honk'); news('Kravaller i Lovisa! Albert har setts vid stängslet till kärnkraftverket.') }
    else news('Det lugnar sig i Lovisa.')
    afterChange()
  }
  if (albertStep(S)) { albert(); return }
  // Neste
  const cs = contractStep(S, dt)
  if (cs.offered) { sfx('paper'); news(`Neste ringer: raffinaderiet behöver ${S.offer.n} tåglaster ${CARGO_TO[S.offer.cargo]}. Svara inom ${OFFER_TIME} sekunder.`); afterChange() }
  if (cs.expired) { news('Neste väntade inte.'); afterChange() }
  if (cs.paid) { sfx('buy'); news(`Leveransen är framme! Neste betalar ${eur(cs.paid)}.`); afterChange() }
  // the villages
  const vp = protestStep(S, dt)
  for (const id of vp.out ?? []) { note(S.paper, 'flags', 'protest'); sfx('honk'); news(protestNews(id)) }
  for (const id of vp.home ?? []) news(`Vägen vid ${villageName(id)} är öppen igen.`)
  if (vp.blockade) { note(S.paper, 'flags', 'blockad'); sfx('honk'); news('Byborna blockerar E18 med traktorer och pulla!') }
  if (vp.out || vp.home || vp.blockade != null) afterChange()
  // the sea rises in Hammars (the Googol route)
  if (flooded(S) && !S.floodSeen) {
    S.floodSeen = true; note(S.paper, 'flags', 'flood'); sfx('flood'); news(S.route === 'ostbanan' ? FLOOD_BOX : FLOOD); afterChange()
    // once the water has risen, an extra edition fills the screen over the drowned village: whatever else is over the map then is let
    // finish first, and a regular edition that had the story already is the one shown
    const open = () => {
      if (S.won || S.jailed) return
      if (!$('#ov').hidden) { later(open, 1000); return }
      const ed = S.paper.since.flags.includes('flood') ? newEdition(true) : S.paper.list.findLast(e => e.quote?.under)
      if (ed) { placeMode.end(); showPaper(ed) }
    }
    later(open, reduce || !world ? 800 : 15000)
  }
  if (councilOn(S) && !wasCouncil) { wasCouncil = true; note(S.paper, 'flags', 'election'); news(ELECTION); afterChange(); later(() => extraEdition(s => s.flags.includes('election')), 6000) }
  if (blocked(S) && !boycott) { boycott = true; note(S.paper, 'flags', 'boycott'); news(BOYCOTT) }
  if (!S.won && !S.jailed && S.t >= S.paper.next) newEdition(false)
  if (!blocked(S)) boycott = false
  // the reporter
  if (!S.won && S.susp >= SUSP_DIG && !digging) { digging = true; note(S.paper, 'flags', 'dig'); news(`Borgåbladets reporter Nina Nyfiken har börjat ställa frågor om kuverten.`) }
  if (S.susp < SUSP_DIG - 10) digging = false
  if (!S.won && S.susp >= SUSP_CLOSE && !S.closeNews) { S.closeNews = true; news('Nina Nyfiken har nästan hela historien om kuverten. Ett kvitto till, och Borgåbladet publicerar.') }
  if (exposed) {
    digging = false
    sfx('expose')
    if (S.jailed) { jail(); return }
    note(S.paper, 'flags', 'expose')
    if (S.exposed === EXPOSE_JAIL - 1) { note(S.paper, 'flags', 'trial'); later(() => news(TRIAL), 3500) }
    news(councilOn(S) ? `Borgåbladet avslöjar kuverten! Fullmäktige skäms offentligt och är sura på dig: −${EXPOSE_MOOD} för alla.` : `Borgåbladet avslöjar kuverten! Byborna rasar i alla byar.`)
    afterChange()
    later(() => extraEdition(s => s.flags.includes('expose')), 4000)
  }
  update(); drawWorld()
}, 100)
// (it is saved as it is paused too)
setInterval(() => { if (!paused) save() }, 2000)
document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) save() })

function rest(on, esc) {
  if (on !== paused) { paused = on; last = performance.now(); pauseAudio(on); touchUI() }
  if (world) { world.paused = on; world.storyRest(on, esc) }
  setVols()
  if (on) save()
}
// The player comes out on the map, as params say (outside.js)
async function comeOut(params) {
  outing?.dispose()
  outing = outside.goOutside(world, params, () => !!heldNow().time)
  if (asked) outing.call()
  await outing.ready
  if (arriving) hover()
}
// ---------- the way the camera comes to the map ----------
const showMenu = () => { if (prefs.panel !== false || !(rate(S) > 0)) setPanel(true) }
// where it ends: the map as it begins with the panel there, if it will be
const homeAt = () => world.homePose({ cover: mapCover(prefs.panel !== false || !(rate(S) > 0)) })
const seeing = v => ({ target: [v.x, v.y, v.z], dist: v.dist, phi: v.phi, theta: v.theta })
const glide = s => { world.setLens(lensAt(s, world.aspect)); return seeing(glideAt(s, world.homePose({ w: SHAPE, h: 1 }), homeAt())) }
const rise = s => seeing(riseAt(s, outing.you(), homeAt()))
// held at its first picture, until land(); or where it ends, ms at most for the trees to grow there and here
const GROW = 6000
function hover(end = false) { const at = arriving === 'rise' ? rise(end ? RISE : 0) : glide(end ? REST : TAKEOVER); world.cinematic(() => at) }
// s: how far into the film's last scene the film has come
function land(s) {
  const up = arriving === 'rise', way = up ? rise : glide, end = up ? RISE : REST, menuAt = up ? RISE_MENU_AT : MENU_AT
  if (!arriving) return
  arriving = null
  rest(false); tellNaste()
  let t = reduce ? end : up ? 0 : s, was = performance.now(), menu = false
  world.cinematic(() => {
    const now = performance.now()
    t = Math.min(end, t + Math.min(.25, (now - was) / 1000)); was = now
    if (!menu && t >= menuAt) { menu = true; $('.game').classList.replace('arriving', 'arrived'); showMenu(); if (up) later(welcome, reduce ? 0 : 900) }
    // (the sky is as clear as in the film until now)
    if (t >= end) { world.cinematic(null); holdClimate(); later(() => $('.game').classList.remove('arrived'), 3000) }
    return way(t)
  })
}
// Home from the first mission: the donation ticks in, and what it has opened comes up in the menu
let ticking = 0
function welcome() {
  const had = S.money
  S.naste = true; gift()
  $('.game').classList.add('opened'); later(() => $('.game').classList.remove('opened'), 4000)
  if (!reduce) ticking = S.money - had
  sfx('buy'); afterChange()
}
// n frames more have been drawn
async function drawn(n) { const to = world.drawn + n; while (world.drawn < to && !world.lost) await nextFrame() }
// Out again on a map that was kept while the player was at home, or built ahead: as it would be if it were built now. Whether it could be done
async function again(params) {
  if (!booted || world.lost) return false
  for (const d of document.querySelectorAll('dialog[open]')) d.close()
  if (roadEd) closeRoads()
  world.stopFollow(); followChip(null)
  await world.readyFor('main')
  rest(false)
  start(params)
  world.home(true)
  await comeOut(params)
  await drawn(3)
  return !world.lost
}

// In the game's page: its pause menu stops the business, the map, their sounds and what was to come later, and changes the
// settings meanwhile
if (OUT) {
  addEventListener('storage', e => {
    if (e.key !== PREFS || !e.newValue) return
    const next = JSON.parse(e.newValue)
    // (all of it taken over, so the frame never writes an older choice back)
    const { quality: q, dynamicRes, autoFollow, debug, debugStress } = prefs
    Object.assign(prefs, next)
    if (prefs.quality !== q) world?.setQuality(prefs.quality)
    if (prefs.dynamicRes !== dynamicRes) world?.setDynamicRes(prefs.dynamicRes)
    if (prefs.autoFollow !== autoFollow) world?.setAutoFollow(prefs.autoFollow)
    fairClouds.on = prefs.clouds
    if (DEV) holdClimate()
    if (prefs.debug !== debug || prefs.debugStress !== debugStress) setDebug()
    if (!paused) setVols()
  })
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== parent) return
    if (e.data?.story === 'escup') { world?.storyEscUp(); return }
    // (chosen in the pause menu: the map from above, and back down from there)
    if (e.data?.story === 'above') { world?.leaveWalk(); return }
    if (e.data?.story === 'tool') { devTool(e.data.id); return }
    if (e.data?.story === 'land') { land(e.data.s); return }
    if (e.data?.story === 'back') { outing?.back(); return }
    if (e.data?.story === 'pace') { pace = e.data.ms; return }
    if (e.data?.story === 'again') { again(new URLSearchParams(e.data.q)).catch(err => { console.error(err); return false }).then(woken => outside.tellParent({ woken })); return }
    if (!['pause', 'wake'].includes(e.data?.story)) return
    rest(e.data.story === 'pause', e.data.esc)
  })
  addEventListener('pagehide', () => { if (!paused) save() })
}

// ---------- start ----------
if (DEV) { devFill(S); document.title += ' · DEV' }
// (built ahead: as the player comes out, again())
if (!AHEAD) start()
update()
if (S.won) showWin()
if (S.albert) showAlbert()
else if (S.jailed) showJail()
boot()
