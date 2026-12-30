import { discPrint, soapLabel } from './toyPrint.js'
import { food } from './foodPlan.js'
import { away, pack, paint, printer } from './sheet.js'

// Signs, posters and everything for the beach at «Эверест», drawn from
// scratch. The goods are of the kind such shops sell, with no real labels.
const { PI, cos, sin, abs } = Math
const chance = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647

export const headings = {
  sweets: ['КОНФЕТЫ · ПЕЧЕНЬЕ', '#8d2f45'], tea: ['ЧАЙ · КОФЕ', '#7a4a22'], bread: ['ХЛЕБ', '#a8681f'], home: ['ВСЁ ДЛЯ ДОМА', '#3c5f8a'],
  tins: ['КОНСЕРВЫ', '#2f6f5e'], fish: ['РЫБА И СОЛЕНЬЯ', '#2f6f5e'], water: ['ВОДА · КВАС', '#23698f'], grocery: ['БАКАЛЕЯ', '#6d7a2c'], pasta: ['МАКАРОНЫ · МАСЛО', '#a4561f'],
  drinks: ['ЛИМОНАД', '#23698f'], snacks: ['К ЧАЮ И В ДОРОГУ', '#7b3f7a'], beach: ['ВСЁ ДЛЯ ПЛЯЖА', '#0f7fa8'], lake: ['НА ОЗЕРО', '#0f7fa8'],
}
// The price cards of the things that are not food.
export const tags = { ring: ['Круг', 390], ball: ['Мяч', food('myach').price], bucket: ['Ведёрко', 180], hat: ['Панама', 350], towel: ['Полотенце', 590], slippers: ['Сланцы', 290], mattress: ['Матрас', 990], coal: ['Уголь', 210], cream: ['От солнца', 320], set: ['Формочки', 160], frisbee: ['Тарелка', food('tarelka').price], flask: ['Термос', 890] }
export const cards = ['goggles', 'shades', 'floats', 'armbands', 'pistol', 'badminton', 'kite', 'dominoes']
const sizes = {
  mural: [1240, 190], ice: [640, 104], chest: [640, 240], chestEnd: [230, 180], menu: [300, 400], lakeside: [300, 410], corner: [400, 280], notices: [300, 220],
  hours: [150, 210], calendar: [180, 260], clock: [128, 128], badge: [150, 47], till: [150, 45], dial: [160, 160], push: [120, 40],
  ball: [160, 96], frisbee: [192, 192], soap: [192, 72], mattress: [140, 340], straw: [96, 64], cream: [64, 120], spray: [56, 120], coal: [160, 200], set: [120, 150], slipper: [60, 130], reeds: [256, 128],
}
for (const id of Object.keys(headings)) sizes['head_' + id] = [470, 62]
for (const id of Object.keys(tags)) sizes['tag_' + id] = [110, 40]
for (const id of cards) sizes[id] = [110, 150]
for (let i = 0; i < 4; i++) sizes['ring' + i] = [420, 64]
for (let i = 0; i < 5; i++) sizes['towel' + i] = [170, 240]
export const size = 2048
export const crops = pack(sizes, size)

const frame = (t, w, h, back, edge, wide = 6) => { t.rect(0, 0, w, h, edge); t.rect(wide, wide, w - 2 * wide, h - 2 * wide, back) }
const fade = (t, x, y, w, h, ...stops) => {
  const g = t.g.createLinearGradient(0, y, 0, y + h)
  stops.forEach(([at, color]) => g.addColorStop(at, color))
  t.g.fillStyle = g
  t.g.fillRect(x, y, w, h)
}
const pine = (t, x, y, h, color) => {
  t.rect(x - h * 0.025, y - h * 0.2, h * 0.05, h * 0.2, '#5d4230')
  for (let k = 0; k < 4; k++) t.shape(color, [x - h * (0.24 - k * 0.045), y - h * (0.12 + k * 0.2)], [x + h * (0.24 - k * 0.045), y - h * (0.12 + k * 0.2)], [x, y - h * (0.46 + k * 0.18)])
}
const flake = (t, x, y, r, color, weight = 3) => {
  for (let k = 0; k < 6; k++) {
    const a = k * PI / 3, p = (d, b = 0) => [x + r * d * cos(a + b), y + r * d * sin(a + b)]
    t.line(color, weight, [x, y], p(1))
    for (const s of [-1, 1]) t.line(color, weight * 0.8, p(0.55), p(0.85, s * 0.3))
  }
}
// One peak with a lit and a shaded side, and snow that ends in a ragged line.
function peak(t, x, y, w, h, random, { rock = '#7f93a8', dark = '#5c7089', snow = '#ffffff', shade = '#c9d9e8', line = 0.5 } = {}) {
  const top = [x, y - h], ridge = [[x, y - h]]
  for (let k = 1; k <= 6; k++) ridge.push([x + w * 0.05 * (random() - 0.35) * k, y - h * (1 - k / 6)])
  t.shape(rock, [x - w / 2, y], top, ...ridge.slice(1))
  t.shape(dark, [x + w / 2, y], top, ...ridge.slice(1))
  const cut = side => {
    const list = [top]
    for (let k = 0; k <= 6; k++) {
      const s = side * (1 - k / 6), depth = line * (k % 2 ? 0.72 : 1) * (0.9 + 0.2 * random())
      list.push([x + s * w / 2 * depth, y - h * (1 - depth)])
    }
    return list
  }
  t.shape(snow, ...cut(-1))
  t.shape(shade, ...cut(1))
  for (let k = 0; k < 5; k++) { const d = line + 0.06 + 0.1 * random(), s = -random(); t.shape(snow, [x + s * w / 2 * d, y - h * (1 - d)], [x + s * w / 2 * d + 5, y - h * (0.9 - d)], [x + s * w / 2 * d - 4, y - h * (0.88 - d)]) }
}
const waves = (t, x, y, w, rows, step, color, random) => { for (let j = 0; j < rows; j++) for (let i = 0; i < w / 34; i++) t.rect(x + random() * w, y + (j + random()) * step, 12 + random() * 26, 1.6, color) }

