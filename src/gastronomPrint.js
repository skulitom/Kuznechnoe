import { draw as common } from './everestPrint.js'
import { away, pack, paint, printer } from './sheet.js'

// Signs, enamel plates, posters and the big mosaic of the grocery at
// Tsentralnaya 3А, all drawn from scratch.
const { PI, cos, sin, hypot, abs, floor } = Math
const chance = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647

export const headings = {
  bread: 'ХЛЕБ', loaves: 'БУЛОЧНЫЕ ИЗДЕЛИЯ', flour: 'МУКА · КРУПЫ', milk: 'МОЛОКО', meat: 'МЯСО · СЫР', greens: 'ОВОЩИ · ФРУКТЫ',
  tins: 'КОНСЕРВЫ', fish: 'РЫБНЫЕ КОНСЕРВЫ', tea: 'ЧАЙ · КОФЕ', cereal: 'САХАР · СОЛЬ', sweets: 'КОНФЕТЫ', biscuits: 'К ЧАЮ', pasta: 'МАКАРОНЫ', sauce: 'МАСЛО · СОУСЫ',
  lemonade: 'ЛИМОНАД', water: 'ВОДА · КВАС', home: 'ХОЗТОВАРЫ',
}
export const tags = { carrot: ['Морковь', 45], beet: ['Свёкла', 39], cabbage: ['Капуста', 35], carp: ['Карп живой', 290] }
const sizes = {
  mosaic: [1200, 304], soda: [240, 590], sodaSign: [560, 92], water: [440, 220], alive: [300, 64], kassa: [250, 84], thanks: [660, 84], hall: [520, 76],
  bread_poster: [280, 380], milk_poster: [280, 380], fishday: [240, 180], hours: [150, 210], corner: [400, 280], clock: [128, 128],
  badge: [150, 47], till: [150, 45], dial: [160, 160], push: [120, 40], drain: [128, 64], basket: [200, 64],
}
for (const id of Object.keys(headings)) sizes['head_' + id] = [430, 58]
for (const id of Object.keys(tags)) sizes['tag_' + id] = [120, 44]
export const size = 2048
export const crops = pack(sizes, size)

const green = '#2f7a45', cream = '#fbf6e4'
const plate = (t, w, h, back = green, edge = cream) => {
  t.rect(0, 0, w, h, back)
  t.g.strokeStyle = edge
  t.g.lineWidth = 3
  t.g.strokeRect(6, 6, w - 12, h - 12)
}

