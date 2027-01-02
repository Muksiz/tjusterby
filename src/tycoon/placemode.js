// The words over the map while something from the Tycoon menu is in hand (world/placetool.js draws it there): its name, why
// it can't stand where it is, and what can be done with it. main.js buys; placed.js keeps where things stand.

// bar: the #putbar element. start(kind, on) → the map's tool or null (world.place). fold(on): a phone's panel out of
// the way and back. rows(): the menu's buttons, to mark the one in hand
export function createPlaceMode({ bar, start, fold, rows }) {
  const $ = s => bar.querySelector(s), name = $('#putn'), why = $('#putwhy'), ok = $('#putok'), turn = $('#putturn'), stop = $('#putend')
  let tool = null
  const mark = () => { for (const el of rows()) el.classList.toggle('inhand', !!tool && (el.dataset.b ?? el.dataset.p ?? el.dataset.n) === tool.kind) }
  function draw(at = null) {
    bar.hidden = !tool
    if (tool) { turn.hidden = !tool.turns; ok.disabled = !!tool.bad }
    const t = at?.bad ?? ''
    if (why.textContent !== t) why.textContent = t
    why.hidden = !t
  }
  // what: { kind, name, put(at) → true: another one comes in hand, false: it was the last, null: nothing was done }. keys: it was picked from the keyboard, which needs the button a mouse doesn't.
  // → whether it is in hand now
  function take(what, { keys = false } = {}) {
    tool?.end()
    let early = null
    const t = start(what.kind, { put: what.put, state: s => { early = s; if (tool) draw(s) }, end: () => { tool = null; fold(false); draw(); mark() } })
    if (!t) { draw(); return false }
    tool = t
    name.textContent = what.name
    bar.classList.toggle('keys', keys)
    fold(true); draw(early); mark()
    return true
  }
  ok.addEventListener('click', () => tool?.put())
  turn.addEventListener('click', () => tool?.turn())
  stop.addEventListener('click', () => tool?.end())
  return {
    take, mark,
    end() { tool?.end() },
    // the menu's id of what is in hand
    get kind() { return tool?.kind ?? null },
  }
}
