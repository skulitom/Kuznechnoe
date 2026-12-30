import { paintEnd } from './shelfLids.js'
import { range } from './marketRange.js'
import { away } from './sheet.js'

// One texture for the new packages and their matching shelf tickets.
// The lettering, food illustrations and metallic printing are drawn locally.
const size = 2048, width = 200, height = 260, stride = 336
// The last row of the sheet has three unused cells before the side panels.
const closures = ['jar', 'pet', 'glass', 'can']
export function groceryPrint(surface) {
  const slots = new Map()
  for (const [family, items] of Object.entries(range)) {
    for (const [key, product] of Object.entries(items)) {
      const x = slots.size % 10 * width, y = Math.floor(slots.size / 10) * stride
      const rect = (v, h) => [(x + 2) / size, (y + v + 2) / size, 196 / size, (h - 4) / size]
      slots.set(key, { family, product, x, y, wrap: rect(0, height), ticket: rect(264, 68) })
    }
  }
  const lids = {}
  for (const [i, key] of closures.entries()) lids[key] = [(1204 + 134 * i) / size, 1684 / size, 128 / size, 160 / size]
  const map = away(surface, 'groceryPrint')(size, size, function* (c) {
    // A narrow strip shades the shelf from the back panel out to its lip.
    const shade = c.createLinearGradient(0, 2016, 0, 2048)
    for (const [t, col] of [[0, '#332e2b'], [0.63, '#645956'], [0.83, '#99908d'], [1, '#e1e0db']])
      shade.addColorStop(t, col)
    c.fillStyle = shade
    c.fillRect(0, 2016, 2048, 32)
    let index = 0
    for (const [key, { family, product, x, y }] of slots) {
      const [brand, flavour, color, price, fruit] = product
      c.save()
      c.translate(x, y)
      c.save()
      c.beginPath()
      c.rect(0, 0, width, height)
      c.clip()
      wrapper(c, family, key, brand, flavour, color, fruit)
      c.restore()
      c.translate(0, 264)
      ticket(c, brand, flavour, price, index++ % 5 === 0 || key === 'redApple')
      c.restore()
      yield
    }
    for (const [key, [u, v]] of Object.entries(lids)) paintEnd(c, key, u * size, v * size, 128)
    // Reserve the last cell for the side panels of the cartons and biscuit boxes.
    c.save()
    c.translate(1800, 1680)
    c.fillStyle = '#fffcf3'
    c.fillRect(0, 0, 200, 260)
    c.fillStyle = '#293448'
    c.font = 'bold 11px Arial'
    c.fillText('ПИЩЕВАЯ ЦЕННОСТЬ', 14, 27)
    for (let i = 0; i < 6; i++) {
      c.fillRect(14, 36 + i * 14, 172, 1)
      c.fillRect(14, 42 + i * 14, 53 + i * 8, 3)
      c.fillRect(148, 42 + i * 14, 32, 3)
    }
    for (let i = 0; i < 9; i++) c.fillRect(14, 125 + i * 6, i % 4 === 1 ? 132 : 170, 2)
    for (let i = 0; i < 49; i++) c.fillRect(17 + i * 2.5, 197, i % 3 ? 1 : 2, 39)
    c.font = 'bold 18px Arial'
    c.fillText('EAC', 146, 233)
    c.restore()
  })
  return { map, slots, lids }
}

function ticket(c, brand, flavour, price, offer) {
  c.fillStyle = offer ? '#ffda40' : '#fffef9'
  c.fillRect(0, 0, 200, 68)
  c.fillStyle = offer ? '#cf2419' : '#282831'
  c.font = 'bold 14px Arial'
  c.fillText(offer ? 'СКИДКА' : brand, 8, 17, 95)
  c.font = '11px Arial'
  c.fillText(offer ? brand : flavour, 8, 32, 89)
  c.fillStyle = '#171521'
  for (let i = 0; i < 81; i += 3) c.fillRect(9 + i, 41, 1 + ((i * price) % 5) * 0.33, 19)
  c.font = 'bold 43px Arial'
  c.textAlign = 'right'
  c.fillText(price, 167, 54, 68)
  c.font = 'bold 20px Arial'
  c.fillText('99', 191, 34)
  c.fillRect(169, 37, 22, 1)
  c.font = '13px Arial'
  c.fillText('₽', 185, 54)
}

