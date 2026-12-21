import * as T from 'three'
import { depot } from './plazas.js'
import { hallPoster, paperAspect, railSheet } from './railDiagram.js'
import { shopkeeper } from './sunStock.js'
import { batch } from './shopBatch.js'
import { entry, hallLevel, ticketAngle, chairRows, chairPitch, booths } from './ticketPlan.js'

const oak = 0x9f633d,
  dark = 0x5b3728,
  honey = 0xc68a54,
  cream = 0xffefd2
const jade = 0x427773,
  ink = 0x263548,
  steel = 0x959d9d,
  brass = 0xd4b274

// Local x runs right along the platform wall. In the shop batch positive
// depth runs away from the entrance. The waiting room layout is inferred.
function group(parent, x, y, d, turn = 0) {
  const g = new T.Group()
  g.position.set(x, y, -d)
  g.rotation.y = -turn
  parent.add(g)
  return g
}

function entrance(root) {
  const hinge = group(root, entry.x + entry.width / 2, 0, -entry.w)
  const parts = batch(hinge)
  const { box, cylinder } = parts
  const w = entry.width - 0.014,
    h = entry.height - 0.044
  box(-w / 2, entry.height / 2, 0, w, h, 0.058, dark)
  for (const side of [-1, 1]) {
    for (const [y, height] of [
      [0.542, 0.72],
      [1.57, 0.89],
    ]) {
      box(-w / 2, y, side * 0.034, w - 0.274, height, 0.016, 0x985437)
      box(-w / 2, y, side * 0.045, w - 0.326, height - 0.06, 0.012, dark)
      box(-w / 2, y, side * 0.053, w - 0.385, height - 0.122, 0.01, 0x80412d)
    }
    box(-w / 2, 0.102, side * 0.035, w - 0.025, 0.126, 0.012, 0x8e8067)
    box(-w + 0.078, 1.04, side * 0.035, 0.067, 0.386, 0.022, 0x805730)
    for (const y of [0.903, 1.182]) box(-w + 0.078, y, side * 0.084, 0.032, 0.027, 0.098, brass)
    cylinder(-w + 0.078, 1.043, side * 0.129, 0.017, 0.307, brass)
  }
  for (const y of [0.27, 1.08, 1.91]) cylinder(-0.006, y, 0, 0.028, 0.144, 0x564435)
  parts.finish()
  return hinge
}

