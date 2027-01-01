// Den försvunna kärnan, the data center's level (docs/story-mode.md): who does what on the board (world/boardgame/) by its rules, what the
// player can choose, what stands over the board, and how a game ends. The player is GEM-1. It goes by the place's own frames
// (boardworld.js onFrame), so it stands still in pause with everything else.
import { LIFT, LUCKY, PIPE, PLAYERS, TURN, act, choices, isMemory, newGame } from '../world/boardgame/rules.js'
import { LIFTS, NODES } from '../world/boardgame/board.js'
import { pick } from '../world/boardgame/technician.js'
import { LAST, MEMORIES, nextMemory } from './boardrecord.js'
import './boardgame.css'

const BOLT = '<svg class="bolt" viewBox="0 0 12 16" aria-label="ström"><path d="M7.5 0 1 9h4l-1.5 7L11 6.5H6.5z"/></svg>'
const CARD = '<svg class="card" viewBox="0 0 20 14" role="img" aria-label="Passerkort"><rect x=".5" y=".5" width="19" height="13" rx="2"/><path d="M1 4h18M4 9h4m3 0h5"/></svg>'
const GEM = '<svg class="core" viewBox="0 0 16 16" role="img" aria-label="Kärnan"><path d="M8 15 1 6l3-5h8l3 5z"/></svg>'
const WORDS = { tom: 'Tomt', karna: 'Kärnan', kort: 'Passerkort', virus: 'Virus' }
const RULES = [
  'Din kärna ligger under en av brickorna. Hitta den och bär den till en utgång. Göran och Anneli letar också.',
  'Slå tärningen och gå längs kablarna. Du får stanna i alla rum du passerar.',
  `Vänd en bricka för ${TURN} ${BOLT}, eller vänta till nästa tur och försök slå ${LUCKY}\u2060–\u20606.`,
  `Rör kostar ${PIPE} ${BOLT} och hissar ${LIFT} ${BOLT}.`,
  'Minnen ger ström. Ett virus tar all ström du har.',
  'När kärnan är hittad vinner också den som tar ett passerkort till en utgång.',
]
// seconds: a memory is up at most, what was under a tile is shown, a technician thinks
const MEMORY = 9, SHOWN = .9, THINKS = .45