// The mosaic over the butcher's counter: a sun with sheaves of wheat, milk,
// bread and apples on one side, fish and grapes on the other. The colour of
// each little tile comes from whatever covers its middle. Metres, y down.
const inside = (x, y, cx, cy, a, b = a, turn = 0) => {
  const c = cos(turn), s = sin(turn), u = (x - cx) * c + (y - cy) * s, v = (y - cy) * c - (x - cx) * s
  return (u / a) ** 2 + (v / b) ** 2 < 1
}
const grapes = [[0, 0], [0.105, 0], [0.21, 0], [0.05, 0.09], [0.157, 0.09], [0.105, 0.18], [0.21, 0.175], [0.0, 0.17], [0.05, 0.255], [0.157, 0.265], [0.105, 0.34]]
const fishes = [[3.52, 0.68, 0.36, 0.13, '#d8772e', '#f0b04a'], [3.92, 0.98, 0.26, 0.09, '#c9d3d3', '#8fa4ab'], [3.16, 1.0, 0.22, 0.08, '#c9d3d3', '#8fa4ab']]
function motif(x, y) {
  if (x < 0.06 || x > 4.74 || y < 0.06 || y > 1.15) return '#8f3226'
  if (x < 0.1 || x > 4.7 || y < 0.1 || y > 1.11) return '#e3b23c'
  // Grapes under a leaf.
  for (const [a, b] of grapes) if (inside(x, y, 4.25 + a, 0.42 + b, 0.056)) return inside(x, y, 4.235 + a, 0.4 + b, 0.022) ? '#b9a3d6' : '#6b3f8f'
  if (inside(x, y, 4.3, 0.27, 0.16, 0.075, -0.3) || inside(x, y, 4.47, 0.3, 0.12, 0.06, 0.5)) return '#4d8f45'
  if (abs(x - 4.38) < 0.02 && y < 0.38 && y > 0.14) return '#6b4a2a'
  for (const [cx, cy, a, b, back, belly] of fishes) {
    if (inside(x, y, cx - a * 0.62, cy - b * 0.2, 0.024)) return '#1c2b33'
    if (inside(x, y, cx, cy, a, b)) return x < cx - a * 0.42 ? '#e9d9b0' : y > cy + b * 0.25 ? belly : floor((x - cx + 9) / 0.07 + abs(y - cy) / 0.07) % 2 ? back : belly
    const u = x - cx - a * 0.9
    if (u > 0 && u < a * 0.45 && abs(y - cy) < u * 0.85 + 0.015) return back
    if (abs(x - cx) < a * 0.4 && y < cy - b * 0.7 && y > cy - b * 1.45 && x - cx > (cy - y) * 0.6 - b) return back
  }
  // Two sheaves, one on each side of the sun.
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const foot = 2.4 + s * 0.12, a = s * (0.3 + k * 0.09), t = (1.12 - y) / 0.8
    if (t < 0 || t > 1.05) continue
    const stem = foot + s * 0.05 * k * t + a * t * t
    if (t > 0.56 && abs(x - stem) < 0.05 * (1.12 - t) ** 0.3 && (floor((y + 9) / 0.045) + (x > stem ? 1 : 0)) % 2) return '#c77f1f'
    if (abs(x - stem) < 0.026) return t > 0.56 ? '#8f5316' : '#a8812f'
  }
  if (inside(x, y, 2.4, 1.0, 0.24, 0.055)) return '#b8432f'
  const r = hypot(x - 2.4, y - 0.5), turn = Math.atan2(y - 0.5, x - 2.4)
  if (r < 0.24) return r < 0.13 ? '#fbe08a' : '#f3b52f'
  if (r < 0.29) return '#d9702a'
  if (r < 0.92 - 0.12 * (floor(turn / (PI / 14) + 40) % 4 ? 1 : 0) && floor(turn / (PI / 14) + 40) % 2) return r < 0.6 ? '#f4bd55' : '#f3d68c'
  // The river on the right.
  const wave = 0.5 + 0.045 * sin(x * 9) + 0.02 * sin(x * 21)
  if (x > 2.95 && y > wave) return ['#2d7fa3', '#3c97b5', '#256a90', '#5bb0c4'][floor((y - wave) / 0.085 + 0.5 * sin(x * 6)) & 3]
  // Milk, bread and apples on a cloth.
  if (x < 1.98) {
    if (y > 0.97) return (floor(x / 0.12) + floor(y / 0.06)) % 2 ? '#c8452f' : '#f4ead2'
    const churn = y > 0.42 ? 0.19 : y > 0.32 ? 0.19 - (0.42 - y) * 0.9 : 0.1
    if (y > 0.2 && abs(x - 0.52) < (y < 0.25 ? 0.14 : churn)) return abs(y - 0.54) < 0.025 || y < 0.25 ? '#5f8fb0' : x < 0.44 ? '#ffffff' : x > 0.62 ? '#a9c0cb' : '#dfe8ea'
    if (inside(x, y, 0.8, 0.84, 0.09, 0.14)) return x < 0.77 ? '#ffffff' : '#cddde2'
    if (inside(x, y, 1.13, 0.83, 0.24, 0.14)) return abs((x - 1.13 + (y - 0.83) * 0.7 + 9) % 0.15 - 0.075) < 0.02 && y < 0.84 ? '#f6d592' : y > 0.9 ? '#9a5a24' : '#c9803a'
    for (const [a, b, c, d] of [[1.49, 0.87, '#c93a2b', '#f0a58f'], [1.705, 0.87, '#7aa63c', '#d5e39a'], [1.6, 0.69, '#e0912f', '#f8dc9c']]) {
      if (inside(x, y, a, b, 0.105, 0.1)) return inside(x, y, a - 0.035, b - 0.035, 0.03) ? d : c
      if (abs(x - a - 0.012) < 0.014 && y < b - 0.08 && y > b - 0.16) return '#5b3b22'
    }
  }
  const sky = floor(y / 0.15 + 0.4 * sin(x * 2.2)) & 1
  return x > 2.95 ? sky ? '#a9d3d0' : '#bfe0d6' : sky ? '#a6d2d6' : '#bcdfdc'
}

