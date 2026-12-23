import { stamp } from './classicPrint.js'
import { draw as common } from './everestPrint.js'
import { away, pack, paint, printer } from './sheet.js'

// The signs over the door of the shop at Yubileynaya 1, redrawn after the
// street panoramas, and what is printed inside. The frieze of food and the
// stone counter follow a visitor's photograph of the old grocer's in the same
// house. Everything else is made up.
const { PI, cos, sin, round, floor, max } = Math
const chance = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
const red = '#b5281f', wine = '#7f1f2a', cream = '#fbf1d8', ink = '#2f2723', white = '#fffdf6', gold = '#e6b54a', leaf = '#4f8a3a', pink = '#f3b3bf'
const border = (t, w, h, color, weight = 4) => { t.g.strokeStyle = color; t.g.lineWidth = weight; t.g.strokeRect(weight / 2 + 1, weight / 2 + 1, w - weight - 2, h - weight - 2) }
const petals = (t, x, y, r, n, color, heart, turn = 0) => {
  for (let i = 0; i < n; i++) { const a = turn + i * 2 * PI / n; t.disc(x + r * 0.56 * sin(a), y - r * 0.56 * cos(a), r * 0.27, color, r * 0.48, a) }
  t.disc(x, y, r * 0.26, heart)
}
const rose = (t, x, y, r, color, dark) => {
  t.disc(x, y, r, color)
  for (const [k, a] of [[0.74, 0.5], [0.5, 2.4], [0.28, 4.4]]) { t.g.strokeStyle = dark; t.g.lineWidth = r * 0.13; t.g.beginPath(); t.g.arc(x, y, r * k, a, a + 4.1); t.g.stroke() }
}

