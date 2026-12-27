import { away, spare } from './sheet.js'
import { paintStrips, scale, tile } from './tiledPlan.js'

// Artwork for the walls of 4 Novostroyek. Everything is drawn here. The July
// 2020 photograph by 3dfxVoodoo3 shows the arrangement and the kind of paint.
const { PI, sin, cos, min, max, hypot, floor } = Math
const dice = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const brush = c => (x, y, w, h, colour) => {
  c.fillStyle = colour
  c.fillRect(x, y, w, h)
}
const rgb = ([r, g, b], add = 0) => `rgb(${r + add | 0},${g + add | 0},${b + add | 0})`

// Small white glazed mosaic, delivered on sheets two tiles high.
export const mosaicSize = 1.536
export const mosaicPaint = surface => away(surface, 'mosaicPaint')(1024, 1024, (c, w, h) => {
  const random = dice(4121), rect = brush(c), n = 32, s = w / n
  rect(0, 0, w, h, '#b3b4ae')
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i * s, y = j * s, worn = random()
      const tone = worn < 0.008 ? -17 : worn < 0.05 ? -10 : random() * 11 - 6
      rect(x + 1.2, y + 1.4, s - 2.4, s - 2.8 - (j % 2 ? 1.1 : 0), rgb([231, 231, 224], tone))
      rect(x + 1.2, y + 1.4, s - 2.4, 1.5, '#ffffff70')
      rect(x + 1.2, y + 1.4, 1.2, s - 3, '#ffffff48')
      rect(x + 2, y + s - 4.2, s - 4, 1.5, '#5a5c5830')
    }
  for (let i = 0; i < 9000; i++) rect(random() * w, random() * h, 1 + random() * 2, 1, random() < 0.6 ? '#6b685e1c' : '#ffffff26')
})

// Tall brown glazed tiles with pale joints, as beside the walkable entrance.
export const brownSize = [1.048, 1.12]
export const brownPaint = surface => away(surface, 'brownPaint')(512, 512, (c, w, h) => {
  const random = dice(733), rect = brush(c), a = w / 8, b = h / 4
  rect(0, 0, w, h, '#b39f90')
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 8; i++) {
      const x = i * a, y = j * b, tone = random() * 22 - 11
      rect(x + 1.6, y + 1.6, a - 3.2, b - 3.2, rgb([104, 58, 46], tone))
      const shine = c.createLinearGradient(x, y, x + a * 0.4, y + b)
      shine.addColorStop(0, 'rgba(236,201,180,.20)')
      shine.addColorStop(0.4, 'rgba(236,201,180,.04)')
      shine.addColorStop(1, 'rgba(24,10,8,.22)')
      rect(x + 1.6, y + 1.6, a - 3.2, b - 3.2, shine)
    }
  for (let i = 0; i < 3600; i++) rect(random() * w, random() * h, 1 + random() * 2, 1 + random(), random() < 0.6 ? '#2414101e' : '#f0dcca1c')
})

// Pinkish relief blocks at the foot of the building.
export const plinthSize = [1.088, 1.14]
export const plinthPaint = surface => away(surface, 'plinthPaint')(512, 512, (c, w, h) => {
  const random = dice(97), rect = brush(c), s = w / 3
  rect(0, 0, w, h, '#83766a')
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const tone = random() * 16 - 8
      for (const [k, colour] of [[2, [190, 165, 140]], [13, [129, 105, 86]], [17, [221, 199, 175]], [22, [168, 141, 121]], [31, [182, 159, 141]]])
        rect(i * s + k, j * s + k, s - 2 * k, s - 2 * k, rgb(colour, tone))
    }
  for (let i = 0; i < 5200; i++) rect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 2, random() < 0.6 ? '#3f2f2320' : '#fff1de22')
})

