// The council chamber: a motion, the five councillors and the odds, what they can be given, and the vote itself, one councillor at
// a time. The rules are votes.js: a vote is over and saved before the first lamp is lit, and only shown here. Its look: voteroom.css;
// the faces: portraits.js; the sounds: audio/sound.js (vote…). main.js opens it and hears of what came of it.
import './voteroom.css'
import { ALL_OFF, COUNCIL, JAIL, MAJORITY, bribe, canBribe, canDine, canVote, chances, dine, dinnerCost, kuvertCost, kuvertWorth, lot, majority, motion, odds, vote, voteCost } from './votes.js'
import { PORTRAITS } from './portraits.js'
import { eur } from './euro.js'

// a yes at such odds is a long shot, and celebrated as one
export const LONG_SHOT = .3
const pct = v => `${Math.round(v * 100)} %`
// (ms a councillor thinks: as one of many, when theirs can settle it, when theirs alone does, and when it is settled already)
const THINK = { plain: 1100, close: 2100, last: 3800, over: 320 }

// game(): Tycoon's save. skin(): the colour theme worn (extras.js), or null. name(id): what the motion is called. given(kind): 'kuvert' or 'dinner' was given. voted(): a vote has been held
// (save it). covers(): the chamber has opened or closed over the map. shown(id, o): its outcome, as votes.js vote gives it, has been seen. ready(id), build(id): what went through can be built now; build it
export function createVoteRoom(dlg, { covers, game, skin, name, sfx, reduce, given, voted, shown, ready, build }) {
  dlg.innerHTML = `<div class="vr">
      <div class="vside"><b class="vmoney"></b>
        <div class="vmid"><header><p>Fullmäktige röstar om</p><h2 id="voteh"></h2></header>
          <div class="vgauge" role="img"><strong class="vodds"></strong><span class="vbar"><i></i></span></div>
          <div class="vtally"><i></i><i></i><i></i><i></i><i></i><span><b class="ja">0</b> ja</span><span><b class="nej">0</b> nej</span></div></div>
        <p class="vsay" role="status"></p><p class="vrisk"></p>
        <div class="vgo"><button class="vvote" type="button"><b></b><span class="price"></span></button><button class="vdine" type="button"><b>Hummermiddag</b><span class="price"></span></button></div></div>
      <button class="vx" type="button" aria-label="Stäng"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
      <div class="bench">${COUNCIL.map((c, i) => `<div class="seat" data-i="${i}" data-mood="calm"><div class="pf">${PORTRAITS[i]}</div>
        <div class="desk"><em class="say"></em><div class="who"><b>${c.n}</b><span>${c.t}</span></div></div><div class="ch"><span class="bar"><i></i></span><strong></strong></div>
        ${c.kuvert ? '<button class="env" type="button"><b>Kuvert</b><span class="price"></span><span class="plus"></span></button>' : '<span class="env none"></span>'}</div>`).join('')}</div></div>
    <div class="vstamp" aria-hidden="true"><b></b><span></span></div><div class="vpaper" aria-hidden="true"><i>Borgåbladet</i><b>AVSLÖJAT: Kuverten i stadshuset</b></div><div class="vflash"></div><canvas class="vfx"></canvas>`
  const $ = q => dlg.querySelector(q), seats = [...dlg.querySelectorAll('.seat')], pips = [...dlg.querySelectorAll('.vtally i')]
  const say = $('.vsay'), stamp = $('.vstamp'), go = $('.vvote')
  let id = null, playing = false, won = false, fast = false, timer = 0, wake = null, oddsNow = 0, spin = 0

  const put = (el, t) => { if (el.textContent !== t) el.textContent = t }
  const off = (el, v) => { if (el.disabled !== v) el.disabled = v }
  // the bar goes there, and the number runs along
  function gauge(v) {
    $('.vbar i').style.width = `${v * 100}%`; $('.vgauge').setAttribute('aria-label', `Chans ${pct(v)}`)
    const from = oddsNow, t0 = performance.now(); cancelAnimationFrame(spin); oddsNow = v
    const step = () => { const t = reduce ? 1 : Math.min(1, (performance.now() - t0) / 450); put($('.vodds'), pct(from + (v - from) * (1 - (1 - t) ** 3))); if (t < 1) spin = requestAnimationFrame(step) }
    step()
  }
  function draw() {
    const S = game()
    put($('.vmoney'), eur(Math.floor(S.money)))
    if (playing || won) return
    const ps = chances(S, id), all = majority(ps)
    if (Math.abs(all - oddsNow) > .001) gauge(all)
    seats.forEach((el, i) => {
      put(el.querySelector('.ch strong'), pct(ps[i])); el.querySelector('.ch i').style.width = `${ps[i] * 100}%`
      const b = el.querySelector('button')
      if (!b) return
      put(b.querySelector('.price'), eur(kuvertCost(S, id, i))); put(b.querySelector('.plus'), `+${pct(kuvertWorth(S, id, i))}`); off(b, !canBribe(S, id, i))
    })
    const dined = motion(S, id).dinner
    put($('.vdine .price'), dined ? 'Uppäten' : eur(dinnerCost(S))); off($('.vdine'), !canDine(S, id))
    const c = voteCost(S, id)
    put(go.querySelector('b'), c ? 'Rösta igen' : 'Rösta'); put(go.querySelector('.price'), c ? eur(c) : ''); off(go, !canVote(S, id))
    const last = S.exposed >= JAIL - 1
    put($('.vrisk'), S.heat > 0 ? `Risk att Borgåbladet får veta: ${new Intl.NumberFormat('sv-FI', { maximumFractionDigits: 1 }).format(S.heat * 100)} %${last ? '. Då blir det fängelse.' : ''}` : last ? 'Ett avslöjande till, och du hamnar i fängelse.' : '')
    $('.vrisk').classList.toggle('hot', last)
  }
  // back to how it is before a vote. kept: the lamps and the count of the last one stay until the next
  function reset() {
    for (const el of seats) { el.dataset.mood = 'calm'; el.classList.remove('on', 'lit-yes', 'lit-no') }
    for (const p of pips) p.className = ''
    for (const el of dlg.querySelectorAll('.say')) put(el, '')
    put($('.ja'), '0'); put($('.nej'), '0'); put(say, '')
    stamp.className = 'vstamp'; $('.vpaper').classList.remove('on'); dlg.dataset.tension = '0'; dlg.classList.remove('voting', 'won', 'lost', 'gold')
  }
  function open(motionId) {
    id = motionId; won = false; oddsNow = 0; reset()
    dlg.dataset.skin = skin() ?? ''
    put($('#voteh'), name(id)); $('.vgo').classList.remove('done')
    gauge(odds(game(), id)); draw()
    dlg.showModal(); go.focus({ preventScroll: true }); sfx('page'); covers()
    clearInterval(timer); timer = setInterval(draw, 200)
  }
  function close() { clearInterval(timer); cancelAnimationFrame(spin); if (dlg.open) dlg.close() }

  // ---------- gifts ----------
  const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls) }
  function envelope(el) {
    if (reduce) return
    const e = document.createElement('span'); e.className = 'fly'; el.querySelector('.pf').append(e)
    e.addEventListener('animationend', () => e.remove())
  }
  // (a no is forgiven, or so they say)
  const soothe = el => { if (el.dataset.mood === 'no') { el.dataset.mood = 'calm'; el.classList.remove('lit-no'); put(el.querySelector('.say'), '') } }
  function give(i) {
    if (playing || won || !bribe(game(), id, i)) return
    given('kuvert'); sfx('kuvert'); envelope(seats[i]); again(seats[i], 'got'); soothe(seats[i]); draw()
  }
  function dinner() {
    if (playing || won || !dine(game(), id)) return
    given('dinner'); sfx('dinner'); for (const el of seats) { again(el, 'got'); soothe(el) } draw()
  }

  // ---------- the vote ----------
  const wait = ms => new Promise(done => {
    const t = setTimeout(done, fast || reduce ? Math.min(ms, 110) : ms)
    wake = () => { clearTimeout(t); done() }
  })
  // the lamp goes back and forth between yes and no, slower and slower
  async function think(el, ms, tense) {
    const end = performance.now() + ms; let gap = 90, on = Math.random() < .5, beat = 0
    while (!fast && !reduce && performance.now() < end) {
      el.classList.toggle('lit-yes', on); el.classList.toggle('lit-no', !on); on = !on
      const k = 1 - (end - performance.now()) / ms
      sfx('voteTick', k)
      if (tense && performance.now() > beat) { sfx('voteHeart', tense); beat = performance.now() + 780 - 260 * k }
      await wait(gap); gap *= tense === 2 ? 1.13 : 1.17
    }
  }
  async function hold() {
    if (playing || won) return
    const o = vote(game(), id)
    if (!o) return
    voted(); playing = true; fast = false; reset(); dlg.classList.add('voting')
    for (const b of dlg.querySelectorAll('.vr button')) b.disabled = true
    put($('.vmoney'), eur(Math.floor(game().money))); gauge(o.odds); sfx('voteGavel')
    await wait(700)
    const left = new Set(o.order); let yes = 0, no = 0
    for (const i of o.order) {
      const el = seats[i], over = yes >= MAJORITY || no >= MAJORITY, tense = over ? 0 : yes === 2 && no === 2 ? 2 : yes === 2 || no === 2 ? 1 : 0
      dlg.dataset.tension = tense; el.classList.add('on'); el.dataset.mood = 'think'
      el.scrollIntoView({ block: 'nearest' })
      await think(el, over ? THINK.over : tense === 2 ? THINK.last : tense ? THINK.close : THINK.plain, tense)
      const ja = o.votes[i]; left.delete(i)
      pips[ja ? yes++ : 4 - no++].className = ja ? 'y' : 'n'
      el.classList.remove('on', 'lit-yes', 'lit-no'); el.classList.add(ja ? 'lit-yes' : 'lit-no'); el.dataset.mood = ja ? 'yes' : 'no'
      put(el.querySelector('.say'), ja ? 'JA' : 'NEJ'); again(el, 'cast')
      put($('.ja'), `${yes}`); put($('.nej'), `${no}`); dlg.dataset.tension = '0'
      sfx(ja ? 'voteYes' : 'voteNo', yes)
      gauge(majority([...left].map(j => o.ps[j]), yes))
      if (!over && (yes === MAJORITY || no === MAJORITY)) { settle(o); await wait(o.passed ? 1100 : 800) } else await wait(over ? 120 : 420)
    }
    if (o.all) { dlg.classList.add('gold'); put(stamp.querySelector('span'), id === 'dc' ? 'Enhälligt: ett datacenter till' : 'Enhälligt'); again(stamp, 'on'); sfx('golden'); if (!reduce) confetti($('.vfx'), 160, true) }
    await wait(o.passed ? 700 : 500)
    if (o.leaked) await leak()
    dlg.classList.remove('voting'); playing = false
    for (const b of dlg.querySelectorAll('.vr button')) b.disabled = false
    finish(o); shown(id, o)
  }
  // three are agreed: it is settled
  function settle(o) {
    const long = o.odds < LONG_SHOT
    dlg.classList.add(o.passed ? 'won' : 'lost'); stamp.classList.add(o.passed ? 'yes' : 'no')
    put(stamp.querySelector('b'), o.passed ? 'GODKÄNT' : 'NEDRÖSTAT'); put(stamp.querySelector('span'), o.passed && long ? 'Mot alla odds' : '')
    again(stamp, 'on'); sfx(o.passed ? 'voteWin' : 'voteLose', long ? 1 : 0)
    if (o.passed && !reduce) confetti($('.vfx'), long ? 220 : 110, long)
  }
  async function leak() {
    for (let k = 0; k < 2; k++) { sfx('voteFlash'); if (!reduce) again($('.vflash'), 'on'); await wait(480) }
    $('.vpaper').classList.add('on'); sfx('expose'); await wait(2200)
  }
  function finish(o) {
    $('.vpaper').classList.remove('on')
    if (o.passed) {
      won = true; $('.vgo').classList.add('done'); for (const b of dlg.querySelectorAll('button.env')) b.disabled = true
      const can = ready(id)
      put(go.querySelector('b'), can ? 'Bygg' : 'Klar'); put(go.querySelector('.price'), '')
      put(say, id === 'dc' ? `Bygglov för ${game().permits} datacenter.` : o.all ? `Alla fem sa ja: −${Math.round(ALL_OFF * 100)} % på priset.` : id === 'p_googol' ? `Bygglov för ${lot(game())} datacenter ingår.` : '')
      put($('.vrisk'), '')
    } else { put(say, o.yes === MAJORITY - 1 ? 'En röst ifrån.' : ''); draw(); stamp.classList.add('away') }
    go.focus({ preventScroll: true })
  }

  dlg.addEventListener('click', e => {
    if (playing) { fast = true; wake?.(); return }
    const b = e.target.closest('button')
    if (!b || b.disabled) return
    if (b.classList.contains('vx')) close()
    else if (b.classList.contains('vdine')) dinner()
    else if (b === go) { if (won) { const can = ready(id), what = id; close(); if (can) build(what) } else hold() } else give(+b.closest('.seat').dataset.i)
  })
  dlg.addEventListener('cancel', e => { if (playing) { e.preventDefault(); fast = true; wake?.() } })
  // (Esc a second time closes a dialog whatever it says)
  dlg.addEventListener('close', () => { clearInterval(timer); fast = true; wake?.(); covers() })
  return { open, close }
}

