// The map editor's buildings (mapedit.js's house edits, for everything that stands on the map): the map's houses, Old
// Borgå's (props.js planOldPorvoo), the ones with a model of their own (sights.js: the landmarks, the shops on their lots),
// the cathedral, and the few places the roads are laid to. No DOM, no three.js.
//
// An edit is one of
// - { at, to?, a?, s?, gone? }: the house standing at `at`; { …, old: true }: Old Borgå's there
// - { id, to?, a?, s?, gone? }: the one-off of that id
// - { add: style, at, a, s?, wall, roof }: a new house (NEW_HOUSES)
// s makes it that many times as big as it was. Those that name a one-off, Old Borgå's or a new house, and the ones made in
// the browser since (all of them on the town as it is drawn), are made after the town is planned: applyBuildings.
import { HOME_STYLES } from '../assets/buildings/homeStyles.js'
import { houseNear } from './mapedit.js'

// what Nytt hus offers: { name, group, style (homeStyles.js, or Old Borgå's), h (times as tall as the style) }
const home = (name, group, style, h = 1) => ({ name, group, style, h })
export const NEW_HOUSES = {
  egnahem: home('Egnahemshus', 'Småhus', 'egnahem'), frontman: home('Frontmannahus', 'Småhus', 'frontman'), stuga: home('Stuga', 'Småhus', 'stuga'),
  torp: home('Torp', 'Småhus', 'torp'), mansard: home('Hus med mansardtak', 'Småhus', 'mansard'), veranda: home('Hus med veranda', 'Småhus', 'veranda'),
  jugend: home('Jugendvilla', 'Småhus', 'jugend'), spetsvilla: home('Spetsvilla', 'Småhus', 'spetsvilla'), empire: home('Empirehus', 'Småhus', 'empire'),
  herrgard: home('Herrgård', 'Småhus', 'herrgard'), bungalow: home('Bungalow', 'Småhus', 'bungalow'), lhouse: home('Vinkelhus', 'Småhus', 'lhouse'),
  funkis: home('Funkisvilla', 'Småhus', 'funkis'), nordic: home('Modernt trähus', 'Småhus', 'nordic'),
  parhus: home('Parhus', 'Radhus', 'parhus'), radhus: home('Radhus', 'Radhus', 'radhus'), kedja: home('Kedjehus', 'Radhus', 'kedja'),
  gammalt: { name: 'Litet trähus', group: 'Gamla stan', old: true, style: 'townhouse', w: 5, d: 3.5, h: 3 }, kopman: { name: 'Köpmansgård', group: 'Gamla stan', old: true, style: 'mansion', w: 7.4, d: 4.4, h: 4.7 },
  walkup: home('Litet flervåningshus', 'Höghus', 'walkup'), arava: home('Flervåningshus', 'Höghus', 'arava'), lamell: home('Lamellhus', 'Höghus', 'lamell'),
  trahus: home('Högt trähus', 'Höghus', 'trahus'), terrass: home('Terrasshus', 'Höghus', 'terrass'), punkt: home('Punkthus', 'Höghus', 'punkt'), hoghus: home('Höghus', 'Höghus', 'punkt', 1.5),
}
const OLD_WALLS = [0xdca644, 0x9a2e23, 0xe7cc74, 0xc45c3c, 0xede3cb, 0x8c9e82, 0xd49284], OLD_ROOFS = [0x303439, 0x6b352a, 0x3f454b, 0x485e55]
// how small and how big a building may be made, times its own size, and one step of it
export const SMALLEST = .4, BIGGEST = 3, SCALE_STEP = 1.1
const r2 = v => Math.round(v * 100) / 100

// a new house's footprint: [w, d]
export const sizeOf = kind => { const k = NEW_HOUSES[kind], H = k.old ? k : HOME_STYLES[k.style]; return [H.w, H.d] }
// the edit that puts a new house of a kind at p, turned a and s times its size; its paint by where it stands
export function newHouse(kind, p, a, s = 1) {
  const k = NEW_HOUSES[kind], n = Math.abs(Math.round(p[0] * 7 + p[1] * 13)), W = k.old ? OLD_WALLS : HOME_STYLES[k.style].walls, R = k.old ? OLD_ROOFS : HOME_STYLES[k.style].roofs
  return { add: kind, at: [r2(p[0]), r2(p[1])], a: r2(a), ...(s !== 1 && { s: r2(s) }), wall: W[n % W.length], roof: R[(n >> 2) % R.length] }
}
// and the house it is
export function houseOf(e) {
  const k = NEW_HOUSES[e.add], s = e.s ?? 1
  if (!k) return null
  const o = { x: e.at[0], z: e.at[1], a: e.a ?? 0, wall: e.wall, roof: e.roof, k: s, added: true }
  if (k.old) return { ...o, old: true, style: k.style, w: k.w * s, d: k.d * s, h: k.h * s }
  const H = HOME_STYLES[k.style]
  return { ...o, kind: H.kind, w: H.w * s, d: H.d * s, h: H.h * k.h * s, rh: -1, style: k.style }
}
// a building made s times as big as it is
export function resize(o, s) { o.k = (o.k ?? 1) * s; o.w *= s; o.d *= s; if (o.h) o.h *= s; if (o.rh > 0) o.rh *= s; return o }

// whether an edit is made after the town is planned whichever list it is in
export const isLate = e => !!(e.id || e.add || e.old)
// town: { houses, old (Old Borgå's), ones: the one-offs ({ id, x, z, a, w, d }) }, its lists changed in place. Returns those
// that found nothing
export function applyBuildings(town, edits) {
  const missed = []
  for (const e of edits) {
    if (e.add) { const o = houseOf(e); if (o) (o.old ? town.old : town.houses).push(o); else missed.push(e); continue }
    const list = e.id ? town.ones : e.old ? town.old : town.houses
    const i = e.id ? list.findIndex(o => o.id === e.id) : houseNear(list.map(o => o.map ? { x: o.map[0], z: o.map[1] } : o), e.at)
    if (i < 0) { missed.push(e); continue }
    const o = list[i]
    if (e.gone) { list.splice(i, 1); continue }
    if (e.to) { if (!e.id) o.from ??= o.map ?? [o.x, o.z]; o.x = e.to[0]; o.z = e.to[1]; delete o.map }
    if (Number.isFinite(e.a)) o.a = e.a
    if (e.s > 0) resize(o, e.s)
    o.edited = true
  }
  return missed
}
