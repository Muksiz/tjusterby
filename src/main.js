import { debugOn, debugLines, debugFleet, HELD, stressOf } from './debug.js'
import { junctionEditor, MAP_EDITS } from './junctionedit.js'
import { lessTaken } from './world/taken.js'
import TAKEN from './world/taken.json'
import { mapCheck } from './mapcheck.js'
import { TIME_MODES, nextMode, SEASONS, nextSeason, winterAt } from './world/daytime.js'
import { WEATHER_MODES, nextWeather } from './world/weather.js'
import { sightOf } from './world/sights.js'
import '@fontsource/rubik/latin-400.css'
import '@fontsource/rubik/latin-500.css'
import '@fontsource/rubik/latin-600.css'
import '@fontsource/rubik/latin-700.css'
import '@fontsource/rubik/latin-800.css'
import '@fontsource/rubik/latin-500-italic.css'
import '@fontsource/alfa-slab-one/latin-400.css'
import './entry.css'
import './style.css'
import {
  BUILD, PROJECTS, POLITICIANS, fresh, restore, tick, click, buy, project, bribe, party, dinner, bonus,
  buildCost, dcInfl, projInfl, kuvertCost, kuvertGain, festCost, dinnerCost, unlocked, stopped, canBuy, unitRate, rate, clickValue, incomeFactor,
  visibleProjects, canProject, lobbyRate, councilOn, blocked, moodFx, MOOD_DINNER,
  COUNCIL, moodAvg, yesCount, votesYes, projSrc, adCost, canAd, advertise, exposeDue, SUSP_DIG, SUSP_CLOSE, SUSP_AD,
  MOOD_YES, EXPOSE_ANG, EXPOSE_MOOD, devFill, EXPOSE_JAIL, BLOCKADE, flooded, krepBuilt, gupiOnAir,
  contractStep, acceptOffer, declineOffer, contractsOpen, busyTrains, OFFER_TIME, CONTRACT_ANG, allMul, digShort, haulShort, jokeritStep, laxfest, laxFestDue, LAX_FEST, LAX_ANG, LAX_MOOD, cruise, cruiseOpen, cruiseReady, cruiseCost, villeOpen, villeCost, villeGain, sendVille, villeStep, VILLE_TRIP, villeCrash, VILLE_CRASH_INFL, CRUISE_ANG, CRUISE_MOOD, benkkuStep, gravelStep, acceptGravel, declineGravel, gravelOpen, haxRisky, GRAVEL_OFFER, GRAVEL_TRIP, HAX_BREAK, dumpState, DUMP_SHIFT, stromOn, stromRate, toggleStrom, STROM_UPKEEP, STROM_INFL, SPEED,
  lovisaOpen, lovisaRise, lfest, lfestCost, LFEST_ANG, albertStep, rioting, RIOT, ALBERT_T, klagStep, cleanUp, ignoreKlag, klagOpen, KLAG_OFFER, KLAG_CALM, KLAG_ANG,
  sopStep, acceptSop, declineSop, sopOpen, SOP_OFFER, SOP_TRIP, SOP_ANG, SOP_MIN,
} from './game.js'
import { freightShown } from './caps.js'
import { ICONS } from './icons.js'
import { SECRET_FILM, addEnding, allEndings, readEndings } from './endings.js'
import { freshPaper, note, publish, moodClass } from './paper.js'
import { storyTimers } from './story/timers.js'
import { sfx, ambient, pauseAudio, setVolume, bedLevels, engineAudio } from './sound.js'
import { createEngineSound } from './enginesound.js'
import { radio, radioNews, radioListener, radioPoor, stationName, setStation } from './radio.js'
import { PAINTINGS, PRINTS, homeArt, togglePrint } from './world/homeart.js'
import { createLoadState, isMapLoading, previewFrame, paintPreview } from './loader.js'

const $ = s => document.querySelector(s)
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
// developer mode: endless resources (devFill), saved apart from the real game, which it leaves alone. On with ?dev in the
// URL (the Utvecklarläge switch in Inställningar adds or removes ?dev and reloads into the other save)
const PREFS = 'tjusterby-3d-prefs'
const DEV = new URLSearchParams(location.search).has('dev')
// ?story: run by the computer in the story (story.html, src/story/computer.js), in a frame, with a save of its own
const STORY = new URLSearchParams(location.search).has('story')
// (story=ute: the map the story's player goes out on, src/story/outside.js: the same game and save with story destinations)
const OUT = new URLSearchParams(location.search).get('story') === 'ute'
let shade = null, outside = null, outsideLocked = false
const SAVE = (STORY ? 'tjusterby-story-idle' : 'tjusterby-idle') + (DEV ? '-dev' : '')
const JED_PAGE = new URLSearchParams(location.search).get('korsningar')
// (the map check's page, src/mapcheck.js: the map as it is, none of the player's roads on it, on a clear summer's day)
const CHECK_PAGE = DEV && new URLSearchParams(location.search).has('karta')
const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)) } catch { return null } }
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)) } catch { /* private mode */ } }
// the endings reached over all games (src/endings.js), kept when a new game replaces the save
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
const storyDelays = STORY ? storyTimers() : null
let storyPaused = false, resting = false
const later = (fn, delay) => storyDelays ? storyDelays.after(inGame(fn), delay) : setTimeout(inGame(fn), delay)
const prefs = Object.assign({ autoFollow: true, theme: 'green', quality: 'high', renderer: 'webgpu', car: 'm5', vol: { master: 100, sfx: 100, amb: 100, radio: 70 }, folded: {} },
  (() => { try { return JSON.parse(localStorage.getItem(PREFS)) } catch { return null } })() || {})