// Ice creams for the freezer, each about r tall and standing at x, y.
const cone = (t, x, y, r, cream = '#fff3d9') => {
  t.shape('#d99a4e', [x - r * 0.24, y - r * 0.5], [x + r * 0.24, y - r * 0.5], [x, y])
  for (let k = -2; k < 3; k++) t.line('#b4742f', r * 0.014, [x + k * r * 0.09, y - r * 0.5], [x + k * r * 0.02, y - r * 0.08])
  t.disc(x, y - r * 0.55, r * 0.27, cream, r * 0.14)
  t.disc(x, y - r * 0.7, r * 0.21, cream, r * 0.14)
  t.disc(x, y - r * 0.84, r * 0.12, cream, r * 0.12)
  t.line('#d8c39a', r * 0.02, [x - r * 0.2, y - r * 0.6], [x + r * 0.2, y - r * 0.66])
}
const lolly = (t, x, y, r, coat = '#5a2f1c') => {
  t.rect(x - r * 0.05, y - r * 0.25, r * 0.1, r * 0.25, '#e8c993')
  t.g.fillStyle = coat
  t.g.beginPath()
  t.g.roundRect?.(x - r * 0.2, y - r, r * 0.4, r * 0.78, r * 0.18)
  t.g.fill()
  t.rect(x - r * 0.13, y - r * 0.86, r * 0.05, r * 0.5, '#ffffff38')
  t.disc(x + r * 0.13, y - r * 0.95, r * 0.09, '#fff7e4', r * 0.07)
}
const paperCup = (t, x, y, r) => {
  t.shape('#f3f5f7', [x - r * 0.28, y - r * 0.55], [x + r * 0.28, y - r * 0.55], [x + r * 0.2, y], [x - r * 0.2, y])
  t.shape('#2f77b8', [x - r * 0.26, y - r * 0.42], [x + r * 0.26, y - r * 0.42], [x + r * 0.22, y - r * 0.14], [x - r * 0.22, y - r * 0.14])
  t.disc(x, y - r * 0.6, r * 0.27, '#fff6e2', r * 0.14)
}

const boats = (t, x, y, k, sail) => { t.shape('#6d4630', [x - 26 * k, y], [x + 26 * k, y], [x + 17 * k, y + 9 * k], [x - 19 * k, y + 9 * k]); t.shape(sail, [x + 2 * k, y - 4 * k], [x + 2 * k, y - 52 * k], [x + 24 * k, y - 4 * k]); t.shape('#ffffff', [x - 2 * k, y - 4 * k], [x - 2 * k, y - 42 * k], [x - 17 * k, y - 4 * k]) }

