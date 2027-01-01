// What Utvecklarverktyg in the pause menu has (developer mode only, /?dev), which is where every developer tool is: the
// places to go straight to, the tools on pages of their own, and those that work on the map (main.js DEV_TOOLS). No DOM (tests/devtools.test.js).
export const TELEPORTS = [
  { id: 'home', name: 'Hemma' },
  { id: 'raffinaderi', name: 'Raffinaderiet' },
  { id: 'simmaren', name: 'Simhallen' },
  { id: 'emsalo', name: 'Stugan på Emsalö' },
  { id: 'datacenter', name: 'Datacentret' },
  { id: 'karnan', name: 'Brädspelet' },
  { id: 'ute', name: 'Ute på kartan' },
]
// (built: where a production build has it, bun run build:editor)
export const TOOLS = [
  { id: 'karta', name: 'Kartgenomgång', href: './?dev&karta' },
  { id: 'korsningar', name: 'Korsningar', href: './?dev&korsningar' },
  { id: 'editor', name: 'Fordonsredigerare', href: './editor.html', built: './editor/editor.html' },
]
// what is done to the story (main.js), and then the game starts again. surf: into the trial of a new parkour (surfrun.js)
export const STORY_TOOLS = [
  { id: 'skipNaste', name: 'Hoppa över Näste-uppdraget' },
  { id: 'surf', name: 'Ny simhallsparkour (provbana)' },
]
// the hour, the season and the weather held still at home and on the map (climate.js HOLDS; '': as the game has it)
export const CLIMATE_ROWS = [
  { id: 'time', name: 'Tid', choices: { '': 'Spelets', morning: 'Morgon', day: 'Dag', evening: 'Kväll', night: 'Natt' } },
  { id: 'season', name: 'Årstid', choices: { '': 'Spelets', summer: 'Sommar', autumn: 'Höst', winter: 'Vinter', spring: 'Vår' } },
  { id: 'weather', name: 'Väder', choices: { '': 'Spelets', clear: 'Klart', partly: 'Halvklart', overcast: 'Mulet', mist: 'Dimma', rain: 'Regn', storm: 'Åska', snow: 'Snö' } },
]
// out on the map: gone to first, if need be
export const MAP_TOOLS = [
  { id: 'roads', name: 'Vägbygge' },
  { id: 'junction', name: 'Korsningsverktyg på kartan' },
]
// for the junction followed, or the one nearest the middle of the view: there with debug mode on, out on the map
export const TRAFFIC_TOOLS = [
  { id: 'lastbil', name: '+10 tankbilar' },
  { id: 'buss', name: '+10 bussar' },
  { id: 'dumper', name: '+10 dumprar' },
  { id: 'bil', name: '+20 bilar' },
  { id: 'queue', name: 'Köer in i korsningen' },
  { id: 'unsummon', name: 'Ta bort tillkallade' },
  { id: 'forward', name: 'Spola fram 30 s' },
  { id: 'log', name: 'Spara trafiklogg' },
  { id: 'clear', name: 'Nollställ trafikloggen' },
]
// the query string with developer mode turned on or off, the rest of it as it was (a place or a tool asked for is let go)
export function devQuery(search, on) {
  const q = new URLSearchParams(search)
  for (const k of ['dev', 'place']) q.delete(k)
  const rest = [...(on ? ['dev'] : []), ...(q.size ? [q.toString()] : [])].join('&')
  return rest && `?${rest}`
}
