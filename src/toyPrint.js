import * as T from 'three'
import { late } from './liquid.js'

// One small print per design, shared by the hand, the shelf of loose items
// and every copy in flight. Keep the ink on the actual curved/folded surface.
const prints = new Map()
export function printedToy(draw, paper = false, size) {
  if (!prints.has(draw)) {
    const canvas = document.createElement('canvas')
    canvas.width = size?.[0] ?? 512
    canvas.height = size?.[1] ?? (draw === topPrint ? 128 : draw === soapLabel ? 192 : paper ? 768 : 512)
    const c = canvas.getContext('2d')
    draw(c)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const options = { map, userData: late, vertexColors: true }
    prints.set(draw, paper ? new T.MeshLambertMaterial({ ...options, side: T.DoubleSide })
      : new T.MeshPhongMaterial({ ...options, shininess: 64, specular: 0x555855 }))
  }
  return prints.get(draw)
}

const tau = 2 * Math.PI
function circle(c, x, y, radius, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, radius, 0, tau)
  c.fill()
}
function polygon(c, color, ...points) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = color
  c.fill()
}

export function squaredPaper(c) {
  c.fillStyle = '#fffbed'
  c.fillRect(0, 0, 512, 768)
  c.fillStyle = '#81a9cb'
  for (let k = 0; k < 768; k += 17) {
    c.fillRect(k + 1, 0, 1.5, 768)
    c.fillRect(0, k + 1, 512, 1.5)
  }
  c.fillStyle = '#d6757e'
  c.fillRect(0, 694, 512, 3)
  // A ballpoint star on each wing and a second, slightly uneven stroke.
  for (const x of [133, 379]) {
    c.save()
    c.translate(x, 598)
    c.rotate(x > 256 ? .23 : -.19)
    for (const k of [0, 1]) {
      c.beginPath()
      for (let j = 0; j <= 5; j++) {
        const a = j * tau * 2 / 5
        c.lineTo((41 - k * 3) * Math.sin(a) + k * j, -(41 + 2 * k) * Math.cos(a))
      }
      c.lineWidth = k ? 2 : 4
      c.strokeStyle = k ? '#405fab' : '#24498c'
      c.stroke()
    }
    c.restore()
  }
}

// Two-colour screen print on the recessed face of the flying disc.
export function discPrint(c) {
  const orange = '#e76024', cream = '#ffefb9', gold = '#ffc637', red = '#a92d21'
  c.fillStyle = orange
  c.fillRect(0, 0, 512, 512)
  c.translate(256, 256)
  for (const [r, color] of [[240, gold], [231, orange], [220, cream], [215, orange], [122, red], [115, gold]])
    circle(c, 0, 0, r, color)
  for (let i = 0; i < 16; i++) {
    c.rotate(tau / 16)
    polygon(c, gold, [125, -19], [200, 13], [191, 26], [127, -3])
  }
  // A swallow in front of a setting sun.
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    polygon(c, red, [0, -9], [44, -48], [106, -57], [58, -29], [18, 13], [48, 78], [0, 32])
    polygon(c, cream, [1, -4], [43, -40], [79, -49], [50, -34], [4, 15])
    c.restore()
  }
  circle(c, 0, -7, 14, red)
  polygon(c, red, [3, -5], [4, -19], [25, -14])
}

// One turn of the printed tin, bottom to top in the lathe's UVs. Decorations
// cross the seam on whole repeats so they read cleanly as the shell spins.
export function topPrint(c) {
  const white = '#fff2cf', red = '#c4352e', amber = '#f1ad2b', green = '#297b5c', blue = '#225990'
  c.fillStyle = white
  c.fillRect(0, 0, 512, 128)
  for (const [y, h, col] of [[0, 26, green], [15, 3, amber], [30, 3, red], [55, 17, red],
    [76, 24, amber], [96, 3, red], [102, 26, blue], [110, 3, white]]) {
    c.fillStyle = col
    c.fillRect(0, y, 512, h)
  }
  for (let i = 0; i < 16; i++) {
    const x = i * 32
    polygon(c, i % 2 ? green : red, [x + 1, 44], [x + 16, 34], [x + 31, 44], [x + 16, 54])
    circle(c, x + 16, 44, 4, amber)
    polygon(c, blue, [x, 92], [x + 16, 78], [x + 32, 92])
    circle(c, x + 16, 89, 2.5, white)
  }
}

