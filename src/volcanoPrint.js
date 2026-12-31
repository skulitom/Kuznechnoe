import { flaskTransfer } from './flaskPrint.js'
import { preserveLabel } from './forestLabels.js'
import { draw as common } from './everestPrint.js'
import { away, pack, paint, printer } from './sheet.js'

// The sign and the beer banner of «Вулкан», redrawn after a photograph of
// July 2020, and everything printed inside the shop, which is made up.
const { PI, cos, sin, abs, floor } = Math
const chance = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
const seeded = id => chance([...id].reduce((n, c) => n * 31 + c.charCodeAt(0) & 0xffffff, 7) + 3)
const fade = (t, x, y, w, h, ...stops) => {
  const g = t.g.createLinearGradient(0, y, 0, y + h)
  for (const [at, c] of stops) g.addColorStop(at, c)
  t.g.fillStyle = g
  t.g.fillRect(x, y, w, h)
}

// A cone with a glowing crater, streams of lava and a plume of smoke.
function eruption(t, x, foot, wide, tall, random, { rock = '#17131c', edge = '#3a2230', smoke = ['#7a2d2c', '#b8492f', '#e0703a'], plume = 1 } = {}) {
  const top = foot - tall
  for (let i = 0; i < 26 * plume; i++) {
    const k = i / 26, r = tall * (0.07 + 0.17 * k)
    t.disc(x + tall * (0.06 * sin(i * 2.3) + 0.34 * k), top - tall * 0.72 * k, r, smoke[floor(random() * smoke.length)] + (k > 0.6 ? '66' : '99'), r * 0.8)
  }
  const glow = t.g.createRadialGradient(x, top, 2, x, top, tall * 0.55)
  glow.addColorStop(0, '#ffd27a'); glow.addColorStop(0.3, '#ff7a2ecc'); glow.addColorStop(1, '#ff5a1e00')
  t.g.fillStyle = glow
  t.g.fillRect(x - tall, top - tall, 2 * tall, 2 * tall)
  const slope = s => Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [x + s * (wide * 0.05 + wide * 0.45 * k ** 1.35) + (i % 8 ? 0.012 * wide * sin(i * 3 + s) : 0), top + tall * k] })
  t.shape(rock, ...slope(-1).reverse(), ...slope(1))
  t.shape(edge, [x + wide * 0.05, top], ...slope(1).slice(1), [x + wide * 0.2, foot], [x + wide * 0.09, top + tall * 0.4])
  t.shape('#ffb04a', [x - wide * 0.05, top], [x + wide * 0.05, top], [x + wide * 0.03, top + tall * 0.05], [x - wide * 0.03, top + tall * 0.05])
  for (const [a, b, long] of [[-0.03, -0.16, 0.72], [0.005, -0.02, 0.9], [0.035, 0.13, 0.62], [-0.01, -0.08, 0.5]]) {
    const run = Array.from({ length: 9 }, (_, i) => { const k = i / 8 * long; return [x + wide * (a + (b - a) * k) + 0.014 * wide * sin(i * 1.7 + b * 40), top + tall * k] })
    t.line('#c23a16', tall * 0.045, ...run)
    t.line('#ff8a2b', tall * 0.022, ...run)
    t.line('#ffe08a', tall * 0.008, ...run.slice(0, 5))
  }
  for (let i = 0; i < 16; i++) { const a = -PI * (0.2 + 0.6 * random()), r = tall * (0.1 + 0.3 * random()); t.disc(x + r * cos(a), top + r * sin(a), tall * 0.008, '#ffcf70') }
}
const ridge = (t, w, foot, low, high, color, seed) => {
  const points = [[0, foot]]
  for (let x = 0; x <= w; x += w / 30) points.push([x, foot - low - (high - low) * (0.5 + 0.5 * sin(x / w * 9 + seed) * cos(x / w * 23 + seed * 3))])
  t.shape(color, ...points, [w, foot])
}
const lettering = (t, words, x, y, size, width) => {
  t.g.font = `italic bold ${size}px Arial`
  t.g.textAlign = 'center'
  t.g.textBaseline = 'middle'
  t.g.lineJoin = 'round'
  t.g.strokeStyle = '#8fd3dc'
  t.g.lineWidth = size * 0.15
  t.g.strokeText(words, x, y, width)
  t.g.fillStyle = '#173a5c'
  t.g.fillText(words, x, y, width)
}
const mug = (t, x, y, k, beer = '#d98a1f') => {
  t.g.strokeStyle = '#e9e1c9'; t.g.lineWidth = 7 * k
  t.g.strokeRect(x + 24 * k, y - 62 * k, 22 * k, 38 * k)
  t.rect(x - 28 * k, y - 80 * k, 56 * k, 80 * k, beer)
  for (const u of [-18, 0, 18]) t.rect(x + u * k - 4 * k, y - 70 * k, 8 * k, 62 * k, '#f6c765')
  for (let i = 0; i < 5; i++) t.disc(x + (i - 2) * 13 * k, y - 82 * k - (i % 2) * 5 * k, 12 * k, '#fff8e4')
}
const barrel = (t, x, y, k) => {
  t.disc(x, y, 118 * k, '#6d3d1c', 82 * k)
  for (let i = -3; i <= 3; i++) t.line(i % 2 ? '#a5672f' : '#8b5325', 15 * k, [x - 92 * k, y + i * 20 * k], [x, y + i * 23 * k], [x + 92 * k, y + i * 20 * k])
  for (const u of [-72, -30, 30, 72]) t.line('#3c3a3a', 8 * k, [x + u * k, y - (82 - abs(u) * 0.24) * k], [x + u * 1.13 * k, y], [x + u * k, y + (82 - abs(u) * 0.24) * k])
}

