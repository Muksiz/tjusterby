import '@fontsource/rubik/latin-400.css'
import '@fontsource/rubik/latin-500.css'
import '@fontsource/rubik/latin-600.css'
import '@fontsource/rubik/latin-700.css'
import '@fontsource/rubik/latin-500-italic.css'
import '@fontsource/alfa-slab-one/latin-400.css'
import './style.css'
import { PROJECTS, POLS, ACTIONS, EVENTS, ELECTION, BASE_INCOME, RAIL } from './data.js'
import { buildBase, renderSites, animate, smooth, ICON } from './map.js'

const $ = s => document.querySelector(s)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const mname = m => `${MONTHS[m % 12]} ${2027 + Math.floor(m / 12)}`
const clamp = v => Math.max(0, Math.min(100, Math.round(v)))
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const SAVE = 'tjusterby-tycoon-save', BEST = 'tjusterby-tycoon-best'
const store = {
  get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ } },
}

const fresh = () => ({
  m: 0, money: 30, anger: 20, susp: 0, paid: 0, sel: 'rail', tab: 'proj', over: null, started: false,
  pol: POLS.map(p => ({ own: false, price: p.price })),
  pj: Object.fromEntries(PROJECTS.map(d => [d.id, { st: 0, p: 0 }])),
  used: {}, seen: [], last: '',
  log: [{ m: 0, t: 'A mysterious tycoon has bought every hay field in Tjusterby.' }],
})
let S = store.get(SAVE) || fresh()

const votes = () => S.pol.filter(p => p.own).length
const income = () => BASE_INCOME + PROJECTS.reduce((a, d) => a + (S.pj[d.id].st === 2 ? d.inc : 0), 0)
const log = t => { S.log.unshift({ m: S.m, t }); S.log.length = Math.min(S.log.length, 30) }
const why = d => {
  const s = S.pj[d.id]
  if (s.st) return null
  if (d.req && S.pj[d.req].st < 2) return 'Needs Östbanan running first'
  if (votes() < d.votes) return `Needs ${d.votes} council votes, you have ${votes()}`
  if (S.money < d.cost) return `Needs ${d.cost} M€, you have ${S.money}`
  return ''
}

// ---------- icons and portraits ----------
const icon = (k, sz = 22) => `<svg viewBox="-10 -10 20 20" width="${sz}" height="${sz}" aria-hidden="true">${ICON[k]}</svg>`
const envelope = `<svg class="env" width="30" height="22" viewBox="0 0 30 22" aria-hidden="true"><rect x="1" y="1" width="28" height="20" rx="2" fill="#e4b45c" stroke="#8a6420"/><path d="M1 2l14 10L29 2" fill="none" stroke="#8a6420" stroke-width="1.4"/><circle cx="15" cy="12" r="3" fill="#d63f2e"/></svg>`
function face(i) {
  const L = POLS[i].look
  const hair = {
    bald: `<ellipse cx="20.5" cy="27" rx="3" ry="6" fill="${L.hair}"/><ellipse cx="43.5" cy="27" rx="3" ry="6" fill="${L.hair}"/>`,
    short: `<path d="M20 27Q20 14 32 14Q44 14 44 27Q40 19 32 19Q24 19 20 27Z" fill="${L.hair}"/>`,
    bob: `<path d="M19 36Q16 13 32 13Q48 13 45 36L41 36Q42 21 32 20Q22 21 23 36Z" fill="${L.hair}"/>`,
    bun: `<circle cx="32" cy="12" r="6" fill="${L.hair}"/><path d="M20 28Q19 15 32 15Q45 15 44 28Q41 19 32 19Q23 19 20 28Z" fill="${L.hair}"/>`,
    side: `<path d="M20 28Q19 15 32 15Q45 15 44 26Q36 18 22 25Z" fill="${L.hair}"/>`,
    cap: `<path d="M20 27Q20 18 32 18Q44 18 44 27Q40 21 32 21Q24 21 20 27Z" fill="${L.hair}"/><path d="M19 22Q20 10 32 10Q44 10 45 22Z" fill="#fff"/><rect x="19" y="19" width="26" height="4" fill="#1f3550"/><path d="M19 23H38Q36 27 19 25Z" fill="#111"/>`,
  }[L.st]
  return `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><clipPath id="fc${i}"><circle cx="32" cy="32" r="32"/></clipPath><g clip-path="url(#fc${i})">` +
    `<rect width="64" height="64" fill="${L.bg}"/><path d="M6 64C8 48 21 44 32 44C43 44 56 48 58 64Z" fill="${L.suit}"/><path d="M27 44.5L32 54L37 44.5Z" fill="#fff"/><path d="M31 47h2l1 8-2 2-2-2Z" fill="${i === 3 ? '#e4b45c' : '#b7342a'}"/>` +
    `<rect x="28" y="38" width="8" height="8" fill="${L.skin}"/><circle cx="20" cy="31" r="3" fill="${L.skin}"/><circle cx="44" cy="31" r="3" fill="${L.skin}"/><ellipse cx="32" cy="30" rx="12" ry="14" fill="${L.skin}"/>` +
    `<circle cx="27.5" cy="29" r="1.6" fill="#222"/><circle cx="36.5" cy="29" r="1.6" fill="#222"/><path d="M32 30v4h-1.5" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1"/>` +
    `<path d="M27 37Q32 41 37 37" fill="none" stroke="#7a3b30" stroke-width="1.5" stroke-linecap="round"/>` +
    (L.stache ? `<path d="M25.5 36Q32 31.5 38.5 36Q32 34.5 25.5 36Z" fill="${L.stache}"/>` : '') +
    (L.glasses ? `<g fill="none" stroke="#222" stroke-width="1.3"><circle cx="27.5" cy="29" r="4.3"/><circle cx="36.5" cy="29" r="4.3"/><path d="M31.8 29h.4"/></g>` : '') +
    hair + `</g></svg>`
}

