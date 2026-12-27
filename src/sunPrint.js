import { owlFront, petardFront } from './crackerArt.js'
import { rocketPrint } from './rocketPrint.js'
import { cards, pastryPrices } from './classicRange.js'
import { away, tools } from './sheet.js'

// What each label says: name, colours, words, a smaller line, its motif, and whether it is a narrow one.
const labels = [
  ...[
    ['bread', 'Свежая выпечка', 'ПИРОЖКИ   •   СЛОЙКИ', '#973633'],
    ['sweets', 'К чаю', 'ПЕЧЕНЬЕ   •   ПРЯНИКИ', '#a6532f'],
    ['toys', 'Игрушки', 'СОЛНЫШКО', '#21767b'],
    ['stair', '2 этаж    ↑', 'ИГРУШКИ  •  ФЕЙЕРВЕРКИ', '#277478'],
    ['food', '←  Выпечка', 'МОРОЖЕНОЕ   •   ПЕЛЬМЕНИ', '#993835'],
    ['turn', '←  2 этаж', 'ИГРУШКИ  •  ФЕЙЕРВЕРКИ', '#287579'],
    ['down', '1 этаж  →', 'ВЫХОД   •   ПРОДУКТЫ', '#98392d'],
  ].map(([id, text, second, bg]) => [id, bg, '#fff3d0', text, second, 'sun']),
  ['cold', '#1780b0', '#ffffff', 'Мороженое', 'ПЛОМБИР   •   ЭСКИМО', 'ice'],
  ['fire', '#39205f', '#fff192', 'Фейерверки', 'САЛЮТЫ   •   РАКЕТЫ', 'spark'],
  ['rockets', '#322052', '#ffe79a', 'РАКЕТЫ × 6', '', 'spark'],
  ['sparklers', '#094954', '#fff0b2', 'БЕНГАЛЬСКИЕ', 'ОГНИ × 6', 'spark'],
  ['poppers', '#c22a36', '#fff3cf', 'ХЛОПУШКИ', 'С КОНФЕТТИ × 6'],
  ['petards', '#f5b92c', '#a3221a', 'ПЕТАРДЫ', '«ДЯТЕЛ» × 20'],
  ['owls', '#17151d', '#ffe9f2', 'ФИЛИН × 4', 'БОЛЬШИЕ ПЕТАРДЫ'],
  ['door', '#f5eed4', '#842920', 'ОТКРЫТО'],
  ['exit', '#267558', '#f9fff2', 'ВЫХОД'],
  ['badge', '#fff2c6', '#892431', 'Солнышко', '', 'sun'],
  ['checkout', '#102622', '#9affbe', '0.00 ₽', 'СУММА'],
  ['weight', '#102622', '#9affbe', '0.000 кг', 'МАССА'],
  ['hatch', '#753830', '#fff3d1', 'ПОДНЯТЬ  ↑'],
  ['freezer', '#146294', '#fffefe', 'Пельмени'],
  ['ginger', '#d99849', '#6e2d20', 'Пряники', 'ТУЛЬСКИЕ'],
  ['nareznoy', '#fff1cd', '#5f4332', cards.nareznoy[2] + ' ₽'],
  ['darnitsky', '#ffd64c', '#953223', cards.darnitsky[2] + ' ₽'],
  ['toyPrice', '#fff3cd', '#5f4332', '350 ₽'],
  ['way', '#287357', '#fffbea', '←   ВЫХОД'],
  ['cake', '#fff2da', '#b23527', 'Ватрушка   ' + pastryPrices.vatrushka + ' ₽'],
  ['bun', '#fff2da', '#b23527', 'Булочка   ' + pastryPrices.bulochka + ' ₽'],
  ['pie', '#fff2da', '#b23527', 'Пирожок   ' + pastryPrices.pirozhok + ' ₽'],
  ['puff', '#fff2da', '#b23527', 'Слойка   ' + pastryPrices.sloyka + ' ₽'],
  ['candy', '#167857', '#fffde1', 'Мятные'],
  ['game', '#488c9d', '#fff4cb', 'Мозаика', '120 ДЕТАЛЕЙ', 'sun'],
  ['blocks', '#d94b2b', '#fff7c9', 'Кубики', 'АЗБУКА', 'sun'],
  ['dolls', '#ac4270', '#ffeeb1', 'Куклы', 'ДЛЯ ДЕТЕЙ', 'sun'],
  ...[
    ['#392178', 'ОРИОН'],
    ['#b12032', 'САЛЮТ'],
    ['#08458c', 'КОСМОС'],
    ['#315139', 'ГРОМ'],
  ].map(([bg, title], i) => ['sky' + i, bg, '#fff4a0', title, '', 'spark', true]),
]
const boxes = [['petardBox', petardFront, 8, 338, 496], ['owlBox', owlFront, 360, 661, 496]]
const toys = ['game', 'blocks', 'dolls']
const rocketX = 1040, rocketY = 1536
const places = Object.fromEntries([
  ...labels.map(([id, , , , , , narrow], i) => [id, [(i % 4) * 512 + 2, Math.floor(i / 4) * 128 + 2, (narrow ? 112 : 512) - 4, 124]]),
  ...boxes.map(([id, , x, w, h]) => [id, [x + 1, 1545, w - 2, h - 2]]),
  ['sleeve', [rocketX + 2, rocketY + 2, 380, 412]],
  ['cap', [rocketX + 2, rocketY + 426, 380, 76]],
  ['veneer', [4, 1284, 1016, 248]],
  ...toys.map((id, i) => [id + 'Box', [1032 + 340 * i, 1284, 332, 248]]),
  ['pane', [1432, 1540, 612, 504]],
].map(([id, box]) => [id, box.map(v => v / 2048)]))