export const outSize = 1024
export const outCrops = pack({ flowers: [640, 150], meat: [1000, 116], banner: [720, 178], lattice: [420, 140], poster: [230, 310], cheese: [220, 76], hours: [150, 212], paper: [150, 212], pot: [180, 220] }, outSize)
const outside = {
  // Separate letters, with the board showing between them.
  flowers(t, w, h) {
    t.g.shadowColor = '#1b2a16'
    t.g.shadowBlur = 5
    t.g.shadowOffsetY = 4
    t.text('ЦВЕТЫ', w / 2, h / 2 + 6, 'bold 140px Arial', '#58c04a', w - 24)
    t.g.shadowBlur = t.g.shadowOffsetY = 0
  },
  meat(t, w, h) {
    t.g.shadowColor = '#2a1512'
    t.g.shadowBlur = 4
    t.g.shadowOffsetY = 3
    t.text('фермерское', 292, h / 2 + 3, 'bold 86px Arial', '#d62a20', 560)
    t.text('МЯСО', 790, h / 2 + 4, 'bold 112px Arial', '#d62a20', 390)
    t.g.shadowBlur = t.g.shadowOffsetY = 0
  },
  banner(t, w, h, random) {
    t.rect(0, 0, w, h, '#bfd84a')
    for (let i = 0; i < 60; i++) t.disc(random() * w, random() * h, 6 + random() * 22, i % 2 ? '#d6e87255' : '#9fc03a44')
    'ЦВЕТЫ'.split('').forEach((c, i) => t.text(c, 34, 24 + i * 33, 'bold 33px Arial', '#c22a22'))
    const lines = ['Семена · Удобрения', 'Сувениры · Шары с гелием', 'Горшечные растения', 'Искусственные цветы']
    lines.forEach((line, i) => t.text(line, 316, 28 + i * 41, 'bold 32px Arial', '#2f4a1c', 480))
    for (let i = 0; i < 9; i++) t.line('#4a7a2a', 3, [634, 172], [590 + i * 11, 70 + (i * 37) % 50])
    for (let i = 0; i < 9; i++) petals(t, 584 + (i % 3) * 48 + (floor(i / 3) % 2) * 16, 38 + floor(i / 3) * 36, 24, 8, white, '#f0cf52', i)
  },
  // The pressed panels under the shop windows.
  lattice(t, w, h) {
    t.rect(0, 0, w, h, '#5f9aa0')
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) {
      const x = (i + 0.5) * w / 6, y = (j + 0.5) * h / 2, r = 33
      t.g.strokeStyle = '#e9ece4'
      t.g.lineWidth = 6
      t.g.beginPath()
      t.g.arc(x, y, r - 6, 0, 2 * PI)
      t.g.stroke()
      for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; t.disc(x + 13 * cos(a), y + 13 * sin(a), 12, '#e9ece4', 5.5, a) }
      t.disc(x, y, 4, '#5f9aa0')
    }
    for (let i = 0; i <= 6; i++) t.rect(i * w / 6 - 2.5, 0, 5, h, '#dfe3dc')
    for (let j = 0; j <= 2; j++) t.rect(0, j * h / 2 - 2.5, w, 5, '#dfe3dc')
  },
  poster(t, w, h, random) {
    t.rect(0, 0, w, h, '#6a3a92')
    for (let i = 0; i < 26; i++) t.disc(random() * w, random() * h, 3 + random() * 9, '#8a5ab255')
    t.text('Букеты', w / 2, 40, 'italic bold 50px Georgia', '#ffe14a', w - 24)
    t.text('к любому дню', w / 2, 80, 'italic 27px Georgia', white, w - 24)
    for (let i = 0; i < 7; i++) t.line('#4f9a4a', 5, [w / 2, 290], [44 + i * 24, 180 + (i * 29) % 34])
    for (let i = 0; i < 9; i++) rose(t, 44 + (i % 5) * 36 + (i > 4 ? 18 : 0), 150 + (i > 4 ? 42 : 0) + (i % 2) * 14, 21, i % 3 ? '#ffd23a' : '#f59ab4', i % 3 ? '#d08a1a' : '#c2436a')
    t.shape('#fff3c4', [66, 220], [w - 66, 220], [w / 2 + 18, 300], [w / 2 - 18, 300])
  },
  cheese(t, w, h) { t.rect(0, 0, w, h, '#fbe08a'); border(t, w, h, '#b5712a', 5); t.text('СЫРЫ', w / 2, h / 2 + 3, 'bold 52px Arial', '#8a3a1c', w - 24) },
  hours(t, w, h) {
    t.rect(0, 0, w, h, white)
    t.rect(0, 0, w, 38, red)
    t.text('ОТКРЫТО', w / 2, 20, 'bold 25px Arial', white, w - 14)
    for (const [i, line] of ['Мясо', 'Цветы', 'Сладости', 'Продукты'].entries()) t.text(line, w / 2, 64 + i * 28, 'bold 22px Arial', ink, w - 20)
    t.text('Заходите!', w / 2, 184, 'italic bold 25px Georgia', red, w - 16)
  },
  paper(t, w, h) {
    t.rect(0, 0, w, h, '#fbfbf6')
    t.text('Свежая', w / 2, 32, 'bold 27px Arial', ink, w - 16)
    t.text('выпечка', w / 2, 60, 'bold 27px Arial', ink, w - 16)
    for (let i = 0; i < 6; i++) t.rect(18, 88 + i * 15, w - 36 - (i * 41) % 50, 4, '#8d8780')
    t.text('Закрывайте дверь', w / 2, 192, '16px Arial', red, w - 14)
  },
  // One of the two pots that hang on the stair rail.
  pot(t, w, h, random) {
    t.shape('#b86a3c', [48, 128], [132, 128], [118, 212], [62, 212])
    t.rect(42, 118, 96, 16, '#c97c4c')
    for (let i = 0; i < 34; i++) { const a = random() * 6.3, r = random() * 74; t.disc(90 + r * cos(a), 84 + 0.62 * r * sin(a), 13, i % 2 ? '#4a8138' : '#66a04a', 7, a) }
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 16 * Math.sqrt(i); petals(t, 90 + r * cos(a), 76 + 0.62 * r * sin(a), 15, 5, i % 3 ? '#e2507a' : '#fbe9ef', '#ffd34a', a) }
  },
}
const seeded = id => chance([...id].reduce((n, c) => n * 31 + c.charCodeAt(0) & 0xffffff, 7) + 3)
export const sweetShopSigns = surface => paint(away(surface, 'sweetShopSigns'), outSize, outCrops, (t, id, w, h) => outside[id](t, w, h, seeded(id)))
// `share` keeps only that much of the picture, from its left edge.
export const outUv = (id, share = 1) => {
  const [x, y, w, h] = outCrops[id], [l, r, lo, hi] = [(x + 0.5) / outSize, (x + w * share - 0.5) / outSize, 1 - (y + h - 0.5) / outSize, 1 - (y + 0.5) / outSize]
  return [l, lo, r, lo, r, hi, l, hi]
}

