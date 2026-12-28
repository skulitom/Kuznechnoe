import { Vector3 } from 'three'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { clues, knowsRecorder, knowsRoute } from './questTracker.js'
import { practiceRings, rescueRings, strandSites } from './strandSites.js'
import { tops } from './summitPlan.js'
import { dispatchPoint, scalePoint } from './quarryPath.js'
import { surveyFocus } from './surveyStep.js'
import { surveyPoint } from './surveyPlan.js'
import { bridgeEnds, bridgeFloor, crossing } from './wireCrossing.js'

const centre = (crossing.west + crossing.east) / 2
const bridge = { x: centre, y: bridgeFloor(centre, crossing.z), z: crossing.z }
const rings = [...practiceRings, ...rescueRings, ...strandSites.filter(p => p.act === 'anchor')]
const posts = strandSites.filter(p => p.act === 'wire')
const raised = s => s.sighted && s.binoculars && s.mode === 'walk' && !s.target && story()

// Use the final lens, including zoom and roll. The fog can bring even the
// camera's far plane in close. Only the bearing and the range matter here.
export function sightReadings(s, camera, others, width, height, floor) {
  if (!raised(s)) return []
  const candidates = [], readings = [], at = new Vector3()
  camera.updateWorldMatrix(true, false)
  function mark(point, kind, lift = 0) {
    at.set(point.x, point.y + lift, point.z).applyMatrix4(camera.matrixWorldInverse)
    const distance = at.length()
    if (!(at.z < 0 && distance >= 5 && distance <= 320)) return
    if (kind === 'friend' && distance < 60) return
    at.applyMatrix4(camera.projectionMatrix)
    const radius = at.x ** 2 + at.y ** 2
    if (radius > .91 ** 2) return
    const x = Math.round((1 + at.x) * width / 2), y = Math.round((1 - at.y) * height / 2)
    if (x < 44 || x > width - 44 || y < 16 || y > height - 44) return
    candidates.push({ kind, metres: Math.round(distance), x, y, radius })
  }
  for (const ring of rings) if (!ring.powered || s.strandPower) mark(ring, 'ring')
  if (!s.strandPower) for (const post of posts) mark(post, 'post')
  if (s.strandSpan) mark(bridge, 'bridge')
  else for (const post of bridgeEnds) mark(post, 'post')
  mark(surveyPoint, 'dial')
  if (s.neural && floor) {
    const route = knowsRoute(s.discoveries)
    if (route && (s.stampCount || s.discoveries & clues.dispatch)) mark(dispatchPoint, 'order')
    if (route && s.discoveries & clues.dispatch) mark(scalePoint, 'scale')
    for (const { id, x, z } of tops) {
      if (!route && !(id === 'cliff' && knowsRecorder(s.discoveries))) continue
      if ((x - camera.position.x) ** 2 + (z - camera.position.z) ** 2 <= 320 ** 2)
        mark({ x, y: floor(x, z), z }, 'cairn', .65)
    }
  }
  if (!s.hid) for (const p of others ?? []) {
    if (!p.hid) mark(p, p.weak || p.sore > 1 ? 'help' : 'friend', 1)
  }
  candidates.sort((a, b) => (b.kind === 'help') - (a.kind === 'help') || a.radius - b.radius || a.metres - b.metres)
  for (const reading of candidates) {
    if (readings.some(m => Math.abs(m.x - reading.x) < 94 && Math.abs(m.y - reading.y) < 64)) continue
    readings.push(reading)
    if (readings.length === 3) break
  }
  return readings
}

// Small pieces of etched glass slide over the view. Only changing the
// inscription or the scale requires drawing one again.
function glass(w, h) {
  const canvas = document.createElement('canvas')
  canvas.className = 'rangeMark'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.width = w * 2
  canvas.height = h * 2
  canvas.style.cssText = 'width:' + w + 'px;height:' + h + 'px;pointer-events:none;opacity:.88'
  const c = canvas.getContext('2d')
  c.scale(2, 2)
  c.translate(w / 2, 14)
  c.lineCap = c.lineJoin = 'round'
  c.textAlign = 'center'
  document.getElementById('shade').append(canvas)
  let previous, lastX, lastY
  return (x, y, key, paint) => {
    if (canvas.hidden !== !key) canvas.hidden = !key
    if (!key) return
    if (lastX !== x || lastY !== y) {
      canvas.style.transform = 'translate(' + (x - w / 2) + 'px,' + (y - 14) + 'px)'
      lastX = x
      lastY = y
    }
    if (key === previous) return
    previous = key
    c.clearRect(-w / 2, -14, w, h)
    for (const edge of [true, false]) {
      c.strokeStyle = c.fillStyle = edge ? '#fff9e9c4' : '#1a211f'
      c.lineWidth = edge ? 3.6 : 1.6
      paint(c, (str, x, y) => edge ? c.strokeText(str, x, y) : c.fillText(str, x, y), edge)
    }
  }
}