// Where the niche is on the front of the machine: from the top, and how tall.
export const niche = [226, 146]
export const draw = {
  ...common,
  mosaic(t, w, h, random) {
    t.rect(0, 0, w, h, '#bdb5a2')
    const cell = 8, k = 4.8 / w
    for (let j = 0; j < h; j += cell) for (let i = 0; i < w; i += cell) {
      t.rect(i + 0.5 + random() * 0.8, j + 0.5 + random() * 0.8, cell - 1.4, cell - 1.4, motif((i + cell / 2) * k, (j + cell / 2) * k))
      const g = random()
      t.rect(i + 0.5, j + 0.5, cell - 1, cell - 1, g > 0.5 ? `rgba(255,255,240,${(g - 0.5) * 0.36})` : `rgba(30,20,10,${(0.5 - g) * 0.34})`)
    }
  },
  // The front of a soda water machine. The glass stands in the dark niche.
  soda(t, w, h, random) {
    t.rect(0, 0, w, h, '#eef0ec')
    t.rect(0, 0, w, 122, '#c8372f')
    t.rect(0, 116, w, 6, '#8f231f')
    for (let i = 0; i < 40; i++) { const x = random() * w, y = 12 + random() * 96, r = 2 + random() * 6; t.disc(x, y, r, '#ffffff30'); t.disc(x - r * 0.3, y - r * 0.3, r * 0.3, '#ffffff90') }
    t.text('Газированная', w / 2, 36, 'italic bold 32px Georgia', '#fff8e8', w - 24)
    t.text('ВОДА', w / 2, 82, 'bold 46px Arial', '#fff8e8', w - 40)
    for (const [x, words, price, color] of [[62, 'с сиропом', '3 коп.', '#d9542f'], [178, 'без сиропа', '1 коп.', '#3c7fb0']]) {
      t.rect(x - 50, 130, 100, 50, '#ffffff')
      t.rect(x - 50, 130, 100, 3, color)
      t.text(words, x, 147, 'bold 15px Arial', '#2b2f35', 92)
      t.text(price, x, 167, 'bold 19px Arial', color, 92)
      t.disc(x, 200, 14, '#8d9396'); t.disc(x, 200, 10, color); t.disc(x - 3, 197, 4, '#ffffff70')
    }
    t.rect(103, 187, 34, 28, '#aeb4b6'); t.rect(117, 191, 5, 20, '#22262a')
    const [top, tall] = niche
    t.rect(24, top, w - 48, tall, '#7f878a')
    t.rect(32, top + 8, w - 64, tall - 16, '#1f2b31')
    for (let i = 0; i < 9; i++) t.rect(34 + i * 19.4, top + 8, 9, tall - 16, '#2b3a41')
    t.rect(108, top + 8, 24, 26, '#b9bfc0'); t.rect(114, top + 34, 12, 9, '#8d9396')
    t.text('Помойте стакан', w / 2, top + tall + 14, 'bold 14px Arial', '#5b6468', w - 40)
    t.rect(28, 416, w - 56, 142, '#dfe2dd')
    for (let i = 0; i < 8; i++) t.rect(38, 482 + i * 8.4, w - 76, 3.4, '#a4aaa9')
    t.rect(0, h - 14, w, 14, '#4b5154')
    for (const x of [0, w - 4]) t.rect(x, 0, 4, h, '#00000022')
  },
  sodaSign(t, w, h, random) {
    plate(t, w, h, '#2d7fa3')
    for (let i = 0; i < 40; i++) t.disc(random() * w, random() * h, 2 + random() * 5, '#ffffff28')
    t.text('ГАЗИРОВАННАЯ ВОДА', w / 2, h / 2 + 2, 'bold 43px Arial', '#ffffff', w - 44)
  },
  // Pondweed and light in the water behind the fish.
  water(t, w, h, random) {
    const g = t.g.createLinearGradient(0, 0, 0, h)
    for (const [at, c] of [[0, '#a5e0d5'], [0.35, '#4faeab'], [1, '#1f5f6c']]) g.addColorStop(at, c)
    t.g.fillStyle = g
    t.g.fillRect(0, 0, w, h)
    for (let i = 0; i < 7; i++) { const x = random() * w; t.shape('#ffffff16', [x, 0], [x + 26, 0], [x - 26, h], [x - 70, h]) }
    for (let i = 0; i < 26; i++) {
      const x = (i < 13 ? 0.02 : 0.74) * w + random() * w * 0.24, tall = 50 + random() * 120, points = []
      for (let k = 0; k <= 7; k++) points.push([x + 9 * sin(k * 1.1 + i) * k / 7, h - tall * k / 7])
      t.line(i % 3 ? '#3f8a4a' : '#6fae52', 4 + random() * 4, ...points)
    }
    for (let i = 0; i < 40; i++) t.disc(w * 0.62 + 9 * sin(i) + random() * 8, h - i * 5.5, 1.5 + random() * 2.5, '#ffffff90')
  },
  alive(t, w, h) { plate(t, w, h, '#2d7fa3'); t.text('ЖИВАЯ РЫБА', w / 2, h / 2 + 2, 'bold 34px Arial', '#ffffff', w - 30) },
  kassa(t, w, h) { plate(t, w, h, '#b23a32'); t.text('КАССА', w / 2, h / 2 + 3, 'bold 50px Arial', '#fff8e8', w - 40) },
  thanks(t, w, h) { plate(t, w, h); t.text('СПАСИБО ЗА ПОКУПКУ!', w / 2, h / 2 + 2, 'bold 43px Arial', cream, w - 50) },
  hall(t, w, h) { plate(t, w, h); t.text('ЗАЛ САМООБСЛУЖИВАНИЯ', w / 2, h / 2 + 2, 'bold 32px Arial', cream, w - 44) },
  bread_poster(t, w, h, random) {
    t.rect(0, 0, w, h, '#f0d9a2')
    t.disc(w / 2, 168, 118, '#f7eccb')
    for (const s of [-1, 1]) for (let k = 0; k < 11; k++) {
      const a = 1.1 + k * 0.17, x = w / 2 + s * 122 * sin(a) * 0.98, y = 168 - 122 * cos(a) * 0.98
      t.disc(x, y, 13, k % 2 ? '#d79a35' : '#c48327', 6, s * a + 0.6 * s)
    }
    t.disc(w / 2, 196, 88, '#a85f24', 48); t.disc(w / 2, 184, 86, '#c98038', 44)
    for (let k = -2; k < 3; k++) t.line('#f1cf8e', 7, [w / 2 + k * 30 - 9, 206], [w / 2 + k * 30 + 11, 158])
    for (let i = 0; i < 60; i++) t.rect(w / 2 - 80 + random() * 160, 160 + random() * 50, 2, 2, '#e9b86b80')
    t.text('ХЛЕБ —', w / 2, 300, 'bold 40px Georgia', '#7a3d18', w - 30)
    t.text('всему голова', w / 2, 340, 'italic bold 32px Georgia', '#7a3d18', w - 30)
  },
  milk_poster(t, w, h) {
    t.rect(0, 0, w, h, '#86c1da')
    t.rect(0, 214, w, h, '#5f9f56')
    for (const [x, y, r] of [[52, 52, 24], [86, 46, 30], [120, 56, 22], [214, 84, 20], [240, 78, 24]]) t.disc(x, y, r, '#ffffffd0', r * 0.6)
    t.shape('#ffffff', [118, 96], [166, 96], [166, 132], [186, 170], [186, 282], [98, 282], [98, 170], [118, 132])
    t.shape('#dbe8ee', [150, 96], [166, 96], [166, 132], [186, 170], [186, 282], [164, 282], [164, 176], [150, 136])
    t.rect(114, 84, 56, 14, '#5f8fb0')
    t.rect(98, 196, 88, 50, '#2d7fa3'); t.text('МОЛОКО', 142, 222, 'bold 20px Arial', '#ffffff', 80)
    for (const [x, y] of [[34, 250], [62, 272], [222, 252], [248, 274], [214, 288]]) { for (let k = 0; k < 7; k++) t.disc(x + 8 * cos(k * 0.9), y + 8 * sin(k * 0.9), 5, '#ffffff', 5); t.disc(x, y, 5, '#f2bd33') }
    t.rect(0, 306, w, h - 306, '#fbf6e4')
    t.text('Свежее', w / 2, 328, 'italic bold 27px Georgia', '#2b5f86', w - 30)
    t.text('каждое утро', w / 2, 358, 'italic bold 27px Georgia', '#2b5f86', w - 30)
  },
  fishday(t, w, h) {
    t.rect(0, 0, w, h, '#fbf6e4'); t.rect(0, 0, w, 7, '#2d7fa3'); t.rect(0, h - 7, w, 7, '#2d7fa3')
    t.text('ЧЕТВЕРГ —', w / 2, 38, 'bold 30px Arial', '#2b5f86', w - 24)
    t.disc(w / 2 - 8, 88, 62, '#5f8fb0', 23); t.shape('#5f8fb0', [w / 2 + 42, 88], [w / 2 + 84, 64], [w / 2 + 84, 112]); t.disc(w / 2 - 48, 82, 5, '#ffffff'); t.disc(w / 2 - 48, 82, 2.6, '#1c2b33')
    for (let k = 0; k < 4; k++) t.line('#a9c6d6', 3, [w / 2 - 20 + k * 17, 76], [w / 2 - 14 + k * 17, 88], [w / 2 - 20 + k * 17, 100])
    t.text('РЫБНЫЙ ДЕНЬ', w / 2, 146, 'bold 26px Arial', '#2b5f86', w - 24)
  },
  hours(t, w, h) {
    plate(t, w, h, cream, green)
    t.text('ПРОДУКТЫ', w / 2, 36, 'bold 22px Arial', green, w - 26)
    t.text('8 – 20', w / 2, 88, 'bold 35px Georgia', '#33393d', w - 26)
    t.text('перерыв', w / 2, 128, 'italic 18px Georgia', '#33393d', w - 26)
    t.text('13 – 14', w / 2, 154, 'bold 22px Georgia', '#33393d', w - 26)
    t.text('ОТКРЫТО', w / 2, 188, 'bold 18px Arial', '#c0392f', w - 26)
  },
  drain(t, w, h) { t.rect(0, 0, w, h, '#8d9396'); for (let x = 6; x < w; x += 12) t.rect(x, 6, 6, h - 12, '#3a4247') },
  basket(t, w, h) { plate(t, w, h, cream, green); t.text('Возьмите корзину', w / 2, h / 2 + 1, 'italic bold 20px Georgia', green, w - 24) },
}

