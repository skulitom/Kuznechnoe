import { stamp } from './classicPrint.js'
import { draw as common } from './everestPrint.js'
import { away, pack, paint, printer } from './sheet.js'

// The lit letters, the window sticker and the door papers of «Красное & Белое»
// at Yubileynaya 7, redrawn after the street panorama, and everything printed
// inside the shop, which is made up.
const { PI, cos, sin, round } = Math
const chance = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
const red = '#c8171d', wine = '#7d1420', cream = '#f7ecda', ink = '#2a2422', white = '#fffdf8', brown = '#5a3524', lime = '#d5df3c'
const border = (t, w, h, color, weight = 4) => { t.g.strokeStyle = color; t.g.lineWidth = weight; t.g.strokeRect(weight / 2 + 1, weight / 2 + 1, w - weight - 2, h - weight - 2) }
const roundel = (t, x, y, r) => {
  for (const [k, tint] of [[1, '#b5131b'], [0.88, cream], [0.79, '#ce181e']]) t.disc(x, y, r * k, tint)
  t.text('КБ', x, y + r * 0.04, `bold ${round(r * 0.85)}px Georgia`, '#ffffff', r * 1.32)
}
const grapes = (t, x, y, r, light, dark) => {
  t.line('#6a4a2a', r * 0.4, [x, y - r * 2.6], [x + r * 0.5, y - r])
  for (const s of [-1, 1]) t.disc(x + s * r * 1.7, y - r * 1.9, r * 1.7, s < 0 ? '#5d8a3a' : '#4c7a30', r * 1.05, s * 0.4)
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j; i++) {
    const u = x + (i - (3 - j) / 2) * r * 1.85, v = y + j * r * 1.6
    t.disc(u, v, r, dark)
    t.disc(u - r * 0.2, v - r * 0.2, r * 0.6, light)
  }
}

export const outSize = 1024
export const outCrops = pack({ sign: [1020, 148], round: [256, 256], hours: [150, 216], notice: [176, 132], pull: [120, 50] }, outSize)
const outside = {
  // Separate letters on a rail, with the wall showing between them.
  sign(t, w, h) {
    t.g.shadowColor = '#251a17'
    t.g.shadowBlur = 6
    t.g.shadowOffsetY = 4
    t.text('Красное', 293, h / 2 + 6, 'bold 112px Arial', '#f0201f', 560)
    t.text('&Белое', 785, h / 2 + 6, 'bold 112px Arial', '#f6f4ea', 443)
    t.g.shadowBlur = t.g.shadowOffsetY = 0
  },
  round(t, w) { roundel(t, w / 2, w / 2, w / 2 - 2) },
  hours(t, w, h) {
    t.rect(0, 0, w, h, white)
    t.rect(0, 0, w, 40, '#952d1d')
    t.text('Открыто', w / 2, 21, 'bold 28px Arial', white, w - 16)
    t.text('каждый день', w / 2, 64, 'bold 20px Arial', ink, w - 16)
    t.text('без перерыва', w / 2, 88, '19px Arial', ink, w - 16)
    for (let i = 0; i < 6; i++) t.rect(18, 112 + i * 15, w - 36 - (i * 37) % 44, 4, '#8a827c')
  },
  notice(t, w, h) {
    t.rect(0, 0, w, h, white)
    t.rect(0, 0, w, 24, '#952d1d')
    t.text('Уважаемые', w / 2, 44, 'bold 20px Arial', ink, w - 16)
    t.text('покупатели!', w / 2, 66, 'bold 20px Arial', ink, w - 16)
    t.text('Придерживайте дверь', w / 2, 94, '16px Arial', ink, w - 16)
    t.text('в сильный ветер', w / 2, 114, '16px Arial', ink, w - 16)
  },
  pull(t, w, h) { t.rect(0, 0, w, h, red); t.text('НА СЕБЯ', w / 2, h / 2 + 2, 'bold 23px Arial', white, w - 12) },
}
export const krasnoeSigns = surface => paint(away(surface, 'krasnoeSigns'), outSize, outCrops, (t, id, w, h) => outside[id](t, w, h))
export const outUv = id => {
  const [x, y, w, h] = outCrops[id], [l, r, lo, hi] = [(x + 0.5) / outSize, (x + w - 0.5) / outSize, 1 - (y + h - 0.5) / outSize, 1 - (y + 0.5) / outSize]
  return [l, lo, r, lo, r, hi, l, hi]
}