function toyBox(g, id) {
  const { rect, disc, text, shape } = tools(g)
  const [, bg, fg, title, caption] = labels.find(([key]) => key === id)
  const red = '#ca4932', gold = '#fab838', blue = '#1a8491', cream = '#fff1ca'
  rect(0, 0, 340, 256, bg)
  rect(8, 8, 324, 240, fg)
  rect(12, 12, 316, 232, bg)
  text(title, 170, 43, 'bold 52px Georgia', fg, 280)
  text(caption, 170, 222, 'bold 23px Arial', fg, 265)
  rect(12, 75, 316, 124, cream)
  if (id === 'game') {
    // A sailboat made of mosaic pegs.
    const pattern = ['......1......', '.....21......', '....2213.....', '...222133....', '..22221333...', '1111111111111', '.11111111111.']
    pattern.forEach((row, j) => [...row].forEach((c, i) => disc(50 + i * 20, 92 + j * 15, 7, ['#ebd1a4', blue, red, gold][Number(c) || 0])))
  } else if (id === 'blocks') {
    for (const [i, letter] of [...'АБВ'].entries()) {
      const x = 53 + 80 * i, y = i === 1 ? 92 : 107
      rect(x + 6, y + 6, 71, 71, '#8b583d')
      rect(x, y, 71, 71, [blue, gold, red][i])
      text(letter, x + 36, y + 39, 'bold 62px Georgia', cream, 59)
    }
  } else {
    for (const side of [-1, 0, 1]) {
      const x = 170 + 83 * side, y = side ? 132 : 119
      shape([blue, red, gold][side + 1], [x, y], [x - 38, 193], [x + 38, 193])
      disc(x, y - 5, 32, '#80412a')
      disc(x, y, 26, '#ffcea2')
      for (const k of [-1, 1]) disc(x + 10 * k, y, 3, '#55221d')
      disc(x, y + 12, 6, red, 3)
      disc(x, 173, 5, cream)
    }
  }
}

// The lip and worktop share one length of walnut veneer. The thin pale
// streaks follow the cut through the grain, even as it bends round a knot.
function counterTop(g) {
  g.save()
  g.translate(0, 1280)
  g.beginPath()
  g.rect(0, 0, 1024, 256)
  g.clip()
  g.fillStyle = '#92573b'
  g.fillRect(0, 0, 1024, 256)
  for (let i = 0; i < 280; i++) {
    g.strokeStyle = i % 3 ? '#ffcb8126' : '#34181346'
    g.lineWidth = 1 + Math.cos(i * 3.8) * .9
    g.beginPath()
    for (let x = 0; x <= 1024; x += 8) {
      const bend = 16 * Math.exp(-(((x - 267) / 80) ** 2 + ((i - 90) / 43) ** 2))
      g.lineTo(x, i - 12 + Math.sin(x * .008 + i * .048) * 4 + Math.sin(i * 7 + x * .034) + bend)
    }
    g.stroke()
  }
  g.restore()
}

