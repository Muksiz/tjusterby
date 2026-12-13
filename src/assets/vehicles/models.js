// Every vehicle kind's builder by name, each at its own size (world/vehicles.js sizes them for the board).
import { traktor } from './tractor.js'
import { lastbil, dragbil } from './tanker.js'
import { dumper } from './dumpTruck.js'
import { lavett } from './lavett.js'
import { digger } from './digger.js'
import { sopbil } from './rubbishTruck.js'
import { buss } from './bus.js'
import { tagCar } from './train.js'
import { freight } from './freight.js'
import { ville } from './ville.js'

export const MODELS = { traktor, lastbil, dumper, dragbil, lavett, digger, sopbil, buss, tagCar, freight, ville }