export const headings = {
  grocery: 'Бакалея', tins: 'Консервы', tea: 'Чай · кофе', sweets: 'Сладости', beer: 'Пиво', drinks: 'Вода · лимонад', milk: 'Молоко', meat: 'Колбаса · сыр', snacks: 'К телевизору',
}
const sizes = {
  chest: [640, 240], chestEnd: [230, 180], ice: [640, 104], logo: [900, 140], redRow: [640, 96], whiteRow: [640, 96], week: [300, 420], gift: [300, 420], pass: [230, 300], card: [260, 170],
  screen: [220, 150], wood: [256, 256], closed: [280, 80], staff: [240, 72], keep: [280, 110], crate: [260, 80], queue: [260, 84], clock: [128, 128], badge: [150, 47], till: [150, 45], round: [160, 160], plate: [300, 90],
}
for (const id of Object.keys(headings)) sizes['head_' + id] = [340, 56]
for (let i = 1; i <= 6; i++) sizes['n' + i] = [56, 56]
export const size = 1792
export const crops = pack(sizes, size)

const packs = (t, keys, y, tall) => keys.forEach(([key, x]) => stamp(t.g, key, x, y, tall))
export const draw = {
  till: common.till, badge: common.badge, chest: common.chest, chestEnd: common.chestEnd, ice: common.ice,
  logo(t, w, h) {
    t.rect(0, 0, w, h, wine)
    t.rect(0, h - 9, w, 9, cream)
    roundel(t, 82, h / 2 - 3, 53)
    t.text('Красное', 330, h / 2 - 2, 'bold 82px Arial', '#ff4a42', 340)
    t.text('&Белое', 672, h / 2 - 2, 'bold 82px Arial', '#fffaf0', 320)
  },
  redRow(t, w, h) {
    t.rect(0, 0, w, h, '#8e1622')
    grapes(t, 62, 40, 11, '#a4456a', '#4a1430'); grapes(t, w - 62, 40, 11, '#a4456a', '#4a1430')
    t.text('Красное', w / 2, h / 2 + 2, 'italic bold 62px Georgia', cream, w - 220)
  },
  whiteRow(t, w, h) {
    t.rect(0, 0, w, h, '#f3ead2')
    border(t, w, h, '#c9a85a', 5)
    grapes(t, 62, 40, 11, '#e9e08a', '#a8a03a'); grapes(t, w - 62, 40, 11, '#e9e08a', '#a8a03a')
    t.text('Белое', w / 2, h / 2 + 2, 'italic bold 62px Georgia', '#8a6414', w - 220)
  },
  week(t, w, h) {
    t.rect(0, 0, w, h, lime)
    t.rect(0, 0, w, 92, red)
    t.text('ТОВАР', w / 2, 30, 'bold 36px Arial', white, w - 30)
    t.text('НЕДЕЛИ', w / 2, 66, 'bold 38px Arial', white, w - 30)
    t.disc(w / 2, 220, 112, '#f0f59a')
    packs(t, [['alenka', w / 2]], 206, 118)
    t.text('Та самая', w / 2, 346, 'italic bold 40px Georgia', wine, w - 40)
    t.text('к чаю и просто так', w / 2, 386, '23px Arial', ink, w - 40)
  },
  gift(t, w, h) {
    const sky = t.g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#173a5c'); sky.addColorStop(1, '#6f9fc0')
    t.g.fillStyle = sky
    t.g.fillRect(0, 0, w, h)
    const random = chance(43)
    for (let i = 0; i < 70; i++) t.disc(random() * w, random() * h, 1 + random() * 2.6, '#ffffffc0')
    t.text('Сладкие', w / 2, 58, 'italic bold 50px Georgia', white, w - 40)
    t.text('подарки', w / 2, 106, 'italic bold 50px Georgia', '#ffdf7a', w - 40)
    for (const [x, y, a, b, c, d] of [[66, 250, 104, 116, red, '#ffdf7a'], [170, 276, 94, 90, '#2f7f55', cream], [112, 190, 88, 66, '#e0a52c', red]]) {
      t.rect(x, y, a, b, c); t.rect(x + a / 2 - 8, y, 16, b, d); t.rect(x, y + b / 2 - 8, a, 16, d)
      for (const s of [-1, 1]) t.disc(x + a / 2 + s * 15, y - 9, 16, d, 9, s * 0.5)
    }
    t.shape('#f4f8fb', [0, h], [0, 372], [80, 362], [190, 376], [w, 360], [w, h])
    t.text('для всей родни', w / 2, 398, 'bold 24px Arial', '#173a5c', w - 40)
  },
  pass(t, w, h) {
    t.rect(0, 0, w, h, white)
    border(t, w, h, red, 7)
    t.disc(w / 2, 92, 62, red); t.disc(w / 2, 92, 50, white)
    t.text('18+', w / 2, 95, 'bold 52px Arial', ink, 92)
    t.text('Вино и пиво', w / 2, 186, 'bold 29px Arial', ink, w - 26)
    t.text('детям не продаём', w / 2, 216, 'bold 23px Arial', ink, w - 26)
    t.text('Захватите паспорт', w / 2, 262, 'italic 21px Georgia', wine, w - 26)
  },
  card(t, w, h) {
    t.rect(0, 0, w, h, brown)
    border(t, w, h, '#e2b85a', 4)
    roundel(t, 52, 54, 32)
    t.text('Карта', 168, 40, 'bold 28px Arial', white, 150)
    t.text('покупателя', 168, 70, 'bold 26px Arial', white, 150)
    t.text('Спросите на кассе', w / 2, 128, 'italic 25px Georgia', '#ffdf9a', w - 26)
  },
  screen(t, w, h) {
    t.rect(0, 0, w, h, '#16324a')
    t.rect(0, 0, w, 24, red)
    t.text('Красное&Белое', w / 2, 13, 'bold 16px Arial', white, w - 20)
    for (let i = 0; i < 5; i++) { t.rect(10, 34 + i * 16, 96 + (i * 31) % 50, 7, '#a9c6da'); t.rect(w - 50, 34 + i * 16, 38, 7, '#ffdf7a') }
    t.text('ИТОГО 128', w - 12, h - 20, 'bold 25px Arial', '#8dffb8', w - 24, 'right')
  },
  // Dark walnut boards for the racks.
  wood(t, w, h, random) {
    t.rect(0, 0, w, h, '#7a5236')
    for (let i = 0; i < 90; i++) {
      const x = random() * w, a = random() * 6
      t.line(random() < 0.6 ? '#5f3d2766' : '#9a6c4866', 1 + random() * 2, ...Array.from({ length: 9 }, (_, k) => [x + 3 * sin(a + k * 0.7), k * h / 8]))
    }
  },
  closed(t, w, h) { t.rect(0, 0, w, h, '#e9e1d2'); border(t, w, h, brown, 4); t.text('Витрина закрыта', w / 2, h / 2 + 1, 'bold 29px Arial', ink, w - 24) },
  staff(t, w, h) { t.rect(0, 0, w, h, white); border(t, w, h, red, 4); t.text('Служебное', w / 2, 25, 'bold 23px Arial', ink, w - 20); t.text('помещение', w / 2, 49, 'bold 23px Arial', ink, w - 20) },
  keep(t, w, h) {
    t.rect(0, 0, w, h, white)
    border(t, w, h, brown, 4)
    t.text('Сумки и рюкзаки', w / 2, 36, 'bold 28px Arial', ink, w - 24)
    t.text('можно оставить здесь', w / 2, 74, 'italic 23px Georgia', brown, w - 24)
  },
  crate(t, w, h) { t.rect(0, 0, w, h, '#e9d3a4'); border(t, w, h, '#9a7038', 4); t.text('ЛИМОНАД', w / 2, h / 2 + 2, 'bold 45px Arial', '#8a4a1c', w - 30) },
  queue(t, w, h) { t.rect(0, 0, w, h, lime); t.text('КАССА', w / 2, h / 2 + 3, 'bold 58px Arial', wine, w - 30) },
  clock(t) {
    t.disc(64, 64, 62, wine); t.disc(64, 64, 54, white)
    for (let k = 0; k < 12; k++) t.line(ink, k % 3 ? 2 : 5, [64 + 44 * sin(k * PI / 6), 64 - 44 * cos(k * PI / 6)], [64 + 50 * sin(k * PI / 6), 64 - 50 * cos(k * PI / 6)])
    t.line(ink, 6, [64, 64], [80, 44]); t.line(ink, 4, [64, 64], [64, 22]); t.disc(64, 64, 4, red)
  },
  round(t, w) { roundel(t, w / 2, w / 2, w / 2 - 2) },
  // What stands on the high shelf over the till: printed gift tins.
  plate(t, w, h, random) {
    t.rect(0, 0, w, h, '#1f5f7a')
    for (let x = 0; x < w; x += 24) { t.shape(random() < 0.5 ? '#2f7f55' : '#3f8f64', [x, h], [x + 12, h - 34 - random() * 18], [x + 24, h]); t.disc(x + 9, 18 + random() * 26, 2.2, '#ffffff') }
    t.text('Кузнечное', w / 2, 36, 'italic bold 35px Georgia', '#ffdf9a', w - 40)
  },
}

