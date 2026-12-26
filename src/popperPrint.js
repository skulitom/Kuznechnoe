import * as T from 'three'
import { late } from './liquid.js'
import { papers, popperBands, popperTall } from './popperPlan.js'

// Two impressions of the same paper label, one facing each side of the tube.
// A narrow blank strip at the foot of the sheet supplies the unprinted card.
let paint
export function popperPrint() {
  if (paint) return paint
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 528
  const g = canvas.getContext('2d')
  const ink = color => '#' + color.toString(16).padStart(6, '0')
  const stripe = (y, h, color) => {
    g.fillStyle = color
    g.fillRect(0, y, 384, h)
  }
  stripe(0, 528, 'white')
  for (const [from, to, color] of popperBands) {
    stripe(Math.floor(512 * (1 - to / popperTall)), Math.ceil(512 * (to - from) / popperTall) + 1, ink(color))
  }
  for (const y of [21, 130, 155, 308, 336, 486]) stripe(y, 3, '#ffde8c')
  for (const y of [27, 125, 161, 303, 341, 480]) stripe(y, 2, '#9d2631')
  for (let i = 0; i < 88; i++) {
    g.save()
    g.translate((i * 149 + 15) % 384, (i * 73) % 95 + (i % 2 ? 362 : 30))
    g.rotate(i * 2.4)
    g.fillStyle = ink(papers[(i * 3 + 1) % 8])
    g.fillRect(-3, -6, 6, 12)
    g.restore()
  }
  for (const x of [96, 288]) {
    g.save()
    g.translate(x, 228)
    // A many-pointed flash behind a little blue star.
    for (const [r, n, fill, turn] of [[40, 12, '#e49c24', 0], [25, 5, '#23537e', -.19], [11, 5, '#ffefd0', -.19]]) {
      g.beginPath()
      for (let j = 0; j <= 2 * n; j++) {
        const a = Math.PI * j / n + turn, d = r * (j % 2 ? .41 : 1)
        g.lineTo(d * Math.sin(a), -27 - d * Math.cos(a))
      }
      g.fillStyle = fill
      g.fill()
    }
    for (let j = 0; j < 16; j++) {
      g.fillStyle = ink(papers[j % 5])
      g.beginPath()
      g.arc((j % 2 ? -1 : 1) * (42 + 39 * (j * .618 % 1)), (j * 17) % 52 - 51, 3 + j % 3, 0, Math.PI * 2)
      g.fill()
    }
    g.rotate(-.095)
    g.textAlign = 'center'
    g.font = '900 34px sans-serif'
    g.fillStyle = '#d63a35'
    g.fillText('ХЛОПУШКА', 0, 32, 138)
    g.fillStyle = '#22557a'
    g.font = 'bold 14px sans-serif'
    g.fillText('К О Н Ф Е Т Т И', 0, 55, 109)
    g.restore()
  }
  // Overlap at the glue line and small skips in the red ink.
  stripe(508, 4, '#c57f1e')
  g.fillStyle = '#64152058'
  g.fillRect(0, 0, 3, 512)
  for (let i = 1; i < 1900; i++) {
    g.fillStyle = i % 2 ? '#fffad924' : '#5a192111'
    g.fillRect(384 * (i * .618034 % 1), 510 * (i * .41421 % 1), 1 + i % 2, 1)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return paint = new T.MeshLambertMaterial({ userData: late, vertexColors: true, map, side: T.DoubleSide })
}
