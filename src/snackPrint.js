import { snacks } from './marketRange.js'
import { tools } from './sheet.js'

// Neighbours of the photographed curry packet. The same drawing is used
// at both resolutions, on the snack shelf and on a packet in hand.
const tau = 2 * Math.PI
function crisp({ g, disc, line }, i) {
  disc(1, 2, 32, '#8a3b15', 20)
  disc(0, 0, 32, '#f39834', 20)
  disc(-1, -1, 30, i % 2 ? '#ffe37d' : '#ffcc43', 18)
  for (let j = -4; j <= 4; j++) {
    const h = Math.sqrt(26 ** 2 - (j * 6) ** 2) * .58
    line('#fff4a3', 2.1, [6 * j - 2, -h], [6 * j + 1, 0], [6 * j - 1, h])
  }
  g.beginPath()
  g.ellipse(-2, 0, 28, 17, 0, Math.PI * 1.08, Math.PI * 1.77)
  g.lineWidth = 2
  g.strokeStyle = '#fff6bb'
  g.stroke()
}

function toast({ shape, disc }, i) {
  shape('#5f2915', [-22, -8], [16, -11], [24, -5], [24, 8], [-15, 11], [-22, 4])
  shape('#97431b', [-14, -1], [23, -5], [23, 7], [-14, 10])
  shape('#e99834', [-22, -8], [16, -11], [23, -5], [-15, -1])
  shape('#f2ac4b', [-21, -7], [-15, -1], [-15, 9], [-21, 4])
  for (let k = 0; k < 16; k++) {
    const x = -14 + (19 * k + 5 * i) % 33
    disc(x, -8 + (7 * k + 6 * i) % 16 - x / 11, .9, ['#713013', '#ffdea1', '#f5b250'][k % 3])
  }
}

function flavour(t, key) {
  const { shape, disc, line } = t
  if (key === 'cheese') {
    shape('#c8721c', [112, 161], [159, 141], [166, 163], [113, 181])
    shape('#ffe580', [112, 161], [141, 132], [159, 141])
    shape('#ffc531', [113, 162], [158, 143], [162, 161], [114, 178])
    for (const [x, y, r] of [[127, 166, 4], [150, 155, 5], [141, 164, 2.5], [142, 142, 3]])
      disc(x, y, r, '#e38a26')
  } else if (key === 'garlic') {
    line('#97a744', 6, [138, 155], [143, 127])
    for (const k of [-1, 1, 0]) {
      const x = 138 + k * 11, y = 153 + (k ? 0 : 4)
      disc(x, y, 13, '#ae7773', 19, -.27 * k)
      disc(x - 1, y - 2, 11, '#fff8dd', 18, -.27 * k)
      disc(x + 4, y + 2, 3, '#e7cdab', 12, -.27 * k)
    }
  } else if (key === 'onion') {
    for (let k = 0; k < 5; k++)
      line(k % 2 ? '#41722d' : '#9abd57', 4, [139, 164], [152 + k * 6, 124 + k * 5])
    disc(129, 160, 26, '#a9cada', 16)
    disc(129, 152, 28, '#fffcf3', 17)
    disc(132, 149, 19, '#f1e1c7', 11)
    disc(130, 151, 18, 'white', 10)
    for (let k = 0; k < 7; k++) {
      const x = 114 + k * 5, y = 149 + 6 * Math.cos(k * 2)
      line('#4a8438', 3, [x, y], [x + 3, y + 4])
    }
  } else if (key === 'lime') {
    disc(140, 153, 29, '#477628')
    disc(139, 152, 26, '#ecfda0')
    for (let i = 0; i < 9; i++) {
      const point = a => [139 + Math.cos(a) * 22, 152 + Math.sin(a) * 22]
      const a = i * tau / 9
      shape(i % 3 ? '#a0cb3f' : '#bfdf51', [139, 152], point(a), point(a + .31), point(a + .59))
    }
  } else if (key === 'salt') {
    for (let i = 0; i < 24; i++) {
      const x = 138 + 23 * Math.sin(i * 2.4) * (1 - i / 26), y = 167 - i * 1.15 + Math.cos(i * 2.4) * 6
      shape('#a2c6d9', [x - 7, y], [x + 1, y - 5], [x + 8, y], [x + 6, y + 7], [x - 6, y + 6])
      shape(i % 2 ? 'white' : '#ddf6fa', [x - 7, y], [x + 1, y - 5], [x + 8, y], [x, y + 3])
    }
  } else if (key === 'crab') {
    for (const k of [1, -1]) {
      for (let i = 0; i < 3; i++) line('#ffd591', 4, [140, 153], [140 + k * (24 + i * 4), 153 + 5 * i], [140 + k * (20 + i * 5), 163 + 5 * i])
      line('#f9b058', 6, [140, 157], [140 + k * 28, 150], [140 + k * 28, 140])
      const x = 140 + k * 27
      disc(x, 136, 10, '#fff2c1', 11)
      shape('#db4b21', [x - 6, 124], [x + 3, 138], [x + 5, 124])
    }
    disc(140, 154, 24, '#ffe6b3', 16)
    disc(140, 152, 21, '#ea5122', 14)
    for (const x of [132, 148]) disc(x, 143, 3, '#552712')
  } else if (key === 'bbq') {
    disc(138, 163, 31, '#501914', 14)
    disc(138, 157, 31, '#ab4120', 16)
    disc(137, 155, 28, '#f27433', 14)
    for (let i = 0; i < 4; i++) line('#803218', 4, [118 + i * 10, 149], [129 + i * 10, 162])
    for (const x of [130, 142, 154]) line('#ffeecd', 2, [x, 136], [x - 3, 130], [x, 125])
  }
}

