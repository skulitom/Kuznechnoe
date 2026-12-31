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

// Some browsers take Esc themselves, leaving only a pointerlockchange.
// Remember which releases came from the game (a map, phone or other panel)
// even if that panel has already closed by the time the event arrives.
export function walkCursor(canvas, page = document) {
  let phase = 'free', suspended = false
  function release() {
    // Lock changes arrive asynchronously. Ask once, including when a
    // request is on its way and the new panel has already opened.
    if (phase === 'taking') phase = 'cancel'
    if (phase === 'cancel' || phase === 'leaving') return true
    if (page.pointerLockElement !== canvas) return false
    phase = 'leaving'
    page.exitPointerLock()
    return true
  }
  return {
    request() {
      // M may have brought us back before the map's release completed.
      if (phase === 'leaving') suspended = true
      if (phase === 'cancel') phase = 'taking'
      if (phase !== 'free' || page.pointerLockElement === canvas) return false
      phase = 'taking'
      return true
    },
    denied() {
      if (phase === 'taking' || phase === 'cancel') phase = 'free'
    },
    release() {
      suspended = false
      return release()
    },
    suspend() {
      if (release()) suspended = true
    },
    resume(allowed) {
      if (!allowed) suspended = false
      if (!suspended || page.pointerLockElement === canvas) return false
      suspended = false
      // Shift+Tab from the first button can leave hasFocus() false even
      // while the walk is receiving the Tab that put the bag away.
      return !page.pointerLockElement && !page.hidden
    },
    changed() {
      if (page.pointerLockElement === canvas) {
        const cancelled = phase === 'cancel'
        if (phase !== 'leaving') phase = 'held'
        if (cancelled) release()
        return false
      }
      const lost = phase === 'held' && !page.pointerLockElement
      if (lost) suspended = false
      phase = 'free'
      return lost && !page.hidden && page.hasFocus()
    },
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

  function turn(dx, dy, sensitivity = 0.0023 * taste.look * Math.min(1, (view.fov ?? 73) / (view.walkLens ?? 73))) {
    view.yaw -= dx * sensitivity
    view.pitch = Math.max(-1.5, Math.min(1.5, view.pitch + (taste.invert ? -dy : dy) * sensitivity))
  }

  // With a free cursor the player drags the scenery unless swipe is on.
  // Keep the same vertical range as a walk link or the captured mouse.
  function drag(dx, dy) {
    turn(dx, dy, (taste.swipe ? .0048 : -.0048) * taste.look)
  }

  function sample({ movementX: dx, movementY: dy, timeStamp: time }, single = false) {
    const size = Math.hypot(dx, dy)
    if (!Number.isFinite(size) || size > 240) {
      reset()
      return false
    }
    if (!size) return false
    // Some browsers give us one delta per frame. Below 25 fps every sample
    // of a fast swipe could time out before the next. Allow two large moves
    // to confirm each other across a slow frame, never a little correction.
    const gap = time - lastTime
    const continuous =
      gap >= 0 && (gap <= 40 || single && gap < 100 && size > 48 && lastSize > 48) &&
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
    if (!samples || samples.length <= 1) return sample(samples?.[0] ?? event, true)
    let changed = false
    for (const point of samples) if (sample(point)) changed = true
    return changed
  }
  return { move, drag, reset }
}
