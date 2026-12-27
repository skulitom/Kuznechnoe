import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { carryHand } from './carryHand.js'

// Things that friends see in the hands of somebody who is busy on their own screen: the
// paper map, the phone and the open bag. They show no more than which of these it is.

// The town on the sheet, 1.8 km from edge to edge with north at the top, in tens of metres.
const town = {
  lakes: ['146 93 144 94 144 102 147 101 147 98 148 99 148 94 146 93', '117 80 119 71 116 67 109 74 113 74 111 78 115 89 117 80', '141 82 135 83 135 89 140 93 147 93 145 82 141 82', '125 11 123 18 121 19 122 11 117 9 113 11 111 16 98 25 101 34 112 41 124 42 121 34 124 33 124 30 131 25 134 19 129 12 133 12 133 9 130 5 124 6 125 11', '283 235 280 227 273 218 278 211 270 212 237 194 232 184 215 174 216 164 207 153 203 150 187 152 182 155 186 163 203 180 219 202 224 203 232 212 264 233 280 239 283 235'],
  small: ['8 94 38 111 44 118 55 119 62 122 66 125', '44 12 60 8 69 1', '69 1 70 8 62 27 63 42 61 50', '159 93 162 91 166 92 169 90 183 91', '33 64 23 56 26 44', '33 56 35 51 41 49 44 52 53 50 56 52 57 56', '132 118 135 115 140 113 149 130', '158 67 176 79 178 84 180 77 183 78', '-5 94 -4 88 9 81 5 74 5 68 7 67', '-5 94 11 91 25 95 30 95 31 92 26 82 27 73', '26 82 21 74 7 67', '172 5 165 10 152 36 144 50 140 54 136 61', '172 5 170 10 169 19 153 53 156 63'],
  roads: ['145 185 116 159 117 140 115 129 105 116 96 108 86 93', '24 0 23 17 32 52 34 56 58 78', '117 172 117 169 113 167 114 162', '58 78 75 81', '58 78 72 91 81 110 98 125 106 130 110 139 111 150 116 159', '98 90 94 94 99 100 105 116', '164 180 160 173 155 155 141 159', '182 148 181 145 174 142 166 135 166 125', '185 148 181 149 179 152 180 163 177 177 172 180 163 181 156 184', '156 184 153 182 152 179 144 168 141 159 140 145 132 118', '84 91 75 81 66 68 60 48', '60 48 55 32 50 21 44 12 40 0'],
  rails: ['107 162 99 149 88 141 54 134 7 117 -5 115', '130 185 120 181 115 176 108 165 98 142 92 136 71 119', '126 68 128 46 147 11 153 6 172 -3'],
  houses: ['64 67 3 5', '80 81 3 3', '108 110 3 7', '53 56 5 6', '59 70 4 7', '57 65 3 4', '106 104 3 6', '58 60 3 4', '78 78 3 3', '82 84 3 3', '67 73 3 4', '93 100 3 4', '100 88 5 5', '179 78 4 5', '183 115 8 3', '88 89 3 4', '49 78 4 4', '38 77 5 7', '154 15 5 6', '138 56 4 4', '47 100 5 6', '7 83 3 4', '-1 75 5 4', '3 78 3 4', '-1 89 6 4', '15 82 5 4', '17 69 3 3', '9 74 6 5', '19 84 8 6', '33 100 3 3', '40 99 7 6', '51 106 3 4', '18 43 9 2', '136 54 3 4'],
}