export const draw = {
  mural(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#4f93c8'], [0.65, '#bfe0ee'], [1, '#e9f3ee'])
    for (let i = 0; i < 9; i++) { const x = random() * w, y = 14 + random() * 60; for (let k = 0; k < 5; k++) t.disc(x + k * 17 - 34, y + abs(k - 2) * 2, 20, '#ffffff70', 7) }
    for (const [x, W, H] of [[90, 300, 62], [340, 330, 84], [900, 360, 88], [1150, 300, 66]]) peak(t, x, h * 0.86, W, H, random, { rock: '#8fa6bb', dark: '#738ca5', line: 0.42 })
    peak(t, 620, h * 0.88, 520, 156, random, { line: 0.6 })
    // A red flag on the very top.
    t.line('#5b4634', 2.5, [620, 16], [620, 2])
    t.shape('#d63a2f', [621, 2], [643, 7], [621, 12])
    fade(t, 0, h * 0.84, w, h * 0.16, [0, '#5f8f5a'], [1, '#3e6b41'])
    for (let x = -6; x < w; x += 13 + random() * 15) pine(t, x, h * (0.93 + 0.08 * random()), 26 + random() * 26, random() < 0.5 ? '#2f5d3c' : '#3f7146')
    for (const x of [176, w - 176]) { t.g.save(); t.g.shadowColor = '#1d3f63'; t.g.shadowBlur = 7; t.text('ЭВЕРЕСТ', x, 46, 'bold 50px Georgia', '#ffffff', 280); t.g.restore() }
  },
  ice(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#2f86c6'], [1, '#1b5a97'])
    for (const [x, r] of [[58, 31], [w - 58, 31]]) flake(t, x, h / 2 + 5, r, '#e6f4fc', r / 9)
    t.text('МОРОЖЕНОЕ', w / 2, h / 2 + 3, 'bold 60px Arial', '#ffffff', 400)
    for (let x = 0; x < w; x += 22) t.shape('#ffffff', [x, 0], [x + 22, 0], [x + 11, 8 + random() * 14])
  },
  chest(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#2b7fc2'], [1, '#174f8b'])
    for (let i = 0; i < 26; i++) flake(t, random() * w, random() * h, 4 + random() * 9, '#ffffff55', 1.4)
    peak(t, 500, h, 260, 88, random, { rock: '#5f9ac9', dark: '#3f7cb0', line: 0.62 })
    peak(t, 610, h, 200, 68, random, { rock: '#5f9ac9', dark: '#3f7cb0', line: 0.55 })
    lolly(t, 66, 206, 150)
    cone(t, 140, 214, 168)
    paperCup(t, 220, 206, 128)
    t.g.save()
    t.g.translate(392, 92)
    t.g.rotate(-0.07)
    t.text('Мороженое', 0, 0, 'italic bold 56px Georgia', '#ffffff', 300)
    t.text('пломбир · эскимо · фруктовое', 4, 44, 'bold 19px Arial', '#ffe9a8', 280)
    t.g.restore()
    // The compressor grille is let into the lower corner of the printed panel.
    const x = w - 133, y = h - 58
    t.rect(x - 1, y - 1, 122, 50, '#133f64')
    fade(t, x, y, 120, 48, [0, '#93bcd4'], [0.06, '#457ea5'], [1, '#235b84'])
    for (const a of [x + 9, x + 64]) for (let i = 0; i < 6; i++) {
      const b = y + 8 + 6 * i
      t.line('#183c58', 3, [a, b], [a + 47, b])
      t.line('#7cacc8', 1, [a, b - 2], [a + 47, b - 2])
    }
    for (const a of [x + 4, x + 116]) for (const b of [y + 4, y + 44]) t.disc(a, b, 1.5, '#bccad2')
  },
  chestEnd(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#2b7fc2'], [1, '#174f8b'])
    for (let i = 0; i < 8; i++) flake(t, random() * w, random() * h, 5 + random() * 8, '#ffffff55', 1.4)
    cone(t, w * 0.32, h - 16, 138)
    lolly(t, w * 0.68, h - 20, 118, '#d6477b')
  },
  menu(t, w, h, random) {
    frame(t, w, h, '#eef7fc', '#2b74b0', 9)
    t.rect(9, 9, w - 18, 62, '#2b74b0')
    t.text('Мороженое', w / 2, 42, 'italic bold 37px Georgia', '#ffffff', w - 40)
    ;[['Пломбир «48 копеек»', 65], ['Ленинградское', 62], ['Лакомка', 58], ['Ласунка', 64], ['В стаканчике', 45], ['На вафлях', 52], ['Фруктовое', 35], ['Советское', 49]].forEach(([name, price], i) => {
      const y = 98 + i * 29
      t.text(name, 22, y, 'bold 17px Arial', '#24364a', 196, 'left')
      t.line('#9db7c9', 1.4, [22, y + 12], [w - 22, y + 12])
      t.text(price + ' ₽', w - 22, y, 'bold 18px Arial', '#c4322c', 60, 'right')
    })
    cone(t, 66, 388, 66)
    lolly(t, 122, 388, 62)
    paperCup(t, 180, 386, 62)
    lolly(t, 236, 388, 62, '#e0762f')
    for (let i = 0; i < 6; i++) flake(t, 24 + random() * (w - 48), 84 + random() * 6, 4, '#8fc3e2', 1.2)
  },
  // A summer day on the lake, between granite and pines.
  lakeside(t, w, h, random) {
    fade(t, 0, 0, w, h * 0.5, [0, '#66b3dd'], [1, '#d9eef0'])
    t.disc(222, 70, 27, '#ffdf6b')
    for (let k = 0; k < 12; k++) t.line('#ffe48a', 3, [222 + 34 * cos(k * PI / 6), 70 + 34 * sin(k * PI / 6)], [222 + 46 * cos(k * PI / 6), 70 + 46 * sin(k * PI / 6)])
    fade(t, 0, h * 0.44, w, h * 0.4, [0, '#6fb4c8'], [1, '#2d7f9f'])
    for (let x = 0; x < w; x += 9) pine(t, x, h * 0.455, 16 + random() * 16, '#4d7f63')
    waves(t, 0, h * 0.47, w, 12, 12, '#ffffff80', random)
    boats(t, 104, 236, 1.05, '#e2543c')
    boats(t, 214, 214, 0.6, '#f0b93a')
    t.shape('#efd79c', [0, h], [0, 332], [70, 318], [170, 330], [w, 306], [w, h])
    for (let i = 0; i < 260; i++) t.rect(random() * w, 336 + random() * 74, 2, 1, '#c9a96a')
    t.shape('#a48d83', [0, 350], [0, 268], [32, 262], [62, 296], [66, 352])
    t.shape('#c0aaa0', [0, 268], [32, 262], [48, 282], [0, 300])
    for (const [x, y, k] of [[18, 268, 128], [272, 330, 150]]) { t.rect(x - 4, y - k * 0.72, 7, k * 0.72, '#a9643a'); for (let j = 0; j < 9; j++) t.disc(x + (random() - 0.5) * k * 0.5, y - k * (0.7 + random() * 0.34), k * 0.15, j % 2 ? '#3f7448' : '#2f5f3b', k * 0.07) }
    // A ring and a ball left on the sand.
    t.disc(158, 368, 28, '#ffffff', 11)
    for (let k = 0; k < 4; k++) t.disc(158 + 23 * cos(k * PI / 2 + 0.5), 368 + 9 * sin(k * PI / 2 + 0.5), 7, '#df3f38', 5)
    t.disc(158, 368, 14, '#e6cd92', 5)
    t.disc(212, 362, 14, '#ffffff'); t.shape('#2f77b8', [212, 348], [224, 354], [212, 362]); t.shape('#df3f38', [212, 376], [200, 370], [212, 362])
    t.g.save(); t.g.shadowColor = '#1b4a66'; t.g.shadowBlur = 6
    t.text('Лето', 98, 48, 'italic bold 52px Georgia', '#ffffff', 170)
    t.text('на озере', 104, 92, 'italic bold 34px Georgia', '#ffffff', 170)
    t.g.restore()
  },
  corner(t, w, h) {
    frame(t, w, h, '#f6f1dd', '#7a5132', 10)
    t.rect(10, 10, w - 20, 44, '#2f6f8f')
    t.text('Уголок покупателя', w / 2, 33, 'bold 25px Arial', '#ffffff', w - 40)
    for (const [i, words] of ['Правила торговли', 'Книга отзывов', 'Телефоны'].entries()) {
      const x = 26 + i * 120
      t.rect(x, 70, 108, 146, '#ffffff'); t.rect(x, 70, 108, 146, '#d9e4ea55')
      t.text(words, x + 54, 86, 'bold 11px Arial', '#33465a', 98)
      for (let k = 0; k < 11; k++) t.rect(x + 10, 104 + k * 9.6, 88 - (k * 37 % 31), 2.6, '#8d99a4')
    }
    t.rect(146, 226, 108, 40, '#b23a32')
    t.text('Жалоб нет', 200, 247, 'italic bold 16px Georgia', '#ffeccb', 96)
  },
  // Handwritten notices of the village.
  notices(t, w, h, random) {
    frame(t, w, h, '#c79a63', '#7a5132', 8)
    for (let i = 0; i < 700; i++) t.rect(8 + random() * (w - 16), 8 + random() * (h - 16), 2, 1, random() < 0.5 ? '#a87b46' : '#dcb67f')
    ;[[18, 20, 122, 82, '#fffef6', ['Отдам котят', 'рыжие и серые']], [154, 16, 126, 72, '#fff3b8', ['Клубника', 'со своего сада']], [24, 116, 116, 84, '#e6f1fb', ['Найдены ключи', 'спросите у продавца']], [152, 102, 126, 98, '#fdeee6', ['Сдам лодку', 'на выходные']]].forEach(([x, y, a, b, color, [one, two]], i) => {
      t.rect(x + 2, y + 3, a, b, '#00000030')
      t.rect(x, y, a, b, color)
      t.text(one, x + a / 2, y + 24, 'italic bold 16px Georgia', '#2f3a63', a - 12)
      t.text(two, x + a / 2, y + 44, 'italic 12px Georgia', '#2f3a63', a - 12)
      for (let k = 0; k < 2; k++) t.rect(x + 14, y + 58 + k * 9, a - 28 - k * 20, 2, '#6d779a')
      t.disc(x + a / 2, y + 6, 4, ['#d23b32', '#2f77b8', '#3f9562', '#e0a52c'][i])
    })
  },
  hours(t, w, h) {
    frame(t, w, h, '#f7f3e6', '#2c5a92', 6)
    t.text('ЭВЕРЕСТ', w / 2, 32, 'bold 25px Arial', '#2c5a92', w - 24)
    t.text('продукты', w / 2, 58, 'italic 17px Georgia', '#2c5a92', w - 24)
    t.text('9 – 21', w / 2, 104, 'bold 37px Georgia', '#33393d', w - 24)
    t.text('без обеда', w / 2, 140, 'italic 18px Georgia', '#33393d', w - 24)
    t.text('ОТКРЫТО', w / 2, 182, 'bold 21px Arial', '#c0392f', w - 24)
  },
  calendar(t, w, h, random) {
    frame(t, w, h, '#ffffff', '#b9c2c8', 2)
    fade(t, 6, 6, w - 12, 118, [0, '#7cc0e0'], [1, '#dff0ef'])
    peak(t, 92, 124, 150, 88, random, { line: 0.6 })
    for (let x = 8; x < w - 8; x += 12) pine(t, x, 126, 20 + random() * 12, '#3f7146')
    t.text('ИЮЛЬ', w / 2, 142, 'bold 19px Arial', '#c0392f', w - 20)
    for (let i = 0; i < 31; i++) { const c = (i + 2) % 7, r = Math.floor((i + 2) / 7); t.text(i + 1, 22 + c * 23, 166 + r * 18, 'bold 13px Arial', c > 4 ? '#c0392f' : '#33393d', 20) }
    t.g.strokeStyle = '#c0392f'; t.g.lineWidth = 2.5; t.g.strokeRect(80, 192, 24, 18)
  },
  clock(t) {
    t.disc(64, 64, 62, '#2c5a92'); t.disc(64, 64, 54, '#fbfaf2')
    for (let k = 0; k < 12; k++) t.line('#2b2f35', k % 3 ? 2 : 5, [64 + 44 * sin(k * PI / 6), 64 - 44 * cos(k * PI / 6)], [64 + 50 * sin(k * PI / 6), 64 - 50 * cos(k * PI / 6)])
    t.line('#2b2f35', 6, [64, 64], [44, 44]); t.line('#2b2f35', 4, [64, 64], [76, 26]); t.line('#c0392f', 1.6, [64, 74], [64, 22]); t.disc(64, 64, 4, '#2b2f35')
  },
  badge(t, w, h) { frame(t, w, h, '#ffffff', '#2c5a92', 3); t.text('Продавец', w / 2, h / 2 + 1, 'bold 24px Arial', '#2c5a92', w - 16) },
  till(t, w, h) {
    fade(t, 0, 0, w, h, [0, '#081316'], [0.7, '#183337'], [1, '#132325'])
    // Inactive segments show faintly through the smoked acrylic.
    const bars = [[2, 0, 12, 0], [14, 2, 14, 12], [14, 16, 14, 26], [2, 28, 12, 28], [0, 16, 0, 26], [0, 2, 0, 12], [2, 14, 12, 14]]
    for (const [i, lit] of ['', '', '12', '01346', '0123456', '012345', '012345'].entries()) {
      const x = 6 + i * 19 + (i > 4 ? 9 : 0)
      for (const [j, [a, b, c, d]] of bars.entries()) {
        t.line(lit.includes(String(j)) ? '#83ffcf' : '#27413e', 3, [x + a, 8 + b], [x + c, 8 + d])
      }
      if (i === 4) t.disc(x + 21, 35, 2.8, '#83ffcf')
    }
    t.shape('#d9ffff19', [0, 0], [w, 0], [w, 8], [0, 23])
  },
  dial(t, w, h) {
    // The same fan dial has a smaller place on the confectioner's sheet.
    t.g.save()
    t.g.scale(w / 160, h / 116)
    fade(t, 0, 0, 160, 116, [0, '#889993'], [0.1, '#f6f4e9'], [0.85, '#e9e6d8'], [1, '#b3bcb3'])
    const ink = '#252e2c', red = '#ac372c'
    const point = (i, r) => [80 + r * sin((i - 50) * 0.016), 100 - r * cos((i - 50) * 0.016)]
    for (let i = 0; i <= 100; i++) {
      const major = i % 10 === 0
      t.line(ink, major ? 1.6 : 0.75, point(i, 91), point(i, major ? 80 : i % 5 ? 87 : 84))
      if (major) t.text(String(i / 100).replace('.', ','), ...point(i, 72), 'bold 8.7px Arial', ink, 11)
    }
    t.text('кг', 80, 45, 'bold 12px Arial', ink, 24)
    t.text('РН-10Ц13У', 80, 64, 'bold 9px Arial', '#326258', 62)
    t.text('до 10 кг', 80, 76, '8px Arial', ink, 48)
    for (const x of [8, 152]) for (const y of [9, 107]) {
      t.disc(x, y, 2.6, '#78807d')
      t.line('#404943', 1, [x - 1, y + 1], [x + 1, y - 1])
    }
    t.shape(red, [77, 101], point(0, 88), [82, 98])
    t.disc(80, 100, 6, ink)
    t.disc(80, 100, 3, '#c3a369')
    t.shape('#ffffff29', [0, 0], [160, 0], [160, 15], [0, 52])
    t.g.restore()
  },
  push(t, w, h) { frame(t, w, h, '#f3f1e6', '#5b4634', 3); t.text('Склад', w / 2, h / 2 + 1, 'bold 22px Arial', '#5b4634', w - 14) },
  ball(t, w, h) { ['#df3f38', '#ffffff', '#2f77b8', '#ffffff', '#f2bd33', '#ffffff', '#3d9a5c', '#ffffff'].forEach((c, i) => t.rect(i * w / 8, 0, w / 8 + 1, h, c)); for (const y of [0, h - 9]) t.rect(0, y, w, 9, '#ffffff') },
  frisbee({ g }, w, h) {
    g.scale(w / 512, h / 512)
    g.beginPath()
    g.arc(256, 256, 255, 0, 2 * PI)
    g.clip()
    discPrint(g)
  },
  soap({ g }, w, h) {
    g.scale(w / 512, h / 192)
    soapLabel(g)
  },
  mattress(t, w, h) { for (let i = 0; i < 7; i++) t.rect(i * w / 7, 0, w / 7 + 1, h, i % 2 ? '#ffffff' : '#1f8fc0'); t.rect(0, h * 0.76, w, 7, '#0f5f86'); for (let i = 0; i < 7; i++) t.rect(i * w / 7, 0, 3, h, '#0b3f5a40') },
  straw(t, w, h, random) { t.rect(0, 0, w, h, '#e6c988'); for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 8) t.rect(x + (y / 6 % 2) * 4, y, 5, 4, random() < 0.5 ? '#f3dda6' : '#cfa95f') },
  cream(t, w, h) { t.rect(0, 0, w, h, '#f7a62a'); t.disc(w / 2, 34, 17, '#fff0a8'); for (let k = 0; k < 10; k++) t.line('#fff0a8', 3, [w / 2 + 21 * cos(k * PI / 5), 34 + 21 * sin(k * PI / 5)], [w / 2 + 28 * cos(k * PI / 5), 34 + 28 * sin(k * PI / 5)]); t.rect(0, 70, w, 30, '#ffffff'); t.text('ЗАГАР', w / 2, 80, 'bold 16px Arial', '#d1541f', w - 6); t.text('SPF 30', w / 2, 93, 'bold 11px Arial', '#d1541f', w - 6) },
  spray(t, w, h) { t.rect(0, 0, w, h, '#2f8a4c'); t.rect(0, 26, w, 58, '#f6f4e4'); t.disc(28, 48, 4, '#3a3a34', 9); for (const s of [-1, 1]) { t.disc(28 + s * 9, 42, 9, '#9fb4b8', 3.5, s * 0.5); t.line('#3a3a34', 1.4, [28, 52], [28 + s * 11, 62]) } t.line('#d0322b', 4, [12, 32], [44, 66]); t.text('КОМАРАМ НЕТ', w / 2, 77, 'bold 8px Arial', '#2f5f3b', w - 4) },
  coal(t, w, h, random) {
    t.rect(0, 0, w, h, '#b98f5c')
    for (let i = 0; i < 500; i++) t.rect(random() * w, random() * h, 6, 1, random() < 0.5 ? '#a47a48' : '#cda574')
    t.rect(12, 26, w - 24, 48, '#2b2826'); t.text('УГОЛЬ', w / 2, 51, 'bold 36px Arial', '#f6c23a', w - 36)
    for (let k = 0; k < 13; k++) t.shape('#2f2b29', ...Array.from({ length: 6 }, (_, i) => [w * (0.2 + random() * 0.6) * 0.12 + 34 + (k % 5) * 23 + 13 * cos(i), 168 - Math.floor(k / 5) * 17 + 10 * sin(i)]))
    for (const [x, r] of [[62, 28], [82, 38], [102, 26]]) { t.shape('#e2622a', [x - 10, 122], [x + 10, 122], [x + 2, 122 - r]); t.shape('#ffc84a', [x - 5, 122], [x + 5, 122], [x + 1, 122 - r * 0.6]) }
    t.text('для шашлыка', w / 2, 187, 'italic bold 16px Georgia', '#4a2f1c', w - 20)
  },
  set(t, w, h) { for (let i = -10; i < 22; i++) { t.line('#ffffffa0', 1.6, [i * 13, 0], [i * 13 + 100, h]); t.line('#ffffffa0', 1.6, [i * 13 + 60, 0], [i * 13 - 40, h]) } },
  slipper(t, w, h) { t.disc(w / 2, h * 0.27, 27, '#2f77b8', 33); t.disc(w / 2, h * 0.73, 23, '#2f77b8', 34); t.rect(9, h * 0.3, 42, h * 0.42, '#2f77b8'); t.line('#f7f4e8', 8, [w / 2, 22], [9, 62]); t.line('#f7f4e8', 8, [w / 2, 22], [w - 9, 62]) },
  reeds(t, w, h, random) { t.rect(0, 0, w, h, '#d8b878'); for (let y = 0; y < h; y += 4) t.rect(0, y, w, 1.4, random() < 0.5 ? '#a98146' : '#efd7a0'); for (let x = 16; x < w; x += 48) t.rect(x, 0, 3, h, '#7d5a30') },
}
// Blister cards for the pegboard, one thing on each.
const things = {
  goggles(t) { for (const s of [-1, 1]) { t.disc(55 + s * 23, 84, 21, '#1f5f8f', 16); t.disc(55 + s * 23, 84, 16, '#9fd8ee', 11); t.line('#1f5f8f', 6, [55 + s * 42, 80], [55 + s * 52, 70]) } t.line('#1f5f8f', 6, [46, 82], [64, 82]) },
  shades(t) { for (const s of [-1, 1]) { t.disc(55 + s * 23, 84, 20, '#26262b', 15); t.disc(55 + s * 23 - 5, 79, 6, '#7d8fa3', 4); t.line('#d23b52', 5, [55 + s * 41, 78], [55 + s * 47, 98]) } t.line('#d23b52', 6, [40, 74], [70, 74]) },
  floats(t) { for (const [x, y, c] of [[26, 74, '#d8382f'], [55, 82, '#f0b52e'], [84, 74, '#3d9a5c']]) { t.line('#2b2f35', 2.4, [x, y - 24], [x, y + 36]); t.disc(x, y, 9, '#ffffff', 15); t.shape(c, [x - 9, y], [x + 9, y], [x + 5, y - 14], [x - 5, y - 14]) } for (const x of [30, 46, 62, 78]) { t.line('#8d8f94', 2, [x, 118], [x, 132], [x + 5, 136], [x + 8, 130]) } },
  armbands(t) { for (const s of [-1, 1]) { t.disc(55 + s * 23, 86, 21, '#f07a2a', 30); t.disc(55 + s * 23, 86, 9, '#fbe3c8', 17); t.disc(55 + s * 23, 66, 4, '#ffffff') } },
  pistol(t) { t.shape('#269968', [18, 66], [84, 66], [84, 84], [56, 84], [48, 114], [30, 114], [36, 84], [18, 84]); t.rect(84, 70, 12, 9, '#f0722a'); t.rect(23, 68, 30, 13, '#159dc0'); t.rect(23, 68, 30, 4, '#a1e5ce'); t.rect(23, 61, 10, 5, '#ed6723'); t.rect(50, 86, 5, 14, '#f0722a') },
  badminton(t) { for (const s of [-1, 1]) { t.line('#8a5a34', 5, [55 + s * 6, 132], [55 + s * 20, 92]); t.disc(55 + s * 25, 74, 15, '#c0392f', 20, s * 0.32); t.disc(55 + s * 25, 74, 11, '#f7f4e8', 16, s * 0.32) } t.shape('#ffffff', [47, 104], [63, 104], [58, 120], [52, 120]); t.disc(55, 122, 5, '#d23b32') },
  kite(t) { t.shape('#e2543c', [55, 50], [84, 78], [55, 78]); t.shape('#f2bd33', [55, 50], [26, 78], [55, 78]); t.shape('#2f77b8', [55, 118], [84, 78], [55, 78]); t.shape('#3d9a5c', [55, 118], [26, 78], [55, 78]); t.line('#4a4a4a', 2, [55, 118], [68, 126], [54, 132], [66, 140]) },
  dominoes(t) { for (const [x, y, a] of [[34, 78, 3], [62, 94, 5]]) { t.rect(x - 12, y - 24, 26, 50, '#1f2226'); t.rect(x - 10, y, 22, 1.6, '#f3f1e6'); for (let k = 0; k < a; k++) { t.disc(x - 5 + (k % 2) * 12, y - 17 + Math.floor(k / 2) * 6, 2.4, '#f3f1e6'); t.disc(x - 5 + ((k + 1) % 2) * 12, y + 7 + Math.floor(k / 2) * 6, 2.4, '#f3f1e6') } } },
}
const titles = { goggles: 'Очки для плавания', shades: 'Очки от солнца', floats: 'Поплавки и крючки', armbands: 'Нарукавники', pistol: 'Водный пистолет', badminton: 'Бадминтон', kite: 'Воздушный змей', dominoes: 'Домино' }
const towels = [
  t => { for (let y = 0; y < 240; y += 30) t.rect(0, y, 170, 15, y % 60 ? '#2f77b8' : '#e2543c') },
  t => { t.rect(0, 0, 170, 240, '#f7b733'); t.disc(85, 104, 40, '#fff1a6'); for (let k = 0; k < 14; k++) t.line('#fff1a6', 7, [85 + 50 * cos(k * PI / 7), 104 + 50 * sin(k * PI / 7)], [85 + 68 * cos(k * PI / 7), 104 + 68 * sin(k * PI / 7)]); for (let x = 0; x < 180; x += 28) t.disc(x, 224, 18, '#e2543c', 12) },
  t => { t.rect(0, 0, 170, 240, '#1f94a8'); for (const [x, y, c, s] of [[52, 54, '#f2bd33', 1], [120, 104, '#ef7f2c', -1], [56, 158, '#ffffff', 1], [118, 204, '#f2bd33', -1]]) { t.disc(x, y, 24, c, 13); t.shape(c, [x - s * 20, y], [x - s * 38, y - 13], [x - s * 38, y + 13]); t.disc(x + s * 13, y - 3, 3, '#16313a') } },
  t => { t.rect(0, 0, 170, 240, '#f3f1e6'); for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) t.rect(i * 29, j * 28, 29, 28, '#3d9a6a') },
  t => { t.rect(0, 0, 170, 240, '#e886a8'); for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const x = 12 + i * 38 + (j % 2) * 18, y = 18 + j * 35; for (let k = 0; k < 5; k++) t.disc(x + 7 * cos(k * 1.257), y + 7 * sin(k * 1.257), 5.4, '#ffffff'); t.disc(x, y, 4, '#f2bd33') } },
]
const bands = [['#e2443a', '#ffffff', 12], ['#2f77b8', '#ffe08a', 16], ['#f2bd33', '#ef7f2c', 10], ['#41a566', '#f7f4e8', 12]]

