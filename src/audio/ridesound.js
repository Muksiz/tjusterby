// Näste's van, bicycle and truck out on the map: the horn, the bell, the truck's air brake and the bicycle's freewheel, the
// refinery's own (oilfx.js), so that they sound the same in both places. Loaded by tycoon/main.js when the player drives one;
// the van's and the truck's diesel is vansound.js.
import { createOilFx } from './oilfx.js'
import { buildPinkNoise, buildWaves } from './oilsound.js'

export const HORNS = { van: 'vanHorn', truck: 'truckHorn', bike: 'bell' }

// audio(): the effects' bus while sound can play, or null (sound.js engineAudio)
export function createRideSound(audio) {
  let fx = null, wasBraking = false, x = 0, z = 0, mine = null, honks = 0
  const play = name => {
    const bus = audio()
    if (!bus) return
    fx ??= createOilFx({ ctx: bus.ctx, sfxOut: bus.out, noiseBuf: bus.noise, pinkBuf: buildPinkNoise(bus.ctx), brownBuf: bus.brown, waves: buildWaves(bus.ctx) })
    fx.play(name)
  }
  return {
    // every frame; car: the one driven (walk.js createCar), or null
    update(car) {
      if (car !== mine) { mine = car; if (car) { honks = car.box.honks; x = car.x; z = car.z; wasBraking = car.braking } }
      if (!car) return
      if (car.box.honks !== honks) { honks = car.box.honks; play(HORNS[car.kind]) }
      // (its brakes let their air out as they are let go of, when it has nearly stopped)
      if (car.kind === 'truck') { if (wasBraking && !car.braking && Math.abs(car.v) < 1.9) play('airBrake'); wasBraking = car.braking }
      if (car.kind === 'bike' && !(car.throttle > 0) && Math.abs(car.v) > .6 && Math.hypot(car.x - x, car.z - z) > .18) { x = car.x; z = car.z; play('freewheel') }
    },
  }
}