const across = 180, down = 180, sheetWidth = .6, sheetHeight = .42
// The outside of the sheet is plain, with the cover on one of its panels. It is seen from
// behind, so everything on it is drawn the other way round.
let cover
function outside() {
  if (cover) return cover
  const c = document.createElement('canvas'), wide = 512, high = 358
  c.width = wide
  c.height = high
  const g = c.getContext('2d'), panel = wide / 6, left = panel * 2
  g.fillStyle = '#efe9d8'
  g.fillRect(0, 0, wide, high)
  g.fillStyle = 'rgba(90,80,60,.16)'
  for (let i = 1; i < 6; i++) g.fillRect(panel * i - 1, 0, 2, high)
  // Water, woods and a red line on the cover.
  g.fillStyle = '#4f7f5b'
  g.fillRect(left, 0, panel, high)
  g.fillStyle = '#7db3cb'
  g.fillRect(left, high * .52, panel, high * .3)
  g.fillStyle = '#efe9d8'
  g.fillRect(left, high * .1, panel, high * .17)
  g.fillStyle = '#b5483c'
  g.fillRect(left, high * .3, panel, 7)
  g.save()
  g.translate(left + panel / 2, high * .205)
  g.scale(-1, 1)
  g.fillStyle = '#2f4a38'
  g.font = '700 14px sans-serif'
  g.textAlign = 'center'
  g.fillText('Кузнечное', 0, 0)
  g.restore()
  g.fillStyle = 'rgba(70,70,60,.3)'
  for (let i = 0; i < 15; i++) if (i % 5 !== 4) g.fillRect(panel * 3.14, 34 + 15 * i, panel * (.4 + .3 * ((i * 7) % 5) / 4), 3)
  cover = new T.CanvasTexture(c)
  cover.colorSpace = T.SRGBColorSpace
  return cover
}
let print
function printed() {
  if (print) return print
  const c = document.createElement('canvas'), wide = 512, high = 358
  c.width = wide
  c.height = high
  const g = c.getContext('2d'), k = wide / across, shift = (down * k - high) / 2
  const line = text => {
    const n = text.split(' ').map(Number)
    g.beginPath()
    for (let i = 0; i < n.length; i += 2) g[i ? 'lineTo' : 'moveTo'](n[i] * k, n[i + 1] * k - shift)
  }
  const stroke = (list, colour, width) => {
    g.strokeStyle = colour
    g.lineWidth = width
    for (const text of list) {
      line(text)
      g.stroke()
    }
  }
  g.fillStyle = '#cfdcb4'
  g.fillRect(0, 0, wide, high)
  g.lineJoin = g.lineCap = 'round'
  g.fillStyle = '#8fc0d6'
  for (const text of town.lakes) {
    line(text)
    g.fill()
  }
  stroke(town.lakes, '#5b93b1', 1.4)
  stroke(town.small, '#fffdf2', 2.2)
  stroke(town.roads, '#b98d4c', 5.4)
  stroke(town.roads, '#f6d98c', 3.4)
  stroke(town.rails, '#4b4a4c', 2.6)
  g.fillStyle = '#b98f7c'
  for (const text of town.houses) {
    const [x, z, w, d] = text.split(' ').map(Number)
    g.fillRect(x * k, z * k - shift, w * k, d * k)
  }
  // The white border of a printed sheet, and its worn folds.
  g.strokeStyle = '#f4f0e2'
  g.lineWidth = 18
  g.beginPath()
  g.rect(0, 0, wide, high)
  g.stroke()
  g.strokeStyle = 'rgba(90,80,60,.22)'
  g.lineWidth = 1.5
  for (let i = 1; i < 6; i++) {
    g.beginPath()
    g.moveTo(wide * i / 6, 0)
    g.lineTo(wide * i / 6, high)
    g.stroke()
  }
  print = new T.CanvasTexture(c)
  print.colorSpace = T.SRGBColorSpace
  print.anisotropy = 4
  return print
}

// Six folds across and one along. `open` goes from a folded strip to a spread sheet.
export function paperMap() {
  const folds = 6, sheet = new T.PlaneGeometry(1, 1, folds * 2, 4), p = sheet.attributes.position, flat = p.array.slice()
  const front = new T.Mesh(sheet, new T.MeshLambertMaterial({ userData: { held: true }, map: printed() })), rear = new T.Mesh(sheet, new T.MeshLambertMaterial({ userData: { held: true }, map: outside(), side: T.BackSide, emissive: 0x24221d })), map = new T.Group()
  map.add(front, rear)
  let shown
  map.userData.open = (open, stir = 0) => {
    const key = open.toFixed(2) + stir.toFixed(3)
    if (key === shown) return
    shown = key
    // Folded further, each panel leans more against the next.
    const lean = Math.acos(Math.max(.12, .985 * open)), panel = sheetWidth / folds
    for (let i = 0; i < p.count; i++) {
      const u = flat[3 * i], v = flat[3 * i + 1], at = (u + .5) * folds, fold = Math.floor(at + 1e-6), part = at - fold, zig = fold % 2 ? 1 - part : part
      p.setXYZ(i, Math.cos(lean) * u * sheetWidth, v * sheetHeight, Math.sin(lean) * panel * (zig - .5) + .03 * (1 - 4 * u * u) * open - .02 * Math.abs(v) + stir * Math.sin(5 * u + 3 * v))
    }
    p.needsUpdate = true
    sheet.computeVertexNormals()
  }
  map.userData.open(1)
  // Where a hand takes hold of each side.
  map.userData.edge = (side, open, out) => out.set(side * (Math.max(.12, .985 * open) * sheetWidth / 2 - .012), -.075, .0)
  return map
}

