// One finger or the left mouse button owns a drag. If another element
// takes capture before the first move, we may never get lostpointercapture.
// Return the move handler from begin, or { move, up, cancel } when releasing
// and abandoning the drag have different effects.
export function pointerDrag(surface, begin) {
  let active
  function cancel() {
    const previous = active
    active = null
    previous?.cancel?.()
  }
  function current() {
    if (active && !surface.hasPointerCapture(active.id)) cancel()
    return active
  }
  surface.addEventListener('pointerdown', e => {
    if (e.button) return
    if (active?.id === e.pointerId) cancel()
    if (current()) return
    const handlers = begin(e)
    if (!handlers) return
    surface.setPointerCapture(e.pointerId)
    active = typeof handlers === 'function' ? { id: e.pointerId, move: handlers } : { id: e.pointerId, ...handlers }
  })
  surface.addEventListener('pointermove', e => {
    if (current()?.id !== e.pointerId) return
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) return cancel()
    active.move(e)
  })
  surface.addEventListener('pointerup', e => {
    if (current()?.id !== e.pointerId) return
    const finished = active
    active = null
    finished.up?.(e)
  })
  for (const type of ['pointercancel', 'lostpointercapture'])
    surface.addEventListener(type, e => { if (active?.id === e.pointerId) cancel() })
  return { cancel, get active() { return !!current() } }
}