// Daylight diffused through the patterned glass, with a soft shadow under
// the blind and a pair of broad reflections from the fluorescent fittings.
function windowPane(g) {
  g.save()
  g.translate(1428, 1536)
  g.beginPath()
  g.rect(0, 0, 620, 512)
  g.clip()
  const sky = g.createLinearGradient(0, 0, 0, 512)
  for (const [at, color] of [[0, '#6a8788'], [.2, '#b5d5da'], [.48, '#e9f3ea'], [.8, '#b0c8bd'], [1, '#819b99']])
    sky.addColorStop(at, color)
  g.fillStyle = sky
  g.fillRect(0, 0, 620, 512)
  for (const x of [130, 355]) {
    const glow = g.createLinearGradient(x, 190, x + 108, 235)
    glow.addColorStop(0, '#ffffff00')
    glow.addColorStop(1, '#ffffff5e')
    g.fillStyle = glow
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x + 190, 0)
    g.lineTo(x - 62, 512)
    g.lineTo(x - 252, 512)
    g.fill()
  }
  const edge = g.createLinearGradient(0, 0, 620, 0)
  edge.addColorStop(0, '#2c4b5591')
  edge.addColorStop(.08, '#2c4b5500')
  edge.addColorStop(.92, '#2c4b5500')
  edge.addColorStop(1, '#2c4b5591')
  g.fillStyle = edge
  g.fillRect(0, 0, 620, 512)
  g.restore()
}

// Artwork shared by the fascia boards, price cards and product wrappers.
export function shopPrint(surface) {
  const map = away(surface, 'shopPrint')(2048, 2048, (g) => {
    let slot = 0
    function print(id, bg, fg, title, sub = '', motif = '', narrow = false) {
      const x = (slot % 4) * 512,
        y = Math.floor(slot++ / 4) * 128
      const w = narrow ? 112 : 512
      g.save()
      g.translate(x, y)
      g.beginPath()
      g.rect(0, 0, w, 128)
      g.clip()
      g.fillStyle = bg
      g.fillRect(0, 0, w, 128)
      if (id === 'checkout' || id === 'weight') {
        g.fillStyle = '#9affbe18'
        for (let i = 0; i < 32; i++) g.fillRect(0, i * 4, w, 1)
        g.fillStyle = fg
        g.shadowColor = fg
        g.shadowBlur = 7
        g.font = 'bold 26px Arial'
        g.fillText(sub, 24, 50)
        g.fillRect(24, 76, 13, 13)
        g.font = 'bold 80px monospace'
        g.textAlign = 'right'
        g.fillText(title, w - 27, 93, 317)
        g.restore()
        return
      }
      const path = (color, px, py, r, points = 0) => {
        g.fillStyle = color
        g.beginPath()
        if (!points) g.arc(px, py, r, 0, Math.PI * 2)
        else
          for (let i = 0; i < points * 2; i++) {
            const a = (i * Math.PI) / points,
              size = r * (i % 2 ? 0.45 : 1)
            g.lineTo(px + Math.sin(a) * size, py - Math.cos(a) * size)
          }
        g.fill()
      }
      if (motif === 'sun') {
        path('#fabb32', 64, 64, 56, 15)
        path('#fff192', 64, 64, 29)
        path('#9d421b', 54, 59, 3)
        path('#9d421b', 74, 59, 3)
        g.beginPath()
        g.arc(64, 64, 13, 0.23, 2.91)
        g.lineWidth = 3
        g.strokeStyle = '#9d421b'
        g.stroke()
      }
      if (motif === 'ice') {
        for (let k = 0; k < 16; k++) path('#ffffff45', k * 38, (k * 73) % 128, 13, 6)
        g.fillStyle = '#ffb855'
        g.beginPath()
        g.moveTo(36, 58)
        g.lineTo(94, 58)
        g.lineTo(65, 120)
        g.fill()
        path('#fff5c9', 65, 48, 31)
        path('#63352d', 66, 32, 21)
        path('#eb5555', 75, 16, 9)
      }
      if (motif === 'spark') {
        for (let i = 0; i < 5; i++) {
          const a = (i * 43) % w,
            b = 20 + ((i * 61) % 106)
          path(i % 2 ? '#ff425a' : '#ffc82f', a, b, 34, 14)
          path('white', a, b, 12, 7)
        }
        path('#fff58a', 56, 47, 50, 18)
        path('#ff582d', 56, 47, 21, 11)
      }
      const sheen = g.createLinearGradient(0, 0, 0, 128)
      sheen.addColorStop(0, '#ffffff35')
      sheen.addColorStop(0.53, '#ffffff00')
      sheen.addColorStop(1, '#230e0829')
      g.fillStyle = sheen
      g.fillRect(0, 0, w, 128)
      g.lineWidth = 2
      g.strokeStyle = fg + '88'
      g.strokeRect(7, 7, w - 14, 114)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = fg
      const offset = !narrow && motif ? 54 : 0
      if (motif === 'spark') {
        g.shadowBlur = 5
        g.shadowColor = '#000'
      }
      g.font = narrow ? 'italic 900 30px Arial' : sub ? 'bold 58px Georgia' : 'bold 69px Arial'
      g.fillText(title, w / 2 + offset, narrow ? 90 : sub ? 48 : 67, w - 2 * offset - (narrow ? 13 : 39))
      if (sub) {
        g.font = 'bold 31px Arial'
        g.fillText(sub, w / 2 + offset, 96, w - 2 * offset - 35)
      }
      g.restore()
    }
    for (const each of labels) print(...each)
    counterTop(g)
    toys.forEach((id, i) => {
      g.save()
      g.translate(1028 + 340 * i, 1280)
      toyBox(g, id)
      g.restore()
    })
    windowPane(g)
    for (const [, draw, x, w, h] of boxes) draw(g, x, 1544, w, h)
    // The rockets share their print with the ones in the player's hands.
    g.save()
    g.translate(rocketX, rocketY)
    rocketPrint(g)
    g.restore()
  })
  return parts => {
    const sign = (id, x, y, d, w, h, nx = 0, nd = -1) => parts.label(map, x, y, d, w, h, nx, nd, places[id])
    sign.top = (l, r, y, near, far) => parts.panel(map, [[l, y, near], [r, y, near], [r, y, far], [l, y, far]], places.veneer)
    sign.wrap = (id, rows) => parts.sheet(map, rows, { uv: places[id], closed: true })
    return sign
  }
}