// Millimetres. The casing and its fittings share one draw, the lit part another.
function painted(parts, textured = false) {
  const tint = new T.Color()
  return mergeGeometries(parts.map(([geometry, colour]) => {
    const n = geometry.attributes.position.count, colours = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) tint.set(typeof colour === 'function' ? colour(i) : colour).toArray(colours, 3 * i)
    if (!textured) geometry.deleteAttribute('uv')
    geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
    return geometry.index ? geometry : mergeVertices(geometry)
  })).scale(.001, .001, .001)
}
const box = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z)
const casing = () => new T.MeshPhongMaterial({ userData: { held: true }, vertexColors: true, specular: 0x36393a, shininess: 35 })

// Turn the lens rims and the torch from a list of heights, radii and finishes.
function turn(profile, sides, reflect = false) {
  const g = new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(r, y)), sides)
  return [g, i => {
    const colour = profile[i % profile.length][2]
    if (!reflect || colour === 0xfffce1) return colour
    const angle = 2 * Math.PI * Math.floor(i / profile.length) / sides
    const glow = .72 + .22 * Math.sin(3 * angle) + .2 * Math.cos(6 * angle)
    return new T.Color(colour).multiplyScalar(glow)
  }]
}

// A miniature of the default home screen. Other walkers see the lake and
// the app icons, never the owner's time, progress or open page.
function homeScreen() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 224
  c.height = 480
  const g = c.getContext('2d')
  function rect(x, y, w, h, r, colour) {
    g.fillStyle = colour
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  function disk(x, y, r, colour) {
    g.fillStyle = colour
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  const sky = g.createLinearGradient(0, 0, 0, 292)
  for (const [at, colour] of [[0, '#18496c'], [.5, '#96d6da'], [.61, '#ffe69e'], [.62, '#85cdcf'], [.76, '#4caeba'], [1, '#092333']]) sky.addColorStop(at, colour)
  g.fillStyle = '#092333'
  g.fillRect(0, 0, 224, 480)
  g.fillStyle = sky
  g.fillRect(0, 0, 224, 292)
  disk(156, 132, 26, '#ffea9566')
  disk(156, 132, 18, '#fff5c8')
  // Two wooded shores and the reflection between them.
  for (let i = 0; i < 110; i++) {
    const x = 2.1 * i, dip = Math.sin(i * .029)
    rect(x, 131 + 26 * dip, 3, 48 - 26 * dip, 0, '#5899ac')
    const y = 161 + 10 * dip + 3 * Math.sin(i * 7)
    rect(x, y, 3, 180 - y, 0, '#216374')
  }
  for (let i = 0; i < 12; i++) rect(147 + 7 * Math.sin(2.7 * i), 182 + 3 * i, 17 + 12 * Math.cos(i), 1.5, .7, '#ffe69e')
  for (const side of [0, 1]) for (let i = 0; i < 10; i++) {
    const x = side ? 225 - i * 6 : i * 6, y = 113 + i * 7 + 20 * Math.sin(3.7 * i)
    g.fillStyle = '#062d39'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x - 14, 213 - i * 2)
    g.lineTo(x + 14, 213 - i * 2)
    g.fill()
  }
  rect(85, 7, 54, 12, 6, '#060c14')
  disk(131, 13, 3, '#263751')
  for (let i = 0; i < 4; i++) rect(18 + i * 4, 17 - 2 * i, 2.5, 3 + 2 * i, .8, '#fff')
  rect(188, 10, 16, 8, 2, '#fff')
  rect(204, 12, 2, 4, 1, '#fff')
  g.fillStyle = '#fff'
  g.font = 'bold 19px Arial, sans-serif'
  g.fillText('Кузнечное', 15, 48)
  const tiles = [
    ['Достижения', '#ec9d28', 'M-6-7H6Q6 3 0 3Q-6 3 -6-7M-6-5H-10Q-10 0 -5 0M6-5H10Q10 0 5 0M0 3V7M-5 8H5'],
    ['Кошки', '#ee6462', 'M-8-1V-8L-3-5Q0-6 3-5L8-8V-1Q11 8 0 8Q-11 8-8-1M-3 1V2M3 1V2M0 4V5'],
    ['Секреты', '#9762e9', 'M0-8A8 8 0 1 1-.1-8M-8 3Q-13 13 3 3Q14-5 8-6M-2 0H2'],
    ['Инвентарь', '#13acac', 'M-7 7V-2Q-7-7 0-7Q7-7 7-2V7ZM-3-7V-9H3V-7M-4 7V1H4V7'],
    ['Вершины', '#71a358', 'M-5 8V-8L7-3L-5 2'],
    ['Читы', '#e88738', 'M-10 5L-8-4Q-7-7-3-6H3Q7-7 8-4L10 5Q10 10 5 5H-5Q-10 10-10 5M-6-1H-2M-4-3V1M4-1H5'],
  ]
  g.font = 'bold 11px Arial, sans-serif'
  g.lineJoin = g.lineCap = 'round'
  for (const [i, [name, colour, icon]] of tiles.entries()) {
    const row = i > 3, x = row ? 10 : 10 + i % 2 * 106, y = row ? 372 + (i - 4) * 42 : 217 + (i >> 1) * 78
    rect(x, y, row ? 204 : 98, row ? 36 : 70, 12, row ? '#284052' : '#18364bea')
    g.fillStyle = '#f6fcff'
    g.fillText(name, x + (row ? 43 : 9), y + (row ? 22 : 57))
    g.save()
    g.translate(x + 23, y + (row ? 18 : 23))
    rect(-14, -14, 28, 28, 8, colour)
    g.strokeStyle = '#fff'
    g.lineWidth = 1.8
    if (typeof Path2D !== 'undefined') g.stroke(new Path2D(icon))
    g.restore()
  }
  rect(77, 466, 70, 3, 1.5, '#d8e4e8')
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function outline(w, h, r) {
  const path = new T.Shape(), a = w / 2 - r, b = h / 2 - r
  for (const [i, [x, y]] of [[a, b], [-a, b], [-a, -b], [a, -b]].entries()) path.absarc(x, y, r, i * Math.PI / 2, (i + 1) * Math.PI / 2)
  return path
}

// Rounded aluminium frame, dark glass, camera island and the side buttons.
// The display faces the holder (+Z). The back is seen from across the road.
function handset() {
  const plate = (w, h, r, z, depth) => new T.ExtrudeGeometry(outline(w, h, r), { curveSegments: 2, depth, bevelEnabled: false }).translate(0, 0, z)
  const port = (x, w, d) => new T.PlaneGeometry(w, d).rotateX(Math.PI / 2).translate(x, -73.5, 0)
  const parts = [
    [plate(70, 146.8, 9, -4.15, 9).translate(0, .1, 0), 0x596570],
    [new T.ShapeGeometry(outline(69.3, 146.2, 8.6), 2).rotateY(Math.PI).translate(0, 0, -4.25), 0x202830],
    [new T.ShapeGeometry(outline(69.4, 146.4, 8.7), 2).translate(0, 0, 4.95), 0x0c131d],
    [plate(21, 22, 4, -5.8, 1.7).translate(-20, 55, 0), 0x343d47],
    [box(1, 13, 2, 35, 18, 0), 0x889298],
    [box(1, 23, 2, -35, 27, 0), 0x889298],
    [port(0, 11, 2.5), 0x101417],
    [box(12, 1, .2, 0, 71.2, 4.95), 0x343c44],
  ]
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) parts.push([port(s * (10 + 2.2 * i), 1, 1.3), 0x141a1f])
    for (const y of [-56, 56]) parts.push([box(.5, 1.4, 7.2, s * 34.8, y, .1), 0x27313d])
  }
  const disk = (x, y, z, r, colour) => parts.push([new T.CircleGeometry(r, 10).rotateY(Math.PI).translate(x, y, z), colour])
  for (const [x, y] of [[-24, 59], [-16, 51]]) {
    const [lens, colour] = turn([[5.7, 4.8, 0x87919c], [6.5, 4.8, 0x87919c], [6.7, 4.2, 0x080c12],
      [6.8, 3, 0x233751], [6.9, 1.8, 0x0c1727], [6.9, 0, 0x0c1727]], 14)
    parts.push([lens.rotateX(-Math.PI / 2).translate(x, y, 0), colour])
    disk(x + .9, y + 1.4, -7, .57, 0xaacbe5)
  }
  disk(-15, 60, -5.95, 1.9, 0xe7d5ab)
  disk(-25, 50, -5.95, .72, 0x080c12)
  const glass = new T.ShapeGeometry(outline(63.5, 137, 6.5), 3), { position, uv } = glass.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / 63.5 + .5, position.getY(i) / 137 + .5)
  glass.translate(0, 0, 5.1).scale(.001, .001, .001)
  return [new T.Mesh(painted(parts), casing()), new T.Mesh(glass, new T.MeshBasicMaterial({ map: homeScreen() }))]
}

