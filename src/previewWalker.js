import * as T from 'three'
import { tr } from './language.js'
import { dressedWalker, outfit } from './previewOutfit.js'

const turn = Math.PI * 2
const wrap = angle => ((angle % turn) + turn) % turn

// A separate, small drawing buffer leaves the town and its camera untouched.
// Keep this canvas across updates of the wardrobe and its live readouts.
export function previewWalker({ s, bag, slot = () => 0, reduced = false }) {
  let canvas, fallback, renderer, camera, scene, observer, figure, signature, motion
  let frame, drag, last, pause = 0, angle = .31, failed = false
  const calm = () => reduced || motion?.matches

  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = last = undefined
  }

  function dispose() {
    stop()
    observer?.disconnect()
    motion?.removeEventListener?.('change', fit)
    if (canvas) {
      canvas.removeEventListener?.('webglcontextlost', fail)
      if (canvas.parentNode && fallback) canvas.replaceWith(fallback)
    }
    figure?.dispose()
    renderer?.dispose()
    if (renderer && !renderer.getContext().isContextLost()) renderer.forceContextLoss()
    canvas = fallback = renderer = camera = scene = observer = figure = signature = drag = motion = undefined
    failed = false
    pause = 0
    angle = .31
  }

  function fail() {
    dispose()
    failed = true
  }

  function paint() {
    if (!renderer || !figure) return
    figure.root.rotation.y = angle
    canvas.setAttribute('aria-valuenow', Math.round(angle * 360 / turn) % 360)
    try {
      renderer.render(scene, camera)
    } catch {
      fail()
    }
  }

  function spin(time) {
    frame = undefined
    if (!canvas?.isConnected || calm()) return
    // Limit the secondary view to 24 frames per second.
    if (last === undefined || time - last >= 40) {
      // Leave a keyboard user's chosen angle alone until they leave the slider.
      if (!drag && time >= pause && !canvas.matches(':focus-visible')) {
        angle = wrap(angle + Math.min(100, time - (last ?? time)) * turn / 18000)
        paint()
      }
      last = time
    }
    if (renderer) frame = requestAnimationFrame(spin)
  }

  function fit() {
    if (!canvas) return
    stop()
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height || !canvas.isConnected) return
    try {
      const scale = Math.min(2, 512 / height, 384 / width, window.devicePixelRatio || 1)
      renderer.setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)), false)
      const h = Math.max(1.1, .46 * height / width), w = h * width / height
      Object.assign(camera, { left: -w, right: w, top: h, bottom: -h })
      camera.updateProjectionMatrix()
      paint()
      if (renderer && !calm()) frame = requestAnimationFrame(spin)
    } catch {
      fail()
    }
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
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
    if (!context) return fail()
    renderer = new T.WebGLRenderer({ canvas, context, alpha: true })
    renderer.debug.onShaderError = () => { throw new Error('Preview shader failed') }
    canvas.addEventListener('webglcontextlost', fail)
    motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
    motion?.addEventListener?.('change', fit)
    scene = new T.Scene()
    camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 10)
    camera.position.set(0, 1.5, -5)
    camera.lookAt(0, 1, 0)
    const key = new T.DirectionalLight(0xffefd9, 2.35), rim = new T.DirectionalLight(0xc5f4ff, 2.2)
    key.position.set(3, 5, -4)
    rim.position.set(-4, 3, 2)
    scene.add(new T.HemisphereLight(0xfff8ee, 0xc7d2eb, 1.9), key, rim)
    observer = new ResizeObserver(fit)
    observer.observe(canvas)
  }

  function mount(element) {
    if (!element || failed) return
    try {
      if (!canvas) start()
      if (!renderer) return
      const kit = outfit(s, bag, slot()), next = JSON.stringify(kit)
      if (next !== signature) {
        figure?.dispose()
        figure = dressedWalker(kit)
        scene.add(figure.root)
        signature = next
      }
      if (element !== canvas) {
        fallback = element
        element.replaceWith(canvas)
      }
      fit()
    } catch {
      fail()
    }
  }

  return { mount, dispose }
}
