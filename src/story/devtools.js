// What Utvecklarverktyg in the pause menu has (developer mode only, /?dev): the places to go straight to, and the tools on
// pages of their own. No DOM (tests/devtools.test.js).
export const TELEPORTS = [
  { id: 'home', name: 'Hemma' },
  { id: 'raffinaderi', name: 'Raffinaderiet' },
  { id: 'simmaren', name: 'Simhallen' },
  { id: 'emsalo', name: 'Stugan på Emsalö' },
  { id: 'datacenter', name: 'Datacentret' },
  { id: 'ute', name: 'Ute på kartan' },
]
// (built: where a production build has it, bun run build:editor)
export const TOOLS = [
  { id: 'karta', name: 'Kartgenomgång', href: './?dev&karta' },
  { id: 'korsningar', name: 'Korsningar', href: './?dev&korsningar' },
  { id: 'editor', name: 'Fordonsredigerare', href: './editor.html', built: './editor/editor.html' },
]
// the query string with developer mode turned on or off, the rest of it as it was (a place or a tool asked for is let go)
export function devQuery(search, on) {
  const q = new URLSearchParams(search)
  for (const k of ['dev', 'place']) q.delete(k)
  const rest = [...(on ? ['dev'] : []), ...(q.size ? [q.toString()] : [])].join('&')
  return rest && `?${rest}`
}