function graphics(surface, parts) {
  // The departure board is illustrative scenery, not a live timetable.
  const map = surface(2048, 1536, (c) => {
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const text = (msg, x, y, font, color, align = 'center') => {
      c.font = font
      c.textAlign = align
      c.fillStyle = color
      c.fillText(msg, x, y)
    }
    const white = '#fff7de',
      navy = '#163951',
      red = '#b33632'
    rect(0, 0, 2048, 1536, white)
    for (let i = 0; i < 2; i++) {
      const x = 832 * i
      rect(x, 0, 832, 192, red)
      rect(x + 5, 5, 822, 182, white)
      rect(x + 9, 9, 814, 174, red)
      text('КАССА  ' + (i + 1), x + 416, 134, 'bold 108px Arial', white)
    }
    rect(1664, 0, 384, 192, '#197954')
    text('ВЫХОД', 1856, 127, 'bold 82px Arial', white)
    rect(0, 200, 1240, 830, navy)
    text('ОТПРАВЛЕНИЕ', 45, 287, 'bold 63px Arial', white, 'left')
    text('КУЗНЕЧНОЕ', 1192, 282, 'bold 37px Arial', '#a8cbd2', 'right')
    rect(30, 326, 1180, 4, '#d99f54')
    const routes = [
      'Санкт-Петербург',
      'Сортавала',
      'Приозерск',
      'Санкт-Петербург',
      'Хийтола',
      'Санкт-Петербург',
      'Приозерск',
      'Санкт-Петербург',
    ]
    const times = ['05:32', '07:16', '08:43', '10:27', '13:08', '15:34', '17:42', '19:21']
    for (let i = 0; i < routes.length; i++) {
      const y = 411 + i * 78
      rect(29, y - 57, 1182, 73, i % 2 ? '#203f54' : '#112f43')
      text(times[i], 154, y, 'bold 47px monospace', '#ffd478')
      text(routes[i], 305, y, '42px Arial', white, 'left')
      text('путь   ' + ((i % 3) + 1), 1164, y, '34px Arial', '#afcfdd', 'right')
    }
    // Printed enamel clock.
    c.save()
    c.translate(1510, 464)
    for (let i = 0; i < 60; i++) {
      rect(-2, -241, 4, i % 5 ? 9 : 23, navy)
      c.rotate(Math.PI / 30)
    }
    for (let i = 1; i <= 12; i++)
      text(i, 193 * Math.sin((i * Math.PI) / 6), 18 - 193 * Math.cos((i * Math.PI) / 6), 'bold 52px Arial', navy)
    for (const [a, length, width, color] of [
      [-0.96, 121, 16, navy],
      [1.05, 173, 10, navy],
      [2.94, 196, 5, red],
    ]) {
      c.save()
      c.rotate(a)
      rect(-width / 2, -length, width, length + 27, color)
      c.restore()
    }
    c.restore()
    rect(1780, 220, 268, 112, navy)
    text('СЛУЖЕБНОЕ', 1914, 266, 'bold 32px Arial', white)
    text('ПОМЕЩЕНИЕ', 1914, 306, 'bold 32px Arial', white)
    // Lake and pines travel print.
    const blue = '#89b5bd'
    rect(1250, 746, 788, 780, blue)
    c.fillStyle = '#ffde8b'
    c.beginPath()
    c.arc(1725, 1036, 136, 0, Math.PI * 2)
    c.fill()
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ['#60878b', '#446166', '#254653'][i]
      c.beginPath()
      c.moveTo(1250, 1220)
      for (let j = 0; j <= 197; j++)
        c.lineTo(1250 + j * 4, 1120 + i * 29 + 28 * Math.sin(j / 27 + i) + 6 * Math.cos(j * 3.88))
      c.lineTo(2038, 1220)
      c.fill()
    }
    rect(1250, 1220, 788, 200, '#39778b')
    for (let j = 0; j < 13; j++)
      rect(1637 + j * 5 + 35 * Math.cos(j * 5), 1225 + j * 13, 182 - j * 8, 6, '#f3ca84')
    for (const [x, h] of [
      [1270, 405],
      [1350, 486],
      [1450, 320],
      [1940, 258],
      [2010, 385],
    ]) {
      rect(x - 6, 1420 - h, 13, h, navy)
      for (let i = 0; i < 6; i++) {
        const y = 1420 - h + i * 0.104 * h,
          span = (0.069 + i * 0.033) * h
        c.fillStyle = navy
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x - span, y + h * 0.34)
        c.lineTo(x + span, y + h * 0.34)
        c.fill()
      }
    }
    rect(1250, 1400, 788, 126, navy)
    text('КУЗНЕЧНОЕ', 1644, 1490, 'bold 78px Arial', white)
    rect(0, 1040, 1238, 124, navy)
    text('ПАССАЖИРАМ', 619, 1126, 'bold 73px Arial', white)
    for (const [i, title] of ['БИЛЕТЫ', 'ЛЬГОТЫ', 'БАГАЖ'].entries()) {
      text(title, i * 400 + 213, 1236, 'bold 39px Arial', red)
      for (let j = 0; j < 10; j++) rect(i * 400 + 52, 1260 + j * 24, 286 + 39 * Math.cos(j * 1.3), 7, '#495967')
    }
  })
  return (x, y, d, w, h, uv, nx = 0, nd = -1) =>
    parts.label(
      map,
      x,
      y,
      d,
      w,
      h,
      nx,
      nd,
      uv.map((n, i) => n / (i % 2 ? 1536 : 2048)),
    )
}