const outside = { sign: [900, 446], banner: [430, 566], steel: [190, 420], post: [220, 120], poster: [150, 220], hours: [180, 240] }
export const outSize = 1280, outCrops = pack(outside, outSize)
const front = {
  sign(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#1a2a55'], [0.45, '#4a4680'], [0.72, '#b0646c'], [0.86, '#ef9a52'], [1, '#f6c06a'])
    for (let i = 0; i < 40; i++) t.disc(random() * w, random() * h * 0.4, 0.8 + random() * 1.1, '#ffffffb0')
    ridge(t, w, h, 30, 74, '#4b3350', 1)
    eruption(t, w * 0.69, h, w * 0.62, h * 0.43, random)
    ridge(t, w, h, 12, 34, '#120f17', 4)
    lettering(t, 'МАГАЗИН', w * 0.42, 74, 62, w * 0.5)
    lettering(t, '«ВУЛКАН»', w * 0.42, 164, 104, w * 0.62)
  },
  banner(t, w, h, random) {
    t.rect(0, 0, w, h, '#6b6a63')
    fade(t, 0, 0, w, 420, [0, '#0d1420'], [0.4, '#4a1f1c'], [1, '#240f0c'])
    for (let i = 0; i < 9; i++) { const x = 260 + i * 20; t.rect(x, 172 + (i % 3) * 8, 13, 160, ['#7a2f22', '#2b4a35', '#b07a2f'][i % 3]); t.rect(x + 3, 148 + (i % 3) * 8, 7, 30, '#1c1a18') }
    barrel(t, 142, 232, 1.05)
    t.disc(142, 232, 30, '#c0843f'); t.rect(138, 262, 10, 30, '#c9a75a'); t.rect(128, 290, 30, 8, '#c9a75a')
    fade(t, 0, 344, w, 76, [0, '#b9803d'], [1, '#6d431d'])
    mug(t, 96, 378, 0.95); mug(t, 216, 384, 1.05); mug(t, 322, 376, 0.9, '#6b2f12')
    for (const [x, y] of [[366, 384], [388, 392], [378, 372]]) t.disc(x, y, 11, '#6f9a45', 8)
    t.g.save(); t.g.shadowColor = '#000000'; t.g.shadowBlur = 8
    t.text('РАЗЛИВНОЕ', w / 2, 44, 'bold 58px Arial', '#6fb6e6', w - 30)
    t.text('ПИВО', w / 2, 100, 'bold 62px Arial', '#6fb6e6', w - 60)
    t.g.restore()
    fade(t, 0, 424, w, 142, [0, '#77756c'], [1, '#625f57'])
    for (let i = 0; i < 50; i++) t.rect(random() * w, 428 + random() * 130, 2 + random() * 22, 1.5, '#4d4a4340')
    t.rect(0, 420, w, 5, '#3a2a24')
  },
  steel(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#9b9890'], [0.7, '#8b8880'], [1, '#6f6b63'])
    for (let i = 0; i < 130; i++) t.rect(random() * w, random() * h, 1.5, 8 + random() * 50, random() < 0.5 ? '#b1aea526' : '#5b575024')
    for (let i = 0; i < 24; i++) t.disc(random() * w, h - random() * 60, 1 + random() * 5, '#7a4b2a50')
    t.line('#6a675f', 2.5, [9, 9], [w - 9, 9], [w - 9, h - 9], [9, h - 9], [9, 9])
    t.disc(26, h * 0.55, 5, '#3a3835')
  },
  post(t, w, h) {
    t.rect(0, 0, w, h, '#24479a')
    t.rect(0, 0, w, 9, '#3a63bd')
    t.text('ПОЧТА', w / 2, h * 0.47, 'bold 50px Arial', '#f4f4ee', w - 40)
    t.rect(30, h - 28, w - 60, 4, '#f4f4ee')
  },
  poster(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#2f8fd0'], [1, '#a9dcf2'])
    for (let i = 0; i < 30; i++) t.disc(random() * w, 70 + random() * 140, 1.5 + random() * 4, '#ffffff66')
    t.text('ХОЛОДНЫЕ', w / 2, 24, 'bold 22px Arial', '#ffffff', w - 14)
    t.text('НАПИТКИ', w / 2, 50, 'bold 24px Arial', '#ffffff', w - 14)
    for (const [x, c] of [[44, '#4f9a4a'], [78, '#d9822b'], [110, '#e9f2f5']]) { t.rect(x - 13, 108, 26, 92, c); t.shape(c, [x - 13, 109], [x - 5, 84], [x + 5, 84], [x + 13, 109]); t.rect(x - 6, 74, 12, 11, '#c0392f'); t.rect(x - 13, 134, 26, 28, '#ffffffd0') }
  },
  hours(t, w, h) {
    t.rect(0, 0, w, h, '#f7f3e4'); t.rect(0, 0, w, 44, '#24479a')
    t.text('ВУЛКАН', w / 2, 24, 'bold 27px Arial', '#ffffff', w - 20)
    t.text('ПРОДУКТЫ', w / 2, 72, 'bold 22px Arial', '#33393d', w - 20)
    t.text('ПРОМТОВАРЫ', w / 2, 100, 'bold 20px Arial', '#33393d', w - 20)
    t.text('9 – 21', w / 2, 148, 'bold 42px Georgia', '#b23a22', w - 20)
    t.text('без выходных', w / 2, 190, 'italic 20px Georgia', '#33393d', w - 20)
    t.text('ОТКРЫТО', w / 2, 220, 'bold 20px Arial', '#2f7a45', w - 20)
  },
}
export const frontPrint = surface => {
  const map = paint(away(surface, 'frontPrint'), outSize, outCrops, (t, id, w, h) => front[id](t, w, h, seeded(id)))
  return { map, uv: id => { const [x, y, w, h] = outCrops[id]; return [(x + 0.5) / outSize, 1 - (y + h - 0.5) / outSize, (x + w - 0.5) / outSize, 1 - (y + 0.5) / outSize] } }
}

