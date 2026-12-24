// The story's first-person places (docs/story-mode.md), for world/fpplaces.js's switch: the player's house, the hub, and one
// for each mission; and the real map outside (outing.js), driven through. Entered from the computer, not on foot from the map. Each brings its surroundings from the baked files.
import { climateOf } from '../climate.js'
import { landView, loadHome, loadLand, loadTown } from './view.js'

export const PLACES = {
  home: { entering: 'Hemma i Tjusterby…', async load() { const [m, view] = await Promise.all([import('../world/homeworld.js'), loadHome()]); return o => m.buildHomeWorld({ ...o, surroundings: view }) } },
  raffinaderi: {
    entering: 'Du kryper in genom hålet…',
    // (without the horizon rather than not at all)
    async load() { const [m, q, land] = await Promise.all([import('../world/oilworld.js'), import('./nasteworld.js'), loadLand().catch(err => { console.error(err); return null })]); return o => m.buildOilWorld({ ...o, surroundings: land && landView(land), mission: o.hooks.ready(q.createNasteWorld(o.naste, o.hooks)) }) },
  },
  // the simhall in the morning, with what goes on there (swimworld.js)
  simmaren: { entering: 'Du går in i Borgå simhall…', async load() { const [m, land] = await Promise.all([import('../world/bathworld.js'), loadTown()]); return o => m.buildBathWorld({ ...o, surroundings: land && { ...land, season: climateOf('simmaren').season } }) } },
  // (the map in a frame: at: where one comes out)
  ute: { entering: 'Går ut…', async load() { const m = await import('./outing.js'); return o => m.openOuting(o) } },
  // (the place only: its mission, and the way there from the computer, are not made yet: story.html?dev&place=emsalo)
  emsalo: { entering: 'Du kör ut till Emsalö…', async load() { const [m, land] = await Promise.all([import('../world/cabinworld.js'), loadLand().catch(err => { console.error(err); return null })]); return o => m.buildCabinWorld({ ...o, surroundings: land && landView(land) }) } },
  // (the place only: story.html?dev&place=datacenter)
  datacenter: { entering: 'Du kör ut till grusgroparna…', async load() { const m = await import('../world/datacenterworld.js'); return o => m.buildDatacenterWorld(o) } },
}
