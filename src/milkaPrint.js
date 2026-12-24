import { fireweed } from './plantAtlas.js'
import { away, pack, paint, printer, spare, tools } from './sheet.js'

// Maps, costume drawings, china, lace and notices for the Milka farm, drawn
// from scratch after the kinds of things that hang and stand there.
const { PI, cos, sin } = Math
const chance = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647

const sizes = {
  karelia: [560, 610], survey: [470, 640], village: [560, 300], costume0: [210, 270], costume1: [210, 270], costume2: [210, 270],
  farm: [640, 400], museum: [640, 420], roadSign: [420, 250], menu: [300, 400],
  carved: [180, 300], drawer: [260, 80], lace: [256, 92], cone: [256, 128], keys: [256, 120], ribbon: [256, 40], sarafan: [256, 256], blue: [128, 128], linen: [128, 128],
  finds: [512, 150], rug: [256, 128], wicker: [128, 64], case: [200, 130], fur: [256, 256], hide: [256, 256], turf: [256, 256], canvas: [256, 256],
  plate0: [128, 128], plate1: [128, 128], plate2: [128, 128], kalitka: [96, 96], bun: [80, 80], soup: [96, 96], dots: [128, 64], face: [96, 110], badge: [150, 47],
  note0: [180, 110], note1: [180, 110], note2: [180, 110], soap: [70, 60], book0: [70, 100], book1: [70, 100], magnets: [160, 200],
  petunia: [160, 160], geranium: [160, 160], fireweed: [512, 512], log: [64, 64], bark: [128, 64], plaid: [96, 128], berry: [64, 64],
}
export const size = 2048
export const crops = pack(sizes, size)

const card = (t, w, h, back, edge = '#8a7d66') => { t.rect(0, 0, w, h, edge); t.rect(4, 4, w - 8, h - 8, back) }
const wobble = (n, x, y, rx, ry, random, rough = 0.2) => Array.from({ length: n }, (_, i) => {
  const a = i * 2 * PI / n, r = 1 + rough * (random() - 0.5) * 2
  return [x + rx * r * cos(a), y + ry * r * sin(a)]
})
function water(t, points, fill, line) {
  t.shape(fill, ...points)
  t.line(line, 1.6, ...points, points[0])
}
// One woman or girl in Karelian dress, standing on y with height h.
function dressed(t, x, y, h, { skirt, top = '#f4efe2', apron, scarf, band = '#b8322e', skin = '#eebf9b' }) {
  const u = h / 100
  t.shape(skirt, [x - 9 * u, y - 60 * u], [x + 9 * u, y - 60 * u], [x + 19 * u, y - 4 * u], [x - 19 * u, y - 4 * u])
  t.line(band, 2.4 * u, [x - 18 * u, y - 8 * u], [x + 18 * u, y - 8 * u])
  t.shape(top, [x - 9 * u, y - 78 * u], [x + 9 * u, y - 78 * u], [x + 10 * u, y - 59 * u], [x - 10 * u, y - 59 * u])
  for (const s of [-1, 1]) {
    t.line(top, 6.4 * u, [x + s * 9 * u, y - 75 * u], [x + s * 15 * u, y - 60 * u], [x + s * 9 * u, y - 50 * u])
    t.disc(x + s * 8 * u, y - 48 * u, 2.4 * u, skin)
    t.line('#4a3324', 3 * u, [x + s * 5 * u, y - 4 * u], [x + s * 6 * u, y])
    t.line(band, 1.4 * u, [x + s * 6 * u, y - 78 * u], [x + s * 5 * u, y - 60 * u])
  }
  if (apron) t.shape(apron, [x - 6 * u, y - 59 * u], [x + 6 * u, y - 59 * u], [x + 9 * u, y - 14 * u], [x - 9 * u, y - 14 * u])
  t.line(band, 2.6 * u, [x - 9.5 * u, y - 59 * u], [x + 9.5 * u, y - 59 * u])
  t.disc(x, y - 88 * u, 8.4 * u, scarf, 9.4 * u)
  t.shape(scarf, [x - 8 * u, y - 86 * u], [x + 8 * u, y - 86 * u], [x + 5 * u, y - 72 * u], [x - 5 * u, y - 72 * u])
  t.disc(x, y - 86 * u, 5.6 * u, skin, 6.8 * u)
  t.disc(x, y - 79.5 * u, 1.6 * u, '#c8564a', 0.6 * u)
  for (const s of [-1, 1]) t.disc(x + s * 2.2 * u, y - 87 * u, 0.7 * u, '#3a2a22')
}
const firs = (t, l, r, y, random, color, tall = 26) => {
  for (let x = l; x < r; x += 7 + random() * 9) {
    const h = tall * (0.6 + random() * 0.7)
    t.shape(color, [x - h * 0.2, y], [x, y - h], [x + h * 0.2, y])
  }
}
// Small dark photographs of the kind that hang on the information boards.
function photo(t, x, y, w, h, kind, random) {
  const { g } = t
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  t.rect(x, y, w, h, '#b9bcb6')
  t.rect(x, y, w, h * 0.45, '#d3d5cf')
  if (kind === 'lake') {
    firs(t, x, x + w, y + h * 0.52, random, '#6b716a', h * 0.2)
    t.rect(x, y + h * 0.5, w, h * 0.5, '#8d9794')
    for (let i = 0; i < 26; i++) t.rect(x + random() * w, y + h * (0.54 + random() * 0.44), 10 + random() * 40, 1.4, '#c5ccc8')
    t.shape('#3b3a35', [x + w * 0.3, y + h * 0.72], [x + w * 0.62, y + h * 0.72], [x + w * 0.56, y + h * 0.8], [x + w * 0.36, y + h * 0.8])
  } else if (kind === 'house') {
    t.rect(x, y + h * 0.7, w, h * 0.3, '#7d8078')
    firs(t, x, x + w, y + h * 0.7, random, '#5d635b', h * 0.42)
    t.rect(x + w * 0.26, y + h * 0.46, w * 0.48, h * 0.32, '#4d4a43')
    t.shape('#35332e', [x + w * 0.2, y + h * 0.48], [x + w * 0.36, y + h * 0.24], [x + w * 0.64, y + h * 0.24], [x + w * 0.8, y + h * 0.48])
    for (const k of [0.34, 0.47, 0.6]) t.rect(x + w * k, y + h * 0.54, w * 0.065, h * 0.11, '#dcdcd4')
  } else {
    t.rect(x, y + h * 0.76, w, h * 0.24, '#6f726b')
    for (let i = 0; i < 6; i++) {
      const X = x + w * (0.14 + i * 0.145), tall = h * (0.44 + 0.07 * (i % 3))
      t.shape(i % 2 ? '#33322e' : '#e0ded5', [X - w * 0.055, y + h * 0.92], [X + w * 0.055, y + h * 0.92], [X + w * 0.03, y + h * 0.92 - tall * 0.8], [X - w * 0.03, y + h * 0.92 - tall * 0.8])
      t.disc(X, y + h * 0.92 - tall * 0.92, w * 0.028, '#e8d8c6')
      t.disc(X, y + h * 0.92 - tall, w * 0.03, i % 3 ? '#4a4741' : '#efeee7', h * 0.03)
    }
  }
  g.restore()
}
const lines = (t, x, y, w, n, step, color, random, thick = 3) => { for (let i = 0; i < n; i++) t.rect(x, y + i * step, w * (i === n - 1 ? 0.55 : 0.86 + random() * 0.14), thick, color) }