prefs.vol.radio ??= 70
prefs.folded = prefs.folded && typeof prefs.folded === 'object' ? prefs.folded : {}
prefs.quality = prefs.quality === 'low' ? 'low' : 'high'
prefs.renderer = prefs.renderer === 'webgl' ? 'webgl' : 'webgpu'
prefs.car = prefs.car === 'supra' ? 'supra' : 'm5'
prefs.homeArt = homeArt(prefs.homeArt)
// fixed time or the cycle (world/daytime.js); the cycle unless an older choice of night says otherwise
if (!TIME_MODES.includes(prefs.time)) prefs.time = prefs.night ? 'night' : 'cycle'
delete prefs.night
// summer, autumn, winter, spring or the seasons' cycle, likewise
if (!SEASONS.includes(prefs.season)) prefs.season = prefs.winter ? 'winter' : 'cycle'
delete prefs.winter
if (!WEATHER_MODES.includes(prefs.weather)) prefs.weather = 'auto'
delete prefs.dev
delete prefs.sound
const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)) } catch { /* private mode */ } }
// the panel is hidden with the arrow by its title (#hidep) and brought back from the screen's left edge (#showp). The edge
// works both ways: with the panel out, hovering it lights the edge (no tab: the arrow by the title is the panel's own button)
// and a click there hides the panel too. (Then the edge is left out of the tab order: #hidep does the same for the keyboard.)
// On a phone the panel is a sheet over the bottom of the map: the same arrow folds it down to its title bar (--peek)
// and opens it again, as does a tap on the bar.
const setPanel = (shown, focus) => {
  prefs.panel = shown
  const p = $('#panel'), head = p.querySelector('.head')
  if (PHONE.matches && !shown) { p.scrollTop = 0; $('.game').style.setProperty('--peek', `${head.offsetTop + head.offsetHeight + 14}px`) }
  $('.game').classList.toggle('nopanel', !shown)
  $('#hidep').setAttribute('aria-expanded', String(shown))
  const edge = $('#showp'), label = shown ? 'Göm panelen' : 'Visa panelen'
  $('#hidep').setAttribute('aria-label', label); $('#hidep').title = label
  edge.classList.toggle('open', shown)
  edge.setAttribute('aria-label', label); edge.title = label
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
function mapCover() {
  const p = $('#panel')
  // (in first person the panel is put away: the map has the whole window)
  if ($('.game').classList.contains('walking')) return {}
  // (nor is it there on the map tools' own pages)
  if (CHECK_PAGE || JED_PAGE != null) return {}
  if (PHONE.matches) return { bottom: prefs.panel === false ? parseFloat($('.game').style.getPropertyValue('--peek')) || 64 : Math.max(0, innerHeight - p.offsetTop) }
  if (prefs.panel === false) return {}
  // the panel's right edge, and the same gap again beyond it
  return { left: p.offsetLeft * 2 + p.offsetWidth }
}
addEventListener('resize', () => setMapCover(mapCover(), true))
$('#hidep').addEventListener('click', () => { setPanel(PHONE.matches && prefs.panel === false, true); savePrefs() })
// (on a phone, a tap on the folded sheet's title bar opens it)
$('#panel .head').addEventListener('click', e => { if (PHONE.matches && prefs.panel === false && !e.target.closest('#hidep')) { setPanel(true); savePrefs() } })
PHONE.addEventListener('change', () => setPanel(prefs.panel !== false))
$('#showp').addEventListener('click', () => { const show = prefs.panel === false; setPanel(show, show); savePrefs() })
setPanel(prefs.panel !== false)
// graphics quality: 'high' by default, or 'low'; the world is built at the quality it has at load
const quality = prefs.quality
const urlWebGL = new URLSearchParams(location.search).has('webgl')
const bootRenderer = urlWebGL ? 'webgl' : prefs.renderer
const setVols = () => setVolume({ master: prefs.vol.master / 100, sfx: prefs.vol.sfx / 100, amb: prefs.vol.amb / 100, radio: prefs.vol.radio / 100 })
setVols()

// ---------- formatting ----------
const nf0 = new Intl.NumberFormat('sv-FI', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('sv-FI', { maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('sv-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const eur = n => n >= 1e6 ? `${nf2.format(n / 1e6)} milj. €` : `${(n < 10 && n % 1 ? nf1 : nf0).format(n)} €`
const eurFloor = n => n >= 1e6 ? eur(n) : `${nf0.format(Math.floor(n))} €`
const mmss = t => `${Math.floor(t / 60)} min ${Math.floor(t % 60)} s`

// ---------- copy ----------
// Radio Gupi bought after Hammars has sunk (game.js GUPI_LATE): the mast is forgotten, and comes by boat
const GUPI_FORGOT = 'Radio Gupis station på Teleberget är klar, men byggarna glömde masten på stranden i Gammelbacka. Den kommer med roddbåt.'
let gupiWaiting = false
const GUPI_MAST = 'Masten har kommit fram till Teleberget i en roddbåt från Hammars båtuthyrning. Radio Gupi sänder! ”Radio Gupi, your local gupi dealer.”'
const MSG = {
  p_press: 'Höpressen väser. Dubbla balar per klick.',
  p_lastbil: 'Åkeriet i Kullo öppnar. Köp lastbilar!',
  p_turbo: 'Turbotraktorerna väcker hela byn klockan fem.',
  p_buss: 'Bengt skrev under busstillståndet i bastun.',
  p_kuvert: 'Kuverten blir tjockare. Politikerna gladare.',
  p_diesel: 'Sköldvik säljer diesel billigt. Ingen frågar varför.',
  p_hockey: 'Hockeylaget spelar i din logga. Byn lugnar sig.',
  p_kaffe: 'Gratis kaffe på bussen! Pensionärerna jublar.',
  p_ensilage: 'Ensilaget går på export till Sverige. Svenskarna tycker att det luktar finskt.',
  p_strom: 'Fisktrappan i Strömsberg är din. Laxen klättrar, och fullmäktige minns vem som betalade.',
  p_haxvag: 'Haxvägen är asfalterad! Dumprarna glider fram, och Haxborna betalar mer för gruset.',
  p_damm: 'Googol dämmer Borgå å vid Strömsberg. Kylvattnet är gratis, laxen är död, och Saxby står vid dammen med plakat.',
  p_benkku: 'Benkku står i guld i Vårberga. Tel Aviv är imponerat!',
  p_gupi: 'Radio Gupi sänder från Teleberget! ”Radio Gupi, your local gupi dealer.”',
  p_biltema: 'Biltema öppnar i Kungsporten. Dumperförarna har äntligen någonstans att dricka kaffe.',
  p_kross: 'Bergkrossen dånar i Box. Grävmaskinerna säljer sitt eget grus.',
  p_plog: 'Kommunen betalar dina lastbilar för att ploga E18. Det har inte snöat än.',
  p_nattbuss: 'Nattbussen från Borgå går halv tre. Hela Tjusterby hör när den bromsar.',
  p_godstag: 'Godstågen från Sköldvik dånar förbi hela natten. Byborna räknar vagnar i stället för får.',
  p_dubbel: 'Dubbelspåret till Kervo är klart. Tågen möts utan att vänta på varandra.',
  p_snabb: 'Snabbtåget till Kotka susar genom Tjusterby i 200 km/h. Korna har slutat titta upp.',
  p_bastu: 'Bastukväll med fullmäktige. Googol bjuder på allt. Ulf glömmer att det var ett möte.',
  p_kylning: 'Datacentren kyls med vatten från Borgåfjärden. Abborrarna simmar baklänges.',
  p_val: 'Bengt blir omvald med 104 % av rösterna. Googol tackar för förtroendet.',
  p_ostbanan: 'Östbanan byggs! Rälsen läggs från Helsingfors mot Kotka.',
  p_pendel: 'Pendeltåget går var tionde minut. Helsingforsarna upptäcker Tjusterby.',
  p_arskort: 'Hela fullmäktige får årskort i första klass. Ulf åker till Helsingfors varje dag bara för kaffets skull.',
  p_station: 'Tjusterby C öppnar. Byborna klipper bandet, motvilligt.',
  p_kiosk: 'Hökiosken säljer slut på en timme. Turister vill ha hö som souvenir.',
  p_air0: 'Motorsågarna går i Hindhår: skogen fälls för flygplatsen.',
  p_air1: 'Grävmaskinerna rullar in på hygget. Kullbert står vid staketet och räknar dem.',
  p_air2: 'Landningsbanan asfalteras. 2,5 kilometer, rakt över hygget där Kullberts skog stod.',
  p_air3: 'Terminalen reser sig. Kaffet i caféet kommer att kosta 9 euro.',
  p_air4: 'Flygledartornet är klart. Flygledarna ser hela Tjusterby, och Tjusterby ser dem.',
  p_flyg: 'Bandet klipps. Första planet till Tel Aviv taxar ut…',
  p_googol: 'Avtalet är klart. Googol bygger datacenter i granskogen, och fullmäktige ska godkänna vart och ett.',
  p_klickai: 'En AI klickar med dig. Den klagar aldrig.',
  p_marbella: 'Fullmäktige spelar golf i Marbella. Pirjo vinner, som vanligt.',
  p_varme: 'Simhallen i Borgå håller 31 grader. Tack, servrar.',
  p_styrelse: 'Hela fullmäktige sitter nu i Googols styrelse. Mötena hålls på samma ställe.',
  p_lobby: 'Googols lobbyist flyttar in i stadshuset. Hon har egen nyckel.',
  p_hk: 'Tjusterby Hö flyttar huvudkontoret till Kreppelby. Grannarna undrar varför ett höföretag behöver glasfasad.',
  p_krep1: 'Kreppelby Tower reser sig över åkrarna vid Jackarbyvägen. Korna i Kreppelby har fått hiss.',
  p_krep2: 'Jackarby Trade Center invigs. Två torn, en parkeringsplats och ett lågt tak av moln.',
  p_krep3: 'Kreppelby Heights står klart. Lägenheterna på översta våningen ser ända till Kotka, och E18.',
  p_krepst: 'Kreppelby station öppnar. Första tåget har 400 pendlare med portföljer. Korna tittar upp.',
  p_krep4: 'Burj Kreppelby är Nordens högsta hus. Kreppelby är officiellt en metropol. Borgå är förort nu.',
  p_ville: 'Ville putsar taxin och köper en ny portfölj. Han väntar bara på att du ska skicka honom till Gupittaa.',
  p_lovisa: 'Östbanan går nu ända till Lovisa. Åk dit och se dig om: kraftverket på Hästholmen är till salu.',
  p_karn: 'Kärnkraftverket i Lovisa är ditt, och datacentret bredvid surrar igång. På torget börjar man muttra.',
  p_sophamn: 'Valkom tar emot hela Nylands sopor. Köp sopbilar, så kör de dit. Måsarna jublar, Lovisaborna inte.',
  p_sopsort: 'Valkom sorterar soporna. Plasten på ett fartyg, papperet på ett annat, måsarna på alla.',
}
// Neste's cargo: what it is, where it goes
const CARGO_TO = { diesel: 'diesel till Kotka hamn', bensin: 'bensin till Helsingfors', flygbränsle: 'flygbränsle till flygplatsen', asfalt: 'asfalt till landningsbanan', propan: 'propan till Kervo' }
const ELECTION = 'Kommunalvalet är avgjort! Byborna får inte säga något på fyra år. Från och med nu är det fullmäktige som räknas, och de vill ha kuvert och hummer, inte korv.'
const FLOOD_BOX = 'Box Schakts expanderande gruvverksamhet har orsakat höjningar i havsnivån. Men bara i Hammars. Box Schakt säger att gropen ”inte är så djup”.'
const FLOOD = 'Datacentren har värmt upp klimatet. Havet stiger, men av någon anledning bara i Hammars. Googol säger att det inte har med dem att göra.'
const TRIAL = 'Åklagaren har läst Borgåbladet och inlett en förundersökning om kuverten. Ett avslöjande till, och det blir rättegång.'
const BOYCOTT = 'Fullmäktige bojkottar dig. Ulf svarar inte i telefon, och Greta har bytt lås till stadshuset.'
const DINNER = [
  'Hummermiddag på Wärdshuset. Bengt beställer två.',
  'Pirjo får sin hummer flamberad. Fullmäktige applåderar.',
  'Rauno tar med sig resten i en doggybag. Och silverbesticken.',
  'Ulf håller tal om transparens med smör på hakan.',
  'Greta låtsas inte känna dig, men äter upp sin hummer.',
]
const FIRST = { lastbil: 'Första lastbilen kör från Sköldvik.', grav: 'Box Schakt har fått sin första grävmaskin. Den stora bygget kan börja.', dumper: 'Första dumpern rullar ut från Box, med IFK:s dekal på dörren.', buss: 'Bussen till Borgå går nu från Tjusterby.', dc: 'Googols första datacenter surrar i granskogen. Byborna gillar int’ ljudet.', tag: 'Första tåget susar förbi Tjusterby.' }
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
  const t = [councilOn(S) ? (mood ? `Fullmäktige ${signed(mood)}` : '') : (ang ? `Ilskan ${signed(ang)}` : ''), p.fx?.susp ? `Granskningen ${signed(p.fx.susp)}` : ''].filter(Boolean).join(', ')
  return t ? `${p.d}. ${t}` : p.d
}
function face(m, name) {
  const how = moodClass(m)
  const mouth = m >= 60 ? 'M-3.4 1.4Q0 5 3.4 1.4' : m >= 30 ? 'M-3 2.6H3' : 'M-3.4 4.2Q0 .6 3.4 4.2'
  const brows = m < 30 ? '<path d="M-4.6-4.6L-1.4-3M4.6-4.6L1.4-3" stroke="#3a2a1a" stroke-width="1.2" stroke-linecap="round"/>' : ''
  return `<span title="${name}: ${how}"><svg viewBox="-7 -7 14 14" aria-hidden="true"><circle r="6.3" fill="${m >= 60 ? '#f2c38f' : m >= 30 ? '#e3c29f' : '#f08a6c'}" stroke="#3a2a1a" stroke-width=".8"/>`
    + `<circle cx="-2.2" cy="-1.4" r=".9" fill="#3a2a1a"/><circle cx="2.2" cy="-1.4" r=".9" fill="#3a2a1a"/>${brows}`
    + `<path d="${mouth}" fill="none" stroke="#3a2a1a" stroke-width="1.1" stroke-linecap="round"/></svg></span>`
}
let facesSig = ''
function faces() {
  const moods = S.cm
  const sig = moods.map(m => m >= 60 ? 2 : m >= 30 ? 1 : 0).join('')
  if (sig === facesSig) return
  facesSig = sig
  $('#faces').innerHTML = moods.map((m, i) => face(m, POLITICIANS[i])).join('')
}
function goalSteps() {
  if (S.route === 'ostbanan') return [['traktor', 1], ['lastbil', S.done.p_lastbil], ['buss', S.done.p_buss], ['tag', 1], ['flyg', S.won]]
  if (S.route === 'googol') return [['traktor', 1], ['lastbil', S.done.p_lastbil], ['buss', S.done.p_buss], ['dc', 1], ['flyg', 0]]
  return [['traktor', 1], ['lastbil', S.done.p_lastbil], ['buss', S.done.p_buss], ['fork', 0], ['flyg', 0]]
}
let sig = '', armedFork = null, cfaces = []
function structure() {
  const vis = visibleProjects(S), forks = vis.filter(p => p.fork), plain = vis.filter(p => !p.fork)
  const s = JSON.stringify([vis.map(p => p.id), BUILD.map(b => unlocked(S, b.id) + stopped(S, b.id)), S.earned >= 40 || S.kuvert > 0, S.won, S.route, councilOn(S), armedFork, contractsOpen(S), !!S.offer, !!S.contract, gravelOpen(S), !!S.gravel.offer, !!S.gravel.job, !!S.done.p_haxvag, lovisaOpen(S), !!lovisaRise(S), klagOpen(S), !!S.klag.offer, sopOpen(S), !!S.sop.offer, !!S.sop.job, S.own.sopbil > 0])
  if (s === sig) return
  sig = s
  $('#title').textContent = 'Tjusterby Tycoon' + (DEV ? ' · DEV' : '')

  // the fork
  $('#forksec').hidden = !forks.length
  $('#fork').innerHTML = forks.map(p => `<button class="fcard ${p.fork}${armedFork === p.id ? ' armed' : ''}" data-p="${p.id}" type="button">
      <span class="fi">${ICONS[p.fork === 'ostbanan' ? 'tag' : 'dc']}</span>
      <b>${p.n}</b><span class="fd">${desc(p)}</span>
      <span class="fc">${p.m ? `<span class="cost">${eur(p.m)}</span>` : '<span class="cost">0 €</span>'}<span class="cost infl" data-i="${p.id}"></span>${digChip(p)}</span>
      <span class="fa">${armedFork === p.id ? 'Klicka igen för att välja. Det går inte att ångra.' : 'Välj'}</span></button>`).join('')

  // Neste's contracts (Östbanan)
  $('#gosec').hidden = !contractsOpen(S)
  $('#gods').innerHTML = S.contract
    ? `<div class="gcard on"><b>${S.contract.n} tåg kör ${CARGO_TO[S.contract.cargo]}</b><span id="gtext"></span><span class="gbar"><i id="gbar"></i></span></div>`
    : S.offer
      ? `<div class="gcard"><b>Neste behöver ${S.offer.n} tåglaster ${CARGO_TO[S.offer.cargo]}</b><span id="gtext"></span><span class="gbar offer"><i id="gbar"></i></span>
          <span class="gbtns"><button class="btn" id="gyes" type="button">Ta uppdraget</button><button class="btn ghost" id="gno" type="button">Nej tack</button></span></div>`
      : '<p class="gnote">Raffinaderiet i Sköldvik hör av sig när det behöver tåg.</p>'

  // gravel orders (Hax: high risk, high pay)
  const G = S.gravel
  $('#haxsec').hidden = !gravelOpen(S)
  $('#haxjob').innerHTML = G.job
    ? `<div class="gcard on"><b>En dumper kör grus till ${G.job.where}</b><span id="htext"></span><span class="gbar"><i id="hbar"></i></span></div>`
    : G.offer
      ? `<div class="gcard${G.offer.place === 'hax' && haxRisky(S) ? ' risky' : ''}"><b>${G.offer.from} vill ha grus</b><span id="htext"></span><span class="gbar offer"><i id="hbar"></i></span>
          <span class="gbtns"><button class="btn" id="hyes" type="button">Kör dit</button><button class="btn ghost" id="hno" type="button">Nej tack</button></span></div>`
      : `<p class="gnote">Byarna ringer när de behöver grus. Hax betalar bäst${S.done.p_haxvag ? ', och vägen dit är ny.' : ', men vägen dit är full av gropar.'}</p>`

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
    : '<p class="gnote">Kommunerna i Nyland ringer när de vill bli av med sina sopor.</p>'
  $('#klag').innerHTML = !klagOpen(S) ? ''
    : K.offer
      ? `<div class="gcard risky"><b>${K.offer.from} klagar</b><span class="kq">”${K.offer.what}.”</span><span id="ktext"></span><span class="gbar offer"><i id="kbar"></i></span>
          <span class="gbtns"><button class="btn" id="kyes" type="button">Städa upp</button><button class="btn ghost" id="kno" type="button">Strunta i det</button></span></div>`
      : '<p class="gnote">Lovisaborna hör av sig när soporna stör dem. Och det gör de.</p>'

  // projects
  $('#projsec').hidden = !plain.length
  $('#projects').innerHTML = plain.map(p => `<button class="proj${p.win ? ' final' : ''}" data-p="${p.id}" type="button">
      <span class="pt"><b>${p.n}</b><span>${desc(p)}</span></span>
      <span class="pc"><span class="cost">${eur(p.m)}</span>${p.i ? `<span class="cost infl" data-i="${p.id}"></span>` : ''}${digChip(p)}</span></button>`).join('')

  // shop
  const shown = BUILD.filter(b => unlocked(S, b.id))
  const next = BUILD.find(b => !b.route && !unlocked(S, b.id))
  $('#shop').innerHTML = shown.map(b => `<button class="row" data-b="${b.id}" type="button">
      <span class="ic">${ICONS[b.id]}</span>
      <span class="rt"><b>${b.n}</b><span>${stopped(S, b.id) ? b.stopped : b.d}</span></span>
      <span class="rc"><span class="cost${b.id === 'dc' ? ' infl' : ''}" id="c-${b.id}"></span><span class="own" id="o-${b.id}"></span></span></button>`).join('') +
    (next ? `<div class="row locked"><span class="ic">${ICONS[next.id]}</span><span class="rt"><b>${next.n}</b><span>Låses upp av ett projekt</span></span></div>` : '')

  // politics
  $('#polsec').hidden = !(S.earned >= 40 || S.kuvert > 0)
  // after the election the council wants lobster, not sausage
  $('#fest').hidden = councilOn(S)
  $('#dinner').hidden = !councilOn(S)
  // after the election every envelope goes to a councillor of your choice
  $('#kuvert').hidden = councilOn(S)
  $('#council').hidden = !councilOn(S)
  $('#council').innerHTML = councilOn(S) ? '<p class="cnote" id="cnote"></p>' + COUNCIL.map((c, i) => `<div class="cm" id="cm${i}">
      <span class="cface" id="cf${i}"></span>
      <span class="cn"><b>${POLITICIANS[i]}</b><span>${c.t}</span></span>
      <span class="cv"><span class="bar"><i id="cb${i}"></i></span><b id="cv${i}"></b></span>
      <button class="kbtn" data-k="${i}" type="button"${c.kuvert ? '' : ' disabled'} aria-label="Ge ${POLITICIANS[i]} ett kuvert">Kuvert<span id="ck${i}">${c.kuvert ? '' : 'nej tack'}</span></button></div>`).join('') : ''
  cfaces = []
  $('#dcnote').hidden = S.route !== 'googol'

  // goal
  const steps = goalSteps()
  // only the round indicators: no label and no "next step" hint (#107); the name is for screen readers
  $('#goal').setAttribute('aria-label', 'Vägen till flygplatsen')
  $('#goal').innerHTML = `<span class="steps">` + steps.map(([k, on], i) =>
    `${i ? '<i class="ln"></i>' : ''}<span class="gs${on ? ' on' : ''}${i === steps.length - 1 ? ' end' : ''}${k === 'fork' ? ' q' : ''}"${k === 'fork' ? ' title="Vägskäl: Östbanan eller Googol"' : ''}>${ICONS[k]}</span>`).join('') + '</span>'
}
// The panel ticks ten times a second. Avoid replacing unchanged text nodes and attributes.
function text(el, value) { if (el.textContent !== value) el.textContent = value }
function disabled(el, value) { if (el.disabled !== value) el.disabled = value }
function hidden(el, value) { if (el.hidden !== value) el.hidden = value }
function update() {
  structure()
  disabled($('#sellHay'), S.jailed)
  if (S.contract && $('#gtext')) {
    text($('#gtext'), `Tågen bär inga passagerare nu. Leverans om ${Math.ceil(S.contract.left)} s: +${eur(S.contract.pay)}`)
    $('#gbar').style.width = `${(1 - S.contract.left / S.contract.dur) * 100}%`
  } else if (S.offer && $('#gtext')) {
    text($('#gtext'), `${S.offer.n} av dina ${S.own.tag} tåg i ${S.offer.dur} s, sedan +${eur(S.offer.pay)}. Pendlarna blir sura (${councilOn(S) ? 'fullmäktige' : 'ilskan'} ${signed(councilOn(S) ? moodFx(CONTRACT_ANG, 0, 'tag') : CONTRACT_ANG)}). Svara inom ${Math.ceil(S.offer.left)} s.`)
    $('#gbar').style.width = `${S.offer.left / OFFER_TIME * 100}%`
  }
  if (S.gravel.job && $('#htext')) {
    const j = S.gravel.job
    text($('#htext'), `${j.left > GRAVEL_TRIP / 2 ? 'På väg' : 'På väg hem'}. Tillbaka om ${Math.ceil(j.left)} s: +${eur(j.pay)}`)
    $('#hbar').style.width = `${(1 - j.left / GRAVEL_TRIP) * 100}%`
  } else if (S.gravel.offer && $('#htext')) {
    const o = S.gravel.offer
    text($('#htext'), `+${eur(o.pay)} när dumpern är tillbaka. ${o.place !== 'hax' ? 'Bra väg hela vägen.' : haxRisky(S) ? `Haxvägen är full av gropar: ${Math.round(HAX_BREAK * 100)} % risk att dumpern blir skrot.` : 'Haxvägen är nyasfalterad.'} Svara inom ${Math.ceil(o.left)} s.`)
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
  text($('#money'), eurFloor(S.money))
  text($('#rate'), `${eur(r)} per sekund`)
  const council = councilOn(S)
  hidden($('#angp'), council); hidden($('#moodp'), !council)
  hidden($('#inflp'), !(S.kuvert > 0 || visibleProjects(S).some(p => p.i) || S.route === 'googol'))
  text($('#infl'), nf0.format(Math.floor(S.infl)))
  text($('#ang'), `${Math.round(S.ang)} %`)
  $('#angbar').style.width = `${S.ang}%`
  $('#angbar').classList.toggle('hot', S.ang >= 50)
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
        disabled($(`[data-k="${i}"]`), S.money < kuvertCost(S))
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
  if (laxFestDue(S)) text($('#laxfestc'), `${Math.floor(S.lax)} laxar har klättrat · gratis · ${councilOn(S) ? `fullmäktige +${LAX_MOOD}` : `ilskan −${LAX_ANG}`}`)
  // Kreppelby's night cruise, once a tower stands: at most every CRUISE_EVERY seconds
  hidden($('#cruise'), !cruiseOpen(S))
  if (cruiseOpen(S)) {
    const wait = Math.ceil(S.cruiseT)
    text($('#cruisec'), wait > 0 ? `Nästa cruisingkväll om ${wait >= 60 ? `${Math.floor(wait / 60)} min ${wait % 60} s` : `${wait} s`}`
      : `${eur(cruiseCost(S))} · ${councilOn(S) ? `fullmäktige +${CRUISE_MOOD}` : `−${CRUISE_ANG} ilska`}`)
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
  const loss = Math.round((1 - incomeFactor(S)) * 100), warn = []
  if (rioting(S) && !S.jailed) warn.push(`Kravaller i Lovisa! Albert har setts nära kärnkraftverket. Lugna staden inom ${Math.max(0, Math.ceil(ALBERT_T - S.riotT))} s, annars saboterar han det.`)
  else if (lovisaRise(S) && S.lang >= RIOT - 15) warn.push('Lovisaborna är nära kravaller. Bjud på kräftskiva eller städa upp soporna!')
  if (blocked(S)) warn.push(`Bara ${yesCount(S)} av 5 i fullmäktige röstar ja, så inget som kräver inflytande går igenom. Bjud på hummer eller ge kuvert!`)
  if (!S.won && S.susp >= SUSP_CLOSE) warn.push(`Borgåbladet har nästan hela historien om kuverten. ${S.ads ? 'Inte ens annonsen hjälper nu. Håll inne med kuverten!' : 'Köp en annons innan de publicerar!'}`)
  if (!S.won && S.exposed >= EXPOSE_JAIL - 1 && S.susp >= SUSP_DIG) warn.push('Åklagaren läser Borgåbladet. Ett avslöjande till, och du hamnar i fängelse.')
  if (loss >= 5) warn.push(council ? `Fullmäktige drar ut på dina tillstånd. Det kostar ${loss} % av inkomsten.` : `Protesterna kostar ${loss} % av inkomsten. Ordna en korvgrillfest!`)
  hidden($('#warn'), !warn.length)
  text($('#warn'), warn.join(' '))
  for (const b of BUILD) {
    const c = $(`#c-${b.id}`)
    if (!c) continue
    text(c, b.id === 'dc' ? `${dcInfl(S)} inflytande` : stopped(S, b.id) ? 'Slut' : eur(buildCost(S, b.id)))
    text($(`#o-${b.id}`), `${S.own[b.id]} st · +${eur(unitRate(S, b.id))}/s`)
    disabled(c.closest('button'), !canBuy(S, b.id))
  }
  for (const el of document.querySelectorAll('[data-p]')) disabled(el, !canProject(S, PROJECTS.find(p => p.id === el.dataset.p)))
  for (const el of document.querySelectorAll('[data-d]')) {
    const p = PROJECTS.find(p => p.id === el.dataset.d)
    text(el, `${Math.min(S.own.grav, p.dig)}/${p.dig} grävmaskiner`)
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
    text($('#dcnote'), `Googol bygger gratis, men fullmäktige måste godkänna varje datacenter. Nästa kräver ${dcInfl(S)} inflytande.${lob ? ` Lobbyisten ger ${nf1.format(lob * 60)} inflytande per minut.` : ''}${council ? ' Ju gladare fullmäktige, desto billigare röster.' : ''}`)
  }
  // the single envelope button, before the election (after it each councillor has their own: see faces above)
  if (!council) {
    text($('#kuvertc'), `${eur(kuvertCost(S))} · +${kuvertGain(S)} inflytande`)
    disabled($('#kuvert'), S.money < kuvertCost(S))
  }
  text($('#festc'), `${eur(festCost(S))} · −20 ilska`)
  disabled($('#fest'), S.money < festCost(S) || S.ang < 1)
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
const worldState = () => withDebug({
  traktor: S.own.traktor, lastbil: S.own.lastbil, grav: S.own.grav, dumper: S.own.dumper, jok: S.jokIdx, jokBust: S.jokBust, dumpMode: dumpState(S), biltema: !!S.done.p_biltema, lax: stromOn(S) && S.lax >= 1, damm: !!S.done.p_damm, benkku: S.done.p_benkku ? (S.benkkuDown ? 'down' : 'up') : null, gupi: S.done.p_gupi ? (S.gupiLate > 0 ? 'hut' : 'mast') : null, haxPaved: !!S.done.p_haxvag, grus: !!S.gravel.job?.from?.includes('väglag'), kross: !!S.done.p_kross, strom: !!S.done.p_strom, buss: S.own.buss, tag: S.own.tag, dc: S.own.dc,
  rail: !!S.done.p_ostbanan, station: !!S.done.p_station, air: airState, done: Object.keys(S.done).filter(k => S.done[k]),
  railPlan: !S.route && visibleProjects(S).some(p => p.id === 'p_ostbanan'), airPlan: S.route === 'ostbanan' && !!S.done.p_ostbanan && !S.won,
  depot: !!S.done.p_lastbil, rink: !!S.done.p_hockey, swim: !!S.done.p_varme, busStops: !!S.done.p_buss, turbo: !!S.done.p_turbo,
  ang: S.ang, animate: booted, krep: krepBuilt(S), hq: !!S.done.p_hk, krepSt: !!S.done.p_krepst,
  freight: freightShown(busyTrains(S), S.own.tag), snabb: !!S.done.p_snabb, airLevel: PROJECTS.filter(p => p.air && S.done[p.id]).length, airCut: !!(S.done.p_air0 || S.done.p_air1 || S.won), blockade: warned && !councilOn(S) && !S.jailed, flood: flooded(S), police: !!S.jailed && !S.albert,
  lovisa: { open: lovisaOpen(S), karn: !!S.done.p_karn, sophamn: !!S.done.p_sophamn, sopbil: S.own.sopbil, lang: S.lang, riot: rioting(S), albert: !!S.albert },
  ville: S.villeT > 0 ? S.villeT : null, villeTrip: VILLE_TRIP,
})
// (debug mode: every vehicle the map holds, src/debug.js debugFleet; only what is drawn, not the game)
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
  return `<br>Kaffepaus om ${Math.ceil((DUMP_SHIFT - S.dumpT) / 60)} min${S.done.p_biltema ? '' : ', men var?'}`
}
// what Borgå torg sells through the year (world/marketplan.js)
const MARKET_TIPS = {
  spring: 'Tulpaner, plantor och vappenballonger. Kommunens planer säljs över en kopp kaffe.',
  summer: 'Jordgubbar säljs per liter. Kommunens planer säljs över en kopp kaffe.',
  autumn: 'Lingon, kantareller och pumpor. Kommunens planer säljs över en kopp kaffe.',
  winter: 'Julmarknad kring granen: glögg, pepparkakor och ullsockor. Kommunens planer säljs över en kopp glögg.',
}
function tip(kind, h) {
  const own = k => `${S.own[k]} st · +${eur(unitRate(S, k) * incomeFactor(S))}/s var`
  switch (kind) {
    case 'bale': return `<b>Höbal</b>Klicka för +${eur(clickValue(S))}`
    case 'golden': return '<b>Guldbal!</b>Klicka innan den försvinner'
    case 'playerHome': return '<b>Ditt hus i Tjusterby</b>Klicka eller gå fram till dörren för att stiga in'
    case 'traktor': case 'lastbil': case 'buss': case 'tag': return `<b>${NAMES[kind]}</b>${own(kind)}<i>Klicka för att följa</i>`
    case 'sopbil': return `<b>Sopbil</b>Nylands sopor till Valkom · ${own('sopbil')}${S.sop.job ? `<br>${S.sop.job.n} kör åt ${S.sop.job.from}` : ''}<i>Klicka för att följa</i>`
    case 'ville': return `<b>Ville</b>${h?.obj?.userData.out ? 'På väg till Gupittaa med en portfölj i baksätet' : 'På väg hem från Gupittaa'} · ${S.villes} ${S.villes === 1 ? 'resa' : 'resor'} hittills<i>Klicka för att följa</i>`
    case 'cruise': return `<b>Nattcruising i Kreppelby</b>Fenor, krom och dansband på Jackarbyvägen · ${S.cruises} ${S.cruises === 1 ? 'kväll' : 'kvällar'} hittills<i>Klicka för att följa</i>`
    case 'mås': return '<b>Gråtrut</b>Håller koll på fiskebåtarna<i>Klicka för att följa</i>'
    case 'tanker': return '<b>Tankern</b>Lastar vid Sköldvik och går ut längs fjärden<i>Klicka för att följa</i>'
    case 'segelbåt': return '<b>Segelbåt</b>Kryssar ute på fjärden<i>Klicka för att följa</i>'
    case 'motorbåt': return '<b>Motorbåt</b>Ute på en sväng<i>Klicka för att följa</i>'
    case 'kanot': return '<b>Kanot</b>Paddlar i lugnt insjövatten<i>Klicka för att följa</i>'
    case 'roddbåt': return '<b>Roddbåt</b>Ankrad för fiske<i>Klicka för att följa</i>'
    case 'flyg': return '<b>Tjusterby Air</b>Till Tel Aviv, avgång var tredje minut<i>Klicka för att följa</i>'
    case 'dc': return h?.obj?.userData.brand === 'microslop' ? `<b>Microslop datacenter</b>Googol hyr ut platsen den inte behöver<br>${own('dc')}` : `<b>Googol datacenter</b>${own('dc')}`
    case 'depot': return '<b>Åkeri i Kullo</b>Här bor dina lastbilar'
    case 'strom': return S.done.p_damm ? '<b>Strömsbergs kraftverk</b>Googols damm stänger Borgå å. Ingen lax kommer förbi, och Saxby protesterar'
      : `<b>Strömsbergs kraftverk</b>Fisktrappan i Borgå å, i Saxby${S.done.p_strom ? (stromOn(S) ? ` · du betalar underhållet, +${nf1.format(stromRate(S) * 60)} inflytande/min` : ' · underhållet är stoppat') : ''}${S.lax >= 1 ? `<br>${Math.floor(S.lax)} laxar har klättrat` : ''}`
    case 'dumper': return `<b>Dumper</b>${h?.obj?.userData.jokerit ? 'Sponsrad av Jokerit. Pedro har ögonen på den.' : 'Sponsrad av IFK'}<br>${own('dumper')}${shift()}<i>Klicka för att följa</i>`
    case 'benkku': return 'ett guld staty, måå benu'
    case 'gupi': return S.gupiLate > 0 ? '<b>Radio Gupi 104,2</b>Utan mast. Den kommer med roddbåt' : `<b>Radio Gupi 104,2</b>Your local gupi dealer. Från Teleberget${flooded(S) ? '. Teleberget är en ö nu, men masten står' : ''}`
    case 'biltema': return `<b>Biltema</b>I Kungsporten. Dumperförarnas kaffe${shift()}`
    case 'schakt': return `<b>Box Schakt</b>${S.own.grav} grävmaskiner · +${eur(unitRate(S, 'grav') * incomeFactor(S))}/s var${S.done.p_kross ? '<br>Med egen bergkross' : ''}`
    case 'rink': return '<b>Hinthaaran Junnut</b>Hockeylaget med din logga på tröjan'
    case 'refinery': return '<b>Sköldviks raffinaderi</b>Nattskiftet pågår, dygnet runt<i>Klicka eller gå fram till grinden för att stiga in</i>'
    case 'swim': return `<b>Simhallen</b>${S.done.p_varme ? '31 grader, uppvärmd av servrarna' : 'Borgå simhall, större än den ser ut'}<i>Klicka eller gå fram till dörren för att stiga in</i>`
    case 'football': return '<b>Tolkis bollplaner</b>På sommaren spelar byn fotboll här. På vintern ligger snön orörd'
    case 'station': return '<b>Tjusterby C</b>23 minuter till Helsingfors'
    case 'snigel': return '<b>Snigel</b>Bensinstationen vid E18. Kaffe, korv och diesel dygnet runt'
    case 'globe': return '<b>Snäckviken</b>Här är det alltid vinter. Nu är den åtminstone inglasad'
    case 'sight': { const s = sightOf(h?.obj?.userData.sight); return s ? `<b>${s.name}</b>${s.tip}` : null }
    case 'market': return `<b>Borgå torg</b>${MARKET_TIPS[world?.season] ?? MARKET_TIPS.summer}`
    case 'kungsporten': return '<b>Kungsporten</b>Kuninkaanportti, köpcentret vid E18. Korven till dina korvfester kommer härifrån'
    case 'gods': return S.contract ? `<b>Nestes godståg</b>${S.contract.n} av dina tåg kör ${CARGO_TO[S.contract.cargo]} · leverans om ${Math.ceil(S.contract.left)} s<i>Klicka för att följa</i>` : '<b>Godståg</b>På väg hem till depån'
    case 'hq': return '<b>Tjusterby Hö</b>Huvudkontoret i Kreppelby. Glasfasad, höbal i receptionen'
    case 'krep': return `<b>Kreppelby</b>${krepBuilt(S)} av 4 skyskrapor${krepBuilt(S) >= 4 ? ' · metropol' : ''} · all inkomst +${Math.round((allMul(S) - 1) * 100)} %`
    case 'krepSt': return '<b>Kreppelby station</b>Östbanan stannar vid skyskraporna'
    case 'borgaSt': return `<b>Borgå station</b>Östbanan mot Helsingfors, Lovisa och Kotka${lovisaOpen(S) ? '<i>Klicka för att åka till Lovisa</i>' : S.route === 'ostbanan' ? '<br>Lovisa: tågen går dit när Östbanan förlängs, efter godstågen från Sköldvik' : ''}`
    // Lovisa (the second board)
    case 'lovisaSt': return '<b>Lovisa station</b>Östbanan mot Borgå och Kotka<i>Klicka för att åka tillbaka till Borgå</i>'
    case 'lovisaKyrka': return '<b>Lovisa kyrka</b>Rött tegel och ett grönt torn, syns ända från E18'
    case 'lovisaRadhus': return '<b>Lovisa rådhus</b>Vid torget. Här har ingen fått något kuvert, ännu'
    case 'valkom': return S.done.p_sophamn ? `<b>Sophamnen i Valkom</b>Hela Nylands sopor går ut härifrån. Det märks på lukten${S.klag.ignored ? `<br>${S.klag.ignored} obesvarade klagomål` : ''}` : '<b>Valkom hamn</b>Sågat virke ut, och dit går den gamla banan från Lahtis'
    case 'karnkraft': return S.albert ? '<b>Lovisa kärnkraftverk</b>Brinner. Albert hade nycklarna' : S.done.p_karn ? `<b>Lovisa kärnkraftverk</b>Ditt. Lovisaborna är ${Math.floor(S.lang)} % arga${rioting(S) ? '<br>Albert stryker omkring vid stängslet' : ''}` : '<b>Lovisa kärnkraftverk</b>På Hästholmen. Havet utanför fryser aldrig'
    case 'lovisaDc': return S.albert ? '<b>Datacentret i Lovisa</b>Utbränt' : '<b>Datacentret i Lovisa</b>Går på kärnkraftverkets ström'
    case 'svartholm': return '<b>Svartholm</b>Sjöfästningen vid inloppet till Lovisaviken, från 1700-talet'
    case 'pernaKyrka': return '<b>Pernå kyrka</b>Gråsten från 1400-talet. Klockstapeln är yngre'
    case 'bonde': return '<b>Traktor</b>En Lovisabo på sin egen åker. Den är inte din<i>Klicka för att följa</i>'
    case 'lovisaGods': return '<b>Godståg</b>Gamla banan från Lahtis ner till Valkom hamn<i>Klicka för att följa</i>'
    case 'airport': return '<b>Helsingfors-Tjusterby flygplats</b>Du byggde den. Grattis.'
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
  'Vädret: mulet över Tjusterby, men höbalarna håller sig torra.', 'Trafiken: köbildning på E18 vid Kullo. Ta det lugnt där ute.',
  'Vädret: sol i Saxby, blåsigt i Hax. Gropar på Haxvägen som vanligt.', 'Trafiken: en traktor på väg 170. Kör om med förstånd.',
  'Vädret: dimma över Borgå å i kväll. Laxen bryr sig inte.', 'Lyssnarhälsning: Kullbert på granngården hälsar till alla som kör grus.',
]
// Radio Gupi reads Tjusterby Hö's press releases as news
const GUPI_FILL = [
  'Radio Gupi, your local gupi dealer. Tjusterby Hö meddelar att allt går bra. Mycket bra.', 'Pressmeddelande från Tjusterby Hö: fullmäktige är nöjda. Alla är nöjda.',
  'Radio Gupi, your local gupi dealer. Lyssnarhälsning från Teleberget: masten står kvar.', 'Trafiken: inga problem någonstans. Det säger Tjusterby Hö, och de borde veta.',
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
// The browser can consume Esc to release pointer lock. In the outdoor story frame that
// release also exits first person. Ignore any duplicate key event (world/mouselock.js).
function outsideEscape() {
  if (world?.walking && !world.guest?.cam) world.leaveWalk()
  else outside?.tellParent({ pause: true })
}
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || world?.mouseEscaping || $('#artdlg').open || (OUT && e.repeat)) return
  if (paperAt != null) closePaper()
  else if (world?.inPlace) world.placeBack()
  else if (OUT && !followKind && !roadEd && !$('dialog[open]')) outsideEscape()
  else if (world?.walking) world.leaveWalk()
  else { world?.stopFollow(); followChip(null) }
})
// first person (world/firstperson.js): the car button on the right (F too) and the keys at the bottom; null: back on the map
// (the panel is put away while walking or driving, whatever prefs.panel says, and back as it was on the map)
function syncCarSelect(kind) {
  for (const b of document.querySelectorAll('#fpselect .fpopt')) b.setAttribute('aria-pressed', String(b.dataset.car === kind))
}
syncCarSelect(prefs.car)
function walkUI(st) {
  const game = $('.game')
  const immersive = !!st || !!world?.inPlace
  if (shade) shade.visible = !immersive
  if (OUT) {
    document.body.classList.toggle('ute', immersive)
    outside?.tellParent({ walking: !!st })
  }
  if (game.classList.contains('walking') !== immersive) {
    if (immersive && $('#panel').contains(document.activeElement)) document.activeElement.blur()
    game.classList.toggle('walking', immersive)
    $('#panel').inert = immersive
    setMapCover(mapCover())
  }
  if (world?.inPlace) return
  const crashed = st?.mode === 'crash'
  const carKind = st?.carKind ?? prefs.car
  const drive = st?.mode === 'drive'
  $('#fpbar').hidden = !st || crashed
  $('#fphint').hidden = !drive
  $('#crashveil').hidden = !crashed
  if (crashed) $('#crashsub').textContent = carKind === 'supra' ? 'Supran behöver bogseras' : 'M5:an behöver bogseras'
  if (!st || crashed) return
  $('#fpselect').hidden = drive
  syncCarSelect(carKind)
  $('#fpcar').setAttribute('aria-pressed', String(drive))
  $('#fpcart').textContent = drive ? 'Gå till fots' : 'Kör bil'
  if (!drive) return
  const esc = OUT ? 'Esc: kartan' : 'Esc: släpp musen, Esc igen: kartan'
  const keys = `W: gas · S: broms och back · A/D: styr · Shift: handbroms · Shift+W: startkontroll · C: byt vy · ${esc}`
  const settings = 'R: automat/manuell · Q/E: farthållare −/+ el. växla · V: antisladd'
  $('#fphint').innerHTML = st.cockpit ? `${settings} · C: byt vy · ${esc}`
    : `<b>Musen</b>: se dig omkring · ${keys}<br>${settings}`
}
$('#fpcar').addEventListener('click', e => { world?.toggleCar(); e.currentTarget.blur() })
$('#fpselect').addEventListener('click', e => {
  const btn = e.target.closest('.fpopt')
  if (!btn) return
  const kind = btn.dataset.car === 'supra' ? 'supra' : 'm5'
  if (world && !world.setCarKind(kind)) return
  prefs.car = kind
  savePrefs()
  syncCarSelect(kind)
  btn.blur()
})

// A first-person place's HUD (world/fpplaces.js: the player's house, world/homeworld.js): what it says comes with its
// state ({ prompt, hint, exit }), so a new place needs nothing here; null: back on the map
function placeUI(st) {
  const game = $('.game')
  const inPlace = !!st
  const immersive = inPlace || !!world?.walking
  if (game.classList.contains('walking') !== immersive) {
    if (immersive && $('#panel').contains(document.activeElement)) document.activeElement.blur()
    game.classList.toggle('walking', immersive)
    $('#panel').inert = immersive
    setMapCover(mapCover())
  }
  $('#placeout').hidden = !inPlace
  if (!inPlace) {
    $('#placeprompt').hidden = true
    if (!world?.walking) $('#fphint').hidden = true
    return
  }
  $('#fpbar').hidden = true
  $('#crashveil').hidden = true
  if (st.exit) $('#placeout').textContent = st.exit
  $('#fphint').hidden = !st.hint
  if (st.hint) $('#fphint').innerHTML = st.hint
  $('#placeprompt').hidden = !st.prompt
  if (st.prompt) $('#placepromptt').textContent = st.prompt
}
// on foot on the map, by a place's way in: its prompt (null: none)
function placePromptUI(text) {
  if (world?.inPlace) return
  $('#placeprompt').hidden = !text
  if (text) $('#placepromptt').textContent = text
}
$('#placeout').addEventListener('click', e => { world?.leavePlace(true); e.currentTarget.blur() })
$('#placeprompt').addEventListener('click', e => {
  if (world?.inPlace) world.placeInteract()
  else world?.enterPlace()
  e.currentTarget.blur()
})

// The art catalogue by the bed at home (world/homeart.js): one painting over the bed, and any of the smaller pictures
function openCatalog() {
  const dlg = $('#artdlg'), base = import.meta.env.BASE_URL
  // (its pictures are fetched the first time it is opened)
  if (!$('#artbed').childElementCount) {
    const row = (type, name) => p => `<label class="artpick"><input type="${type}" name="${name}" value="${p.id}"><img src="${base}${p.small}" alt="" loading="lazy" style="aspect-ratio:${p.aspect.toFixed(3)}"><span>${p.title}</span></label>`
    $('#artbed').innerHTML = PAINTINGS.map(row('radio', 'artbed')).join('')
    $('#artsmall').innerHTML = PRINTS.map(row('checkbox', 'artsmall')).join('')
  }
  for (const i of dlg.querySelectorAll('input')) i.checked = i.type === 'radio' ? i.value === prefs.homeArt.bed : prefs.homeArt.prints.includes(i.value)
  if (!dlg.open) dlg.showModal()
}
$('#artdlg').addEventListener('change', e => {
  const { type, value } = e.target
  prefs.homeArt = type === 'radio' ? homeArt({ ...prefs.homeArt, bed: value }) : togglePrint(prefs.homeArt, value)
  savePrefs()
  world?.setHomeArt(prefs.homeArt)
})
$('#artdlg').addEventListener('close', () => world?.closeCatalog())
$('#artdlg').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close() })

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
// The map fades in behind the compass as soon as its ground picture is here (src/loader.js), long before the world is.
// (index.html preloads the picture, and the world reads the same file later.) Without it the loading screen stays plain
async function showPreview() {
  const loader = $('#loader'), bg = $('#loadbg'), src = new Image()
  src.src = import.meta.env.BASE_URL + 'map/main/ground.png'
  await src.decode()
  const r = loader.getBoundingClientRect()
  const f = previewFrame(src.naturalWidth, src.naturalHeight, r.width || innerWidth, r.height || innerHeight)
  bg.width = f.w; bg.height = f.h
  const ctx = bg.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(src, f.sx, f.sy, f.sw, f.sh, 0, 0, f.w, f.h)
  const img = ctx.getImageData(0, 0, f.w, f.h), winter = winterAt(prefs.season, 0)
  paintPreview(img.data, f, winter, prefs.season === 'autumn', prefs.season === 'spring')
  ctx.putImageData(img, 0, 0)
  loader.classList.toggle('winter', winter)
  loader.classList.add('hasbg')
  // (two frames, so the fade is under way before the world's work holds up the page: it runs on without it)
  await nextFrame(); await nextFrame()
}
function hideLoader() {
  setLoading(false)
  const loader = $('#loader')
  if (!loader || loader.hidden) return
  if (reduce) { loader.hidden = true; return }
  loader.classList.add('out')
  let done = false
  const finish = () => { if (done) return; done = true; loader.hidden = true }
  loader.addEventListener('transitionend', e => { if (e.target === loader) finish() }, { once: true })
  setTimeout(finish, 700)
}
// the map editor's edits not yet saved to src/world/mapedits.json (developer mode only)
function mapEditsKept() {
  if (!DEV) return {}
  // (less those in the file since: taken.js)
  try { return lessTaken(JSON.parse(localStorage.getItem(MAP_EDITS) || '{}') || {}, TAKEN) } catch { return {} }
}
const nextFrame = () => new Promise(r => requestAnimationFrame(r))

const engine = createEngineSound(engineAudio)
const cabinAudio = new URLSearchParams(location.search).has('cabinAudio')

async function boot() {
  if (OUT) outside = await import('./story/outside.js')
  const completed = STORY && window.frameElement?.dataset.completed
  if (typeof completed === 'string') shade = (await import('./story/shade.js')).storyShade(completed.split(','))
  renderLoad(loadState.snapshot())
  // what the player has done to the roads (S.roads, a list of actions by board): replayed on each board as it is built
  const plans = CHECK_PAGE ? {} : S.roads || {}
  try {
    // the world: the real map at about 1:6 (src/world/index.js), in a chunk of its own
    const worldCode = import('./world/index.js')
    worldCode.catch(() => {}) // (reported below, where it is awaited)
    // (the background first, but never waiting long for it)
    await Promise.race([showPreview().catch(err => console.warn('loading background:', err)), new Promise(r => setTimeout(r, 1000))])
    const { createWorld } = await worldCode
    world = await createWorld($('#mapbox'), {
      shade, tripText,
      tip,
      onBale: () => hay(),
      onGolden: () => { const v = bonus(S); note(S.paper, 'golden'); sfx('golden'); news(`Guldbal! Du säljer den till en samlare för ${eur(v)}.`); afterChange(); return `+${eur(v)}` },
      onFollow: followChip,
      onWalk: walkUI,
      onPlaceState: placeUI,
      // (the mouse wanted for first person but not captured: the note to click, world/mouselock.js)
      onMouseLock: ({ wanted, locked }) => {
        if (OUT && outsideLocked && wanted && !locked) outsideEscape()
        outsideLocked = locked
        $('#mousecap').hidden = !wanted || locked || !matchMedia('(any-pointer: fine)').matches },
      onPlacePrompt: placePromptUI,
      onPlaceSound: (...a) => sfx(...a),
      onCatalog: openCatalog,
      onPlaceError: () => news('Det gick inte att gå in. Försök igen.'),
      onDrive: (car, cockpit, distance) => engine.update(car, cockpit || (cabinAudio && !distance), distance),
      onImpact: imp => sfx(imp.fatal ? 'carCrash' : 'carBump', imp.severity),
      // the raggare's meetup at Kungsporten (vehicles.js): only the news
      onMeet: place => { const N = MEET_NEWS[place] ?? MEET_NEWS.kungsporten; news(N[Math.floor(Math.random() * N.length)]) },
      // Ville's taxi overtook blind and a car coming the other way ended in the ditch (vehicles.js): the toll, and the paper
      onVilleCrash: () => {
        if (!villeCrash(S)) return
        sfx('crash'); note(S.paper, 'flags', 'villekrasch')
        news(`Ville körde om i full fart och en mötande bil hamnade i diket. Två döda. Ville och hans Pösö klarade sig utan en repa. −${VILLE_CRASH_INFL} inflytande, och ${councilOn(S) ? 'fullmäktige är upprört' : 'byborna är rasande'}.`)
        later(() => extraEdition(s => s.flags.includes('villekrasch')), 4000)
        afterChange()
      },
      // (the map editor, developer mode: its edits kept in the browser until saved to the file, junctionedit.js)
      onMapAdding: on => jed.mapAdding(on),
      onMapLift: dy => mck.lift(dy),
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
        if (m === 'lovisa' && !lovisaSeen) { lovisaSeen = true; news(byCar ? 'E18 går hela vägen till Lovisa. Skogen tar slut först när man nästan är framme.' : 'Östbanan går hela vägen till Lovisa. Tåget stannar mitt emot E18, och Lovisaborna vinkar från perrongen.') }
      },
    }, { ...(OUT && { fenceHoles: [outside.HOLE] }), reduceMotion: reduce, autoFollow: prefs.autoFollow, quality, forceWebGL: bootRenderer === 'webgl', time: CHECK_PAGE ? 'day' : prefs.time, season: CHECK_PAGE ? 'summer' : prefs.season, weather: CHECK_PAGE ? 'clear' : prefs.weather, carKind: prefs.car, homeArt: prefs.homeArt, cover: mapCover(), roads: plans, mapEdits: mapEditsKept(), onProgress: (_m, p) => renderLoad(loadState.update(undefined, p)) })
    // (developer mode: shift-click a truck to send it to its depot, a bus to the bus station)
    world.setDev?.(DEV)
    setDebug()
    if (resting) world.paused = true
    setMapCover = (c, now) => world.setCover(c, now)
  } catch (err) {
    console.error(err)
    // A renderer or network failure says nothing about either board's saved edits.
    renderLoad(loadState.fail('Kartan kunde inte laddas. Du kan fortsätta spela i panelen.'))
    $('#fallback').hidden = false
    $('#golovisa').disabled = true
    return
  }
  if (import.meta.env.DEV) { window.__world = world; window.__sound = bedLevels }
  drawWorld()
  if (OUT) outside.goOutside(world, new URLSearchParams(location.search), { reduce, hint: s => { $('#fphint').hidden = !s; if (s) $('#fphint').textContent = s } })
  renderLoad(loadState.finish())
  // The whole gyroscope swings flat and points north during the fade, each part from its current angle.
  if (!reduce) {
    for (const part of document.querySelectorAll('.gimbal, .dial, .rose, .needle')) {
      part.animate([{ transform: getComputedStyle(part).transform }, { transform: 'none' }],
        { duration: 420, easing: 'ease-out', fill: 'forwards' })
    }
  }
  booted = true
  // wait two animation frames so initial LOD chunks, forest and shaders have rendered before lifting the veil
  await nextFrame()
  await nextFrame()
  hideLoader()
  if (OUT) outside.tellParent({ ready: true })
  // the junction editor's own page (index.html?dev&korsningar[=K12]): the editor beside the map, the game's panels hidden
  if (DEV && JED_PAGE != null) jed.page(JED_PAGE)
  if (CHECK_PAGE) mck.page()
  // the controls hint goes away once the player has used the map
  const hint = $('.hint'), hide = () => hint.classList.add('gone'), cvs = $('#mapbox canvas')
  cvs.addEventListener('pointerdown', hide, { once: true })
  cvs.addEventListener('wheel', hide, { once: true, passive: true })
  setTimeout(hide, 15000)
}

// ---------- actions ----------
$('#sellHay').addEventListener('click', hay)
$('#retryMap').addEventListener('click', () => { save(); location.reload() })
function hay() {
  if (S.jailed) return
  const v = click(S)
  sfx('bale')
  if (S.clicks === 1) news('Första höbalen såld. Kullbert på granngården höjer på ögonbrynen.')
  update()
  return `+${eur(v)}`
}
let forkTimer = 0
document.addEventListener('click', e => {
  const b = e.target.closest('[data-b]'), p = e.target.closest('[data-p]')
  if (b) {
    const id = b.dataset.b
    if (buy(S, id)) {
      note(S.paper, 'buy', id); sfx('buy')
      if (S.own[id] === 1 && FIRST[id]) news(FIRST[id])
      else if (id === 'dc') {
        const yes = POLITICIANS.filter((_, i) => !councilOn(S) || votesYes(S, i))
        news(`${yes[(S.own.dc - 1) % yes.length]} röstar ja. Googol bygger datacenter nummer ${S.own.dc}.`)
      }
      afterChange()
    }
  } else if (p) {
    const id = p.dataset.p, pr = PROJECTS.find(x => x.id === id)
    // choosing a route takes two clicks: there is no way back
    if (pr.fork && armedFork !== id) {
      armedFork = id; update()
      if (storyDelays) storyDelays.cancel(forkTimer); else clearTimeout(forkTimer)
      forkTimer = later(() => { armedFork = null; update() }, 4000)
      return
    }
    if (project(S, id)) {
      armedFork = null
      note(S.paper, 'proj', id); sfx('project')
      // (Radio Gupi after Hammars has sunk: the builders forget the mast)
      if (id === 'p_gupi' && S.gupiLate > 0) note(S.paper, 'flags', 'gupiGlomd')
      news(id === 'p_gupi' && S.gupiLate > 0 ? GUPI_FORGOT : MSG[id] ?? pr.n); afterChange(); world?.project(id)
      // the fork gets an extra edition
      if (pr.fork) later(() => extraEdition(s => s.proj.includes(id)), 6000)
      if (id === 'p_flyg') win()
    }
  }
})
// what each councillor does with an envelope
const TAKES = [
  'Bengt Brännvinsson stoppar kuvertet i innerfickan och klappar på det.',
  'Pirjo Pykälä tar emot kuvertet och frågar om det räcker till hummer.',
  'Ulf Ulfsson tar emot kuvertet och lovar att läsa det på tåget.',
  'Rauno Rahakas tar emot kuvertet och berättar om det för alla på Wärdshuset.',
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
    news(`Du lånar ut ${S.contract.n} tåg till Neste. De kör ${CARGO_TO[S.contract.cargo]}, och pendlarna står kvar på perrongen.`)
    afterChange()
  }
  if (e.target.id === 'gno' && declineOffer(S)) { news('Du tackar nej. Neste ringer någon annan.'); afterChange() }
})
$('#haxjob').addEventListener('click', e => {
  if (e.target.id === 'hyes' && acceptGravel(S)) {
    const j = S.gravel.job
    sfx('buy'); news(j.place === 'hax' ? (haxRisky(S) ? 'En dumper kör grus till Hax. Håll i dig i groparna.' : 'En dumper kör grus till Hax, på ny asfalt.') : `En dumper kör grus till ${j.where}.`)
    if (j.place === 'hax') world?.haxGo(GRAVEL_TRIP)
    afterChange()
  }
  if (e.target.id === 'hno' && declineGravel(S)) { news('Du tackar nej. De kör till Biltema och köper en säck grus själva.'); afterChange() }
})
$('#lfest').addEventListener('click', () => {
  if (lfest(S)) { note(S.paper, 'flags', 'lfest'); sfx('party'); news('Kräftskiva på Lovisa torg! Lovisaborna sjunger snapsvisor och glömmer kärnkraftverket en stund.'); afterChange() }
})
$('#sop').addEventListener('click', e => {
  if (e.target.id === 'syes') {
    const o = S.sop.offer
    if (o && acceptSop(S)) { sfx('buy'); news(`${o.n} sopbilar kör ${o.from}s sopor till Valkom. Lovisaborna ser dem dåna förbi.`); afterChange() }
  }
  if (e.target.id === 'sno' && declineSop(S)) { news('Du tackar nej. Soporna får stanna där de är, för den här gången.'); afterChange() }
})
// the train to Lovisa, or back to Borgå
$('#golovisa').addEventListener('click', () => world?.travel(onMain ? 'lovisa' : 'main'))
$('#klag').addEventListener('click', e => {
  if (e.target.id === 'kyes') {
    const o = S.klag.offer
    if (o && cleanUp(S)) { sfx('buy'); news(`Du skickar en städpatrull till Valkom. ${o.from} är nöjd, för den här gången.`); afterChange() }
  }
  if (e.target.id === 'kno' && ignoreKlag(S)) { klagged(); afterChange() }
})
// a complaint ignored (or left to run out) ends up in Borgåbladet
function klagged() {
  const o = S.klag.last
  note(S.paper, 'flags', 'klag')
  news(`Ingen bryr sig om ${o.from}s klagomål. Hen skriver en insändare till Borgåbladet, och Lovisa blir argare.`)
}
$('#annons').addEventListener('click', () => {
  if (advertise(S)) {
    note(S.paper, 'annons'); sfx('paper')
    news(S.ads <= 2 ? 'Du köper en helsidesannons i Borgåbladet. Chefredaktören ber reportern ta det lugnt med kuverten.'
      : 'Du köper en helsidesannons till. Chefredaktören tar emot pengarna men suckar. Nina Nyfiken lyssnar allt mindre på honom.')
    afterChange()
  }
})
$('#strom').addEventListener('click', () => {
  if (toggleStrom(S)) {
    news(stromOn(S) ? 'Du betalar underhållet av fisktrappan i Strömsberg igen. Laxen och fullmäktige tackar.'
      : 'Du slutar betala för fisktrappan i Strömsberg. Laxen får klättra själv, och fullmäktige märker det.')
    afterChange()
  }
})
$('#laxfest').addEventListener('click', () => {
  if (laxfest(S)) {
    note(S.paper, 'flags', 'laxfest'); sfx('party')
    news(councilOn(S) ? 'Laxfest i Saxby! Fullmäktige grillar lax vid forsen och glömmer att vara sura.' : 'Laxfest i Saxby! Byborna grillar lax vid forsen och glömmer sin ilska.')
    afterChange(); world?.laxfest()
  }
})
// what Ville says when he comes back from Gupittaa with nothing
// the raggare's meetups at Kungsporten (the map's old cars, vehicles.js meetStep)
const MEET_NEWS = {
  kungsporten: [
    'Raggarträff på Kungsportens parkering! Gamla bilar, öppna motorhuvar och kö i rondellerna.',
    'Raggarna samlas vid Kungsporten igen. Den som ska till Motonet får vänta i rondellen.',
    'Det mullrar vid Kungsporten: raggarträff, och ingen kommer in på parkeringen på en stund.',
  ],
  snigel: [
    'Raggarträff på Snigels nya parkering! Korv, kaffe och V8:or på tomgång bredvid tankbilen.',
    'Raggarna har hittat Snigel. Personalen säljer slut på korven, grannarna klagar på mullret.',
    'Snigel bjuder raggarna på kaffe så länge de inte varvar vid pumparna. Det håller i fem minuter.',
  ],
}
const VILLE_LOST_NEWS = [
  'Ville är tillbaka från Gupittaa utan portföljen. Han minns en karaokebar och att styrelsen sjöng dansband till klockan tre. Inflytande: noll.',
  'Ville kom hem med en ny tatuering och ett kvitto på 40 kebaber. Styrelsen säger att de aldrig träffat honom.',
  'Ville tog fel tåg och hamnade i Nådendal. Portföljen ligger kvar på en bänk i Gupittaa, säger han.',
]
// how long the cars cruise on the map (the game's effect is instant)
const CRUISE_SHOW = 45
$('#cruise').addEventListener('click', () => {
  if (cruise(S)) {
    note(S.paper, 'flags', 'cruise'); sfx('party')
    news(councilOn(S) ? 'Nattcruising i Kreppelby! Fullmäktige sitter i baksätet på en Cadillac och vinkar.' : 'Nattcruising i Kreppelby! Gamla amerikanare glider längs Jackarbyvägen, och byborna glömmer att vara arga.')
    afterChange(); world?.cruise(CRUISE_SHOW)
    cruiseMusic = CRUISE_SHOW; followChip(followKind, followObj)
  }
})
$('#ville').addEventListener('click', () => {
  if (sendVille(S)) {
    sfx('kuvert')
    news(`Ville kör till Gupittaa med en portfölj i baksätet. Han är tillbaka om ${VILLE_TRIP} sekunder, säger han.`)
    afterChange()
  }
})
$('#fest').addEventListener('click', () => {
  if (party(S)) { note(S.paper, 'fest'); sfx('party'); news('Korvgrillfest vid Tjusterby skola. Ilskan sjunker.'); afterChange(); world?.party() }
})
$('#dinner').addEventListener('click', () => {
  if (dinner(S)) { note(S.paper, 'dinner'); sfx('dinner'); news(DINNER[(S.dinner - 1) % DINNER.length]); afterChange(); world?.dinner() }
})
// a button that starts over asks once more: armed is the one waiting for its second click. #restart begins a new game;
// #erase also forgets what is kept between games (its text doesn't say what that is: the endings are a secret)
const DANGER = { restart: ['Börja om från början', () => restart()], erase: ['Radera all sparad data', () => { endings = []; try { localStorage.removeItem(ENDS) } catch { /* private mode */ } restart() }] }
let armed = null, armedT = 0
function disarm() {
  clearTimeout(armedT); armed = null
  for (const id in DANGER) { $(`#${id}`).textContent = DANGER[id][0]; $(`#${id}`).classList.remove('armed') }
}
for (const id in DANGER) $(`#${id}`).addEventListener('click', () => {
  if (armed === id) { disarm(); return DANGER[id][1]() }
  disarm()
  armed = id; $(`#${id}`).textContent = 'Säker? Klicka igen'; $(`#${id}`).classList.add('armed')
  armedT = setTimeout(disarm, 3000)
})
function restart() {
  // a new game has the map's own roads: a board built from the player's roads is built again
  if (Object.keys(S.roads || {}).length) { S = newGame(); save(); location.reload(); return }
  world?.travel('main', true)
  S = newGame(); armedFork = null; airState = null; sig = ''; wasCouncil = false; boycott = false; digging = false; dumpWas = 'work'; laxWas = false; warned = false; jailing = false
  goldenIn = 75; riotWas = false; gupiWaiting = false; lovisaSeen = false
  $('#travelError').hidden = true
  disarm(); sheet.close(); $('#ov').hidden = true; paperAt = null; paperDot()
  news('Du har köpt en höpress i Tjusterby. Klicka på höbalen för att sälja hö.')
  afterChange()
  world?.home()
}
function afterChange() { update(); drawWorld(); save() }