let phoneParts
export function phoneHand() {
  phoneParts ??= handset()
  const phone = new T.Group()
  for (const part of phoneParts) phone.add(part.clone())
  return carryHand('edge', phone, 'phone')
}

// An open canvas bag, held by its rim.
let bagShape
export function openBag() {
  if (!bagShape) {
    const wide = .15, deep = .075, high = .22, rows = 7, columns = 22, at = [], colours = [], index = [], canvas = new T.Color(0x5f6a4c), lining = new T.Color(0x2e3426), leather = new T.Color(0x6b4a33)
    for (const inside of [0, 1]) for (let r = 0; r < rows; r++) for (let i = 0; i < columns; i++) {
      const a = i / columns * 2 * Math.PI, t = r / (rows - 1), round = .82 + .18 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + .018 * Math.sin(5 * a + 4 * t), squash = 2 / 3.2
      const x = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** squash, z = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** squash, k = round * (inside ? .95 : 1)
      at.push(x * wide * k, -high * (1 - t) + (inside && !r ? .012 : 0), z * deep * k)
      const c = inside ? lining : t > .9 ? leather : canvas
      colours.push(c.r, c.g, c.b)
    }
    for (const inside of [0, 1]) for (let r = 0; r < rows - 1; r++) for (let i = 0; i < columns; i++) {
      const o = inside * rows * columns, a = o + r * columns + i, b = o + r * columns + (i + 1) % columns, c = a + columns, d = b + columns
      if (inside) index.push(a, c, b, b, c, d)
      else index.push(a, b, c, b, d, c)
    }
    for (const inside of [0, 1]) for (let i = 1; i < columns - 1; i++) {
      const o = inside * rows * columns
      if (inside) index.push(o, o + i, o + i + 1)
      else index.push(o, o + i + 1, o + i)
    }
    bagShape = new T.BufferGeometry()
    bagShape.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    bagShape.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    bagShape.setIndex(index)
    bagShape.computeVertexNormals()
  }
  return new T.Mesh(bagShape, new T.MeshLambertMaterial({ userData: { held: true }, vertexColors: true, side: T.DoubleSide }))
}

