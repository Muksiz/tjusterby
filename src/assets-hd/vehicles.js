// The single vehicles that have a high-detail model, by their old group's `userData.hdKind`: each builds, once, the parts the old
// vehicle is made of, each a Map(material → geometry) in that part's own frame, as the old part is (nose towards +x, wheels on
// y = 0): `root` for the vehicle itself, `trailer` for the group in its `userData.trailer` (the tank, drawn about the kingpin)
// and `bed` for the one in `userData.bed` (the tipper, drawn about its hinge). manager.js `twinVehicle` puts each in its old
// part's group, so it moves, tips and swings with it. Material M.carPaint is the part that takes the vehicle's own paint
// (`userData.hdPaint`: the old model's paint mesh, whose colour it follows).
import { hdBus } from './bus.js'
import { tankerCab, tankerTrailer } from './lorry.js'
import { dumperChassis, dumperBed } from './dumper.js'

const pair = (M, { paint, rest }) => new Map([[M.carPaint, paint], [M.carRest, rest]].filter(([, g]) => g?.attributes.position.count))

export const VEHICLES = {
  buss: M => ({ root: hdBus(M) }),
  dragbil: M => ({ root: pair(M, tankerCab(M)) }),
  lastbil: M => ({ root: pair(M, tankerCab(M)), trailer: pair(M, tankerTrailer(M)) }),
  dumper: (M, jokerit = false) => ({ root: pair(M, dumperChassis(M, jokerit)), bed: pair(M, dumperBed(M, jokerit)) }),
}
