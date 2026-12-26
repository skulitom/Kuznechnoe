import { cassettes } from './tapeList.js'

// Everything that is printed on the cassette player and on its cassettes, on one small sheet that
// is painted when the first of them comes into view. All in pixels from the upper left corner.
export const sheet = [1024, 512], cell = [256, 164]
export const faces = i => [cell[0] * (i % 3), cell[1] * Math.floor(i / 3), ...cell]
export const mesh = [778, 6, 224, 224], digit = [1007, 6, 14, 19], panel = [778, 238, 236, 116]
export const marks = [778, 360, 236, 26], badge = [778, 390, 236, 28], rear = [778, 424, 148, 80]
export const lamp = [933, 424, 40, 16], mic = [979, 424, 40, 16], volume = [933, 444, 86, 17]
export const reverse = [934, 469, 24, 25], blank = [971, 467, 44, 40]
const ink = '#26364f'

// A little picture for each, so that they can be told apart at a glance. Drawn about the middle,
// some thirty pixels across.
const pictures = {
  'tape-guitar'(g) {
    g.fillStyle = '#e8742c'
    drop(g, 0, 2, 11, 25)
    g.fillStyle = '#ffd05a'
    drop(g, 0, 7, 6, 13)
    g.fillStyle = '#7a4a2a'
    for (const a of [-.35, .35]) stick(g, 0, 14, a, 28, 5)
  },
  'tape-waltz'(g) {
    g.lineWidth = 3.4
    for (const [y, c] of [[-7, '#2f6f9f'], [1, '#4f93bf'], [9, '#7fb6d6']]) {
      g.strokeStyle = c
      g.beginPath()
      for (let x = -15; x <= 15; x++) g.lineTo(x, y + 3 * Math.sin(x * .42 + y))
      g.stroke()
    }
  },
  'tape-dance'(g) {
    circle(g, 0, 2, 12, '#b9c4d6')
    g.strokeStyle = '#b23a78'
    g.lineWidth = 1.6
    for (const k of [-.75, -.3, .3, .75]) {
      g.beginPath()
      g.ellipse(0, 2, Math.abs(12 * k), 12, 0, 0, 7)
      g.moveTo(-12 * Math.sqrt(1 - k * k), 2 + 12 * k)
      g.lineTo(12 * Math.sqrt(1 - k * k), 2 + 12 * k)
      g.stroke()
    }
    g.fillStyle = '#b23a78'
    g.fillRect(-1, -17, 2, 8)
  },
  'tape-kantele'(g) {
    shape(g, '#a8763f', [[-16, 11], [16, 11], [13, -2], [-7, -11], [-16, -6]])
    g.strokeStyle = '#f7e6c0'
    g.lineWidth = 1.3
    for (let i = 0; i < 5; i++) {
      g.beginPath()
      g.moveTo(-13, -4 + i * 3.1)
      g.lineTo(-4 + i * 3.8, -8.5 + i * 3.6)
      g.lineTo(13, 3 + i * 1.6)
      g.stroke()
    }
  },
  'tape-train'(g) {
    g.fillStyle = '#2c6b52'
    g.beginPath()
    g.roundRect(-13, -13, 26, 23, 6)
    g.fill()
    g.fillStyle = '#ffe9a6'
    g.fillRect(-9, -9, 8, 8)
    g.fillRect(1, -9, 8, 8)
    g.fillStyle = '#d8452f'
    g.fillRect(-13, 2, 26, 3)
    for (const x of [-7, 7]) circle(g, x, 11, 3, '#26272b')
  },
  'tape-cat'(g) {
    shape(g, '#4b4f8f', [[-11, -3], [-12, -14], [-4, -8], [4, -8], [12, -14], [11, -3]])
    circle(g, 0, 2, 12, '#4b4f8f')
    g.strokeStyle = '#fff'
    g.lineWidth = 1.8
    for (const x of [-5, 5]) {
      g.beginPath()
      g.arc(x, 0, 3, .3, 2.84)
      g.stroke()
    }
    shape(g, '#f2a7b4', [[-2, 5], [2, 5], [0, 7.5]])
  },
  'tape-moon'(g) {
    circle(g, -1, 0, 14, '#1c2446')
    circle(g, -3, 0, 9, '#f2dc8c')
    circle(g, 1.5, -2, 8, '#1c2446')
    star(g, 7, 5, 3.4)
  },
  'tape-eight'(g) {
    g.fillStyle = '#c23b32'
    const rows = ['..#..#..', '.######.', '##.##.##', '########', '.#.##.#.', '#.#..#.#']
    rows.forEach((row, y) => [...row].forEach((c, x) => c === '#' && g.fillRect(-14 + x * 3.5, -11 + y * 3.8, 3.7, 4)))
  },
  'tape-rain'(g) {
    g.fillStyle = '#51707f'
    g.beginPath()
    g.arc(0, 0, 14, Math.PI, 0)
    g.fill()
    g.strokeStyle = ink
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(0, -1)
    g.lineTo(0, 10)
    g.arc(-3, 10, 3, 0, Math.PI)
    g.stroke()
    g.fillStyle = '#7fa9c0'
    for (const [x, y] of [[-10, 6], [8, 5], [13, 11]]) drop(g, x, y, 2.2, 7)
  },
}
function circle(g, x, y, r, c) {
  g.fillStyle = c
  g.beginPath()
  g.arc(x, y, r, 0, 7)
  g.fill()
}
function shape(g, c, points) {
  g.fillStyle = c
  g.beginPath()
  for (const p of points) g.lineTo(...p)
  g.closePath()
  g.fill()
}
function drop(g, x, y, r, h) {
  g.beginPath()
  g.moveTo(x, y - h / 2)
  g.bezierCurveTo(x + r * 1.5, y, x + r, y + h / 2, x, y + h / 2)
  g.bezierCurveTo(x - r, y + h / 2, x - r * 1.5, y, x, y - h / 2)
  g.fill()
}
function stick(g, x, y, a, l, w) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.fillRect(-l / 2, -w / 2, l, w)
  g.restore()
}
function star(g, x, y, r) {
  shape(g, '#fff', Array.from({ length: 10 }, (_, i) => [x + (i % 2 ? .45 : 1) * r * Math.sin(i * Math.PI / 5), y - (i % 2 ? .45 : 1) * r * Math.cos(i * Math.PI / 5)]))
}
const hex = c => '#' + c.toString(16).padStart(6, '0')

