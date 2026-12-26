import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { crackerFinishes, owlTube, petardFront } from './crackerArt.js'

// Everything small shares one sheet: the box, the wrap of the big tube and a
// strip of plain colours. Origins are at the grip, with the lit end up.
const sheet = [512, 512]
const swatches = {
  dark: '#6f2a24', burnt: '#38302c', teal: '#167f7a', black: '#1b1922', pink: '#ae184b',
  steel: '#b9bcc0', lighter: '#2479ab', cream: '#efe3c8', brass: '#bc9046',
}
const names = Object.keys(swatches)
const regions = {
  front: [0, 0, 218, 320], tube: [224, 0, 256, 256], strike: [0, 330, 40, 180],
  wrap: [50, 378, 101, 128], tip: [402, 454, 106, 54], cord: [224, 264, 46, 68],
  fold: [278, 264, 66, 66], flap: [402, 378, 106, 68], tank: [158, 378, 116, 128],
  shield: [283, 378, 108, 128],
}
const uv = ([x, y, w, h]) => [(x + 1) / sheet[0], 1 - (y + h - 1) / sheet[1], (w - 2) / sheet[0], (h - 2) / sheet[1]]
const swatch = id => [60 + 34 * names.indexOf(id), 340, 30, 30]

let shared
export function crackerMaterial() {
  if (shared) return shared
  shared = new T.MeshLambertMaterial({ color: 0xffffff })
  shared.userData.unpainted = true
  if (typeof document === 'undefined') return shared
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = sheet
  const g = canvas.getContext('2d')
  petardFront(g, ...regions.front)
  owlTube(g, ...regions.tube)
  crackerFinishes(g, regions)
  // The brown striking strip, already scratched a few times.
  const [x, y, w, h] = regions.strike
  g.fillStyle = '#5d3227'
  g.fillRect(x, y, w, h)
  for (let i = 0; i < 700; i++) {
    g.fillStyle = i % 3 ? '#7d4a38' : '#3d1f19'
    g.fillRect(x + (i * 17.3) % w, y + (i * 61.7) % h, 1.6, 1.6)
  }
  g.strokeStyle = '#d8b48a77'
  for (let i = 0; i < 7; i++) {
    g.beginPath()
    g.moveTo(x + 5 + i * 5, y + 12 + (i * 47) % 60)
    g.lineTo(x + 9 + i * 4, y + 90 + (i * 31) % 70)
    g.stroke()
  }
  for (const id of names) {
    const [a, b, c, d] = swatch(id)
    g.fillStyle = swatches[id]
    g.fillRect(a - 2, b - 2, c + 4, d + 4)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  shared.map = map
  return shared
}

// Move a part's own 0–1 texture square onto its place on the sheet.
function skin(geometry, region) {
  const at = geometry.attributes.uv, [u, v, w, h] = uv(typeof region === 'string' ? regions[region] ?? swatch(region) : region)
  for (let i = 0; i < at.count; i++) at.setXY(i, u + at.getX(i) * w, v + at.getY(i) * h)
  return geometry
}
const { sin, cos, PI } = Math
const face = (w, h, region, move) => skin(move(new T.PlaneGeometry(w, h)), region)
const block = (x, y, z, w, h, d, region) => skin(new T.BoxGeometry(w, h, d).translate(x, y, z), region)
// Turn a section, given in millimetres, from the bottom upwards.
const turned = (profile, region, n = 24) => skin(new T.LatheGeometry(
  profile.map(([y, r]) => new T.Vector2(r * .001, y * .001)), n), region)

// The yellow coating is first in the index buffer, in rows from the tip
// down. Removing those rows reveals irregular dark ash without a second draw.
const rows = 12, sides = 18
function strikingHead(ash) {
  const shape = new T.CylinderGeometry(1, 1, 1, sides, rows, true)
  const p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / (sides + 1)), a = (i % (sides + 1)) * 2 * PI / sides
    const grain = sin(a * 7 + row * 3.7) * cos(a * 3 + row * 2.1)
    const rim = [0, 4.6, 6, 6.55][row] ?? 6.84 + .12 * sin(row)
    const r = row ? rim + grain * .23 - (ash ? .51 : 0) : .01
    p.setXYZ(i, r * sin(a), 37 - row + grain * .15 - (ash ? .48 : 0), r * cos(a))
  }
  shape.rotateY(PI).scale(.001, .001, .001).computeVertexNormals()
  return skin(shape, ash ? 'burnt' : 'tip')
}
function petard() {
  return [
    strikingHead(false), strikingHead(true),
    skin(new T.CylinderGeometry(.0064, .0064, .0592, 22, 1, true).rotateY(PI).translate(0, -.0044, 0), 'wrap'),
    turned([[-27, 0], [-27, 5.3], [-34, 5.3], [-34, 5.7]], 'dark'),
    turned([[-34, 5.7], [-34, 6.25], [-33.55, 6.5]], 'cream'),
    turned([[24.5, 6.44], [25.1, 7.18], [25.8, 7.18], [26, 6.6]], 'dark'),
  ]
}

