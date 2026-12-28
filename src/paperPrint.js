import { carbonStrokes } from './carbonInk.js'
import { marks, readPencil } from './claimPlan.js'
import { paperCut, paperStock } from './paperStock.js'
import { townPrint } from './paperVignettes.js'

const blue = '#234463', red = '#b23f2b', steel = '#627f85', gold = '#ecab35', ivory = '#fff6d9'

// Millimetres from the upper left, drawn at the size of the actual stock.
// Use the shapes of the illustrations and broken lines of type. The dates,
// measurements, words and anything on the reverse stay in Inspect.
export function inkSheet(canvas, id, s, tray) {
  const [w, h, colour] = paperStock(id), cut = paperCut(id)
  canvas.width = 2 * w
  canvas.height = 2 * h
  const c = canvas.getContext('2d')
  c.scale(2, 2)
  c.lineJoin = c.lineCap = 'round'
  function box(x, y, width, height, ink = blue) {
    c.fillStyle = ink
    c.fillRect(x, y, width, height)
  }
  function line(points, ink = blue, size = 2, fill) {
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    if (fill) {
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    c.strokeStyle = ink
    c.lineWidth = size
    c.stroke()
  }
  function ring(x, y, r, ink = blue, size = 2) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.lineWidth = size
    c.strokeStyle = ink
    c.stroke()
  }
  function seal(x, y, width, height, ink, angle) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.strokeStyle = ink
    c.lineWidth = 2.4
    c.strokeRect(-width / 2, -height / 2, width, height)
    box(-width * .37, -height * .28, width * .74, 3, ink)
    for (let i = -2; i <= 2; i++) box(width * (.16 * i - .05), 0, width * .1, height * .29, ink)
    c.restore()
  }
  function rule(y, ink = steel) {
    box(10, y, w - 20, 1.2, ink)
  }
  function head(ink = blue) {
    box(13, 9, 35, 3, ink)
    box(w - 40, 9, 26, 3, ink)
    rule(16, ink)
    box(w * .22, 22, w * .56, 6, ink)
    rule(34, ink)
  }
  function die(mark, x, y, scale) {
    if (!marks.includes(mark)) return
    for (const stroke of carbonStrokes(mark))
      line(stroke.flatMap(([u, v]) => [x + scale * u, y - scale * v]), blue, 4.4 * scale)
  }
  function signature(start, y) {
    const scale = (w - start - 14) / 256
    box(start, y + 13, w - start - 14, 1, steel)
    let down = false
    c.beginPath()
    for (const point of readPencil(s.pencil) ?? []) {
      if (point === -1) down = false
      else {
        const u = start + scale * (point % 256), v = y + scale * ((point >> 8) - 32)
        if (down) c.lineTo(u, v)
        else { c.moveTo(u, v); c.lineTo(u + .01, v) }
        down = true
      }
    }
    c.lineWidth = 1.9
    c.strokeStyle = blue
    c.stroke()
  }
  function pencil(x, y, length) {
    c.save()
    c.translate(x, y)
    c.rotate(.31)
    line([0, 0, 8, 0, 8, length, 4, length + 11, 0, length], '#6e432b', 1.8, '#fed28b')
    box(1, 1, 6, 6, red)
    box(1, 9, 6, length - 9, gold)
    box(2, 9, 1.5, length - 9, ivory)
    line([3, length + 6, 4, length + 10, 5, length + 6], blue, 1.4)
    c.restore()
  }
  box(0, 0, w, h, '#' + colour.toString(16))
  if (id === 'printout') {
    // The document itself is private to this walker's Inspect view.
    box(12, 10, 48, 3, '#6b6c6f')
    for (const y of [16, h - 17]) box(12, y, w - 29, .7, '#898d90')
    for (let i = 0; i < 8; i++) if (i !== 1) box(12, 26 + 8.5 * i, 65 + (37 * i) % 62, 1.7, '#404147')
    box(12, h - 11, 55, 2, '#888387')
  }
  if (id === 'printout' || id === 'fax' || id === 'reply') {
    for (const y of [23, 76, 129]) line([155, y, 155, y + 3, 158, y + 4], '#897e7c', 1.2)
  }
  if (id === 'printout') return
  if (id === 'fax' || id === 'waybill' || id === 'reply') {
    for (const x of [5, w - 5]) {
      box(x < 10 ? 9 : w - 10, 0, 1, h, '#baac89')
      for (let y = 5; y < h; y += 9) ring(x, y, 1.1, '#817566', 2)
    }
  }
  if (id === 'fax') {
    head()
    const addressed = marks.includes(s.claimMark)
    c.save()
    if (addressed) {
      c.translate(-5, 20)
      c.scale(.64, .64)
    }
    // The lid is propped open by the envelope. The cord trails off to the pencil.
    line([38, 116, 63, 111, 110, 116, 87, 124], '#cabfa7', 1, '#cabfa7')
    for (const x of [55, 83, 102]) ring(x, x === 102 ? 108 : 115, 3, blue, 3)
    line([36, 64, 48, 111, 90, 114, 109, 100, 111, 63], blue, 2.4, '#c2d5ce')
    line([89, 68, 89, 114, 109, 100, 111, 63], blue, 2, '#86a5a4')
    for (const x of [48, 59, 70, 80]) line([x, 78, x + 4, 104], steel)
    line([36, 64, 87, 69, 111, 63, 53, 56], blue, 3, blue)
    line([39, 60, 34, 43, 92, 45, 109, 61, 88, 63], blue, 2.4, '#bed4cf')
    line([42, 48, 83, 50, 90, 58], steel)
    line([54, 66, 80, 68, 78, 84, 51, 81], blue, 2, ivory)
    line([54, 67, 64, 76, 79, 68])
    c.beginPath()
    c.moveTo(83, 66)
    c.bezierCurveTo(88, 29, 135, 45, 118, 60)
    c.bezierCurveTo(109, 68, 118, 49, 128, 67)
    c.stroke()
    pencil(125, 65, 42)
    c.restore()
    const row = addressed ? 125 : 153
    seal(49, row, 63, 35, '#305f93', -.07)
    seal(118, row - 2, 63, 35, red, .07)
    if (addressed) {
      ring(100, 62, 15, blue, 1.4)
      die(s.claimMark, 100, 62, .43)
      box(120, 59, 28, 4)
      signature(84, 89)
      for (let x = 14; x < w - 12; x += 6) box(x, 151, 3, 1, steel)
      if (!s.pinnedDate) {
        box(18, 156, 31, 26)
        box(19, 163, 29, 18, ivory)
        line([24, 169, 27, 166, 27, 178], red, 2.5)
        line([41, 178, 41, 166, 34, 173, 44, 173], red, 2.5)
        box(61, 177, 88, 1, steel)
        box(66, 159, 20, 4)
        for (let i = 0; i < 3; i++) {
          const x = 63 + i * 29
          box(x, i ? 166 : 162, 26, i ? 8 : 12)
          ring(x + 5, 174, 2)
          ring(x + 21, 174, 2)
        }
        box(61, 169, 29, 2, red)
        box(65, 164, 5, 3, ivory)
      }
    }
  } else if (id === 'envelope') {
    const seam = '#b89761'
    line([0, h, w / 2, 17, w, h], seam, 1.8, '#f8e5bc')
    line([0, 1, 78, 51, w, 1], seam, 3, ivory)
    box(58, 12, 40, 4)
    marks.forEach((mark, i) => {
      ring(33 + i * 38, 69, 15, red)
      die(mark, 33 + i * 38, 69, .4)
    })
    pencil(133, 21, 44)
  } else if (id === 'duplicate' || id === 'reply') {
    head()
    const reply = id === 'reply', x = reply ? 40 : 31, y = reply ? 64 : 58
    ring(x, y, reply ? 29 : 21, steel, 1.4)
    if (!tray) die(s.claimMark, x, y, reply ? 1 : .64)
    signature(x + 34, y)
    if (reply) {
      rule(103, '#bc885d')
      seal(58, 140, 78, 41, red, -.07)
      line([w, 126, 106, h, 99, 119], '#b09a69', 1, '#b09a69')
    } else line([w, h - 23, w - 24, h, w - 22, h - 20], steel, 1, ivory)
  } else if (!townPrint(c, id, w, h)) {
    // The rest of the folder is municipal stationery.
    jobPrint({ c, id, cut, w, h, s, tray, box, line, ring, head, seal, rule, die })
  }
  // A compressed fibre line and its light edge survive the small scale.
  if (h > 100 && id !== 'calendarLeaf') {
    box(0, h * .52, w, 1, '#73441d35')
    box(0, h * .52 + 1, w, 1, '#ffffff9c')
  }
  const shade = c.createLinearGradient(0, 0, w, h)
  shade.addColorStop(0, '#fffef038')
  shade.addColorStop(.62, '#00000000')
  shade.addColorStop(1, '#68390036')
  box(0, 0, w, h, shade)
  box(0, h - 2, 2, 2, 'white')
}

