import { away } from './sheet.js'

// One casting, seen from the lane. The four rows of shallow facets meet
// along short horizontal ridges. The frame projects beyond the pattern.
const ridge = [0, 1, 5, 0, 5, 4, 1, 2, 5, 2, 3, 4, 2, 4, 5, 3, 0, 4]

export function castPanel(half, foot, emit) {
  const edge = half - 0.008, lip = edge - 0.084, face = lip - 0.059
  const rect = (x, lo, hi, d) => [[-x, lo, d], [x, lo, d], [x, hi, d], [-x, hi, d]]
  const rim = rect(edge, 0.205, 2.15, 0.126)
  const inside = rect(lip, 0.294, 2.06, 0.126)
  const recess = rect(face, 0.376, 1.978, 0.033)
  const back = rect(edge, 0.205, 2.15, -0.092)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    emit([rim[i], rim[j], inside[j], inside[i]])
    emit([inside[i], inside[j], recess[j], recess[i]])
    emit([back[i], back[j], rim[j], rim[i]])
  }
  emit(back.reverse())
  emit(rect(edge, foot, 0.205, 0.069))
  emit(rect(edge, foot, 0.205, -0.069).reverse())
  const point = (col, row, d = 0.033) => [-face + 2 * face * col / 7, 0.376 + 1.602 * row / 4, d, col / 7, row / 4]
  for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) {
    emit([
      point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1),
      point(i + 0.33, j + 0.5, 0.066), point(i + 0.67, j + 0.5, 0.066),
    ], ridge)
  }
}

// A stretched coil and the straight strand it hangs from share the
// town's existing line batch. Terminate each coil on the joint pin.
export function wallWire(half, local, box, cable, leftRise, rightRise, first) {
  const steel = 0x49443e
  // The concrete steps down the bank. Lift the end of the lower coil
  // to the same attachment as its uphill neighbour.
  const pin = (u, rise) => box(u, 2.302 + rise / 2, 0, 0.027, 0.346 + rise, 0.028, steel)
  if (first) pin(-half, leftRise)
  pin(half, rightRise)
  const turns = Math.max(1, Math.round(half * 3.25))
  let prev = local(-half, 2.32 + leftRise, 0)
  const last = local(half, 2.32 + rightRise, 0)
  cable(prev, last, steel)
  for (let k = 0; k <= 12 * turns; k++) {
    const a = k * Math.PI / 6, t = k / (12 * turns)
    const taper = Math.min(1, k / 4, (12 * turns - k) / 4)
    const u = half * (2 * t - 1) + 0.095 * Math.sin(a) - 0.165 * Math.cos(a) * taper
    const h = 2.32 + (1 - t) * leftRise + t * rightRise + 0.166 * Math.sin(a)
    const w = 0.163 * Math.cos(a)
    const next = local(u, h, w)
    cable(prev, next, steel)
    if (k % 4 === 2) cable(local(u - 0.024, h + 0.029, w), local(u + 0.022, h - 0.026, w), steel)
    prev = next
  }
  cable(prev, last, steel)
}

// Hand-drawn strokes from the wall photo. The black paint overlaps a
// faded red last line. Using a single transparent map keeps the lettering
// continuous over the ridges without a second layer of geometry.
const strokes = {
  К: 'M4 0 L9 103 M62 9 Q35 32 8 61 L64 98',
  Р: 'M9 104 L4 2 Q90 4 28 51 L8 56',
  И: 'M3 1 L8 101 C24 88 46 15 65 2 L54 102',
  З: 'M4 27 Q35 -8 53 6 Q65 18 30 48 C93 23 49 98 9 100 L7 85',
  С: 'M54 19 Q62 4 42 2 C-13 -10 -9 149 53 78',
  А: 'M3 99 Q18 26 37 3 L68 102 M12 58 Q37 49 55 55',
  Н: 'M6 3 L7 101 M58 0 L55 102 M6 44 Q49 57 56 42',
  Е: 'M64 5 L8 2 L5 96 Q21 104 59 96 M7 55 Q21 47 51 50',
  Т: 'M0 8 Q29 0 66 6 M33 8 L36 102',
  О: 'M32 6 C-10 -5 -8 101 28 98 C72 106 89 0 27 5',
  П: 'M6 101 L6 4 L56 2 L61 99',
  В: 'M6 99 L10 13 C64 -20 59 33 12 47 C85 20 66 99 8 97',
  У: 'M3 4 L34 50 M64 1 L15 102',
  Ю: 'M5 4 L3 103 M6 59 L28 58 M49 7 C22 -2 13 99 45 99 C72 102 84 8 48 7',
  Ш: 'M6 3 L3 94 L65 100 L62 1 M35 12 L34 89',
  Д: 'M0 106 L4 78 L64 74 L69 102 M14 75 L38 4 L54 72',
  Ь: 'M9 1 L7 100 C84 87 60 32 10 57',
  Г: 'M8 100 L4 9 Q22 17 60 3',
}

