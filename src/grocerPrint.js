import { food } from './foodPlan.js'
import { pastryPrices } from './classicRange.js'
import { away } from './sheet.js'

// Signs, posters and dials for the station grocery, all on one sheet.
// Wording and artwork are invented in the style of an old village shop.
const size = 2048
export const crops = {
  tins: [0, 0, 1000, 125], tea: [0, 130, 1000, 125], cereal: [0, 260, 1000, 125], bread: [0, 390, 1000, 125],
  ice: [1024, 0, 1000, 388],
  icePoster: [0, 560, 500, 700], juicePoster: [512, 560, 500, 700], corner: [1024, 560, 500, 700], calendar: [1536, 560, 500, 700],
  dial: [0, 1280, 400, 400], clock: [410, 1280, 300, 300], till: [720, 1280, 300, 90], badge: [720, 1380, 300, 94],
  shut: [1030, 1280, 460, 300], lemonade: [1500, 1280, 400, 120], tomato: [1500, 1410, 160, 80], apple: [1665, 1410, 160, 80],
  birch: [1830, 1410, 160, 80], board: [0, 1700, 500, 340], sugar: [520, 1700, 300, 300], flour: [830, 1700, 300, 300],
  pies: [1500, 1500, 160, 80], chebureki: [1665, 1500, 160, 80], buns: [1830, 1500, 160, 80], kvass: [1500, 1590, 330, 100],
  coal: [1140, 1700, 240, 340], screen: [1390, 1700, 320, 250], prices: [1720, 1700, 270, 190], tape: [1390, 1960, 600, 40], white: [2006, 2006, 36, 36],
}

