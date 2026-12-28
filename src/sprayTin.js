import * as T from 'three'
import { paintLater } from './latePaint.js'
import { cans, canTall } from './sprayPlan.js'

// An old enamel tin with rolled rims, a small dent and years of wear. The
// back is the plain colour of the paintwork it hides beside, and only the
// front has a label. Origin at the base, nozzle and label ends at -Z and +Z.
export const nozzle = [0, .1905, -.0098]
const travel = .00265

const { PI, sin, cos, hypot, exp } = Math
const sides = 32
const width = 768, height = 640, sheet = 552 // pixels of the wrapped body
const bottom = .007, top = .1565
const swatch = { steel: 575, coat: 600, cream: 624 }
const labels = { sprayRed: 'КРАСНАЯ', sprayBlue: 'СИНЯЯ', sprayGreen: 'ЗЕЛЁНАЯ' }

function* paintTin(g, can) {
  let seed = 311 + 97 * cans.indexOf(can)
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const tint = (hex, k) => '#' + new T.Color(hex).multiplyScalar(k).getHexString()
  const coat = tint(can.coat, 1)
  // Bare steel, enamel and plastic for the rims, shoulder, cap and nozzle.
  for (const [y, colour] of [[swatch.steel, '#7b7d78'], [swatch.coat, coat], [swatch.cream, '#c9c0a6']]) {
    g.fillStyle = colour
    g.fillRect(0, y - 14, width, 26)
    for (let i = 0; i < 120; i++) {
      g.fillStyle = rand() < .6 ? '#0000000b' : '#ffffff08'
      g.fillRect(rand() * width, y - 14, 4 + rand() * 40, 26)
    }
  }
  g.fillStyle = '#6d452e4a'
  for (let i = 0; i < 26; i++) g.fillRect(rand() * width, swatch.steel - 14 + rand() * 20, 2 + rand() * 14, 1 + rand() * 5)

  yield
  g.save()
  g.beginPath()
  g.rect(0, 0, width, sheet)
  g.clip()
  g.fillStyle = coat
  g.fillRect(0, 0, width, sheet)
  // Uneven fading in soft upright bands.
  for (let i = 0; i < 46; i++) {
    const x = rand() * width, w = 20 + rand() * 90
    const fade = g.createLinearGradient(x, 0, x + w, 0), tone = rand() < .5 ? '0,0,0' : '255,244,220'
    fade.addColorStop(0, `rgba(${tone},0)`)
    fade.addColorStop(.5, `rgba(${tone},.035)`)
    fade.addColorStop(1, `rgba(${tone},0)`)
    g.fillStyle = fade
    g.fillRect(x, 0, w, sheet)
  }

  // The label: faded cream ink, a pine shore and plain lettering.
  const middle = width / 2, half = 172, cream = '#d3c8a9', ink = tint(can.coat, .3)
  g.fillStyle = cream
  g.fillRect(middle - half, 34, 2 * half, 122)
  g.fillRect(middle - half, 408, 2 * half, 102)
  g.fillStyle = tint(can.paint, .95)
  g.fillRect(middle - half, 164, 2 * half, 236)
  g.save()
  g.beginPath()
  g.arc(middle, 282, 100, 0, 2 * PI)
  g.clip()
  g.fillStyle = cream
  g.fillRect(middle - 100, 182, 200, 200)
  g.fillStyle = tint(can.coat, .55)
  g.beginPath()
  g.moveTo(middle - 110, 322)
  g.quadraticCurveTo(middle - 40, 292, middle + 10, 314)
  g.quadraticCurveTo(middle + 60, 330, middle + 110, 306)
  g.lineTo(middle + 110, 390)
  g.lineTo(middle - 110, 390)
  g.fill()
  for (const [x, y, k] of [[-52, 318, 1.05], [-16, 312, .8], [46, 322, 1.25], [74, 316, .72]]) {
    for (let tier = 0; tier < 4; tier++) {
      g.beginPath()
      g.moveTo(middle + x, y - (100 - 20 * tier) * k)
      g.lineTo(middle + x + (13 + 6 * tier) * k, y - (56 - 19 * tier) * k)
      g.lineTo(middle + x - (13 + 6 * tier) * k, y - (56 - 19 * tier) * k)
      g.fill()
    }
  }
  g.strokeStyle = cream
  g.lineWidth = 4
  for (const y of [340, 354, 367]) {
    g.beginPath()
    g.moveTo(middle - 60 + (y % 5) * 9, y)
    g.lineTo(middle + 34 + (y % 7) * 6, y)
    g.stroke()
  }
  g.restore()
  g.fillStyle = ink
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const text = (words, y, size, limit) => {
    g.font = `bold ${size}px "Arial Narrow", Arial, sans-serif`
    g.fillText(words, middle, y, limit)
  }
  text('ЭМАЛЬ', 90, 92, 300)
  text('АЭРОЗОЛЬНАЯ', 141, 21, 250)
  text(labels[can.id], 445, 62, 300)
  text('ПФ-115 · 520 мл · ОГНЕОПАСНО', 492, 20, 316)

  yield
  // Dirt settles into the ink. The can has been knocked about most along
  // its two edges, where the enamel has chipped to primer and steel.
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${rand() < .6 ? '58,46,34' : '225,214,190'},${.03 + .09 * rand()})`
    g.beginPath()
    g.ellipse(rand() * width, rand() * sheet, 1 + rand() * 12, 1 + rand() * 5, rand() * PI, 0, 2 * PI)
    g.fill()
  }
  yield
  function chip(x, y, r) {
    for (const [k, colour] of [[1.25, tint(can.coat, .5)], [1, '#8b8a83'], [.45, '#6a4a34']]) {
      g.fillStyle = colour
      g.beginPath()
      for (let j = 0; j < 9; j++) {
        const a = j * 2 * PI / 9, d = r * k * (.62 + .5 * rand())
        g.lineTo(x + cos(a) * d * 1.5, y + sin(a) * d * .8)
      }
      g.fill()
    }
  }
  for (let i = 0; i < 34; i++) chip(rand() * width, rand() ** 2 * 12, 2 + rand() * 6)
  for (let i = 0; i < 44; i++) chip(rand() * width, sheet - rand() ** 2 * 16, 2 + rand() * 7)
  for (let i = 0; i < 13; i++) chip(rand() * width, 60 + rand() * 440, 1.2 + rand() * 3.4)
  g.lineCap = 'round'
  for (let i = 0; i < 17; i++) {
    const x = rand() * width, y = 30 + rand() * (sheet - 90), a = 1.1 + rand() * .9, d = 12 + rand() * 52
    g.strokeStyle = rand() < .6 ? 'rgba(168,166,156,.62)' : tint(can.coat, .62)
    g.lineWidth = .8 + rand() * 1.4
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + cos(a) * d, y + sin(a) * d)
    g.stroke()
  }
  // The soldered seam runs down the back, with rust creeping out of it.
  g.fillStyle = tint(can.coat, .66)
  g.fillRect(0, 0, 3, sheet)
  g.fillRect(width - 3, 0, 3, sheet)
  for (let i = 0; i < 30; i++) {
    const y = sheet - rand() ** 1.6 * sheet, w = 2 + rand() * 7
    g.fillStyle = `rgba(116,66,38,${.2 + .4 * rand()})`
    for (const x of [0, width]) {
      g.beginPath()
      g.ellipse(x, y, w, 3 + rand() * 12, 0, 0, 2 * PI)
      g.fill()
    }
  }
  // Fresh paint has run down from the shoulder.
  g.fillStyle = tint(can.paint, 1.08)
  for (const [x, d, w] of [[middle - 118, 44, 8], [middle - 99, 23, 6], [middle + 71, 31, 7], [middle + 210, 25, 6]]) {
    g.beginPath()
    g.roundRect(x, -10, w, d + 10, w / 2)
    g.arc(x + w / 2, d, w * .68, 0, 2 * PI)
    g.fill()
  }
  g.restore()
}
// Seen from close by only, so it is painted in a pause of the walk.
function drawTin(can) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const map = new T.CanvasTexture(canvas)
  map.wrapS = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  paintLater(map, paintTin(canvas.getContext('2d'), can))
  return map
}

// Smooth strips of [height, radius], with a hard edge between them.
function shape(capped, turn) {
  const positions = [], normals = [], uvs = [], faces = []
  let button
  // Where it was once dropped: [angle, height, size, depth].
  const dents = [[2.5, .031, .013, .0021], [5.35, .124, .011, .0016]]
  const dent = (a, y) => dents.reduce((sum, [b, h, size, depth]) => {
    const across = Math.atan2(sin(a - b), cos(a - b)) * .033
    return sum + depth * exp(-(across * across + (y - h) ** 2) / (size * size))
  }, 0)
  function strip(points, row, socket = false) {
    const first = positions.length / 3
    points.forEach(([y, r], i) => {
      const [y0, r0] = points[Math.max(0, i - 1)], [y1, r1] = points[Math.min(points.length - 1, i + 1)]
      const length = hypot(y1 - y0, r1 - r0), out = (y1 - y0) / length, up = (r0 - r1) / length
      for (let j = 0; j <= sides; j++) {
        const a = j * 2 * PI / sides, c = cos(a), s = sin(a)
        let d = 0, across = 0, along = 0
        if (row == null) {
          d = dent(a, y)
          across = (dent(a + .01, y) - dent(a - .01, y)) / (.02 * r)
          along = (dent(a, y + .0005) - dent(a, y - .0005)) / .001
        }
        // The insert sits in a flat cut in the moulded button. Leave space
        // behind the orifice so the plastic doesn't fill the recessed jet.
        const cut = socket && Math.abs(y - nozzle[1]) < .0053 && s * r < -.0072
        positions.push(c * (r - d), y, cut ? -.0072 : s * (r - d))
        const nx = c * out - s * across, ny = up + along, nz = s * out + c * across, n = hypot(nx, ny, nz)
        if (cut) normals.push(0, 0, -1)
        else normals.push(nx / n, ny / n, nz / n)
        uvs.push(.75 - j / sides + turn, row == null ? 1 - sheet / height * (top - y) / (top - bottom) : 1 - row / height)
      }
    })
    for (let i = 0; i + 1 < points.length; i++) for (let j = 0; j < sides; j++) {
      const k = first + i * (sides + 1) + j, m = k + sides + 1
      faces.push(k, m, k + 1, k + 1, m, m + 1)
    }
  }
  const { steel, coat, cream } = swatch
  strip([[.002, .029], [.0004, .031], [.001, .0333], [.0035, .0342], [.006, .0338], [bottom, .033]], steel)
  strip(Array.from({ length: 13 }, (_, i) => [bottom + (top - bottom) * i / 12, .033]), null)
  strip([[top, .033], [.158, .0339], [.16, .0342], [.1618, .0338], [.1625, .0325]], steel)
  strip([[.1625, .0325], [.1655, .0312], [.1688, .0278], [.171, .0225], [.172, .0165]], steel)
  if (capped) {
    strip([[.1622, .0318], [.1634, .0322], [.1655, .0322], [.1662, .0314], [.167, .0318], [.198, .0303],
      [.2022, .029], [.2044, .026], [canTall, .024], [canTall, .022], [.2042, .021], [.2041, 0]], coat)
  } else {
    strip([[.1712, .0168], [.1745, .0172], [.1762, .016], [.1755, .0142], [.1725, .0128], [.172, .004]], steel)
    strip([[.172, .0042], [.173, .0055], [.1745, .0055], [.175, .0044], [.1768, .0044]], cream)
    button = positions.length
    strip([[.1768, .0044], [.1768, .0082], [.1785, .0094], [.18, .0094], [.1805, .009], [.181, .0093],
      [.1838, .0093], [.1854, .0093], [.1953, .0091], [.1974, .0084], [.1985, .0077], [.199, .0069]], cream, true)
    // A shallow thumb hollow with raised concentric grip ridges.
    strip([[.199, .0069], [.199, .0063], [.1984, .0056], [.1982, .005], [.1986, .0046], [.1981, .0041],
      [.198, .0033], [.1984, .0029], [.1979, .0024], [.1978, 0]], cream)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(faces)
  if (!capped) {
    // The button slides down over the valve stem. Only its vertices move,
    // with an independent weight on each can sharing this geometry.
    const down = new Float32Array(positions)
    for (let i = button + 1; i < down.length; i += 3) down[i] -= travel
    geometry.morphAttributes.position = [new T.BufferAttribute(down, 3)]
  }
  return geometry
}

const shapes = {}, skins = {}
function skin(id) {
  if (!skins[id]) {
    const can = cans.find(c => c.id === id)
    // The checks that run without a page have nothing to draw on.
    const map = typeof document === 'undefined' ? null : drawTin(can)
    skins[id] = new T.MeshPhongMaterial({ map, color: map ? 0xffffff : can.coat, specular: 0x2b2a27, shininess: 26 })
    skins[id].userData.unpainted = true
  }
  return skins[id]
}

// Radial profiles in millimetres from the spray origin. The painted lip
// surrounds a dark insert and the narrow passage recessed inside it.
function jet(profile, painted) {
  const geometry = new T.LatheGeometry(profile.map(([r, depth]) => new T.Vector2(r * .001, -depth * .001)), 20)
  const color = new T.Color(), colors = []
  for (let i = 0; i < geometry.attributes.position.count; i++) {
    const [, , light] = profile[i % profile.length]
    const a = 2 * PI * Math.floor(i / profile.length) / 20
    const stain = painted ? 1 + .16 * sin(5 * a) + .13 * cos(7 * a) : 1
    color.setScalar(light * stain)
    colors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geometry.rotateX(-PI / 2).translate(...nozzle)
}

let hole
const rings = {}
function opening(id) {
  hole ??= [
    jet([[2, .73, .54], [1.77, .46, 1], [.98, .41, .77], [.56, .59, .35], [.43, 1.85, .05], [0, 1.9, .05]], false),
    jet([[4.2, 2.82, .48], [4.4, 1.12, .93], [4.14, .46, 1.18], [3.45, .12, .92], [2.62, 0, 1.13],
      [2.23, .12, .94], [1.92, .4, .67], [1.92, .83, .39]], true),
  ]
  rings.dark ??= new T.MeshPhongMaterial({ color: 0x49443c, vertexColors: true, shininess: 14, specular: 0x181716 })
  rings[id] ??= new T.MeshPhongMaterial({ color: cans.find(c => c.id === id).paint, vertexColors: true, shininess: 36, specular: 0x43403c })
  for (const material of [rings.dark, rings[id]]) material.userData.unpainted = true
  return [new T.Mesh(hole[0], rings.dark), new T.Mesh(hole[1], rings[id])]
}

// A knurled collar below the jet, with enamel strokes of three widths.
// Only the first-person tin needs this close-up detail.
let collar
export const collarY = .182
export const capTurn = PI / 6
export function selectorRing() {
  if (!collar) {
    const profile = [[9, -3.3], [11.9, -3.3], [13, -2.3], [13, 2.3], [11.9, 3.3], [9, 3.3]]
    const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r * .001, y * .001)), 96)
    const p = shape.attributes.position, colors = [], c = new T.Color()
    for (let i = 0; i < p.count; ++i) {
      const j = Math.floor(i / profile.length), a = j > 48 ? j - 96 : j
      const ridge = j % 2 && Math.abs(p.getY(i)) < .003
      if (ridge) p.setXYZ(i, p.getX(i) * 1.06, p.getY(i), p.getZ(i) * 1.06)
      const mark = a === 8 || Math.abs(a) < 2 || Math.abs(a + 8) < 4
      c.setHex(mark ? 0xffc44a : 0x383b3b).multiplyScalar(ridge ? 1.15 : .72)
      colors.push(c.r, c.g, c.b)
    }
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    shape.computeVertexNormals()
    const material = new T.MeshPhongMaterial({ vertexColors: true, shininess: 20, specular: 0x35322b })
    material.userData.unpainted = true
    collar = { shape, material }
  }
  return new T.Mesh(collar.shape, collar.material)
}

// Turn the label without moving the nozzle.
export function canModel(id, capped = false, turn = 0) {
  const tin = new T.Mesh(shapes[capped + ':' + turn] ??= shape(capped, turn / (2 * PI)), skin(id))
  if (!capped) {
    const [jet, lip] = opening(id)
    tin.add(jet, lip)
    tin.userData.press = amount => {
      tin.morphTargetInfluences[0] = amount
      jet.position.y = lip.position.y = -travel * amount
      return lip.position.y
    }
  }
  return tin
}