export function crispGarnish(g, key) {
  g.save()
  g.translate(7, 58)
  flavour(tools(g), key)
  g.restore()
}

// The hanging bags share a seal and a peg slot. Draw the actual snack
// below the name so peanuts, croutons and paprika puffs read at a distance.
export function hangingSnack(g, key) {
  const t = tools(g), { disc, line, shape } = t
  g.save()
  disc(100, 156, 82, '#63210842', 43)
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4, r = 69 - 3.5 * i
    g.save()
    g.translate(100 + r * Math.cos(a), 156 + .55 * r * Math.sin(a))
    g.rotate(1.37 * i)
    if (key === 'cheesePuff') {
      disc(1, 1, 15, '#a34312')
      disc(0, 0, 14, i % 2 ? '#f68c18' : '#f5a523')
      disc(-4, -4, 9, '#ffcf50')
      for (let j = 0; j < 13; j++)
        disc(12 * Math.cos(2.4 * j) * j / 13, 12 * Math.sin(2.4 * j) * j / 13, 1.4, j % 3 ? '#e77c1b' : '#fff3a9')
    } else if (key === 'peanuts') {
      disc(1, 2, 17, '#925024', 9)
      disc(0, 0, 17, i % 2 ? '#edb963' : '#df9d47', 8)
      line('#a9672d', 2, [-15, -1], [-4, 1], [7, 0], [14, -1])
      line('#ffe5a2', 2.6, [-12, -4], [-2, -5], [10, -4])
    } else toast(t, i)
    g.restore()
  }
  if (key === 'garlic') {
    g.translate(7, 19)
    flavour(t, 'garlic')
  } else if (key === 'cheesePuff') {
    shape('#d32811', [119, 189], [142, 163], [157, 181], [173, 189])
    shape('#fa6c24', [119, 189], [142, 163], [146, 178])
  }
  g.restore()
}

export function pegSlot(g) {
  const { disc, line } = tools(g)
  for (const [y, color] of [[11, '#fff8db'], [9, '#312b26']]) {
    line(color, 5, [88, y], [112, y])
    disc(100, y - 1, 4, color)
  }
}

export function snackFace(g, index, w, h) {
  const [, title, base, stripe, filling] = snacks[index]
  const t = tools(g), { disc, rect, text } = t
  g.save()
  g.scale(w / 200, h / 216)
  g.beginPath()
  g.rect(0, 0, 200, 216)
  g.clip()
  rect(0, 0, 200, 216, base)
  for (let i = 0; i < 28; i++) {
    const angle = i * tau / 28
    t.shape('#fff1', [88, 138], ...[angle, angle + .078].map(a => [88 + 188 * Math.cos(a), 138 + 188 * Math.sin(a)]))
  }
  disc(90, 129, 75, '#57270745', 47)
  for (let i = 0; i < (index ? 13 : 6); i++) {
    g.save()
    const a = i * 2.4, r = 52 - i * (index ? 4 : 10)
    g.translate(86 + r * Math.cos(a), 128 + .64 * r * Math.sin(a))
    g.rotate(1.71 * i - .17)
    if (index) toast(t, i)
    else crisp(t, i)
    g.restore()
  }
  flavour(t, filling)
  g.save()
  g.translate(100, 49)
  g.rotate(-.065)
  const name = index ? 'СУХАРИКИ' : 'ЧИПСЫ'
  text(name, 1, 0, 'italic bold 43px Georgia', '#491e1b', 156)
  text(name, 0, -3, 'italic bold 43px Georgia', '#fff6c5', 156)
  rect(-100, 20, 200, 29, '#ffe8aa')
  rect(-100, 22, 200, 25, stripe)
  text(index ? title.toUpperCase() : 'С СОЛЬЮ', 0, 35, 'bold 21px Arial', '#fff', 143)
  g.restore()
  text('60 г', 143, 190, 'bold 16px Arial', 'white', 35)
  for (const y of [0, 204]) {
    rect(0, y, 200, 12, stripe)
    for (let x = 0; x < 200; x += 4) {
      rect(x, y, 1, 12, '#fff8')
      rect(x + 2, y, 1, 12, '#0005')
    }
  }
  const sheen = g.createLinearGradient(0, 0, 200, 0)
  for (const [a, color] of [[0, '#0005'], [.13, '#fff4'], [.28, '#fff0'], [.82, '#fff0'], [.92, '#fffb'], [1, '#0006']])
    sheen.addColorStop(a, color)
  rect(0, 0, 200, 216, sheen)
  g.restore()
}
