import { face } from './classicPrint.js'
import { classics, packs } from './classicRange.js'

// Umka serves the same open wafer cup as the one in the freezer at Everest.
export function waferCup(t, x, y, size) {
  const { g } = t
  g.save()
  g.translate(x, y)
  g.scale(size / 87, size / 87)
  g.translate(-48, -99)
  t.shape('#efaa4a', [23, 43], [72, 43], [66, 99], [30, 99])
  for (const x of [28, 40, 55, 67]) t.line('#ffd493', 2, [x, 46], [48 + .73 * (x - 48), 96])
  for (const y of [65, 83]) t.line('#a86626', 2, [25 + (y - 60) / 8, y], [70 - (y - 60) / 8, y])
  t.disc(48, 41, 23, '#ffefcd', 29)
  t.disc(43, 37, 17, '#fffcee', 23)
  t.rect(20, 43, 55, 10, '#e59731')
  t.rect(20, 43, 55, 4, '#ffd580')
  g.restore()
}

// A small print of the wrapper inside the freezer. Keep its proportions
// even in the narrow column beside the price.
export function icePicture(t, id, x, y, width, height, tilt = 0) {
  if (id === 'stakan') return waferCup(t, x, y + height / 2, height)
  const { g } = t
  const [a, b] = packs[classics.ice[id][3]].face
  const scale = Math.min(width / a, height / b), w = a * scale, h = b * scale
  g.save()
  g.translate(x, y)
  g.rotate(tilt)
  g.translate(-w / 2, -h / 2)
  t.rect(w * .035, h * .04, w, h, '#142f5355')
  g.beginPath()
  g.rect(0, 0, w, h)
  g.clip()
  g.textBaseline = 'alphabetic'
  face(g, id, 'ice', w, h)
  g.restore()
}