// Windows. The night light shines through whatever is darker than a frame,
// so glass, curtains and flowers stay below the frames in brightness.
export const paneSheet = 2048
export const paneCells = {
  sash: Array.from({ length: 8 }, (_, i) => [4 + (i % 4) * 511, 4 + floor(i / 4) * 444, 504, 436]),
  triple: Array.from({ length: 4 }, (_, i) => [4 + i * 511, 892, 504, 354]),
  loggia: Array.from({ length: 4 }, (_, i) => [4 + i * 511, 1254, 504, 336]),
  // Equal lights in the narrow brick bays. The last strip shares a row with the stairs.
  pair: Array.from({ length: 3 }, (_, i) => [1026 + i * 340, 1598, 332, 436]),
  // The last strip under the stair windows fits two short landing lights
  // on Gagarina and the wider three-light opening at Yubileynaya 4.
  landing: [[4, 1948, 236, 96], [248, 1948, 236, 96], [492, 1948, 380, 96]],
  stair: Array.from({ length: 2 }, (_, i) => [4 + i * 511, 1598, 504, 342]),
}
export const panesPaint = surface => away(surface, 'panesPaint')(paneSheet, paneSheet, c => {
  const random = dice(1987), rect = brush(c)
  const white = [236, 237, 233], cream = [226, 221, 205]
  function clip(x, y, w, h, draw) {
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    draw()
    c.restore()
  }
  function room(x, y, w, h, top = '#546879', low = '#232c33') {
    const g = c.createLinearGradient(0, y, 0, y + h)
    g.addColorStop(0, top)
    g.addColorStop(0.45, '#35424c')
    g.addColorStop(1, low)
    rect(x, y, w, h, g)
  }
  const pleats = (l, r, y, h, [red, green, blue], alpha, fold = 15) => {
    for (let x = l; x < r; x++) {
      const k = 0.5 + 0.5 * sin((x - l) * 2 * PI / fold + 1.3 * sin((x - l) * 0.043))
      rect(x, y, 1, h, `rgba(${red * (0.72 + 0.28 * k) | 0},${green * (0.72 + 0.28 * k) | 0},${blue * (0.72 + 0.28 * k) | 0},${alpha * (0.8 + 0.2 * k)})`)
    }
  }
  function pot(x, y, size, tall) {
    for (let i = 0; i < 26; i++) {
      const a = -PI * (0.12 + 0.76 * random()), l = size * (0.5 + tall * random())
      c.strokeStyle = random() < 0.5 ? '#3f5c3a' : '#587548'
      c.lineWidth = 3 + random() * 4
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(x + cos(a) * 4, y - size * 0.6)
      c.quadraticCurveTo(x + cos(a) * l * 0.7, y - size * 0.7 + sin(a) * l, x + cos(a) * l, y - size * 0.6 + sin(a) * l * 0.7)
      c.stroke()
    }
    c.fillStyle = '#8a5a44'
    c.beginPath()
    for (const [u, v] of [[-0.42, -0.72], [0.42, -0.72], [0.3, 0], [-0.3, 0]]) c.lineTo(x + u * size, y + v * size)
    c.fill()
  }
  function bar(x, y, w, h, tone) {
    rect(x, y, w, h, rgb(tone))
    rect(x, y, w, 1.5, rgb(tone, 14))
    rect(x, y, 1.5, h, rgb(tone, 10))
    rect(x, y + h - 2, w, 2, rgb(tone, -44))
    rect(x + w - 2, y, 2, h, rgb(tone, -36))
  }
  // Lights run left to right as fractions. A `vent` has a cross bar.
  function frames(x, y, w, h, lights, tone, { edge = 15, post = 20, sash = 9 } = {}) {
    for (const { a, b, vent, fixed } of lights) {
      const l = x + w * a + (a ? post / 2 : edge), r = x + w * b - (b < 1 ? post / 2 : edge), t = y + edge, d = y + h - edge
      if (!fixed) {
        for (const at of [l, r - sash]) bar(at, t, sash, d - t, tone)
        for (const at of [t, d - sash]) bar(l, at, r - l, sash, tone)
        rect(l + sash, t + sash, r - l - 2 * sash, 2.5, '#171c20b0')
        rect(l + sash, t + sash, 2, d - t - 2 * sash, '#171c2080')
      }
      if (vent) bar(l, y + h * vent, r - l, sash + 2, tone)
      if (b < 1) bar(x + w * b - post / 2, t, post, d - t, tone)
    }
    for (const at of [y, y + h - edge]) bar(x, at, w, edge, tone)
    for (const at of [x, x + w - edge]) bar(at, y, edge, h, tone)
    rect(x, y, w, 7, '#1d232838')
  }
  const glare = (x, y, w, h, u, alpha = 0.08) => {
    c.fillStyle = `rgba(190,214,230,${alpha})`
    c.beginPath()
    for (const [a, b] of [[u, 0], [u + 0.2, 0], [u - 0.12, 1], [u - 0.32, 1]]) c.lineTo(x + a * w, y + b * h)
    c.fill()
  }
  const net = [146, 147, 141]
  const dress = {
    net: (x, y, w, h) => pleats(x, x + w, y, h, net, 0.76),
    drapes: (x, y, w, h, colour) => {
      pleats(x, x + w, y, h, net, 0.6, 12)
      pleats(x, x + w * 0.23, y, h, colour, 0.97, 21)
      pleats(x + w * 0.79, x + w, y, h, colour, 0.97, 21)
    },
    cafe: (x, y, w, h) => {
      pleats(x, x + w, y + h * 0.52, h * 0.48, [139, 128, 113], 0.93, 13)
      rect(x, y + h * 0.515, w, 4, '#7c6a52')
    },
    blind: (x, y, w, h) => {
      for (let v = 0; v < h * 0.62; v += 9) {
        rect(x, y + v, w, 6, '#8e8f89')
        rect(x, y + v + 6, w, 2, '#4c504e')
      }
    },
    flowers: (x, y, w, h) => {
      pleats(x, x + w * 0.42, y, h, net, 0.72)
      pot(x + w * 0.56, y + h, 46, 1.6)
      pot(x + w * 0.76, y + h, 38, 2.4)
      pot(x + w * 0.91, y + h, 42, 1.3)
    },
    bare: (x, y, w, h) => {
      rect(x + w * 0.62, y + h * 0.28, w * 0.25, h * 0.72, '#5b4a3a')
      rect(x + w * 0.735, y + h * 0.28, 3, h * 0.72, '#32281f')
      pleats(x, x + w * 0.12, y, h, net, 0.7)
    },
  }
  const pair = [{ a: 0, b: 0.35, vent: 0.47 }, { a: 0.35, b: 1, fixed: true }]
  const plainPair = [{ a: 0, b: 0.35 }, { a: 0.35, b: 1, fixed: true }]
  const old = [{ a: 0, b: 0.35, vent: 0.27 }, { a: 0.35, b: 1 }]
  const looks = [
    ['net', pair, white], ['drapes', plainPair, white, [128, 92, 52]], ['flowers', pair, white], ['cafe', old, cream],
    ['drapes', pair, white, [104, 121, 96]], ['blind', plainPair, white], ['bare', old, cream], ['net', plainPair, white],
  ]
  looks.forEach(([cloth, lights, tone, colour], i) => {
    const [x, y, w, h] = paneCells.sash[i]
    clip(x, y, w, h, () => {
      room(x, y, w, h)
      dress[cloth](x + 15, y + 15, w - 30, h - 30, colour)
      glare(x, y, w, h, 0.72)
      frames(x, y, w, h, lights, tone)
    })
  })
  const three = [{ a: 0, b: 0.29, vent: 0.46 }, { a: 0.29, b: 0.71, fixed: true }, { a: 0.71, b: 1 }]
  const oldThree = [{ a: 0, b: 0.29, vent: 0.28 }, { a: 0.29, b: 0.71 }, { a: 0.71, b: 1 }]
  ;[['drapes', three, white, [122, 84, 74]], ['net', oldThree, cream], ['flowers', three, white], ['drapes', three, white, [131, 116, 82]]]
    .forEach(([cloth, lights, tone, colour], i) => {
      const [x, y, w, h] = paneCells.triple[i]
      clip(x, y, w, h, () => {
        room(x, y, w, h)
        dress[cloth](x + 13, y + 13, w - 26, h - 26, colour)
        glare(x, y, w, h, 0.66)
        frames(x, y, w, h, lights, tone, { edge: 13, post: 18, sash: 8 })
      })
    })
  // Glazed loggias, with the things people keep there.
  const four = [0, 1, 2, 3].map(i => ({ a: i / 4, b: (i + 1) / 4 }))
  const five = [0, 1, 2, 3, 4].map(i => ({ a: i / 5, b: (i + 1) / 5, fixed: i % 2 === 0 }))
  ;[[white, four, 'washing'], [[218, 202, 168], five, 'shelves'], [white, [{ a: 0, b: 1 / 3 }, { a: 1 / 3, b: 2 / 3, fixed: true }, { a: 2 / 3, b: 1 }], 'net'], [[201, 202, 198], five, 'flowers']]
    .forEach(([tone, lights, inside], i) => {
      const [x, y, w, h] = paneCells.loggia[i]
      clip(x, y, w, h, () => {
        room(x, y, w, h, '#5d6f7c', '#2d3335')
        // The balcony door and window in the wall behind.
        rect(x + w * 0.2, y + h * 0.13, w * 0.17, h, '#8b8e8a')
        rect(x + w * 0.23, y + h * 0.18, w * 0.11, h, '#39454c')
        rect(x + w * 0.4, y + h * 0.13, w * 0.36, h * 0.55, '#8b8e8a')
        rect(x + w * 0.42, y + h * 0.18, w * 0.32, h * 0.45, '#39454c')
        if (inside === 'washing') {
          rect(x, y + h * 0.17, w, 2, '#a9a99f')
          for (const [u, a, b, colour] of [[0.08, 0.1, 0.42, '#7d8f9c'], [0.2, 0.07, 0.26, '#9b5b4f'], [0.46, 0.13, 0.5, '#8f8f86'], [0.62, 0.06, 0.3, '#5d7a62'], [0.83, 0.11, 0.37, '#8a7c58']])
            rect(x + w * u, y + h * 0.17, w * a, h * b, colour)
        } else if (inside === 'shelves') {
          for (const v of [0.35, 0.6, 0.84]) {
            rect(x + w * 0.52, y + h * v, w * 0.45, 5, '#7a5b3c')
            for (let k = 0; k < 9; k++) rect(x + w * (0.53 + k * 0.047), y + h * v - 26 - random() * 16, 17, 44, ['#6f7f5c', '#8a5a40', '#7f8a88', '#8c7a4c'][k % 4])
          }
          for (const v of [0.36, 0.61, 0.85]) rect(x + w * 0.52, y + h * v, w * 0.45, 5, '#7a5b3c')
        } else if (inside === 'net') dress.net(x + 10, y + 10, w - 20, h * 0.7)
        else dress.flowers(x + 10, y + 10, w - 20, h - 20)
        glare(x, y, w, h, 0.6, 0.1)
        frames(x, y, w, h, lights, tone, { edge: 11, post: 13, sash: tone === white ? 7 : 6 })
      })
    })
  // The stairs, painted green to shoulder height, behind a narrow vent and a pane.
  paneCells.stair.forEach(([x, y, w, h], i) => {
    clip(x, y, w, h, () => {
      rect(x, y, w, h, '#8b8d7c')
      rect(x, y + h * (i ? 0.1 : 0.5), w, h, '#6b8878')
      c.fillStyle = '#58605a'
      c.beginPath()
      for (const [u, v] of i ? [[0, 0.9], [1, 0.28], [1, 0.5], [0, 1.1]] : [[0, 0.1], [1, 0.62], [1, 0.84], [0, 0.32]]) c.lineTo(x + u * w, y + v * h)
      c.fill()
      for (let k = 0; k < 11; k++) rect(x + w * (0.03 + k * 0.095), y + h * (i ? 0.56 - k * 0.058 : 0.02 + k * 0.05), 4, h * 0.33, '#353a38')
      const shade = c.createLinearGradient(0, y, 0, y + h)
      shade.addColorStop(0, '#1c252a90')
      shade.addColorStop(0.6, '#1c252a38')
      shade.addColorStop(1, '#1c252a50')
      rect(x, y, w, h, shade)
      glare(x, y, w, h, 0.8)
      frames(x, y, w, h, [{ a: 0, b: 0.32 }, { a: 0.32, b: 1, fixed: true }], cream, { edge: 18, post: 26, sash: 13 })
    })
  })
  paneCells.landing.forEach(([x, y, w, h], i) => {
    clip(x, y, w, h, () => {
      const wide = i === 2
      room(x, y, w, h, '#697981', '#303f44')
      // Catch the opposite handrail through each half-flight. The
      // frosted bottom lights take just a faint band of reflected sky.
      rect(x, y + h * .54, w, h, '#5e797371')
      if (i !== 0) {
        const line = k => y + h * (.84 - k * .067)
        for (let k = 0; k < 13; k++) rect(x + k * w / 12, line(k), 2, h, '#29323393')
        c.fillStyle = '#343b3a'
        c.beginPath()
        for (const [k, d] of [[0, 0], [12, 0], [12, 4], [0, 4]]) c.lineTo(x + k * w / 12, line(k) + d)
        c.fill()
      }
      glare(x, y, w, h, .82, .14)
      const lights = wide ? [{ a: 0, b: .32 }, { a: .32, b: .68, fixed: true }, { a: .68, b: 1 }]
        : i ? [{ a: 0, b: .5, fixed: true }, { a: .5, b: 1 }] : [{ a: 0, b: 1, fixed: true }]
      frames(x, y, w, h, lights, [207, 211, 206], { edge: 6, post: 7, sash: 4 })
    })
  })
  // Gagarina 1–4. These sashes have a central post, including the windows
  // where one half continues down to the balcony as a door.
  paneCells.pair.forEach(([x, y, w, h], i) => {
    clip(x, y, w, h, () => {
      room(x, y, w, h, '#596e89', '#202c40')
      if (!i) dress.drapes(x + 12, y + 12, w - 24, h - 24, [78, 96, 129])
      else if (i === 1) {
        dress.net(x + 12, y + 12, w - 24, h - 24)
        pot(x + .74 * w, y + h - 19, 42, 1.75)
      } else {
        pleats(x + 12, x + w * .45, y + 12, h - 24, [168, 159, 145], .93)
        pleats(x + w * .87, x + w - 12, y + 12, h - 24, [168, 159, 145], .93)
      }
      const glint = c.createLinearGradient(x, y, x + .2 * w, y + h)
      glint.addColorStop(0, '#142033b0')
      glint.addColorStop(.16, '#839ec72e')
      glint.addColorStop(.6, '#8197b509')
      glint.addColorStop(1, '#161c2838')
      rect(x, y, w, h, glint)
      glare(x, y, w, h, .72, .09)
      frames(x, y, w, h, [{ a: 0, b: .5, vent: i === 1 ? .28 : 0 }, { a: .5, b: 1 }], i === 1 ? cream : white,
        { edge: 12, post: 16, sash: 8 })
      // A short lever on the upright, clear of the central meeting rail.
      rect(x + w / 2 + 9, y + h * .5, 6, 28, '#4c5254')
      bar(x + w / 2 + 9, y + h * .5, 5, 26, cream)
    })
  })
}, { willReadFrequently: true })

