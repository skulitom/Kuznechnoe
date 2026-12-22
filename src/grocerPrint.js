// Signs, posters and dials for the station grocery, all on one sheet.
// Wording and artwork are invented in the style of an old village shop.
const size = 2048
export const crops = {
  tins: [0, 0, 1000, 125], tea: [0, 130, 1000, 125], cereal: [0, 260, 1000, 125], bread: [0, 390, 1000, 125],
  dairy: [1024, 0, 1000, 125], deli: [1024, 130, 1000, 125], ice: [1024, 260, 1000, 250],
  icePoster: [0, 560, 500, 700], juicePoster: [512, 560, 500, 700], corner: [1024, 560, 500, 700], calendar: [1536, 560, 500, 700],
  dial: [0, 1280, 400, 400], clock: [410, 1280, 300, 300], till: [720, 1280, 300, 90], badge: [720, 1380, 300, 94],
  shut: [1030, 1280, 460, 300], lemonade: [1500, 1280, 400, 120], tomato: [1500, 1410, 160, 80], apple: [1665, 1410, 160, 80],
  birch: [1830, 1410, 160, 80], board: [0, 1700, 500, 340], sugar: [520, 1700, 300, 300], flour: [830, 1700, 300, 300], white: [2006, 2006, 36, 36],
}