const flower = (t, x, y, r, color, eye) => {
  for (let k = 0; k < 5; k++) t.disc(x + r * 0.55 * cos(k * 1.257), y + r * 0.55 * sin(k * 1.257), r * 0.55, color)
  t.disc(x, y, r * 0.24, eye)
}
function bush(t, w, h, random, colors, eye, leaf) {
  for (let i = 0; i < 46; i++) t.disc(w * (0.14 + random() * 0.72), h * (0.2 + random() * 0.68), 7 + random() * 9, leaf[i % leaf.length], 4 + random() * 4, random() * PI)
  for (let i = 0; i < 19; i++) flower(t, w * (0.14 + random() * 0.72), h * (0.12 + random() * 0.66), 9 + random() * 6, colors[i % colors.length], eye)
}
const plate = (t, draw, rim = '#c9a24a') => {
  t.disc(64, 64, 62, '#fbfaf4')
  t.g.strokeStyle = rim
  t.g.lineWidth = 3
  t.g.beginPath()
  t.g.arc(64, 64, 59, 0, 2 * PI)
  t.g.stroke()
  t.disc(64, 64, 38, '#f0eee4')
  t.disc(64, 65, 36, '#fdfcf8')
  draw()
}

const drawings = {
  // Lake Ladoga and the isthmus, with a mark for each kind of find.
  karelia(t, w, h) {
    const random = chance(41)
    card(t, w, h, '#efeadb', '#5a5548')
    t.text('ДРЕВНЯЯ КАРЕЛИЯ', w / 2, 32, 'bold 27px Georgia', '#33302a', w - 60)
    const land = [22, 56, w - 44, h - 128]
    t.rect(...land, '#cdd3b8')
    for (let i = 0; i < 60; i++) t.disc(30 + random() * (w - 60), 64 + random() * (h - 150), 10 + random() * 30, i % 2 ? '#bcc6a5' : '#d9dcc4', 6 + random() * 14)
    const { g } = t
    g.save()
    g.beginPath()
    g.rect(...land)
    g.clip()
    const ladoga = [[322, 150], [352, 132], [392, 146], [430, 170], [486, 180], [545, 250], [545, 430], [470, 452], [426, 440], [404, 402], [372, 352], [348, 290], [330, 236], [306, 196]]
    water(t, ladoga, '#e8ecea', '#4a5a62')
    for (let i = 0; i < 26; i++) {
      const y = 168 + i * 11, l = 344 + (i > 6 ? (i - 6) * 4.6 : 0)
      t.line('#7b8e96', 1.4, [l, y], [l + 28 + 16 * sin(i), y])
    }
    water(t, [[0, 470], [90, 452], [170, 474], [250, 462], [300, 490], [330, 500], [330, 520], [0, 520]], '#e8ecea', '#4a5a62')
    for (let i = 0; i < 12; i++) t.line('#7b8e96', 1.4, [30 + i * 24, 484 + (i % 3) * 7], [50 + i * 24, 484 + (i % 3) * 7])
    for (let i = 0; i < 74; i++) {
      const x = 34 + random() * 290, y = 74 + random() * 340
      water(t, wobble(9, x, y, 5 + random() * 17, 3 + random() * 7, random, 0.5), '#e8ecea', '#6b7a7e')
    }
    t.line('#4a5a62', 4, [92, 72], [120, 130], [170, 170], [214, 232], [280, 268], [336, 276])
    t.line('#4a5a62', 3, [420, 440], [380, 470], [330, 500])
    // Forts, burial grounds, villages and rock carvings.
    for (let i = 0; i < 64; i++) {
      const x = 180 + random() * 170 - i % 4 * 12, y = 130 + random() * 280
      if (i % 4 === 0) { t.rect(x - 8, y - 5, 16, 10, '#26241f'); for (const k of [-7, -1, 5]) t.rect(x + k, y - 9, 4, 5, '#26241f') }
      else if (i % 4 === 1) { t.disc(x, y, 6.5, '#26241f'); t.disc(x, y, 3.4, '#efeadb') }
      else if (i % 4 === 2) t.shape('#26241f', [x - 7, y + 5], [x, y - 7], [x + 7, y + 5])
      else t.rect(x - 4, y - 4, 8, 8, '#a5392c')
    }
    g.restore()
    t.g.strokeStyle = '#4a463b'
    t.g.lineWidth = 2
    t.g.strokeRect(...land)
    t.text('Л А Д О Ж С К О Е', 458, 300, 'italic bold 15px Georgia', '#3f5560', 130)
    t.text('О З Е Р О', 466, 324, 'italic bold 15px Georgia', '#3f5560', 100)
    for (const [name, x, y] of [['Корела', 296, 262], ['Кирьяж', 236, 176], ['Сортавала', 330, 120], ['Выборг', 100, 420]]) {
      t.text(name, x, y, 'bold 15px Georgia', '#efeadb', 90)
      t.text(name, x, y - 1, 'bold 15px Georgia', '#1f1d19', 90)
    }
    for (const [i, name] of ['крепости', 'могильники', 'поселения', 'клады'].entries()) {
      const x = 48 + i * 128, y = h - 44
      if (i === 0) t.rect(x - 9, y - 6, 18, 12, '#26241f')
      if (i === 1) { t.disc(x, y, 8, '#26241f'); t.disc(x, y, 4, '#efeadb') }
      if (i === 2) t.shape('#26241f', [x - 9, y + 6], [x, y - 9], [x + 9, y + 6])
      if (i === 3) t.rect(x - 5, y - 5, 10, 10, '#a5392c')
      t.text(name, x + 16, y, '17px Georgia', '#33302a', 96, 'left')
    }
  },
  // An old staff map: contour upon contour, lakes and a great many names.
  survey(t, w, h) {
    const random = chance(97)
    card(t, w, h, '#eceae2', '#d8d6cc')
    for (let k = 0; k < 24; k++) {
      const x = 30 + random() * (w - 60), y = 30 + random() * (h - 100), n = 3 + random() * 5 | 0
      for (let j = 1; j <= n; j++) {
        const p = wobble(22, x, y, j * 11, j * 8, random, 0.14)
        t.line('#a8a092', 0.9, ...p, p[0])
      }
    }
    const { g } = t
    for (let i = 0; i < 40; i++) water(t, wobble(11, 24 + random() * (w - 48), 24 + random() * (h - 100), 6 + random() * 26, 4 + random() * 15, random, 0.55), '#d2d9da', '#77858a')
    for (let k = 0; k < 9; k++) {
      let x = random() * w, y = random() * (h - 70)
      const p = [[x, y]]
      for (let i = 0; i < 16; i++) p.push([x += (random() - 0.4) * 46, y += (random() - 0.42) * 46])
      g.save()
      g.beginPath()
      g.rect(8, 8, w - 16, h - 74)
      g.clip()
      t.line(k % 3 ? '#77736a' : '#5b574e', k % 3 ? 1 : 2.2, ...p)
      g.restore()
    }
    for (let i = 0; i < 250; i++) t.rect(14 + random() * (w - 40), 14 + random() * (h - 84), 8 + random() * 14, 1.8, '#4d4a43')
    t.rect(8, h - 66, w - 16, 58, '#e6e4db')
    for (let k = 1; k < 5; k++) { t.rect(k * w / 5, 8, 0.8, h - 74, '#a8a49a'); t.rect(8, k * (h - 74) / 5, w - 16, 0.8, '#a8a49a') }
    t.line('#c9c6bc', 1.4, [w / 2, 4], [w / 2, h - 4])
    lines(t, 26, h - 50, w * 0.3, 3, 12, '#6d695f', random, 2.2)
    lines(t, w * 0.62, h - 50, w * 0.3, 3, 12, '#6d695f', random, 2.2)
  },
  village(t, w, h) {
    const random = chance(17)
    t.rect(0, 0, w, h, '#4a4238')
    t.rect(8, 8, w - 16, h - 16, '#a39a86')
    firs(t, 10, w - 10, h * 0.44, random, '#7b7a66', 70)
    t.rect(8, h * 0.44, w - 16, h * 0.56 - 8, '#8f8a70')
    t.rect(360, 74, 150, 76, '#6d6353')
    t.shape('#4d453a', [340, 78], [436, 30], [530, 78])
    const people = [['#8c2f2b', '#e7dfcb', '#f0ebdd'], ['#3d4f66', '#efe8d6', '#d8cdb4'], ['#6d2b30', '#f2ecdd', '#e9dfc8'], ['#4d5a3d', '#e7dfcb', '#f4efe2'], ['#7a5a35', '#efe8d6', '#c7492f'], ['#35404f', '#f2ecdd', '#efe5cf']]
    people.forEach(([skirt, apron, scarf], i) => dressed(t, 66 + i * 84, h - 22 - (i % 2) * 8, 190 + (i * 37) % 34, { skirt, apron: i % 2 ? apron : null, scarf }))
  },
  costume0(t, w, h) { card(t, w, h, '#f5f0e2'); dressed(t, w / 2, h - 34, 200, { skirt: '#2f5f9a', scarf: '#f2ead6', apron: '#c23f36' }); t.text('Карелка, XIX век', w / 2, h - 18, 'italic 17px Georgia', '#4a4236', w - 20) },
  costume1(t, w, h) { card(t, w, h, '#f2eddc'); dressed(t, w / 2, h - 34, 200, { skirt: '#a7322f', scarf: '#d8b25a', apron: '#f6f1e4' }); t.text('Праздничный сарафан', w / 2, h - 18, 'italic 17px Georgia', '#4a4236', w - 20) },
  costume2(t, w, h) { card(t, w, h, '#f5f0e2'); dressed(t, w / 2, h - 34, 200, { skirt: '#4a3f36', scarf: '#5f7f8f', apron: '#d9c9a3', band: '#c98a2e' }); t.text('XII век, Корела', w / 2, h - 18, 'italic 17px Georgia', '#4a4236', w - 20) },
  // The dark blue boards by the road, with photographs of the old farms.
  farm(t, w, h) {
    const random = chance(29)
    t.rect(0, 0, w, h, '#18294c')
    t.rect(0, 0, w * 0.36, h, '#1c3159')
    t.text('Хутор Milka', 22, 40, 'bold 34px Georgia', '#f2efe4', 200, 'left')
    t.text('Заозёрная улица, 1', 22, 74, '18px Georgia', '#b9c6dc', 200, 'left')
    lines(t, 22, 104, 190, 9, 14, '#8fa2c4', random, 3.4)
    photo(t, 22, 244, 192, 128, 'lake', random)
    photo(t, 244, 18, 182, 128, 'people', random)
    photo(t, 440, 18, 182, 128, 'house', random)
    photo(t, 244, 160, 378, 212, 'lake', random)
    for (const [x, y] of [[244, 150], [440, 150], [244, 378]]) t.rect(x, y, 90, 3, '#8fa2c4')
    t.shape('#2a3a4a', [w * 0.72, 330], [w * 0.8, 230], [w * 0.9, 330])
  },
  museum(t, w, h) {
    const random = chance(53)
    t.rect(0, 0, w, h, '#f1ecdc')
    t.rect(0, 0, w, 66, '#6d2a26')
    t.text('Хутор «Milka»', w / 2, 35, 'bold 36px Georgia', '#f7efdc', w - 30)
    for (const [i, name] of ['Кафе и музей', 'Землянка', 'Каменный лабиринт'].entries()) {
      const x = 24 + i * 204
      photo(t, x, 88, 184, 124, ['house', 'people', 'lake'][i], random)
      t.text(name, x + 92, 232, 'bold 18px Georgia', '#4a2f26', 184)
      lines(t, x, 252, 184, 6, 13, '#8a7a66', random, 3)
    }
    // A sketch of the way round, from the café up the hill.
    t.line('#b8895a', 6, [70, 384], [160, 366], [236, 382], [330, 356], [430, 372], [540, 350])
    for (const [x, y, c] of [[70, 384, '#6d2a26'], [236, 382, '#6b7c3a'], [330, 356, '#8a8a86'], [540, 350, '#d9d5c6']]) { t.disc(x, y, 13, '#4a2f26'); t.disc(x, y, 9, c) }
  },
  roadSign(t, w, h) {
    t.rect(0, 0, w, h, '#7a4b2c')
    t.rect(8, 8, w - 16, h - 16, '#8f5c37')
    for (let y = 60; y < h; y += 62) t.rect(8, y, w - 16, 2.4, '#5d3820')
    t.text('КАФЕ', w / 2, 58, 'bold 48px Georgia', '#fbeed2', w - 40)
    t.text('Milka', w / 2, 128, 'italic bold 78px Georgia', '#fff7e2', w - 40)
    t.text('калитки · уха · чай', w / 2, 200, '29px Georgia', '#fbeed2', w - 40)
  },
  menu(t, w, h) {
    t.rect(0, 0, w, h, '#a9793f')
    t.rect(13, 13, w - 26, h - 26, '#2a2f2c')
    for (let i = 0; i < 9; i++) t.disc(40 + i * 29, 90 + (i * 83) % 250, 34, '#ffffff08', 12)
    t.text('Сегодня', w / 2, 48, 'italic bold 37px Georgia', '#f6f2e4', w - 50)
    t.line('#f0c95a', 2.5, [50, 74], [w - 50, 74])
    for (const [i, name] of ['Калитки', 'Уха', 'Щи из печи', 'Пирог с черникой', 'Булочки с кремом', 'Чай на травах', 'Морс'].entries()) t.text(name, 36, 106 + i * 36, '25px Georgia', i % 3 === 1 ? '#f2d58a' : '#efece0', w - 66, 'left')
    t.disc(w - 58, h - 42, 17, '#5b7fd0')
    t.disc(w - 78, h - 36, 13, '#4a6dbd')
    t.shape('#7fb06a', [w - 60, h - 56], [w - 40, h - 74], [w - 36, h - 58])
  },
  // Dark carved doors for the wall cabinet and the sideboard.
  carved(t, w, h) {
    t.rect(0, 0, w, h, '#3c2317')
    t.rect(8, 8, w - 16, h - 16, '#4d2e1d')
    for (const [m, c] of [[18, '#2b180f'], [22, '#5f3a25'], [28, '#442818']]) t.rect(m, m, w - 2 * m, h - 2 * m, c)
    for (const s of [-1, 1]) for (const up of [-1, 1]) {
      const p = Array.from({ length: 18 }, (_, i) => [w / 2 + s * (10 + 34 * sin(i * 0.17) + 10 * sin(i * 0.6)), h / 2 + up * (8 + i * 5.6)])
      t.line('#7a4d31', 7, ...p)
      t.line('#2b180f', 1.6, ...p.map(([x, y]) => [x + 3, y + 2]))
    }
    t.disc(w / 2, h / 2, 21, '#7a4d31', 27)
    t.disc(w / 2, h / 2, 13, '#3a2115', 18)
    for (let k = 0; k < 8; k++) t.disc(w / 2 + 17 * cos(k * PI / 4), h / 2 + 22 * sin(k * PI / 4), 4, '#8a5a3a')
  },
  drawer(t, w, h) {
    t.rect(0, 0, w, h, '#40261a')
    t.rect(7, 7, w - 14, h - 14, '#553322')
    t.rect(13, 13, w - 26, h - 26, '#472a1b')
    for (let i = 0; i < 9; i++) t.disc(30 + i * 25, h / 2, 9, i % 2 ? '#6d432b' : '#5d3824', 14)
    t.disc(w / 2, h / 2, 8, '#a58a52')
  },
  lace(t, w, h) {
    for (let x = 0; x < w; x += 32) {
      t.shape('#f3efe2', [x, 0], [x + 32, 0], [x + 32, 48], [x + 16, 88], [x, 48])
      for (const [a, b, r] of [[16, 60, 7], [8, 40, 4.5], [24, 40, 4.5], [16, 26, 6]]) { t.g.globalCompositeOperation = 'destination-out'; t.disc(x + a, b, r, '#000'); t.g.globalCompositeOperation = 'source-over' }
      t.disc(x + 16, 26, 2.6, '#f3efe2')
      t.disc(x + 16, 60, 3, '#f3efe2')
    }
    t.rect(0, 0, w, 7, '#fbf8ee')
  },
  // The lampshade, unrolled: narrow slots near its rim.
  cone(t, w, h) {
    t.rect(0, 0, w, h, '#1f2022')
    for (let x = 4; x < w; x += 12) t.rect(x, h * 0.6, 5, h * 0.29, '#f3ead2')
    t.rect(0, 0, w, 5, '#38393b')
  },
  keys(t, w, h) {
    t.rect(0, 0, w, h, '#17181a')
    for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) { t.disc(20 + i * 21 + j * 5, 17 + j * 25, 9.5, '#c9c6ba'); t.disc(20 + i * 21 + j * 5, 17 + j * 25, 7.6, '#25262a'); t.rect(17 + i * 21 + j * 5, 14 + j * 25, 6, 6, '#e8e4d4') }
    t.rect(52, 110, 150, 7, '#3a3b3f')
  },
  ribbon(t, w, h) {
    t.rect(0, 0, w, h, '#b8322e')
    for (let x = 0; x < w; x += 32) { t.shape('#f7efdc', [x, h / 2], [x + 16, 5], [x + 32, h / 2], [x + 16, h - 5]); t.shape('#b8322e', [x + 8, h / 2], [x + 16, 12], [x + 24, h / 2], [x + 16, h - 12]); t.rect(x + 14, h / 2 - 2, 4, 4, '#f7efdc') }
  },
  sarafan(t, w, h) {
    t.rect(0, 0, w, h, '#b3252a')
    for (let x = 0; x < w; x += 32) { t.rect(x, 0, 5, h, '#8c1b22'); t.rect(x + 18, 0, 3, h, '#cf4a45') }
    for (const y of [h - 58, h - 28]) { t.rect(0, y, w, 14, '#f0d37a'); for (let x = 0; x < w; x += 16) t.shape('#2f6a4d', [x, y + 14], [x + 8, y], [x + 16, y + 14]) }
  },
  blue(t, w, h) { t.rect(0, 0, w, h, '#245a86'); for (let i = 0; i < 160; i++) t.rect((i * 37) % w, (i * 53) % h, 1.2, 9, i % 2 ? '#1c4a70' : '#3a739f') },
  linen(t, w, h) { t.rect(0, 0, w, h, '#f1ecdf'); for (let i = 0; i < w; i += 4) { t.rect(i, 0, 1, h, '#ddd6c4'); t.rect(0, i, w, 1, '#e3ddcd') } },
  // Sand with what was dug out of it: potsherds, arrowheads, a knife, beads.
  finds(t, w, h) {
    const random = chance(71)
    t.rect(0, 0, w, h, '#cc9b52')
    for (let i = 0; i < 2600; i++) t.rect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 2, ['#b07f3b', '#e0b56c', '#9a6a2e', '#eac583'][i % 4])
    for (let i = 0; i < 40; i++) t.disc(random() * w, random() * h, 3 + random() * 6, ['#a79a83', '#8c7f69', '#c9bda4'][i % 3], 2 + random() * 4, random() * 3)
    const at = (x, y, a, draw) => { t.g.save(); t.g.translate(x + 3, y + 3); t.g.rotate(a); t.g.globalAlpha = 0.35; draw('#4a2e10'); t.g.restore(); t.g.save(); t.g.translate(x, y); t.g.rotate(a); draw(); t.g.restore() }
    const iron = '#4b4a47'
    for (let i = 0; i < 6; i++) at(40 + i * 24, 34 + (i % 2) * 22, 0.4 + i * 0.7, c => { t.shape(c ?? iron, [-15, 0], [-3, -5], [1, 0], [-3, 5]); t.rect(0, -1.4, 13, 2.8, c ?? iron) })
    at(238, 42, 0.12, c => { t.shape(c ?? iron, [-44, -5], [26, -7], [44, 0], [26, 4], [-44, 4]); t.rect(-66, -5, 24, 9, c ?? '#7a5130') })
    at(230, 98, -0.1, c => { for (let k = 0; k < 13; k++) t.disc(-42 + k * 7, 9 * sin(k * 0.5), 4, c ?? ['#3f7fa0', '#c9a24a', '#a5392c'][k % 3]) })
    for (let i = 0; i < 7; i++) at(320 + (i % 4) * 34, 40 + (i >> 2) * 56 + (i % 2) * 12, i, c => { t.shape(c ?? '#8f4f33', [-14, -9], [10, -13], [15, 6], [-8, 12]); if (!c) for (let k = -1; k < 2; k++) t.line('#6b3722', 1.6, [-10, k * 6], [10, k * 6 - 3]) })
    at(74, 104, 0.2, c => { t.rect(-24, -9, 48, 8, c ?? '#d9ceb2'); for (let k = -23; k < 24; k += 5) t.rect(k, -1, 3, 15, c ?? '#d9ceb2') })
    at(470, 60, 0.5, c => { t.g.strokeStyle = c ?? '#8f7434'; t.g.lineWidth = 6; t.g.beginPath(); t.g.arc(0, 0, 18, 0.5, 5.8); t.g.stroke(); t.rect(-24, -2, 48, 4, c ?? '#8f7434') })
    at(148, 106, -0.4, c => { t.g.strokeStyle = c ?? iron; t.g.lineWidth = 5; t.g.beginPath(); t.g.arc(0, 0, 15, 0.4, 3.9); t.g.stroke() })
  },
  rug(t, w, h) { for (let y = 0; y < h; y += 6) { t.rect(0, y, w, 6, ['#41526b', '#5d6f8a', '#33415a', '#8a94a6', '#4a5f80'][(y / 6 * 3) % 5]); for (let x = (y / 6 % 2) * 6; x < w; x += 12) t.rect(x, y, 5, 5, '#ffffff14') } },
  wicker(t, w, h) { t.rect(0, 0, w, h, '#7a4d28'); for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 8 - 8; x < w; x += 16) { t.rect(x, y, 14, 7, '#a06c3a'); t.rect(x, y, 14, 2, '#c08a50') } },
  case(t, w, h) {
    t.rect(0, 0, w, h, '#ffffff')
    t.rect(0, h * 0.44, w, 4, '#00000055')
    for (const x of [0, w - 24]) for (const y of [0, h - 24]) t.rect(x, y, 24, 24, '#00000030')
    for (const x of [44, w - 62]) { t.rect(x, h * 0.36, 18, 24, '#d9cfae'); t.rect(x + 5, h * 0.42, 8, 8, '#4a4434') }
  },
  fur(t, w, h) { const random = chance(11); t.rect(0, 0, w, h, '#b59a79'); for (let i = 0; i < 2600; i++) { const x = random() * w, y = random() * h; t.line(['#d9c6a6', '#8a6e50', '#f0e4cc', '#6e543b'][i % 4], 1.4, [x, y], [x + 5 - random() * 4, y + 9 + random() * 8]) } },
  hide(t, w, h) { const random = chance(13); t.rect(0, 0, w, h, '#6b4a32'); for (let i = 0; i < 2200; i++) { const x = random() * w, y = random() * h; t.line(['#7d5a3e', '#4a3121', '#8f6b4b', '#3a271a'][i % 4], 1.4, [x, y], [x + 4, y + 7 + random() * 8]) } },
  turf(t, w, h) {
    const random = chance(19)
    t.rect(0, 0, w, h, '#66643a')
    for (let i = 0; i < 260; i++) t.disc(random() * w, random() * h, 6 + random() * 16, ['#5b6b30', '#7a6a3c', '#86733f', '#4f5a2a'][i % 4] + 'aa', 5 + random() * 10)
    for (let i = 0; i < 2600; i++) { const x = random() * w, y = random() * h; t.line(['#a08a4e', '#6f8038', '#c0a662', '#4a5626', '#8c5f38'][i % 5], 1.3, [x, y], [x + 4 - random() * 8, y - 6 - random() * 9]) }
  },
  canvas(t, w, h) {
    const random = chance(23)
    t.rect(0, 0, w, h, '#e9e3d3')
    for (let i = 0; i < 24; i++) t.disc(random() * w, random() * h, 30 + random() * 50, i % 2 ? '#f6f2e60f' : '#b8ad9412', 20 + random() * 30)
    t.rect(0, 0, 3, h, '#b9ae98')
    t.rect(5, 0, 1.4, h, '#cfc6b3')
    for (let i = 0; i < 5; i++) t.line('#cfc6b3aa', 2, [random() * w, h], [random() * w, h * 0.4])
  },
  plate0(t) { plate(t, () => { for (const a of [0.6, 2.7, 4.8]) { flower(t, 64 + 47 * cos(a), 64 + 47 * sin(a), 8, '#c94f6d', '#f2d06b'); for (const k of [-0.24, 0.24]) t.disc(64 + 48 * cos(a + k), 64 + 48 * sin(a + k), 5, '#5f8f4c', 2.6, a) } }) },
  plate1(t) { plate(t, () => { for (let k = 0; k < 16; k++) t.disc(64 + 49 * cos(k * PI / 8), 64 + 49 * sin(k * PI / 8), 3.6, k % 2 ? '#3f6fa8' : '#6f97c4') }, '#3f6fa8') },
  plate2(t) { plate(t, () => { flower(t, 60, 62, 12, '#d9637f', '#f2d06b'); flower(t, 76, 76, 8, '#e59ab0', '#f2d06b'); for (const [x, y, a] of [[44, 74, 0.6], [80, 54, -0.7], [56, 84, 1.2]]) t.disc(x, y, 9, '#5f8f4c', 3.4, a) }) },
  // An open rye pasty with pinched edges, and a cream bun from above.
  kalitka(t, w) {
    const c = w / 2
    for (let k = 0; k < 22; k++) t.disc(c + 38 * cos(k * 2 * PI / 22), c + 27 * sin(k * 2 * PI / 22), 8.5, k % 2 ? '#8a5a30' : '#a06c3a')
    t.disc(c, c, 35, '#8f5f33', 24)
    t.disc(c, c, 29, '#f2d891', 19)
    for (let i = 0; i < 9; i++) t.disc(c - 20 + (i * 17) % 40, c - 11 + (i * 11) % 22, 3.4, '#d9a349', 2.4)
  },
  bun(t, w) { const c = w / 2; t.disc(c, c, 36, '#b06f2f'); t.disc(c - 3, c - 3, 32, '#cc8a42'); t.disc(c, c, 21, '#fbf6ea'); t.disc(c - 4, c - 5, 13, '#ffffff'); t.disc(c + 5, c + 4, 4, '#5a4a86') },
  soup(t, w) { const c = w / 2; t.disc(c, c, 46, '#a5552c'); for (let i = 0; i < 13; i++) t.disc(c + 32 * cos(i * 2.4) * (0.3 + (i % 5) / 6), c + 32 * sin(i * 2.4) * (0.3 + (i % 5) / 6), 6, ['#e8963a', '#f3e6b4', '#6f9a3f'][i % 3], 4, i); t.disc(c, c, 11, '#fbf6ea', 8) },
  dots(t, w, h) { t.rect(0, 0, w, h, '#c81f26'); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) t.disc(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 9, '#f7efe4') },
  face(t, w, h) {
    t.disc(w / 2, h / 2, 44, '#f1cfb2', 52)
    for (const s of [-1, 1]) { t.disc(w / 2 + s * 16, 48, 6, '#ffffff', 3.6); t.disc(w / 2 + s * 16, 48, 3, '#4a3a2c'); t.line('#7a5a42', 2.4, [w / 2 + s * 9, 38], [w / 2 + s * 24, 38]); t.disc(w / 2 + s * 24, 66, 8, '#e9a48f66') }
    t.line('#cf9f80', 2.4, [w / 2, 48], [w / 2 - 3, 62], [w / 2 + 3, 63])
    t.line('#b8564a', 3.4, [w / 2 - 9, 78], [w / 2, 81], [w / 2 + 9, 78])
  },
  badge(t, w, h) { t.rect(0, 0, w, h, '#fbf6ea'); t.text('Milka', w / 2, h / 2 + 1, 'italic bold 30px Georgia', '#6d2a26', w - 12) },
  soap(t, w, h) { t.rect(0, 0, w, h, '#8a6a48'); t.rect(8, 10, w - 16, h - 20, '#f1ead8'); t.text('мыло', w / 2, h / 2, 'italic 18px Georgia', '#5a4632', w - 20) },
  book0(t, w, h) { t.rect(0, 0, w, h, '#4a5f78'); t.rect(8, 14, w - 16, 26, '#e9dcc0'); t.text('Карелия', w / 2, 27, 'bold 13px Georgia', '#2a3442', w - 18); firs(t, 8, w - 8, h - 14, chance(5), '#dfe6e0', 34) },
  book1(t, w, h) { t.rect(0, 0, w, h, '#e6ded0'); t.shape('#c98f9b', [0, h], [w, h], [w, h * 0.45]); t.shape('#8aa0b8', [0, h], [0, h * 0.6], [w, h]); t.text('Руны', w / 2, 24, 'bold 16px Georgia', '#33302a', w - 14) },
  magnets(t, w, h) {
    const random = chance(31)
    for (let i = 0; i < 11; i++) {
      const x = 12 + (i % 3) * 50, y = 10 + (i / 3 | 0) * 47 + random() * 7
      t.rect(x, y, 34, 27, ['#2f6c9c', '#c9453a', '#3f9562', '#e59a2f', '#7a5a8a'][i % 5])
      t.rect(x + 3, y + 3, 28, 12, '#cfe3ee')
      t.disc(x + 17, y + 15, 8, '#f6e6b4', 5)
    }
  },
  petunia(t, w, h) { bush(t, w, h, chance(61), ['#c22a72', '#e04a94', '#a51f63', '#f08abb'], '#f6e6b4', ['#5f8f3c', '#74a548', '#4c7a34']) },
  geranium(t, w, h) { bush(t, w, h, chance(67), ['#d8342f', '#e8604f', '#ee8fa8', '#c2252a'], '#f9d4c4', ['#5a8a42', '#6f9c4c', '#8a6f3a']) },
  fireweed(t) { fireweed(t.g, chance(73)) },
  log(t, w) { const c = w / 2; t.rect(0, 0, w, w, '#6b4c30'); t.disc(c, c, 31, '#cfa468'); for (const [r, k] of [[27, '#b88a4e'], [25, '#d9b27a'], [18, '#b88a4e'], [16, '#d9b27a'], [9, '#b0824a'], [7, '#d0a468']]) t.disc(c, c, r, k); t.line('#8a6236', 2, [c, c], [c + 25, c + 9]) },
  bark(t, w, h) { t.rect(0, 0, w, h, '#7b5a3c'); for (let i = 0; i < 70; i++) t.rect((i * 29) % w, (i * 17) % h, 12, 2, i % 2 ? '#5b4029' : '#94704c') },
  plaid(t, w, h) { t.rect(0, 0, w, h, '#7f8f8c'); for (let i = 0; i < w; i += 24) { t.rect(i, 0, 8, h, '#2f5f7acc'); t.rect(i + 14, 0, 2.4, h, '#c9603a') } for (let i = 0; i < h; i += 24) { t.rect(0, i, w, 8, '#2f5f7a88'); t.rect(0, i + 14, w, 2.4, '#c9603acc') } },
  berry(t, w) { t.disc(w / 2, w / 2, 30, '#7a4a28'); t.disc(w / 2, w / 2, 25, '#3a3560'); for (let i = 0; i < 16; i++) t.disc(w / 2 + 18 * cos(i * 2.4) * (i / 16), w / 2 + 18 * sin(i * 2.4) * (i / 16), 4, i % 3 ? '#4a4580' : '#6a64a6') },
}
for (const [i, title] of ['Что носили', 'Что нашли', 'Как строили'].entries()) drawings['note' + i] = (t, w, h) => {
  card(t, w, h, '#f7f5ee', '#c9c5b8')
  t.text(title, 12, 20, 'bold 16px Georgia', '#33302a', 100, 'left')
  lines(t, 12, 38, 92, 6, 10, '#8a857a', chance(80 + i), 2.2)
  photo(t, 114, 14, 56, 80, ['people', 'lake', 'house'][i], chance(90 + i))
}