let sheet
export function krasnoePrint(surface, parts) {
  sheet ??= paint(away(surface, 'krasnoePrint'), size, crops, (t, id, w, h) => {
    if (draw[id]) return draw[id](t, w, h, chance([...id].reduce((n, c) => n * 31 + c.charCodeAt(0) & 0xffffff, 7) + 3))
    if (/^n\d/.test(id)) {
      t.disc(w / 2, h / 2, 26, white)
      return t.text(id.slice(1), w / 2, h / 2 + 2, 'bold 34px Arial', ink, 40)
    }
    t.rect(0, 0, w, h, wine)
    t.rect(0, h - 5, w, 5, cream)
    t.text(headings[id.slice(5)], w / 2, h / 2, 'bold 30px Arial', cream, w - 24)
  })
  return printer(parts, sheet, crops, size)
}

// Stone-look tiles of three sizes in brown, pink and grey, worn paler where
// people walk.
export const krasnoeFloor = (surface, { wide, deep, paths }) => away(surface, 'krasnoeFloor', { wide, deep, paths })(1024, 1264, function* (g, W, H) {
  const random = chance(2609), tones = [[24, 20, 55], [16, 26, 62], [20, 8, 60], [28, 24, 48], [12, 22, 56], [30, 12, 66]]
  const unit = 0.2, nx = Math.ceil(wide / unit), ny = Math.ceil(deep / unit), a = W * unit / wide, b = H * unit / deep, taken = new Set()
  g.fillStyle = '#4f4640'
  g.fillRect(0, 0, W, H)
  const free = (i, j, n, m) => { for (let q = 0; q < m; q++) for (let p = 0; p < n; p++) if (i + p >= nx || taken.has((j + q) * 999 + i + p)) return false; return true }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!i) yield
    if (taken.has(j * 999 + i)) continue
    const shapes = [[2, 2], [3, 2], [2, 3], [2, 1], [1, 2]], k = Math.floor(random() * shapes.length)
    const [n, m] = [...shapes.slice(k), ...shapes.slice(0, k), [1, 1]].find(([n, m]) => free(i, j, n, m))
    for (let q = 0; q < m; q++) for (let p = 0; p < n; p++) taken.add((j + q) * 999 + i + p)
    const [h, s, l] = tones[Math.floor(random() * tones.length)], x = i * a + 1.6, y = j * b + 1.6, w = n * a - 3.2, t = m * b - 3.2
    g.fillStyle = `hsl(${h} ${s}% ${l + random() * 5}%)`
    g.fillRect(x, y, w, t)
    for (let c = 0; c < 26 * n * m; c++) {
      const u = 2 + random() * 11, v = 1 + random() * 5
      g.fillStyle = c % 3 ? `hsla(${h} ${s}% ${l - 13}% / .16)` : `hsla(${h} ${s}% ${l + 16}% / .18)`
      g.fillRect(x + random() * Math.max(1, w - u), y + random() * Math.max(1, t - v), u, v)
    }
  }
  g.lineCap = g.lineJoin = 'round'
  for (const path of paths) for (const [w, tone] of [[1.1, '#f1e6d614'], [0.7, '#f1e6d618']]) {
    g.strokeStyle = tone
    g.lineWidth = w * W / wide
    g.beginPath()
    for (const [x, d] of path) g.lineTo(x * W / wide, H - d * H / deep)
    g.stroke()
  }
})