// The front of one package, 200 by 260 units.
export function wrapper(c, family, key, brand, flavour, color, fruit) {
  let seed = 31
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function gradient(x, y, X, Y, ...colors) {
    const g = c.createLinearGradient(x, y, X, Y)
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
    return g
  }
  function rect(x, y, w, h, paint) {
    c.fillStyle = paint
    c.fillRect(x, y, w, h)
  }
  function oval(x, y, rx, ry, paint, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI)
    c.fillStyle = paint
    c.fill()
  }
  function path(d, fill) {
    c.fillStyle = fill
    c.fill(new Path2D(d))
  }
  function type(text, x, y, size, maxWidth = 177, paint = 'white', font = 'bold Arial', edge, weight = 4) {
    const k = font.lastIndexOf(' ')
    c.font = font.slice(0, k) + ' ' + size + 'px ' + font.slice(k + 1)
    c.textAlign = 'center'
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = weight
      c.lineJoin = 'round'
      c.strokeText(text, x, y, maxWidth)
    }
    c.fillStyle = paint
    c.fillText(text, x, y, maxWidth)
  }
  function rotate(x, y, a, draw) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    draw()
    c.restore()
  }
  function roundFruit(x, y, r, paint) {
    const shine = c.createRadialGradient(x - r * 0.4, y - r * 0.6, 1, x, y, r)
    shine.addColorStop(0, '#fff9be')
    shine.addColorStop(0.32, paint[0])
    shine.addColorStop(0.77, paint[1])
    shine.addColorStop(1, paint[2])
    oval(x, y, r, r * 0.98, shine)
    oval(x - r * 0.45, y - r * 0.55, r * 0.23, r * 0.078, '#ffffffaa', -0.58)
  }
  const gold = gradient(8, 0, 194, 0, '#966128', '#f9d871', '#fffdc3', '#c38b37', '#fff8a8')
  const ink = '#152339', cream = '#fff8dd'
  const red = ['#ff6336', '#db1609', '#971816'], green = ['#f8ef5c', '#84c424', '#457526']
  const citrus = ['#ffef49', '#ff9900', '#df490b']
  function juice() {
    const pale = color.startsWith('#ff')
    const isGreen = fruit === 'green', isCitrus = fruit === 'orange'
    const paint = isGreen ? green : isCitrus || fruit === 'peach' ? citrus : red
    const band = isGreen ? '#4b8723' : isCitrus ? '#fe8d0c' : '#cd2212'
    if (brand === 'Мой') {
      oval(99, 52, 93, 47, 'white', -0.14)
      oval(99, 52, 89, 43, gradient(0, 0, 0, 92, '#168cd3', '#123a93'), -0.14)
      rotate(100, 52, -0.14, () => type(brand, 0, 24, 85, 158, 'white', 'bold italic Georgia', '#113879'))
    } else if (brand === 'Global Village') {
      for (const [j, word] of brand.split(' ').entries())
        type(word, 100, 48 + j * 37, 44, 162, pale ? '#18191d' : 'white', 'bold italic Arial')
      rect(49, 96, 102, 19, band)
      type(flavour, 100, 111, 15, 96)
    } else if (brand === 'Красная цена') {
      path('M24 25 L154 7 L179 52 L70 76 Z', '#d72316')
      rotate(99, 35, -0.15, () => {
        type('Красная', 0, 0, 24, 112)
        type('цена', 12, 23, 25, 91)
      })
      type(flavour, 100, 102, 26, 159, '#bf2315')
    } else if (brand === 'Добрый') {
      type(brand, 100, 65, 52, 179, pale ? '#203f20' : 'white', 'bold italic Georgia')
      rect(0, 81, 200, 33, '#fdfbef')
      type(flavour, 100, 107, 26, 172, '#236336')
    } else if (brand === 'Любимый') {
      if (pale) path('M100 52 C40 -26 -20 57 100 152 C220 57 160 -26 100 52', '#e42212')
      type(brand, 100, 67, 51, 181, 'white', 'bold italic Georgia', '#ac1716')
      if (pale) type('100%', 100, 107, 37, 128, cream)
    } else {
      for (const [i, word] of brand.split(' ').entries())
        type(word, 100, 56 + i * 36, 46, 168, key === 'mors' ? '#412760' : '#603426', 'bold italic Georgia')
    }
    const offset = brand === 'Мой' || (brand === 'Любимый' && !pale) ? -30 : 0
    c.save()
    c.translate(0, offset + 64)
    c.scale(1, 0.66)
    for (let i = 0; i < 5; i++)
      oval(90 + i * 11, 154, 24, 51, gradient(57, 114, 102, 181, '#9ece34', '#21692b', '#153e23'), i - 2)
    if (fruit === 'cherry') {
      for (const [x, y, r] of [[138, 154, 34], [102, 180, 45], [48, 176, 32], [158, 206, 32],
        [109, 230, 34], [62, 224, 35]]) {
        c.strokeStyle = '#436718'
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x - 7, y - 58, 103, 104)
        c.stroke()
        roundFruit(x, y, r, ['#ff5a47', '#c00919', '#7a0212'])
      }
    } else {
      roundFruit(73, 182, 56, paint)
      roundFruit(133, 176, 45, fruit === 'apple' ? green : paint)
      if (isCitrus) {
        oval(129, 210, 52, 45, '#ffe695', -0.34)
        for (let i = 0; i < 10; i++) rotate(129, 210, i * Math.PI / 5, () =>
          path('M3 0 L41 -11 Q51 0 41 11 Z', i % 2 ? '#ff9613' : '#ffaf1a'))
      } else if (fruit === 'tomato') {
        path('M77 153 L35 161 L68 143 L51 126 L82 138 L113 116 L94 142 L135 150 Z', '#226426')
      } else {
        oval(84, 214, 57, 26, '#e8f38c', 0.32)
        oval(87, 211, 54, 22, '#fff7cf', 0.32)
        oval(92, 210, 4, 7, '#572b10', -1.11)
      }
    }
    c.restore()
    if (offset) {
      rect(0, 219, 200, 41, brand === 'Мой' ? band : '#8f130d99')
      type(flavour, 100, 244, 23, 174)
    } else type('1 л', 174, 248, 14, 32, ink, 'bold Arial', 'white', 2)
  }
  function chips() {
    oval(99, 84, 58, 59, '#fff9ac')
    oval(99, 85, 55, 55, gradient(48, 24, 139, 137, '#ffda00', '#ffb500', '#fff86c'))
    path('M8 94 Q55 63 95 64 T192 49 L187 101 C132 134 75 98 23 138 Z', '#9f171d')
    path('M7 90 Q55 59 95 60 T191 45 L186 96 C132 129 76 94 22 134 Z', gradient(10, 54, 60, 118, '#ff4939', '#c9070a'))
    rotate(97, 82, -0.18, () => type(brand, 0, 18, 65, 159, 'white', 'bold italic Georgia', '#a51d13', 3))
    type(flavour, 100, 157, 22, 178, '#fff', 'bold Arial', '#4f251699')
    for (let i = 0; i < 4; i++) rotate(42 + 35 * i, 201 + 16 * Math.cos(i * 2), i * 0.53 - 1, () => {
      path('M-43 -7 C-35 -39 40 -42 44 5 C34 42 -52 28 -43 -7', gradient(0, -35, 0, 29, '#c37810', '#fff0a1', '#ffd04c', '#a05416'))
      for (let j = 0; j < 110; j++) rect(rand() * 63 - 32, rand() * 34 - 18, 1.3, 1.4, '#934b1260')
    })
  }
  function biscuit() {
    const oreo = brand === 'OREO', pie = brand === 'Choco·Pie'
    if (pie) {
      rect(0, 128, 200, 132, cream)
      type('ORION', 100, 32, 22, 95, cream)
      type(brand, 100, 108, 69, 186, 'white', 'bold Georgia', '#8f211b')
    } else if (oreo) {
      rotate(100, 93, -0.09, () => {
        type('OREO', 0, 0, 75, 171, 'white', 'bold Arial', '#5dbbee', 17)
        type('OREO', 0, 0, 75, 171, 'white', 'bold Arial', '#0e2b72', 7)
      })
      path('M0 181 Q60 228 117 178 T200 184 V260 H0 Z', '#f2faff')
    } else {
      oval(100, 64, 96, 45, cream)
      type(brand, 100, 82, 49, 178, '#9d1817', 'bold italic Georgia')
      rect(0, 134, 200, 126, gradient(0, 130, 181, 237, '#ffc759', cream, '#d48926'))
    }
    type(flavour, 100, 143, 22, 153, pie ? '#e9b858' : 'white', 'bold Arial', '#591b0d', 3)
    for (let i = 0; i < 2; i++) rotate(76 + i * 62, 195 + 21 * i, -0.31 + 0.53 * i, () => {
      const edge = oreo ? '#140d16' : pie ? '#452015' : '#a55007'
      const filling = oreo ? '#473133' : pie ? '#9e4b2c' : '#ffdc83'
      oval(0, 13, 61, 30, edge)
      oval(0, 4, 60, 29, oreo || pie ? cream : '#ffb831')
      oval(0, -5, 61, 30, edge)
      oval(0, -11, 61, 30, gradient(-40, -44, 23, 15, edge, filling, edge))
      if (oreo) type('OREO', 0, -4, 17, 63, '#795e4c', 'bold Arial', '#180c10')
      if (!pie) for (let j = 0; j < 22; j++)
        oval(54 * Math.sin(j * 0.286), -11 + 23 * Math.cos(j * 0.286), 2.5, 2, filling)
    })
  }
  function beer() {
    const pale = ['seven', 'bud', 'krus', 'engelman', 'spaten', 'cider'].includes(key)
    const letter = pale ? '#242127' : 'white'
    for (const y of [9, 242]) rect(0, y, 200, 5, gold)
    if (key === 'heineken') {
      path('M100 20 L118 65 L170 65 L130 94 L144 142 L100 114 L57 142 L71 94 L30 65 L82 65 Z', 'white')
      path('M100 29 L116 68 L161 68 L126 93 L138 134 L100 110 L63 134 L75 93 L39 68 L84 68 Z', '#ea201d')
      type(brand, 100, 179, 45, 186, 'white', 'bold Georgia')
    } else if (key === 'bear') {
      path('M23 104 L30 68 Q42 41 108 52 L129 59 L154 56 L180 75 L153 80 L135 116 L114 116 L118 83 L65 85 L58 116 L38 116 L42 82 Z', cream)
      type('BEAR', 100, 148, 34)
      type('BEER', 100, 180, 34)
    } else if (key === 'tuborg' || key === 'carlsberg') {
      rotate(102, 118, -1.36, () => type(brand, 0, 18, 49, 176, 'white', 'bold italic Georgia'))
    } else if (key === 'baltic' || key === 'seven') {
      oval(100, 128, 87, 99, gold)
      oval(100, 128, 81, 93, key === 'seven' ? '#103868' : '#4e1420')
      type(brand, 100, 110, 32, 164, cream, 'bold italic Georgia')
      type(flavour, 100, 181, 83, 75, gold, 'bold Georgia')
    } else {
      if (!pale && key !== 'hunt') {
        oval(100, 120, 89, 93, gold)
        oval(100, 120, 84, 88, cream)
      }
      if (key === 'krus' || key === 'hunt') {
        for (let i = 0; i < 20; i++) rect(i * 10, 160 - 34 * rand(), 8, 57, '#64352148')
        rect(0, 75, 200, 51, '#a81810')
      }
      oval(100, 54, 16, 24, gold)
      path('M89 42 H111 V66 L100 71 L89 66 Z', '#a51614')
      const face = ['hunt', 'krus'].includes(key) ? 'white' : '#24190f'
      type(brand, 100, 119, key === 'bud' ? 69 : 42, 180, key === 'bud' ? '#b90819' : face, 'bold italic Georgia')
      type(flavour, 100, 148, 21, 155, face)
      for (let i = 0; i < 5; i++) rect(60 - i * 3, 165 + i * 4, 80 + i * 6, 1, '#63402388')
    }
    type('0,5 л   •   ' + (key === 'cider' ? 'СИДР' : 'ПИВО'), 100, 227, 14, 144, letter)
    rect(0, 0, 200, 260, gradient(0, 0, 200, 0, '#0004', '#fff1', '#fff6', '#fff0', '#0001', '#fff2', '#0004'))
  }

  rect(0, 0, width, height, color)
  if (family === 'juice') juice()
  else if (family === 'chips') chips()
  else if (family === 'sweets') biscuit()
  else if (family === 'beer') beer()
  else {
    if (family === 'dip') {
      rect(0, 0, 200, 42, '#fff7e8')
      type(brand, 100, 166, 128, 167, 'white', 'bold italic Georgia')
      type(flavour, 100, 212, 34, 166)
    } else {
      oval(100, 74, 97, 34, cream, -0.12)
      rotate(98, 74, -0.12, () => type(brand, 0, 9, 32, 165, '#652514', 'bold italic Georgia'))
      for (let i = 0; i < 13; i++) rotate(40 + rand() * 120, 131 + rand() * 75, rand() * 4, () =>
        rect(-11, -26, 23, 52, gradient(-11, 0, 11, 0, '#a0500f', '#ffde8b', '#a76720')))
      type(flavour, 100, 226, 25, 164, 'white', 'bold Arial', '#602514')
    }
  }
  if (family === 'chips' || family === 'hanging') {
    for (const y of [0, 244]) {
      rect(0, y, 200, 16, '#12152055')
      for (let i = 0; i < 200; i += 3) rect(i, y, 1, 16, '#fff6')
    }
    for (let i = 0; i < 36; i++) {
      const x = rand() * 200, y = rand() > 0.5 ? 16 : 244
      rotate(x, y, rand() - 0.5, () =>
        path('M-6 0 L0 ' + (y === 16 ? 1 : -1) * rand() * 90 + ' L6 0', gradient(-6, 0, 6, 0, '#0000', '#fff5', '#0002')))
    }
  }
  rect(0, 0, 200, 260, gradient(0, 0, 200, 0, '#0002', '#fff1', '#fff0', '#0000', '#0002'))
  for (let i = 0; i < 2100; i++) rect(rand() * 200, rand() * 260, 1.75, 1.2, i % 2 ? '#4b140914' : '#ffffff16')
}

