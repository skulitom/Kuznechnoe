import { draw as common } from './everestPrint.js'
import { away, pack, paint, printer } from './sheet.js'

// The sign and the door papers of the pharmacy at Yubileynaya 7, redrawn after
// the street panorama, and everything printed inside it, which is made up.
const { PI, cos, sin, floor } = Math
const chance = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
const green = '#1f7a4d', deep = '#154937', mint = '#dff1e4', leafy = '#3f8f5a', ink = '#2b3536', white = '#fdfefb'
const plus = (t, x, y, r, color) => { t.rect(x - r * 0.34, y - r, r * 0.68, 2 * r, color); t.rect(x - r, y - r * 0.34, 2 * r, r * 0.68, color) }
const border = (t, w, h, color, weight = 4) => { t.g.strokeStyle = color; t.g.lineWidth = weight; t.g.strokeRect(weight / 2 + 1, weight / 2 + 1, w - weight - 2, h - weight - 2) }
// A sprig with leaves on either side, and a daisy.
const sprig = (t, x, y, long, turn, color = leafy) => {
  const at = k => [x + long * k * sin(turn), y - long * k * cos(turn)]
  t.line(color, long * 0.03, at(0), at(1))
  for (let k = 1; k < 6; k++) for (const s of [-1, 1]) {
    const [u, v] = at(k / 6 + 0.04)
    t.disc(u + s * long * 0.1 * cos(turn), v + s * long * 0.1 * sin(turn), long * 0.11, color, long * 0.045, turn + s * -0.6)
  }
}
const daisy = (t, x, y, r) => { for (let k = 0; k < 11; k++) t.disc(x + r * 0.62 * cos(k * PI / 5.5), y + r * 0.62 * sin(k * PI / 5.5), r * 0.4, '#ffffff', r * 0.16, k * PI / 5.5); t.disc(x, y, r * 0.32, '#f2bd33') }
const berry = (t, x, y, r) => { t.disc(x, y, r * 0.78, '#c9372c', r); t.disc(x - r * 0.25, y - r * 0.3, r * 0.2, '#f08b7c'); t.shape('#5a3a20', [x - r * 0.3, y + r * 0.9], [x + r * 0.3, y + r * 0.9], [x, y + r * 1.35]) }

export const outSize = 768
export const outCrops = pack({ sign: [720, 128], hours: [180, 245], spot: [64, 64], notice: [168, 126], push: [130, 55] }, outSize)
const outside = {
  sign(t, w, h) {
    t.rect(0, 0, w, h, deep)
    border(t, w, h, '#2c6a50', 3)
    t.g.save()
    t.g.shadowColor = '#0a2a1e'
    t.g.shadowBlur = 6
    plus(t, 78, h / 2, 36, '#e1ffbe')
    t.text('АПТЕКА', w / 2 + 46, h / 2 + 5, 'bold 94px Arial', '#e1ffbe', 520)
    t.g.restore()
  },
  hours(t, w, h) {
    t.rect(0, 0, w, h, white)
    t.rect(0, 0, w, 62, green)
    plus(t, 28, 31, 14, white)
    t.text('АПТЕКА', w / 2 + 18, 33, 'bold 29px Arial', white, 116)
    t.text('Режим работы', w / 2, 88, '19px Arial', ink, w - 20)
    t.text('ежедневно', w / 2, 116, 'bold 20px Arial', ink, w - 20)
    t.text('9 – 20', w / 2, 158, 'bold 45px Arial', green, w - 20)
    t.text('Измерим давление', w / 2, 204, 'italic 17px Georgia', ink, w - 16)
    t.text('бесплатно', w / 2, 225, 'italic 17px Georgia', ink, w - 16)
  },
  spot(t, w) { t.disc(w / 2, w / 2, w / 2 - 1, '#f5cf1b') },
  notice(t, w, h) {
    t.rect(0, 0, w, h, '#fff8dd')
    border(t, w, h, '#d9a62c', 4)
    t.text('Осторожно,', w / 2, 32, 'bold 23px Arial', ink, w - 20)
    t.text('скользкие ступени!', w / 2, 60, 'bold 19px Arial', ink, w - 20)
    t.text('Держитесь', w / 2, 90, 'italic 18px Georgia', ink, w - 20)
    t.text('за перила', w / 2, 110, 'italic 18px Georgia', ink, w - 20)
  },
  push(t, w, h) { t.rect(0, 0, w, h, green); t.text('ОТ СЕБЯ', w / 2, h / 2 + 2, 'bold 25px Arial', white, w - 12) },
}
export const aptekaSigns = surface => paint(away(surface, 'aptekaSigns'), outSize, outCrops, (t, id, w, h) => outside[id](t, w, h))
export const outUv = id => {
  const [x, y, w, h] = outCrops[id], [l, r, lo, hi] = [(x + 0.5) / outSize, (x + w - 0.5) / outSize, 1 - (y + h - 0.5) / outSize, 1 - (y + 0.5) / outSize]
  return [l, lo, r, lo, r, hi, l, hi]
}