export function gastronomPrint(surface, parts) {
  const map = paint(away(surface, 'gastronomPrint'), size, crops, (t, id, w, h) => {
    const random = chance([...id].reduce((n, c) => n * 31 + c.charCodeAt(0) & 0xffffff, 7) + 3)
    if (draw[id]) return draw[id](t, w, h, random)
    const [kind, name] = id.split('_')
    if (kind === 'head') {
      plate(t, w, h)
      return t.text(headings[name], w / 2, h / 2 + 2, 'bold 30px Arial', cream, w - 36)
    }
    const [words, price] = tags[name]
    t.rect(0, 0, w, h, '#fffdf2')
    t.rect(0, 0, w, 4, green)
    t.text(words, 7, 17, 'bold 14px Arial', '#2b2f35', w - 12, 'left')
    t.text(price + ' ₽', w - 7, 33, 'bold 18px Arial', '#b5302a', 70, 'right')
  })
  return printer(parts, map, crops, size)
}

// White glazed tiles, eight to a side, with one in a while a little off.
export const wallTiles = surface => surface(512, 512, g => {
  const random = chance(77)
  g.fillStyle = '#b9bdb4'
  g.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const k = 0.95 + random() * 0.06
    g.fillStyle = `rgb(${[246, 246, 236].map(v => Math.min(255, v * k) | 0).join()})`
    g.fillRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61)
    g.fillStyle = '#ffffffa0'
    g.fillRect(i * 64 + 7, j * 64 + 6, 22 + random() * 14, 3)
  }
})

