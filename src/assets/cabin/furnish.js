// Who furnishes the cabin, in turn: [what the loading screen says, builder(B)]
import { furnishKitchen } from './kok.js'
import { furnishBath, furnishBedroom, furnishHall, furnishNursery, furnishStudy, furnishVeranda } from './rooms.js'
import { furnishStuga } from './stuga.js'
import { furnishAttic, furnishLoft } from './upstairs.js'
import { buildSauna, buildShore, buildYard } from './yard.js'

export const FURNISH = [
  ['Tänder brasan i storstugan…', furnishStuga],
  ['Fyller skafferiet…', furnishKitchen],
  ['Hänger upp ytterkläderna…', furnishHall],
  ['Ställer böckerna i ordning…', furnishStudy],
  ['Bäddar sängarna…', furnishBedroom],
  ['Tappar upp ett bad…', furnishBath],
  ['Plockar fram leksakerna…', furnishNursery],
  ['Vattnar pelargonerna…', furnishVeranda],
  ['Trampar symaskinen…', furnishLoft],
  ['Letar på vinden…', furnishAttic],
  ['Eldar i bastun…', buildSauna],
  ['Hugger ved…', buildYard],
  ['Lägger ut båten…', buildShore],
]