export function wallPaint(surface) {
  return away(surface, 'wallPaint')(1536, 896, c => {
    let seed = 9413
    const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    const black = '#17131a'
    c.lineCap = c.lineJoin = 'round'
    function spray(path, paint) {
      c.strokeStyle = c.fillStyle = c.shadowColor = paint
      c.shadowBlur = 16
      c.lineWidth = 16
      c.globalAlpha = 0.19
      c.stroke(path)
      c.shadowBlur = 3
      for (let j = 0; j < 13; j++) {
        c.save()
        c.translate(rand() * 6 - 3, rand() * 5 - 2.5)
        c.globalAlpha = 0.115
        c.lineWidth = 4 + rand() * 6
        c.stroke(path)
        c.restore()
      }
      c.shadowBlur = 0
      c.lineWidth = 10
      // Start a run only where the can has passed over the concrete.
      for (let j = 0; j < 28; j++) {
        const x = rand() * 63, y = rand() * 100
        const p = c.getTransform().transformPoint({ x, y })
        if (!c.isPointInStroke(path, p.x, p.y)) continue
        c.globalAlpha = 0.46 + rand() * 0.39
        if (paint === black) c.fillRect(x, y, 1.65, 6 + 0.5 * (j % 20))
        c.beginPath()
        c.moveTo(x - 1.65, y)
        c.lineTo(x + rand() * 2 - 1, y + 7 + rand() ** 2 * 28)
        c.lineTo(x + 1.65, y)
        c.fill()
      }
    }
    function line(text, x, y, spacing, height, slope, ink = '#cd372b') {
      for (const letter of text) {
        if (letter !== ' ') {
          c.save()
          c.translate(x, y + 13 * (rand() - 0.5))
          c.rotate((rand() - 0.5) * 0.17)
          c.transform(spacing / 87, 0, (rand() - 0.54) * 0.24, height * (0.0095 + rand() * 0.001), 0, 0)
          spray(new Path2D(strokes[letter]), ink)
          c.restore()
        }
        x += spacing * (letter === ' ' ? 0.55 : 1)
        y += slope
      }
    }
    // Old red overspray has collected along the joints and run down
    // the left edge of the recess.
    c.save()
    c.lineWidth = 8
    c.shadowColor = c.strokeStyle = '#9a3323'
    c.globalAlpha = 0.24
    c.shadowBlur = 13
    c.stroke(new Path2D('M8 175 L20 755 M0 224 L324 220 M37 680 L801 662 M217 29 L225 149 M461 0 L459 130'))
    c.restore()
    line('КРИЗИСА', 114, 66, 126, 143, -2)
    line('НЕТ', 53, 239, 107, 130, 4)
    line('ОНИ ПРОСТО', 38, 417, 121, 117, -4)
    line('ВОРУЮТ НАШИ', 69, 582, 119, 122, -5)
    line('ДЕНЬГИ', 124, 759, 122, 137, -4, '#913725')
    c.save()
    c.transform(1.47, -0.09, -0.04, 1.48, 158, 750)
    spray(new Path2D('M534 104 C500 74 549 -15 580 2 C612 23 589 90 547 108 Z M533 94 L574 19 L581 97 M535 63 L592 60'), black)
    c.restore()
    line('ДЕНЬГИ', 159, 751, 117, 134, -6, black)
    // Broken spray around the contours and pinholes in the paint.
    const image = c.getImageData(0, 0, c.canvas.width, c.canvas.height)
    const pixels = image.data
    for (let i = 3; i < pixels.length; i += 4) {
      if (!pixels[i]) continue
      const worn = rand()
      pixels[i] *= worn < 0.05 ? 0.22 : 0.77 + 0.33 * worn
      if (rand() < 0.08) {
        const j = i + 4 * (Math.floor(rand() * 17) - 8 + (Math.floor(rand() * 17) - 8) * image.width)
        if (pixels[j] < 45) pixels.copyWithin(j - 3, i - 3, i + 1)
      }
    }
    c.putImageData(image, 0, 0)
  }, { willReadFrequently: true })
}