export const headings = { herbs: 'Травы · чаи · вода', cold: 'От простуды', heart: 'Сердце и сосуды', belly: 'Желудок', vitamins: 'Витамины', aid: 'Первая помощь', care: 'Уход и гигиена', kids: 'Малышам' }
const sizes = {
  header: [1020, 104], growth: [216, 864], eyes: [250, 372], health: [300, 420], forest: [420, 300], consumer: [420, 330], calendar: [240, 340], cards: [220, 150], screen: [130, 100],
  desk: [420, 60], otc: [300, 54], staff: [240, 72], cross: [160, 160], clock: [128, 128], badge: [150, 47], till: [150, 45], glasses: [200, 60], leaflet: [96, 136], tested: [220, 110],
}
for (const id of Object.keys(headings)) sizes['head_' + id] = [340, 50]
export const size = 1536
export const crops = pack(sizes, size)

export const draw = {
  till: common.till,
  header(t, w, h) {
    t.rect(0, 0, w, h, green)
    t.rect(0, h - 8, w, 8, '#8fd0a6')
    for (const x of [70, w - 70]) plus(t, x, h / 2 - 3, 27, white)
    t.text('ВАША АПТЕКА', w / 2, h / 2 - 2, 'bold 60px Arial', white, w - 260)
    for (const s of [-1, 1]) sprig(t, w / 2 + s * 322, h / 2 + 22, 58, s * 1.1, '#a9dcb9')
  },
  // Centimetres from the floor: the chart hangs with its foot at 60 cm.
  growth(t, w, h) {
    t.rect(0, 0, w, h, '#fff6d9')
    t.rect(0, h - 90, w, 90, '#8fc56a')
    for (let k = 0; k < 9; k++) sprig(t, 12 + k * 26, h - 70 + (k % 3) * 14, 34, 0.2 * sin(k * 2), '#5f9a4a')
    // A giraffe as tall as the chart, with a scarf.
    const x = 142, coat = '#f0b43c', spot = '#b9692a'
    for (const u of [-34, -14, 20, 38]) { t.rect(x + u - 7, h - 210, 15, 150, coat); t.rect(x + u - 8, h - 68, 17, 14, '#6b4a2c') }
    t.disc(x, h - 226, 56, coat, 38)
    t.shape(coat, [x + 12, h - 236], [x + 54, h - 246], [x + 38, 128], [x + 10, 128])
    t.disc(x + 14, 122, 38, coat, 25, 0.12)
    t.disc(x - 14, 128, 21, '#f7d38a', 16)
    for (const s of [0, 20]) { t.line(coat, 7, [x + 18 + s, 100], [x + 20 + s, 72]); t.disc(x + 20 + s, 68, 8, spot) }
    t.disc(x + 50, 104, 18, coat, 8, -0.5)
    t.disc(x + 8, 114, 6, white); t.disc(x + 7, 115, 3.4, ink)
    t.disc(x - 22, 124, 2.6, spot)
    t.line('#b9502c', 3, [x - 26, 137], [x - 14, 141], [x - 3, 136])
    for (const [a, b, r] of [[30, 200, 12], [18, 252, 10], [40, 300, 13], [24, 356, 11], [42, 410, 12], [26, 466, 13], [44, 520, 12], [26, 574, 13], [-30, 636, 15], [2, 620, 13], [-8, 652, 13], [32, 646, 14]]) t.disc(x + a, b, r, spot, r * 0.78, a)
    t.shape('#d8443c', [x + 2, 160], [x + 48, 166], [x + 50, 188], [x + 2, 184]); t.shape('#c23730', [x + 8, 180], [x + 26, 182], [x + 18, 250], [x + 2, 246])
    // One step is five centimetres.
    t.rect(0, 0, 62, h, '#ffffffd0')
    for (let c = 60; c <= 180; c += 5) {
      const y = h - (c - 60) * h / 120, whole = c % 10 === 0
      t.rect(0, y - 1.5, whole ? 34 : 20, 3, green)
      if (whole && c > 60 && c < 180) t.text(String(c), 49, y, 'bold 17px Arial', ink, 28)
    }
    t.text('Кто вырос', w / 2 - 4, 26, 'italic bold 26px Georgia', green, 130)
    t.text('за зиму?', w / 2 - 4, 52, 'italic bold 26px Georgia', green, 130)
  },
  // The eye chart everybody knows by heart.
  eyes(t, w, h) {
    t.rect(0, 0, w, h, white)
    border(t, w, h, '#c9d2cd', 3)
    let y = 46
    for (const [i, line] of ['Ш Б', 'М Н К', 'Ы М Б Ш', 'Б Ы Н К М', 'И Н Ш М К', 'Н Ш Ы И К Б', 'Ш И Н Б К Ы', 'К Н Ш М Ы Б И', 'Б К Ш М И Ы Н', 'Н К И Б М Ш Ы Б'].entries()) {
      const px = [66, 46, 36, 29, 24, 20, 17, 14.5, 12.5, 11][i]
      t.text(line, w / 2, y, `bold ${px}px Arial`, '#1c2123', w - 34)
      y += px * 0.62 + [30, 24, 20, 18, 16, 15, 13, 12, 11, 10][i]
    }
  },
  health(t, w, h) {
    t.rect(0, 0, w, h, '#fff4d6')
    t.disc(w / 2, 172, 106, '#ffe08a')
    for (let k = 0; k < 14; k++) t.line('#ffd152', 8, [w / 2 + 116 * cos(k * PI / 7), 172 + 116 * sin(k * PI / 7)], [w / 2 + 136 * cos(k * PI / 7), 172 + 136 * sin(k * PI / 7)])
    // An orange, a lemon and an apple walk arm in arm.
    for (const [x, r, c, top] of [[72, 40, '#ef8a22', '#4d8f3a'], [150, 44, '#d8443c', '#4d8f3a'], [229, 38, '#f2cf39', '#7aa53a']]) {
      t.line('#6b4a2c', 5, [x - 12, 190 + r], [x - 14, 236 + r * 0.6]); t.line('#6b4a2c', 5, [x + 12, 190 + r], [x + 14, 236 + r * 0.6])
      t.disc(x, 190, r, c, r * 0.95)
      t.disc(x + 9, 190 - r - 4, 12, top, 5, -0.6)
      for (const s of [-1, 1]) { t.disc(x + s * 12, 182, 5.5, white); t.disc(x + s * 12, 183, 2.8, ink) }
      t.line('#5a2f1c', 3.4, [x - 12, 200], [x, 207], [x + 12, 200])
    }
    t.text('Витамины', w / 2, 306, 'bold 42px Arial', '#c4482a', w - 40)
    t.text('каждый день!', w / 2, 346, 'italic bold 33px Georgia', green, w - 40)
    t.text('Мойте фрукты и гуляйте в лесу', w / 2, 390, '18px Arial', ink, w - 30)
  },
  forest(t, w, h) {
    const sky = t.g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#cfe7ec'); sky.addColorStop(0.6, '#f1f5e4'); sky.addColorStop(1, '#a9cc8a')
    t.g.fillStyle = sky
    t.g.fillRect(0, 0, w, h)
    const random = chance(77)
    for (let x = 0; x < w; x += 17) { const r = 40 + random() * 46; for (let k = 0; k < 3; k++) t.shape(k % 2 ? '#4f7f5c' : '#446f51', [x, 188 - r + k * r * 0.24], [x - r * 0.2 - k * 4, 188 - r * 0.45 + k * r * 0.24], [x + r * 0.2 + k * 4, 188 - r * 0.45 + k * r * 0.24]) }
    t.rect(0, 178, w, h - 178, '#8fb76c')
    for (let i = 0; i < 120; i++) { const x = random() * w, y = 186 + random() * 108; t.line(i % 2 ? '#6f9f52' : '#a8cc80', 2, [x, y], [x + 5 - 10 * random(), y - 12]) }
    for (const [x, y, r] of [[52, 236, 25], [104, 262, 21], [150, 226, 19], [30, 280, 18]]) { t.line('#5f9a4a', 4, [x, y], [x + 4, h]); daisy(t, x, y, r) }
    for (const [x, y] of [[330, 214], [362, 236], [308, 244], [386, 208], [348, 268]]) { sprig(t, x + 12, y + 20, 44, 0.8); berry(t, x, y, 14) }
    t.rect(0, 0, w, 66, '#1f7a4de0')
    t.text('Травы наших лесов', w / 2, 35, 'italic bold 37px Georgia', white, w - 40)
    t.text('ромашка · шиповник · иван-чай', w / 2, 92, 'bold 21px Georgia', '#24503a', w - 40)
  },
  consumer(t, w, h) {
    t.rect(0, 0, w, h, '#eef3ef')
    border(t, w, h, green, 8)
    t.rect(8, 8, w - 16, 50, green)
    t.text('УГОЛОК ПОКУПАТЕЛЯ', w / 2, 35, 'bold 29px Arial', white, w - 50)
    for (const [x, words] of [[26, 'Лицензия'], [156, 'Правила'], [286, 'Книга']]) {
      t.rect(x, 78, 108, 146, white)
      t.g.strokeStyle = '#b9c9bf'; t.g.lineWidth = 2; t.g.strokeRect(x, 78, 108, 146)
      t.text(words, x + 54, 98, 'bold 18px Arial', ink, 96)
      for (let k = 0; k < 9; k++) t.rect(x + 12, 118 + k * 10, 84 - (k * 29) % 34, 3, '#9aa7a3')
      t.disc(x + 82, 208, 9, '#4f6fb055')
    }
    t.text('Спрашивайте — подскажем!', w / 2, 262, 'italic bold 25px Georgia', green, w - 40)
    t.text('Перед применением посоветуйтесь с врачом', w / 2, 298, '18px Arial', ink, w - 40)
  },
  calendar(t, w, h) {
    t.rect(0, 0, w, h, white)
    t.rect(8, 8, w - 16, 150, '#a9d3e4')
    t.rect(8, 110, w - 16, 48, '#f3f7f8')
    for (const x of [40, 84, 196]) for (let k = 0; k < 3; k++) t.shape(k % 2 ? '#2f6b4a' : '#3a7a55', [x, 44 + k * 18], [x - 14 - k * 6, 84 + k * 20], [x + 14 + k * 6, 84 + k * 20])
    t.disc(140, 118, 14, '#d8443c', 13); t.disc(133, 110, 5, '#2b2f35'); for (const s of [-1, 1]) t.disc(160 + s * 5, 128, 7, '#d8443c', 5)
    t.text('ЗИМА', w / 2, 178, 'bold 24px Arial', green, w - 20)
    for (let i = 0; i < 31; i++) t.text(String(i + 1), 28 + i % 7 * 31, 208 + floor(i / 7) * 27, 'bold 16px Arial', i % 7 > 4 ? '#c0392f' : ink, 26)
  },
  cards(t, w, h) {
    t.rect(0, 0, w, h, white)
    t.rect(0, 0, w, 36, green)
    t.text('Измерьте давление', w / 2, 20, 'bold 20px Arial', white, w - 16)
    t.disc(46, 88, 13, '#d8443c'); t.disc(66, 88, 13, '#d8443c'); t.shape('#d8443c', [34, 94], [78, 94], [56, 122])
    t.line(green, 4, [92, 96], [112, 96], [122, 70], [134, 118], [144, 88], [152, 96], [w - 16, 96])
    t.text('присядьте и отдохните 5 минут', w / 2, 138, '13px Arial', ink, w - 14)
  },
  screen(t, w, h) {
    t.rect(0, 0, w, h, '#b9cfc4')
    t.text('120', w - 14, 26, 'bold 36px Courier New', '#1d2b26', 90, 'right')
    t.text('80', w - 14, 58, 'bold 36px Courier New', '#1d2b26', 90, 'right')
    t.text('68', w - 14, 86, 'bold 20px Courier New', '#1d2b26', 60, 'right')
    t.disc(24, 82, 5, '#1d2b26'); t.disc(32, 82, 5, '#1d2b26'); t.shape('#1d2b26', [19, 85], [37, 85], [28, 95])
  },
  desk(t, w, h) { t.rect(0, 0, w, h, white); t.rect(0, h - 5, w, 5, green); t.text('Подойдите, пожалуйста', w / 2, h / 2 - 1, 'italic bold 30px Georgia', green, w - 24) },
  otc(t, w, h) { t.rect(0, 0, w, h, white); t.rect(0, h - 5, w, 5, green); t.text('Без рецепта', w / 2, h / 2 - 1, 'bold 29px Arial', green, w - 24) },
  staff(t, w, h) { t.rect(0, 0, w, h, white); border(t, w, h, green, 4); t.text('Служебное', w / 2, 25, 'bold 23px Arial', ink, w - 20); t.text('помещение', w / 2, 49, 'bold 23px Arial', ink, w - 20) },
  cross(t, w, h) { t.rect(0, 0, w, h, '#103d2a'); plus(t, w / 2, h / 2, 66, '#2fd07a'); plus(t, w / 2, h / 2, 50, '#8dffb8'); plus(t, w / 2, h / 2, 34, '#2fd07a') },
  clock(t) {
    t.disc(64, 64, 62, green); t.disc(64, 64, 54, white)
    for (let k = 0; k < 12; k++) t.line(ink, k % 3 ? 2 : 5, [64 + 44 * sin(k * PI / 6), 64 - 44 * cos(k * PI / 6)], [64 + 50 * sin(k * PI / 6), 64 - 50 * cos(k * PI / 6)])
    t.line(ink, 6, [64, 64], [84, 50]); t.line(ink, 4, [64, 64], [44, 34]); t.disc(64, 64, 4, green)
  },
  badge(t, w, h) { t.rect(0, 0, w, h, white); t.rect(0, 0, w, 10, green); t.text('Фармацевт', w / 2, 28, 'bold 22px Arial', ink, w - 12) },
  glasses(t, w, h) { t.rect(0, 0, w, h, green); t.text('ОЧКИ', w * 0.32, h / 2 + 2, 'bold 33px Arial', white, 100); for (const s of [0, 34]) { t.g.strokeStyle = white; t.g.lineWidth = 4; t.g.beginPath(); t.g.arc(138 + s, h / 2 + 2, 13, 0, 2 * PI); t.g.stroke() } t.line(white, 4, [151, h / 2 - 2], [159, h / 2 - 2]) },
  leaflet(t, w, h) { t.rect(0, 0, w, h, mint); t.rect(0, 0, w, 34, leafy); t.text('ЗОЖ', w / 2, 19, 'bold 22px Arial', white, w - 10); daisy(t, w / 2, 72, 22); for (let k = 0; k < 4; k++) t.rect(12, 104 + k * 8, w - 24 - k * 9, 3, '#7f9a8b') },
  tested(t, w, h) { t.rect(0, 0, w, h, white); border(t, w, h, green, 4); t.text('Весы', w / 2, 32, 'bold 28px Arial', green, w - 20); t.text('шапку и валенки', w / 2, 62, 'italic 20px Georgia', ink, w - 20); t.text('можно не снимать', w / 2, 86, 'italic 20px Georgia', ink, w - 20) },
}