// ---------- map tools ----------
// The compact buttons cycle on click. Each flyout also offers every choice directly.
// Take the current icon and both accessible names from the same labelled options.
function mapTool(id, key, next, apply) {
  const button = $(id), menu = button.previousElementSibling
  const options = new Map()
  for (const option of menu.querySelectorAll('.topt')) {
    const mode = option.dataset[key]
    options.set(mode, option)
    option.addEventListener('click', e => {
      select(mode)
      if (e.detail > 0) option.blur()
    })
  }
  function show() {
    const mode = prefs[key], current = options.get(mode)
    for (const [value, option] of options) option.setAttribute('aria-pressed', String(mode === value))
    button.replaceChildren(current.querySelector('svg').cloneNode(true))
    button.setAttribute('aria-label', menu.getAttribute('aria-label') + ', ' + current.textContent +
      '. Byt till ' + options.get(next(mode)).textContent.toLowerCase())
  }
  function select(mode) {
    prefs[key] = mode
    savePrefs()
    apply(mode)
    show()
  }
  button.addEventListener('click', e => {
    select(next(prefs[key]))
    if (e.pointerType === 'touch' || matchMedia('(hover: none)').matches) button.focus({ preventScroll: true })
    else if (e.detail > 0) button.blur()
  })
  show()
}
mapTool('#vday', 'time', nextMode, mode => world?.setTime(mode))
mapTool('#vwinter', 'season', nextSeason, mode => world?.setSeason(mode))
mapTool('#vweather', 'weather', nextWeather, mode => world?.setWeather(mode))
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
  $('#vroads').classList.add('on'); $('#vroads').setAttribute('aria-expanded', 'true')
  roadUi(roadEd.state())
}
function closeRoads() {
  world?.closeRoads(); roadEd = null
  rbox.hidden = true
  $('#vroads').classList.remove('on'); $('#vroads').setAttribute('aria-expanded', 'false')
}
$('#vroads').addEventListener('click', () => roadEd ? closeRoads() : openRoads())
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
  $('#loader').classList.remove('out', 'err', 'hasbg')
  $('#loader').hidden = false
  location.reload()
})

