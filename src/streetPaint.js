import { away, awayWith, foretell, retell } from './sheet.js'

// Pictures for the walls, signs and fences of the town, painted by the workers while
// the page builds what they belong to.
const { sin, cos, PI } = Math

// A six metre bay has five insulated panels. The pressed folds are too
// fine for individual boxes at street distance. Bake them into a mipmapped
// surface so the flutes, fasteners and drip marks fade with distance.
export function steelSheets(surface) {
  return away(surface, 'steelSheets')(1024, 1040, (c, w, h) => {
    let state = 197684472
    const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
    for (let i = 0; i < 65; i++) {
      const y = i * 16
      const fold = c.createLinearGradient(0, y, 0, y + 16)
      fold.addColorStop(0, '#d4d3d1')
      fold.addColorStop(0.12, '#e1e2df')
      fold.addColorStop(0.25, '#f2f2f1')
      fold.addColorStop(0.72, '#f6f5f4')
      fold.addColorStop(0.9, '#ffffff')
      fold.addColorStop(1, '#ededec')
      c.fillStyle = fold
      c.fillRect(0, y, w, 16)
    }
    for (let i = 0; i < 5; i++) {
      const y = i * 208
      const seam = c.createLinearGradient(0, y, 0, y + 208)
      seam.addColorStop(0, '#2626298c')
      seam.addColorStop(0.018, '#52514e40')
      seam.addColorStop(0.17, '#55545407')
      seam.addColorStop(0.71, '#55545400')
      seam.addColorStop(1, i === 4 ? '#62493568' : '#4d47431a')
      c.fillStyle = seam
      c.fillRect(0, y, w, 208)
      for (const x of [19, 510, 1005])
        for (const v of [16, 192]) {
          c.fillStyle = '#514e47a8'
          c.fillRect(x - 2, y + v - 2, 4, 4)
          c.fillStyle = '#ffffffdb'
          c.fillRect(x - 1, y + v - 2, 2, 2)
        }
    }
    for (let i = 0; i < 480; i++) {
      const x = random() * w,
        y = Math.floor(random() * 5) * 208,
        bottom = y + 18 + random() * 316
      const drip = c.createLinearGradient(x, y, x, bottom)
      drip.addColorStop(0, '#4c433b0b')
      drip.addColorStop(1, '#645c5500')
      c.fillStyle = drip
      c.fillRect(x, y, 1 + 11 * random(), bottom - y)
    }
    c.fillStyle = '#5a453732'
    for (let i = 0; i < 3600; i++)
      c.fillRect(random() * w, h - 93 * random() ** 3, 0.7 + 4 * random(), 0.7 + 2 * random())
  })
}

