import '@fontsource/rubik/latin-400.css'
import '@fontsource/rubik/latin-500.css'
import '@fontsource/rubik/latin-600.css'
import '@fontsource/rubik/latin-700.css'
import '@fontsource/rubik/latin-800.css'
import '@fontsource/rubik/latin-500-italic.css'
import '@fontsource/alfa-slab-one/latin-400.css'
import './style.css'
import {
  BUILD, PROJECTS, POLITICIANS, fresh, tick, click, buy, project, bribe, party, bonus,
  buildCost, kuvertCost, festCost, unlocked, unitRate, rate, clickValue, angerFactor, visibleProjects, canProject,
} from './game.js'

const $ = s => document.querySelector(s)
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const SAVE = 'tjusterby-idle-v1', PREFS = 'tjusterby-3d-prefs'
const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)) } catch { return null } }
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)) } catch { /* private mode */ } }
let S = Object.assign(fresh(), load() || {})
const prefs = Object.assign({ quality: matchMedia('(pointer: coarse)').matches || innerWidth < 820 ? 'low' : 'high', day: true }, (() => { try { return JSON.parse(localStorage.getItem(PREFS)) } catch { return null } })() || {})
const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)) } catch { /* private mode */ } }

// ---------- formatting ----------
const nf0 = new Intl.NumberFormat('sv-FI', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('sv-FI', { maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('sv-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const eur = n => n >= 1e6 ? `${nf2.format(n / 1e6)} milj. €` : `${(n < 10 && n % 1 ? nf1 : nf0).format(n)} €`
const eurFloor = n => n >= 1e6 ? eur(n) : `${nf0.format(Math.floor(n))} €`
const mmss = t => `${Math.floor(t / 60)} min ${Math.floor(t % 60)} s`

// ---------- copy ----------
const MSG = {
  p_press: 'Höpressen väser. Dubbla balar per klick.',
  p_lastbil: 'Åkeriet i Kullo öppnar. Köp lastbilar!',
  p_turbo: 'Turbotraktorerna väcker hela byn klockan fem.',
  p_buss: 'Bengt skrev under busstillståndet i bastun.',
  p_kuvert: 'Kuverten blir tjockare. Politikerna gladare.',
  p_diesel: 'Sköldvik säljer diesel billigt. Ingen frågar varför.',
  p_hockey: 'Hockeylaget spelar i din logga. Byn lugnar sig.',
  p_dc: 'Pirjo godkänner datacentret, som ”konsult”.',
  p_kaffe: 'Gratis kaffe på bussen! Pensionärerna jublar.',
  p_klickai: 'En AI klickar med dig. Den klagar aldrig.',
  p_varme: 'Simhallen i Borgå håller 31 grader. Tack, servrar.',
  p_ostbanan: 'Östbanan byggs! Rälsen läggs från Helsingfors mot Kotka.',
  p_station: 'Tjusterby C öppnar. Byborna klipper bandet, motvilligt.',
  p_flyg: 'Grävmaskinerna rullar in på höfälten…',
}
const FIRST = { lastbil: 'Första lastbilen kör från Sköldvik.', buss: 'Bussen till Borgå går nu från Tjusterby.', dc: 'Servrarna surrar i granskogen. Byborna gillar int’ ljudet.', tag: 'Första tåget susar förbi Tjusterby.' }
const ICONS = {
  traktor: '<svg viewBox="-12 -12 24 24"><g transform="scale(1.3)"><rect x="-6" y="-4" width="10" height="6" rx="1.5" fill="#c8312a"/><rect x="-1" y="-8" width="5" height="5" rx="1" fill="#8fd0e8" stroke="#c8312a" stroke-width="1.2"/><circle cx="2.5" cy="2.5" r="3.4" fill="#222"/><circle cx="2.5" cy="2.5" r="1.3" fill="#e4b45c"/><circle cx="-4" cy="3.2" r="2" fill="#222"/></g></svg>',
  lastbil: '<svg viewBox="-12 -12 24 24"><g transform="scale(1.5)"><rect x="-8" y="-3.5" width="11" height="6" rx="1" fill="#f4f1ea" stroke="#333" stroke-width=".5"/><rect x="-7" y="-1.5" width="9" height="2" fill="#e98b2a"/><rect x="3.5" y="-2.5" width="4.5" height="5" rx="1.2" fill="#c8312a"/><circle cx="-5" cy="3.2" r="1.5" fill="#222"/><circle cx="5" cy="3.2" r="1.5" fill="#222"/></g></svg>',
  buss: '<svg viewBox="-12 -12 24 24"><g transform="scale(1.4)"><rect x="-7.5" y="-4" width="15" height="7.5" rx="2" fill="#2f6fb3"/><rect x="-6" y="-2.5" width="12" height="3" rx="1" fill="#cfe9ff"/><circle cx="-4" cy="3.6" r="1.5" fill="#222"/><circle cx="4" cy="3.6" r="1.5" fill="#222"/></g></svg>',
  dc: '<svg viewBox="-12 -12 24 24"><g fill="#4b5a66"><rect x="-9" y="-9" width="18" height="5.5" rx="1"/><rect x="-9" y="-2.7" width="18" height="5.5" rx="1"/><rect x="-9" y="3.6" width="18" height="5.5" rx="1"/></g><g fill="#3ee08f"><circle cx="6" cy="-6.2" r="1.1"/><circle cx="6" cy="0" r="1.1"/><circle cx="6" cy="6.3" r="1.1"/></g></svg>',
  tag: '<svg viewBox="-12 -12 24 24"><rect x="-8" y="-9" width="16" height="15" rx="4" fill="#f4f4f2" stroke="#2b2b2b"/><rect x="-6" y="-6.5" width="12" height="5" rx="1" fill="#8fd0e8"/><rect x="-8" y="1" width="16" height="2" fill="#d63f2e"/><path d="M-5 6l-3 4M5 6l3 4" stroke="#2b2b2b" stroke-width="1.5"/></svg>',
  flyg: '<svg viewBox="-12 -12 24 24"><path transform="scale(1.3)" d="M0-8C.9-8 1.3-6.8 1.3-5.5V-2L8 2V3.6L1.3 1.6V5.2L3.4 6.8V8L0 7.1-3.4 8V6.8L-1.3 5.2V1.6L-8 3.6V2L-1.3-2V-5.5C-1.3-6.8-.9-8 0-8Z" fill="#3a8fd0"/></svg>',
}
const GOAL = [['traktor', null], ['lastbil', 'p_lastbil'], ['buss', 'p_buss'], ['dc', 'p_dc'], ['tag', 'p_ostbanan'], ['flyg', 'p_flyg']]
const NAMES = { traktor: 'Traktor', lastbil: 'Lastbil', buss: 'Buss', tag: 'Tåg', dc: 'Datacenter', flyg: 'Flygplan' }

// ---------- news ----------
let newsAction = null
const showNews = () => {
  $('#news').innerHTML = (S.news || []).map((n, i) => `<li>${n}${i === 0 && newsAction ? ` <button class="nbtn" type="button" id="newsgo">${newsAction.label}</button>` : ''}</li>`).join('')
}
const news = (t, action = null) => { newsAction = action; S.news = [t, ...(S.news || [])].slice(0, 4); showNews() }
$('#news').addEventListener('click', e => { if (e.target.id === 'newsgo' && newsAction) newsAction.fn() })

// ---------- panel ----------
let sig = ''
function structure() {
  const vis = visibleProjects(S)
  const s = JSON.stringify([vis.map(p => p.id), BUILD.map(b => unlocked(S, b.id)), S.earned >= 40 || S.kuvert > 0, S.won])
  if (s === sig) return
  sig = s
  $('#projsec').hidden = !vis.length
  $('#projects').innerHTML = vis.map(p => `<button class="proj${p.win ? ' final' : ''}" data-p="${p.id}" type="button">
      <span class="pt"><b>${p.n}</b><span>${p.d}</span></span>
      <span class="pc"><span class="cost">${eur(p.m)}</span>${p.i ? `<span class="cost infl">${p.i} inflytande</span>` : ''}</span></button>`).join('')
  const next = BUILD.find(b => !unlocked(S, b.id))
  $('#shop').innerHTML = BUILD.filter(b => unlocked(S, b.id)).map(b => `<button class="row" data-b="${b.id}" type="button">
      <span class="ic">${ICONS[b.id]}</span>
      <span class="rt"><b>${b.n}</b><span>${b.d}</span></span>
      <span class="rc"><span class="cost" id="c-${b.id}"></span><span class="own" id="o-${b.id}"></span></span></button>`).join('') +
    (next ? `<div class="row locked"><span class="ic">${ICONS[next.id]}</span><span class="rt"><b>${next.n}</b><span>Låses upp av ett projekt</span></span></div>` : '')
  $('#polsec').hidden = !(S.earned >= 40 || S.kuvert > 0)
  $('#goal').innerHTML = `<span class="gl">Mål: flygplatsen</span><span class="steps">` + GOAL.map(([k, req], i) => {
    const on = k === 'flyg' ? S.won : !req || S.done[req]
    return `${i ? '<i class="ln"></i>' : ''}<span class="gs${on ? ' on' : ''}${k === 'flyg' ? ' end' : ''}">${ICONS[k]}</span>`
  }).join('') + '</span>'
}
function update() {
  structure()
  const r = rate(S)
  $('#money').textContent = eurFloor(S.money)
  $('#rate').textContent = `${eur(r)} per sekund`
  $('#clickv').textContent = `+${eur(clickValue(S))} per klick`
  $('#inflp').hidden = !(S.kuvert > 0 || visibleProjects(S).some(p => p.i))
  $('#infl').textContent = S.infl
  $('#ang').textContent = `${Math.round(S.ang)} %`
  $('#angbar').style.width = `${S.ang}%`
  $('#angbar').classList.toggle('hot', S.ang >= 50)
  const loss = Math.round((1 - angerFactor(S)) * 100)
  $('#warn').hidden = loss < 5
  $('#warn').textContent = `Protesterna kostar ${loss} % av inkomsten. Ordna en korvgrillfest!`
  for (const b of BUILD) {
    const c = $(`#c-${b.id}`)
    if (!c) continue
    const cost = buildCost(S, b.id)
    c.textContent = eur(cost)
    $(`#o-${b.id}`).textContent = `${S.own[b.id]} st · +${eur(unitRate(S, b.id))}/s`
    c.closest('button').disabled = S.money < cost
  }
  for (const el of document.querySelectorAll('[data-p]')) el.disabled = !canProject(S, PROJECTS.find(p => p.id === el.dataset.p))
  $('#kuvertc').textContent = `${eur(kuvertCost(S))} · +${S.done.p_kuvert ? 2 : 1} inflytande`
  $('#kuvert').disabled = S.money < kuvertCost(S)
  $('#festc').textContent = `${eur(festCost(S))} · −20 ilska`
  $('#fest').disabled = S.money < festCost(S) || S.ang < 1
}

// ---------- the 3D world ----------
let world = null, booted = false, airState = S.won ? 'done' : null
const worldState = () => ({
  traktor: S.own.traktor, lastbil: S.own.lastbil, buss: S.own.buss, tag: S.own.tag, dc: S.own.dc,
  rail: !!S.done.p_ostbanan, station: !!S.done.p_station, air: airState,
  railPlan: visibleProjects(S).some(p => p.id === 'p_ostbanan'), airPlan: !!S.done.p_ostbanan && !S.won,
  depot: !!S.done.p_lastbil, rink: !!S.done.p_hockey, swim: !!S.done.p_varme, busStops: !!S.done.p_buss, turbo: !!S.done.p_turbo,
  ang: S.ang, animate: booted,
})
const drawWorld = () => { if (world) world.sync(worldState()) }

// income one vehicle brings home per trip, shown as a pop when it arrives (throttled per kind)
const TRIP = { lastbil: 30, buss: 34, tag: 36 }, SHOWN = { lastbil: 14, buss: 8, tag: 4 }
const lastPop = {}
function tripText(k) {
  const now = performance.now()
  if (now - (lastPop[k] || 0) < 1200 || !S.own[k]) return null
  lastPop[k] = now
  const shown = Math.min(S.own[k], SHOWN[k])
  return `+${eur(unitRate(S, k) * angerFactor(S) * TRIP[k] * S.own[k] / shown)}`
}
function tip(kind, h) {
  const own = k => `${S.own[k]} st · +${eur(unitRate(S, k) * angerFactor(S))}/s var`
  switch (kind) {
    case 'bale': return `<b>Höbal</b>Klicka för +${eur(clickValue(S))}`
    case 'golden': return '<b>Guldbal!</b>Klicka innan den försvinner'
    case 'traktor': case 'lastbil': case 'buss': case 'tag': return `<b>${NAMES[kind]}</b>${own(kind)}<i>Klicka för att följa</i>`
    case 'flyg': return '<b>Tjusterby Air</b>Avgång var tredje minut<i>Klicka för att följa</i>'
    case 'dc': return `<b>Datacenter</b>${own('dc')}`
    case 'depot': return '<b>Åkeri i Kullo</b>Här bor dina lastbilar'
    case 'rink': return '<b>Tjusterby HÖ</b>Hockeylaget med din logga på tröjan'
    case 'swim': return '<b>Simhallen</b>31 grader, uppvärmd av servrarna'
    case 'station': return '<b>Tjusterby C</b>23 minuter till Helsingfors'
    case 'airport': return '<b>Helsingfors-Tjusterby flygplats</b>Du byggde den. Grattis.'
    default: return null
  }
}
function followChip(kind) {
  const f = $('#follow')
  f.hidden = !kind
  if (kind) $('#followk').textContent = { traktor: 'traktorn', lastbil: 'lastbilen', buss: 'bussen', tag: 'tåget', flyg: 'planet' }[kind] || ''
}
$('#unfollow').addEventListener('click', () => { world?.stopFollow(); followChip(null) })
addEventListener('keydown', e => { if (e.key === 'Escape') { world?.stopFollow(); followChip(null) } })

async function boot() {
  const loader = $('#loader')
  try {
    const { createWorld } = await import('./world/index.js')
    world = await createWorld($('#mapbox'), {
      tripText,
      tip,
      onBale: () => hay(),
      onGolden: () => { const v = bonus(S); news(`Guldbal! Du säljer den till en samlare för ${eur(v)}.`); afterChange(); return `+${eur(v)}` },
      onFollow: followChip,
      onRailDone: () => news('Östbanan är klar! 23 minuter till Helsingfors.'),
    }, { reduceMotion: reduce, quality: prefs.quality, dayCycle: prefs.day, onProgress: m => { $('#loadmsg').textContent = m } })
  } catch (err) {
    console.error(err)
    loader.classList.add('err')
    $('#loadmsg').textContent = '3D-kartan kunde inte startas (kräver WebGL). Spelet fungerar ändå i panelen.'
    return
  }
  if (import.meta.env.DEV) window.__world = world
  drawWorld()
  booted = true
  loader.hidden = true
  setTool()
  if (S.won && airState === 'done') drawWorld()
  // the controls hint goes away once the player has used the map
  const hint = $('.hint'), hide = () => hint.classList.add('gone')
  $('#mapbox canvas').addEventListener('pointerdown', hide, { once: true })
  setTimeout(hide, 25000)
}

// ---------- actions ----------
function pop(text) {
  if (reduce) return
  const el = document.createElement('span')
  el.textContent = text
  el.style.left = `${25 + Math.random() * 50}%`
  $('#pops').appendChild(el)
  el.addEventListener('animationend', () => el.remove())
}
function hay() {
  const v = click(S)
  if (S.clicks === 1) news('Första höbalen såld. Ragnar på granngården höjer på ögonbrynen.')
  update()
  return `+${eur(v)}`
}
$('#bale').addEventListener('click', () => {
  pop(hay())
  const b = $('#bale')
  b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit')
})
document.addEventListener('click', e => {
  const b = e.target.closest('[data-b]'), p = e.target.closest('[data-p]')
  if (b) {
    const id = b.dataset.b
    if (buy(S, id)) { if (S.own[id] === 1 && FIRST[id]) news(FIRST[id]); afterChange() }
  } else if (p) {
    const id = p.dataset.p
    if (project(S, id)) { news(MSG[id]); afterChange(); world?.project(id); if (id === 'p_flyg') win() }
  }
})
$('#kuvert').addEventListener('click', () => {
  const g = bribe(S)
  if (g) {
    news(`${POLITICIANS[(S.kuvert - 1) % POLITICIANS.length]} tar emot ett kuvert. +${g} inflytande.`)
    afterChange()
    world?.kuvert().then(p => world.pop(p, `+${g} inflytande`, 'infl'))
  }
})
$('#fest').addEventListener('click', () => {
  if (party(S)) { news('Korvgrillfest vid Tjusterby skola. Ilskan sjunker.'); afterChange(); world?.party() }
})
let armed = false
$('#restart').addEventListener('click', () => {
  if (armed) return restart()
  armed = true; $('#restart').textContent = 'Säker? Klicka igen'
  setTimeout(() => { armed = false; $('#restart').textContent = 'Börja om' }, 2500)
})
function restart() {
  S = fresh(); armed = false; airState = null; sig = ''
  $('#restart').textContent = 'Börja om'; $('#ov').hidden = true
  news('Du har köpt en höpress i Tjusterby. Klicka på höbalen för att sälja hö.')
  afterChange()
  world?.home()
}
function afterChange() { update(); drawWorld(); save() }

// ---------- map tools ----------
function setTool() {
  $('#vday').setAttribute('aria-pressed', String(prefs.day))
  $('#vday').title = prefs.day ? 'Dygnsrytm: på' : 'Dygnsrytm: av (alltid dag)'
  $('#vq').setAttribute('aria-pressed', String(prefs.quality === 'high'))
  $('#vq').title = prefs.quality === 'high' ? 'Grafik: hög' : 'Grafik: snabb'
}
$('#vhome').addEventListener('click', () => world?.home())
$('#vday').addEventListener('click', () => { prefs.day = !prefs.day; savePrefs(); world?.setDayCycle(prefs.day); setTool() })
$('#vq').addEventListener('click', () => { prefs.quality = prefs.quality === 'high' ? 'low' : 'high'; savePrefs(); world?.setQuality(prefs.quality); setTool() })
setTool()

// ---------- winning ----------
function win() {
  S.wonAt = S.t
  airState = 'building'; drawWorld()
  const done = world ? world.buildAirport() : new Promise(r => setTimeout(r, 600))
  done.then(() => {
    airState = 'done'; drawWorld()
    news('Helsingfors-Tjusterby flygplats är invigd! Första planet lyfter.')
    save()
    setTimeout(showWin, reduce || !world ? 300 : 11000)
  })
}
function showWin() {
  $('#ov').innerHTML = `<div class="paper" role="dialog" aria-modal="true" aria-labelledby="wh">
    <div class="stamp">KLART</div>
    <div class="mast">Tjusterby Tidning</div>
    <div class="dl"><span>Extranummer</span><span>Sedan 1887</span><span>2,50 €</span></div>
    <h2 id="wh">Flygplatsen i Tjusterby är invigd</h2>
    <p>Första planet lyfter mot Ibiza över höfälten. Byborna är fortfarande arga, men nu med utsikt över landningsbanan.</p>
    <div class="score"><div><b>${mmss(S.wonAt || S.t)}</b>speltid</div><div><b>${nf0.format(S.clicks)}</b>klick</div><div><b>${S.kuvert}</b>kuvert</div><div><b>${eur(rate(S))}</b>per sekund</div></div>
    <div class="two"><button class="btn" id="again" type="button">Spela igen</button><button class="btn ghost" id="stay" type="button">Titta på modellen</button></div></div>`
  $('#ov').hidden = false
  $('#again').focus()
}
$('#ov').addEventListener('click', e => {
  if (e.target.id === 'again') restart()
  if (e.target.id === 'stay') $('#ov').hidden = true
})

// ---------- loops ----------
let last = performance.now(), warned = S.ang >= 50, goldenIn = 75
setInterval(() => {
  const now = performance.now(), dt = Math.min(1, (now - last) / 1000)
  last = now
  tick(S, dt)
  if (S.ang >= 50 && !warned) { warned = true; news('Byborna blockerar E18 med traktorer och pulla!') }
  if (S.ang < 40) warned = false
  // golden bales now and then
  if (world && booted && !S.won && !document.hidden) {
    goldenIn -= dt
    if (goldenIn <= 0) {
      goldenIn = 80 + Math.random() * 70
      if (!world.hasGolden) {
        const p = world.spawnGolden()
        news('En guldbal glänser någonstans på kartan! Hitta den innan den försvinner.', { label: 'Visa', fn: () => world.flyTo(p.x, p.z, 170, .9, 0) })
      }
    }
  }
  update(); drawWorld()
}, 100)
setInterval(save, 2000)
document.addEventListener('visibilitychange', () => { last = performance.now() })

// ---------- start ----------
update()
if (S.news?.length) showNews()
else news('Du har köpt en höpress i Tjusterby. Klicka på höbalen för att sälja hö.')
if (S.won) showWin()
boot()
