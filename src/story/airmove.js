// How a body moves with real momentum, after Counter-Strike's bunnyhopping and surfing (parkour.js). The ground brakes, the air
// doesn't. In the air a push sideways only counts up to LIFT along the way it is given, however fast one goes: turning with
// the mouse towards the side one holds keeps that way square to the speed, and so adds to it. Metres and seconds; yaw as
// in the rest of the game: 0 looks along -z, more turns left. No DOM, no three.js.
export const MOVE = {
  run: 6.4, accel: 10, friction: 4.2, stop: 2, // on a tile
  gravity: 20.3, jump: 7.65, // 1.44 m up, 0.75 s in the air
  lift: .76, push: 60, // the strafe
  steer: 2.1, // forward alone in the air turns the way one goes towards where one looks (rad/s), and gains nothing
  brake: 7, // back in the air
}
const { hypot, sin, cos, min, max, atan2, PI } = Math

// v: { x, z }, changed in place
export function onGround(v, yaw, f, s, dt) {
  const speed = hypot(v.x, v.z)
  if (speed) { const k = max(0, speed - max(speed, MOVE.stop) * MOVE.friction * dt) / speed; v.x *= k; v.z *= k }
  const len = hypot(f, s)
  if (!len) return
  const c = cos(yaw), b = sin(yaw), wx = (s * c - f * b) / len, wz = (-f * c - s * b) / len
  const add = min(MOVE.run - (v.x * wx + v.z * wz), MOVE.accel * MOVE.run * dt)
  if (add > 0) { v.x += wx * add; v.z += wz * add }
}
// ramp: on a ramp's face only the strafe counts
export function inAir(v, yaw, f, s, dt, ramp = false) {
  if (s) {
    const k = s > 0 ? 1 : -1, wx = k * cos(yaw), wz = -k * sin(yaw)
    const add = min(MOVE.lift - (v.x * wx + v.z * wz), MOVE.push * MOVE.run * dt)
    if (add > 0) { v.x += wx * add; v.z += wz * add }
    return
  }
  const speed = hypot(v.x, v.z)
  if (ramp) return
  if (f < 0 && speed) { const k = max(0, speed - MOVE.brake * dt) / speed; v.x *= k; v.z *= k }
  else if (f > 0) {
    if (speed < 2) { v.x -= sin(yaw) * 8 * dt; v.z -= cos(yaw) * 8 * dt; return }
    const way = atan2(-v.x, -v.z); let d = (yaw - way) % (2 * PI)
    if (d > PI) d -= 2 * PI; else if (d < -PI) d += 2 * PI
    // (looking back is not steering)
    if (Math.abs(d) > 2) return
    const to = way + max(-MOVE.steer * dt, min(MOVE.steer * dt, d))
    v.x = -sin(to) * speed; v.z = -cos(to) * speed
  }
}
// what of the speed runs into a surface is taken away, the rest goes on along it. v: { x, y, z }, n its normal
export function along(v, nx, ny, nz) {
  const into = v.x * nx + v.y * ny + v.z * nz
  if (into >= 0) return
  v.x -= nx * into; v.y -= ny * into; v.z -= nz * into
}