function owl() {
  // A folded paper overwrap gathers towards the cord. Keep the lettering
  // centred on both broad views, with the glue seam off to one side.
  const folded = turned([[46.5, 20.6], [47.2, 21.4], [55.7, 21.4], [57.2, 20.6],
    [57.7, 17.6], [57.2, 10], [58.4, 5.6]], 'fold', 44)
  const p = folded.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), radius = Math.hypot(x, z)
    const fold = cos(11 * Math.atan2(x, z) + 140 * radius)
    const inset = Math.max(0, 1 - radius / .021)
    const pinch = 1 + fold * (.007 + inset * .09)
    p.setXYZ(i, x * pinch, y + .001 * fold * inset, z * pinch)
  }
  folded.computeVertexNormals()
  return [
    skin(new T.CylinderGeometry(.0205, .0205, .108, 32, 1, true)
      .rotateY(-PI / 2).translate(0, -.002, 0), 'tube'),
    turned([[-55.8, 0], [-55.8, 17.8], [-57, 18.6], [-57, 20.6],
      [-56, 21.2], [-52.6, 21.2], [-52, 20.5]], 'black', 32),
    turned([[-57, 18.5], [-57, 19.4], [-56.8, 19.8]], 'brass', 32),
    folded,
    turned([[46.2, 20.5], [46.8, 21.5], [47.9, 21.5], [48.1, 21.3]], 'pink', 32),
    turned([[57, 7.6], [58.7, 6.2], [59.6, 4], [59.5, 1.7]], 'dark'),
  ]
}

function strikerBox() {
  const w = .064, h = .094, d = .042
  // A recessed chipboard drawer sits just inside the printed sleeve.
  const pieces = [block(0, 0, 0, w - .0004, h - .0018, d - .0004, 'dark')]
  for (const s of [-1, 1]) {
    pieces.push(
      face(w, h, 'front', g => g.rotateY(s > 0 ? 0 : PI).translate(0, 0, s * d / 2)),
      face(d, h, 'teal', g => g.rotateY(s * PI / 2).translate(s * w / 2, 0, 0)),
      face(.032, .086, 'cream', g => g.rotateY(s * PI / 2).translate(s * .03225, 0, 0)),
      face(.0302, .0846, 'strike', g => g.rotateY(s * PI / 2).translate(s * .0325, 0, 0)),
      face(.061, .039, 'flap', g => g.rotateX(-s * PI / 2).translate(0, s * .04625, 0)),
    )
    for (const side of [-1, 1]) {
      pieces.push(block(0, s * .0466, side * .0206, w, .0008, .00075, 'cream'),
        block(side * .0316, s * .0466, 0, .00076, .0008, d - .0016, 'cream'))
    }
  }
  return pieces
}

