// What the player buys for themselves with Tycoon's money, the panel's section Leksaker: cars for the garage at home and colour
// themes for the panel. Nothing here earns anything, stands on the map or opens anything else, so the simulator never buys it. No DOM
// (tests/extras.test.js); the section is drawn by extraspanel.js, the themes' colours are in panelthemes.css.
// Which cars the player has is the story's to keep (src/story/cars.js garage.owned): have, here, is that list as a Set.
// The themes are Tycoon's: S.mine = { themes: the ids bought, theme: the one the panel has, null: its own look }

// (kind: world/home/homelayout.js FOR_SALE; after: the one that must be bought first. Each costs about a third of what an active player earns
// in the 5 to 10 minutes after the one before it: bun run sim)
export const CARS = [
  { kind: 'avant', n: 'Audi A4 Avant', d: 'V6, 193 hk', cost: 6000 },
  { kind: 'supra', n: 'Toyota GR Supra', d: 'Rak sexa, 340 hk', cost: 250000, after: 'avant' },
  { kind: 'm5', n: 'BMW M5', d: 'V8-hybrid, 727 hk', cost: 1.5e6, after: 'supra' },
  { kind: 's1000rr', n: 'BMW S1000RR', d: 'Motorcykel, 210 hk', cost: 750000, after: 'supra' },
]
// (after: the project that must be built first, so that they come one at a time; each costs more than there is when it does)
export const THEMES = [
  { id: 'blatt', n: 'Borgåfjärden', cost: 10000, after: 'p_buss' },
  { id: 'simhall', n: 'Simhallen', cost: 150000, after: 'p_krep1' },
  { id: 'norrsken', n: 'Norrsken', cost: 1.5e6, after: 'p_krep2' },
  { id: 'guld', n: 'Guld', cost: 25e6, after: 'p_krep4' },
]
// (sold once, and what was paid for them)
const GONE = { ho: 1000, rott: 25000, sno: 600000 }
const CAR = Object.fromEntries(CARS.map(c => [c.kind, c])), THEME = Object.fromEntries(THEMES.map(t => [t.id, t]))

export const freshMine = () => ({ themes: [], theme: null })
// The first car comes on offer once half its price has been earned in all, the next as soon as the one before it is the player's
const near = (S, { cost }) => S.earned >= cost / 2
// (a save can hold anything)
export const hasTheme = (S, id) => !!THEME[id] && S.mine.themes.includes(id)
export const themeOf = S => hasTheme(S, S.mine.theme) ? S.mine.theme : null
// the same from a save as it was read, which can be missing or hold anything (the pause menu's: src/story/main.js)
export const wornIn = save => Array.isArray(save?.mine?.themes) ? themeOf(save) : null
// a save with themes that are sold no more: the money back for them. True if there were any
export function refundThemes(S) {
  const back = Object.keys(GONE).filter(id => S.mine.themes.includes(id))
  for (const id of back) S.money += GONE[id]
  S.mine.themes = S.mine.themes.filter(id => !GONE[id]); S.mine.theme = themeOf(S)
  return back.length > 0
}
export const carsShown = (S, have) => CARS.filter(c => !have.has(c.kind) && (c.after ? have.has(c.after) : near(S, c)))
// the ones bought, and those on offer
const offered = (S, t) => !!S.done[t.after]
export const themesShown = S => THEMES.filter(t => hasTheme(S, t.id) || offered(S, t))
// the one that comes next, shown locked beside them
export const nextTheme = S => THEMES.find(t => !hasTheme(S, t.id) && !offered(S, t)) ?? null
export const extrasOpen = (S, have) => carsShown(S, have).length + themesShown(S).length > 0

const pays = (S, cost) => !S.jailed && S.money >= cost
export const canBuyCar = (S, have, kind) => carsShown(S, have).includes(CAR[kind]) && pays(S, CAR[kind].cost)
export function buyCar(S, have, kind) {
  if (!canBuyCar(S, have, kind)) return false
  S.money -= CAR[kind].cost; have.add(kind)
  return true
}
export const canBuyTheme = (S, id) => !!THEME[id] && !hasTheme(S, id) && offered(S, THEME[id]) && pays(S, THEME[id].cost)
// bought, it is put on at once
export function buyTheme(S, id) {
  if (!canBuyTheme(S, id)) return false
  S.money -= THEME[id].cost; S.mine.themes.push(id); S.mine.theme = id
  return true
}
// one of the player's own put on; null: the panel's own look again
export function wearTheme(S, id) {
  if (id !== null && !hasTheme(S, id)) return false
  S.mine.theme = id
  return true
}