let sheet
export function milkaPrint(surface, parts) {
  sheet ??= paint(away(surface, 'milkaPrint'), size, crops, (t, id, w, h) => drawings[id](t, w, h))
  return parts ? printer(parts, sheet, crops, size) : sheet
}

// Upright boards, eight to 1.2 m and 2.4 m tall. Pale, so that each wall
// takes the colour it is given: old red paint, bare spruce or new pine.
export const boardTile = [1.2, 2.4]
let boards
export const timber = surface => boards ??= surface(512, 1024, (g, w, h) => {
  const t = tools(g), random = chance(37), wide = w / 8
  t.rect(0, 0, w, h, '#d9d9d9')
  for (let i = 0; i < 8; i++) {
    const tone = 205 + random() * 40 | 0
    t.rect(i * wide, 0, wide, h, `rgb(${tone},${tone},${tone - 4})`)
    for (let k = 0; k < 24; k++) t.rect(i * wide + 3 + random() * (wide - 8), 0, 0.8 + random() * 1.8, h, random() < 0.6 ? '#00000014' : '#ffffff1c')
    for (let k = 0; k < 2; k++) { const x = i * wide + 12 + random() * (wide - 24), y = random() * h; t.disc(x, y, 4, '#00000040', 6); t.disc(x, y, 7, '#0000001c', 13) }
    t.rect(i * wide, 0, 3.4, h, '#00000088')
    t.rect(i * wide + 3.4, 0, 2.6, h, '#ffffff38')
    for (const y of [70, 540, 960]) t.disc(i * wide + wide / 2, y, 2, '#00000070')
  }
})
// Split granite blocks in grey mortar, three metres by one and a half.
export const stoneTile = [3, 1.5]
export const graniteBlocks = surface => away(surface, 'graniteBlocks')(1024, 512, (g, w, h) => {
  const t = tools(g), random = chance(43)
  t.rect(0, 0, w, h, '#a8a49a')
  for (let j = 0; j < 4; j++) {
    let x = -random() * 90
    const y = j * h / 4
    while (x < w) {
      const long = 90 + random() * 150, tone = [[176, 164, 152], [160, 156, 150], [184, 158, 142], [146, 142, 136]][random() * 4 | 0]
      for (const k of [0, w]) t.shape(`rgb(${tone})`, [x + 6 - k + random() * 4, y + 6], [x + long - 6 - k, y + 5 + random() * 5], [x + long - 5 - k, y + h / 4 - 7], [x + 7 - k, y + h / 4 - 5 - random() * 5])
      x += long
    }
  }
  for (let i = 0; i < 9000; i++) t.rect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 2, random() < 0.5 ? '#0000001e' : '#ffffff20')
  for (let i = 0; i < 24; i++) t.disc(random() * w, random() * h, 16 + random() * 60, '#5a6a3a16', 8 + random() * 24)
})
let masonry
export const stones = surface => masonry ??= graniteBlocks(surface)

