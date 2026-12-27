import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sceneryRandom } from './scenery.js'

// Local paper money. Each print has a different sky over the lake.
const inks = {
  1: ['#ece5ca', '#a9a188', '#484338', 'ОДИН РУБЛЬ'],
  5: ['#cee4d5', '#8eb9aa', '#234c4a', 'ПЯТЬ РУБЛЕЙ'],
  10: ['#ffebbe', '#d4a567', '#73402a', 'ДЕСЯТЬ РУБЛЕЙ'],
  50: ['#d9ecf8', '#7db0dc', '#2c4169', 'ПЯТЬДЕСЯТ РУБЛЕЙ'],
  100: ['#ffe2b8', '#d9975b', '#793332', 'СТО РУБЛЕЙ'],
  200: ['#e5ecc4', '#73aa78', '#17493b', 'ДВЕСТИ РУБЛЕЙ'],
  500: ['#eee0f3', '#a382b7', '#4b2b64', 'ПЯТЬСОТ РУБЛЕЙ'],
  1000: ['#c7ede4', '#5cacab', '#104755', 'ТЫСЯЧА РУБЛЕЙ'],
  2000: ['#d9e7fb', '#7094ca', '#17336c', 'ДВЕ ТЫСЯЧИ РУБЛЕЙ'],
  5000: ['#ffcebc', '#de7472', '#8d2338', 'ПЯТЬ ТЫСЯЧ РУБЛЕЙ'],
}
const { PI, sin, cos, max, abs } = Math
const ivory = '#fff6dd'

function lake(g, ink, tint, random) {
  g.save()
  g.beginPath()
  g.ellipse(355, 130, 114, 77, 0, 0, 2 * PI)
  g.fillStyle = ivory
  g.fill()
  g.clip()
  g.fillStyle = '#e5aa57'
  g.beginPath()
  g.arc(334, 112, 36, 0, 2 * PI)
  g.fill()
  // The far bank and its broken reflection.
  g.fillStyle = tint
  for (let x = 241; x < 469; x += 2) {
    const y = 115 + 13 * sin(x / 36) + 5 * sin(x / 11) - 8 * random()
    g.fillRect(x, y, 2, 29 + (135 - y) * 1.4)
  }
  g.fillStyle = ivory
  for (let y = 136; y < 208; y += 4) g.fillRect(241, y, 228, 2)
  for (let i = 0; i < 85; i++) g.fillRect(240 + random() * 220, 136 + random() * 69, 3 + random() * 24, 2)
  // Spruces on the rocky headland.
  g.fillStyle = ink
  g.beginPath()
  g.moveTo(311, 205)
  for (const [x, y] of [[322, 188], [352, 179], [373, 154], [408, 152], [432, 140], [470, 122], [470, 210]]) g.lineTo(x, y)
  g.fill()
  for (const [x, y, h] of [[370, 165, 43], [400, 157, 87], [427, 146, 54], [452, 136, 65]]) {
    g.fillRect(x - 1.5, y - h, 3, h)
    for (let j = 0; j < 7; j++) {
      const tip = y - h + j * h * .095, r = h * (.06 + j * .029)
      g.beginPath()
      g.moveTo(x, tip)
      g.lineTo(x - r, tip + .27 * h)
      g.lineTo(x, tip + .2 * h)
      g.lineTo(x + r, tip + .27 * h)
      g.fill()
    }
  }
  g.restore()
  g.strokeStyle = ink
  g.lineWidth = 3
  g.beginPath()
  g.ellipse(355, 130, 114, 77, 0, 0, 2 * PI)
  g.stroke()
  g.lineWidth = 1
}

