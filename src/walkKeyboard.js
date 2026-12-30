const steps = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']
const movement = [...steps, 'shift', 'shiftRight', 'j', 'l']

// Keep the same physical controls with a Cyrillic keyboard layout.
function keyName(e) {
  if (e.key === 'Control') return e.code === 'ControlRight' ? 'ctrlRight' : 'ctrlLeft'
  if (e.code === 'ShiftRight') return 'shiftRight'
  return /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase()
}

export function walkKeyboard({ s, modal, canvas, keys, tuning, hint, browser = window }) {
  const walking = () => s.mode === 'walk' && !modal.open
  const ctrlHeld = () => keys.has('ctrlLeft') || keys.has('ctrlRight')
  let lockRequest, locked = false

  // Windowed browsers may handle Ctrl+(Shift+)W before the page gets KeyW.
  function confirmExit(event) {
    if (!walking() || !ctrlHeld()) return
    event.preventDefault()
    event.returnValue = true
    keys.clear()
  }

  function sync() {
    // Register on entry. Chrome can see a close shortcut before it learns
    // about a listener added by the Control keydown handler.
    const active = walking()
    if (active) browser.addEventListener('beforeunload', confirmExit)
    else browser.removeEventListener('beforeunload', confirmExit)
    const keyboard = browser.navigator?.keyboard
    if (!keyboard?.lock) return
    const { fullscreenElement, pointerLockElement } = browser.document
    if (!active || !fullscreenElement || pointerLockElement !== canvas) {
      if (lockRequest) keyboard.unlock()
      lockRequest = null
      locked = false
      return
    }
    // Reserve only WASD while playing in fullscreen. A previous request
    // can finish after a dialog or a change of view has released the keys.
    if (lockRequest) return
    const request = keyboard.lock(['KeyW', 'KeyA', 'KeyS', 'KeyD'])
    lockRequest = request
    request.then(
      () => { if (lockRequest === request) locked = true },
      () => {}, // The next Control press shows the shortcut warning.
    )
  }

  function crouch(e, k) {
    const control = k === 'ctrlLeft' || k === 'ctrlRight'
    if (s.mode !== 'walk' || !control && (k !== 'c' || e.ctrlKey)) return false
    if (e.target.tagName === 'INPUT' || e.repeat) return true
    if (control && !ctrlHeld() && !locked)
      hint('ctrl', 'Hold C to crouch with WASD. Ctrl+W can close this tab.')
    keys.add(k)
    return true
  }

  // Leave Ctrl shortcuts to the browser except for walking controls while crouching.
  function browserShortcut(e, k) {
    return e.ctrlKey && !(s.mode === 'walk' && ctrlHeld() && (movement.includes(k) || k === ' ' || k === 'e'))
  }

  function move(e, k) {
    const shift = k === 'shift' || k === 'shiftRight'
    if (shift && s.mode === 'walk' && tuning.stride) {
      if (!e.repeat) keys.has('stride') ? keys.delete('stride') : keys.add('stride')
      return false
    }
    if (!movement.includes(k)) return false
    e.preventDefault()
    // A held key already counts on every frame. After sitting down or
    // losing focus, only a fresh press should start the walker again.
    if (e.repeat) return false
    if (s.mode === 'walk' && !shift) keys.press(k, e.timeStamp)
    else keys.add(k)
    return true
  }

  // Keys still held down would get the walker up again.
  function standStill() {
    for (const key of steps) keys.delete(key)
  }

  function listen(down) {
    // A jump must also cancel the Space release, or Firefox will press the focused button.
    let taken = false
    browser.onkeydown = e => {
      down(e, keyName(e))
      if (e.key === ' ') taken = e.defaultPrevented
    }
    browser.onkeyup = e => keys.release(keyName(e), e.timeStamp) || e.key === ' ' && !taken
  }

  return { listen, sync, crouch, ctrlHeld, browserShortcut, move, standStill, get wasdLocked() { return locked } }
}