// Trodden sand: one picture of the yard and the paths that leave it. It is
// opaque where people walk and breaks up among the grass at its edges.
export const sand = { west: 217, east: 267, north: 774, south: 824 }
export function sandMap(surface, yard, trails) {
  return away(surface, 'sandMap', yard, trails)(1024, 1024, (g, w, h) => {
    const t = tools(g), random = chance(59), k = w / (sand.east - sand.west)
    const at = ([x, z]) => [(x - sand.west) * k, (z - sand.north) * k]
    g.filter = 'blur(5px)'
    t.shape('#c2a67c', ...yard.map(at))
    for (const { points, width } of trails) t.line('#b89c74', width * k, ...points.map(at))
    // Soften one layer of colour, rather than running a separate blur
    // and composite for every patch of sand.
    const patches = spare(w, h)
    const spots = tools(patches.getContext('2d', { willReadFrequently: true }))
    for (let i = 0; i < 240; i++) {
      const x = random() * w, y = random() * h, rx = 14 + random() * 40, ry = 10 + random() * 24
      spots.disc(x, y, rx, ['#a58a62', '#d6bd94', '#9a835c', '#cdb287'][i % 4], ry)
    }
    g.filter = 'blur(16px)'
    g.globalCompositeOperation = 'source-atop'
    g.drawImage(patches, 0, 0)
    g.filter = 'none'
    for (let i = 0; i < 42000; i++) t.rect(random() * w, random() * h, 1 + random() * 1.6, 1, ['#8f764f66', '#e6d2ac66', '#7d684a55'][i % 3])
    for (let i = 0; i < 2400; i++) t.disc(random() * w, random() * h, 0.4 + random() * 0.6, i % 2 ? '#8d8478' : '#dccfb4')
    // Two lines worn by cars that turn in from the road.
    g.globalAlpha = 0.2
    for (const o of [-0.8, 0.8]) t.line('#7a6242', 9, ...[[265, 780 + o], [258, 784 + o], [251, 787 + o], [246, 789 + o]].map(at))
    g.globalAlpha = 1
    g.globalCompositeOperation = 'destination-out'
    // Sample the original verge once. Reading after each dab forces the
    // browser to finish thousands of tiny pending canvas operations.
    const pixels = g.getImageData(0, 0, w, h).data
    for (let i = 0; i < 5200; i++) {
      const x = random() * w, y = random() * h
      if (pixels[4 * (Math.floor(y) * w + Math.floor(x)) + 3] < 200) t.disc(x, y, 0.8 + random() * 2, '#000000')
    }
    g.globalCompositeOperation = 'source-over'
  }, { willReadFrequently: true })
}

// Brown boards underfoot, worn by the doors.
export const milkaFloor = surface => away(surface, 'milkaFloor')(1024, 1024, (g, w, h) => {
  const t = tools(g), random = chance(47)
  t.rect(0, 0, w, h, '#4d382a')
  for (let i = 0; i < 30; i++) for (let x = -random() * 420; x < w;) {
    const long = 260 + random() * 260, y = i * h / 30
    t.rect(x, y, long - 1.6, h / 30 - 1.2, `hsl(${22 + random() * 9} ${20 + random() * 12}% ${33 + random() * 10}%)`)
    for (let k = 0; k < 5; k++) t.rect(x, y + random() * 30, long, 1, random() < 0.6 ? '#2a1c1230' : '#d9bf9a22')
    x += long
  }
  g.filter = 'blur(34px)'
  t.rect(w * 0.55, h * 0.12, w * 0.3, h * 0.8, '#d9c3a033')
  g.filter = 'none'
})