// paper and, for the rare ones, gold, thrown up from the bench
function confetti(cv, n, gold) {
  const g = cv.getContext('2d'), w = cv.width = innerWidth, h = cv.height = innerHeight
  const C = gold ? ['#ffd76a', '#f0b429', '#fff2c2', '#e4b45c'] : ['#a7c080', '#f9f5e6', '#dbbc7f', '#7fbbb3', '#e67e80']
  const P = Array.from({ length: n }, (_, i) => ({ x: w * (i % 2 ? .12 : .88), y: h * .8, vx: (i % 2 ? 1 : -1) * (120 + Math.random() * w * .55), vy: -h * (.7 + Math.random() * .75), a: Math.random() * 6, s: 5 + Math.random() * 7, c: C[i % C.length], t: Math.random() * 6 }))
  const run = cv.run = {}; let was = performance.now(), age = 0
  const frame = () => {
    if (cv.run !== run || !cv.isConnected) return
    const now = performance.now(), dt = Math.min(.05, (now - was) / 1000); was = now; age += dt
    g.clearRect(0, 0, w, h)
    if (age > 3.6) return
    g.globalAlpha = Math.min(1, (3.6 - age) * 1.4)
    for (const p of P) {
      p.vy += h * 1.25 * dt; p.vx *= 1 - 1.1 * dt; if (p.vy > h * .32) p.vy = h * .32
      p.x += p.vx * dt + Math.sin(age * 5 + p.t) * 40 * dt; p.y += p.vy * dt; p.a += dt * 7
      g.fillStyle = p.c; g.setTransform(Math.cos(p.a), Math.sin(p.a), -Math.sin(p.a) * .6, Math.cos(p.a) * .6, p.x, p.y); g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66)
    }
    g.setTransform(1, 0, 0, 1, 0, 0); requestAnimationFrame(frame)
  }
  frame()
}
