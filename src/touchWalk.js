import { touchStick } from './touch.js'

// Each thumb keeps its own pointer. A view change can end a press before
// the browser delivers lostpointercapture, even after a new walk has begun.
export function touchWalk({ el, modal, keys, s, paddling, grasp, interact, jumpOrStand, windUp, throwIt, cancelThrow }) {
  const stick = el('joystick'), duck = el('duck'), jump = el('jump'), hurl = el('throw')
  const move = [0, 0]
  let stickId, stickBounds, nearest, waiting, duckId, swimId, throwId
  let stay = false, tapped, swam = false

  function steer(e) {
    const b = stickBounds, rim = b.width / 2
    const { move: [x, y], runs, reach } = touchStick(e.clientX - b.x - rim, e.clientY - b.y - b.height / 2, rim, keys.has('stickRun'), nearest)
    nearest = Math.min(nearest, reach)
    if (waiting && (x || y)) return
    waiting = false
    move[0] = x
    move[1] = y
    keys[runs ? 'add' : 'delete']('stickRun')
    stick.classList.toggle('run', runs)
    stick.classList.toggle('moving', !!(x || y))
    const out = rim * (runs ? .86 : .6)
    stick.firstChild.style.transform = 'translate(' + move[0] * out + 'px,' + move[1] * out + 'px)'
  }
  function stopMoving() {
    // Keep capture so the same thumb can come back to centre and move again.
    if (move[0] || move[1]) waiting = true
    move[0] = move[1] = 0
    keys.delete('stickRun')
    stick.classList.remove('run')
    stick.classList.remove('moving')
    stick.firstChild.style.transform = ''
  }
  function centre() {
    stopMoving()
    stickId = undefined
    waiting = false
  }
  stick.onpointerdown = e => {
    if (stickId != null || modal.open || e.button > 0) return
    stickId = e.pointerId
    stickBounds = stick.getBoundingClientRect()
    nearest = Infinity
    stick.setPointerCapture(stickId)
    steer(e)
  }
  stick.onpointermove = e => {
    if (!modal.open && e.pointerId === stickId) steer(e)
  }
  stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = e => {
    if (e.pointerId === stickId) centre()
  }

  // Hold to crouch, or tap to stay low until the next tap.
  const canStay = () => !keys.has('touchCrouch') && !s.climb && !s.hang
  duck.onpointerdown = e => {
    e.preventDefault()
    if (duckId != null) return
    duckId = e.pointerId
    duck.setPointerCapture(duckId)
    tapped = canStay() ? e.timeStamp : -Infinity
    keys.add('touchCrouch')
  }
  duck.onpointerup = e => {
    if (e.pointerId !== duckId) return
    stay = duck.hasPointerCapture(duckId) && e.timeStamp - tapped < 250
    duckId = undefined
  }
  function cancelDuck() {
    duckId = undefined
    stay = false
  }
  duck.onpointercancel = duck.onlostpointercapture = e => {
    if (e.pointerId === duckId) cancelDuck()
  }
  duck.onclick = e => {
    if (e.detail) return
    stay = canStay()
    keys.add('touchCrouch')
  }
  // Sample after movement so even the shortest tap gets one step. A walker
  // who creeps into deep water does not want to dive straight to the bottom.
  function stepped() {
    // A pointer can be taken away before gotpointercapture. In that case
    // the old button never gets a lostpointercapture or even a pointerup.
    if (stickId != null && !stick.hasPointerCapture(stickId)) centre()
    if (duckId != null && !duck.hasPointerCapture(duckId)) cancelDuck()
    if (swimId != null && !jump.hasPointerCapture(swimId)) stopSwim()
    if (throwId != null && !hurl.hasPointerCapture(throwId)) disarm()
    if (duckId == null && (!stay || s.climb || s.hang || s.seat || s.swimming && !swam)) keys.delete('touchCrouch')
    swam = !!s.swimming
  }

  function pressJump() {
    if (s.hang) interact()
    else if (grasp() !== 'still') {
      stay = false
      jumpOrStand()
    }
  }
  jump.onpointerdown = e => {
    e.preventDefault()
    if (!paddling()) return pressJump()
    if (swimId != null) return
    swimId = e.pointerId
    jump.setPointerCapture(swimId)
    keys.add('touchSwim')
  }
  function stopSwim() {
    swimId = undefined
    keys.delete('touchSwim')
  }
  jump.onpointercancel = jump.onlostpointercapture = e => {
    if (e.pointerId === swimId) stopSwim()
  }
  jump.onclick = e => {
    if (!e.detail) pressJump()
  }
  // Only a deliberate release by the finger that aimed can spend the item.
  hurl.onpointerdown = e => {
    e.preventDefault()
    if (throwId != null || modal.open || e.button > 0) return
    throwId = e.pointerId
    hurl.setPointerCapture(throwId)
    windUp()
  }
  hurl.onpointerup = e => {
    if (throwId !== e.pointerId) return
    if (!hurl.hasPointerCapture(throwId)) return disarm()
    throwId = undefined
    throwIt()
  }
  function disarm() {
    throwId = undefined
    cancelThrow()
  }
  hurl.onpointercancel = hurl.onlostpointercapture = e => {
    if (throwId === e.pointerId) disarm()
  }
  hurl.onclick = e => {
    if (e.detail || throwId != null) return
    windUp()
    throwIt()
  }
  duck.oncontextmenu = jump.oncontextmenu = hurl.oncontextmenu = e => e.preventDefault()

  function release(keepWalk = false) {
    if (stickId != null) {
      if (stick.hasPointerCapture(stickId)) stick.releasePointerCapture(stickId)
      centre()
    }
    if (duckId != null && duck.hasPointerCapture(duckId)) duck.releasePointerCapture(duckId)
    if (swimId != null && jump.hasPointerCapture(swimId)) jump.releasePointerCapture(swimId)
    if (throwId != null) {
      if (hurl.hasPointerCapture(throwId)) hurl.releasePointerCapture(throwId)
      disarm()
    }
    // Keep only a tapped crouch through a map visit. Never latch a held thumb.
    if (!keepWalk || !stay || duckId != null) {
      stay = swam = false
      keys.delete('touchCrouch')
    }
    duckId = undefined
    stopSwim()
  }
  return { move, release, stepped, stopMoving }
}
