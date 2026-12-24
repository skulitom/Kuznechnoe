import { away } from './sheet.js'

// A shared wrap for the four faces of the taper. Keep this grain independent
// of the seed for the village trees and gardens.
export function lampConcrete(surface) {
  return away(surface, 'lampConcrete')(512, 2048, concrete)
}
function concrete(c, w, h) {
  let seed = 571
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  c.fillStyle = '#a7a69e'
  c.fillRect(0, 0, w, h)
  const foot = h * 0.754
  c.fillStyle = '#e2ded3'
  c.fillRect(0, foot, w, h - foot)
  c.save()
  c.beginPath()
  c.rect(0, foot, w, h - foot)
  c.clip()
  c.strokeStyle = '#373738'
  c.lineWidth = 33
  // Two full stripe intervals around the post keep the UV seam continuous.
  const stride = 98
  for (let y = foot + 69; y < h + 2 * stride + 33; y += stride) {
    c.beginPath()
    c.moveTo(-10, y + 10 * 2 * stride / w)
    c.lineTo(w + 10, y - (w + 10) * 2 * stride / w)
    c.stroke()
  }
  c.restore()
  for (let x = 0; x < w; x += w / 4) {
    c.fillStyle = 'rgba(44,38,34,.22)'
    c.fillRect(x, 0, 3, h)
    c.fillStyle = 'rgba(255,249,224,.25)'
    c.fillRect(x + w / 4 - 4, 0, 4, h)
  }
  for (let i = 0; i < 2400; i++) {
    c.fillStyle = 'rgba(58,48,39,.035)'
    c.fillRect(random() * w, random() * h, random() * 12, random() * 197)
  }
  for (let i = 0; i < 34000; i++) {
    c.fillStyle = i % 3 ? 'rgba(44,39,37,.18)' : 'rgba(255,250,232,.22)'
    c.fillRect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 4)
  }
}
