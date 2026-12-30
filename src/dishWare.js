import * as T from 'three'
import { late } from './liquid.js'
import { merge, part, solid } from './foodParts.js'

// A small repeat of the transfer printed round the lip of the porcelain.
// The gold hairlines and the little sprays of flowers turn over with the rim.
function transfer(bowl) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 160
  const g = c.getContext('2d'), ink = bowl ? '#a52d26' : '#244a85', petal = bowl ? '#d74b3e' : '#5681b7'
  g.fillStyle = '#f4f0e6'
  g.fillRect(0, 0, c.width, c.height)
  for (const [y, h, paint] of [[0, 14, ink], [17, 2, '#c69945'], [103, 3, '#be9244'], [110, 5, ink], [120, 1, ink]]) {
    g.fillStyle = paint
    g.fillRect(0, y, c.width, h)
  }
  const daub = (x, y, w, h, a, paint) => {
    g.fillStyle = paint
    g.beginPath()
    g.ellipse(x, y, w, h, a, 0, 2 * Math.PI)
    g.fill()
  }
  const bloom = (x, y, size) => {
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3 + .25
      daub(x + Math.cos(a) * size, y + Math.sin(a) * size, size, size * .6, a, k % 2 ? petal : ink)
    }
    daub(x, y, size * .56, size * .56, 0, '#d6a741')
  }
  for (const x of [96, 288]) {
    for (const s of [-1, 1]) {
      g.strokeStyle = bowl ? '#637249' : '#486887'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x, 76)
      g.quadraticCurveTo(x + 36 * s, 88, x + 78 * s, 54)
      g.stroke()
      daub(x + 29 * s, 67, 13, 4, -.93 * s, g.strokeStyle)
      daub(x + 45 * s, 56, 12, 3, -1.2 * s, bowl ? '#8b9d60' : '#80a2b0')
      daub(x + 58 * s, 76, 13, 4, .22 * s, g.strokeStyle)
      daub(x + 80 * s, 52, 6, 4, -.7 * s, petal)
    }
    bloom(x, 56, 13)
    bloom(x - 31, 44, 5.5)
    daub(x + 28, 42, 4, 4, 0, '#cd963c')
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

// Height and radius in mm, and distance into the strip of print. The foot
// stands on a narrow unglazed ring. The well stays clear of the decoration.
export const plate = [[2, 0], [2, 40], [0, 41], [0, 45], [3, 46], [5, 51], [13, 60], [24, 68],
  [26, 71], [30, 95, 137], [31, 98, 53], [32.5, 99.5, 10], [33.5, 98.5, 0], [33, 97, 14],
  [28, 70, 149], [27, 68], [14, 57.5], [9, 50], [8.5, 46], [7, 0]]
const bowl = [[2, 0], [2, 26], [0, 27], [0, 31], [5, 34], [10, 45], [16, 54], [22, 61],
  [31, 67, 150], [50, 76.5, 28], [54, 77.5, 8], [55.5, 76.5, 0], [54.5, 75.5, 9],
  [51, 74.2, 30], [32, 64.5, 150], [23.5, 58], [16, 49], [10.5, 36], [9.5, 31], [8.5, 0]]
const well = (profile, n) => profile.slice(n).reverse().map(([y, r]) => [y * .001, r * .001])
export const insidePlate = well(plate, 14), insideBowl = well(bowl, 12)
const kept = new Map()
export function crockery(deep) {
  if (!kept.has(deep)) {
    const profile = deep ? bowl : plate
    const shape = new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(r, y)), 72).scale(.001, .001, .001)
    const { uv } = shape.attributes
    for (let i = 0; i < uv.count; i++) {
      const print = profile[i % profile.length][2] ?? 159
      uv.setXY(i, uv.getX(i) * (deep ? 6 : 8), 1 - print / 160)
    }
    const glaze = new T.MeshPhongMaterial({ userData: late, map: transfer(deep), shininess: 80, specular: 0x5d6664 })
    kept.set(deep, new T.Mesh(shape, glaze))
  }
  return kept.get(deep).clone()
}

// Pressed steel with a flattened handle and a rolled edge. Both tools have
// the same shank where the fingers close on them.
function handle(bend = 0) {
  const g = solid([[-55, 2.1], [-50, 2.2], [-37, 1.6], [-24, 1.4], [24, 2.1], [46, 3.4],
    [58, 4.2], [63, 3.7], [65.5, 2], [66, 0]],
  (x, y, z) => Math.abs(z) < 1 ? 0x71828b : Math.abs(x) < 1 && y > 29 ? 0xabb5b6 : 0xd7dcd9, 10).scale(.001, .001, .00054)
  // The spoon neck bends away from the fingers to meet the tilted lip.
  const p = g.attributes.position
  if (bend) for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - bend * T.MathUtils.smoothstep(-p.getY(i), .037, .055))
  return g
}
export const fork = food => merge([
  handle(),
  solid([[-62, 7], [-58, 7.2], [-54, 5], [-52, 2.1]], 0xbac6ca, 12).scale(.001, .001, .00014),
  ...[-1.5, -.5, .5, 1.5].map(k => solid([[-84, .23], [-78, .78], [-65, 1], [-62, 1.6], [-61, 2]],
    (x, y, z) => z > .4 ? 0xe0e4e1 : 0x8f9ca3, 6).scale(.001, .001, .00075).translate(k * .0036, 0, 0)),
  ...food,
])
export const spoon = food => merge([
  handle(.007),
  solid([[-7, 0], [-6.6, 4], [-5, 9], [-2, 13], [-.6, 14.5], [0, 14.5], [.3, 14.1], [-1.3, 12.8], [-4.6, 8], [-6.2, 0]],
    (x, y) => y > -1 ? 0xe2e6df : x > 8 ? 0x95a6b3 : 0xb9c4cb, 18)
    .scale(.001, .001, .021 / 14.5).rotateX(1.15).translate(0, -.072, .002),
  ...food,
])