export function grocerPrint(surface, parts) {
  const map = surface(size, size, g => {
    const at = (id, draw) => {
      const [x, y, w, h] = crops[id]
      g.save()
      g.beginPath()
      g.rect(x, y, w, h)
      g.clip()
      g.translate(x, y)
      draw(w, h)
      g.restore()
    }
    const rect = (x, y, w, h, color) => {
      g.fillStyle = color
      g.fillRect(x, y, w, h)
    }
    const disc = (x, y, rx, color, ry = rx, turn = 0) => {
      g.fillStyle = color
      g.beginPath()
      g.ellipse(x, y, rx, ry, turn, 0, 2 * Math.PI)
      g.fill()
    }
    const shape = (color, ...points) => {
      g.fillStyle = color
      g.beginPath()
      for (const p of points) g.lineTo(...p)
      g.fill()
    }
    const text = (words, x, y, font, color, width, align = 'center') => {
      g.font = font
      g.fillStyle = color
      g.textAlign = align
      g.textBaseline = 'middle'
      g.fillText(words, x, y, width)
    }
    const line = (color, weight, ...points) => {
      g.strokeStyle = color
      g.lineWidth = weight
      g.lineCap = 'round'
      g.beginPath()
      for (const p of points) g.lineTo(...p)
      g.stroke()
    }

    // Painted boards above the shelves, cream letters on oil paint.
    for (const [id, words, color] of [
      ['tins', 'Консервы', '#8c2f28'], ['tea', 'Чай  ·  Кофе  ·  Сладости', '#8c2f28'],
      ['cereal', 'Бакалея', '#8c2f28'], ['bread', 'Хлеб', '#8c2f28'],
      ['dairy', 'Молоко  ·  Напитки', '#235d86'], ['deli', 'Колбаса  ·  Сыр  ·  Рыба', '#235d86'],
    ]) at(id, (w, h) => {
      rect(0, 0, w, h, color)
      rect(0, 0, w, 9, '#ffffff24')
      rect(0, h - 10, w, 10, '#00000030')
      g.strokeStyle = '#f3d9a0'
      g.lineWidth = 4
      g.strokeRect(13, 13, w - 26, h - 26)
      text(words, w / 2 + 3, h / 2 + 5, 'italic bold 78px Georgia', '#00000055', w - 90)
      text(words, w / 2, h / 2 + 2, 'italic bold 78px Georgia', '#fff2d2', w - 90)
    })
    at('ice', (w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#1d6fa8')
      sky.addColorStop(1, '#7cc4e4')
      rect(0, 0, w, h, sky)
      for (let i = 0; i < 15; i++) shape(i % 2 ? '#ffffff' : '#e4f4fb', [i * 74 - 36, 0], [i * 74 + 36, 0], [i * 74, 34 + (i * 37) % 41])
      for (let i = 0; i < 34; i++) disc((i * 173) % w, 60 + (i * 97) % (h - 70), 2 + i % 4, '#ffffffb8')
      text('Мороженое', w / 2 + 5, h / 2 + 24, 'italic bold 158px Georgia', '#0f3f68', w - 60)
      text('Мороженое', w / 2, h / 2 + 18, 'italic bold 158px Georgia', '#ffffff', w - 60)
    })

    const paper = (w, h, color) => {
      rect(0, 0, w, h, '#efe6cf')
      rect(16, 16, w - 32, h - 32, color)
    }
    at('icePoster', (w, h) => {
      paper(w, h, '#bfe2ef')
      disc(250, 330, 196, '#e9f7fb')
      shape('#ffffff', [16, 560], [120, 500], [250, 545], [380, 492], [484, 556], [484, 684], [16, 684])
      // A penguin with a wafer cup.
      disc(232, 372, 108, '#20262f', 160)
      disc(232, 398, 76, '#fffdf4', 128)
      disc(232, 220, 74, '#20262f', 70)
      for (const k of [-1, 1]) {
        disc(232 + k * 29, 224, 31, '#fffdf4', 36)
        disc(232 + k * 24, 218, 9, '#20262f', 11)
        disc(232 + k * 24 + 3, 214, 3, '#ffffff')
        disc(232 + k * 44, 532, 45, '#f0912b', 17)
      }
      shape('#f0912b', [208, 240], [256, 240], [232, 268])
      disc(120, 380, 25, '#20262f', 92, 0.38)
      disc(332, 340, 25, '#20262f', 84, -0.95)
      disc(394, 262, 45, '#fffdf2', 42)
      disc(382, 246, 19, '#ffffff', 13, -0.5)
      shape('#d99a4a', [342, 270], [446, 270], [428, 356], [360, 356])
      for (let i = 0; i < 4; i++) line('#a86a28', 3, [358 + i * 24, 274], [366 + i * 18, 352])
      for (let i = 0; i < 3; i++) line('#a86a28', 3, [348 + i * 5, 292 + i * 23], [440 - i * 5, 292 + i * 23])
      rect(338, 262, 112, 15, '#e8b163')
      shape('#c5362c', [150, 292], [314, 292], [306, 330], [158, 330])
      shape('#a92a22', [270, 326], [310, 326], [322, 420], [284, 424])
      text('МОРОЖЕНОЕ', w / 2, 76, '900 65px Arial', '#c5362c', w - 60)
      text('пломбир · эскимо · фруктовое', w / 2, 636, 'italic bold 32px Georgia', '#1d5f8f', w - 60)
    })
    at('juicePoster', (w, h) => {
      paper(w, h, '#f7dca0')
      for (let i = 0; i < 18; i++) {
        const a = i * Math.PI / 9
        shape('#fbe9c2', [250, 380], [250 + 640 * Math.cos(a), 380 + 640 * Math.sin(a)], [250 + 640 * Math.cos(a + 0.17), 380 + 640 * Math.sin(a + 0.17)])
      }
      rect(0, 0, w, 16, '#efe6cf')
      shape('#ffffffb0', [140, 220], [360, 220], [330, 560], [170, 560])
      shape('#c9371f', [147, 280], [353, 280], [329, 550], [171, 550])
      disc(250, 280, 103, '#e2573a', 19)
      shape('#ffffff59', [166, 300], [196, 300], [206, 536], [186, 536])
      disc(138, 508, 72, '#d23a24', 66)
      disc(116, 482, 17, '#f59a80', 11, -0.6)
      disc(372, 520, 66, '#8fb33c', 62)
      disc(394, 500, 24, '#e2683c', 30, 0.4)
      line('#5a4424', 7, [372, 464], [384, 430])
      for (let i = 0; i < 5; i++) disc(138 + 25 * Math.cos(i * 1.257), 448 + 11 * Math.sin(i * 1.257), 19, '#4a7a2b', 6, i * 1.257)
      text('ПЕЙТЕ СОКИ', w / 2, 88, '900 68px Arial', '#a52d1c', w - 60)
      text('натуральные', w / 2, 152, 'italic bold 44px Georgia', '#a52d1c', w - 60)
      text('томатный · яблочный · берёзовый', w / 2, 636, 'italic bold 30px Georgia', '#6d3117', w - 60)
    })
    at('corner', (w, h) => {
      rect(0, 0, w, h, '#5b3b26')
      rect(14, 14, w - 28, h - 28, '#2f6c8c')
      text('УГОЛОК', w / 2, 62, '900 53px Arial', '#fff3d6', w - 60)
      text('ПОКУПАТЕЛЯ', w / 2, 114, '900 45px Arial', '#fff3d6', w - 60)
      const sheets = [[40, 160, 'Режим работы'], [262, 160, 'Правила торговли'], [40, 420, 'Телефоны']]
      for (const [x, y, title] of sheets) {
        rect(x + 4, y + 5, 198, 236, '#0000003d')
        rect(x, y, 198, 236, '#fbf7ea')
        text(title, x + 99, y + 25, 'bold 21px Arial', '#8c2f28', 180)
        for (let i = 0; i < 11; i++) if (title !== 'Режим работы') rect(x + 20, y + 54 + i * 15, 120 + (i * 53) % 42, 4, '#64676b')
      }
      text('с 9 до 21', 139, 252, 'bold 36px Georgia', '#26343f', 180)
      text('без перерыва', 139, 296, 'italic 23px Georgia', '#26343f', 180)
      text('и выходных', 139, 326, 'italic 23px Georgia', '#26343f', 180)
      rect(266, 424, 200, 236, '#00000040')
      rect(260, 418, 200, 236, '#a83228')
      rect(260, 418, 15, 236, '#7f231c')
      text('КНИГА', 366, 486, 'bold 34px Georgia', '#f5d48e', 170)
      text('отзывов', 366, 528, 'italic bold 28px Georgia', '#f5d48e', 170)
      text('и предложений', 366, 562, 'italic bold 25px Georgia', '#f5d48e', 170)
    })
    at('calendar', (w, h) => {
      rect(0, 0, w, h, '#fbf6e8')
      const dawn = g.createLinearGradient(0, 0, 0, 360)
      dawn.addColorStop(0, '#6fa9c9')
      dawn.addColorStop(1, '#f9dcae')
      rect(18, 18, w - 36, 344, dawn)
      shape('#5d7f78', [18, 236], [120, 206], [260, 224], [390, 198], [482, 220], [482, 270], [18, 270])
      rect(18, 262, w - 36, 100, '#4f8098')
      for (let i = 0; i < 9; i++) rect(70 + (i * 131) % 330, 272 + i * 10, 74 - i * 3, 3, '#d8e4dc90')
      for (const [x, tall] of [[60, 236], [112, 178], [430, 258], [470, 196]]) {
        rect(x - 4, 350 - tall, 8, tall, '#4d3525')
        for (let i = 0; i < 7; i++) shape('#24463a', [x, 344 - tall + i * tall * 0.11], [x - 15 - i * 6, 344 - tall + (i + 2) * tall * 0.115], [x + 15 + i * 6, 344 - tall + (i + 2) * tall * 0.115])
      }
      text('КУЗНЕЧНОЕ', w / 2, 402, '900 47px Arial', '#23516b', w - 60)
      for (const [i, day] of ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].entries())
        text(day, 62 + i * 63, 450, 'bold 25px Arial', i > 4 ? '#b2372c' : '#58636b')
      for (let i = 0; i < 31; i++)
        text(String(i + 1), 62 + (i + 2) % 7 * 63, 490 + Math.floor((i + 2) / 7) * 43, 'bold 28px Arial', (i + 2) % 7 > 4 ? '#b2372c' : '#2c3338')
    })

    at('dial', (w, h) => {
      // The fan-shaped face of a counter scale, ten kilos from edge to edge.
      shape('#dfe5e2', [200, 380], [16, 120], [60, 60], [130, 24], [200, 12], [270, 24], [340, 60], [384, 120])
      shape('#fdfbf0', [200, 360], [34, 122], [72, 74], [136, 40], [200, 30], [264, 40], [328, 74], [366, 122])
      for (let i = 0; i <= 50; i++) {
        const a = -0.62 + i * 0.0248, long = i % 5 ? 14 : 28
        const p = r => [200 + r * Math.sin(a), 356 - r * Math.cos(a)]
        line('#27313a', i % 5 ? 2 : 4, p(294 - long), p(294))
        if (i % 10 === 0) text(String(i / 5), ...p(242), 'bold 27px Arial', '#27313a')
      }
      text('ТЮМЕНЬ', 200, 196, 'bold 30px Arial', '#27313a')
      line('#c43b2c', 6, [200, 352], [200 + 268 * Math.sin(-0.6), 356 - 268 * Math.cos(-0.6)])
      disc(200, 352, 17, '#58646a')
    })
    at('clock', () => {
      disc(150, 150, 146, '#6d4a2e')
      disc(150, 150, 128, '#fffbee')
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6
        text(String(i || 12), 150 + 101 * Math.sin(a), 151 - 101 * Math.cos(a), 'bold 28px Georgia', '#2c2f33')
      }
      line('#23272b', 9, [150, 150], [108, 104])
      line('#23272b', 6, [150, 150], [206, 82])
      disc(150, 150, 9, '#a83228')
    })
    at('till', (w, h) => {
      rect(0, 0, w, h, '#152420')
      text('0.00', w - 24, h / 2 + 4, 'bold 68px Courier New', '#8dffb0', w - 40, 'right')
    })
    at('badge', (w, h) => {
      rect(0, 0, w, h, '#fff7e0')
      text('Продавец', w / 2, h / 2 + 3, 'bold 50px Georgia', '#8c2f28', w - 24)
    })
    at('shut', (w, h) => {
      rect(0, 0, w, h, '#f4ecd6')
      text('Дверь не работает', w / 2, 74, 'italic bold 44px Georgia', '#2b3f78', w - 40)
      text('ВХОД С УЛИЦЫ', w / 2, 152, '900 47px Arial', '#b2372c', w - 40)
      text('зелёная дверь', w / 2, 224, 'italic bold 41px Georgia', '#2b3f78', w - 40)
      line('#2b3f78', 4, [90, 258], [376, 252])
    })
    at('lemonade', (w, h) => {
      text('ЛИМОНАД', w / 2, h / 2, '900 72px Arial', '#5a2a1c', w - 30)
    })
    for (const [id, words, color] of [['tomato', 'Томатный', '#b3321e'], ['apple', 'Яблочный', '#c98a1c'], ['birch', 'Берёзовый', '#4f7f63']]) at(id, (w, h) => {
      rect(0, 0, w, h, '#fffaea')
      rect(0, 0, w, 12, color)
      text(words, w / 2, h / 2 + 7, 'italic bold 31px Georgia', color, w - 12)
    })
    at('board', (w, h) => {
      rect(0, 0, w, h, '#7a5333')
      rect(14, 14, w - 28, h - 28, '#26352f')
      text('Сегодня в продаже', w / 2, 58, 'italic bold 41px Georgia', '#fdf6dc', w - 60)
      for (const [i, words] of ['хлеб тёплый', 'кефир, сметана', 'сельдь бочковая', 'пломбир'].entries())
        text('—  ' + words, 62, 118 + i * 52, 'italic 38px Georgia', ['#f6e7a9', '#f3f3ec', '#cfe6ee', '#f6c9c4'][i], w - 100, 'left')
    })
    for (const [id, words, color] of [['sugar', 'САХАР', '#2f5f94'], ['flour', 'МУКА', '#8c2f28']]) at(id, w => {
      text(words, w / 2, 96, '900 74px Arial', color, w - 20)
      text('50 кг', w / 2, 176, 'bold 50px Arial', color, w - 20)
    })
    at('white', (w, h) => rect(0, 0, w, h, '#ffffff'))
  })
  const uv = ([x, y, w, h]) => [x / size, y / size, w / size, h / size]
  const print = (id, x, y, d, w, h, nx = 0, nd = -1) => parts.label(map, x, y, d, w, h, nx, nd, uv(crops[id]))
  // A plain painted surface through a grid of points, and a flat one that
  // glows like a tube or a freshly whitewashed ceiling.
  const bare = uv([2014, 2014, 20, 20])
  print.sheet = (rows, color, shade) => parts.sheet(map, rows, { uv: bare, color, closed: true, shade })
  print.glow = (pts, color) => parts.panel(map, pts, bare, color)
  return print
}