function rounded(g, x, y, w, h, r, color) {
  g.fillStyle = color
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.fill()
}
function screw(g, u, v, r, a) {
  circle(g, u, v, r, '#171815')
  circle(g, u, v, r * .82, '#85847f')
  circle(g, u - r * .08, v - r * .12, r * .68, '#c4c2b6')
  g.fillStyle = '#3c3935'
  for (const angle of [a, a + Math.PI / 2]) stick(g, u, v, angle, r * 1.25, r * .35)
}

function paintFace(g, i, random) {
  const { id, title: [name], color, shell } = cassettes[i], [x, y, w, h] = faces(i), tone = hex(color)
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  g.translate(x, y)
  g.fillStyle = hex(shell)
  g.fillRect(0, 0, w, h)
  // Fine ribs in the mould and a recessed seat for the paper label.
  for (let j = 16; j < 148; j += 3) {
    g.fillStyle = '#0000004a'
    g.fillRect(2, j, w - 4, 1)
    g.fillStyle = '#ffffff23'
    g.fillRect(2, j + 1, w - 4, 1)
  }
  rounded(g, 11, 8, w - 22, 116, 8, '#00000087')
  rounded(g, 13, 11, w - 26, 110, 6, '#f4eddb')
  g.save()
  g.clip()
  g.fillStyle = tone
  g.fillRect(13, 58, w - 26, 63)
  g.fillStyle = '#ffffe6ac'
  g.fillRect(13, 107, w - 26, 1.5)
  g.fillRect(13, 111, w - 26, 3)
  for (let j = 0; j < 410; j++) {
    g.fillStyle = j % 3 ? '#73472c28' : '#ffface3b'
    g.fillRect(13 + 230 * random(), 11 + 110 * random(), 1 + 4 * random(), 1)
  }
  g.restore()
  g.fillStyle = '#929da2'
  g.fillRect(20, 50, 177, 1)
  g.fillRect(70, 23, 127, 1)
  g.fillStyle = ink
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  g.font = 'italic bold 21px Georgia, serif'
  g.fillText(name, 21, 45, 176)
  g.font = 'bold 11px Arial, sans-serif'
  g.fillText('МК-60', 21, 25)
  g.save()
  g.translate(220, 34)
  pictures[id](g)
  g.restore()
  g.fillStyle = '#fff5d9'
  g.font = 'bold 19px Arial, sans-serif'
  g.fillText('А', 23, 90)
  g.font = 'bold 11px Arial, sans-serif'
  g.fillText('60', 216, 88)
  // Concentric layers of tape visible through a smoked inspection window.
  rounded(g, 49, 64, 158, 41, 19, '#f5eed9')
  rounded(g, 51, 66, 154, 37, 18, '#202022')
  rounded(g, 96, 73, 64, 23, 3, '#6d7776')
  g.save()
  g.clip()
  for (const [u, r] of [[74, 46], [182, 30]]) {
    for (let j = r; j >= 20; j -= 2) circle(g, u, 85, j, j % 4 ? '#442e20' : '#5b3a29')
  }
  shape(g, '#ffffff38', [[94, 73], [115, 73], [142, 97], [121, 97]])
  g.restore()
  g.fillStyle = '#f4eadc'
  for (let n = 0; n <= 10; n++) g.fillRect(99 + 5.7 * n, 97, 1, n % 5 ? 2 : 4)
  for (const u of [74, 182]) {
    circle(g, u, 85, 16, '#0e1011')
    circle(g, u, 85, 14, '#efece4')
    circle(g, u, 85, 9.5, '#17181b')
    g.fillStyle = '#efece4'
    for (let k = 0; k < 6; k++) stick(g, u + 7.6 * Math.cos(k * Math.PI / 3), 85 + 7.6 * Math.sin(k * Math.PI / 3), k * Math.PI / 3, 4.5, 2.6)
  }
  // The thicker trapezoid over the tape path, with locating and capstan holes.
  shape(g, hex(shell), [[39, h], [50, 127], [206, 127], [217, h]])
  g.fillStyle = '#ffffff36'
  g.fillRect(52, 128, 152, 1.5)
  for (const u of [78, 104, 152, 178]) {
    circle(g, u, 149, 6.5, '#ffffff52')
    circle(g, u, 148, 5.5, '#101114')
  }
  for (const [u, v] of [[7, 8], [w - 7, 8], [7, h - 9], [w - 7, h - 9], [128, 135]]) screw(g, u, v, 4.2, random() * 2)
  g.restore()
}