// ---------- HUD ----------
function renderHUD() {
  const meter = (v, c) => `<div class="meter"><i style="width:${v}%;background:${c}"></i></div>`
  const left = ELECTION - S.m
  $('#stats').innerHTML =
    `<div class="st"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#e4b45c"/><circle cx="13" cy="13" r="8.5" fill="none" stroke="#b8862e" stroke-width="1.5"/><text x="13" y="18" text-anchor="middle" font-size="13" font-weight="700" fill="#5a3d08">€</text></svg><div><b>${S.money} M€</b><small>+${income()} M€ a month</small></div></div>` +
    `<div class="st"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M13 25V9M7 9V3M13 9V2M19 9V3M7 9H19" fill="none" stroke="#ff8a6a" stroke-width="2.2" stroke-linecap="round"/></svg><div><b>Anger ${S.anger}%</b>${meter(S.anger, S.anger >= 70 ? '#ff5a45' : '#ffb347')}</div></div>` +
    `<div class="st"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="11" cy="11" r="7.5" fill="none" stroke="#8fd0ff" stroke-width="2.4"/><path d="M16.5 16.5L23 23" stroke="#8fd0ff" stroke-width="3" stroke-linecap="round"/></svg><div><b>Suspicion ${S.susp}%</b>${meter(S.susp, S.susp >= 70 ? '#ff5a45' : '#8fd0ff')}</div></div>` +
    `<div class="st"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><rect x="3" y="5" width="20" height="18" rx="3" fill="none" stroke="#cfe3d9" stroke-width="2"/><path d="M3 10H23M8 2V7M18 2V7" stroke="#cfe3d9" stroke-width="2"/></svg><div><b>${mname(S.m)}</b><small>${left > 0 ? `Election in ${left} month${left === 1 ? '' : 's'}` : 'Election day'}</small></div></div>`
  $('#next').disabled = !!S.over || !$('#ov').hidden
  $('#nextSub').textContent = `to ${mname(S.m + 1)} · key N`
}