function terrazzo(surface) {
  return surface(1536, 1152, (g, W, H) => {
    let seed = 17
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    g.fillStyle = '#91877a'
    g.fillRect(0, 0, W, H)
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 18; j++) {
        const border = i === 1 || i === 22 || j === 1 || j === 16
        g.fillStyle = border ? '#885d4b' : (i + j) % 2 ? '#d6c7ae' : '#c4b7a1'
        g.fillRect(i * 64 + 1, j * 64 + 1, 62.5, 62.5)
        if (!border && i > 1 && j > 1 && i < 22 && j < 16 && i % 2 === 0 && j % 2 === 0) {
          g.save()
          g.translate(i * 64, j * 64)
          g.rotate(Math.PI / 4)
          g.fillStyle = '#694535'
          g.fillRect(-8, -8, 16, 16)
          g.restore()
        }
      }
    for (let i = 0; i < 120000; i++) {
      g.fillStyle = i % 2 ? '#583b3035' : '#fff5dc61'
      g.fillRect(random() * W, random() * H, random() * 3 + 1, random() * 3 + 1)
    }
    g.save()
    g.filter = 'blur(30px)'
    g.fillStyle = '#26160eaa'
    g.fillRect(W * (0.5 + booths.left / 10.8), 0, W / 2, H * (0.5 + booths.front / 7.9))
    g.restore()
    for (const [x, w, angle, count] of chairRows) {
      g.save()
      g.translate(W * (0.5 + x / 10.8), H * (0.5 + w / 7.9))
      g.rotate(angle)
      g.filter = 'blur(21px)'
      g.fillStyle = '#26160ea6'
      g.fillRect(-count * 50, -47, count * 100, 94)
      g.restore()
    }
    for (const v of [
      [0, 0, 145, 0],
      [W, 0, W - 145, 0],
      [0, 0, 0, 145],
      [0, H, 0, H - 145],
    ]) {
      const darken = g.createLinearGradient(...v)
      darken.addColorStop(0, '#2a160e52')
      darken.addColorStop(1, '#2a160e00')
      g.fillStyle = darken
      g.fillRect(0, 0, W, H)
    }
  })
}