function speaker(g) {
  const [x, y, w, h] = mesh
  g.save()
  g.translate(x, y)
  const cone = g.createRadialGradient(108, 108, 0, 112, 112, 112)
  for (const [stop, color] of [[0, '#777975'], [.22, '#343736'], [.27, '#151719'], [.7, '#434646'], [.81, '#1c1d1d'], [.9, '#474949'], [1, '#191b1c']]) cone.addColorStop(stop, color)
  g.fillStyle = cone
  g.fillRect(-2, -2, w + 4, h + 4)
  // A stamped perforation has a glint on the lower edge of each hole.
  for (let v = 2; v < h; v += 5) for (let u = v % 2 ? 3 : 0; u < w; u += 6) {
    circle(g, u, v + .7, 2.25, '#ebf5ef51')
    circle(g, u, v, 2.15, '#080a0bdb')
  }
  g.restore()
}

function cabinet(g, random) {
  const [x, y, w, h] = panel
  g.save()
  g.translate(x, y)
  const metal = g.createLinearGradient(0, 0, w, h)
  for (const [pos, shade] of [[0, '#b5b6b1'], [.32, '#d3d1c8'], [.6, '#a8aaa6'], [.85, '#c6c7c1'], [1, '#9e9f9a']]) metal.addColorStop(pos, shade)
  g.fillStyle = metal
  g.fillRect(-2, -2, w + 4, h + 4)
  for (let j = 0; j < 610; j++) {
    g.fillStyle = j % 2 ? '#40444315' : '#ffffff20'
    g.fillRect(random() * w - 40, random() * h, random() * 68, .7)
  }
  for (const [u, v] of [[4, 4], [w - 4, 4], [4, h - 4], [w - 4, h - 4]]) screw(g, u, v, 2.25, random() * 3)
  // Two fine rules and the dark lower trim with its controls.
  g.fillStyle = '#282a2b'
  g.fillRect(0, 105, w, 12)
  g.fillRect(3, 102, w - 6, 1)
  g.fillStyle = '#cba566'
  g.fillRect(6, 110, 121, 1)
  g.restore()
  const [u, v, a, b] = rear
  g.fillStyle = '#beb8a9'
  g.fillRect(u - 1, v - 1, a + 2, b + 2)
  g.fillStyle = '#313336'
  g.textAlign = 'center'
  g.font = 'bold 16px Arial, sans-serif'
  g.fillText('РЯБИНА-310', u + a / 2, v + 21)
  g.font = '11px Arial, sans-serif'
  g.fillText('МАГНИТОФОН', u + a / 2, v + 36)
  g.fillRect(u + 8, v + 43, a - 16, 1)
  g.fillText('9 В     6 × 1,5 В', u + a / 2, v + 57)
  g.fillText('№ 031842', u + a / 2, v + 72)
  g.textBaseline = 'middle'
  for (const [rect, text] of [[lamp, 'ВКЛ'], [mic, 'МКФ'], [volume, 'ГРОМКОСТЬ'], [reverse, 'Б']]) {
    const [left, top, wide, high] = rect, paper = rect === reverse
    g.fillStyle = paper ? '#f4eddb' : '#282a2b'
    g.fillRect(left - 1, top - 1, wide + 2, high + 2)
    g.fillStyle = paper ? ink : '#edece6'
    g.font = paper ? 'bold 20px Arial, sans-serif' : 'bold 14px Arial, sans-serif'
    g.fillText(text, left + wide / 2, top + high / 2 + 1, wide - 4)
  }
}

