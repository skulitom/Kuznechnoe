import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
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

function painted(parts) {
  return mergeGeometries(parts.map(([geometry, colour]) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry, c = new T.Color(colour), n = flat.attributes.position.count, colours = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) c.toArray(colours, 3 * i)
    flat.deleteAttribute('uv')
    return flat.setAttribute('color', new T.BufferAttribute(colours, 3))
  }))
}
const box = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z)

// The screen looks back at whoever holds it. It is bright enough to see at night.
let phoneShape, screenShape
export function phoneHand() {
  phoneShape ??= painted([[box(.07, .146, .0085), 0x20262c], [box(.071, .147, .004, 0, 0, -.001), 0x39434b], [box(.02, .02, .003, -.02, .055, -.0055), 0x14181c]])
  screenShape ??= painted([
    [new T.PlaneGeometry(.0635, .137).translate(0, 0, .0046), 0xdfeaf0], [new T.PlaneGeometry(.0635, .05).translate(0, .043, .0049), 0x7fb4c9], [new T.PlaneGeometry(.0635, .012).translate(0, .063, .0051), 0x3c6f88],
    ...[0, 1, 2, 3, 4, 5].map(i => [new T.PlaneGeometry(.0165, .0165).translate(-.021 + .021 * (i % 3), -.005 - .024 * Math.floor(i / 3), .0051), [0xe0a24a, 0x5f9b63, 0xc86a5c, 0x5d7fb5, 0x8f76a8, 0x5aa6a0][i]]),
  ])
  const phone = new T.Group()
  phone.add(new T.Mesh(phoneShape, new T.MeshLambertMaterial({ userData: { held: true }, vertexColors: true })), new T.Mesh(screenShape, new T.MeshBasicMaterial({ vertexColors: true })))
  const hand = carryHand('edge', phone, 'of phone')
  hand.userData.wrist = new T.Vector3(.055, -.07, .03)
  return hand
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

// A flashlight in the fist, thumb ahead. Its lens glows while it is on.
let torchShape
export function torchHand() {
  if (!torchShape) {
    const tube = (r, top, h, y) => new T.CylinderGeometry(top, r, h, 14).translate(0, y, 0)
    torchShape = painted([[tube(.0155, .0155, .125, -.012), 0x2a3036], [tube(.016, .025, .024, .062), 0x2a3036], [tube(.0255, .0255, .016, .082), 0x39424a], [tube(.017, .017, .006, .03), 0xc9a24a]])
  }
  const model = new T.Mesh(torchShape, new T.MeshLambertMaterial({ userData: { held: true }, vertexColors: true })), lens = new T.Mesh(new T.CircleGeometry(.022, 18).rotateX(-Math.PI / 2).translate(0, .0905, 0), new T.MeshBasicMaterial({ color: 0xfff0c4 })), torch = new T.Group()
  torch.add(model, lens)
  const hand = carryHand('handle', torch, 'of torch')
  hand.userData.wrist = new T.Vector3(.039, -.04, .055)
  hand.userData.lens = lens
  return hand
}