// Spray paint. Letters are single strokes of the hand in a box one unit high.
const letters = {
  А: [0.66, [[0, 1], [0.16, 0.52], [0.36, 0.01]], [[0.36, 0.01], [0.5, 0.5], [0.64, 1.02]], [[0.1, 0.66], [0.34, 0.62], [0.6, 0.65]]],
  В: [0.6, [[0.06, 1], [0.05, 0.5], [0.07, 0.02]], [[0.02, 0.04], [0.42, 0.02], [0.44, 0.34], [0.1, 0.47]], [[0.1, 0.47], [0.56, 0.5], [0.52, 0.92], [0.03, 0.99]]],
  Д: [0.8, [[0.02, 1.14], [0.04, 0.88]], [[0.02, 0.88], [0.4, 0.86], [0.78, 0.88]], [[0.78, 0.88], [0.78, 1.13]], [[0.16, 0.87], [0.3, 0.4], [0.36, 0.02]], [[0.36, 0.02], [0.54, 0.01]], [[0.54, 0.01], [0.6, 0.45], [0.65, 0.88]]],
  Е: [0.55, [[0.52, 0.03], [0.28, 0.02], [0.05, 0.05]], [[0.05, 0.05], [0.03, 0.5], [0.05, 0.98]], [[0.05, 0.98], [0.3, 1], [0.55, 0.95]], [[0.05, 0.5], [0.42, 0.47]]],
  Ж: [0.98, [[0.02, 0.04], [0.24, 0.42], [0.45, 0.5]], [[0.45, 0.5], [0.2, 0.62], [0, 1]], [[0.48, 0], [0.47, 0.5], [0.49, 1.03]], [[0.94, 0.02], [0.72, 0.42], [0.5, 0.5]], [[0.5, 0.5], [0.76, 0.64], [0.98, 1.02]]],
  З: [0.56, [[0.04, 0.14], [0.26, 0], [0.5, 0.17], [0.42, 0.42], [0.2, 0.47]], [[0.2, 0.47], [0.52, 0.53], [0.53, 0.84], [0.26, 1.01], [0, 0.86]]],
  И: [0.66, [[0.05, 0.01], [0.03, 0.5], [0.05, 1]], [[0.05, 1], [0.34, 0.5], [0.62, 0.01]], [[0.62, 0.01], [0.6, 0.5], [0.63, 1.03]]],
  Й: [0.66, [[0.05, 0.03], [0.03, 0.5], [0.05, 1]], [[0.05, 1], [0.34, 0.5], [0.62, 0.03]], [[0.62, 0.03], [0.6, 0.5], [0.63, 1.03]], [[0.18, -0.2], [0.32, -0.1], [0.48, -0.22]]],
  К: [0.62, [[0.05, 0], [0.04, 0.5], [0.06, 1.02]], [[0.58, 0.01], [0.32, 0.36], [0.07, 0.52]], [[0.07, 0.52], [0.36, 0.66], [0.62, 1.03]]],
  Л: [0.68, [[0, 0.98], [0.14, 0.9], [0.24, 0.4], [0.34, 0.01]], [[0.34, 0.01], [0.5, 0.5], [0.66, 1.03]]],
  Н: [0.62, [[0.05, 0], [0.04, 1]], [[0.58, 0], [0.59, 1.03]], [[0.05, 0.5], [0.58, 0.47]]],
  О: [0.66, [[0.36, 0.01], [0.08, 0.2], [0.05, 0.74], [0.3, 1], [0.58, 0.78], [0.6, 0.24], [0.3, 0.01]]],
  С: [0.58, [[0.55, 0.16], [0.34, 0], [0.08, 0.24], [0.06, 0.74], [0.3, 1.01], [0.57, 0.86]]],
  У: [0.6, [[0.02, 0], [0.14, 0.38], [0.33, 0.52]], [[0.58, 0], [0.42, 0.5], [0.24, 0.96], [0.04, 1.02]]],
  Х: [0.62, [[0.02, 0], [0.32, 0.5], [0.6, 1.02]], [[0.6, 0], [0.3, 0.5], [0, 1.02]]],
  Ц: [0.72, [[0.05, 0], [0.04, 0.95]], [[0.04, 0.95], [0.36, 0.98], [0.7, 0.95]], [[0.54, 0], [0.54, 0.95]], [[0.7, 0.95], [0.7, 1.18]]],
  Ш: [0.86, [[0.05, 0.02], [0.04, 0.97]], [[0.04, 0.97], [0.44, 1], [0.82, 0.97]], [[0.43, 0.02], [0.43, 0.98]], [[0.82, 0], [0.82, 0.97]]],
  Ы: [0.88, [[0.05, 0], [0.05, 0.98]], [[0.05, 0.5], [0.46, 0.54], [0.44, 0.92], [0.06, 0.98]], [[0.8, 0], [0.82, 1.02]]],
  М: [0.8, [[0.03, 1.02], [0.1, 0.02]], [[0.1, 0.02], [0.4, 0.66]], [[0.4, 0.66], [0.7, 0.01]], [[0.7, 0.01], [0.78, 1.03]]],
  Ь: [0.5, [[0.05, 0], [0.05, 0.98]], [[0.05, 0.5], [0.46, 0.54], [0.44, 0.92], [0.06, 0.98]]],
  Я: [0.6, [[0.55, 0.01], [0.54, 1.02]], [[0.55, 0.02], [0.12, 0], [0.08, 0.42], [0.54, 0.5]], [[0.36, 0.5], [0.02, 1.02]]],
  0: [0.56, [[0.3, 0.01], [0.06, 0.24], [0.06, 0.76], [0.28, 1], [0.5, 0.76], [0.5, 0.24], [0.26, 0.01]]],
  2: [0.56, [[0.04, 0.22], [0.26, 0], [0.5, 0.22], [0.3, 0.6], [0.03, 0.98]], [[0.03, 0.98], [0.54, 0.96]]],
  7: [0.52, [[0.02, 0.04], [0.5, 0.02]], [[0.5, 0.02], [0.3, 0.5], [0.2, 1.02]]],
  9: [0.54, [[0.5, 0.3], [0.26, 0.5], [0.05, 0.26], [0.28, 0], [0.5, 0.26], [0.44, 0.7], [0.2, 1.01]]],
  '!': [0.24, [[0.14, 0], [0.1, 0.68]], [[0.09, 0.94], [0.1, 0.99]]],
  '+': [0.5, [[0.24, 0.3], [0.24, 0.76]], [[0.04, 0.53], [0.45, 0.52]]],
  '♥': [0.9, [[0.44, 0.98], [0.1, 0.56], [0.04, 0.2], [0.24, 0.06], [0.44, 0.32]], [[0.44, 0.32], [0.62, 0.05], [0.86, 0.18], [0.78, 0.56], [0.44, 0.98]]],
}