export function grocerPrint(surface, parts) {
  const map = away(surface, 'grocerPrint')(size, size, g => {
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
    // The red chest, with a cream wave and a wafer cone.
    at('ice', (w, h) => {
      rect(0, 0, w, h, '#b3302a')
      const wave = (y, color) => {
        g.fillStyle = color
        g.beginPath()
        g.moveTo(0, y + 60)
        g.bezierCurveTo(w * 0.3, y - 90, w * 0.55, y + 130, w, y - 40)
        g.lineTo(w, y + 6)
        g.bezierCurveTo(w * 0.55, y + 170, w * 0.3, y - 50, 0, y + 92)
        g.fill()
      }
      wave(286, '#f3dfb6')
      wave(326, '#d9564a')
      shape('#d99a4a', [820, 158], [916, 158], [868, 330])
      for (let i = 0; i < 4; i++) line('#a86a28', 3, [828 + i * 25, 162], [858 + i * 7, 296])
      for (const [x, y, r] of [[838, 134, 38], [898, 134, 38], [868, 88, 42]]) disc(x, y, r, '#fff8e6')
      text('Мороженое', 400, 158, 'italic bold 138px Georgia', '#7d1c19', 720)
      text('Мороженое', 396, 152, 'italic bold 138px Georgia', '#fff3d6', 720)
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
      for (const y of [12, 282]) rect(8, y, w - 16, 6, color)
      if (id === 'flour') {
        for (const k of [-1, 0, 1]) {
          const x = w / 2 + k * 35
          line(color, 4, [w / 2 + k * 16, 107], [x, 29])
          for (const sign of [-1, 1]) for (let j = 0; j < 3; j++)
            disc(x + sign * 7 - k * j * 4, 41 + j * 16, 6, color, 11, -sign * .55)
        }
      } else {
        for (const [x, y] of [[120, 71], [180, 71], [150, 41]]) {
          shape(color, [x - 25, y - 9], [x, y - 19], [x + 25, y - 9], [x, y + 2])
          shape(color, [x - 25, y - 4], [x - 3, y + 6], [x - 3, y + 33], [x - 25, y + 23])
          line(color, 5, [x + 3, y + 30], [x + 22, y + 21], [x + 22, y - 3])
        }
      }
      text(words, w / 2, 159, '900 68px Arial', color, w - 22)
      text('50 кг', w / 2, 232, 'bold 49px Arial', color, w - 28)
    })
    for (const [id, words, pastry] of [['pies', 'Пирожки', 'pirozhok'], ['chebureki', 'Чебуреки', 'cheburek'], ['buns', 'Булочки', 'bulochka']]) at(id, (w, h) => {
      rect(0, 0, w, h, '#fffbe9')
      rect(0, 0, w, 7, '#d8a62c')
      text(words, w / 2, 29, 'bold 25px Arial', '#2c3338', w - 14)
      text(pastryPrices[pastry] + ' ₽', w / 2, 59, 'bold 29px Arial', '#b2372c', w - 14)
    })
    at('kvass', (w, h) => {
      rect(0, 0, w, h, '#e3b23c')
      rect(8, 8, w - 16, h - 16, '#7b4218')
      text('Квас', w / 2, h / 2 + 3, 'italic bold 66px Georgia', '#ffe9ad', w - 40)
    })
    at('coal', (w, h) => {
      rect(0, 0, w, h, '#caa576')
      for (let i = 0; i < w; i += 3) rect(i, 0, 1, h, '#60432a18')
      for (let i = 0; i < 90; i++) disc((i * 97) % w, (i * 61) % h, 1 + i % 3, i % 2 ? '#8f714a66' : '#d3b78c66')
      rect(0, 0, w, 19, '#916439')
      for (let x = 3; x < w; x += 10) rect(x, 9, 7, 2, '#e5c69a')
      rect(0, 42, w, 33, '#563a26')
      text('ДРЕВЕСНЫЙ', w / 2, 60, 'bold 20px Arial', '#ffe1af', w - 68)
      text('УГОЛЬ', w / 2, 118, '900 60px Arial', '#2c2119', w - 36)
      text('берёзовый', w / 2, 163, 'italic bold 31px Georgia', '#372616', w - 42)
      shape('#ac4425', [96, 241], [81, 210], [102, 219], [121, 179], [138, 219], [161, 201], [151, 245])
      shape('#f2b340', [103, 243], [118, 209], [132, 225], [144, 215], [134, 249])
      for (let i = 0; i < 14; i++) {
        const x = 39 + (i * 47) % 162, y = 244 + (i * 31) % 47
        shape('#2c2620', [x - 19, y], [x - 8, y - 16], [x + 16, y - 10], [x + 20, y + 6], [x + 3, y + 15], [x - 17, y + 9])
        shape('#645042', [x - 17, y], [x - 7, y - 14], [x + 13, y - 9], [x - 1, y - 4])
      }
      rect(0, h - 31, w, 6, '#493225')
    })
    // The camera over the counter, on a tube that has seen better days.
    at('screen', (w, h) => {
      const tube = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 210)
      tube.addColorStop(0, '#eef4f6')
      tube.addColorStop(1, '#8ea2ac')
      rect(0, 0, w, h, tube)
      shape('#5c7078', [90, 72], [214, 66], [306, h], [22, h])
      shape('#c8d6d9', [138, 74], [176, 72], [236, h], [112, h])
      rect(0, 86, 74, 96, '#465962')
      for (let i = 0; i < 4; i++) rect(216 + i * 24, 58, 18, 82, i % 2 ? '#dfe8ea' : '#657a83')
      disc(158, 112, 12, '#2f3f47')
      disc(158, 152, 19, '#3a4b54', 31)
      for (let y = 0; y < h; y += 5) rect(0, y, w, 1.6, '#1d2a3024')
      text('КАМЕРА 1', 14, 24, 'bold 20px Courier New', '#ffffff', 150, 'left')
    })
    at('prices', (w, h) => {
      rect(0, 0, w, h, '#fff9e9')
      rect(0, 0, w, 33, '#285358')
      text('У СТАНЦИИ', 10, 18, 'bold 20px Georgia', '#ffe5ac', 163, 'left')
      text('ВИТРИНА', w - 10, 18, 'bold 15px Arial', '#fff7de', 86, 'right')
      const items = ['doktor', 'sosiski', 'rossiysky', 'petmol', 'smetana', 'druzhba']
      items.forEach((id, i) => {
        const item = food(id), y = 48 + i * 25
        if (i % 2) rect(0, y - 12, w, 25, '#f6e8cb')
        text(item.name[0], 9, y, 'bold 17px Arial', '#243537', 182, 'left')
        text(item.price + ' ₽', w - 9, y, 'bold 19px Arial', '#ae3228', 60, 'right')
      })
      rect(0, h - 4, w, 4, '#285358')
    })
    // Warning tape wound round the posts of the sweet cabinet.
    at('tape', (w, h) => {
      rect(0, 0, w, h, '#f0cf2e')
      for (let i = -1; i < 16; i++) shape('#22221f', [i * 40, h], [i * 40 + 20, h], [i * 40 + 44, 0], [i * 40 + 24, 0])
    })
    at('white', (w, h) => rect(0, 0, w, h, '#ffffff'))
  })
  const uv = ([x, y, w, h]) => [x / size, y / size, w / size, h / size]
  const print = (id, x, y, d, w, h, nx = 0, nd = -1) => parts.label(map, x, y, d, w, h, nx, nd, uv(crops[id]))
  // A plain painted surface through a grid of points, and a flat one that
  // glows like a tube or a freshly whitewashed ceiling.
  const bare = uv([2014, 2014, 20, 20])
  print.skin = (id, rows, shade) => parts.sheet(map, rows, { uv: uv(crops[id]), shade })
  print.sheet = (rows, color, shade, closed = true) => parts.sheet(map, rows, { uv: bare, color, closed, shade })
  print.glow = (pts, color) => parts.panel(map, pts, bare, color)
  // Warning tape stood on end, from the foot of a post to its top.
  print.tape = pts => {
    const [u, v, w, h] = uv(crops.tape), n = 4
    const at = (k, i) => pts[k].map((a, j) => a + (pts[3 - k][j] - a) * i / n)
    for (let i = 0; i < n; i++) parts.sheet(map, [[at(0, i), at(0, i + 1)], [at(1, i), at(1, i + 1)]], { uv: [u, v, w / 2, h] })
  }
  return print
}