// ---------- frame rate ----------
// always on, in or out of developer mode (the map counts it once a second: world/index.js api.fps)
setInterval(() => {
  if (!world?.fps || CHECK_PAGE) return
  // (out on the map in the story: its page shows it)
  if (OUT) { outside?.tellParent({ fps: world.fps }); return }
  // (on the story's computer: as the story's settings say)
  if (STORY && prefs.storyFps === 'off') { $('#fps').hidden = true; return }
  $('#fps').textContent = `${world.fps} fps`
  $('#fps').hidden = false
}, 500)

// ---------- speedometer ----------
// while driving in first person, above the frame rate in the same look (world/index.js api.driveSpeed, km/h); the text
// only written when it changes
let shown = ''
setInterval(() => {
  const v = world?.driveSpeed, el = $('#speed')
  if (v == null) { if (!el.hidden) { el.hidden = true; shown = '' } return }
  const kmh = Math.round(Math.abs(v)), box = world.driveBox, g = box.gear, dmg = Math.round((world.driveDamage || 0) * 100)
  const isSupra = box.spec === 'supra'
  const gear = box.launch ? 'Startklar' : g < 0 ? 'R' : (box.manual ? 'M' : 'D') + g
  const mode = box.manual ? 'Manuell' : box.cruise > 0 ? `Farthållare ${box.cruise}` : 'Automat'
  const dsc = isSupra ? (box.dsc ? 'VSC av' : 'VSC på') : (box.dsc ? 'DSC av' : 'DSC på')
  const rpmText = box.manual ? ` · ${Math.round(box.rpm / 100) * 100} varv/min` : ''
  const extra = isSupra && box.boost > .05 ? ` · ${(box.boost * 1.4).toFixed(1)} bar` : ''
  const text = `${gear} · ${kmh} km/h${rpmText}${dmg > 0 ? ` · Skada ${dmg} %` : ''}\n${mode} · ${dsc}${extra}`
  if (text !== shown) { shown = text; el.textContent = text }
  el.classList.toggle('dmg-warn', dmg >= 35 && dmg < 70)
  el.classList.toggle('dmg-crit', dmg >= 70)
  if (el.hidden) el.hidden = false
}, 100)

