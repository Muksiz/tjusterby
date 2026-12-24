import { PLAYER_HOME } from '../playerhome.js'
import { HOME_LAYOUT } from './homeplan.js'

const HOUSE = PLAYER_HOME.house.a
const noon = [0, .84, .54]
const clear = {}

// The sun's way in the frame of a building turned by `turn` (the player's house, unless said). Keep direct light separate from diffuse skylight under cloud.
export function homeClimate(out, { sun = noon, night = 0, twilight = 0, winterK = 0, spring = 0, autumn = 0,
  weather = clear, snowFall = 0 }, reduce, turn = HOUSE) {
  const c = Math.cos(turn), s = Math.sin(turn)
  out.x = c * sun[0] - s * sun[2]
  out.y = sun[1]
  out.z = s * sun[0] + c * sun[2]
  out.night = night
  out.twilight = twilight
  out.winter = winterK
  out.spring = spring
  out.autumn = autumn
  out.rain = weather.rain ?? 0
  out.snow = weather.snow ?? snowFall
  out.wet = weather.wet ?? 0
  out.mist = weather.mist ?? 0
  out.flash = reduce ? 0 : weather.flash ?? 0
  out.cloud = Math.max(weather.cloud ?? 0, out.snow * .7, out.mist * .75)
  out.mode = weather.mode ?? 'clear'
  out.thunder = weather.thunder ?? 0
  out.direct = (1 - night) * (1 - out.cloud) * (1 - .35 * twilight)
  out.fill = (1 - night) * (1 - .48 * out.cloud) * (1 - .44 * twilight)
  out.lamps = 1 - out.fill
  return out
}

// The garage roof's slopes: E, half its width with the eaves; a, how steep; L, from the eave to the ridge; and its ends
export function garageSlope({ x0, x1, z0, z1, rise } = HOME_LAYOUT.garage) {
  const E = (x1 - x0) / 2 + .475
  return { E, a: Math.atan2(rise, E), L: Math.hypot(E, rise), z0: z0 - .35, z1: z1 + .35 }
}

// The lowest point of each precipitation column. Keep the sky above the glass visible.
export function shelterHeight(x, z) {
  const { house, garage, swing } = HOME_LAYOUT
  if (Math.abs(x) < house.x1 + .5 && Math.abs(z) < house.z1 + .45)
    return house.ridgeY - Math.abs(x) * (house.ridgeY - house.kneeY) / house.x1 + .12
  for (const b of shelters) {
    if (x > b.x0 - .28 && x < b.x1 + .28 && z > b.z0 - .28 && z < b.z1 + .28)
      return b === garage ? garage.h + garage.rise : greenhouseHeight
  }
  if (Math.abs(x - swing.x) < 1.8 && Math.abs(z - swing.z) < 1.5) return 3
  return 0
}

const shelters = [HOME_LAYOUT.garage, HOME_LAYOUT.greenhouse]
const greenhouseHeight = 3.4