// A single wrap for all the lathed parts. The pattern on the grip is cut
// in two directions, with much finer straight fluting on the focus ring.
function knurling() {
  const pixels = new Uint8Array(128 * 256 * 4).fill(255)
  for (let y = 0; y < 256; y++) {
    const height = y * 165 / 256 - 74.5
    const grip = height > -59 && height < 21, ring = height > 76 && height < 84
    if (!grip && !ring && Math.abs(height + 69) > 2) continue
    for (let x = 0; x < 128; x++) {
      const a = (x + y) % 8, b = (256 + x - y) % 8
      const shade = grip ? (a < 2 || b < 2 ? 105 : a === 2 || b === 2 ? 255 : 186) : x % 4 < 2 ? 120 : 255
      pixels.fill(shade, (128 * y + x) * 4, (128 * y + x) * 4 + 3)
    }
  }
  const map = new T.DataTexture(pixels, 128, 256)
  map.wrapS = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// The reflector and bulb share the bright material. The beam on the other
// walker's screen starts at the tip of the lens, 90.5 mm along +Y.
function flashlight() {
  const dark = 0x15191b, metal = 0x3d464b, enamel = 0x293036, brass = 0xc9a24a
  // Screw-off tail cap, grip and a brass collar below the ridged slide switch.
  const parts = [
    turn([[-74.5, 0, dark], [-74.5, 13.8, dark], [-72, 16, metal], [-65, 16, enamel],
      [-64, 15, dark], [-63, 15.5, 0x495158], [25, 15.5, metal], [27, 17, dark], [27.5, 17, brass],
      [32.5, 17, brass], [33, 16, dark], [50, 16, enamel], [54, 17.4, metal]], 14),
    [box(11, 17, 3.5, 0, 41.5, 15.2), dark],
    [box(9, 10, 2.6, 0, 44, 17.3), 0x596166],
  ]
  for (let i = 0; i < 3; i++) parts.push([box(8, 1, 1, 0, 41.5 + i * 2.5, 18.7), 0x282e30])
  const head = turn([[53, 17, metal], [68, 23.5, enamel], [71, 24.5, metal], [73, 24, dark],
    [74, 25.5, metal], [85.5, 25.5, metal], [86.5, 25, dark], [88.5, 25.5, metal], [90, 24.5, 0x899091],
    [90, 22.2, dark], [88.5, 22, dark]], 20)
  const mirror = turn([[89, 22.3, 0xb6c4c7], [89, 21, 0xfff9de], [87, 18, 0xd7d8cc], [81, 10, 0xffe399],
    [79, 6, 0x9c7547], [81, 4.8, 0xffc455], [88, 4, 0xfffce1], [90.5, 1.6, 0xfffce1], [90.5, 0, 0xfffce1]], 20, true)
  // Keep the original fourteen-sided head's width as well as its depth.
  for (const [geometry] of [head, mirror]) geometry.scale(Math.cos(Math.PI / 14), 1, 1)
  const body = painted([...parts, head], true), { position, uv } = body.attributes, finish = casing()
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) + .0745) / .165)
  finish.map = knurling()
  return [new T.Mesh(body, finish),
    new T.Mesh(painted([mirror]), new T.MeshBasicMaterial({ vertexColors: true }))]
}

