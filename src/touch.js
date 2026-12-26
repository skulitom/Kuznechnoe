// Distances are fractions of the ring, including along a diagonal. Leave a
// little room for a resting thumb and a broad band for a steady walking pace.
export function touchStick(x, y, rim, running, from = 1) {
  const distance = Math.hypot(x, y), reach = distance / rim
  if (reach <= .14) return { move: [0, 0], runs: false, reach }
  const scale = Math.min(1, (reach - .14) / .5) / distance
  // Landing just outside the ring is still a walk. Run by pushing a little farther.
  const runs = reach > (running ? .95 : Math.max(1, from) + .15)
  return { move: [x * scale, y * scale], runs, reach }
}

// A finger can start looking again after a pinch, but can no longer tap.
// Ignore the initial wobble once, then keep even the smallest corrections.
export function touchLook(finger, event, view, tuning, width, height) {
  let dx = event.clientX - finger.x, dy = event.clientY - finger.y
  if (!dx && !dy) return false
  if (!finger.swiping) {
    const distance = Math.hypot(dx, dy)
    if (distance <= 6) return false
    finger.tap = false
    finger.swiping = true
    dx *= 1 - 6 / distance
    dy *= 1 - 6 / distance
  }
  finger.x = event.clientX
  finger.y = event.clientY
  // A thumb moves the same distance when the phone turns sideways. Ease
  // vertical motion so a sideways sweep can follow the horizon.
  const span = Math.max(340, Math.min(width, height, 600))
  const speed = 1.7 / span * tuning.look * Math.min(1, view.fov / view.walkLens)
  const turn = tuning.swipe ? -speed : speed
  view.yaw += dx * turn
  view.pitch = Math.max(-1.5, Math.min(1.5, view.pitch + dy * turn * (tuning.invert ? .75 : -.75)))
  return true
}