export const headings = {
  drinks: 'ЛИМОНАД', tins: 'КОНСЕРВЫ', jars: 'СОЛЕНЬЯ', tea: 'ЧАЙ · КОФЕ', sweets: 'СЛАДОСТИ', grain: 'КРУПЫ · МАКАРОНЫ', sauce: 'МАСЛО · СОУСЫ', bread: 'ХЛЕБ',
  dishes: 'ПОСУДА', soap: 'БЫТОВАЯ ХИМИЯ', house: 'ДЛЯ ДОМА', school: 'ШКОЛА · ИГРУШКИ', tools: 'ИНСТРУМЕНТ', garden: 'ДАЧА · ОГОРОД', linen: 'ТЕКСТИЛЬ',
}
export const tags = {
  carrot: ['Морковь', 45], beet: ['Свёкла', 39], cabbage: ['Капуста', 35], honey: ['Мёд местный', 450], jam: ['Варенье', 220], mushroom: ['Белые сушёные', 380], broom: ['Веник берёзовый', 150],
  pail: ['Ведро эмалир.', 390], tub: ['Бак оцинк.', 890], basin: ['Таз', 240], slider: ['Ледянка', 190], boots: ['Сапоги', 690], valenki: ['Валенки', 1900], pot: ['Кастрюля', 620], kettle: ['Чайник', 780],
  plate: ['Тарелка', 95], cup: ['Кружка', 120], flask: ['Термос', 850], bulb: ['Лампочка', 35], candle: ['Свечи', 15], lid: ['Крышки', 12], can: ['Лейка', 420], spade: ['Лопата', 480], rake: ['Грабли', 390],
  seed: ['Семена', 20], hose: ['Шланг 20 м', 990], rope: ['Верёвка', 90], knots: ['Верёвка 30 м', 890], axe: ['Топор', 750], lamp: ['Фонарь', 640], oilcloth: ['Клеёнка, м', 180], towel: ['Полотенце', 160], glove: ['Перчатки', 40], sock: ['Носки', 80], paint: ['Краска', 310], rod: ['Удочка', 560], ball: ['Мяч', 149],
}
const sizes = {
  willow: [640, 104],
  mural: [1980, 218], food: [470, 78], home: [470, 78], order: [300, 214], woods: [420, 72], taps: [560, 78], ice: [440, 78], chest: [420, 148], notices: [620, 420], calendar: [240, 340],
  kvass: [96, 96], dark: [96, 96], pale: [96, 96], blocks: [330, 110], clock: [128, 128], badge: [150, 47], till: [150, 45], dial: [160, 160], push: [120, 40], window: [330, 440],
  crate: [200, 72], bulb: [64, 88], flowers: [240, 80], berries: [240, 80], check: [128, 128], daisies: [128, 128], plaid: [128, 128], leaves: [128, 128], book: [96, 124], saw: [230, 60], label: [96, 72], honey: [300, 96], jam: [300, 96],
}
const seeds = ['Укроп', 'Редис', 'Морковь', 'Огурец', 'Томат', 'Бархатцы', 'Свёкла', 'Горох']
const pots = ['white', 'red', 'green', 'blue']
for (const id of Object.keys(headings)) sizes['head_' + id] = [380, 60]
for (const id of Object.keys(tags)) sizes['tag_' + id] = [126, 44]
seeds.forEach((_, i) => { sizes['seed_' + i] = [72, 100] })
pots.forEach(id => { sizes['paint_' + id] = [100, 60] })
for (let i = 0; i < 5; i++) sizes['flask_' + i] = [240, 150]
export const size = 2048
export const crops = pack(sizes, size)