export function tiledFloor(surface) {
  return away(surface, 'tiledFloor')(1536, 1104, (g, w, h) => {
    g.scale(w / 12, h / 8.65)
    let seed = 32
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    g.fillStyle = '#978978'
    g.fillRect(0, 0, 12, 8.65)
    for (let i = 0; i < 30; i++)
      for (let j = 0; j < 22; j++) {
        const x = i * 0.4,
          y = j * 0.4
        const rim = i === 2 || i === 17 || j === 17 || j === 9
        g.fillStyle = rim ? '#a88b6c' : rand() < 0.52 ? '#e4d6bc' : '#ddcdb5'
        g.fillRect(x, y, 0.394, 0.393)
        g.fillStyle = '#fff6df'
        g.fillRect(x, y, 0.39, 0.006)
        if (!rim && (j + i) % 2) {
          g.save()
          g.translate(x, y)
          g.rotate(Math.PI / 4)
          g.fillStyle = '#76664e'
          g.fillRect(-0.042, -0.042, 0.084, 0.084)
          g.restore()
        }
      }
    for (let i = 0; i < 36000; i++) {
      g.fillStyle = i % 2 ? '#3d211118' : '#fffef330'
      g.fillRect(rand() * 12, rand() * 8.65, 0.02, 0.012)
    }
    for (const [x, d, a, b] of [
      [0, 4.89, 6.04, 0.94],
      [7.26, 4.89, 0.53, 0.94],
      [3.02, 0.34, 2.53, 0.97],
      [0, 1.15, 0.83, 3.6],
      [0, 7.78, 7.82, 0.87],
      [7.79, 3.43, 4.21, 5.22],
      [0, 0, 12, 0],
      [0, 0, 0, 8.65],
      [12, 0, 0, 8.65],
    ]) {
      for (let i = 0; i < 18; i++) {
        const r = 0.0019 * i * i
        g.fillStyle = '#36251c0a'
        g.fillRect(x - r, 8.65 - d - b - r, a + 2 * r, b + 2 * r)
      }
    }
    for (const x of [2.3, 5.5, 9.9]) {
      const light = g.createRadialGradient(x, 5.8, 0, x, 5.8, 2.15)
      light.addColorStop(0, '#fffbea68')
      light.addColorStop(1, '#fffbea00')
      g.fillStyle = light
      g.fillRect(x - 2.2, 3.6, 4.4, 4.5)
    }
  })
}