// Beige lino printed with octagons and little squares, as in the photograph.
// It has worn through to the primer inside the door, and yellow tape marks
// the joint in front of the counter.
export function grocerFloorPrint(surface, room, lines) {
  const { left, front, width, depth } = room, { door, joint, aisle } = lines
  const scale = 128
  return away(surface, 'grocerFloorPrint', room, lines)(Math.round(width * scale), Math.round(depth * scale), (g, W, H) => {
    let seed = 57
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const X = x => (x - left) * scale, Y = d => (d - front) * scale
    g.fillStyle = '#ab9680'
    g.fillRect(0, 0, W, H)
    const n = 21, cut = 6
    for (let j = 0; j * n < H; j++) for (let i = 0; i * n < W; i++) {
      const x = i * n, y = j * n, tone = random() * 7
      g.fillStyle = `hsl(29 22% ${58 + tone}%)`
      g.beginPath()
      for (const [a, b] of [[cut, 0], [n - cut, 0], [n, cut], [n, n - cut], [n - cut, n], [cut, n], [0, n - cut], [0, cut]]) g.lineTo(x + a, y + b)
      g.closePath()
      g.fill()
      g.strokeStyle = '#75614f8c'
      g.lineWidth = 1.3
      g.stroke()
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = i % 2 ? '#2c1b1220' : '#fff6e028'
      g.fillRect(random() * W, random() * H, 1 + random() * 3, 1 + random() * 2)
    }
    g.filter = 'blur(26px)'
    // Dirt gathers along the fittings; the middle of the aisle is trodden pale.
    g.fillStyle = '#efe0c43a'
    g.fillRect(X(2.6), Y(0.7), X(9.6) - X(2.6), 110)
    g.fillStyle = '#2a1a1070'
    g.fillRect(0, Y(aisle) - 12, X(9.6), H)
    g.fillRect(0, 0, X(2.5), H)
    g.fillRect(0, -40, W, 46)
    g.filter = 'none'
    for (let i = 0; i < 78; i++) {
      const x = X(door - 0.62) + i * 2.1, ragged = 24 * random()
      g.fillStyle = `hsl(43 34% ${79 + random() * 7}%)`
      if (i % 13 !== 5) g.fillRect(x, Y(0.78) + ragged, 2.4, 116 - ragged - 26 * random())
    }
    g.fillStyle = '#e8d43a'
    g.fillRect(X(joint) - 4, Y(0.24), 7, Y(aisle) - Y(0.24))
    g.fillStyle = '#26251f'
    for (let i = 0; i < 8; i++) if (i % 5 !== 3) g.fillRect(X(joint) - 4, Y(0.28) + i * 12, 7, 6)
  })
}