const night = '#2a3b6b', lava = '#c4491f', cream = '#fff4dc'
const plate = (t, w, h, back = night, edge = '#f0a04a') => {
  t.rect(0, 0, w, h, back)
  t.g.strokeStyle = edge
  t.g.lineWidth = 3
  t.g.strokeRect(6, 6, w - 12, h - 12)
}
const sign = (words, px, back, edge) => (t, w, h) => { plate(t, w, h, back, edge); t.text(words, w / 2, h / 2 + 2, `bold ${px}px Arial`, cream, w - 36) }
const petals = (t, x, y, r, color, heart = '#f2bd33') => { for (let k = 0; k < 6; k++) t.disc(x + r * cos(k * PI / 3), y + r * sin(k * PI / 3), r * 0.62, color); t.disc(x, y, r * 0.5, heart) }
const tap = (words, back, ink = cream) => (t, w, h) => { t.disc(w / 2, h / 2, w / 2, '#d9b25a'); t.disc(w / 2, h / 2, w / 2 - 6, back); t.text(words, w / 2, h / 2, 'bold 22px Georgia', ink, w - 20) }

export const draw = {
  willow(t, w, h, random) {
    t.rect(0, 0, w, h, '#6f4228')
    for (let x = 0; x < w; x += 16) {
      t.rect(x, 0, 9, h, '#ad6c30')
      t.rect(x + 2, 0, 3, h, '#d8994a')
    }
    for (let j = 0; j < 13; j++) {
      const y = j * 8
      for (let x = j % 2 ? -12 : 4; x < w; x += 32) {
        const bright = random() > .4
        t.rect(x + 1, y, 30, 7, bright ? '#b2733a' : '#a46130')
        t.rect(x + 4, y, 26, 4, bright ? '#cd8a44' : '#bf7e36')
        t.rect(x + 8, y + 1, 18, 2, bright ? '#efbd77' : '#dda262')
        t.rect(x + 10, y + 5, 12, 1, '#cb8545')
      }
    }
  },
  clock: common.clock, badge: common.badge, till: common.till, dial: common.dial, push: common.push,
  // A mural over the shelves: the volcano beyond a northern lake at dusk.
  mural(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#2b3a72'], [0.4, '#7a5a92'], [0.68, '#e08a62'], [0.8, '#f7c982'])
    for (let i = 0; i < 70; i++) t.disc(random() * w, random() * h * 0.4, 0.8 + random(), '#ffffffb0')
    ridge(t, w, h * 0.8, 20, 62, '#6a5788', 2)
    ridge(t, w, h * 0.8, 8, 34, '#4d416c', 5)
    eruption(t, w * 0.5, h * 0.8, 620, h * 0.56, random)
    fade(t, 0, h * 0.78, w, h * 0.22, [0, '#e59a68'], [0.35, '#6a6a96'], [1, '#2a3b6b'])
    for (let i = 0; i < 190; i++) t.rect(random() * w, h * (0.79 + 0.2 * random()), 12 + random() * 44, 1.6, random() < 0.4 ? '#ffd9a0a0' : '#2a3b6b80')
    for (let i = 0; i < 26; i++) t.rect(w * 0.5 - 40 + random() * 80, h * (0.8 + 0.17 * random()), 10 + random() * 30, 2, '#ff8a3bb0')
    for (let x = -6; x < w; x += 9 + random() * 13) {
      const near = abs(x / w - 0.5)
      if (near < 0.2 && random() < 0.86) continue
      const tall = (34 + random() * 58) * (0.55 + near), y = h + 4
      for (let k = 0; k < 4; k++) t.shape('#17223a', [x, y - tall * (0.4 + 0.2 * k)], [x - tall * 0.17 * (1.25 - k * 0.24), y - tall * 0.2 * k], [x + tall * 0.17 * (1.25 - k * 0.24), y - tall * 0.2 * k])
    }
  },
  food: sign('ПРОДУКТЫ', 48, lava, '#ffd79a'), home: sign('ПРОМТОВАРЫ', 46, '#2f7f86', '#f7e3b0'),
  woods: sign('ДАРЫ ЛЕСА', 44, '#3f6f3f', '#f7e3b0'), taps: sign('РАЗЛИВНЫЕ НАПИТКИ', 42, '#6d3a1c', '#f0b24a'), ice: sign('МОРОЖЕНОЕ', 48, '#2c78b5', '#ffffff'),
  order(t, w, h) {
    t.rect(0, 0, w, h, '#fffaf0'); t.rect(0, 0, w, 10, lava); t.rect(0, h - 10, w, 10, lava)
    t.text('ЧЕГО НЕТ —', w / 2, 46, 'bold 34px Arial', night, w - 30)
    t.text('привезём', w / 2, 92, 'italic bold 40px Georgia', lava, w - 30)
    t.text('под заказ!', w / 2, 134, 'italic bold 40px Georgia', lava, w - 30)
    t.text('спрашивайте у продавца', w / 2, 178, 'italic 21px Georgia', '#33393d', w - 30)
  },
  chest(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#7cc3ea'], [1, '#2c78b5'])
    for (let i = 0; i < 40; i++) t.disc(random() * w, random() * h, 1 + random() * 3, '#ffffff90')
    t.shape('#d79a4f', [58, 82], [98, 82], [78, 142]); t.disc(78, 66, 27, '#fff6e2'); t.disc(68, 46, 17, '#ffffff')
    t.rect(332, 24, 42, 78, '#5a2f1c'); t.disc(353, 26, 21, '#5a2f1c'); t.rect(349, 102, 8, 34, '#e6c48f')
    t.text('Эскимо', w / 2, 54, 'italic bold 46px Georgia', '#ffffff', 220); t.text('и пломбир', w / 2, 100, 'italic bold 36px Georgia', '#fff3b8', 220)
  },
  // What neighbours pin up. All of it is invented.
  notices(t, w, h, random) {
    t.rect(0, 0, w, h, '#b98a57')
    for (let i = 0; i < 1500; i++) t.rect(random() * w, random() * h, 2, 2, random() < 0.5 ? '#a4753f' : '#cda06c')
    t.rect(20, 16, w - 40, 42, night); t.text('ОБЪЯВЛЕНИЯ', w / 2, 38, 'bold 29px Arial', cream, w - 90)
    const pages = [
      [24, 76, 176, 142, '#fffdf4', ['ДРОВА берёзовые', 'колотые,', 'с доставкой']], [218, 70, 160, 128, '#fff2b0', ['ОТДАМ КОТЯТ', 'рыжие,', 'к лотку приучены']], [398, 78, 198, 120, '#ffffff', ['ПРОДАМ', 'лодку «Казанка»', 'и вёсла']],
      [30, 236, 150, 160, '#e5f1fb', ['ПОТЕРЯН', 'зонт в клетку.', 'Нашедшему —', 'пирог']], [200, 216, 190, 92, '#fffdf4', ['Вяжу носки', 'и варежки']], [204, 322, 180, 82, '#ffe3d2', ['КУПЛЮ бруснику', 'и клюкву']], [408, 214, 180, 186, '#fffdf4', ['СУББОТА, 12:00', 'субботник', 'у озера.', 'Чай и баранки!']],
    ]
    for (const [i, [x, y, a, b, back, lines]] of pages.entries()) {
      t.g.save(); t.g.translate(x + a / 2, y + b / 2); t.g.rotate(0.05 * sin(i * 2.4))
      t.rect(-a / 2 + 3, -b / 2 + 4, a, b, '#00000030'); t.rect(-a / 2, -b / 2, a, b, back)
      lines.forEach((words, k) => t.text(words, 0, -b / 2 + (k + 0.85) * b / (lines.length + 0.5), (k ? 'italic ' : 'bold ') + (k ? 19 : 18) + 'px Georgia', '#2f3a55', a - 16))
      t.disc(0, -b / 2 + 7, 5, ['#d8443c', '#2f75b8', '#f0b52e'][i % 3])
      t.g.restore()
    }
  },
  calendar(t, w, h, random) {
    t.rect(0, 0, w, h, '#fffdf6')
    fade(t, 8, 8, w - 16, 176, [0, '#7a5a92'], [0.7, '#f0a566'], [1, '#f7c982'])
    t.g.save(); t.g.beginPath(); t.g.rect(8, 8, w - 16, 176); t.g.clip(); eruption(t, w / 2, 184, 230, 104, random); t.g.restore()
    t.text('ДЕКАБРЬ', w / 2, 206, 'bold 24px Arial', lava, w - 30)
    for (let i = 0; i < 31; i++) t.text(String(i + 1), 28 + (i + 1) % 7 * 31, 234 + floor((i + 1) / 7) * 21, 'bold 15px Arial', (i + 1) % 7 > 4 ? '#c0392f' : '#33393d', 26)
  },
  kvass: tap('КВАС', '#7b4218'), dark: tap('ПИВО', '#3a1c10'), pale: tap('ПИВО', '#c98a1f', '#3a1c10'),
  // Glass blocks with the light behind them.
  blocks(t, w, h, random) {
    t.rect(0, 0, w, h, '#8b9490')
    const s = h / 2
    for (let j = 0; j < 2; j++) for (let i = 0; i < w / s; i++) {
      const x = i * s, y = j * s, k = random()
      fade(t, x + 3, y + 3, s - 6, s - 6, [0, k > 0.5 ? '#dfeee8' : '#cfe3dc'], [1, k > 0.3 ? '#b3cfc8' : '#a1c2bd'])
      t.g.strokeStyle = '#ffffffb0'; t.g.lineWidth = 2.5; t.g.strokeRect(x + 9, y + 9, s - 18, s - 18)
      for (let m = 0; m < 4; m++) t.line('#8fb3ad90', 2, [x + 13, y + 16 + m * 8], [x + s - 13, y + 13 + m * 8])
    }
  },
  // The banner hangs over the glass outside, so little light comes through.
  window(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#7f8f9c'], [1, '#5d6a74'])
    for (let i = 0; i < 16; i++) t.rect(random() * w, 0, 10 + random() * 26, h, '#ffffff10')
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) t.shape(k % 2 ? '#f7f2e4' : '#e6dfcc', [w / 2 + s * (w / 2 - k * 11), 0], [w / 2 + s * (w / 2 - k * 11 - 12), 0], [w / 2 + s * (w / 2 - k * 6 - 8), h], [w / 2 + s * (w / 2 - k * 6), h])
    for (let x = 0; x < w; x += 18) t.disc(x + 9, 26, 11, '#fbf7ea', 16)
    t.rect(0, 0, w, 24, '#fbf7ea')
  },
  crate(t, w, h) { t.rect(0, 0, w, h, '#c99a5b'); for (const y of [24, 48]) t.rect(0, y, w, 2, '#8a6234'); t.text('ЛИМОНАД', w / 2, h / 2 + 1, 'bold 32px Arial', '#6b3f1c', w - 24) },
  bulb(t, w, h) { t.rect(0, 0, w, h, '#f4c93c'); t.rect(0, 0, w, 18, '#2f5f9e'); t.disc(w / 2, 46, 17, '#fff9df'); t.rect(w / 2 - 7, 60, 14, 13, '#8d9396'); t.text('60 Вт', w / 2, 10, 'bold 13px Arial', '#ffffff', w - 6) },
  flowers(t, w, h) { t.rect(0, 0, w, h, '#fbfaf2'); for (let i = 0; i < 4; i++) { petals(t, 30 + i * 60, 40, 13, i % 2 ? '#d8443c' : '#e8853a'); t.disc(56 + i * 60, 56, 11, '#4f8f45', 5, -0.6); t.disc(8 + i * 60, 56, 11, '#4f8f45', 5, 0.6) } },
  berries(t, w, h) { t.rect(0, 0, w, h, '#f7f1df'); for (let i = 0; i < 5; i++) { for (const [a, b] of [[0, 0], [15, 5], [7, 16]]) t.disc(22 + i * 48 + a, 34 + b, 8, '#b3262f'); t.disc(16 + i * 48, 20, 13, '#3f7a42', 6, -0.4); t.disc(40 + i * 48, 22, 12, '#5f9a4a', 6, 0.5) } },
  check(t, w, h) { t.rect(0, 0, w, h, '#fbf7ea'); for (let i = 0; i < 4; i++) { t.rect(i * 32, 0, 16, h, '#d8443c80'); t.rect(0, i * 32, w, 16, '#d8443c80') } },
  daisies(t, w, h) { t.rect(0, 0, w, h, '#5f9fca'); for (const [x, y] of [[32, 32], [96, 96], [96, 30], [32, 98]]) petals(t, x, y, 14, '#ffffff') },
  plaid(t, w, h) { t.rect(0, 0, w, h, '#2f6f5f'); for (let i = 0; i < 4; i++) { t.rect(i * 32 + 6, 0, 9, h, '#f0c23a90'); t.rect(0, i * 32 + 6, w, 9, '#c8453380') } },
  leaves(t, w, h) { t.rect(0, 0, w, h, '#f4e3b8'); for (let i = 0; i < 9; i++) t.disc(20 + (i % 3) * 44, 20 + floor(i / 3) * 44, 19, ['#c9772c', '#8f9a3a', '#b8432f'][i % 3], 8, i * 0.9) },
  book(t, w, h, random) {
    fade(t, 0, 0, w, h, [0, '#3f6fa8'], [1, '#8fc0dc'])
    t.shape('#3f7a42', [0, h], [0, 86], [48, 74], [w, 90], [w, h]); t.disc(66, 38, 15, '#ffe08a')
    t.shape('#e07a2f', [30, 92], [38, 72], [58, 74], [66, 92]); t.shape('#e07a2f', [26, 76], [40, 62], [44, 78]); t.shape('#ffffff', [66, 92], [84, 78], [80, 94])
    t.text('СКАЗКИ', w / 2, 16, 'bold 18px Georgia', '#ffffff', w - 12)
  },
  saw(t, w, h) {
    fade(t, 0, 0, w, h, [0, '#dfe3e4'], [1, '#aeb5b8'])
    for (let x = 0; x < w; x += 8) t.shape('#e9ddc2', [x, h], [x + 4, h - 8], [x + 8, h])
    t.text('ВУЛКАН', w * 0.4, h / 2 - 2, 'italic bold 21px Arial', '#7c868b', 120)
  },
  label(t, w, h) { t.rect(0, 0, w, h, '#fffaf0'); t.rect(0, 0, w, 14, lava); t.text('ВУЛКАН', w / 2, 38, 'bold 20px Arial', night, w - 10); t.text('хозяйственный', w / 2, 58, '12px Arial', '#33393d', w - 10) },
  honey(t, w, h) { preserveLabel(t, 'honey', w, h) },
  jam(t, w, h) { preserveLabel(t, 'jam', w, h) },
}

