#!/usr/bin/env bun
// Grow the main map's woods over the land the map data leaves blank (scripts/worldmap/woods.js) and write its ground
// picture, public/map/main/ground.png, again: from the built board's own files and the committed map tiles. The map build
// (scripts/worldmap.js) ends with it. Run over a picture already done it adds nothing but what has since been cleared.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { decodeTile } from '../src/map/tilefmt.js'
import { PLAYER_HOME } from '../src/world/playerhome.js'
import { MAPS } from '../src/world/scale.js'
import { fillWoods } from './worldmap/woods.js'
import { decodePNG, encodePNG } from './worldmap/png.js'

const ROOT = join(import.meta.dir, '..'), MAIN = join(ROOT, 'public', 'map', 'main')
const HOME_VIEW = 100
const read = (...f) => JSON.parse(readFileSync(join(...f), 'utf8'))

export function rewood(dir = MAIN) {
  const tiles = join(ROOT, 'scripts', 'osm-tiles', 'main'), world = join(ROOT, 'src', 'world')
  const T = readdirSync(tiles).filter(f => /^t_.*\.json$/.test(f)).sort().map(f => decodeTile(read(tiles, f)))
  // (the houses the board has, and the new Borgå's: citydraft.js)
  const plans = ['cityplan.json', 'southplan.json'].map(f => read(world, f)), edits = read(world, 'cityedits.json').main.houses
  const houses = [
    ...[...read(dir, 'houses.json'), ...plans.flatMap(p => p.houses)].map(h => ({ x: h[1], z: h[2], r: Math.hypot(h[3], h[4]) / 2 })),
    ...plans.flatMap(p => p.biz).map(b => ({ x: b.x, z: b.z, r: Math.hypot(b.w, b.d) / 2 })),
    ...edits.filter(e => e.to || e.add).map(e => { const [x, z] = e.to ?? e.at; return { x, z, r: 5 } }),
  ]
  // (the game's own places, each with the room it takes)
  const { game, rooms, sites } = read(dir, 'places.json')
  const places = Object.entries({ ...game, ...sites }).flatMap(([k, p]) => rooms[k] > 0 ? (Array.isArray(p[0]) ? p : [p]).map(q => [q[0], q[1], rooms[k]]) : [])
  // (and the open land round the player's house, that its windows and garden look out over: home/homevista.js)
  places.push([PLAYER_HOME.house.x, PLAYER_HOME.house.z, HOME_VIEW])
  const G = read(dir, 'meta.json').ground, pic = decodePNG(readFileSync(join(dir, G.file))), idx = new Uint8Array(pic.w * pic.h)
  for (let k = 0; k < idx.length; k++) idx[k] = pic.px[k * 4]
  const grown = fillWoods(MAPS.main, { w: pic.w, h: pic.h, idx }, T, { N: read(dir, 'roads.json'), houses, places })
  for (let k = 0; k < idx.length; k++) pic.px[k * 4] = idx[k]
  writeFileSync(join(dir, G.file), encodePNG(pic.px, pic.w, pic.h))
  console.log(`woods: ${grown} units² of blank land turned to forest`)
  return grown
}

if (import.meta.main) rewood()
