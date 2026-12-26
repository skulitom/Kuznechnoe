import { streetName, tr } from './language.js'

// A scan through the footprint keeps the number inside L-shaped blocks.
export function houseNumber(ring, number) {
  const zs = ring.map(p => p[1]), top = Math.min(...zs), bottom = Math.max(...zs)
  let best
  for (const f of [.5, .3, .7, .15, .85]) {
    const z = top + f * (bottom - top)
    const intersections = []
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = ring[i], [a, b] = ring[(i + 1) % ring.length]
      if ((y > z) !== (b > z)) intersections.push(x + (a - x) * (z - y) / (b - y))
    }
    intersections.sort((a, b) => a - b)
    for (let i = 1; i < intersections.length; i += 2) {
      const left = intersections[i - 1], right = intersections[i]
      const clearance = Math.min(right - left, 2 * Math.min(z - top, bottom - z))
      if (!best || clearance > best.clearance) best = { number, clearance, x: (left + right) / 2, z }
    }
  }
  return best
}

const waterNames = [
  [-859, -1380, 'Ратное · Окунёвка', 'Ratnoye · Okunovka'],
  [1404, 946, 'Кузнечное', 'Kuznechnoe'],
]

export function mapText(c, point, scale, runs, numbers, peaks, { space, focus, streetLabel, mark, signed, labelledPeaks, fog }) {
  // What nobody has seen yet has no name either.
  const known = fog?.known ?? (() => true)
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const print = (text, x, y, a, ink, outline, weight) => {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.strokeStyle = outline
    c.fillStyle = ink
    c.lineWidth = weight
    c.strokeText(text, 0, 0)
    c.fillText(text, 0, 0)
    c.restore()
  }
  if (scale >= .48) {
    c.font = 'italic 520 14px "Onest Variable", sans-serif'
    for (const [x, z, ru, en] of waterNames) {
      if (!known(x, z)) continue
      const name = tr(ru, en), [u, v] = point(x, z)
      const width = c.measureText(name).width
      if (width < 182 * scale && space.reserve(u, v, width + 5, 20))
        print(name, u, v, 0, '#235b75', '#a0d7e3', 3)
    }
  }
  // The tops with a notebook, as on any map of hills: a triangle and the height. One that has been
  // signed is filled in.
  for (const { id, x, z, high, name } of peaks) {
    const [u, v] = point(x, z)
    if (!known(x, z) || u < -20 || v < -20 || u > innerWidth + 20 || v > innerHeight + 20) continue
    c.beginPath()
    c.moveTo(u, v - 7)
    c.lineTo(u + 6.5, v + 4.5)
    c.lineTo(u - 6.5, v + 4.5)
    c.closePath()
    c.lineWidth = 5
    c.strokeStyle = '#fffef4'
    c.stroke()
    c.fillStyle = signed?.has(id) ? '#7a4a24' : '#fffef4'
    c.fill()
    c.lineWidth = 1.8
    c.strokeStyle = '#7a4a24'
    c.stroke()
    c.font = '680 12px "Onest Variable", sans-serif'
    const width = c.measureText(high).width
    if (space.reserve(u + 11 + width / 2, v, width, 14, 2)) print(high, u + 11 + width / 2, v, 0, '#5d3819', '#fffef4', 3.5)
    if (scale < .5 || labelledPeaks?.has(id) || mark?.x === x && mark.z === z) continue
    const text = tr(...name)
    c.font = 'italic 560 12px "Onest Variable", sans-serif'
    if (space.reserve(u, v + 17, c.measureText(text).width, 15, 2)) print(text, u, v + 17, 0, '#5d3819', '#fffef4', 3.5)
  }
  const used = new Map()
  if (streetLabel) {
    const { text, u, v, angle } = streetLabel
    c.font = '700 14px "Onest Variable", sans-serif'
    print(text, u, v, angle, '#073d53', '#def6ff', 4)
    used.set(focus.ru, [[u, v]])
  }
  for (const { name, length, width, sample } of runs) {
    const active = focus?.lines && focus.ru === name
    if ((!active && scale < (width < 5 ? .89 : .36)) || length * scale < 48) continue
    const text = streetName(name)
    const size = active ? 14 : (width >= 5 ? 12.5 : 11.5)
    c.font = (active ? 700 : 570) + ' ' + size + 'px "Onest Variable", sans-serif'
    const w = c.measureText(text).width + 8
    if (length * scale < w) continue
    const count = Math.max(1, Math.floor(length * scale / Math.max(155, w)))
    const r = w / (2 * scale)
    // Try several points on long runs so a pin cannot erase a whole street.
    for (let i = 0; i < count; i++) {
      const d = length * (i + .5) / count
      const at = sample(d), [u, v] = point(...at)
      if (u < 0 || v < 0 || u > innerWidth || v > innerHeight || !known(...at)) continue
      if (used.get(name)?.some(([x, y]) => Math.hypot(u - x, v - y) < 330)) continue
      const [x1, y1] = sample(d - r), [x2, y2] = sample(d + r)
      if (Math.hypot(x2 - x1, y2 - y1) < r * 1.87) continue
      let a = Math.atan2(y2 - y1, x2 - x1)
      if (Math.cos(a) < 0) a += Math.PI
      const ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a))
      if (!space.reserve(u, v, w * ca + 16 * sa, w * sa + 16 * ca)) continue
      if (!used.has(name)) used.set(name, [])
      used.get(name).push([u, v])
      print(text, u, v, a, active ? '#073d53' : '#48504d', active ? '#def6ff' : '#fffef4', 3.5)
    }
  }
  c.font = '650 11px "Onest Variable", sans-serif'
  if (scale >= 1.22) for (const { number, clearance, x, z } of numbers) {
    const [u, v] = point(x, z)
    if (u < 0 || v < 0 || u > innerWidth || v > innerHeight) continue
    if (clearance * scale < 12 || !known(x, z) || !space.reserve(u, v, c.measureText(number).width + 5, 15, 2)) continue
    print(number, u, v, 0, '#493d37', '#f1e6da', 2.6)
  }
  if (!mark) return
  const [u, v] = point(mark.x, mark.z)
  for (const [ink, weight] of [['#fffef4', 7], ['#b3301f', 3.2]]) {
    c.beginPath()
    c.arc(u, v, 13, 0, 2 * Math.PI)
    c.lineWidth = weight
    c.strokeStyle = ink
    c.stroke()
  }
  c.font = '700 14px "Onest Variable", sans-serif'
  print(tr(...mark.name), u, v - 27, 0, '#8f2416', '#fffef4', 4)
}