let sheet
export function volcanoPrint(surface, parts) {
  sheet ??= paint(away(surface, 'volcanoPrint'), size, crops, (t, id, w, h) => {
    if (draw[id]) return draw[id](t, w, h, seeded(id))
    const [kind, name] = id.split('_')
    if (kind === 'flask') return flaskTransfer(t, name, w, h)
    if (kind === 'head') {
      plate(t, w, h, ['dishes', 'soap', 'house', 'school', 'tools', 'garden', 'linen'].includes(name) ? '#2f7f86' : night)
      return t.text(headings[name], w / 2, h / 2 + 2, 'bold 31px Arial', cream, w - 32)
    }
    if (kind === 'seed') {
      const back = ['#4f8f45', '#c8403a', '#e07a2f', '#3f7a42', '#d8443c', '#e09a2f', '#7a2440', '#5f9a4a'][name]
      t.rect(0, 0, w, h, '#fffaf0'); t.rect(0, 0, w, 24, back)
      t.text(seeds[name], w / 2, 13, 'bold 15px Arial', '#ffffff', w - 8)
      if (name === '5') for (const [x, y] of [[24, 52], [48, 66], [28, 82]]) petals(t, x, y, 9, '#e8853a', '#8a3a1c')
      else { for (let k = -1; k < 2; k++) t.disc(w / 2 + k * 15, 62 + abs(k) * 6, 11, back, name === '3' || name === '2' ? 21 : 12); for (let k = -2; k < 3; k++) t.line('#5f9a4a', 3, [w / 2, 48], [w / 2 + k * 9, 32]) }
      return
    }
    if (kind === 'paint') {
      const c = { white: '#f4f4ee', red: '#c0392f', green: '#3f8a4a', blue: '#2f6fa8' }[name]
      t.rect(0, 0, w, h, '#fbf7ea'); t.rect(0, 16, w, 30, c); t.text('ЭМАЛЬ', w / 2, 32, 'bold 20px Arial', name === 'white' ? night : '#ffffff', w - 12)
      return
    }
    const [words, price] = tags[name]
    t.rect(0, 0, w, h, '#fffdf2'); t.rect(0, 0, w, 4, lava)
    t.text(words, 7, 17, 'bold 14px Arial', '#2b2f35', w - 12, 'left')
    t.text(price + ' ₽', w - 7, 33, 'bold 18px Arial', '#b5302a', 80, 'right')
  })
  return printer(parts, sheet, crops, size)
}

