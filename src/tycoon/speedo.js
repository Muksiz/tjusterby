// What the words at the bottom right say of the car while driving (main.js, map.html #speed). Only for whoever sees the
// car from outside: from inside it is all on the dashboard (assets/vehicles/cockpit.js). Nothing of the damage, which
// shows on the car, nor of the turbo; whether the gears are changed by hand is in the gear's letter. No DOM (tests/speedo.test.js).

import { drivetrain } from '../world/m5drive.js'

// kmh: the speed, or null when nobody drives; box: the car's drivetrain (world/m5drive.js); inside: seen by its driver.
// Returns { speed, gear, systems }, or null for nothing at all
export function speedo(kmh, box, inside) {
  if (kmh == null || !box || inside) return null
  // (Näste's van and truck: their gears change by themselves, and they have nothing else to tell of)
  if (drivetrain(box.spec).plain) return { speed: String(Math.round(Math.abs(kmh))), gear: box.gear < 0 ? 'R' : kmh < 1 ? 'N' : String(box.gear), systems: '' }
  const gear = box.launch ? 'Startklar' : box.gear < 0 ? 'R' : (box.manual ? 'M' : 'D') + box.gear
  return {
    speed: String(Math.round(Math.abs(kmh))),
    gear: box.manual ? `${gear} · ${Math.round(box.rpm / 100) * 100} varv/min` : gear,
    systems: `${!box.manual && box.cruise > 0 ? `Farthållare ${box.cruise} · ` : ''}${drivetrain(box.spec).esp === false ? 'Fyrhjulsdrift' : `${box.spec === 'supra' ? 'VSC' : box.spec === 'passat' ? 'ESC' : box.spec === 's1000rr' ? 'DTC' : 'DSC'} ${box.dsc ? 'av' : 'på'}`}`,
  }
}