// ---------- panel ----------
function renderPanel() {
  for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-selected', b.dataset.tab === S.tab)
  let h = ''
  if (S.tab === 'proj') {
    h += `<p class="intro">Pick a site on the map. Every project needs a council majority, money, and a thick skin.</p>`
    for (const d of PROJECTS) {
      const s = S.pj[d.id], r = why(d)
      const chip = s.st === 2 ? '<span class="chip d">Operating</span>' : s.st === 1 ? '<span class="chip b">Building</span>' : '<span class="chip">Planned</span>'
      h += `<article class="card pj${S.sel === d.id ? ' on' : ''}" data-p="${d.id}" id="card-${d.id}">
        <div class="phd"><span class="ic ${d.k}">${icon(d.k)}</span><div><h3>${d.n}</h3><p class="loc">${d.loc}</p></div>${chip}</div>
        <p class="bl">${d.b}</p>
        <ul class="facts"><li><b>${d.cost} M€</b>cost</li><li><b>${d.mo} months</b>to build</li><li><b>+${d.inc} M€</b>a month</li><li><b>+${d.ang}%</b>anger</li></ul>`
      if (s.st === 1) h += `<div class="prog" title="${s.p} of ${d.mo} months"><i style="width:${s.p / d.mo * 100}%"></i></div><p class="loc">${s.p} of ${d.mo} months built${S.anger >= 80 ? ' · blocked by protesters' : ''}</p>`
      else if (s.st === 2) h += `<p class="loc">Earning ${d.inc} M€ every month.</p>`
      else h += `<div class="vt">${[0, 1, 2, 3, 4].map(i => `<i class="${i < votes() ? 'y' : ''}"></i>`).join('')}<span>${votes()} of ${d.votes} votes needed</span></div>
        <button class="btn${r ? '' : ' env'}" data-build="${d.id}" ${r ? 'disabled' : ''}>${r || `Approve and build · ${d.cost} M€`}</button>`
      h += `</article>`
    }
  } else if (S.tab === 'council') {
    h += `<p class="intro">You control <b>${votes()} of 5</b> votes. Östbanan and data centres need 3, the airport needs 4. Angry voters make councillors nervous.</p>`
    POLS.forEach((p, i) => {
      const s = S.pol[i]
      h += `<article class="card pol${s.own ? ' own' : ''}"><div class="face">${face(i)}${s.own ? envelope : ''}</div><div>
        <h3>${p.n}</h3><p class="loc">${p.r}</p><p class="q">${p.q}</p>` +
        (s.own ? `<span class="chip own">In your pocket</span>`
          : `<button class="btn env" data-bribe="${i}" ${S.money < s.price ? 'disabled' : ''}>Slip an envelope · ${s.price} M€</button><small>+${p.s}% suspicion</small>`) +
        `</div></article>`
    })
  } else {
    h += `<p class="intro">Each action can be used once a month.</p>`
    for (const [g, title] of [['calm', 'Calm the locals'], ['cover', 'Cover your tracks']]) {
      h += `<h3 class="sec">${title}</h3>`
      for (const a of ACTIONS.filter(a => a.g === g)) {
        const used = S.used[a.id] === S.m, poor = S.money < a.c
        h += `<article class="card"><h3>${a.t}</h3><p class="bl">${a.d}</p><div class="fx">` +
          (a.c ? `<span class="n">−${a.c} M€</span>` : `<span class="n">Free</span>`) +
          (a.a ? `<span class="g">${a.a}% anger</span>` : '') +
          (a.s < 0 ? `<span class="g">${a.s}% suspicion</span>` : a.s > 0 ? `<span class="r">+${a.s}% suspicion</span>` : '') +
          `</div><button class="btn" data-act="${a.id}" ${used || poor ? 'disabled' : ''}>${used ? 'Done this month' : poor ? `Needs ${a.c} M€` : 'Do it'}</button></article>`
      }
    }
  }
  $('#panel').innerHTML = h
}

function renderLog() {
  $('#log').innerHTML = S.log.slice(0, 5).map(l => `<li><span>${mname(l.m)}</span>${l.t}</li>`).join('')
}

let railLen = 1
function render() {
  renderHUD(); renderPanel(); renderLog()
  renderSites($('#map'), S, PROJECTS, railLen)
  store.set(SAVE, S)
}

// ---------- actions ----------
function build(id) {
  const d = PROJECTS.find(p => p.id === id)
  if (why(d) !== '') return
  S.money -= d.cost; S.anger = clamp(S.anger + d.ang)
  S.pj[id] = { st: 1, p: 0 }
  log(`Council approves ${d.n}. Locals furious.`)
  render(); check()
}
function bribe(i) {
  const s = S.pol[i], p = POLS[i]
  if (s.own || S.money < s.price) return
  S.money -= s.price; S.paid += s.price; S.susp = clamp(S.susp + p.s); s.own = true
  log(p.ok)
  render(); check()
}
function act(id) {
  const a = ACTIONS.find(x => x.id === id)
  if (S.used[id] === S.m || S.money < a.c) return
  S.money -= a.c; S.anger = clamp(S.anger + a.a); S.susp = clamp(S.susp + a.s); S.used[id] = S.m
  log({ korv: 'Sausage party in Tjusterby. Mustard everywhere.', hockey: 'The local hockey team now plays in your logo.', jobs: 'You promised 1,000 local jobs. Somebody wrote the number down.', ads: 'The Tattler is suddenly very busy printing your adverts.', shred: 'The shredder ran all night.' }[id])
  render(); check()
}