function waitingRoom(parts, print, surface, glass) {
  const { box, panel, label } = parts
  panel(terrazzo(surface), [
    [-5.4, 0, -3.95],
    [5.4, 0, -3.95],
    [5.4, 0, 3.95],
    [-5.4, 0, 3.95],
  ])
  box(0, 3.38, 0, 10.8, 0.12, 7.86, cream)
  for (let i = -6; i <= 6; i++) box(0, 3.318, i * 0.59, 10.68, 0.011, 0.013, 0xccbda3)
  for (const [x, d] of [
    [-3.6, -1.86],
    [0, -1.86],
    [3.6, -1.86],
    [-3.6, 1.53],
    [-0.97, 1.53],
    [2.7, 0.79],
  ]) {
    box(x, 3.255, d, 1.61, 0.13, 0.431, steel)
    box(x, 3.178, d, 1.566, 0.054, 0.394, 0xfffffa)
    for (let i = -5; i <= 5; i++) box(x + i * 0.135, 3.144, d, 0.009, 0.023, 0.387, cream)
  }
  // A painted lower wall, stained rails and a pale plaster upper wall.
  function wall(x, d, width, side = false) {
    function band(y, h, depth, col) {
      box(x, y, d, side ? depth : width, h, side ? width : depth, col)
    }
    band(2.2, 2.34, 0.105, cream)
    band(0.529, 1.058, 0.117, 0x77a39a)
    band(0.075, 0.15, 0.173, dark)
    band(1.041, 0.09, 0.177, oak)
    band(1.094, 0.023, 0.194, honey)
    band(3.261, 0.11, 0.176, 0xe4d2b3)
  }
  wall(0, 3.85, 10.68)
  for (const side of [-1, 1]) wall(side * 5.32, 0, 7.67, true)
  const left = entry.x - entry.width / 2,
    right = entry.x + entry.width / 2
  wall((-5.3 + left) / 2, -3.85, left + 5.3)
  box(entry.x, 2.8, -3.85, entry.width, 1.16, 0.126, cream)
  for (const x of [left - 0.052, right + 0.052]) box(x, entry.height / 2, -3.79, 0.137, entry.height, 0.147, oak)
  box(entry.x, entry.height + 0.054, -3.79, 1.423, 0.156, 0.147, oak)
  box(entry.x, 2.59, -3.776, 0.662, 0.313, 0.092, ink)
  print(entry.x, 2.59, -3.724, 0.627, 0.277, [1666, 2, 380, 188], 0, 1)
  box(entry.x, 0.009, -3.104, 1.55, 0.018, 1.08, 0x433c38)
  for (let k = 0; k < 31; k++) box(entry.x, 0.021, -3.61 + k * 0.034, 1.47, 0.009, 0.012, 0x69615a)
  let start = right
  for (const x of [1.65, 3.93]) {
    wall((start + x - 0.59) / 2, -3.85, x - 0.59 - start)
    start = x + 0.59
    box(x, 0.52, -3.85, 1.18, 1.04, 0.117, 0x77a39a)
    box(x, 0.075, -3.85, 1.18, 0.15, 0.173, dark)
    box(x, 3.06, -3.85, 1.18, 0.56, 0.105, cream)
    box(x, 1.041, -3.91, 1.334, 0.084, 0.47, oak)
    for (const t of [-0.589, 0, 0.589]) box(x + t, 1.91, -3.939, 0.048, 1.75, 0.351, cream)
    for (const h of [1.91, 2.78]) box(x, h, -3.939, 1.226, 0.048, 0.351, cream)
    label(glass, x, 1.92, -3.99, 1.18, 1.72, 0, 1)
    box(x, 2.91, -3.69, 1.637, 0.056, 0.07, dark)
    for (const k of [-1, 1])
      for (let i = 0; i < 6; i++)
        box(
          x + k * (0.535 + i * 0.04),
          1.982,
          -3.681 + 0.025 * (i % 2),
          0.048,
          1.82,
          0.056,
          i % 2 ? 0xc0a571 : 0xedcf91,
        )
  }
  wall((start + 5.3) / 2, -3.85, 5.3 - start)

  box(-2.64, 1.92, 3.722, 3.24, 1.67, 0.088, dark)
  print(-2.64, 1.92, 3.669, 3.15, 1.58, [2, 202, 1236, 826])
  box(-0.431, 2.4, 3.704, 0.731, 0.731, 0.123, ink)
  print(-0.431, 2.4, 3.635, 0.671, 0.671, [1255, 209, 510, 510])
  for (const k of [-1, 1]) {
    box(k * 5.211, 1.98, 0, 0.099, 1.294, 1.27, dark)
    print(k * 5.153, 1.98, 0, 1.196, 1.216, [1252, 748, 784, 776], -k, 0)
  }
  // A framed copy of the commuter map beside the left-hand waiting chairs.
  const { x, w } = hallPoster
  box(x - 0.056, 1.935, -w, 0.098, 1.59, 1.5 * paperAspect + 0.09, dark)
  label(railSheet(surface), x, 1.935, -w, 1.5 * paperAspect, 1.5, 1, 0)
  box(-1.608, 1.83, -3.744, 1.84, 0.876, 0.077, dark)
  print(-1.608, 1.83, -3.694, 1.76, 0.804, [2, 1042, 1233, 490], 0, 1)
}

