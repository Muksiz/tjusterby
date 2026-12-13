// Every vehicle kind's builder by name, each at its own size (world/vehicles.js sizes them for the board). Not the
// rubbish truck (rubbishTruck.js): only Lovisa has it, and lovisa.js adds it when that board is built.
import { traktor } from './tractor.js'
import { lastbil, dragbil } from './tanker.js'
import { dumper } from './dumpTruck.js'
import { lavett } from './lavett.js'
import { excavator as digger } from './excavator.js'
import { buss } from './bus.js'
import { tagCar } from './train.js'
import { freight } from './freight.js'
import { ville } from './ville.js'

export const MODELS = { traktor, lastbil, dumper, dragbil, lavett, digger, buss, tagCar, freight, ville }