// May 2019 frontage. The 2013 photo gives an unobstructed view of
// the parking cut-in and the drop from the entrance to the loading doors.
export function marketSigns(surface) {
  return away(surface, 'marketSigns')(2048, 1024, (c, w, h) => {
    const badge = (x, y, r) => {
      c.save()
      c.translate(x, y)
      c.scale(r / 100, r / 100)
      c.fillStyle = '#faf9f1'
      c.beginPath()
      c.arc(0, 0, 99, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#b21320'
      c.beginPath()
      c.arc(0, 0, 86, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = 'white'
      c.beginPath()
      c.moveTo(-50, -73)
      c.lineTo(57, -73)
      c.lineTo(42, -46)
      c.lineTo(-24, -46)
      c.lineTo(-30, -18)
      c.bezierCurveTo(42, -43, 89, 34, 3, 75)
      c.bezierCurveTo(-16, 84, -39, 86, -57, 81)
      c.lineTo(-48, 64)
      c.bezierCurveTo(43, 54, 21, -12, -36, 6)
      c.lineTo(-62, 16)
      c.closePath()
      c.fill()
      c.beginPath()
      c.moveTo(-43, -72)
      c.quadraticCurveTo(12, -116, 92, -79)
      c.quadraticCurveTo(21, -7, -43, -72)
      c.fill()
      c.fillStyle = '#479b31'
      c.beginPath()
      c.moveTo(-26, -73)
      c.quadraticCurveTo(22, -101, 79, -80)
      c.quadraticCurveTo(31, -24, -26, -73)
      c.fill()
      c.restore()
    }
    badge(251, 252, 238)
    c.fillStyle = '#fff8ef'
    c.font = 'italic 900 253px Arial'
    c.textAlign = 'left'
    c.fillText('Пятёрочка', 542, 344, 1468)
    c.font = 'bold 61px Arial'
    c.fillText('У Н И В Е Р С А М', 1439, 151, 571)
    c.fillStyle = '#bd1325'
    c.fillRect(16, 541, 332, 412)
    c.textAlign = 'center'
    c.fillStyle = 'white'
    c.font = 'bold 32px Arial'
    c.fillText('ЕЖЕДНЕВНО', 182, 625)
    c.font = 'bold 88px Arial'
    c.fillText('8 – 22', 182, 742)
    c.font = 'bold 24px Arial'
    c.fillText('ДОБРО ПОЖАЛОВАТЬ', 182, 841, 291)
    c.fillRect(63, 789, 238, 3)
    c.font = 'bold 41px Arial'
    c.fillText('ВХОД', 182, 919)
    // Reflections of the treeline across the road and the coloured
    // circular stickers on the high glazing.
    const blend = c.createLinearGradient(0, 520, 0, 1024)
    blend.addColorStop(0, '#758587')
    blend.addColorStop(0.6, '#45524e')
    blend.addColorStop(1, '#222c28')
    c.fillStyle = blend
    c.fillRect(512, 520, 1536, 504)
    for (let j = 0; j < 126; j++) {
      const a = 518 + 12 * j,
        t = 682 + sin(j * 1.38) * 45 + cos(j * 0.176) * 62
      c.fillStyle = j % 3 ? '#24352965' : '#22372781'
      c.beginPath()
      c.moveTo(a, t)
      c.lineTo(a + 61, 1024)
      c.lineTo(Math.max(512, a - 55), 1024)
      c.fill()
    }
    for (let j = 0; j < 4; j++) {
      c.fillStyle = '#f1edc253'
      c.fillRect(521 + j * 403, 579, 243, 9)
      c.fillStyle = '#e1e8ff12'
      c.fillRect(601 + j * 397, 521, 18, 500)
    }
    const ink = ['#ae3129', '#cf6033', '#70a141', '#d6c167', '#9c2536', '#4f8c49']
    for (let j = 0; j < 28; j++)
      for (let k = 0; k < 5; k++) {
        if (k > 2 && sin(3.62 * j + 2.39 * k) < 0.12) continue
        c.fillStyle = ink[(j * 5 + k * 7 + Math.floor(j / 4)) % ink.length]
        c.beginPath()
        c.arc(542 + j * 54, 985 - k * 56, 15 + 6 * cos(k + j), 0, PI * 2)
        c.fill()
      }
  })
}

// The 2013 panorama gives the clearest view of the low brick wing.
// Only fragments of the blue paint remain readable behind the trees.
export function barSigns(surface) {
  return away(surface, 'barSigns')(1536, 512, (c) => {
    c.textAlign = 'center'
    c.font = 'bold 173px Arial'
    c.fillStyle = '#90b6c6'
    for (const [i, letter] of Array.from('НАДЕЖДА').entries()) c.fillText(letter, 102 + i * 204, 167)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 4800; i++) {
      const x = 760 * (1 + sin(1.4051 * i)),
        y = 100 + 100 * cos(3.218 * i)
      c.globalAlpha = 0.28 + (x < 410 || (x > 603 && x < 1020) ? 0.69 : 0.22)
      c.fillRect(x, y, 1 + (i % 13), 2 + (i % 11))
    }
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    c.font = 'italic bold 219px Georgia'
    c.lineJoin = 'round'
    c.strokeStyle = '#553036'
    c.lineWidth = 27
    c.strokeText('БАР', 768, 437)
    c.strokeStyle = '#f8ede2'
    c.lineWidth = 17
    c.strokeText('БАР', 768, 437)
    c.fillStyle = '#c1525b'
    c.fillText('БАР', 768, 437)
  })
}

// One shared strip of worn paint, rust below the ribs, and faded stencils.
// The numbers are representative. The photo does not resolve individual IDs.
export function wagonPaint(surface) {
  return away(surface, 'wagonPaint')(1536, 256, (g, width, height) => {
    let state = 41635
    const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
    const wash = g.createLinearGradient(0, 0, 0, height)
    for (const [v, tone] of [[0, '#776653'], [0.06, '#c3b9a7'], [0.24, '#eae5d9'], [0.74, '#dfdcce'], [1, '#776250']])
      wash.addColorStop(v, tone)
    g.fillStyle = wash
    g.fillRect(0, 0, width, height)
    for (let i = 0; i < 9100; i++) {
      g.fillStyle = i % 3 ? '#24170812' : '#f6f3ce17'
      g.fillRect(rand() * width, rand() * height, rand() * 6, rand() * 8)
    }
    for (let n = 0; n <= 10; n++) {
      const x = n * width / 10
      for (let i = 0; i < 90; i++) {
        g.fillStyle = '#4824100d'
        g.fillRect(x + (rand() - 0.5) * 42, rand() * 80, 1 + 7 * rand(), 220 * rand())
      }
    }
  })
}

// Exterior enamel, welded edges and a stencilled warning on the moving leaf.
export function doorPaint(surface) {
  return away(surface, 'doorPaint')(512, 832, c => {
    const wash = c.createLinearGradient(0, 0, 0, 832)
    for (const [stop, colour] of [[0, '#405451'], [0.13, '#65817b'], [0.75, '#58766f'], [1, '#3b4841']])
      wash.addColorStop(stop, colour)
    c.fillStyle = wash
    c.fillRect(0, 0, 512, 832)
    let seed = 402
    const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    for (let i = 0; i < 15500; i++) {
      c.fillStyle = random() < 0.5 ? '#d3dfcb12' : '#17201c18'
      c.fillRect(random() * 512, random() * 832, 0.6 + random() * 2, 1 + random() * 3)
    }
    for (let i = 0; i < 460; i++) {
      c.fillStyle = i % 3 ? '#4a291621' : '#af72493d'
      c.fillRect(random() * 512, 830 - 95 * random() ** 4, 1 + random() * 6, -36 * random() ** 4)
    }
    c.lineWidth = 4
    c.strokeStyle = '#223e39'
    c.strokeRect(12, 12, 488, 808)
    c.strokeStyle = '#859992'
    c.strokeRect(15, 15, 482, 802)
    c.fillStyle = '#2e4843'
    c.fillRect(152, 181, 212, 178)
    c.fillStyle = '#ede8d6'
    c.fillRect(150, 177, 212, 176)
    c.strokeStyle = '#a03023'
    c.strokeRect(155, 182, 202, 166)
    c.fillStyle = '#f3c327'
    c.strokeStyle = '#231f17'
    c.lineJoin = 'round'
    c.lineWidth = 6
    c.beginPath()
    c.moveTo(256, 191)
    c.lineTo(310, 280)
    c.lineTo(202, 280)
    c.closePath()
    c.fill()
    c.stroke()
    c.fillStyle = '#191811'
    c.fill(new Path2D('M267 207 L239 250 L256 245 L246 273 L276 232 L257 237 Z'))
    c.textAlign = 'center'
    c.fillStyle = '#aa2418'
    c.font = 'bold 31px Arial'
    c.fillText('СТОЙ!', 256, 312)
    c.font = 'bold 21px Arial'
    c.fillText('НАПРЯЖЕНИЕ', 256, 337)
    for (const x of [164, 348]) for (const y of [191, 339]) {
      c.fillStyle = '#615f53'
      c.fillRect(x - 3, y - 3, 6, 6)
    }
  })
}

// The lines of the rink, and the tracks of skates.
function ice(g, w, h, random) {
  g.fillStyle = '#bfced6'
  g.fillRect(0, 0, w, h)
  g.translate(w / 2, h / 2)
  g.scale(32, 32)
  const line = (a, b, r, color) => {
    g.beginPath()
    g.moveTo(...a)
    g.lineTo(...b)
    g.lineWidth = r
    g.strokeStyle = color
    g.stroke()
  }
  const circle = (x, y, r, color) => {
    g.beginPath()
    g.arc(x, y, r, 0, 2 * Math.PI)
    g.lineWidth = 0.095
    g.strokeStyle = color
    g.stroke()
  }
  const red = '#9e40459b',
    blue = '#466e9fba'
  for (const i of [-1, 1]) {
    line([i * 20, -14], [i * 20, 14], 0.094, red)
    line([i * 7.5, -15], [i * 7.5, 15], 0.253, blue)
    for (const j of [-1, 1]) {
      circle(i * 14, j * 7.2, 3.8, red)
      circle(i * 14, j * 7.2, 0.23, red)
    }
  }
  line([0, -15], [0, 15], 0.225, red)
  circle(0, 0, 4, blue)
  circle(0, 0, 0.34, blue)
  for (let i = 0; i < 4300; i++) {
    const x = random() * 48 - 24,
      y = random() * 30 - 15,
      t = random() * 6.28
    g.beginPath()
    g.arc(x, y, 1.1 + random() * 8, t, t + 0.19 + random() * 0.88)
    g.lineWidth = 0.009 + random() * 0.038
    g.strokeStyle = i % 5 ? '#ffffff50' : '#667e9350'
    g.stroke()
  }
}
export const iceTexture = (surface, numbers) =>
  away(surface, 'iceTexture', numbers)(1536, 960, (g, w, h) => ice(g, w, h, retell(numbers)))
export const iceNumbers = random => foretell(ice, 1536, 960, random)

// Damp and rust on the lower half of the boards.
function boards(g, w, h, random, concrete) {
  g.fillStyle = '#faf9f7'
  g.fillRect(0, 0, w, h)
  g.globalAlpha = 0.27
  g.globalCompositeOperation = 'multiply'
  g.drawImage(concrete, 0, 0, w, h)
  for (let i = 0; i < 1210; i++) {
    g.fillStyle = i % 3 ? '#71503164' : '#221b1455'
    g.fillRect(random() * w, h * (0.5 + 0.5 * random() ** 2), 0.7 + random() ** 3 * 16, random() * 2 + 0.4)
  }
}
export const rinkBoards = (surface, assets, numbers) =>
  awayWith(surface, 'rinkBoards', assets, ['concrete_moss'], numbers)(768, 512, (g, w, h) => boards(g, w, h, retell(numbers), assets.concrete_moss.image))
export const boardNumbers = random => foretell(boards, 768, 512, random)

// Thin, horizontal lenticels and peeling bark over a darker fissured
// base. Sample a full circumference on each trunk to avoid aligned bands.
export function birchBark(surface, assets, seed) {
  return awayWith(surface, 'birchBark', assets, ['concrete_moss'], seed)(384, 1536, (c, w, h) => {
    let state = seed
    const rand = () => (state = (state * 1664525 + 1013904223) >>> 0) / 4294967296, texture = assets.concrete_moss.image
    const gradient = c.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, '#b9afa0')
    gradient.addColorStop(0.71, '#ede8d8')
    gradient.addColorStop(0.92, '#aaa48f')
    gradient.addColorStop(1, '#615a4d')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    c.globalAlpha = 0.32
    c.globalCompositeOperation = 'multiply'
    for (let i = 0; i < 4; i++) c.drawImage(texture, 0, i * 384, 384, 384)
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
    for (let j = 0; j < 2100; j++) {
      const x = w * rand(),
        y = h * rand(),
        l = 1 + rand() ** 3 * 41
      c.fillStyle = j % 2 ? '#4a453e70' : '#f8f5e686'
      c.fillRect(x, y, l, 1 + rand() * 2.3)
      if (j % 13 === 0) {
        c.strokeStyle = '#493f36bc'
        c.lineWidth = 1 + rand() * 5
        c.beginPath()
        c.moveTo(x - 7, y - 5)
        c.lineTo(x, y - 2)
        c.lineTo(x + l * 0.75, y)
        c.lineTo(x + l + 10, y - 3)
        c.stroke()
      }
    }
    for (let i = 0; i < 308; i++) {
      let x = w * rand(),
        y = h - 450 * rand() ** 3
      c.fillStyle = i % 3 ? '#372f2993' : '#8f847570'
      for (let k = 0; k < 21; k++) {
        c.fillRect(x, y, 2 + rand() * 6, 5 + rand() * 8)
        x += rand() * 7 - 3.5
        y += 4
      }
    }
  })
}