function seating(root) {
  for (const [x, w, a, count] of chairRows) {
    const parts = batch(group(root, x, 0, -w, a))
    const { box, cylinder } = parts
    const length = count * chairPitch
    box(0, 0.305, 0, length - 0.18, 0.104, 0.114, ink)
    for (const side of [-1, 1]) {
      const u = side * (length / 2 - 0.448)
      cylinder(u, 0.145, 0, 0.055, 0.29, steel)
      box(u, 0.039, 0, 0.099, 0.071, 0.54, ink)
    }
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * chairPitch
      box(u, 0.385, 0.021, 0.635, 0.077, 0.535, oak)
      box(u, 0.439, 0.035, 0.596, 0.046, 0.489, 0x297276)
      box(u, 0.712, -0.219, 0.628, 0.583, 0.067, oak, 0, 0.105)
      box(u, 0.736, -0.171, 0.57, 0.462, 0.049, 0x317778, 0, 0.105)
      for (const k of [-1, 1]) {
        box(u + k * 0.281, 0.649, -0.265, 0.045, 0.605, 0.046, steel, 0, 0.105)
        box(u + k * 0.319, 0.492, -0.016, 0.036, 0.284, 0.053, ink)
        box(u + k * 0.319, 0.651, 0, 0.063, 0.039, 0.433, honey)
      }
    }
    parts.finish()
  }
}

