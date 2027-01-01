// The story's first-person places (docs/story-mode.md), for world/fpplaces.js's switch: the player's house, the hub, and one
// for each mission; and the real map outside (outing.js), driven through. Each brings its surroundings from the baked files.
// map: its own simple map in the pause menu (levelmap.js); the house and the map outside have the computer's.
// at: where it is on the map [x, z], for the marker that shows where the player is (none: not on the map yet)
import { climateOf } from '../climate.js'
import { homeLocalToWorld } from '../world/playerhome.js'
import { HOLE_ON_MAP } from '../world/oil/oilstory.js'
import { skyMaps } from './skymaps.js'
import { MISSIONS } from './state.js'
import { landView, loadHome, loadLand, loadTown } from './view.js'

const dag = () => { const q = new URLSearchParams(globalThis.location?.search); return q.has('dev') && q.has('dag') }

export const PLACES = {
  home: { at: homeLocalToWorld(0, 0), entering: 'Hemma i Tjusterby…', async load() { const [m, view] = await Promise.all([import('../world/home/homeworld.js'), loadHome()]); return o => m.buildHomeWorld({ ...o, surroundings: view }) } },
  raffinaderi: {
    map: () => import('../world/oil/oilmap.js'),
    at: [HOLE_ON_MAP.x, HOLE_ON_MAP.z],
    entering: 'Du kryper in genom hålet…',
    // (without the horizon rather than not at all)
    // (o.day: it is day there; developers get there by day with ?dag)
    async load() { const [m, q, land] = await Promise.all([import('../world/oil/oilworld.js'), import('./nasteworld.js'), loadLand().catch(err => { console.error(err); return null })]); return o => { const day = !!o.day || dag(); return m.buildOilWorld({ ...o, day, skyMaps: day ? skyMaps() : null, surroundings: land && landView(land), mission: o.hooks.ready(q.createNasteWorld(o.naste, { ...o.hooks, day })) }) } },
  },
  // the simhall endurance run (parkour.js)
  simmaren: { at: MISSIONS.simmaren.at, entering: 'Du går in i Borgå Simhall…', async load() { const [m, land] = await Promise.all([import('../world/bath/bathworld.js'), loadTown()]); return o => m.buildBathWorld({ ...o, surroundings: land && { ...land, season: climateOf('simmaren').season } }) } },
  // (the map in a frame: at: where one comes out)
  ute: { entering: 'Går ut…', async load() { const m = await import('./outing.js'); return o => m.openOuting(o) } },
  // (the place only: its mission, and the way there from the computer, are not made yet: /?dev&place=emsalo)
  emsalo: { map: () => import('../world/cabin/cabinmap.js'), at: [1144, 1725], entering: 'Du kör ut till Emsalö…', async load() { const [m, land] = await Promise.all([import('../world/cabin/cabinworld.js'), loadLand().catch(err => { console.error(err); return null })]); return o => m.buildCabinWorld({ ...o, surroundings: land && landView(land) }) } },
  // (the place only: /?dev&place=datacenter)
  datacenter: { map: () => import('../world/datacenter/dcmap.js'), entering: 'Du kör ut till grusgroparna…', async load() { const m = await import('../world/datacenter/datacenterworld.js'); return o => m.buildDatacenterWorld(o) } },
  // (its level: a board game of those rooms, on the coffee table at home)
  karnan: { at: homeLocalToWorld(0, 0), entering: 'GEM-1 vaknar…', async load() { const [m, { createBoardGame }] = await Promise.all([import('../world/boardgame/boardworld.js'), import('./boardgame.js')]); return async o => createBoardGame(await m.buildBoardWorld(o), o.play) } },
}