export const headings = {
  zefir: 'Зефир · пастила', biscuits: 'Печенье', wafers: 'Вафли · торты', sweets: 'Конфеты', chocolate: 'Шоколад', caramel: 'Карамель · ирис',
  grocery: 'Бакалея', tins: 'Консервы', tea: 'Чай · кофе', milk: 'Молоко', bread: 'Хлеб',
}
export const seeds = ['Огурцы', 'Морковь', 'Редис', 'Укроп', 'Бархатцы', 'Астры']
const sizes = {
  chest: [640, 240], chestEnd: [230, 180], ice: [640, 104], frieze: [1152, 144], stone: [1024, 330], sign: [1000, 170], stall: [900, 130], cuts: [400, 300], tea: [300, 400], birch: [300, 400],
  basket: [420, 300], meat: [560, 90], flowers: [420, 90], cheap: [360, 80], tiles: [256, 256], dial: [128, 96], clock: [128, 128], badge: [150, 47], till: [150, 45], staff: [240, 72], petushok: [150, 76], bouquets: [220, 90],
  marble: [256, 256],
}
for (const id of Object.keys(headings)) sizes['head_' + id] = [380, 60]
for (let i = 0; i < seeds.length; i++) sizes['seed' + i] = [84, 118]
export const size = 1856
export const crops = pack(sizes, size)

