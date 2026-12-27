import { previewFrames } from './previewFrames.js'
import { tr } from './language.js'
import { outfit } from './previewOutfit.js'

const turn = Math.PI * 2
const wrap = angle => ((angle % turn) + turn) % turn

// The paper portrait stays in place until the first frame is ready. Changing
// a slot never waits for a model, a shader, or a readback from the graphics card.
export function previewWalker({ s, bag, slot = () => 0, reduced = false }) {
  let canvas, fallback, frames, observer, motion, subject, signature, width, height
  let frame, drag, last, pause = 0, angle = .31, failed = false, ready = false
  const calm = () => reduced || motion?.matches

  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = last = undefined
  }

  function dispose() {
    stop()
    frames?.stop()
    observer?.disconnect()
    motion?.removeEventListener?.('change', fit)
    if (canvas?.parentNode && fallback) canvas.replaceWith(fallback)
    canvas = fallback = frames = observer = signature = drag = motion = undefined
    ready = failed = false
    pause = 0
    angle = .31
  }

  function fail() {
    dispose()
    failed = true
  }

  function paint() {
    if (!frames || !width || !height) return
    canvas.setAttribute('aria-valuenow', Math.round(angle * 360 / turn) % 360)
    frames.draw({ kind: 'player', subject, width, height, yaw: angle })
  }

  function presented() {
    if (!canvas || !fallback) return
    if (!ready && fallback.isConnected) {
      ready = true
      fallback.replaceWith(canvas)
      observer.disconnect()
      observer.observe(canvas)
    }
    if (!calm() && canvas.isConnected && frame === undefined) frame = requestAnimationFrame(spin)
  }

  function spin(time) {
    frame = undefined
    if (!canvas?.isConnected || calm()) return
    // Let slow frames finish before requesting another, and keep a
    // keyboard user's chosen angle until they leave the slider.
    if (!drag && time >= pause && !canvas.matches(':focus-visible') && (last === undefined || time - last >= 50)) {
      angle = wrap(angle + Math.min(100, time - (last ?? time)) * turn / 18000)
      last = time
      paint()
    } else frame = requestAnimationFrame(spin)
  }

  function fit() {
    const element = ready ? canvas : fallback
    if (!element?.isConnected) return
    const { clientWidth: w, clientHeight: h } = element
    if (!w || !h) return stop()
    const scale = Math.min(2, 512 / h, 384 / w, window.devicePixelRatio || 1)
    const x = Math.max(1, Math.round(w * scale)), y = Math.max(1, Math.round(h * scale))
    if (width === x && height === y && ready && (calm() || frame !== undefined)) return
    width = x
    height = y
    stop()
    paint()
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
    Object.assign(canvas.style, { touchAction: 'none', cursor: 'grab', pointerEvents: 'auto' })
    canvas.onpointerdown = e => {
      if (!e.isPrimary || e.button) return
      canvas.setPointerCapture(e.pointerId)
      canvas.style.cursor = 'grabbing'
      drag = { id: e.pointerId, x: e.clientX, angle }
    }
    canvas.onpointermove = e => {
      if (drag?.id !== e.pointerId) return
      rotate(drag.angle + (e.clientX - drag.x) * Math.PI / canvas.clientWidth)
    }
    canvas.onlostpointercapture = canvas.onpointerup = canvas.onpointercancel = e => {
      if (drag?.id !== e.pointerId) return
      drag = null
      canvas.style.cursor = 'grab'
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
    motion?.addEventListener?.('change', fit)
    observer = new ResizeObserver(fit)
  }

  function mount(element) {
    if (!element || failed) return
    try {
      if (!canvas) start()
      if (!frames) return
      const kit = outfit(s, bag, slot()), next = JSON.stringify(kit)
      if (next !== signature) {
        stop()
        frames.stop()
        width = height = undefined
        // Show the new attachment before continuing the usual rotation.
        if (kit.receiver && !subject?.receiver && !drag) {
          angle = Math.PI - .35
          pause = performance.now() + 1600
        }
        subject = kit
        signature = next
      }
      fallback = element
      observer.disconnect()
      if (ready) element.replaceWith(canvas)
      observer.observe(ready ? canvas : element)
      // ResizeObserver runs after layout. Never force it during a slot change.
      if (ready && !calm() && frame === undefined) frame = requestAnimationFrame(spin)
    } catch {
      fail()
    }
  }

  return { mount, dispose }
}