function jobPrint({ c, id, cut, w, h, s, tray, box, line, ring, head, seal, rule, die }) {
  const green = '#347765', rust = '#a94731'
  function parcel(x, y, r) {
    box(x - r, y - .72 * r, 2 * r, r * 1.44, '#d8a15d')
    c.strokeStyle = blue
    c.lineWidth = 2.5
    c.strokeRect(x - r, y - .72 * r, 2 * r, 1.44 * r)
    box(x - r, y - 2, 2 * r, 4, ivory)
    box(x - 2, y - .72 * r, 4, 1.44 * r, ivory)
  }
  function peaks(x, y, size) {
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    ring(78, 12, 9, gold, 6)
    line([0, 44, 30, 4, 48, 26, 65, 10, 96, 44], blue, 2, steel)
    line([14, 26, 30, 4, 43, 20, 34, 17, 28, 23, 25, 17], blue, 1.5, ivory)
    line([28, 44, 57, 23, 76, 44], blue, 2, green)
    c.restore()
  }
  if (id === 'mail') {
    head(red)
    if (!tray) die(s.claimMark, 36, 64, .75)
    parcel(101, 59, 22)
    for (let i = 0; i < 4; i++) line([64, 45 + i * 7, 74, 45 + i * 7], red)
  } else if (cut === 'tag') {
    ring(38, 17, 8, '#925323', 5)
    ring(38, 17, 3, '#2e4244', 6)
    box(0, 35, w, 11, id === 'freight' ? rust : green)
    if (id === 'freight') parcel(38, 73, 23)
    else {
      box(26, 54, 24, 18)
      box(30, 58, 16, 10, gold)
      box(13, 64, 50, 32)
      for (const x of [20, 52]) box(x, 64, 4, 32, ivory)
    }
    for (let i = 0; i < 14; i++) box(10 + 4 * i, 104, 1 + i % 3, 13)
  } else if (cut === 'ticket') {
    const dye = id === 'railTicket' ? red : id === 'counterfoil' ? green : blue
    box(0, 0, w, 14, dye)
    for (let y = 17; y < h; y += 7) box(112, y, 2, 4, dye)
    for (let x = 119; x < w - 5; x += 5) box(x, 21, x % 3 + 1, 35, dye)
    if (id === 'benchTicket') {
      if (!tray) die(s.claimMark, 30, 48, .75)
      line([55, 61, 71, 36, 96, 39, 104, 61], blue, 2, steel)
      line([59, 55, 99, 24, 85, 24, 104, 22, 102, 32], rust, 4)
    } else if (id === 'railTicket') {
      box(12, 29, 90, 22, dye)
      for (let i = 0; i < 6; i++) box(16 + i * 14, 33, 9, 9, ivory)
      for (const x of [25, 52, 87]) ring(x, 55, 6, blue, 4)
      box(10, 63, 94, 3)
    } else {
      for (const x of [15, 78]) {
        box(x, 22, 24, 44, dye)
        for (let y = 27; y < 64; y += 9) box(x + 4, y, 16, 4, ivory)
      }
      line([47, 40, 58, 26, 69, 40, 58, 26, 58, 62], blue, 5)
    }
  } else if (cut === 'strip') {
    box(0, 0, w, 7, id === 'rubbing' ? blue : rust)
    for (let x = 8; x < w; x += 5) box(x, h - (x % 2 ? 6 : 10), 1.5, 10, steel)
    if (id === 'meterStrip') line([7, 25, 24, 25, 34, 12, 45, 35, 56, 20, 66, 25, 97, 25], red, 3)
    else for (const x of [13, 37, 61]) ring(x + 4, 23, 8, blue, 4)
  } else if (id === 'postmarks') {
    for (const [y, ink] of [[43, blue], [110, red]]) {
      ring(39, y, 27, ink, 3)
      ring(39, y, 20, ink)
      for (let i = -1; i <= 1; i++) {
        line([55, y + i * 9, 86, y + 5 + i * 9, 121, y + i * 9], ink, 3)
        box(29, y + 6 * i - 1, 20, 2, ink)
      }
    }
  } else if (id === 'receipt') {
    head()
    parcel(49, 75, 30)
    seal(44, 128, 62, 28, red, -.13)
  } else if (id.startsWith('summit') || id === 'carbonCopy') {
    head(green)
    if (id === 'summitSketch') {
      peaks(9, 43, .7)
      peaks(34, 79, .83)
      line([12, 84, 16, 113, 11, 120], red, 2.5)
    } else if (id === 'summitPass') {
      peaks(14, 48, 1.08)
      for (const x of [26, 59, 92]) ring(x, 124, 11, green, 3)
    } else {
      peaks(14, 40, 1.15)
      if (id === 'carbonCopy') {
        box(19, 65, 18, 25)
        box(15, 62, 26, 6, red)
        box(24, 73, 9, 6, ivory)
      }
    }
  } else {
    const order = id === 'workOrder', waybill = id === 'waybill'
    head(order ? green : blue)
    if (order) {
      peaks(17, 44, 1.14)
      for (const x of [31, 57, 83, 109]) {
        box(x, 77, 5, 25, gold)
        box(x, 77, 5, 4, blue)
      }
    } else {
      for (let y = 45; y < 113; y += 15) {
        box(14, y, w * (.2 + y % 4 / 24), 3)
        box(w * .67, y, w * .18, 3, waybill ? green : blue)
        rule(y + 8)
      }
      box(w * .61, 35, 1, 78, steel)
    }
    if (id === 'earnings') {
      if (!tray && s.hasMail && !s.hasNotice) die(s.claimMark, 30, 136, .75)
      box(55, 133, 34, 6, green)
      rule(151)
    } else seal(w * .39, h - 34, w * .48, 32, red, -.08)
  }
}
