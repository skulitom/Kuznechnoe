// Each thumb keeps its own pointer. A view change can end a press before
// the browser delivers lostpointercapture, even after a new walk has begun.
export function touchWalk({ el, modal, keys, s, paddling, grasp, interact, jumpOrStand }) {
  const stick = el('joystick'), duck = el('duck'), jump = el('jump')
  const move = [0, 0]
  let stickId, duckId, swimId
  let stay = false, tapped, swam = false

  function steer(e) {
    const b = stick.getBoundingClientRect()
    const x = e.clientX - b.x - b.width / 2, y = e.clientY - b.y - b.height / 2
    const distance = Math.hypot(x, y), scale = Math.max(31, distance)
    move[0] = x / scale
    move[1] = y / scale
    // Cross the rim to run. Come back a little further to walk, so a thumb
    // resting on the rim does not keep switching between the two.
    const rim = b.width / 2, runs = distance > rim * (keys.has('stickRun') ? .95 : 1.15)
    keys[runs ? 'add' : 'delete']('stickRun')
    stick.classList.toggle('run', runs)
    const out = runs ? rim * .86 : 31
    stick.firstChild.style.transform = 'translate(' + move[0] * out + 'px,' + move[1] * out + 'px)'
  }
  function centre() {
    stickId = undefined
    move[0] = move[1] = 0
    keys.delete('stickRun')
    stick.classList.remove('run')
    stick.firstChild.style.transform = ''
  }
  stick.onpointerdown = e => {
    if (stickId != null) return
    stickId = e.pointerId
    stick.setPointerCapture(stickId)
    steer(e)
  }
  stick.onpointermove = e => {
    if (!modal.open && e.pointerId === stickId) steer(e)
  }
  stick.onlostpointercapture = e => {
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
  duck.onpointercancel = e => {
    if (e.pointerId === duckId) tapped = -Infinity
  }
  duck.onlostpointercapture = e => {
    if (e.pointerId !== duckId) return
    duckId = undefined
    stay = e.timeStamp - tapped < 250
  }
  duck.onclick = e => {
    if (e.detail) return
    stay = canStay()
    keys.add('touchCrouch')
  }
  // Sample after movement so even the shortest tap gets one step. A walker
  // who creeps into deep water does not want to dive straight to the bottom.
  function stepped() {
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
    keys.add('swimFast')
  }
  jump.onlostpointercapture = e => {
    if (e.pointerId !== swimId) return
    swimId = undefined
    keys.delete('swimFast')
  }
  jump.onclick = e => {
    if (!e.detail) pressJump()
  }
  duck.oncontextmenu = jump.oncontextmenu = e => e.preventDefault()

  function release(keepWalk = false) {
    if (stickId != null) {
      if (stick.hasPointerCapture(stickId)) stick.releasePointerCapture(stickId)
      centre()
    }
    if (duckId != null && duck.hasPointerCapture(duckId)) duck.releasePointerCapture(duckId)
    if (swimId != null && jump.hasPointerCapture(swimId)) jump.releasePointerCapture(swimId)
    // Keep only a tapped crouch through a map visit. Never latch a held thumb.
    if (!keepWalk || !stay || duckId != null) {
      stay = swam = false
      keys.delete('touchCrouch')
    }
    duckId = swimId = undefined
    keys.delete('swimFast')
  }
  return { move, release, stepped }
}