function ticketWindows(parts, print, glass) {
  const { box, label, cylinder } = parts
  const { left, width } = booths
  const front = -booths.front
  // A staff entrance in the return of the glazed counter.
  box(left - 0.069, 1.62, 2.61, 0.043, 3.24, 2.34, jade)
  for (const y of [0.072, 1.016, 2.251, 3.208]) box(left - 0.103, y, 2.627, 0.053, 0.123, 2.353, dark)
  for (const d of [1.814, 3.005]) box(left - 0.148, 1.1, d, 0.097, 2.22, 0.096, dark)
  box(left - 0.148, 2.245, 2.409, 0.097, 0.1, 1.29, dark)
  box(left - 0.13, 1.09, 2.409, 0.042, 2.18, 1.1, oak)
  for (const y of [0.53, 1.642]) {
    box(left - 0.154, y, 2.409, 0.021, 0.807, 0.892, honey)
    box(left - 0.167, y, 2.409, 0.018, 0.74, 0.829, oak)
  }
  print(left - 0.186, 1.661, 2.409, 0.564, 0.236, [1781, 221, 266, 110], -1, 0)
  box(left - 0.189, 1.078, 2.828, 0.103, 0.067, 0.051, brass)
  box(left - 0.248, 1.078, 2.757, 0.033, 0.029, 0.179, brass)
  box(left + width, 3.205, front - 0.06, 2 * width + 0.176, 0.119, 0.185, dark)
  for (let j = 0; j < 3; j++) {
    const u = left + j * width
    box(u, 1.648, 2.6, 0.112, 3.297, 2.42, j === 1 ? cream : oak)
    box(u, 1.648, front - 0.029, 0.147, 3.297, 0.141, dark)
  }
  for (let i = 0; i < 2; i++) {
    const x = left + (i + 0.5) * width,
      side = i === 0 ? 1 : -1
    const shelf = (u, y, d, w, h, l, col) => box(x + u, y, front + d, w, h, l, col)
    shelf(0, 0.493, 0, width - 0.098, 0.986, 0.143, oak)
    for (let k = -9; k <= 9; k++) shelf(k * 0.124, 0.49, -0.074, 0.111, 0.796, 0.021, honey)
    shelf(0, 0.081, -0.076, 2.435, 0.162, 0.07, dark)
    shelf(0, 0.964, 0.02, 2.426, 0.098, 0.68, dark)
    shelf(0, 1.013, 0.019, 2.416, 0.036, 0.679, 0xd9c4a6)
    shelf(0, 1.03, -0.107, 0.507, 0.022, 0.35, steel)
    shelf(0, 1.047, -0.129, 0.296, 0.014, 0.131, cream)
    shelf(0, 2.793, 0, width - 0.12, 1.057, 0.145, jade)
    shelf(0, 2.264, -0.039, 2.437, 0.114, 0.145, dark)
    shelf(0, 2.684, -0.095, 1.594, 0.419, 0.082, brass)
    print(x, 2.684, front - 0.143, 1.553, 0.37, [i * 832 + 1, 1, 830, 190])
    for (const k of [-1, 1]) {
      shelf(k * 0.768, 1.625, -0.009, 0.057, 1.193, 0.102, dark)
      shelf(k * 1.003, 1.626, -0.003, 0.413, 1.182, 0.036, 0xa9c2be)
      for (let j = 0; j < 3; j++) shelf(k * 1.003, 1.52 + j * 0.084, -0.03, 0.413, 0.026, 0.024, cream)
      shelf(k * 0.511, 1.08, 0, 0.485, 0.098, 0.056, oak)
    }
    label(glass, x, 1.68, front, 1.478, 1.089, 0, -1)
    // The gap below the glass leaves room for the ticket tray.
    shelf(0, 1.135, 0, 1.477, 0.027, 0.051, brass)
    shelf(side * 0.566, 1.278, 0.191, 0.039, 0.49, 0.079, ink)
    shelf(side * 0.566, 1.397, 0.13, 0.384, 0.293, 0.088, ink)
    shelf(side * 0.566, 1.394, 0.081, 0.303, 0.228, 0.013, 0x465058)
    for (let k = 0; k < 3; k++) shelf(side * 0.566, 1.405 + k * 0.042, 0.07, 0.24, 0.008, 0.016, 0x1a282e)
    cylinder(x - side * 0.481, 1.136, front + 0.124, 0.061, 0.197, ink)
    for (let k = 0; k < 3; k++)
      cylinder(x - side * 0.482 + k * 0.024, 1.222, front + 0.122, 0.009, 0.18 + k * 0.035, brass)
    for (let row = 0; row < 3; row++) {
      shelf(0, 1.08 + row * 0.38, 2.146, 2.214, 0.048, 0.39, oak)
      for (let j = 0; j < 12; j++)
        shelf(
          -0.912 + j * 0.086,
          1.267 + row * 0.38,
          2.161,
          0.08,
          0.32,
          0.272,
          [ink, 0xb04039, cream, jade][(j + row) % 4],
        )
    }
    shopkeeper(parts, (_, u, y, d, w, h) => box(u, y, d, w, h, 0.02, cream), {
      position: [x, front + 0.591],
      apron: ink,
      shirt: 0xc8dfec,
      hair: i === 0 ? 0x523528 : 0xb9824d,
      skin: i === 0 ? 0xf2b488 : 0xffcca7,
    })
    shelf(0, 1.38, 0.457, 0.174, 0.059, 0.042, 0xc8312d)
    if (i === 1) {
      for (const k of [-1, 1])
        for (const y of [1.574, 1.625]) shelf(k * 0.058, y, 0.45, 0.095, 0.008, 0.011, 0x504235)
      for (const k of [-1, 1, -0.11, 0.11]) shelf(k * 0.105, 1.6, 0.45, 0.008, 0.051, 0.011, 0x504235)
      shelf(0, 1.6, 0.45, 0.042, 0.007, 0.012, 0x443931)
    }
  }
}

export function ticketHall(scene, surface) {
  const root = group(scene, depot.x, hallLevel, -depot.z, depot.angle)
  const door = entrance(root)
  const hall = group(root, 0, 0, 0)
  const parts = batch(hall)
  const print = graphics(surface, parts)
  const glass = new T.MeshBasicMaterial({
    color: 0x8bbdc4,
    transparent: true,
    opacity: 0.135,
    depthWrite: false,
    side: T.DoubleSide,
  })
  waitingRoom(parts, print, surface, glass)
  seating(hall)
  ticketWindows(parts, print, glass)
  parts.finish()
  hall.traverse((o) => {
    if (o.material) o.material.userData.cabin = true
  })
  return (eye, state) => {
    hall.visible = eye.distanceToSquared(root.position) < 95 ** 2
    door.rotation.y = ticketAngle(state)
  }
}