export function paintTapes(g) {
  let seed = 310
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  g.fillStyle = '#fff'
  g.fillRect(0, 0, ...sheet)
  cassettes.forEach((_, i) => paintFace(g, i, random))
  speaker(g)
  cabinet(g, random)
  // A strip of numerals with the first one repeated for the rollover.
  const [dx, dy, dw, dh] = digit
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold 16px Arial, sans-serif'
  for (let n = 0; n <= 10; n++) {
    g.fillStyle = '#171a1a'
    g.fillRect(dx - 2, dy + n * dh, dw + 4, dh)
    g.fillStyle = '#f7f3dc'
    g.fillText(n % 10, dx + dw / 2, dy + (n + .54) * dh)
  }
  // The marks for the keys, and the name.
  const silver = '#b4b7b8', dark = '#26272b'
  let [x, y, w, h] = marks
  g.fillStyle = silver
  g.fillRect(x - 4, y - 2, w + 8, h + 4)
  const at = k => x + 39.3 * (k + .5), mark = (k, points) => shape(g, dark, points.map(([u, v]) => [at(k) + u, y + 13 + v]))
  const arrow = (k, u, way) => mark(k, [[u - 5 * way, -7], [u + 6 * way, 0], [u - 5 * way, 7]])
  circle(g, at(0), y + 13, 7, '#b23a30')
  arrow(1, 0, 1)
  for (const u of [-5, 6]) {
    arrow(2, u, -1)
    arrow(3, u, 1)
  }
  mark(4, [[-6, -6], [6, -6], [6, 6], [-6, 6]])
  mark(5, [[-7, 2], [0, -8], [7, 2]])
  mark(5, [[-7, 5], [7, 5], [7, 8], [-7, 8]])
  ;[x, y, w, h] = badge
  g.fillStyle = dark
  g.fillRect(x - 3, y - 2, w + 6, h + 4)
  g.fillStyle = '#b94732'
  g.fillRect(x + 7, y + 5, 24, 18)
  g.fillStyle = '#f3ead4'
  g.font = 'italic bold 22px Arial, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('РЯБИНА-310', x + w / 2 + 13, y + h / 2 + 1, 181)
}
