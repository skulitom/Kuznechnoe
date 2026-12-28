// One finger or the left mouse button owns a drag. If another element
// takes capture before the first move, we may never get lostpointercapture.
export function pointerDrag(surface, begin) {
  let active
  surface.addEventListener('pointerdown', e => {
    if (e.button || active && surface.hasPointerCapture(active.id)) return
    active = null
    const move = begin(e)
    if (!move) return
    surface.setPointerCapture(e.pointerId)
    active = { id: e.pointerId, move }
  })
  surface.addEventListener('pointermove', e => {
    if (active?.id !== e.pointerId) return
    if (!surface.hasPointerCapture(active.id) || e.pointerType === 'mouse' && !(e.buttons & 1)) {
      active = null
      return
    }
    active.move(e)
  })
  function stop(e) {
    if (active?.id === e.pointerId) active = null
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) surface.addEventListener(type, stop)
}
