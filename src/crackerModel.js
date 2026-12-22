import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { owlTube, petardFront } from './crackerArt.js'

// Everything small shares one sheet: the box, the wrap of the big tube and a
// strip of plain colours. Origins are at the grip, with the lit end up.
const sheet = [512, 512]
const swatches = {
  paper: '#a8473b', dark: '#6f2a24', head: '#f0c22e', burnt: '#38302c', yellow: '#f5b92c', teal: '#167f7a',
  black: '#1b1922', pink: '#ec1f78', fuse: '#4aa63f', steel: '#b9bcc0', lighter: '#2f8fd0', cream: '#efe3c8',
}
const names = Object.keys(swatches)
const regions = { front: [0, 0, 218, 320], tube: [224, 0, 256, 256], strike: [0, 330, 40, 180] }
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
const tube = (top, bottom, r, region, end = r, open = false) =>
  skin(new T.CylinderGeometry(end, r, top - bottom, 18, 1, open).translate(0, (top + bottom) / 2, 0), region)
const face = (w, h, region, move) => skin(move(new T.PlaneGeometry(w, h)), region)

const parts = {
  petards: () => [
    // A hollow end below, a rough striking head on top.
    tube(.0275, -.034, .0064, 'paper', .0064, true),
    tube(-.0335, -.034, .0064, 'dark'), tube(-.026, -.0262, .0066, 'dark'),
    tube(.0275, .0274, .0065, 'dark'), tube(.034, .027, .0071, 'head', .0066),
    skin(new T.SphereGeometry(.0066, 14, 6, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, .5, 1).translate(0, .034, 0), 'head'),
  ],
  owls: () => [
    tube(.05, -.055, .0205, 'tube', .0205, true), tube(-.05, -.057, .0212, 'black'),
    tube(.058, .046, .0216, 'pink'), tube(.0605, .058, .013, 'dark', .009),
  ],
  // A pocket box, striking strip on the side.
  box: () => {
    const w = .064, h = .094, d = .042
    return [
      face(w, h, 'front', g => g.translate(0, 0, d / 2)), face(w, h, 'front', g => g.rotateY(Math.PI).translate(0, 0, -d / 2)),
      face(d, h, 'teal', g => g.rotateY(-Math.PI / 2).translate(-w / 2, 0, 0)), face(d, h, 'teal', g => g.rotateY(Math.PI / 2).translate(w / 2, 0, 0)),
      face(d * .72, h * .9, 'strike', g => g.rotateY(Math.PI / 2).translate(w / 2 + .0005, 0, 0)),
      face(d * .72, h * .9, 'strike', g => g.rotateY(-Math.PI / 2).translate(-w / 2 - .0005, 0, 0)),
      face(w, d, 'yellow', g => g.rotateX(-Math.PI / 2).translate(0, h / 2, 0)), face(w, d, 'teal', g => g.rotateX(Math.PI / 2).translate(0, -h / 2, 0)),
    ]
  },
  lighter: () => [
    skin(new T.BoxGeometry(.024, .066, .013).translate(0, .002, 0), 'lighter'),
    skin(new T.BoxGeometry(.0245, .004, .0135).translate(0, .036, 0), 'cream'),
    skin(new T.BoxGeometry(.021, .015, .0125).translate(.001, .0455, 0), 'steel'),
    skin(new T.CylinderGeometry(.0048, .0048, .009, 14).rotateX(Math.PI / 2).translate(-.007, .053, 0), 'burnt'),
    skin(new T.BoxGeometry(.008, .004, .009).translate(-.014, .049, 0), 'black'),
  ],
}
const geometries = {}
const geometry = id => geometries[id] ??= mergeGeometries(parts[id]())
export const prop = id => new T.Mesh(geometry(id), crackerMaterial())

const wick = [.0595, .096]
let string
function fuseString() {
  string ??= skin(new T.TubeGeometry(new T.QuadraticBezierCurve3(
    new T.Vector3(), new T.Vector3(.001, .02, 0), new T.Vector3(.011, wick[1] - wick[0], .003)), 10, .0021, 7), 'fuse')
  return new T.Mesh(string, crackerMaterial())
}

// `burn` runs from 0 to 1 while the fuse is alight. Returns the burning point.
export function crackerModel(kind) {
  const model = prop(kind), string = kind === 'owls' ? fuseString() : null
  const spot = new T.Vector3()
  if (string) {
    string.position.y = wick[0]
    model.add(string)
  }
  model.userData.burn = (burn = 0) => {
    if (!string) return spot.set(0, .037 - .012 * burn, 0)
    const left = Math.max(.04, 1 - burn)
    string.scale.set(left, left, left)
    return spot.set(.011 * left * left, wick[0] + (wick[1] - wick[0]) * left, .003 * left)
  }
  return model
}