// Fold the printed edge of the wrapper over the outside of the rim. Its
// pleats catch a different strip of light as the player turns the torch.
function reflector() {
  const profile = [
    [83, 25.7, 0x722c28], [84, 26.7, 0xe7b14a], [86, 26.9, 0xca4841], [90, 26.9, 0xba352c],
    [92, 27, 0xffcf69], [94, 27.5, 0xbac2c3], [104, 31.3, 0x7f8c99], [105, 31.5, 0xf9f6dc],
    [105, 30.1, 0xabb5bd], [96, 25, 0xfffff8], [90.2, 22, 0xc1c9ce],
  ]
  const foil = turn(profile, 40, true), g = foil[0], p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 94 || Math.floor(i / profile.length) % 2) continue
    p.setXYZ(i, p.getX(i) * .964, p.getY(i), p.getZ(i) * .964)
  }
  g.computeVertexNormals()
  const mesh = new T.Mesh(painted([foil]), casing())
  mesh.name = 'reflector'
  return mesh
}

// The shoulder of a cut bottle clips over the foil. An open mouth leaves
// the long beam intact while the ridges scatter light to the sides.
function diffuser() {
  const sleeve = turn([
    [101, 32, 0x216985], [102, 33, 0x3e99aa], [106, 33, 0x54b4b7], [107, 32, 0xacdedb],
    [109, 32, 0xd6f3ef], [111, 30.5, 0x90cfdb], [113, 32, 0xecfff7], [115, 32, 0xc4e6e6],
    [119, 31, 0xb2e5e5], [126, 25, 0xe2fff9], [129, 21, 0x79bfc7], [130, 21, 0x75b8c4],
    [130, 19, 0xe3fffe],
  ], 32)
  const mesh = new T.Mesh(painted([sleeve]), new T.MeshPhongMaterial({
    vertexColors: true, transparent: true, opacity: .7, side: T.DoubleSide, specular: 0xb8dfeb, shininess: 60,
  }))
  mesh.name = 'diffuser'
  return mesh
}

let torchParts, foil, sleeve
export function torchHand(grade = 0) {
  torchParts ??= flashlight()
  const torch = new T.Group(), lens = torchParts[1].clone()
  torch.add(torchParts[0].clone(), lens)
  const hand = carryHand('wrap', torch, 'torch')
  hand.userData.lens = lens
  if (grade >= 1) torch.add((foil ??= reflector()).clone())
  if (grade >= 2) torch.add((sleeve ??= diffuser()).clone())
  return hand
}
