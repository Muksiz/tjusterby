// The simplified map as a board on a table, as the old one is (world/terrain.js): its sides, the wooden frame with its
// brass plaque (world/frame.js) and the table round it, for the tabletop's things to lie on (world/tabletop.js).
import * as THREE from 'three'
import { BOARD } from '../world/geo.js'
import { buildFrame, buildSides } from '../world/frame.js'
import { K } from './frame.js'
import { OLD } from '../map/frame.js'

// the plinth's top (the board's sides go down to it) and the table, as on the old board
export const TOP = -24, TABLE_Y = TOP - 15
// the plaque's scale: the old board's 1:35 000, this map drawn OLD / K times bigger
export const SCALE = Math.round(35000 * K / OLD / 1000) * 1000
export const PLAQUE = {
  main: ['TJUSTERBY TYCOON', `Skala 1:${SCALE.toLocaleString('sv-SE')}`],
  lovisa: ['LOVISA · LOVIISA', `Skala 1:${SCALE.toLocaleString('sv-SE')}`],
}

// height(x, z): the ground as drawn; id: the board ('main' or 'lovisa'), for its plaque
export function buildTable(scene, height, id = 'main') {
  buildSides(scene, height, TOP)
  buildFrame(scene, TOP, PLAQUE[id] ?? PLAQUE.main)
  const w = BOARD.x1 - BOARD.x0, d = BOARD.z1 - BOARD.z0
  const table = new THREE.Mesh(new THREE.CircleGeometry(Math.hypot(w, d) * 2.5, 96), new THREE.MeshStandardMaterial({ color: 0x173d2f, roughness: 1 }))
  table.rotation.x = -Math.PI / 2
  table.position.set(BOARD.x0 + w / 2, TABLE_Y, BOARD.z0 + d / 2)
  table.receiveShadow = true
  scene.add(table)
  return { table, top: TOP, tableY: TABLE_Y }
}
