import { cassettes } from './tapeList.js'

// Everything that is printed on the cassette player and on its cassettes, on one small sheet that
// is painted when the first of them comes into view. All in pixels from the upper left corner.
export const sheet = [1024, 512], cell = [256, 164]
export const faces = i => [cell[0] * (i % 3), cell[1] * Math.floor(i / 3), ...cell]
export const marks = [780, 160, 236, 26], badge = [780, 192, 236, 28], mesh = [780, 8, 144, 144], blank = [940, 440, 64, 64]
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

function paintFace(g, i) {
  const { id, title: [name], color, shell } = cassettes[i], [x, y, w, h] = faces(i), tone = hex(color)
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  g.translate(x, y)
  g.fillStyle = hex(shell)
  g.fillRect(0, 0, w, h)
  // A paper label with a coloured edge, ruled for the title, that somebody filled in by hand.
  g.fillStyle = '#f3ecda'
  g.beginPath()
  g.roundRect(13, 11, w - 26, 110, 7)
  g.fill()
  g.save()
  g.clip()
  g.fillStyle = tone
  g.fillRect(13, 58, w - 26, 63)
  g.fillStyle = '#ffffff40'
  g.fillRect(13, 108, w - 26, 4)
  g.restore()
  g.strokeStyle = '#9aa3ad'
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(22, 50.5)
  g.lineTo(196, 50.5)
  g.stroke()
  g.fillStyle = ink
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  g.font = 'italic bold 21px Georgia, serif'
  g.fillText(name, 22, 44, 176)
  g.font = 'bold 11px Arial, sans-serif'
  g.fillText('МК-60', 22, 25)
  g.save()
  g.translate(220, 34)
  pictures[id](g)
  g.restore()
  // The window with both reels, and the hubs in it.
  g.fillStyle = '#26272b'
  g.beginPath()
  g.roundRect(50, 66, 156, 38, 19)
  g.fill()
  g.fillStyle = '#7b5b45'
  g.beginPath()
  g.roundRect(97, 72, 62, 26, 3)
  g.fill()
  circle(g, 84, 85, 24, '#4a3527')
  g.fillStyle = hex(shell)
  for (const u of [74, 182]) {
    circle(g, u, 85, 14, '#efece4')
    circle(g, u, 85, 9.5, '#17181b')
    g.fillStyle = '#efece4'
    for (let k = 0; k < 6; k++) stick(g, u + 7.6 * Math.cos(k * Math.PI / 3), 85 + 7.6 * Math.sin(k * Math.PI / 3), k * Math.PI / 3, 4.5, 2.6)
  }
  // Screws, and the holes along the thicker edge.
  for (const [u, v] of [[8, 9], [w - 8, 9], [8, h - 9], [w - 8, h - 9], [128, 128]]) circle(g, u, v, 3.2, '#0000005c')
  g.strokeStyle = '#00000050'
  g.lineWidth = 2
  g.beginPath()
  for (const p of [[44, h], [54, 129], [w - 54, 129], [w - 44, h]]) g.lineTo(...p)
  g.stroke()
  for (const u of [78, 104, 152, 178]) circle(g, u, 149, 5, '#101114')
  g.restore()
}

export function paintTapes(g) {
  g.fillStyle = '#fff'
  g.fillRect(0, 0, ...sheet)
  cassettes.forEach((_, i) => paintFace(g, i))
  // The mesh over the loudspeaker.
  let [x, y, w, h] = mesh
  g.fillStyle = '#2b2c2f'
  g.fillRect(x - 4, y - 4, w + 8, h + 8)
  g.fillStyle = '#0f1012'
  for (let v = y; v < y + h; v += 9) for (let u = x + (v % 2 ? 0 : 4.5); u < x + w; u += 9) g.fillRect(u, v, 5.4, 5.4)
  // The marks for the keys, and the name.
  const silver = '#b4b7b8', dark = '#26272b'
  ;[x, y, w, h] = marks
  g.fillStyle = silver
  g.fillRect(x - 8, y - 6, w + 16, 70)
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
  g.font = 'bold 25px Arial, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('РЯБИНА-310', x + w / 2, y + h / 2 + 1, 220)
}
