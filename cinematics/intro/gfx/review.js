export function recordReach(sample, side, hand, goal) {
  sample[side < 0 ? 'leftMissCm' : 'rightMissCm'] = +(100 * hand.distanceTo(goal)).toFixed(2)
}

export function inspectPose(renderer, plan, car, driver, animate) {
  const target = plan.model === 'car' ? car : driver
  const arms = []
  animate((side, shoulder, elbow, hand, goal) => {
    arms.push([shoulder, elbow, hand, goal])
    recordReach(plan, side, hand, goal)
  })
  function overlay(ctx, x, y, cam) {
    ctx.lineWidth = 2
    for (const arm of arms) {
      const points = arm.map(v => {
        const p = driver.localToWorld(v.clone()).project(cam)
        return [x + (1 + p.x) * plan.width / 2, y + (1 - p.y) * plan.height / 2]
      })
      for (let i = 1; i < points.length; i++) {
        ctx.strokeStyle = i === 3 ? '#ff4242' : '#40ffff'
        ctx.beginPath()
        ctx.moveTo(...points[i - 1])
        ctx.lineTo(...points[i])
        ctx.stroke()
      }
    }
  }
  return { renderer, target, overlay: plan.rig ? overlay : null }
}