function nextMonth() {
  if (S.over || !$('#ov').hidden) return
  S.m++
  S.money += income()
  const blocked = S.anger >= 80
  for (const d of PROJECTS) {
    const s = S.pj[d.id]
    if (s.st !== 1 || blocked) continue
    if (++s.p >= d.mo) { s.st = 2; log(`${d.n} opens. Ribbon cut, protesters booed.`) }
  }
  if (blocked && Object.values(S.pj).some(s => s.st === 1)) log('Protesters chained themselves to the excavators. No construction this month.')
  const noise = (S.pj.air.st === 2 ? 2 : 0) + (S.pj.rail.st === 2 ? 1 : 0) + ['dc1', 'dc2', 'dc3'].filter(id => S.pj[id].st === 2).length
  S.anger = clamp(S.anger + noise - 4)
  S.susp = clamp(S.susp - 3)
  if (S.anger > 50) S.pol.forEach((s, i) => {
    if (s.own && Math.random() < (S.anger - 50) / 100) { s.own = false; s.price += 1; log(`${POLS[i].n} got cold feet after angry calls from voters.`) }
  })
  render()
  if (check()) return
  if (Math.random() < .55) showEvent()
}

// ---------- events and modals ----------
const ov = $('#ov')
const paper = (head, body, buttons, extra = '') => {
  ov.innerHTML = `<div class="paper" role="dialog" aria-modal="true" aria-labelledby="hd">${extra}
    <div class="mast">Tjusterby Tattler</div>
    <div class="dl"><span>${mname(S.m)}</span><span>Independent since 1887</span><span>2,50 €</span></div>
    <h2 id="hd">${head}</h2>${body}<div class="ch">${buttons}</div></div>`
  ov.hidden = false
  renderHUD()
  ov.querySelector('button')?.focus()
}
const close = () => { ov.hidden = true; ov.innerHTML = ''; render() }

let pending = null
function showEvent() {
  const pool = EVENTS.filter(e => e.cond(S) && e.id !== S.last && !(e.once && S.seen.includes(e.id)))
  if (!pool.length) return
  const e = pool[Math.floor(Math.random() * pool.length)]
  const own = S.pol.map((p, i) => p.own ? i : -1).filter(i => i >= 0)
  const who = own.length ? own[Math.floor(Math.random() * own.length)] : 0
  const fill = t => t.replaceAll('{pol}', POLS[who].n)
  S.last = e.id; S.seen.push(e.id)
  pending = { e, who }
  const fxText = fx => [fx.money ? `${fx.money > 0 ? '+' : '−'}${Math.abs(fx.money)} M€` : '', fx.anger ? `${fx.anger > 0 ? '+' : ''}${fx.anger}% anger` : '', fx.susp ? `${fx.susp > 0 ? '+' : ''}${fx.susp}% suspicion` : '', fx.delay ? 'construction paused' : '', fx.lose ? 'lose their vote' : ''].filter(Boolean).join(', ')
  paper(fill(e.h), `<p>${fill(e.b)}</p>`, e.ch.map((c, i) => {
    const poor = c.fx.money < 0 && S.money < -c.fx.money
    return `<button class="btn${i ? '' : ' env'}" data-choice="${i}" ${poor ? 'disabled' : ''}><span>${c.t}</span><em>${poor ? 'not enough money' : fxText(c.fx)}</em></button>`
  }).join(''))
}
function choose(i) {
  const { e, who } = pending, fx = e.ch[i].fx
  if (fx.money < 0 && S.money < -fx.money) return
  S.money += fx.money || 0
  S.anger = clamp(S.anger + (fx.anger || 0))
  S.susp = clamp(S.susp + (fx.susp || 0))
  if (fx.delay) for (const s of Object.values(S.pj)) if (s.st === 1) s.p = Math.max(0, s.p - 1)
  if (fx.lose) { S.pol[who].own = false; S.pol[who].price += 2; log(`${POLS[who].n} is offended and votes against you now.`) }
  else log(`${e.h.replaceAll('{pol}', POLS[who].n)}: ${e.ch[i].t.toLowerCase()}.`)
  pending = null
  close(); check()
}