// Small ceramic tiles, terracotta and cream, worn along the counter.
export function grocerFloorPrint(surface, width, depth, worn) {
  const scale = 128
  return surface(Math.round(width * scale), Math.round(depth * scale), (g, W, H) => {
    let seed = 57
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    g.fillStyle = '#5f4a3d'
    g.fillRect(0, 0, W, H)
    const n = 25.6
    for (let j = 0; j * n < H; j++) for (let i = 0; i * n < W; i++) {
      const edge = i < 2 || j < 2 || (i + 3) * n > W || (j + 3) * n > H
      const tone = random() * 9
      g.fillStyle = edge ? `hsl(14 32% ${31 + tone}%)` : (i + j) % 2 ? `hsl(38 33% ${66 + tone}%)` : `hsl(16 37% ${43 + tone}%)`
      g.fillRect(i * n + 1, j * n + 1, n - 1.6, n - 1.6)
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = i % 2 ? '#2c1b1226' : '#fff6e030'
      g.fillRect(random() * W, random() * H, 1 + random() * 3, 1 + random() * 2)
    }
    // Where everyone stands to be served, and a soft shadow by the fittings.
    g.filter = 'blur(26px)'
    g.fillStyle = '#e9dcc02e'
    g.fillRect(W * 0.12, H * worn[0], W * 0.7, H * (worn[1] - worn[0]))
    g.fillStyle = '#1b100a8c'
    g.fillRect(0, H * worn[1], W, H)
    g.fillRect(0, -40, W, 46)
    g.filter = 'none'
  })
}
