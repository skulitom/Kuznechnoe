import { previewFrames } from './previewFrames.js'
import { tr } from './language.js'
import { outfit } from './previewOutfit.js'

const turn = Math.PI * 2
const wrap = angle => ((angle % turn) + turn) % turn

// The paper portrait stays in place until the first frame is ready. Changing
// a slot never waits for a model, a shader, or a readback from the graphics card.
export function previewWalker({ s, bag, slot = () => 0, reduced = false, kind = 'player' }) {
  let canvas, fallback, frames, observer, motion, subject, signature, displayWidth
  let frame, drag, last, pause = 0, angle = .31, failed = false
  let shown, pending = false
  const calm = () => reduced || motion?.matches

  function release() {
    drag = undefined
    if (canvas) canvas.style.cursor = 'grab'
  }
  function dragging() {
    if (drag && !canvas.hasPointerCapture(drag.id)) release()
    return drag
  }
  function stop() {
    // A hidden portrait no longer has a width to turn against.
    release()
    if (frame !== undefined) cancelAnimationFrame(frame)
    frames?.stop()
    pending = false
    frame = last = displayWidth = undefined
  }

  // Detach the canvas without losing the bitmap, worker view or rotation.
  function hide() {
    if (!fallback) return
    stop()
    observer?.disconnect()
    if (canvas?.parentNode && fallback) canvas.replaceWith(fallback)
    fallback = undefined
  }

  function dispose() {
    hide()
    frames?.stop()
    motion?.removeEventListener?.('change', resume)
    canvas = frames = observer = subject = signature = motion = undefined
    shown = undefined
    pending = failed = false
    pause = 0
    angle = .31
  }

  function fail() {
    dispose()
    failed = true
  }

  function paint() {
    // A single resolution works before layout, on touch screens and on desktop.
    pending = true
    canvas.setAttribute('aria-valuenow', Math.round(angle * 360 / turn) % 360)
    frames.draw({ kind, subject, width: 200, height: 440, yaw: angle })
  }

  function presented(_, job) {
    pending = job.yaw !== angle
    shown = job
    if (fallback?.isConnected) {
      fallback.replaceWith(canvas)
      observer.disconnect()
      observer.observe(canvas)
    }
    resume()
  }

  function ensureFrame() {
    if (!pending && (!shown || shown.subject !== subject || shown.yaw !== angle)) paint()
  }

  function resume() {
    if (!calm() && displayWidth && !pending && canvas?.isConnected && frame === undefined) frame = requestAnimationFrame(spin)
  }

  function spin(time) {
    frame = undefined
    if (!canvas?.isConnected || calm() || pending) return
    // Let slow frames finish before requesting another, and keep a
    // keyboard user's chosen angle until they leave the slider.
    last ??= time
    if (!dragging() && time >= pause && time - last >= 50 && !canvas.matches(':focus-visible')) {
      angle = wrap(angle + Math.min(100, time - last) * turn / 18000)
      last = time
      paint()
    } else frame = requestAnimationFrame(spin)
  }

  function fit() {
    const element = shown ? canvas : fallback
    if (!element?.isConnected) return stop()
    const { clientWidth: w, clientHeight: h } = element
    // An inspection hides the walker and borrows the same worker. Cancel
    // pending frames too, or a late bitmap can restart a hidden rotation.
    if (!w || !h) return stop()
    displayWidth = w
    ensureFrame()
    resume()
  }

  function rotate(next) {
    angle = wrap(next)
    pause = performance.now() + 3500
    paint()
  }

  function start() {
    canvas = document.createElement('canvas')
    canvas.className = 'equipmentPortrait'
    canvas.tabIndex = 0
    canvas.title = tr('Повернуть · перетащи или нажми ← →', 'Rotate · drag or use ← →')
    canvas.setAttribute('aria-label', canvas.title)
    canvas.setAttribute('role', 'slider')
    canvas.setAttribute('aria-valuemin', '0')
    canvas.setAttribute('aria-valuemax', '359')
    Object.assign(canvas.style, { objectFit: 'contain', touchAction: 'none', cursor: 'grab', pointerEvents: 'auto' })
    canvas.onpointerdown = e => {
      if (!e.isPrimary || e.button || dragging()) return
      displayWidth ??= canvas.clientWidth
      if (!displayWidth) return
      canvas.setPointerCapture(e.pointerId)
      canvas.style.cursor = 'grabbing'
      drag = { id: e.pointerId, x: e.clientX, angle }
    }
    canvas.onpointermove = e => {
      if (dragging()?.id !== e.pointerId) return
      rotate(drag.angle + (e.clientX - drag.x) * Math.PI / displayWidth)
    }
    canvas.onlostpointercapture = canvas.onpointerup = canvas.onpointercancel = e => {
      if (drag?.id === e.pointerId) release()
    }
    canvas.onkeydown = e => {
      const next = { ArrowLeft: angle - turn / 12, ArrowRight: angle + turn / 12, Home: 0, End: 359 * turn / 360 }
      if (!Object.hasOwn(next, e.key)) return
      e.preventDefault()
      e.stopPropagation()
      rotate(next[e.key])
    }
    frames = previewFrames(canvas, presented, fail)
    if (!frames) return fail()
    motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
    motion?.addEventListener?.('change', resume)
    observer = new ResizeObserver(fit)
  }

  function prepare() {
    if (failed) return
    try {
      if (!canvas) start()
      if (!frames) return
      const kit = outfit(s, bag, slot()), next = JSON.stringify(kit)
      if (next !== signature) {
        frames.stop()
        pending = false
        // Show the new attachment before continuing the usual rotation.
        if (kit.receiver && !subject?.receiver && !dragging()) {
          angle = Math.PI - .35
          pause = performance.now() + 1600
        }
        subject = kit
        signature = next
      }
      ensureFrame()
    } catch {
      fail()
    }
  }

  function mount(element) {
    if (!element) return
    prepare()
    if (!frames) return
    fallback = element
    if (shown) element.replaceWith(canvas)
    observer.disconnect()
    observer.observe(shown ? canvas : element)
  }

  return {
    prepare, mount, hide, dispose,
    get ready() { return !!shown },
    // A held item can change without changing any of the wearable controls.
    refresh() { if (displayWidth) prepare() },
  }
}
