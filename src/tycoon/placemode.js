// The words over the map while something from the Tycoon menu is in hand (world/placetool.js draws it there): its name, why
// it can't stand where it is, and what can be done with it. And for something that stands already, pressed on the map: its
// name and Flytta. main.js buys; placed.js keeps where things stand.

// bar: the #putbar element. start(kind, on, thing) → the map's tool or null (world.place). fold(on): a phone's panel out of
// the way and back. rows(): the menu's buttons, to mark the one in hand
export function createPlaceMode({ bar, start, fold, rows }) {
  const $ = s => bar.querySelector(s), name = $('#putn'), why = $('#putwhy'), ok = $('#putok'), turn = $('#putturn'), move = $('#putmove'), stop = $('#putend')
  let tool = null, chosen = null
  const mark = () => { for (const el of rows()) el.classList.toggle('inhand', !!tool && tool.not == null && (el.dataset.b ?? el.dataset.p ?? el.dataset.n) === tool.kind) }
  function draw(at = null) {
    bar.hidden = !tool && !chosen
    move.hidden = !chosen || !!tool
    ok.hidden = turn.hidden = stop.hidden = !tool
    if (tool) { turn.hidden = !tool.turns; ok.disabled = !!tool.bad }
    const t = at?.bad ?? ''
    if (why.textContent !== t) why.textContent = t
    why.hidden = !t
  }
  // what: { kind, name, put(at) → true: another one comes in hand, false: it was the last, null: nothing was done }; thing:
  // the one that is moved. keys: it was picked from the keyboard, which needs the button a mouse doesn't.
  // → whether it is in hand now
  function take(what, { thing = null, keys = false } = {}) {
    tool?.end()
    chosen = null
    let early = null
    const t = start(what.kind, { put: what.put, state: s => { early = s; if (tool) draw(s) }, end: () => { tool = null; fold(false); draw(); mark() } }, thing)
    if (!t) { draw(); return false }
    tool = t
    name.textContent = what.name
    ok.textContent = t.plot && what.kind.startsWith('p_') ? 'Bygg här' : 'Ställ här'
    bar.classList.toggle('keys', keys)
    fold(true); draw(early); mark()
    return true
  }
  ok.addEventListener('click', () => tool?.put())
  turn.addEventListener('click', () => tool?.turn())
  stop.addEventListener('click', () => tool?.end())
  move.addEventListener('click', () => chosen?.move())
  return {
    take, mark,
    // pressed on the map: { name, move() }, or null for anything else
    choose(c) { if (tool) return; chosen = c; if (c) name.textContent = c.name; draw() },
    end() { chosen = null; if (tool) tool.end(); else draw() },
    // the menu's id of what is in hand (not of something being moved)
    get kind() { return tool && tool.not == null ? tool.kind : null },
  }
}