const ENDS = {
  win: ['Tjusterby becomes an international hub', 'APPROVED', 'Flights to Ibiza, 23 minutes to Helsinki by Östbanan and three humming data centres. The locals are still furious, but now they are furious with a view of the runway.'],
  exposed: ['Envelope scandal rocks Tjusterby', 'EXPOSED', 'The Tattler printed photos of every brown envelope. Police found the receipts behind Bengt’s sauna stove. Your projects are frozen and so are your bank accounts.'],
  revolt: ['Tjusterby rises up', 'RUN', 'The locals marched on your office with pitchforks, cinnamon buns and a tractor convoy that blocked the E18. You left town in a hay wagon.'],
  election: ['Election day: new council cancels everything', 'CANCELLED', 'April 2029. Voters swept your friends off the council, and the new council turned your plans into a nature reserve for flying squirrels.'],
}
function check() {
  if (S.over) return true
  if (PROJECTS.every(d => S.pj[d.id].st === 2)) S.over = 'win'
  else if (S.susp >= 100) S.over = 'exposed'
  else if (S.anger >= 100) S.over = 'revolt'
  else if (S.m >= ELECTION) S.over = 'election'
  if (!S.over) return false
  store.set(SAVE, S)
  showEnd()
  return true
}
function showEnd() {
  const [h, stamp, b] = ENDS[S.over], win = S.over === 'win'
  let best = store.get(BEST)
  if (win && (!best || S.m < best)) { best = S.m; store.set(BEST, best) }
  const built = PROJECTS.filter(d => S.pj[d.id].st === 2).length
  paper(h, `<p>${b}</p><div class="score"><div><b>${S.m}</b>months</div><div><b>${built} of 5</b>projects built</div><div><b>${S.paid} M€</b>in envelopes</div><div><b>${S.money} M€</b>left</div></div>` +
    (best ? `<p class="small">Fastest win on this device: ${best} months.</p>` : ''),
    `<button class="btn env" data-restart>Play again</button>`, `<div class="stamp${win ? ' ok' : ''}">${stamp}</div>`)
}
function showIntro() {
  paper('Mysterious tycoon buys every hay field in Tjusterby',
    `<p>Rumour says you plan to bring <b>Östbanan</b>, an <b>international airport</b> and <b>three data centres</b> to sleepy Tjusterby, between Borgå and Sköldvik. The locals are not amused.</p>
    <ul><li>Every project needs a majority in the council. Councillors accept brown envelopes.</li>
    <li>Envelopes raise <b>suspicion</b>. At 100% the Tattler exposes you.</li>
    <li>Projects raise <b>local anger</b>. At 100% Tjusterby revolts, and above 80% protesters stop construction.</li>
    <li>Finish everything before the municipal election in <b>April 2029</b>.</li></ul>
    <p class="small">A parody. The places are real; every politician, newspaper and envelope is invented.</p>`,
    `<button class="btn env" data-start>Start scheming</button>`)
}

// ---------- wiring ----------
function select(id, scroll) {
  S.sel = id; S.tab = 'proj'; render()
  if (scroll) document.getElementById(`card-${id}`)?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
}
document.addEventListener('click', e => {
  const t = e.target.closest('button,[data-p]')
  if (!t) return
  if (t.dataset.tab) { S.tab = t.dataset.tab; render(); return }
  if (t.dataset.build) return build(t.dataset.build)
  if (t.dataset.bribe) return bribe(+t.dataset.bribe)
  if (t.dataset.act) return act(t.dataset.act)
  if (t.dataset.choice) return choose(+t.dataset.choice)
  if ('start' in t.dataset) { S.started = true; close(); return }
  if ('restart' in t.dataset) { S = fresh(); S.started = true; close(); return }
  if (t.id === 'next') return nextMonth()
  if (t.dataset.p) select(t.dataset.p, !!t.closest('svg'))
})
document.addEventListener('keydown', e => {
  if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey && !e.altKey) nextMonth()
})

const svg = $('#map'), mpath = $('#mpath')
buildBase(svg)
mpath.setAttribute('d', smooth(RAIL))
railLen = mpath.getTotalLength()
render()
animate(svg, { get: () => S }, mpath, railLen, reduce)
const sc = $('#mapscroll')
if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = sc.scrollWidth * .33 - sc.clientWidth / 2
if (!S.started) showIntro()
else if (S.over) showEnd()
