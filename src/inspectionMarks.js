import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mapperId } from './mapperPlan.js'
import { dialId } from './dialPlan.js'
import { wireId } from './strandTools.js'
import { paintReel } from './reelPlate.js'
import { imprintDigits } from './imprintPlan.js'

// Coordinates are millimetres on the case, before centring the object in the viewer.
const plates = new Map([
  [wireId, { width: 74, depth: 3, at: [0, 199, -46], metal: '#bc8f4b' }],
  ['watch', { width: 38, depth: 8, at: [0, 0, -67], metal: '#bfc3bc' }],
  [mapperId, { width: 52, depth: 1, at: [-37, 57.5, -23.8], metal: '#d6b878' }],
  [dialId, { width: 55, depth: 3, at: [0, 6, 0], metal: '#eddcb0' }],
])

function enamel(id, { metal }) {
  const number = Number(imprintDigits.get(id))
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 240
  const c = canvas.getContext('2d'), ink = '#263c3c', red = '#8e3524'
  if (id === wireId) {
    paintReel(c)
    return label(canvas)
  }
  const box = (x, y, w, h, r, color) => {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = color
    c.fill()
  }
  const line = (d, width, color = ink) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(new Path2D(d))
  }
  const fill = (d, color = ink) => {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
  const words = (text, x, y, size, width, color) => {
    c.textAlign = 'center'
    c.font = 'bold ' + size + 'px monospace'
    c.fillStyle = '#fff7dbb8'
    c.fillText(text, x, y + 2, width)
    c.fillStyle = color
    c.fillText(text, x, y, width)
  }
  box(0, 0, 512, 240, 19, '#534939')
  box(3, 3, 506, 234, 17, '#fff5d1')
  const satin = c.createLinearGradient(58, -50, 420, 273)
  for (const [t, color] of [[0, '#968d78'], [.22, metal], [.41, '#f1ebd3'], [.57, metal], [1, '#9a927a']])
    satin.addColorStop(t, color)
  box(4, 6, 504, 231, 17, satin)
  c.save()
  c.clip()
  box(15, 17, 482, 206, 10, ink)
  box(19, 21, 474, 198, 7, satin)
  for (const x of [36, 476]) {
    box(x - 17, 97, 34, 46, 15, satin)
    box(x - 13, 109, 26, 26, 13, '#fff2c5')
    box(x - 13, 107, 26, 26, 13, '#534939')
    box(x - 10, 109, 20, 20, 10, '#b1b0a6')
    c.save()
    c.translate(x, 120)
    c.rotate(x / 17)
    box(-10, -2, 20, 4, 1, '#554936')
    c.restore()
  }
  line('M190 43V197 M332 43V197', 3)
  for (const sign of [-1, 1]) {
    c.save()
    c.translate(117, 94)
    c.scale(sign, 1)
    c.rotate(.73)
    fill('M-25-41H25V-22H6V56H-6V-22H-25Z')
    c.restore()
  }
  words('7–20', 117, 192, 44, 115, ink)
  c.lineJoin = c.lineCap = 'round'
  if (id === 'watch') {
    box(203, 62, 116, 116, 58, ink)
    box(212, 71, 98, 98, 49, satin)
    line('M261 80V85 M261 155V160 M221 120H226 M296 120H301', 6)
    line('M261 95V120L282 133', 10)
  } else if (id === mapperId) {
    line('M205 95Q220 64 254 76T316 88 M208 111Q213 97 230 93 M293 151Q307 149 317 132 M207 154Q226 147 247 161T316 154', 6)
    fill('M232 153L251 99L290 87L271 141Z')
    fill('M260 120L243 142L255 106Z M260 120L279 97L267 134Z', metal)
  } else {
    line('M238 135H228C195 135 200 91 228 92C232 48 289 54 291 91C320 89 326 135 296 135H284', 10)
    fill('M259 103H282L264 132H282L245 188L256 146H238Z', red)
  }
  words(String(number), 395, 181, 168, 100, red)
  // Fixed wear so a scratch stays put through a rotation or a second look.
  let seed = number
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  for (let i = 0; i < 1250; i++) {
    c.fillStyle = i % 3 ? '#341e1333' : '#fff5d362'
    c.fillRect(rand() * 512, rand() * 240, rand() * (i % 17 ? 4 : 45), .5 + rand() * 2)
  }
  c.restore()
  return label(canvas)
}

function label(canvas) {
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function attachInspectionMark(body, id) {
  const plate = plates.get(id)
  if (!plate) return
  const mount = body.children[0], { width, depth, metal, at } = plate, height = width * 240 / 512
  plate.print ??= new T.MeshPhongMaterial({ map: enamel(id, plate), alphaTest: .5, shininess: 10, specular: 0x131311 })
  const mark = new T.Mesh(new T.PlaneGeometry(width / 1000, height / 1000), plate.print)
  if (id === wireId) mark.userData.reel = true
  else mark.userData.imprint = true
  mark.position.fromArray(at).multiplyScalar(.001)
  if (id === 'watch') mark.quaternion.copy(mount.quaternion).invert()
  if (id === dialId) mark.rotateX(Math.PI / 2)
  else mark.rotateY(Math.PI)
  mount.add(mark)
  const back = new T.Mesh(new RoundedBoxGeometry((width + 1) / 1000, (height + 1) / 1000, depth / 1000, 2, .0015),
    new T.MeshPhongMaterial({ color: metal, shininess: 24 }))
  back.position.z = -depth / 2000 - .00008
  mark.add(back)
}