export function everestPrint(surface, parts) {
  const map = paint(away(surface, 'everestPrint'), size, crops, (t, id, w, h) => {
    const random = chance([...id].reduce((n, c) => n * 31 + c.charCodeAt(0) & 0xffffff, 7) + 11)
    if (draw[id]) return draw[id](t, w, h, random)
    if (things[id]) {
      frame(t, w, h, '#f4f8fa', '#2f86c6', 4)
      t.rect(4, 4, w - 8, 30, '#2f86c6')
      t.text(titles[id], w / 2, 20, 'bold 11px Arial', '#ffffff', w - 14)
      t.disc(w / 2, 9, 3.4, '#173f63')
      return things[id](t)
    }
    const [kind, name] = id.split('_')
    if (kind === 'head') {
      const [words, color] = headings[name]
      frame(t, w, h, color, '#f3ecd6', 4)
      t.text(words, w / 2, h / 2 + 2, 'bold 34px Arial', '#fff8e6', w - 40)
    } else if (kind === 'tag') {
      const [words, price] = tags[name]
      frame(t, w, h, '#fffdf2', '#c9bf9d', 1.5)
      t.text(words, 6, 13, 'bold 13px Arial', '#2b2f35', w - 12, 'left')
      t.text(price + ' ₽', w - 7, 28, 'bold 18px Arial', '#b5302a', 70, 'right')
    } else if (id.startsWith('towel')) towels[id.at(-1)](t)
    else {
      // The print of a swimming ring, once round it.
      const [a, b, n] = bands[id.at(-1)]
      t.rect(0, 0, w, h, b)
      for (let i = 0; i < n; i += 2) t.rect(i * w / n, 0, w / n, h, a)
      if (id === 'ring1') for (let i = 1; i < n; i += 2) t.disc((i + 0.5) * w / n, h / 2, 7, '#e2543c')
      if (id === 'ring3') for (let i = 1; i < n; i += 2) flake(t, (i + 0.5) * w / n, h / 2, 9, '#e2443a', 2.4)
    }
  })
  return parts && printer(parts, map, crops, size)
}