function print(value) {
  const [paper, tint, ink, words] = inks[value], random = sceneryRandom(value * 2053)
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const g = canvas.getContext('2d')
  g.fillStyle = paper
  g.fillRect(0, 0, 512, 256)
  g.strokeStyle = tint
  g.lineWidth = 1
  g.globalAlpha = .55
  g.beginPath()
  for (let y = 24; y <= 232; y += 6) {
    g.moveTo(16, y)
    for (let x = 16; x <= 496; x += 4) g.lineTo(x, y + 6 * sin(x / 16 + y / 9))
  }
  g.stroke()
  g.globalAlpha = 1
  lake(g, ink, tint, random)
  // Braided rosette around the large value, legible from standing height.
  g.strokeStyle = ink
  for (let k = 0; k < 10; k++) {
    g.beginPath()
    for (let n = 0; n <= 208; n++) {
      const a = n * PI / 104, r = 85 + 11 * sin(16 * a + k * PI / 5)
      g.lineTo(142 + 1.15 * r * cos(a), 128 + r * sin(a))
    }
    g.closePath()
    g.stroke()
  }
  g.beginPath()
  g.ellipse(142, 128, 88, 75, 0, 0, 2 * PI)
  g.fillStyle = ink
  g.fill()
  g.strokeStyle = ivory
  g.lineWidth = 4
  g.stroke()
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  function label(text, x, y, size, width, color) {
    g.fillStyle = color
    g.font = 'bold ' + size + 'px Georgia, serif'
    g.fillText(text, x, y, width)
  }
  label(String(value), 142, 118, 95, 145, ivory)
  label('₽', 142, 176, 38, 32, ivory)
  label('КУЗНЕЧНОЕ', 355, 39, 28, 185, ink)
  label(words, 335, 222, 20, 158, ink)
  for (const [x, y] of [[53, 34], [459, 222]]) {
    g.fillStyle = ink
    g.fillRect(x - 38, y - 19, 76, 38)
    label(String(value), x, y + 2, 32, 67, ivory)
  }
  g.strokeStyle = ink
  g.lineWidth = 6
  g.strokeRect(8, 8, 496, 240)
  g.lineWidth = 2
  g.strokeRect(15, 15, 482, 226)
  // Short cotton fibres and a faded fold along the middle.
  g.fillStyle = ink + '25'
  for (let i = 0; i < 700; i++) g.fillRect(random() * 512, random() * 256, 1 + random() * 3, 1)
  g.fillStyle = ivory + '8c'
  g.fillRect(254, 0, 3, 256)
  g.fillStyle = '#59312325'
  g.fillRect(257, 0, 3, 256)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshLambertMaterial({ map, userData: { late: true, streetObjects: true } })
}

function foldedPaper() {
  const face = new T.PlaneGeometry(.23, .11, 16, 8).rotateX(-PI / 2)
  const { position, uv } = face.attributes
  for (let i = 0; i < position.count; i++) {
    const x = uv.getX(i) * 2 - 1, z = 1 - uv.getY(i) * 2
    const fold = .004 * max(0, 1 - abs(x) * 3)
    const curl = .009 * max(0, x + .5 * z - .5) ** 3 + .005 * max(0, -x - .5 * z - .5) ** 3
    position.setY(i, fold + curl)
  }
  // Turn over the long edge during pickup without mirroring the print.
  const back = face.clone(), index = back.index.array
  for (let i = 0; i < uv.count; i++) back.attributes.uv.setY(i, 1 - uv.getY(i))
  for (let i = 0; i < index.length; i += 3) {
    const first = index[i]
    index[i] = index[i + 2]
    index[i + 2] = first
  }
  const paper = mergeGeometries([face, back])
  paper.computeVertexNormals()
  return paper
}

let paper
const prints = new Map()
export function roubleNote(value) {
  if (!prints.has(value)) prints.set(value, print(value))
  return new T.Mesh(paper ??= foldedPaper(), prints.get(value))
}

// A few of the outermost notes, fanned out from under the thumb.
// The amount can vary freely without making a new texture for each sum.
const values = Object.keys(inks).map(Number).reverse()
export function banknotes() {
  const notes = new T.Group()
  let last
  // Onlookers learn only that cash changed hands.
  notes.userData.show = (amount = 100) => {
    if (amount === last) return
    last = amount
    let left = amount
    notes.clear()
    for (let i = 0; left > 0 && i < 3; i++) {
      const value = values.find(v => v <= left), note = roubleNote(value)
      const angle = -.13 * i
      note.rotation.set(PI / 2, 0, angle, 'ZXY')
      note.position.set(-.086 * cos(angle), .013 - .086 * sin(angle), -.005 * i)
      notes.add(note)
      left -= value
    }
  }
  return notes
}