let sheet
export function aptekaPrint(surface, parts) {
  sheet ??= paint(away(surface, 'aptekaPrint'), size, crops, (t, id, w, h) => {
    if (draw[id]) return draw[id](t, w, h)
    t.rect(0, 0, w, h, green)
    t.text(headings[id.slice(5)], w / 2, h / 2 + 1, 'bold 27px Arial', white, w - 24)
  })
  return printer(parts, sheet, crops, size)
}

// Pale speckled tiles with a small green square at every other corner, and
// the path from the door worn a little duller.
export const aptekaFloor = (surface, { wide, deep, paths = [] }) => away(surface, 'aptekaFloor', { wide, deep, paths })(1024, 900, (g, W, H) => {
  const random = chance(4107), nx = Math.round(wide / 0.4), ny = Math.round(deep / 0.4), a = W / nx, b = H / ny
  g.fillStyle = '#9da39a'
  g.fillRect(0, 0, W, H)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    g.fillStyle = `hsl(${70 + random() * 30} ${8 + random() * 7}% ${84 + random() * 5}%)`
    g.fillRect(i * a + 1, j * b + 1, a - 2, b - 2)
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = i % 3 ? '#6f7f721c' : '#ffffff55'
    g.fillRect(random() * W, random() * H, 1 + random() * 3, 1 + random() * 2)
  }
  for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) if ((i + j) % 2) {
    g.save()
    g.translate(i * a, j * b)
    g.rotate(PI / 4)
    g.fillStyle = '#6fa585'
    g.fillRect(-8, -8, 16, 16)
    g.restore()
  }
  g.lineCap = g.lineJoin = 'round'
  for (const path of paths) for (const [w, tone] of [[0.9, '#6d655412'], [0.55, '#6d655414']]) {
    g.strokeStyle = tone
    g.lineWidth = w * W / wide
    g.beginPath()
    for (const [x, d] of path) g.lineTo(x * W / wide, H - d * H / deep)
    g.stroke()
  }
})
