import { viewGestures } from './viewGestures.js'
import { turnOf } from './wheel.js'

// A saved walk or invitation can take precedence over a URL on reload.
// The story has its own map, with a different set of places for each walker.
export const openMapFirst = (hash, story, returning, together) =>
  hash === '#map' && !story && !returning && !together

export const wheelZoom = e => Math.exp(-Math.max(-150, Math.min(150, turnOf(e))) * .00195)

// WebKit may deliver the release to the pin even after the map took capture.
// Let the map decide whether this was a tap. The browser can send another
// click after a touch, even after a short pan. Keep keyboard clicks working.
export function pinGestures(pins, { move, up, cancel, active = () => true, signal }) {
  for (const [type, handle] of [['pointermove', move], ['pointerup', up], ['pointercancel', cancel]]) {
    pins.addEventListener(type, e => { if (active()) handle(e) }, { signal })
  }
  pins.addEventListener('click', e => {
    if (e.detail && active()) e.stopPropagation()
  }, { capture: true, signal })
  // A touch click can also land on the backdrop of the gallery the tap
  // just opened. Stop that click before the browser picks its new target.
  pins.addEventListener('touchstart', e => {
    if (e.cancelable && active()) e.preventDefault()
  }, { passive: false, signal })
}

// Anchor a pinch at the previous midpoint, then move it with both fingers.
export function dragMap(chart, { dx, dy, factor, cx, cy }) {
  if (factor != null) chart.zoom(factor, cx, cy)
  const scale = chart.view.scale * (factor == null ? 1 : 2)
  chart.view.x -= dx / scale
  chart.view.z -= dy / scale
}

// The town survey arrives before the 3D scene. Use the real atlas, search
// field and pins now, then give the same view to the regular controls.
export function openingMap({ app, map, pins, chart, guide, draw, sync }) {
  const controls = new AbortController()
  const { signal } = controls
  const gestures = viewGestures()
  let pending
  const redraw = () => {
    if (pending || signal.aborted) return
    pending = requestAnimationFrame(() => {
      pending = null
      chart.constrain()
      draw()
    })
  }
  const place = () => guide.selected && !guide.selected.lines
  const depth = () => 1 + Number(!!place()) + Number(guide.searching)
  function back() {
    if (guide.searching) guide.dismiss()
    else guide.reset()
    redraw()
  }
  // Once the player has dragged the pin out of view, don't reopen it
  // and pull them back to it at the end of loading.
  function moved() {
    if (place() && !guide.searching) {
      const [x, y] = chart.point(...guide.selected.pose)
      if (x < 10 || y < 10 || x > innerWidth - 10 || y > innerHeight - 10) guide.reset()
    }
    redraw()
  }
  function down(e) {
    const searching = guide.searching
    if (searching) guide.dismiss()
    map.setPointerCapture(e.pointerId)
    gestures.down(e, { pin: e.target.closest('.pin'), searching, capture: map })
  }
  function wheel(e) {
    e.preventDefault()
    chart.zoom(wheelZoom(e), e.clientX, e.clientY)
    moved()
  }
  for (const layer of [map, pins]) {
    layer.addEventListener('pointerdown', down, { signal })
    layer.addEventListener('wheel', wheel, { signal, passive: false })
  }
  function move(e) {
    const change = gestures.drag(e, true)
    if (change) {
      dragMap(chart, change)
      moved()
    }
  }
  function up(e) {
    const tap = gestures.up(e)
    if (!tap) return
    if (tap.pin) tap.pin.click()
    else {
      guide.reset()
      redraw()
    }
  }
  map.addEventListener('pointermove', move, { signal })
  map.addEventListener('pointerup', up, { signal })
  pinGestures(pins, { move, up, cancel: gestures.cancel, signal })
  for (const type of ['lostpointercapture', 'pointercancel'])
    map.addEventListener(type, gestures.cancel, { signal })
  map.addEventListener('contextmenu', e => e.preventDefault(), { signal })
  window.addEventListener('focusin', sync, { signal })
  window.addEventListener('resize', () => {
    chart.resize()
    redraw()
  }, { signal })
  app.dataset.mode = 'map'
  app.classList.add('openingMap')
  const loading = document.getElementById('loading')
  loading.classList.add('overMap')
  map.hidden = false
  document.getElementById('mapGuide').hidden = false
  document.getElementById('mapScale').hidden = false
  guide.mount()
  redraw()
  function stop() {
    controls.abort()
    gestures.reset()
    cancelAnimationFrame(pending)
    app.classList.remove('openingMap')
  }
  window.addEventListener('hashchange', () => {
    if (location.hash !== '#map') {
      guide.reset()
      loading.classList.remove('overMap')
      stop()
    }
  }, { signal })
  return { redraw, stop, depth, back, get active() { return !signal.aborted } }
}