// Poured terrazzo: chips of marble in grey cement, parted by brass strips.
// `fine` makes the chips smaller.
export const terrazzo = (surface, { wide, deep, fine }) => {
  const W = 1536, H = 896
  return away(surface, 'terrazzo', { wide, deep, fine })(W, H, function* (g) {
    const random = chance(1977), sx = W / wide, sy = H / deep
    g.fillStyle = '#b3aea3'
    g.fillRect(0, 0, W, H)
    const chips = ['#e9e4d8', '#8d8a84', '#c79a86', '#f3efe6', '#6f6d6a', '#d8c7a8', '#a8685a', '#cfcac0']
    for (let i = 0; i < 9000 / fine ** 2; i++) {
      if (i % 300 === 299) yield
      const x = random() * W, y = random() * H, r = (1.5 + random() ** 2 * 7) * fine, a = random() * 6
      g.fillStyle = chips[floor(random() * chips.length)]
      g.beginPath()
      for (let k = 0; k < 5; k++) g.lineTo(x + r * cos(a + k * 1.3) * (0.7 + 0.5 * random()), y + r * sin(a + k * 1.3) * (0.7 + 0.5 * random()))
      g.fill()
    }
    // A darker border runs round the hall.
    g.fillStyle = '#6b3b3055'
    for (const [x, y, w, h] of [[0, 0, W, 0.32 * sy], [0, H - 0.32 * sy, W, 0.32 * sy], [0, 0, 0.32 * sx, H], [W - 0.32 * sx, 0, 0.32 * sx, H]]) g.fillRect(x, y, w, h)
    g.fillStyle = '#c9a75a'
    for (let i = 1; i * 1.45 < wide; i++) g.fillRect(i * 1.45 * sx - 1.5, 0, 3, H)
    for (let j = 1; j * 1.34 < deep; j++) g.fillRect(0, j * 1.34 * sy - 1.5, W, 3)
    for (let i = 0; i < 900; i++) {
      g.fillStyle = random() < 0.5 ? '#3b2c2024' : '#fff8e820'
      g.fillRect(random() * W, random() * H, 3 + random() * 14, 1)
    }
  })
}