// world: boardworld.js; record: what the story keeps (boardrecord.js); save(); sound(name); leave(): up from the table;
// box: where the page has it. Returns the place for the switch
export function createBoardGame(world, { record: B, save, sound, leave, box = document.body, base = import.meta.env.BASE_URL, rnd = Math.random }) {
  const root = document.createElement('div'), $ = s => root.querySelector(s)
  root.className = 'boardhud hud'
  root.innerHTML = `<div class="marks"></div>
    <ul class="players">${PLAYERS.map(p => `<li class="${p.id}"><b>${p.name}</b><span class="power"></span><span class="has"></span></li>`).join('')}</ul>
    <p class="shown" role="status"></p><div class="acts"></div>
    <div class="aside"><button type="button" class="rules">Regler</button><button type="button" class="off">Res dig</button></div>
    <figure class="memory" hidden><img alt=""><i></i><p class="camera"></p><figcaption></figcaption></figure>
    <section class="sheet" hidden></section>`
  box.append(root)
  let gone = false, hurry = false, open = [], placed = '', G = B.game
  const text = (el, t) => { if (el.textContent !== t) el.textContent = t }

  // ---------- what stands over the board ----------
  function tell() {
    PLAYERS.forEach((p, i) => {
      const li = $(`.${p.id}`), me = G.players[i], has = (me.card ? CARD : '') + (me.core ? GEM : '')
      li.classList.toggle('on', G.turn === i && G.phase !== 'over')
      li.children[1].innerHTML = `${BOLT}${me.power}`
      if (li.has !== has) { li.has = has; li.children[2].innerHTML = has }
    })
  }
  const shown = (t, kind = '') => { const el = $('.shown'); text(el, t); el.dataset.kind = kind }
  function clear() { open = []; placed = ''; $('.acts').replaceChildren(); $('.marks').replaceChildren() }
  const button = (html, run, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.onclick = e => { e.stopPropagation(); run() }; return b }
  const cost = n => n ? ` <em>${n} ${BOLT}</em>` : ''
  const said = c => ({
    roll: () => 'Slå', luck: () => `Slå ${LUCKY}–6 för att vända`, pay: () => `Vänd${cost(TURN)}`, leave: () => 'Låt ligga',
    lift: () => `Hiss ${'ABCDE'[LIFTS.findIndex(l => l.includes(c.to) && l.includes(G.players[G.turn].at))]} till ${NODES[c.to].name}${cost(LIFT)}`,
  })[c.do]()
  // what the player may do: buttons under the board, or a mark at each place to go to. Resolves to the one chosen
  const ask = list => new Promise(done => {
    clear()
    const choose = c => { clear(); done(c) }
    for (const c of list) {
      if (c.do !== 'go') { const b = button(said(c), () => choose(c)); $('.acts').append(b); continue }
      const n = NODES[c.to], b = button(c.fee ? cost(c.fee) : '', () => choose(c), `mark${n.room ? ' room' : ''}${c.fee ? ' pipe' : ''}`)
      b.setAttribute('aria-label', n.room ? n.name : `${c.path.length} steg`); b.node = c.to
      $('.marks').append(b); open.push(b)
    }
  })
  // the marks follow the board as the view moves (laid out again only when it has)
  function put() {
    if (!open.length) return
    const at = world.project(open[0].node), key = at && `${at.x.toFixed(4)} ${at.y.toFixed(4)} ${at.unit.toFixed(4)} ${innerWidth} ${innerHeight}`
    if (!at || key === placed) return
    placed = key
    for (const b of open) { const p = world.project(b.node); b.style.cssText = `left:${(p.x * 100).toFixed(2)}%;top:${(p.y * 100).toFixed(2)}%;--u:${(p.unit * innerHeight).toFixed(1)}px` }
  }

  // ---------- pictures and words over everything ----------
  // (film: the memory up: how long it has been, and what ends it)
  let film = null
  const memory = (m, secs = MEMORY, last = false) => new Promise(done => {
    const el = $('.memory'), img = el.querySelector('img')
    img.src = `${base}memories/${m.id}.webp`; text($('.camera'), last ? `${m.camera} · Nu` : m.camera); text(el.querySelector('figcaption'), m.text)
    el.classList.toggle('last', last); el.hidden = false
    film = { t: 0, secs, img, end() { film = null; el.hidden = true; done() } }
  })
  function sheet(html, buttons) {
    const el = $('.sheet'), row = document.createElement('p')
    el.innerHTML = `<div>${html}</div>`; row.append(...buttons); el.firstChild.append(row); el.hidden = false
    buttons[0].focus({ preventScroll: true })
  }
  const shut = () => { $('.sheet').hidden = true; $('.sheet').replaceChildren() }
  const rules = () => new Promise(done => { sheet(`<h2>Den försvunna kärnan</h2><ul>${RULES.map(r => `<li>${r}</li>`).join('')}</ul>`, [button('Spela', () => { shut(); done() })]) })

  // ---------- a game ----------
  async function show(e) {
    if (e.on === 'roll') { sound('dice'); await world.throwDie(e.die); if (e.who) await world.wait(hurry ? 0 : .2) }
    else if (e.on === 'move' || e.on === 'lift') {
      tell()
      if (e.on === 'lift') { sound('bell'); await world.lift(e.who, e.path[0]) } else await world.walk(e.who, e.path, hurry ? .06 : undefined)
    } else if (e.on === 'miss') { shown('Ingen tur'); await world.wait(SHOWN); shown('') }
    else if (e.on === 'tile') {
      world.look(e.at, e.who ? .35 : .55)
      sound('page'); await world.turn(e.at, e.kind)
      sound({ karna: 'golden', virus: 'bump', kort: 'key', tom: 'tick' }[e.kind] ?? 'rise')
      shown(isMemory(e.kind) ? `Minne +${e.power}` : WORDS[e.kind], e.kind)
      await world.wait(hurry && e.kind === 'tom' ? .35 : SHOWN)
      if (e.memory) await memory(e.memory)
      // (all of them are seen at once if it is brought out)
      if (e.kind === 'karna') for (const m of [...MEMORIES, LAST]) new Image().src = `${base}memories/${m.id}.webp`
      await world.collect(e.who, e.kind); tell()
      shown(''); world.look(null)
    } else if (e.on === 'pay') tell()
  }
  const keep = () => { B.game = G.phase === 'over' ? null : G; save() }
  async function play() {
    if (!B.told) { await rules(); B.told = true; save() }
    for (;;) {
      if (!G) { G = newGame(rnd); keep() }
      world.set(G); tell()
      while (G.phase !== 'over') {
        const who = G.turn, list = choices(G)
        world.whose(who); tell()
        if (who) await world.wait(hurry ? .1 : G.phase === 'start' ? THINKS : .15)
        else hurry = false
        const events = act(G, who ? pick(G) : await ask(list), rnd)
        for (const e of events) if (e.on === 'tile' && !e.who && isMemory(e.kind)) { e.memory = nextMemory(B.seen, rnd); if (!B.seen.includes(e.memory.id)) B.seen.push(e.memory.id) }
        if (G.phase === 'over') { B.played++; if (!G.by) { B.won++; B.done = true } }
        // (kept before it is shown: whoever leaves in the middle of it finds it done)
        keep()
        for (const e of events) await show(e)
      }
      world.whose(-1); tell()
      await over()
      G = null
    }
  }
  async function over() {
    const name = PLAYERS[G.by].name, core = G.how === 'karna'
    await world.wait(.5)
    sound(G.by ? 'doorShut' : 'win')
    if (!G.by && core) {
      // all there is to remember, and then now
      for (const m of MEMORIES) await memory(m, .7)
      await memory(LAST, 60, true)
    }
    const words = G.by ? core ? [`${name} tog kärnan`, 'GEM-1 är avstängd.'] : [`${name} kom ut först`, 'Dörrarna är låsta.'] : core ? ['Du hittade kärnan', 'GEM-1 minns allt.'] : ['Du kom ut', 'Kärnan är kvar där nere.']
    await new Promise(done => sheet(`<h2>${words[0]}</h2><p class="what">${words[1]}</p>`, [button('Spela igen', () => { shut(); done() }), button('Res dig', out)]))
  }
  function out() { if (!gone) leave() }
  $('.off').onclick = out
  $('.rules').onclick = e => { e.currentTarget.blur(); if ($('.sheet').hidden) rules() }
  $('.memory').onclick = () => skip()
  function skip() { if (film && film.t > .4) film.end() }

  world.onFrame = dt => {
    put()
    if (!film) return
    film.t += dt
    // (the camera turns a little, as such a camera does)
    const k = Math.min(1, film.t / 12)
    film.img.style.transform = `scale(1.12) translateX(${(3 - 6 * k).toFixed(2)}%)`
    if (film.t >= film.secs) film.end()
  }
  world.onStep = () => sound('tap')

  // the keys: Space, Enter and E do what is first, the arrows go between the marks. Returns whether the key was for the game
  function press(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false
    const on = document.activeElement, mine = root.contains(on) && on.tagName === 'BUTTON' && !on.disabled
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
      if (e.repeat) return true
      if (film) skip()
      else if (mine && on.offsetParent !== null) on.click()
      else if (!$('.sheet').hidden) $('.sheet button').click()
      else if ($('.acts').firstChild) $('.acts').firstChild.click()
      else if (G?.turn) hurry = true
      return true
    }
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]
    if (!way) return false
    if (open.length) {
      const from = mine && on.node ? NODES[on.node] : NODES[G.players[0].at]
      const far = b => { const n = NODES[b.node], dx = n.x - from.x, dy = n.y - from.y, ahead = dx * way[0] + dy * way[1]; return b === on || ahead <= .01 ? Infinity : ahead + Math.abs(dx * way[1] + dy * way[0]) * 2 }
      const best = open.reduce((a, b) => far(b) < far(a) ? b : a)
      if (far(best) < Infinity) best.focus()
    } else if (root.contains(on) || $('.acts').firstChild) {
      const row = [...($('.sheet').hidden ? $('.acts') : $('.sheet')).querySelectorAll('button')], i = row.indexOf(on)
      row[(i + way[0] + way[1] + row.length) % row.length]?.focus()
    }
    return true
  }

  B.begun = true; save()
  if (G) world.set(G); else { G = newGame(rnd); keep(); world.set(G) }
  tell()
  const away = world.dispose
  return Object.assign(world, { press, start: () => { play().catch(console.error) }, dispose() { gone = true; root.remove(); away() }, get game() { return G } })
}