const symbols = {
  ring: 'M0 -8V-5M0 -5A5 5 0 1 0 .1 -5M0 5V8',
  post: 'M0 -8V7M-5 -4H5M-5 0H5M-5 4H5',
  bridge: 'M-7 0H7M-5 -5V6M5 -5V6M-5 -5Q0 -2 5 -5',
  dial: 'M0 -6A6 6 0 1 0 .1 -6M0 -3V0L3 2',
  scale: 'M-7 -4H7L0 4ZM0 4V7M-4 7H4M0 -4V0',
  order: 'M-6 -7H6V7H-6ZM-3 -3H3M-3 0H3M-3 3H0',
  cairn: 'M-7 6L-6 2H5L7 5L5 6ZM-5 2L-4 -2L3 -3L5 2M-2 -2L-2 -6L1 -7L3 -3M-1 2L0 6',
  friend: 'M0 -7A2.7 2.7 0 1 0 .1 -7M-5 6Q-5 1 0 1T5 6',
  help: 'M-2 -6H2V-2H6V2H2V6H-2V2H-6V-2H-2Z',
}
function engrave(c, text, kind, distance) {
  c.stroke(new Path2D('M-23 0H-8M8 0H23M-8 -3V3M8 -3V3'))
  c.save()
  c.translate(-24, 23)
  c.stroke(new Path2D(symbols[kind]))
  c.restore()
  c.font = 'bold 14px monospace'
  text(distance, 9, 28)
}

// Keep the minor divisions apart as the lens changes. Focal length here
// is measured along the ray to the middle of the scale, below the centre.
function ruler(c, text, focal) {
  const step = [1, 2, 5, 10, 20, 50, 100].find(gap => gap * focal >= 8000) ?? 100
  c.font = 'bold 12px monospace'
  c.beginPath()
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 10; i++) {
      const x = sign * focal * Math.tan(step * i / 1000)
      if (Math.abs(x) > 130) break
      c.moveTo(0, 0)
      c.lineTo(x, 0)
      c.lineTo(x, i % 5 ? 4 : 9)
      if (i && i % 5 === 0) text(String(i * step), x, 23)
    }
  }
  text(tr('мрад', 'mrad'), 0, 23)
  c.stroke()
}

// One half of the enamel target stays in the eyepiece. The other belongs
// to the staff and grows with the zoom. The paired notches also work in grey.
function arc(c, text, edge, radius, fixed, focus) {
  c.save()
  c.translate(0, 34)
  c.strokeStyle = edge ? '#182120' : focus.ready ? '#ffe4a1' : fixed ? '#a7f0ff' : '#ffb188'
  c.lineWidth = edge ? 6 : 3
  c.beginPath()
  c.arc(0, 0, radius, fixed ? -1.49 : 1.65, fixed ? 1.49 : 4.63)
  for (const sign of [-1, 1]) {
    c.moveTo(0, sign * (radius - 4))
    c.lineTo(0, sign * (radius + 4))
  }
  c.stroke()
  if (!fixed) {
    c.font = 'bold 14px monospace'
    c.fillStyle = '#fff7da'
    c.lineWidth = 4
    text(focus.metres + tr(' м', ' m'), 0, 49)
    if (focus.enlargement < 1) {
      c.beginPath()
      c.arc(0, -41, 5, 0, Math.PI * 2)
      c.moveTo(4, -37)
      c.lineTo(9, -32)
      c.moveTo(0, -43)
      c.lineTo(0, -39)
      c.moveTo(-2, -41)
      c.lineTo(2, -41)
      c.stroke()
    }
  }
  c.restore()
}

export function sightMarks(floor) {
  const plates = [], target = new Vector3()
  let scale, fixed, moving
  function focusOn(s, camera, others) {
    if (!s.binoculars || !s.neural) return
    let current = false
    const focus = surveyFocus(s, floor, others, at => {
      if (!current) camera.updateWorldMatrix(true, false)
      current = true
      target.copy(at).applyMatrix4(camera.matrixWorldInverse)
      return Math.atan2(Math.hypot(target.x, target.y), -target.z)
    })
    if (!focus) return
    target.applyMatrix4(camera.projectionMatrix)
    if (Math.abs(target.x) > .95 || Math.abs(target.y) > .95) return
    const cx = innerWidth / 2, cy = innerHeight / 2
    const x = focus.ready ? cx : (1 + target.x) * cx
    const y = focus.ready ? cy : (1 - target.y) * cy
    fixed ??= glass(108, 110)
    moving ??= glass(108, 110)
    const radius = Math.round(29 * focus.enlargement)
    const key = focus.metres + tr('м', 'm') + focus.ready
    fixed(cx, cy - 34, key, (c, text, edge) => arc(c, text, edge, 29, true, focus))
    moving(Math.round(x), Math.round(y) - 34, key + radius, (c, text, edge) => arc(c, text, edge, radius, false, focus))
    return true
  }
  return (s, camera, others, onReading) => {
    const focused = focusOn(s, camera, others)
    if (!focused && fixed) {
      fixed()
      moving()
    }
    if (focused || !raised(s)) {
      if (scale) {
        scale()
        for (const plate of plates) plate()
      }
      return
    }
    const w = innerWidth, h = innerHeight, cx = Math.round(w / 2), cy = Math.round(h * .73)
    const readings = sightReadings(s, camera, others, w, h, floor)
    for (const [i, { x, y, metres, kind }] of readings.entries()) {
      const distance = metres + tr(' м', ' m')
      const place = plates[i] ??= glass(86, 56)
      place(x, y, kind + distance, (c, text) => engrave(c, text, kind, distance))
    }
    if (readings.length) onReading?.()
    for (let i = readings.length; i < plates.length; i++) plates[i]()
    scale ??= glass(296, 44)
    if (readings.some(m => Math.abs(m.x - cx) < 190 && Math.abs(m.y - cy) < 58)) return scale()
    const focal = Math.round(Math.hypot(h * camera.projectionMatrix.elements[5] / 2, cy - h / 2))
    scale(cx, cy, focal + tr('мрад', 'mrad'), (c, text) => ruler(c, text, focal))
  }
}
