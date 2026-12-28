// The map and the 3D view share tap, drag and pinch gestures. A browser
// may reuse a pointer id immediately, even before the last click has fired.
export function viewGestures(look, lost) {
  const fingers = new Map(), timers = new Map()

  function stopTimer(id) {
    if (!timers.has(id)) return
    clearTimeout(timers.get(id))
    timers.delete(id)
  }
  function later(id, delay, action) {
    stopTimer(id)
    const timer = setTimeout(() => {
      if (timers.get(id) !== timer) return
      timers.delete(id)
      action()
    }, delay)
    timers.set(id, timer)
  }
  function forget({ pointerId }) {
    stopTimer(pointerId)
    return fingers.delete(pointerId)
  }
  function cancel(e) {
    if (forget(e)) lost?.(e)
  }
  // Another element can take pending capture before the first move.
  // In that case the original layer never gets lostpointercapture.
  function checkCapture() {
    for (const [pointerId, f] of fingers) {
      if (f.capture && !f.capture.hasPointerCapture(pointerId)) cancel({ pointerId })
    }
  }
  function reset() {
    for (const timer of timers.values()) clearTimeout(timer)
    timers.clear()
    fingers.clear()
  }

  function down(e, { searching, pin, focus, points, spark, viewTouch, draw, hold, middle, capture } = {}) {
    cancel(e)
    checkCapture()
    const { pointerId, clientX: x, clientY: y } = e
    const pan = !middle && (e.button !== 0 || e.shiftKey)
    const f = { x, y, startX: x, startY: y, pan, tap: !searching && !pan, middle, pin, focus, points, spark, viewTouch }
    if (capture?.hasPointerCapture(pointerId)) f.capture = capture
    fingers.set(pointerId, f)
    if (fingers.size > 1) {
      for (const [id, finger] of fingers) {
        finger.tap = finger.swiping = false
        stopTimer(id)
      }
    } else if (hold && f.tap) {
      later(pointerId, draw ? 150 : 340, () => {
        checkCapture()
        if (!fingers.has(pointerId)) return
        f.spark = true
        hold(pointerId)
      })
    }
    return fingers.size > 1
  }

  const moved = (f, e) => Math.hypot(e.clientX - f.startX, e.clientY - f.startY) > 5
  function drag(e, onMap, sketch) {
    checkCapture()
    const f = fingers.get(e.pointerId)
    if (!f) return
    if (f.viewTouch && fingers.size === 1) {
      look(f, e)
      if (!f.tap) stopTimer(e.pointerId)
      return
    }
    if (f.tap && moved(f, e)) {
      f.tap = false
      stopTimer(e.pointerId)
    }
    const { x, y } = f
    const drawing = sketch && sketch(e)
    // On a map, keep small motions until the drag exceeds the tap radius.
    if (onMap && f.tap && !drawing) return
    f.x = e.clientX
    f.y = e.clientY
    if (drawing || f.viewTouch && fingers.size > 2) return
    const change = { dx: f.x - x, dy: f.y - y, two: fingers.size === 2, pan: f.pan }
    if (change.two) {
      const [a, b] = fingers.values(), other = a === f ? b : a
      const before = Math.hypot(x - other.x, y - other.y)
      if (before) {
        // With just one finger moving, zoom around the previous midpoint.
        change.factor = Math.hypot(f.x - other.x, f.y - other.y) / before
        change.cx = (x + other.x) / 2
        change.cy = (y + other.y) / 2
      }
    }
    return change
  }
  function up(e) {
    checkCapture()
    const f = fingers.get(e.pointerId)
    if (!f) return
    // The release may be the only sample of a quick swipe.
    if (f.viewTouch && fingers.size === 1) look(f, e)
    forget(e)
    if (f.tap && (f.viewTouch || !moved(f, e))) return f
  }
  // Give the browser time to accept pointer lock before a click points.
  function pointLater({ pointerId, clientX: x, clientY: y }, point) {
    later(pointerId, 250, () => point({ x, y }))
  }
  return { down, drag, up, cancel, checkCapture, reset, pointLater, get active() { return fingers.size > 0 } }
}