function lighter() {
  // The moulded tank has a flattened oval section, with a welded foot.
  const oval = (width, depth, y, h, color) => {
    const shape = new T.CylinderGeometry(1, 1, h, 32).rotateY(PI)
    const { position: p, uv } = shape.attributes
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i), z = p.getZ(i), x = Math.sign(t) * Math.abs(t) ** .55
      p.setXYZ(i, x * width / 2, y + p.getY(i), z * depth / 2)
      // Lay the stamped name flat across the front, even on the broad face.
      const u = uv.getX(i)
      if (color === 'tank') uv.setX(i, z >= 0 ? .5 + .365 * x : u < .5 ? u * .54 : 1 - (1 - u) * .54)
    }
    shape.computeVertexNormals()
    return skin(shape, color)
  }
  const pieces = [
    oval(.024, .013, .002, .064, 'tank'),
    oval(.0237, .013, -.0301, .0018, 'lighter'),
    oval(.0245, .0135, .0358, .0038, 'cream'),
    oval(.0241, .0133, .038, .001, 'burnt'),
    block(-.007, .043, 0, .0085, .01, .0102, 'lighter'),
    // A rolled wind shield round the brass nozzle, open at the wheel.
    skin(new T.CylinderGeometry(.0062, .0062, .015, 14, 1, true, 0, PI)
      .translate(.0057, .046, 0), 'steel'),
    skin(new T.CylinderGeometry(.00585, .00585, .015, 14, 1, true, 0, PI)
      .scale(1, 1, -1).translate(.0057, .046, 0), 'burnt'),
    skin(new T.RingGeometry(.00585, .0062, 14, 1, -PI / 2, PI)
      .rotateX(-PI / 2).translate(.0057, .0535, 0), 'steel'),
    turned([[38, 3.6], [47, 3.6], [49, 2.5], [53.5, 2.5], [53.5, 1]], 'brass', 14),
    turned([[52, 0], [52, 1.1], [53.5, 1.1]], 'black', 12),
    // Flared thumb lever and its grip ridges.
    block(-.0134, .048, 0, .0092, .003, .0095, 'black'),
    block(-.0131, .0445, 0, .004, .006, .005, 'burnt'),
  ]
  for (let j = 0; j < 4; j++)
    pieces.push(block(-.0173 + .0014 * j, .0497, 0, .00055, .0006, .0093, 'burnt'))
  const wheel = new T.CylinderGeometry(.0048, .0048, .0096, 40).rotateX(PI / 2)
  const rim = wheel.attributes.position
  for (let i = 0; i < rim.count; i++) {
    const x = rim.getX(i), y = rim.getY(i)
    if (cos(20 * Math.atan2(x, y)) < 0) rim.setXY(i, x * .87, y * .87)
  }
  wheel.computeVertexNormals()
  pieces.push(skin(wheel.translate(-.007, .053, 0), 'burnt'))
  for (const s of [-1, 1]) {
    pieces.push(
      face(.0104, .015, 'shield', g => g.rotateY(s > 0 ? 0 : PI).translate(.0005, .046, s * .0062)),
      face(.0104, .015, 'burnt', g => g.rotateY(s > 0 ? PI : 0).translate(.0005, .046, s * .00585)),
      block(.0005, .0534, s * .0061, .0104, .0006, .0006, 'steel'),
      block(-.0067, .046, s * .0053, .0057, .014, .00095, 'steel'),
      skin(new T.CylinderGeometry(.0028, .0028, .0012, 14).rotateX(PI / 2)
        .translate(-.007, .053, s * .0054), 'steel'),
      skin(new T.CylinderGeometry(.0011, .0011, .0007, 10).rotateX(PI / 2)
        .translate(-.007, .053, s * .0062), 'burnt'),
    )
  }
  return pieces
}
const parts = { petards: petard, owls: owl, box: strikerBox, lighter }
const geometries = {}
const geometry = id => geometries[id] ??= mergeGeometries(parts[id]())
export const prop = id => new T.Mesh(geometry(id), crackerMaterial())

const wick = [.0595, .096], steps = 36, threads = 9
const cord = new T.QuadraticBezierCurve3(
  new T.Vector3(), new T.Vector3(0, (wick[1] - wick[0]) / 2, .0015),
  new T.Vector3(.011, wick[1] - wick[0], .003))
// Measure progress by height like the spark, rather than by arc length.
cord.getUtoTmapping = t => t
let braid
// A separate draw range per prop keeps held, thrown and remote views
// independent while sharing all the cached vertex and index buffers.
function portion(shape) {
  const copy = new T.BufferGeometry().setIndex(shape.index)
  for (const name in shape.attributes) copy.setAttribute(name, shape.attributes[name])
  return copy
}
function fuseString() {
  braid ??= skin(new T.TubeGeometry(cord, steps, .0021, threads), 'cord')
  return new T.Mesh(portion(braid), crackerMaterial())
}

// `burn` runs from 0 to 1 while the fuse is alight. Returns the burning point.
export function crackerModel(kind) {
  const model = prop(kind), string = kind === 'owls' ? fuseString() : null
  const spot = new T.Vector3()
  if (string) {
    string.position.y = wick[0]
    model.add(string)
  } else model.geometry = portion(model.geometry)
  model.userData.burn = (burn = 0) => {
    burn = T.MathUtils.clamp(burn, 0, 1)
    if (!string) {
      const first = Math.round(rows * burn) * sides * 6
      model.geometry.setDrawRange(first, model.geometry.index.count - first)
      return spot.set(0, .037 - .012 * burn, 0)
    }
    const left = Math.max(.04, 1 - burn)
    // Follow the same curved path as the spark without shrinking the braid.
    string.geometry.setDrawRange(0, Math.round(steps * left) * threads * 6)
    return cord.getPoint(left, spot).add(string.position)
  }
  return model
}
