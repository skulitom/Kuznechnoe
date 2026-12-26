// Keep a similar horizontal angle on desktop and ultrawide monitors.
// A fixed 73° vertical lens made a wide desktop show over 110° across.
export function walkLens(width, height, across = 96) {
  const vertical = (2 * Math.atan((Math.tan((across * Math.PI) / 360) * height) / width) * 180) / Math.PI
  return Math.min(across > 96 ? 90 : 73, Math.max(44, vertical))
}

// A link can open on a lens of its own. The first steps widen it to the usual one, because only
// binoculars bring things closer after that. Two fingers on a touchscreen do too, and what they
// have chosen stays.
export function widen(view, dt, steps, still = false) {
  if (view.autoLens || view.binoculars || view.pinched) return view.widens = false
  if (steps) view.widens = true
  if (!view.widens) return false
  const rest = view.walkLens - view.fov
  view.autoLens = still || Math.abs(rest) < .05
  view.fov = view.autoLens ? view.walkLens : view.fov + rest * Math.min(1, 4 * dt)
  return true
}

// Prefer relative device motion, so desktop acceleration and cursor
// recentering don't affect the view. Some browsers only offer normal lock.
export async function captureMouse(canvas) {
  try {
    await canvas.requestPointerLock({ unadjustedMovement: true })
  } catch (error) {
    if (error.name !== 'NotSupportedError' && error.name !== 'TypeError') throw error
    await canvas.requestPointerLock()
  }
}

// A single stray pointer-lock delta can turn the view by a quarter turn.
// Apply ordinary motion immediately. An unusually large sample needs a
// neighbouring sample of comparable size in roughly the same direction.
export function mouseLook(view, taste = { look: 1 }) {
  let lastX, lastY, lastSize, lastTime, pending
  function reset() {
    lastX = lastY = lastSize = 0
    lastTime = -Infinity
    pending = false
  }
  reset()

  function turn(dx, dy) {
    const sensitivity = 0.0023 * taste.look * Math.min(1, (view.fov ?? 73) / (view.walkLens ?? 73))
    view.yaw -= dx * sensitivity
    view.pitch = Math.max(-1.5, Math.min(1.5, view.pitch + (taste.invert ? -dy : dy) * sensitivity))
  }

  function sample({ movementX: dx, movementY: dy, timeStamp: time }) {
    const size = Math.hypot(dx, dy)
    if (!Number.isFinite(size) || size > 240) {
      reset()
      return false
    }
    if (!size) return false
    const continuous =
      time >= lastTime &&
      time - lastTime <= 40 &&
      Math.min(size, lastSize) * 2.5 >= Math.max(size, lastSize) &&
      dx * lastX + dy * lastY > 0.8 * size * lastSize
    if (pending && continuous) turn(lastX, lastY)
    pending = size > 48 && !continuous
    lastX = dx
    lastY = dy
    lastSize = size
    lastTime = time
    if (pending) return false
    turn(dx, dy)
    return true
  }

  function move(event) {
    if (event.pointerType && event.pointerType !== 'mouse') return false
    // A busy frame can group a whole swipe into one large event. Judge
    // the underlying device samples instead of dropping the entire swipe.
    const samples = event.getCoalescedEvents?.()
    if (!samples?.length) return sample(event)
    let changed = false
    for (const point of samples) if (sample(point)) changed = true
    return changed
  }
  return { move, reset }
}