// ---------- debug mode ----------
// Felsökningsläge (src/debug.js): only in developer mode, saved in prefs.debug. The collision boxes on the map and a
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
  // (the debug tools in place of the game's build and project buttons: the game is endless then anyway; style.css)
  document.body.classList.toggle('dbgmode', on)
  // (folded to start with on a phone, where it would cover most of the map)
  foldDebug(prefs.debugFold ?? matchMedia('(max-width:820px)').matches)
  clearInterval(dbgTimer)
  if (!on) { $('#jedlg')?.close(); return }
  drawDebug(); dbgTimer = setInterval(drawDebug, 500)
}
function drawDebug() {
  { const j = world?.debugSelected?.(), n = world?.debugSummoned?.() ?? 0
    $('#dbgsel').textContent = (j ? `Korsning ${j.id}: ${j.name}` : 'Ingen korsning vald (flytta vyn till en)') + (n ? ` · ${n} tillkallade` : '')
    for (const b of $('#dbgtools').querySelectorAll('[data-sum], #dbgq')) b.disabled = !j }
  if (prefs.debugFold) return
  const st = world?.debugStats?.(HELD)
  $('#dbgtext').textContent = debugLines(st, st?.sel).join('\n')
}
function foldDebug(fold) {
  prefs.debugFold = fold
  $('#dbg').classList.toggle('fold', fold)
  $('#dbgfold').setAttribute('aria-expanded', String(!fold))
  $('#dbgfold').title = fold ? 'Visa felsökningen' : 'Dölj felsökningen'
  $('#dbgfh').textContent = fold ? 'Visa' : 'Dölj'
}
$('#dbgfold').addEventListener('click', () => { foldDebug(!prefs.debugFold); savePrefs(); drawDebug() })
// the traffic log (src/debuglog.js): saved as a JSON file with instructions for whoever reads it, and the game's state
// (first asking the person what they saw: their own words go at the top of the file, details)
const dbgDlg = $('#dbgdlg')
// (two steps: what they saw, then the log itself to copy, or to download where the page may: an app's web view may not)
// The picture of the map (world.debugShot: the view with the vehicles' ids and the junctions' K tags drawn in) is taken
// the moment Spara logg is pressed, as the person saw it, and offered beside the log under the same name (.jpg), its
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
$('#dbgsave').addEventListener('click', () => {
  if (!world?.debugLog) return
  try { dbgShot = world.debugShot?.() ?? null } catch { dbgShot = null }
  const sel = world.debugStats?.(HELD)?.sel
  $('#dbgfollowed').textContent = sel ? `Du följer ${sel.name}${sel.id ? ` (${sel.id})` : ''}: det kommer med i loggen.` : ''
  dbgStep(false)
  dbgDlg.showModal()
  $('#dbgdetails').focus()
})
for (const b of ['#dbgcancel', '#dbgcancelx', '#dbgdone']) $(b).addEventListener('click', () => dbgDlg.close())
dbgDlg.addEventListener('close', () => dbgStep(false))
$('#dbgform').addEventListener('submit', e => {
  e.preventDefault()
  const text = $('#dbgdetails').value.trim()
  if (!text) return
  const data = world?.debugLog?.({ game: { own: S.own, route: S.route ?? null, ang: Math.round(S.ang) } }, text)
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
$('#dbgclear').addEventListener('click', () => { world?.debugLogClear?.(); drawDebug() })
// the debug tools (#dbgtools): vehicles summoned to the junction they act on, queues into it, fast-forward, clear
for (const b of $('#dbgtools').querySelectorAll('[data-sum]')) b.addEventListener('click', () => { const k = b.dataset.sum; world?.debugSummon?.(k, k === 'bil' ? 20 : 10); drawDebug() })
$('#dbgq').addEventListener('click', () => { world?.debugQueueAll?.(8); drawDebug() })
$('#dbgff').addEventListener('click', () => { world?.debugStep?.(30, .1); drawDebug() })
$('#dbgunsum').addEventListener('click', () => { world?.debugUnsummon?.(); drawDebug() })
// the junction editor (src/junctionedit.js): the junction the tools act on, drawn from above and tuned live
const jed = junctionEditor({ $, world: () => world, dev: DEV })
$('#dbgjed').addEventListener('click', () => jed.open())
const mck = mapCheck({ $, world: () => world })
$('#setmcheck').addEventListener('click', () => { const u = new URL(location.href); u.searchParams.set('dev', ''); u.searchParams.set('karta', ''); location.href = u.href })
const junctionPage = () => { location.href = '?dev&korsningar' }
$('#dbgjpage').addEventListener('click', junctionPage)
$('#setjpage').addEventListener('click', junctionPage)
// the asset editor: on the dev server /editor.html; in the preview its own build (bun run build:editor) under editor/,
// where a build without it says so
// (say: where to tell that this build has none)
async function assetEditor(say) {
  const url = import.meta.env.DEV ? './editor.html' : './editor/editor.html'
  try { if ((await fetch(url, { cache: 'no-store' })).ok) { location.href = url; return } } catch { /* not there */ }
  say.textContent = 'Modellredigeraren finns inte i den här versionen'
}
$('#dbgasset').addEventListener('click', () => assetEditor($('#dbgsel')))
$('#setasset').addEventListener('click', () => assetEditor($('#toolnote')))
// ---------- settings ----------
// the colour theme: green (the default), light or oled. index.html sets data-theme before the first paint; this keeps it in step
const THEMES = ['green', 'light', 'oled']
function setTheme(t) {
  prefs.theme = THEMES.includes(t) ? t : 'green'
  if (prefs.theme === 'green') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = prefs.theme
}
setTheme(prefs.theme)
const sheet = $('#settings')
// (MSAA follows the quality only at load: the rest changes at once, the anti-aliasing after a reload)
function qualityNote() {
  const changed = Boolean(world && prefs.quality !== quality)
  $('#qnote').textContent = changed ? 'Upplösning, skuggor, träd, terräng och effekter är redan ändrade. Ladda om kartan för att även byta kantutjämning.' : ''
  $('#reload').hidden = !changed
}
function rendererNote() {
  const want = prefs.renderer
  const changed = Boolean(world && want !== bootRenderer)
  const fallback = Boolean(world && !changed && want === 'webgpu' && world.backend === 'webgl2')
  $('#gnote').textContent = changed
    ? `Ladda om kartan för att byta till ${want === 'webgl' ? 'WebGL 2' : 'WebGPU'}.`
    : fallback
      ? 'WebGPU saknas i webbläsaren — kör WebGL 2.'
      : world?.backend
        ? `Kör ${world.backend === 'webgpu' ? 'WebGPU' : 'WebGL 2'}.`
        : ''
  $('#greload').hidden = !changed
}
function showVol(input) { input.nextElementSibling.value = `${input.value} %` }
$('#vset').addEventListener('click', () => {
  sheet.querySelector(`input[name=theme][value="${prefs.theme}"]`).checked = true
  sheet.querySelector(`input[name=quality][value="${prefs.quality}"]`).checked = true
  sheet.querySelector(`input[name=renderer][value="${prefs.renderer}"]`).checked = true
  sheet.querySelector(`input[name=autofollow][value="${prefs.autoFollow ? 'on' : 'off'}"]`).checked = true
  sheet.querySelector(`input[name=dev][value="${DEV ? 'on' : 'off'}"]`).checked = true
  $('#debugset').hidden = !DEV
  // (the tools' own pages, easy to find on a phone too, where the debug tools are at the bottom of the panel)
  $('#toolset').hidden = !DEV
  sheet.querySelector(`input[name=debug][value="${prefs.debug ? 'on' : 'off'}"]`).checked = true
  sheet.querySelector(`input[name=stress][value="${stressOf(prefs)}"]`).checked = true
  for (const k of ['master', 'sfx', 'amb', 'radio']) { const r = sheet.querySelector(`input[name=${k}]`); r.value = prefs.vol[k]; showVol(r) }
  qualityNote(); rendererNote(); disarm()
  sheet.showModal()
  sheet.querySelector('input[name=theme]:checked').focus()
})
sheet.addEventListener('change', e => {
  const { name, value } = e.target
  if (name === 'theme') setTheme(value)
  if (name === 'quality') { prefs.quality = value === 'low' ? 'low' : 'high'; world?.setQuality(prefs.quality); qualityNote() }
  if (name === 'renderer') { prefs.renderer = value === 'webgl' ? 'webgl' : 'webgpu'; rendererNote() }
  if (name === 'autofollow') { prefs.autoFollow = value === 'on'; world?.setAutoFollow(prefs.autoFollow) }
  if (name === 'debug') { prefs.debug = value === 'on'; setDebug() }
  if (name === 'stress') { prefs.debugStress = +value; setDebug() }
  // developer mode: save this game and reload with or without ?dev in the URL
  if (name === 'dev') {
    save()
    const p = new URLSearchParams(location.search)
    if (value === 'on') p.set('dev', ''); else p.delete('dev')
    const q = p.toString().replace(/(^|&)dev=(?=&|$)/, '$1dev')
    location.replace(location.pathname + (q ? `?${q}` : '') + location.hash)
    return
  }
  savePrefs()
})
// volumes follow the slider as it moves, and are saved when it is let go (the change above)
sheet.addEventListener('input', e => {
  if (!(e.target.name in prefs.vol)) return
  prefs.vol[e.target.name] = +e.target.value; showVol(e.target); setVols()
})
// the effects slider plays the till, so the player hears how loud effects are
sheet.addEventListener('change', e => { if (e.target.name === 'sfx' || e.target.name === 'master') sfx('buy') })
$('#reload').addEventListener('click', () => { save(); location.reload() })
$('#greload').addEventListener('click', () => {
  save(); savePrefs()
  if (urlWebGL && prefs.renderer === 'webgpu') {
    const p = new URLSearchParams(location.search)
    p.delete('webgl')
    const q = p.toString().replace(/(^|&)dev=(?=&|$)/, '$1dev')
    location.replace(location.pathname + (q ? `?${q}` : '') + location.hash)
    return
  }
  location.reload()
})
sheet.addEventListener('close', disarm)
// a click on the dimmed page outside the box closes it
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close() })