// The face is painted onto a shallow moulding pressed into the red hood.
export function dollFace(c) {
  const ink = '#542d24'
  const wash = c.createRadialGradient(256, 210, 60, 256, 246, 270)
  wash.addColorStop(0, '#ffe3b9')
  wash.addColorStop(.78, '#ffd6af')
  wash.addColorStop(1, '#ce875e')
  c.fillStyle = wash
  c.fillRect(0, 0, 512, 512)
  c.lineCap = 'round'
  const stroke = (color, width, x, y, u, v, a, b) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(u, v, a, b)
    c.stroke()
  }
  for (const side of [-1, 1]) {
    c.save()
    c.translate(256, 0)
    c.scale(side, 1)
    const blush = c.createRadialGradient(147, 324, 4, 147, 324, 67)
    blush.addColorStop(0, '#ef6b60')
    blush.addColorStop(1, '#f06b6000')
    circle(c, 147, 324, 70, blush)
    stroke(ink, 9, 46, 174, 95, 134, 148, 165)
    circle(c, 90, 245, 47, '#fff9e9')
    circle(c, 84, 241, 41, '#29435b')
    circle(c, 84, 244, 35, '#5087a3')
    circle(c, 81, 237, 26, '#201f24')
    circle(c, 72, 226, 10, '#ffffed')
    circle(c, 91, 250, 4, '#fff6eb')
    stroke(ink, 10, 43, 231, 99, 160, 153, 219)
    for (let i = 0; i < 3; i++)
      stroke(ink, 6, 128 + 11 * i, 205 + i * 5, 139 + 11 * i, 205 + i * 5, 144 + 12 * i, 188 + i * 7)
    c.restore()
  }
  stroke('#d78b68', 6, 235, 297, 251, 313, 274, 298)
  stroke('#c03737', 13, 205, 357, 254, 399, 305, 353)
  stroke('#db4b45', 12, 228, 374, 255, 391, 279, 373)
  // Scalloped, side-parted fringe under the hood.
  for (let i = 0; i < 5; i++) {
    const x = 29 + 110 * i, y = 42 + (i - 2) ** 2 * 8
    circle(c, x, y, 83, '#874825')
    stroke('#c68439', 12, x - 60, y + 21, x - 21, y + 92, x + 47, y + 30)
  }
}

// One wrap of the little blow-moulded bottle. The seam goes at the back.
export function soapLabel(c) {
  c.fillStyle = '#097f96'
  c.fillRect(0, 0, 512, 192)
  c.fillStyle = '#fff4ca'
  c.fillRect(0, 9, 512, 174)
  for (const [x, y, r] of [[20, 74, 17], [55, 136, 33], [117, 53, 26], [150, 131, 15],
    [360, 61, 16], [413, 130, 34], [465, 58, 19], [490, 150, 12]]) {
    const pink = y < 80
    circle(c, x, y, r, pink ? '#d2514a' : '#1982a9')
    circle(c, x, y, r * .86, pink ? '#fbab84' : '#90d5cf')
    circle(c, x - .32 * r, y - .34 * r, r * .22, '#fffcee')
  }
  c.textAlign = 'center'
  c.fillStyle = '#20708c'
  c.font = 'bold 36px Arial'
  c.fillText('МЫЛЬНЫЕ', 256, 71, 145)
  c.fillStyle = '#c83b28'
  c.font = 'bold italic 64px Georgia'
  c.fillText('Пузыри', 256, 130, 164)
}
