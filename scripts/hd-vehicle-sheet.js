// bun scripts/hd-vehicle-sheet.js — local-frame parts and two assembled examples with the original lamps.
// OBJExporter writes sRGB vertex colours. Select vertex colour display in the viewer.
import { mkdirSync, writeFileSync } from 'node:fs'
import { Color, Group, Mesh } from 'three'
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js'
import { tankerCab, tankerTrailer } from '../src/assets-hd/lorry.js'
import { dumperChassis, dumperBed } from '../src/assets-hd/dumper.js'
import * as cab from '../src/assets/vehicles/tanker-cab.js'
import * as trailer from '../src/assets/vehicles/tanker-cab-trailer.js'
import * as truck from '../src/assets/vehicles/dumper-ifk.js'
import { rest as barrel } from '../src/assets/vehicles/dumper-ifk-barrel.js'
import { rest as rod } from '../src/assets/vehicles/dumper-ifk-rod.js'
import { splitReverse } from '../src/assets/vehicles/parts.js'

const dir = new URL('../out/hd-vehicles/', import.meta.url)
mkdirSync(dir, { recursive: true })
const exporter = new OBJExporter()
function save(name, group) {
  group.updateMatrixWorld()
  writeFileSync(new URL(name + '.obj', dir), exporter.parse(group))
}
function add(group, name, geometry, tint) {
  if (!geometry) return
  const mesh = new Mesh(geometry)
  mesh.name = name
  if (tint) {
    const c = new Color(tint), attr = geometry.attributes.color
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c.r, c.g, c.b)
  }
  group.add(mesh)
}
function part(build, colour) {
  const group = new Group(), { paint, rest } = build({ carPaint: {}, carRest: {} })
  add(group, build.name + '-paint', paint, colour)
  add(group, build.name + '-rest', rest)
  save(build.name, group)
  console.log(build.name, (paint.index.count + rest.index.count) / 3, 'triangles')
  return group
}
function lamps(group, old, name) {
  for (const key of ['front', 'rear', 'blink', 'drl']) add(group, name + '-' + key, old[key])
  add(group, name + '-reverse', splitReverse(old.rest).rev)
}

const tractor = part(tankerCab, 0x3b55a3), tank = part(tankerTrailer, 0x3b55a3)
tank.position.x = cab.HINGE[0]
tractor.add(tank)
lamps(tractor, cab, 'cab')
lamps(tractor, trailer, 'trailer')
save('tanker', tractor)

const chassis = part(dumperChassis, 0x2a66b8), bed = part(dumperBed, 0x2a66b8)
bed.position.set(...truck.HINGE)
chassis.add(bed)
lamps(chassis, truck, 'truck')
add(chassis, 'barrel', barrel)
add(chassis, 'rod', rod)
save('dumper', chassis)