// A line through the points, sampled about every `step`.
export function spline(points, step) {
  const out = []
  const at = i => points[max(0, min(points.length - 1, i))]
  for (let i = 0; i < points.length - 1; i++) {
    const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const n = max(2, Math.ceil(hypot(r[0] - q[0], r[1] - q[1]) / step))
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n, a = t * t, b = a * t
      out.push([0, 1].map(k => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * a + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * b)))
    }
  }
  return out
}

export const marksSheet = [2048, 1024]
export const stains = [[4, 872, 500, 146], [512, 872, 500, 146], [1020, 872, 500, 146]]
// For the ends of 7 and 8 Gagarina: sealant over the joints, rust from the
// edge of the roof, and the address that was stencilled on the wall.
export const sealantCells = [[4, 620, 1516, 80], [4, 704, 1516, 80]]
export const rustCell = [4, 788, 1516, 80]
export const addressCells = { street: [1534, 884, 286, 96], 7: [1838, 878, 60, 132], 8: [1916, 878, 60, 132] }
export const marksPaint = surface => away(surface, 'marksPaint')(...marksSheet, (c, w, h) => {
  const random = dice(60117), rect = brush(c), spread = () => (random() + random() + random()) / 1.5 - 1
  c.lineCap = c.lineJoin = 'round'
  // The faintest film of white keeps the edges of pale paint from going dark
  // when the sheet is made smaller in the distance.
  rect(0, 0, w, h, 'rgba(255,255,255,.004)')
  const trace = points => {
    c.beginPath()
    for (const p of points) c.lineTo(...p)
    c.stroke()
  }
  // The cone of a spray can: even in the middle, feathered at the edge.
  const cones = new Map()
  function cone(colour) {
    if (!cones.has(colour)) {
      // Without this a worker asks the graphics card, and waits until the page has time to answer.
      const sheet = spare(64, 64), g = sheet.getContext('2d', { willReadFrequently: true }), fade = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      const [red, green, blue] = [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16))
      for (const [at, alpha] of [[0, 1], [0.34, 0.92], [0.5, 0.42], [0.7, 0.1], [1, 0]]) fade.addColorStop(at, `rgba(${red},${green},${blue},${alpha})`)
      g.fillStyle = fade
      g.fillRect(0, 0, 64, 64)
      cones.set(colour, sheet)
    }
    return cones.get(colour)
  }
  // A slow drift between -1 and 1, for a hand that is never quite steady.
  function drift(length) {
    const [a, b, p, q] = [0, 0, 0, 0].map(() => random() * 2 * PI)
    return i => 0.6 * sin(i / (31 + 3 * a) + p) + 0.4 * sin(i / (12 + b) + q) * min(1, length / 60)
  }
  // One pass of a can. Puffs of paint build up along the line, thicker where
  // the hand is slow at the ends, with droplets around it and a few runs.
  function spray(points, width, colour, { runs = 0.05, density = 1, mist = 1 } = {}) {
    const tip = cone(colour), n = points.length, sway = drift(n)
    points.forEach(([x, y], i) => {
      const end = max(0, 1 - min(i, n - 1 - i) * 2 / (width * 1.6)), thick = 1 + 0.16 * sway(i) + 0.14 * end, r = width * thick
      c.globalAlpha = min(1, (1 - 0.06 ** (2 / width)) * density ** 2 * (1 - 0.3 * sway(i) + 0.3 * end))
      c.drawImage(tip, x - r, y - r, 2 * r, 2 * r)
    })
    c.strokeStyle = c.fillStyle = colour
    for (let i = 0; i < n * 1.5 * mist; i++) {
      const [x, y] = points[floor(random() * n)], d = width * (0.5 + random() ** 3 * 1.9), a = random() * 2 * PI
      c.globalAlpha = (0.1 + random() * 0.34) * density
      const r = 0.4 + random() ** 4 * 1.7
      c.beginPath()
      c.ellipse(x + cos(a) * d, y + sin(a) * d, r, r, 0, 0, 2 * PI)
      c.fill()
    }
    for (const [x, y] of [points[0], points[n - 1], points[n >> 1]]) if (random() < runs) run(x + spread() * width * 0.25, y, width, density)
    c.globalAlpha = 1
  }
  function run(x, y, width, density = 1) {
    const drop = width * (1.6 + random() ** 2 * 9), lean = spread() * 1.4
    c.globalAlpha = 0.85 * density
    c.lineWidth = max(1.3, width * (0.12 + random() * 0.09))
    trace([[x, y], [x + lean * 0.4, y + drop * 0.6], [x + lean, y + drop]])
    c.beginPath()
    c.ellipse(x + lean, y + drop, c.lineWidth * 0.7, c.lineWidth * 1.05, 0, 0, 2 * PI)
    c.fill()
  }
  // Write from the left of the baseline. Each letter leans and drifts a little.
  // A quick hand never quite leaves the wall between the letters.
  function write(text, x, base, size, width, colour, { lean = 0.08, gap = 0.16, climb = 0, loose = 1, quick = false, ...options } = {}) {
    let last
    for (const letter of text) {
      if (letter === ' ') {
        x += size * 0.42
        last = undefined
        continue
      }
      const [wide, ...strokes] = letters[letter]
      const tall = size * (1 + spread() * 0.1 * loose), broad = size * (1 + spread() * 0.08 * loose)
      const turn = spread() * 0.06 * loose, y = base + spread() * size * 0.05 * loose
      for (const stroke of strokes) {
        const placed = stroke.map(([u, v]) => {
          const a = (u + lean * (1 - v) + spread() * 0.022 * loose) * broad, b = (v - 1 + spread() * 0.022 * loose) * tall
          return [x + a * cos(turn) - b * sin(turn), y + b * cos(turn) + a * sin(turn)]
        })
        if (quick && last) spray(spline([last, [(last[0] + placed[0][0]) / 2 + spread() * size * 0.05, (last[1] + placed[0][1]) / 2 + size * 0.04], placed[0]], 2), width * 0.6, colour, { ...options, density: 0.62, mist: 0.4, runs: 0 })
        spray(spline(placed, 2), width, colour, options)
        last = undefined
      }
      if (quick) {
        const [u, v] = strokes[strokes.length - 1].at(-1)
        last = [x + (u + lean * (1 - v)) * broad, y + (v - 1) * tall]
      }
      x += (wide + gap * (1 + 0.5 * spread())) * size
      base += climb * size
    }
    return x
  }
  // Quick rounded letters, one over another: the outline, then a filling that
  // does not always reach it.
  function throwUp(text, x, base, size, fill, line) {
    for (const letter of text) {
      const [wide, ...strokes] = letters[letter]
      const turn = spread() * 0.16, y = base + spread() * size * 0.05, big = size * (1 + spread() * 0.05)
      const paths = strokes.map(stroke => spline(stroke.map(([u, v]) => {
        const a = (u * 1.02 + spread() * 0.03) * big, b = (v - 1 + spread() * 0.03) * big
        return [x + a * cos(turn) - b * sin(turn), y + b * cos(turn) + a * sin(turn)]
      }), 2))
      const fat = size * 0.3
      const fillPath = (path, radius, colour) => {
        const sway = drift(path.length)
        c.fillStyle = colour
        path.forEach(([a, b], i) => {
          const r = radius(sway(i), i)
          c.beginPath()
          c.ellipse(a, b, r, r, 0, 0, 2 * PI)
          c.fill()
        })
      }
      c.globalAlpha = 0.09
      for (const p of paths) fillPath(p, w => fat / 2 + 9 + 2 * w, line)
      c.globalAlpha = 1
      for (const p of paths) fillPath(p, w => fat / 2 + 6 + 1.6 * w, line)
      for (const p of paths) fillPath(p, w => fat / 2 - 0.5 + 1.8 * w, fill)
      // The filling is hurried. The first coat shows between the passes.
      c.globalCompositeOperation = 'source-atop'
      for (const p of paths) {
        const [first, end] = [p[0], p[p.length - 1]], along = Math.atan2(end[1] - first[1], end[0] - first[0])
        for (let i = 0; i < 9; i++) {
          c.globalAlpha = 0.08 + random() * 0.14
          c.strokeStyle = i % 3 ? '#efc3cd' : '#b4566f'
          c.lineWidth = 3 + random() * 7
          const off = spread() * fat * 0.42, from = floor(random() * p.length * 0.4), to = floor(p.length * (0.6 + random() * 0.4))
          trace(p.slice(from, to).map(([a, b]) => [a - sin(along) * off, b + cos(along) * off]))
        }
      }
      c.globalCompositeOperation = 'source-over'
      const [first] = paths
      spray(first.slice(floor(first.length * 0.12), floor(first.length * 0.4)).map(([a, b]) => [a - fat * 0.27, b - fat * 0.06]), 4, '#fbf3ee', { mist: 0.3, runs: 0 })
      c.strokeStyle = c.fillStyle = line
      const [u, v] = paths.flat().reduce((low, p) => (p[1] > low[1] ? p : low))
      run(u + spread() * fat * 0.3, v + fat * 0.5, 12)
      c.globalAlpha = 1
      x += (wide * 0.94 + 0.1) * size
    }
    return x
  }
  // Somebody has been round with a roller and nearly the right white.
  function rolled(x, y, w, h) {
    c.globalAlpha = 0.86
    for (let v = 0; v < h; v += 3) {
      const l = 5 * sin(v * 0.09) + random() * 7, r = 7 * sin(v * 0.06 + 2) + random() * 8
      rect(x + l, y + v, w - l - r, 3.4, '#d9d3c1')
    }
    c.globalAlpha = 0.2
    for (let i = 0; i < 70; i++) rect(x + 10 + random() * (w - 30), y + random() * h * 0.5, 2 + random() * 12, h * 0.5, random() < 0.5 ? '#c6bfab' : '#e9e5d8')
    c.globalAlpha = 1
  }
  const strip = (id, draw) => {
    const { at: [x, y], width, height } = paintStrips.find(s => s.id === id)
    c.save()
    c.beginPath()
    c.rect(x, y, width * scale, height * scale)
    c.clip()
    c.translate(x, y)
    draw(width * scale, height * scale)
    c.restore()
  }
  const black = '#1d1b20', blue = '#2c4f86', red = '#a8322c', green = '#2f6a4d', violet = '#5b3f74'

  // A tag in one movement, with the usual flourishes around it.
  function tag(text, x, base, size, width, colour, { halo = false, ...options } = {}) {
    const look = { runs: 0.06, ...options }
    const end = write(text, x, base, size, width, colour, { lean: 0.34, gap: -0.02, climb: -0.035, loose: 2, quick: true, ...look })
    const top = base - size * 0.035 * text.length
    spray(spline([[end + size * 0.1, top - size * 0.12], [end - size * 0.2, top + size * 0.2], [x + size * 0.4, base + size * 0.17], [x - size * 0.12, base + size * 0.3], [end * 0.6 + x * 0.4, base + size * 0.17], [end + size * 0.46, top + size * 0.04]], 2), width * 0.84, colour, look)
    spray(spline([[end + size * 0.27, top - size * 0.1], [end + size * 0.47, top + size * 0.04], [end + size * 0.33, top + size * 0.2]], 2), width * 0.84, colour, look)
    for (const u of [0.02, 0.15]) spray(spline([[end + size * (0.16 + u), top - size * 1.2], [end + size * (0.12 + u), top - size * 1.02]], 2), width, colour, look)
    if (halo) spray(spline([[x + size * 0.16, base - size * 1.22], [x + size * 0.36, base - size * 1.13], [x + size * 0.5, base - size * 1.33], [x + size * 0.62, base - size * 1.13], [x + size * 0.84, base - size * 1.26]], 2), width * 0.7, colour, look)
    return end
  }

  strip('end', () => {
    // Older writing that shows on both sides of the rolled patch.
    write('ЗИМА', 1016, 222, 172, 16, blue, { density: 0.7 })
    throwUp('КУЗ', 540, 254, 206, '#d98a9d', black)
    rolled(1080, 40, 448, 214)
    write('ЦОЙ ЖИВ!', 1108, 230, 134, 12, black, { runs: 0.13, climb: -0.024, loose: 1.7, gap: 0.12 })
    tag('КУЗЯ', 62, 232, 150, 7.5, black)
    write('♥', 1916, 150, 58, 6, red, { runs: 0.3 })
    write('С+Л', 1896, 236, 46, 4.5, red, { loose: 1.6 })
  })
  strip('far', () => {
    write('САША', 70, 236, 150, 14, violet, { density: 0.55, loose: 1.6 })
    tag('ДЫМ', 520, 206, 128, 8, green, { density: 0.92 })
    write('ЛЕНА + САША', 1046, 116, 40, 3.4, black, { density: 0.9, mist: 0.3, loose: 1.7 })
    write('2007', 1170, 196, 46, 4, black, { density: 0.85, mist: 0.4, loose: 1.6, climb: 0.04 })
  })
  strip('porch', () => {
    tag('ДЫМ', 36, 124, 78, 5.5, black)
    write('МЫ ЗДЕСЬ', 50, 226, 38, 3.4, red, { density: 0.85, mist: 0.3, loose: 1.7 })
  })
  strip('corner', () => {
    tag('КУЗЯ', 40, 170, 96, 6, violet, { density: 0.92 })
    write('♥', 336, 236, 38, 4, red, { density: 0.85 })
  })

  // Rain has carried dust down from the ends of the sills.
  for (const [x, y, a, b] of stains)
    for (let i = 0; i < 74; i++) {
      const edge = random() < 0.72, u = edge ? (random() < 0.5 ? 12 + random() * 46 : a - 12 - random() * 46) : random() * (a - 20) + 10
      const deep = b * (edge ? 0.3 + random() * 0.65 : 0.12 + random() * 0.3), wide = 2 + random() * (edge ? 9 : 14)
      const g = c.createLinearGradient(0, y, 0, y + deep), alpha = (edge ? 0.085 : 0.04) * (0.5 + random())
      g.addColorStop(0, `rgba(84,72,56,${alpha})`)
      g.addColorStop(0.5, `rgba(84,72,56,${alpha * 0.55})`)
      g.addColorStop(1, 'rgba(84,72,56,0)')
      rect(x + u - wide / 2, y, wide, deep, g)
    }

  // Paint takes badly to the joints between the tiles and flakes off the glaze.
  c.globalCompositeOperation = 'destination-out'
  const cell = tile * scale
  for (const { at: [x, y], width, height } of paintStrips) {
    for (let u = 0; u < width * scale; u += cell) rect(x + u - 1, y, 2, height * scale, 'rgba(0,0,0,.42)')
    for (let v = 0; v < height * scale; v += cell) rect(x, y + v - 1, width * scale, 2, 'rgba(0,0,0,.42)')
  }
  c.globalCompositeOperation = 'source-over'
  const image = c.getImageData(0, 0, w, 860), pixels = image.data
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < 3) continue
    const k = random(), low = (i >> 2) / w % 312 / 312
    pixels[i] *= k < 0.02 + 0.03 * low ? 0.3 : 0.84 + 0.16 * k
  }
  c.putImageData(image, 0, 0)

  // Sealant pressed into a joint with a trowel. The edges wander and break
  // off, and here and there the joint has opened again along the middle.
  for (const [x, y, a, b] of sealantCells) {
    const mid = y + b / 2, edges = [0, 1].map(() => ({ sway: drift(a), step: 0, left: 0 }))
    for (let u = 0; u < a; u += 2) {
      const [t, d] = edges.map(e => {
        if (--e.left < 0) [e.left, e.step] = [2 + random() ** 2 * 34, spread() * 3.4]
        return 25 + 4.5 * e.sway(u * 0.6) + e.step + random() * 1.6
      })
      rect(x + u, mid - t, 2, t + d, rgb([160, 164, 166], spread() * 4))
    }
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 620; i++) {
      const l = 6 + random() ** 2 * 90, u = random() * (a - l)
      rect(x + u, mid + spread() * 30, l, 1 + random() * 3.2, random() < 0.55 ? '#c9cccb38' : '#6f767a30')
    }
    for (let u = random() * 60; u < a - 130; u += 40 + random() * 150) {
      const l = 30 + random() * 90, v = mid + spread() * 4
      for (let k = 0; k < l; k += 3) rect(x + u + k, v + spread() * 1.1, 3.2, 1.4 + random() * 1.3, '#565c60b0')
      rect(x + u, v + 3.4, l, 1.6, '#d8dad870')
    }
    c.globalCompositeOperation = 'source-over'
  }
  {
    const [x, y, a, b] = rustCell
    // Streaks gather in a few places, below the fixings of the roof edge.
    const from = [0.07, 0.16, 0.31, 0.47, 0.68, 0.79, 0.88]
    for (let i = 0; i < 150; i++) {
      const u = 10 + (i % 3 ? from[floor(random() * from.length)] + spread() * 0.035 : random()) * (a - 40)
      const strong = random() ** 3, deep = b * (0.25 + 0.75 * random() ** (1 - 0.7 * strong)), wide = 1.4 + random() * (i % 3 ? 5 : 16)
      const g = c.createLinearGradient(0, y, 0, y + deep), alpha = (i % 3 ? 0.2 + 0.5 * strong : 0.16) * (6 / (4 + wide))
      const tone = random() < 0.6 ? '138,82,34' : '112,78,48'
      g.addColorStop(0, `rgba(${tone},${alpha})`)
      g.addColorStop(0.6, `rgba(${tone},${alpha * 0.7})`)
      g.addColorStop(1, `rgba(${tone},0)`)
      rect(x + u, y, wide, deep, g)
    }
  }
  {
    // Tall narrow stencil letters, painted once and never touched up.
    const forms = {
      Г: [[[0, 1], [0, 0], [1, 0]]],
      А: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0, 0.58], [1, 0.58]]],
      Р: [[[0, 1], [0, 0], [1, 0], [1, 0.56], [0, 0.56]]],
      И: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.92], [1, 0.08]]],
      Н: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
      7: [[[0, 0], [1, 0], [0.42, 1]]],
      8: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], [[0, 0.47], [1, 0.47]]],
    }
    c.strokeStyle = '#2b2a2d'
    c.lineCap = 'butt'
    c.lineJoin = 'miter'
    const put = (letter, x, y, w, h, line) => {
      c.lineWidth = line
      c.globalAlpha = 0.86
      for (const stroke of forms[letter]) trace(stroke.map(([u, v]) => [x + u * w, y + v * h]))
      c.globalAlpha = 1
    }
    const [x, y] = addressCells.street
    ;[...'ГАГАРИНА'].forEach((letter, i) => put(letter, x + 6 + i * 35.5, y + 6, 22, 84, 7.6))
    for (const n of [7, 8]) put(n, addressCells[n][0] + 10, addressCells[n][1] + 8, 38, 114, 10)
    c.globalCompositeOperation = 'destination-out'
    for (const [x, y, a, b] of Object.values(addressCells)) {
      for (let u = 0; u < a; u += cell) rect(x + u, y, 1.8, b, 'rgba(0,0,0,.5)')
      for (let v = 0; v < b; v += cell) rect(x, y + v, a, 1.8, 'rgba(0,0,0,.5)')
      for (let i = 0; i < 260; i++) rect(x + random() * a, y + random() * b, 1 + random() * 3, 1 + random() * 2, 'rgba(0,0,0,.4)')
    }
    c.globalCompositeOperation = 'source-over'
  }
}, { willReadFrequently: true })