// Small worn tiles, terracotta and cream, paler where people walk: from the
// door to the freezer and along the counters.
export const everestFloor = (surface, { wide, deep, paths }) => {
  const W = 1024, H = 1392
  return surface(W, H, g => {
    const random = chance(605), tile = 0.3, sx = W / wide, sy = H / deep
    for (let j = 0; j * tile < deep; j++) for (let i = 0; i * tile < wide; i++) {
      const pale = (i + j) % 2, k = 0.9 + random() * 0.16
      g.fillStyle = `rgb(${(pale ? [222, 207, 176] : [173, 98, 70]).map(v => v * k | 0).join()})`
      g.fillRect(i * tile * sx, j * tile * sy, tile * sx + 1, tile * sy + 1)
    }
    g.fillStyle = '#6d5a4a90'
    for (let i = 0; i * tile < wide; i++) g.fillRect(i * tile * sx - 0.8, 0, 1.6, H)
    for (let j = 0; j * tile < deep; j++) g.fillRect(0, j * tile * sy - 0.8, W, 1.6)
    // d runs in from the front, and the sheet has the back wall at its top.
    g.lineCap = g.lineJoin = 'round'
    for (const [weight, color] of [[1.5, '#efe3cb16'], [1, '#f3e8d21c'], [0.55, '#f7eedb24']]) for (const path of paths) {
      g.strokeStyle = color
      g.lineWidth = weight * sx
      g.beginPath()
      for (const [x, d] of path) g.lineTo(x * sx, H - d * sy)
      g.stroke()
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = random() < 0.5 ? '#3b2c2030' : '#fff8e828'
      g.fillRect(random() * W, random() * H, 1 + random() * 3, 1)
    }
  })
}
