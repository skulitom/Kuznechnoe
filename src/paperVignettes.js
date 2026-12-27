import { pelt } from './catCoat.js'
import { hiders } from './hiders.js'

const blue = '#244967', red = '#ac402a', cream = '#fff0ce', gold = '#efb649', mint = '#85bbaa'
const sizes = {
  ownerNote: [132, 138], calendarLeaf: [127, 154], coupons: [76, 126], impressions: [132, 155],
  'tracing-air': [132, 138], 'tracing-call': [132, 138], 'tracing-shift': [132, 138], 'tracing-ice': [132, 138],
}

// The close view adds the handwriting and earned marks.
export function townPrint(c, id, w, h) {
  if (typeof id !== 'string') return false
  const cat = id.startsWith('strip') && hiders.find(({ name }) => name === id.slice(5))
  if (!cat && !Object.hasOwn(sizes, id)) return false
  const size = cat ? [114, 48] : sizes[id]
  c.save()
  c.scale(w / size[0], h / size[1])
  c.lineJoin = c.lineCap = 'round'
  function box(x, y, width, height, ink = blue) {
    c.fillStyle = ink
    c.fillRect(x, y, width, height)
  }
  function dot(x, y, r, ink = blue) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fillStyle = ink
    c.fill()
  }
  function pen(ink, width) {
    c.strokeStyle = ink
    c.lineWidth = width
    c.stroke()
  }
  function line(ink, width, ...points) {
    c.beginPath()
    c.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    if (width) pen(ink, width)
    else {
      c.fillStyle = ink
      c.fill()
    }
  }
  function snowflake(x, y, r) {
    c.save()
    c.translate(x, y)
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3)
      line(blue, 3, 0, 0, 0, -r)
      line(blue, 2.5, -5, 3 - r, 0, 8 - r, 5, 3 - r)
    }
    c.restore()
  }
  if (cat) {
    const paint = pelt(cat.coat, cat.name), ink = '#302832'
    const tint = key => '#' + paint[key].toString(16).padStart(6, '0')
    for (let y = 2; y < 48; y += 6) box(7, y, 1.5, 3, '#af8462')
    const fur = tint('fur'), dark = tint('dark')
    dot(38, 26, 18, ink)
    dot(38, 26, 16.5, fur)
    if (cat.coat === 'patches') dot(31, 20, 9, dark)
    else line(dark, 0, 31, 12, 35, 20, 38, 13, 41, 20, 45, 12)
    for (const side of [-1, 1]) {
      const ear = 38 + side * 15, x = 38 + side * 7
      line(ink, 0, ear, 22, ear + side, 4, x - side * 4, 11)
      line('#e29c87', 0, ear - side * 2, 16, ear - side, 8, x + side, 12)
      if (cat.coat === 'lynx') line(dark, 2, ear, 9, ear + side * 4, 2)
      if (cat.coat === 'soot' || cat.coat === 'chocolate' && side === 1)
        line(cat.coat === 'soot' ? tint('iris') : ink, 2, x - 4, 24, x, 22, x + 4, 24)
      else {
        const y = cat.coat === 'ash' ? 21.5 : 23
        dot(x, 23, 5, ink)
        dot(x, 23, 4, tint('iris'))
        dot(x, y, cat.coat === 'apricot' ? 3.4 : 2.5, ink)
        dot(x - 1, y - 1, 1, 'white')
      }
      dot(38 + side * 3.5, 33, 6.5, tint('muzzle'))
      for (const dy of [-1, 1]) line(ink, 1.4, 38 + side * 8, 33, 38 + side * 22, 33 + dy * 4)
    }
    line(ink, 0, 34, 30, 42, 30, 38, 34)
    dot(74, 26, 6, red)
    for (const [x, y] of [[65, 21], [70, 16], [77, 16], [83, 21]]) dot(x, y, 2.6, red)
  } else if (id === 'ownerNote') {
    c.beginPath()
    c.moveTo(28, 69)
    c.bezierCurveTo(-4, 124, 124, 124, 80, 103)
    c.bezierCurveTo(64, 96, 23, 100, 28, 69)
    pen(red, 6)
    box(50, 31, 60, 24)
    box(77, 37, 26, 6, mint)
    dot(50, 58, 28)
    dot(50, 58, 23, mint)
    line(blue, 0, 35, 48, 43, 54, 57, 54, 65, 48, 62, 68, 50, 73, 38, 68)
    dot(44, 60, 2, cream)
    dot(56, 60, 2, cream)
    line(gold, 4, 23, 32, 13, 23)
    line(gold, 4, 37, 25, 34, 13)
  } else if (id === 'calendarLeaf') {
    box(0, 0, 127, 21)
    for (let x = 5; x < 125; x += 9) box(x, 3, 5, 2, cream)
    line(red, 10, 23, 47, 39, 35, 39, 90)
    line(red, 8, 25, 91, 52, 91)
    line(red, 10, 86, 92, 86, 35, 60, 74, 101, 74)
    box(11, 106, 102, 2, red)
    box(13, 119, 27, 15)
    box(16, 115, 21, 5)
    for (const x of [16, 31]) box(x, 121, 6, 5, cream)
    for (const x of [43, 68]) box(x, 123, 22, 11)
    box(10, 133, 82, 3)
    for (const x of [18, 34, 48, 60, 73, 85]) dot(x, 137, 3)
    box(9, 140, 84, 2)
  } else if (id === 'coupons') {
    snowflake(36, 32, 21)
    for (let x = 5; x < 74; x += 7) box(x, 61, 4, 2, '#966739')
    dot(29, 91, 12, red)
    for (let i = 0; i < 8; i++) {
      const x = Math.cos(i * Math.PI / 4), y = Math.sin(i * Math.PI / 4)
      line(red, 4, 29 + 16 * x, 91 + 16 * y, 29 + 22 * x, 91 + 22 * y)
    }
  } else if (id === 'impressions') {
    for (const y of [19, 110]) box(13, y, 106, 2)
    for (const side of [-1, 1]) {
      const x = 66 + side * 29
      c.beginPath()
      c.moveTo(66, 65)
      c.bezierCurveTo(66 + side * 64, -26, 66 + side * 64, 156, 66, 65)
      pen(blue, 13)
      pen(cream, 5)
      line(blue, 0, x, 54, x + 8, 65, x, 76, x - 8, 65)
      line(red, 3, 66 + side * 5, 36, 66 + side * 8, 27)
    }
  } else {
    for (let k = 8; k < 130; k += 10) {
      box(k, 5, 1, 128, '#c6d1c6')
      box(4, k, 124, 1, '#c6d1c6')
    }
    box(46, 0, 40, 10, '#dece93')
    if (id === 'tracing-air') {
      box(24, 54, 70, 48)
      dot(59, 54, 35)
      dot(59, 54, 29, cream)
      box(37, 39, 44, 12)
      for (let x = 42; x < 80; x += 8) box(x, 42, 3, 6, cream)
      line(red, 4, 61, 56, 54, 64, 63, 64, 56, 74)
      for (let x = 35; x < 94; x += 16) dot(x, 92, 4, mint)
    } else if (id === 'tracing-call') {
      dot(60, 52, 31)
      dot(60, 52, 28, gold)
      line(blue, 0, 44, 71, 76, 71, 71, 99, 49, 99)
      line(blue, 3, 55, 73, 49, 48, 60, 55, 71, 48, 65, 73)
      for (const y of [81, 90]) line(cream, 3, 51, y, 69, y - 3)
      for (const side of [-1, 1]) line(red, 4, 60 + side * 37, 36, 60 + side * 46, 30)
    } else if (id === 'tracing-shift') {
      dot(89, 31, 16, gold)
      dot(97, 25, 14, cream)
      box(16, 50, 94, 51)
      box(20, 54, 86, 43, mint)
      dot(46, 75, 18, cream)
      line(red, 4, 46, 75, 35, 64)
      dot(46, 75, 4)
      dot(87, 65, 5, red)
      dot(87, 83, 8)
    } else {
      snowflake(88, 32, 18)
      box(14, 94, 91, 11, '#9ecbdc')
      box(25, 54, 53, 42, '#51816c')
      box(22, 48, 59, 10)
      box(40, 69, 21, 12, mint)
      line(blue, 4, 25, 62, 17, 79, 22, 101, 79, 101, 86, 79, 78, 62)
      line(blue, 5, 95, 93, 110, 93)
    }
  }
  c.restore()
  return true
}