// A sweet in its paper, twisted at both ends.
const wrapped = (t, x, y, k, color, paper, turn = 0) => {
  t.g.save()
  t.g.translate(x, y)
  t.g.rotate(turn)
  t.g.scale(k, k)
  for (const s of [-1, 1]) { t.shape(paper, [s * 20, 0], [s * 46, -17], [s * 40, 0], [s * 46, 17]); t.line('#00000022', 1.5, [s * 22, 0], [s * 40, -8]) }
  t.disc(0, 0, 25, color, 16)
  t.rect(-9, -15.4, 18, 30.8, paper)
  t.disc(-6, -8, 10, '#ffffff55', 3)
  t.g.restore()
}
const packs = (t, keys, y, tall) => keys.forEach(([key, x]) => stamp(t.g, key, x, y, tall))
export const draw = {
  till: common.till, badge: common.badge, chest: common.chest, chestEnd: common.chestEnd, ice: common.ice, dial: common.dial, clock: common.clock,
  // Dark red roundels with a yellow picture, and yellow squares with a flower.
  frieze(t, w, h) {
    const s = h
    for (let i = 0; i < 8; i++) {
      const x = (i + 0.5) * s, y = s / 2, y0 = '#f6cf3e'
      t.rect(i * s, 0, s, s, i % 2 ? '#f4c93c' : '#e58a2a')
      if (i % 2) petals(t, x, y, 56, 8, '#e26a1e', '#fff3c0', 0.39)
      else {
        t.disc(x, y, 63, white)
        t.disc(x, y, 56, '#8c1f1c')
        if (i === 0) {
          t.shape(y0, [x - 24, y - 30], [x + 18, y - 30], [x + 10, y + 34], [x - 16, y + 34])
          t.rect(x - 18, y - 12, 30, 5, '#8c1f1c')
          t.disc(x + 28, y - 4, 7, y0, 10)
          t.line(y0, 4, [x + 4, y - 30], [x + 16, y - 46])
        } else if (i === 2) {
          for (let j = 0; j < 4; j++) for (let k = 0; k < 4 - j; k++) t.disc(x + (k - (3 - j) / 2) * 20, y - 14 + j * 17, 9, y0)
          t.disc(x + 14, y - 34, 15, y0, 8, -0.4)
        } else if (i === 4) {
          for (const a of [-0.5, 0, 0.5]) for (let j = 0; j < 5; j++) for (const k of [-1, 1]) t.disc(x + (24 - j * 14) * sin(a) * -1 + k * 6 + (j - 2) * 14 * sin(a) * 2, y - 34 + j * 12, 4.5, y0, 8, k * 0.5)
          for (const a of [-0.5, 0, 0.5]) t.line(y0, 4, [x + 30 * sin(a), y + 4], [x, y + 44])
        } else {
          wrapped(t, x, y - 8, 0.95, y0, '#f9e08a', -0.4)
          t.disc(x, y + 30, 26, y0, 8)
        }
      }
    }
  },
  // Broken slabs of brown and ochre stone set in mortar.
  stone(t, w, h, random) {
    t.rect(0, 0, w, h, '#5a4a3a')
    const nx = 13, ny = 4, points = [], tones = ['#a8763e', '#8f5f32', '#c08c4c', '#7a5230', '#b07f4a', '#9a6a40', '#cfa060']
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) points.push([(i + (j % 2 ? 0.35 : 0) + (i % nx ? random() * 0.5 - 0.25 : 0)) * w / nx, (j + (j % ny ? random() * 0.44 - 0.22 : 0)) * h / ny])
    for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) {
      const at = (a, b) => points[b * (nx + 1) + max(0, a)], quad = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
      const c = quad.reduce(([a, b], [x, y]) => [a + x / 4, b + y / 4], [0, 0]), tone = tones[floor(random() * tones.length)]
      if (i < 0) quad[0] = [-20, quad[0][1]], quad[3] = [-20, quad[3][1]]
      const inset = quad.map(([x, y]) => [x + (c[0] - x) * 0.07, y + (c[1] - y) * 0.09])
      t.shape(tone, ...inset)
      for (let k = 0; k < 16; k++) t.disc(c[0] + (random() - 0.5) * w / nx * 0.7, c[1] + (random() - 0.5) * h / ny * 0.66, 2 + random() * 12, k % 2 ? '#ffffff14' : '#2a180a18', 1 + random() * 5, random() * 3)
      t.line('#ffe9c022', 3, inset[0], inset[1])
    }
  },
  sign(t, w, h, random) {
    const g = t.g.createLinearGradient(0, 0, w, 0)
    for (const [k, c] of [[0, '#b5281f'], [0.5, '#d8432c'], [1, '#b5281f']]) g.addColorStop(k, c)
    t.g.fillStyle = g
    t.g.fillRect(0, 0, w, h)
    border(t, w, h, gold, 8)
    t.text('СЛАДОСТИ', w / 2, h / 2 + 5, 'bold 116px Georgia', '#fff1c4', 610)
    for (const s of [-1, 1]) for (const [x, y, k, a, c, p] of [[400, 54, 1, 0.3, '#2f6fb0', white], [448, 112, 0.9, -0.5, '#4f8a3a', '#f6da3a'], [350, 118, 0.92, 0.2, '#6a3a86', gold]]) wrapped(t, w / 2 + s * x, y, k, c, p, s * a)
    for (let i = 0; i < 20; i++) t.disc(20 + random() * (w - 40), 14 + random() * (h - 28), 2, '#ffe9a855')
  },
  stall(t, w, h) {
    t.rect(0, 0, w, h, cream)
    for (let i = 0; i < 30; i++) t.rect(i * w / 15, 0, w / 30, h, '#e2574a')
    t.rect(120, 18, w - 240, h - 36, white)
    t.text('Конфеты на развес', w / 2, h / 2 + 3, 'italic bold 66px Georgia', red, w - 280)
  },
  // The chart that hangs behind every butcher.
  cuts(t, w, h) {
    t.rect(0, 0, w, h, cream)
    border(t, w, h, wine, 5)
    t.text('Разруб мяса', w / 2, 32, 'italic bold 35px Georgia', wine, w - 30)
    const o = [[52, 118], [84, 96], [130, 104], [230, 98], [312, 102], [340, 124], [346, 168], [330, 196], [326, 262], [304, 262], [300, 206], [250, 212], [180, 214], [146, 202], [142, 262], [120, 262], [114, 196], [96, 172], [62, 158]]
    t.shape('#d9695a', ...o)
    t.line(ink, 3, ...o, o[0])
    for (const line of [[[112, 100], [116, 190]], [[166, 102], [162, 208]], [[226, 98], [224, 212]], [[282, 101], [286, 206]], [[114, 158], [340, 156]]]) t.line(cream, 3, ...line)
    ;[[84, 130, 1], [139, 128, 2], [196, 128, 3], [254, 128, 4], [312, 130, 5], [138, 180, 6], [194, 184, 7], [254, 184, 8], [312, 178, 9]].forEach(([x, y, n]) => t.text(n, x, y, 'bold 24px Arial', white))
    t.line(ink, 5, [346, 130], [360, 170], [354, 200])
    t.disc(74, 124, 3, ink)
    t.line(ink, 4, [66, 104], [56, 86])
  },
  tea(t, w, h) {
    t.rect(0, 0, w, h, '#f3dca8')
    border(t, w, h, '#a8641c', 6)
    t.text('К чаю!', w / 2, 52, 'italic bold 62px Georgia', wine, w - 40)
    // A samovar with a teapot on top.
    const x = w / 2, g = t.g.createLinearGradient(x - 60, 0, x + 60, 0)
    for (const [k, c] of [[0, '#8a5a14'], [0.35, '#ffe89a'], [0.7, '#c98a24'], [1, '#7a4a10']]) g.addColorStop(k, c)
    t.disc(x, 190, 58, g, 66)
    t.rect(x - 34, 246, 68, 14, g)
    t.rect(x - 46, 260, 92, 10, '#7a4a10')
    t.rect(x - 38, 118, 76, 12, g)
    t.disc(x, 100, 26, white, 18)
    t.disc(x, 82, 5, red)
    t.line(white, 7, [x + 22, 102], [x + 44, 86])
    for (const s of [-1, 1]) t.line('#7a4a10', 9, [x + s * 54, 160], [x + s * 76, 170], [x + s * 60, 196])
    t.line('#7a4a10', 9, [x, 222], [x, 240])
    for (const [i, u] of [48, 104, 160, 216, 256].entries()) wrapped(t, u, 312 - i % 2 * 16, 0.72, ['#2f6fb0', red, leaf, '#6a3a86', '#e58a2a'][i], ['#ffffff', gold][i % 2], i * 0.9)
    t.text('Конфеты · печенье · зефир', w / 2, 362, 'bold 21px Arial', ink, w - 34)
  },
  birch(t, w, h, random) {
    const sky = t.g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#9fd0ea')
    sky.addColorStop(1, '#eaf4e0')
    t.g.fillStyle = sky
    t.g.fillRect(0, 0, w, h)
    t.shape('#5f9fc0', [0, 236], [w, 224], [w, 306], [0, 312])
    t.shape('#5a7f4a', [0, 238], [70, 214], [160, 226], [w, 206], [w, 232], [0, 246])
    t.shape('#8fb45a', [0, 304], [140, 288], [w, 300], [w, h], [0, h])
    for (const x of [54, 92, 236]) {
      t.shape('#f6f4ec', [x - 8, 372], [x + 8, 372], [x + 5, 30], [x - 3, 30])
      for (let i = 0; i < 13; i++) t.rect(x - 7 + random() * 8, 60 + i * 24, 4 + random() * 6, 4, '#2f2a26')
      for (let i = 0; i < 60; i++) t.disc(x + (random() - 0.5) * 110, 20 + random() * 130, 7, random() < 0.5 ? '#7fb04a' : '#a9cc62', 4, random() * 3)
    }
    t.text('Кузнечное', w / 2, 376, 'italic bold 40px Georgia', wine, w - 40)
  },
  basket(t, w, h) {
    t.rect(0, 0, w, h, '#fff6dc')
    border(t, w, h, gold, 7)
    t.text('Сладкий подарок', w / 2, 40, 'italic bold 41px Georgia', red, w - 40)
    packs(t, [['sever', 108], ['alenka', 210], ['zefir', 316]], 142, 118)
    t.text('соберём к празднику', w / 2, 236, 'bold 29px Arial', ink, w - 40)
    t.text('в бумагу и с бантом', w / 2, 270, 'italic 26px Georgia', wine, w - 40)
  },
  meat(t, w, h) { t.rect(0, 0, w, h, wine); border(t, w, h, cream, 5); t.text('МЯСО · КОЛБАСА · СЫР', w / 2, h / 2 + 3, 'bold 47px Arial', cream, w - 40) },
  flowers(t, w, h) { t.rect(0, 0, w, h, '#3f7a3a'); border(t, w, h, '#ffe9a0', 5); t.text('ЦВЕТЫ', w / 2, h / 2 + 3, 'bold 58px Arial', white, w - 190); for (const s of [-1, 1]) petals(t, w / 2 + s * 162, h / 2, 32, 7, pink, '#ffd34a', s) },
  cheap(t, w, h) { t.rect(0, 0, w, h, '#ffd91f'); t.text('ВЫГОДНО', w / 2, h / 2 + 3, 'bold 58px Arial', ink, w - 30) },
  tiles(t, w, h, random) {
    t.rect(0, 0, w, h, '#cfd6d2')
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { t.rect(i * 64 + 2, j * 64 + 2, 60, 60, ['#f7f8f4', '#f1f4f0', '#fbfbf7'][floor(random() * 3)]); t.rect(i * 64 + 6, j * 64 + 6, 50, 4, '#ffffff') }
  },
  marble(t, w, h, random) {
    t.rect(0, 0, w, h, '#f4f1e8')
    for (let i = 0; i < 9; i++) { let x = random() * w, y = random() * h; t.line('#b9b3a866', 1 + random() * 3, ...Array.from({ length: 8 }, () => [x += (random() - 0.3) * 44, y += (random() - 0.4) * 36])) }
  },
  staff(t, w, h) { t.rect(0, 0, w, h, white); border(t, w, h, wine, 4); t.text('Служебный вход', w / 2, h / 2 + 1, 'bold 25px Arial', ink, w - 20) },
  petushok(t, w, h) { t.rect(0, 0, w, h, white); border(t, w, h, red, 3); t.text('Петушок', 74, 24, 'bold 25px Arial', ink, w - 20); t.text('15 ₽', w / 2, 54, 'bold 31px Arial', red, w - 20) },
  bouquets(t, w, h) { t.rect(0, 0, w, h, white); border(t, w, h, leaf, 4); t.text('Букеты', w / 2, 28, 'italic bold 33px Georgia', leaf, w - 20); t.text('соберём при вас', w / 2, 62, '21px Arial', ink, w - 20) },
}
const packet = (t, i, w, h) => {
  const flower = i > 3, [low, high] = [['#dcefc8', '#4f8a3a'], ['#fbe2b8', '#d8762a'], ['#fbdbe0', '#c23a5a'], ['#e2f0c4', '#5f9a34'], ['#fff0b8', '#e09a1c'], ['#e9dcf6', '#7a4aa8']][i]
  t.rect(0, 0, w, h, low)
  t.rect(0, 0, w, 26, high)
  t.text(seeds[i], w / 2, 14, 'bold 16px Arial', white, w - 6)
  if (flower) for (const [x, y] of [[28, 56], [56, 72], [34, 92]]) petals(t, x, y, 19, i === 4 ? 9 : 12, i === 4 ? '#f28a1c' : '#9a5ac8', '#ffd84a', x)
  else if (i === 3) for (let k = 0; k < 9; k++) { t.line('#5f9a34', 2, [42, 110], [12 + k * 7.5, 48 + (k * 13) % 18]); t.disc(12 + k * 7.5, 48 + (k * 13) % 18, 5, '#8fbf4a') }
  else for (const [x, a] of [[28, 0.2], [44, -0.1], [58, -0.3]]) { t.disc(x, 78, i === 2 ? 11 : 8, high, i === 2 ? 11 : 24, a); t.line('#4f8a3a', 3, [x, i === 2 ? 68 : 56], [x + 5, 40]); if (i === 2) t.disc(x, 88, 2, white, 6) }
}

let sheet
export function sweetShopPrint(surface, parts) {
  sheet ??= paint(away(surface, 'sweetShopPrint'), size, crops, (t, id, w, h) => {
    if (draw[id]) return draw[id](t, w, h, seeded(id))
    if (/^seed\d/.test(id)) return packet(t, +id.slice(4), w, h)
    t.rect(0, 0, w, h, '#fff6df')
    border(t, w, h, red, 4)
    t.text(headings[id.slice(5)], w / 2, h / 2 + 2, 'italic bold 37px Georgia', wine, w - 26)
  })
  return printer(parts, sheet, crops, size)
}