// Small fired tiles, ochre and brown, worn paler where people walk.
export const volcanoFloor = (surface, { wide, deep, paths }) => {
  const W = 1536, H = 850
  return surface(W, H, g => {
    const random = chance(1865), sx = W / wide, sy = H / deep, step = 0.15
    g.fillStyle = '#7d6a55'
    g.fillRect(0, 0, W, H)
    const tones = [[196, 160, 104], [142, 78, 52]]
    for (let j = 0; j * step < deep; j++) for (let i = 0; i * step < wide; i++) {
      const edge = i < 2 || j < 2 || (i + 2) * step > wide || (j + 2) * step > deep, k = 0.92 + random() * 0.14
      g.fillStyle = `rgb(${(edge ? [104, 62, 48] : tones[(i + j) % 2]).map(v => v * k | 0).join()})`
      g.fillRect(i * step * sx + 0.8, j * step * sy + 0.8, step * sx - 1.6, step * sy - 1.6)
    }
    g.lineCap = g.lineJoin = 'round'
    for (const path of paths) for (const [w, a] of [[1.1, 0.05], [0.75, 0.06], [0.4, 0.07]]) {
      g.strokeStyle = `rgba(236,222,196,${a})`
      g.lineWidth = w * sx
      g.beginPath()
      for (const [x, d] of path) g.lineTo(x * sx, d * sy)
      g.stroke()
    }
  })
}