// ---------- the good ending ----------
function win() {
  keepEnding()
  airState = 'building'; drawWorld()
  const done = world ? world.buildAirport() : new Promise(r => setTimeout(r, 600))
  done.then(inGame(() => {
    airState = 'done'; drawWorld(); sfx('win')
    news('Helsingfors-Tjusterby flygplats är invigd! Första planet lyfter.')
    save()
    later(showWin, reduce || !world ? 300 : 11000)
  }))
}
const score = extra => `<div class="score"><div><b>${mmss(S.wonAt || S.t)}</b>speltid</div><div><b>${nf0.format(S.clicks)}</b>klick</div><div><b>${S.kuvert}</b>kuvert</div>${extra}</div>${secretRow()}`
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
  $('#ov').innerHTML = `<div class="paper" role="dialog" aria-modal="true" aria-labelledby="wh">
    <div class="mast">Borgåbladet</div>
    <div class="dl"><span>Extranummer</span><span>Nr ${S.paper.no + 1}</span><span>2,50 €</span></div>
    <div class="stamp">BRA SLUT</div>
    <h2 id="wh">Flygplatsen i Tjusterby är invigd</h2>
    <p>Östbanan tar resenärerna till terminalen på 23 minuter, och första planet lyfter mot Tel Aviv över höfälten. Byborna är fortfarande arga, men nu med utsikt över landningsbanan.</p>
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
  $('#ov').innerHTML = `<div class="paper bladet jail" role="dialog" aria-modal="true" aria-labelledby="ah">
    <div class="mast">Borgåbladet</div>
    <div class="dl"><span>Extranummer</span><span>Nr ${S.paper.no + 1}</span><span>2,50 €</span></div>
    <div class="stamp jailst">SABOTAGE</div>
    <div class="kick">Kravallerna i Lovisa</div>
    <h2 id="ah">Albert släckte Lovisa</h2>
    <p class="lead">Efter ${Math.round(ALBERT_T)} sekunder av kravaller på torget tog sig Albert, en arg Lovisabo, in på Hästholmen i natt. Kärnkraftverket står still och datacentret bredvid är utbränt. Ingen kom till skada, men Hökungens imperium går inte längre på någon ström. Strålningen ligger enligt Strålsäkerhetscentralen på normal nivå. Hökungens planer gör det inte.</p>
    <p class="byline">Text: Nina Nyfiken</p>
    <div class="cols">
      <section><h3>Lovisaborna kommenterar</h3><ul>
        <li><b>Albert:</b> ”Jag sa att jag skulle stänga av det. Ingen lyssnade.”</li>
        <li><b>En granne i Valkom:</b> ”Nu luktar det rök i stället för sopor. Det är faktiskt bättre.”</li>
        <li><b>Lovisa stadsstyrelse:</b> ”Vi har aldrig fått något kuvert. Det kanske var felet.”</li>
      </ul></section>
      <section><h3>Insändare</h3><blockquote><p>${S.klag.ignored ? `Jag ringde om soporna ${S.klag.ignored > 1 ? `${S.klag.ignored} gånger` : 'en gång'}. Ingen svarade. Nu svarar ingen i Tjusterby heller.` : 'Han bjöd på kräftor, men aldrig tillräckligt ofta.'}</p><cite>Fortfarande arg, Lovisa</cite></blockquote></section>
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
  news('Borgåbladet avslöjar kuverten igen. Åklagaren har allt hon behöver. Det knackar på dörren.')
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
  const dub = S.done.p_dubbel ? 'dit det numera går dubbelspår' : S.route === 'ostbanan' ? 'dit tåget går, med byte' : 'dit det inte går något tåg'
  $('#ov').innerHTML = `<div class="paper bladet jail" role="dialog" aria-modal="true" aria-labelledby="jh">
    <div class="mast">Borgåbladet</div>
    <div class="dl"><span>Extranummer</span><span>Nr ${S.paper.no + 1}</span><span>2,50 €</span></div>
    <div class="stamp jailst">FÄNGELSE</div>
    <div class="kick">Andra avslöjandet</div>
    <h2 id="jh">Hökungen döms till fängelse</h2>
    <figure class="jailfig">${JAIL_PIC}<figcaption>Hökungens nya adress. Höbalen fick han ta med sig som kudde.</figcaption></figure>
    <p class="lead">Tingsrätten i Borgå dömde i dag Tjusterbys hökung till ${sentence()} fängelse för grovt givande av muta. Enligt domen har ${S.kuvert} bruna kuvert bytt ägare i stadshusets korridorer${S.dinner ? `, och fullmäktige har ätit hummer ${S.dinner} gånger på hans bekostnad` : ''}. Straffet avtjänas i Kervo fängelse, ${dub}.</p>
    <p class="byline">Text: Nina Nyfiken</p>
    <div class="cols">
      <section><h3>Fullmäktige kommenterar</h3><ul>
        <li><b>Bengt Brännvinsson:</b> ”Jag minns inga kuvert. Jag minns knappt Tjusterby.”</li>
        <li><b>Rauno Rahakas:</b> ”Jag fick flest. Skriv det.”</li>
        <li><b>Greta Grönkvist:</b> ”Jag sa ju det.”</li>
      </ul></section>
      <section><h3>Insändare</h3><blockquote><p>Äntligen blev det tyst på höfälten. Nu hör jag bara Nina Nyfikens skrivmaskin.</p><cite>Utvilad, Tjusterby</cite></blockquote></section>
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
  if (e.target.id === 'pprev') showPaper(paperAt - 1)
  if (e.target.id === 'pnext') showPaper(paperAt + 1)
})

// ---------- Borgåbladet ----------
let paperAt = null // the edition on screen, as an index into S.paper.list
function newEdition(extra) {
  if (S.won || S.jailed) return
  const ed = publish(S, S.paper, extra)
  sfx('paper')
  news(`Borgåbladet${extra ? ', extranummer' : ` nr ${ed.no}`}: ”${ed.head}”`)
  paperDot(); save()
}
// an extra edition, unless a regular one has carried the story already
function extraEdition(pending) { if (pending(S.paper.since)) newEdition(true) }
// the paper's button on the map, once there is an edition to read (no dot for a new one: #106)
function paperDot() {
  $('#vpaper').hidden = !S.paper.list.length
}
const MOODNUM = { nöjd: 80, avvaktande: 45, sur: 10 }
// a Hammarsbo, from under the water: blue, round-mouthed, with bubbles
const UNDER_FACE = `<span title="Hammarsbo"><svg viewBox="-7 -11 14 18" aria-hidden="true"><circle r="6.3" fill="#8fc3d6" stroke="#1d5268" stroke-width=".8"/><circle cx="-2.2" cy="-1.4" r=".9" fill="#1d5268"/><circle cx="2.2" cy="-1.4" r=".9" fill="#1d5268"/><circle cx="0" cy="2.6" r="1.3" fill="none" stroke="#1d5268" stroke-width="1"/><circle cx="2.6" cy="-8" r="1" fill="none" stroke="#2c86a0" stroke-width=".6"/><circle cx="4.4" cy="-10" r=".7" fill="none" stroke="#2c86a0" stroke-width=".5"/><circle cx="1.4" cy="-10.3" r=".5" fill="none" stroke="#2c86a0" stroke-width=".5"/></svg></span>`
const stop = t => /[.!?]$/.test(t) ? t : `${t}.`
function paperHTML(ed, i, n) {
  const q = ed.quote
  return `<div class="paper bladet" role="dialog" aria-modal="true" aria-labelledby="ph">
    <div class="mast">Borgåbladet</div>
    ${ed.extra ? '<div class="kick">Extranummer</div>' : ''}
    <h2 id="ph">${ed.head}</h2>
    <p class="lead">${ed.text}</p>
    <div class="cols">
      <section><h3>Nyheter</h3>${ed.items.length ? `<ul>${ed.items.map(x => `<li><b>${stop(x.h)}</b> ${x.t}</li>`).join('')}</ul>` : '<p class="none">Inga fler nyheter.</p>'}<p class="poll">${ed.poll}</p></section>
      <section><h3>Insändare</h3>${ed.letters.map(l => `<blockquote><p>${l.t}</p><cite>${l.s}</cite>${l.reply ? `<em>${l.reply}</em>` : ''}</blockquote>`).join('')}</section>
    </div>
    <figure class="pq${q.under ? ' under' : ''}">${q.under ? UNDER_FACE : face(MOODNUM[q.mood], q.who)}<blockquote>”${q.text}”</blockquote><figcaption>${q.who}, ${q.role || 'fullmäktige'}</figcaption></figure>
    <aside class="pad"><b>${stop(ed.ad.h)}</b> ${ed.ad.t}</aside>
    <p class="wx">Väder: ${ed.weather}</p>
    <div class="pnav"><button class="btn ghost" id="pprev" type="button"${i ? '' : ' disabled'}>‹ Äldre</button><button class="btn" id="pclose" type="button">Stäng</button><button class="btn ghost" id="pnext" type="button"${i < n - 1 ? '' : ' disabled'}>Nyare ›</button></div>
  </div>`
}
function showPaper(i = S.paper.list.length - 1) {
  const list = S.paper.list
  if (!list.length) return
  paperAt = Math.max(0, Math.min(list.length - 1, i))
  const ed = list[paperAt]
  $('#ov').innerHTML = paperHTML(ed, paperAt, list.length)
  $('#ov').hidden = false
  S.paper.read = Math.max(S.paper.read, ed.no); paperDot()
  $('#pclose').focus({ preventScroll: true })
}
function closePaper() { paperAt = null; $('#ov').hidden = true }
$('#vpaper').addEventListener('click', () => showPaper())

// ---------- loops ----------
let last = performance.now(), warned = S.ang >= BLOCKADE && !councilOn(S), goldenIn = 75, wasCouncil = councilOn(S), boycott = blocked(S)
let digging = S.susp >= SUSP_DIG, dumpWas = dumpState(S), laxWas = laxFestDue(S)
setInterval(() => {
  const now = performance.now(), dt = Math.min(1, (now - last) / 1000)
  last = now
  // (nor does the game go on, or sound, on the map check's page)
  if (storyPaused || CHECK_PAGE) return
  storyDelays?.step(dt * 1000)
  // the soundscape follows the camera (world.hear); without the map there is only the wind
  const scape = booted ? world.hear(S.route === 'googol' ? S.own.dc : 0) : null
  ambient({
    night: scape ? scape.night : +(prefs.time === 'night'), winter: scape ? scape.winter : +(prefs.season === 'winter'), scape,
    trains: S.route === 'ostbanan' && S.own.tag > 0,
  }, dt)
  radioStep(dt)
  if (S.jailed) return
  // the reporter publishes the moment suspicion hits 100, before it has a chance to sink again
  // (debug mode: no bad ending, game.js S.noEnd)
  S.noEnd = debugOn(DEV, prefs)
  const exposed = exposeDue(S), adOn = S.adT > 0
  tick(S, dt)
  if (adOn && !S.adT) news('Annonsen i Borgåbladet är glömd. Nina Nyfiken gräver i full fart igen.')
  if (DEV) devFill(S)
  // Jokerit's dump trucks: Pedro sabotages one, and the club is gone
  const jc = jokeritStep(S, dt).crash
  if (jc) {
    sfx('crash'); note(S.paper, 'flags', 'jokerit')
    news(`Pedro saboterade en lastbil! Jokerit-dumpern brann upp, och du har en dumper mindre${jc.infl ? `. Polisen ställer frågor: −${jc.infl} inflytande` : ''}.`)
    world?.jokeritCrash(jc.truck)
    later(() => { news(councilOn(S) ? 'Jokerit har gått i konkurs! Hela fullmäktige jublar.' : 'Jokerit har gått i konkurs! Byborna jublar och glömmer sin ilska.'); extraEdition(s => s.flags.includes('jokerit')) }, 5000)
    afterChange()
  }
  // the dump truck drivers' coffee (see dumpState)
  const dm = dumpState(S)
  if (dm !== dumpWas) {
    if (dm === 'tired') news('Dumperförarna har lagt av. Fem minuter utan kaffe är deras gräns: dumprarna står parkerade på Box Schakts gård tills de får en paus.')
    else if (dm === 'break') news('Kaffepaus! Dumprarna står vid Biltema i Kungsporten en minut.')
    else if (dumpWas === 'break') news('Kaffet är slut. Dumprarna kör igen.')
    dumpWas = dm; drawWorld()
  }
  // Benkku: the villagers have had enough
  const bk = benkkuStep(S, dt)
  if (bk.paid) { sfx('buy'); news(`Tel Aviv är imponerat av Benkku, och turisterna strömmar till: +${eur(bk.paid)}.`) }
  if (bk.fell) {
    sfx('crash'); note(S.paper, 'flags', 'benkku'); world?.benkkuFall()
    news(`Tjusterbyborna drog omkull Benkku med sina traktorer, och turisterna åker hem. ${councilOn(S) ? 'Fullmäktige rasar över kaoset' : 'Kaoset sprider sig i byn'}, och halva ditt inflytande är borta.`)
    later(() => extraEdition(s => s.flags.includes('benkku')), 4000)
    afterChange()
  }
  // the salmon: a Laxfest can be held
  if (laxFestDue(S) !== laxWas) { laxWas = laxFestDue(S); if (laxWas) { sfx('paper'); news(`Laxen är tillbaka! ${LAX_FEST[S.laxFests]} laxar har klättrat upp för fisktrappan i Strömsberg. Dags för Laxfest i Saxby.`) } afterChange() }
  // Ville back from Gupittaa
  const vs = villeStep(S, dt)
  if (vs?.infl) { sfx('buy'); note(S.paper, 'flags', 'ville'); news(`Ville är tillbaka från Gupittaa. Styrelsen är med på noterna: +${vs.infl} inflytande.`); afterChange() }
  if (vs?.lost) { sfx('crash'); news(VILLE_LOST_NEWS[(S.villeLost - 1) % VILLE_LOST_NEWS.length]); afterChange() }
  // gravel orders, and the Hax road
  const hx = gravelStep(S, dt)
  if (hx.offered) { sfx('paper'); news(`Telefonen ringer: ${S.gravel.offer.from} vill ha grus, ${eur(S.gravel.offer.pay)}. Svara inom ${GRAVEL_OFFER} sekunder.`); afterChange() }
  if (hx.expired) { news('Ingen svarade. Gruset får vänta.'); afterChange() }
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
  if (so.expired) { news('Ingen svarade. Kommunen ringer någon annan.'); afterChange() }
  if (so.paid) { sfx('buy'); note(S.paper, 'flags', 'sopor'); news(`${so.from}s sopor är på väg ut från Valkom: +${eur(so.paid)}.`); afterChange() }
  const kl = klagStep(S, dt)
  if (kl.offered) { sfx('paper'); news(`${S.klag.offer.from} i Lovisa ringer och klagar på soporna. Svara inom ${KLAG_OFFER} sekunder.`); afterChange() }
  if (kl.expired) { klagged(); afterChange() }
  if (rioting(S) !== riotWas) {
    riotWas = rioting(S)
    if (riotWas) { note(S.paper, 'flags', 'kravall'); sfx('honk'); news('Kravaller i Lovisa! Lovisaborna samlas på torget med facklor, och Albert har setts vid stängslet till kärnkraftverket.') }
    else news('Det lugnar sig i Lovisa. Albert går hem, för den här gången.')
    afterChange()
  }
  if (albertStep(S)) { albert(); return }
  // Neste
  const cs = contractStep(S, dt)
  if (cs.offered) { sfx('paper'); news(`Neste ringer: raffinaderiet behöver ${S.offer.n} tåglaster ${CARGO_TO[S.offer.cargo]}. Svara inom ${OFFER_TIME} sekunder.`); afterChange() }
  if (cs.expired) { news('Neste väntade inte. Dieseln går med lastbil i stället.'); afterChange() }
  if (cs.paid) { sfx('buy'); news(`Leveransen är framme! Neste betalar ${eur(cs.paid)}, och tågen går tillbaka till pendlarna.`); afterChange() }
  if (S.ang >= BLOCKADE && !warned && !councilOn(S)) { warned = true; note(S.paper, 'flags', 'blockad'); sfx('honk'); news('Byborna blockerar E18 med traktorer och pulla! Lastbilarna står i kö.'); drawWorld() }
  if (S.ang < BLOCKADE - 10) warned = false
  // the sea rises in Hammars (the Googol route)
  if (flooded(S) && !S.floodSeen) {
    S.floodSeen = true; note(S.paper, 'flags', 'flood'); sfx('flood'); news(S.route === 'ostbanan' ? FLOOD_BOX : FLOOD); afterChange()
    // once the water has risen, an extra edition fills the screen over the drowned village
    later(() => {
      if (!S.paper.since.flags.includes('flood') || S.won || S.jailed) return
      newEdition(true)
      if ($('#ov').hidden) showPaper()
    }, reduce || !world ? 800 : 16000)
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
    news(councilOn(S) ? `Borgåbladet avslöjar kuverten! Fullmäktige skäms offentligt och är sura på dig: −${EXPOSE_MOOD} för alla.` : `Borgåbladet avslöjar kuverten! Byborna rasar: ilskan +${EXPOSE_ANG}.`)
    afterChange()
    later(() => extraEdition(s => s.flags.includes('expose')), 4000)
  }
  // golden bales now and then
  if (world && booted && !S.won && !document.hidden) {
    goldenIn -= dt
    if (goldenIn <= 0) {
      goldenIn = 80 + Math.random() * 70
      if (!world.hasGolden) {
        world.spawnGolden()
        news('En guldbal glänser någonstans på kartan! Hitta den innan den försvinner.')
      }
    }
  }
  update(); drawWorld()
}, 100)
setInterval(save, 2000)
document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) save() })

// In the story's computer the game rests while another tab is looked at or the player is up and about: nothing is drawn or
// heard, but the business goes on
if (STORY) {
  // Settings changed by the parent while this frame was asleep.
  addEventListener('storage', e => {
    if (e.key !== PREFS || !e.newValue) return
    const next = JSON.parse(e.newValue)
    if (next.vol?.master != null) prefs.vol.master = next.vol.master
    if (next.renderer) prefs.renderer = next.renderer
    if (next.storyFps) prefs.storyFps = next.storyFps
    if (next.quality && next.quality !== prefs.quality) { prefs.quality = next.quality; world?.setQuality(prefs.quality) }
    if (!resting) setVols()
  })
  const rest = () => { if (world) world.paused = resting; if (resting) { setVolume({ master: 0 }); save() } else setVols() }
  addEventListener('message', e => {
    if (e.origin === location.origin && e.source === parent && e.data?.story === 'escup') { world?.storyEscUp(); return }
    if (e.origin !== location.origin || e.source !== parent || !['pause', 'rest', 'wake'].includes(e.data?.story)) return
    // Rest keeps the business earning. Pause stops the simulation and its delayed events.
    const paused = e.data.story === 'pause'
    if (paused !== storyPaused) {
      storyPaused = paused
      last = performance.now()
      pauseAudio(paused)
    }
    resting = e.data.story !== 'wake'; rest()
    if (OUT) world?.storyRest(resting, e.data.esc)
  })
  addEventListener('pagehide', save)
}

// ---------- start ----------
if (DEV) { devFill(S); document.title += ' · DEV' }
update(); paperDot()
if (!S.news?.length) news('Du har köpt en höpress i Tjusterby. Klicka på höbalen för att sälja hö.')
if (S.won) showWin()
if (S.albert) showAlbert()
else if (S.jailed) showJail()
boot()