function grain(c, w, h, n, rand, alpha = 0.08) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = rand() < 0.5 ? 'rgba(20,14,9,' + alpha + ')' : 'rgba(250,249,248,' + alpha + ')'
    c.fillRect(rand() * w, rand() * h, rand() * 2 + 1, rand() * 2 + 1)
  }
}

// Courses of brick with rows of windows, for the houses that no photograph shows.
function fronts(c, w, h, rand, concrete) {
  const pick = list => list[Math.floor(rand() * list.length)]
  c.fillStyle = '#fff9eb'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 128; i++) {
    for (let j = 0; j < 48; j++) {
      c.fillStyle = 'rgba(97,77,47,' + rand() * 0.12 + ')'
      c.fillRect(16 * j - 8 * (i % 2), 6 * i, 15, 5)
    }
  }
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) {
      const x = i * 128,
        y = j * 128
      c.fillStyle = '#dccfbf'
      c.fillRect(x, y, 128, 2)
      c.fillStyle = '#9a9080'
      c.fillRect(x + 30, y + 26, 72, 74)
      c.fillStyle = '#fffcf2'
      c.fillRect(x + 32, y + 28, 68, 71)
      c.fillStyle = pick(['#485963', '#566673', '#344652', '#374249', '#6b858e'])
      c.fillRect(x + 35, y + 31, 62, 63)
      c.fillStyle = '#283844'
      c.fillRect(x + 35, y + 31, 62, 8)
      if (rand() < 0.5) {
        c.fillStyle = 'rgba(240,222,198,.45)'
        c.fillRect(x + 36, y + 35, 12 + rand() * 22, 57)
      }
      c.fillStyle = '#eeeade'
      c.fillRect(x + 64, y + 31, 4, 64)
      c.fillRect(x + 35, y + 47, 61, 3)
      c.fillStyle = '#706a61'
      c.fillRect(x + 29, y + 98, 75, 5)
      if (i === 2 || i === 5) {
        c.fillStyle = '#55504a65'
        c.fillRect(x + 14, y + 114, 100, 14)
        c.fillStyle = pick(['#d0dfde', '#b7b1a5', '#ccd7d1', '#89a49f', '#cbc3ba'])
        c.fillRect(x + 18, y + 77, 95, 37)
        c.fillStyle = '#685f57'
        c.fillRect(x + 18, y + 77, 95, 3)
        c.fillStyle = '#f6eee0'
        c.fillRect(x + 18, y + 110, 96, 4)
        for (let p = 0; p < 6; p++) c.fillRect(x + 18 + p * 15, y + 80, 1, 30)
      }
    }
  c.globalCompositeOperation = 'multiply'
  c.globalAlpha = 0.25
  c.drawImage(concrete, 0, 0, w, h)
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
  grain(c, w, h, 65000, rand)
}
export const houseFronts = (surface, assets, numbers) =>
  awayWith(surface, 'houseFronts', assets, ['concrete_wall_004'], numbers)(768, 768, (c, w, h) => fronts(c, w, h, retell(numbers), assets.concrete_wall_004.image))
export const frontNumbers = rand => foretell(fronts, 768, 768, rand)

// Fine sand for the edges of the roads.
function grains(c, w, h, rand) {
  c.fillStyle = '#fcfbf8'
  c.fillRect(0, 0, w, h)
  grain(c, w, h, 20000, rand, 0.12)
}
export const vergeSand = (surface, numbers) => away(surface, 'vergeSand', numbers)(256, 256, (c, w, h) => grains(c, w, h, retell(numbers)))
export const sandNumbers = rand => foretell(grains, 256, 256, rand)
