// What stands on the map for each of the Tycoon menu's upgrades that isn't a building itself (src/tycoon/game.js PROJECTS: a
// hay press, a coffee cart, a sauna): one small place each, by its project's id, put down by the player
// (src/world/placedthings.js). They are modelled in upgrades/, with what they share in upgrades/yardkit.js. Each stands on
// y = 0 on ground of its own, its front to +z, within its size in src/tycoon/placed.js KINDS.
import { ensilage, kiosk, press, turbo } from './upgrades/farm.js'
import { boardroom, golf, hayAI, sauna, villa } from './upgrades/googol.js'
import { diesel, kross, plog, verkstad } from './upgrades/haulage.js'
import { campaign, coffee, envelopes, nightBus, passes, taxiStand } from './upgrades/town.js'

const MAKE = {
  p_press: press, p_turbo: turbo, p_kuvert: envelopes, p_diesel: diesel, p_verkstad: verkstad, p_ensilage: ensilage, p_kross: kross, p_plog: plog,
  p_kaffe: coffee, p_nattbuss: nightBus, p_ville: taxiStand, p_arskort: passes, p_kiosk: kiosk, p_klickai: hayAI, p_marbella: golf,
  p_styrelse: boardroom, p_lobby: villa, p_bastu: sauna, p_val: campaign,
}
export const UPGRADES = Object.keys(MAKE)
export const upgrade = id => MAKE[id]()
