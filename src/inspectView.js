// Angles are in radians. Pan is measured in fractions of the window, so a
// resize won't lose the spot on the label the player was looking at.
export function inspectionView() {
  const state = {}
  const clamp = (x, limit) => limit ? Math.max(-limit, Math.min(x, limit)) : 0
  function reset() {
    Object.assign(state, { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0, lit: false })
  }
  reset()
  function turn(x, y) {
    state.yaw = (state.yaw + x) % (2 * Math.PI)
    state.pitch = (state.pitch + y) % (2 * Math.PI)
  }
  function zoom(factor, x = 0, y = 0, dx = 0, dy = 0) {
    const scale = Math.max(1, Math.min(6, state.zoom * factor))
    const ratio = scale / state.zoom, limit = (scale - 1) / 2
    state.panX = clamp(x + (state.panX - x) * ratio + dx, limit)
    state.panY = clamp(y + (state.panY - y) * ratio + dy, limit)
    state.zoom = scale
  }
  function key(k) {
    const step = Math.PI / 12
    switch (k) {
      case 'l': state.lit = !state.lit; break
      case 'arrowleft': turn(-step, 0); break
      case 'arrowright': turn(step, 0); break
      case 'arrowup': turn(0, -step); break
      case 'arrowdown': turn(0, step); break
      case '+': case '=': zoom(1.25); break
      case '-': case '_': zoom(1 / 1.25); break
      case 'home': case '0': reset(); break
      default: return false
    }
    return true
  }
  return { state, turn, zoom, key }
}

// Give the open inspection first refusal. Back follows the same stack as
// Escape. While the folder is open its rows own the directional buttons.
export function inspectPad(active, button, direction) {
  if (!active) return false
  if (button === 'b') return active.key('escape')
  if (button === 'menu' || button === 'y') {
    active.box.close()
    return true
  }
  if (active.pages?.browsing) return false
  if (button === 'lb' || button === 'rb') return active.key(button === 'lb' ? 'pageup' : 'pagedown')
  if (!active.pages) return false
  if (direction && active.pages.aligning) return active.key('arrow' + button)
  if (button === 'x') {
    active.key('l')
    // A can lay down the other sheet without searching the row of controls.
    active.panel.querySelector('[data-paper-compare]:not([hidden])')?.focus({ preventScroll: true })
    return true
  }
  return false
}

export function inspectGestures(surface, view, redraw, paper = false, slide) {
  const points = new Map()
  const distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  let touch, start, tap, pinching
  function zoomAt(e, factor) {
    const rect = surface.getBoundingClientRect()
    view.zoom(factor, (e.clientX - rect.left) / rect.width - .5, (e.clientY - rect.top) / rect.height - .5)
    redraw()
  }
  const magnify = e => zoomAt(e, view.state.zoom > 1 ? 1 / view.state.zoom : 2)
  // Capture can change hands before the first move, without a loss event.
  // A missed release must not turn the next drag into a two-finger pinch.
  function checkCapture() {
    for (const point of points.values()) if (!surface.hasPointerCapture(point.pointerId)) release(point)
  }
  surface.oncontextmenu = e => e.preventDefault()
  surface.onpointerdown = e => {
    release(e)
    checkCapture()
    if (![0, 2].includes(e.button) || points.size >= 2) return
    touch = paper && e.pointerType === 'touch'
    start = touch && !points.size ? e : null
    if (!start) tap = null
    surface.setPointerCapture(e.pointerId)
    points.set(e.pointerId, e)
    pinching = paper && points.size === 2
    surface.style.cursor = 'grabbing'
  }
  function release(e) {
    if (!points.delete(e.pointerId)) return
    if (start) start = tap = null
    if (!points.size) surface.style.cursor = ''
  }
  surface.onlostpointercapture = surface.onpointercancel = release
  surface.onpointerup = e => {
    checkCapture()
    if (start && e.pointerId === start.pointerId && e.timeStamp - start.timeStamp < 350 && distance(e, start) < 7) {
      start = null
      if (tap && e.timeStamp - tap.timeStamp < 350 && distance(e, tap) < 24) {
        tap = null
        magnify(e)
      } else tap = e
    }
    release(e)
  }
  surface.onpointermove = e => {
    checkCapture()
    const last = points.get(e.pointerId)
    if (!last) return
    if (start && distance(e, start) < 7) return
    start = tap = null
    const { width, height, left, top } = surface.getBoundingClientRect()
    const x = e.clientX - last.clientX, y = e.clientY - last.clientY
    // Until the next touch starts, a finger left after a pinch can pan
    // the pair but cannot slide the tracing or turn the page.
    const pan = pinching || e.buttons & 2 || e.shiftKey
    if (points.size === 2) {
      const other = [...points.values()].find(p => p !== last)
      view.zoom(distance(e, other) / Math.max(1, distance(last, other)),
        ((last.clientX + other.clientX) / 2 - left) / width - .5,
        ((last.clientY + other.clientY) / 2 - top) / height - .5, x / (2 * width), y / (2 * height))
    } else if (!pan && slide?.(x, y)) {
      // The loose sheet took the drag. A pinch still moves the whole pair.
      points.set(e.pointerId, e)
      return
    } else if (pan || paper && view.state.zoom > 1) view.zoom(1, 0, 0, x / width, y / height)
    else {
      const scale = Math.PI / Math.min(width, height)
      view.turn(x * scale, y * scale)
    }
    points.set(e.pointerId, e)
    redraw()
  }
  surface.onwheel = e => {
    e.preventDefault()
    const delta = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 120 : 1)
    zoomAt(e, Math.exp(-Math.max(-400, Math.min(400, delta)) / 510))
  }
  surface.ondblclick = e => {
    if (touch) return // Some browsers also synthesize a double click after two taps.
    if (paper) return magnify(e)
    view.key('home')
    redraw()
  }
}
