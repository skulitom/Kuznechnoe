import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rocketPrint } from './rocketPrint.js'

// Reserve a strip beside the wrapper for materials on the unprinted parts.
const wood = [392, 0, 40, 512], card = [440, 0, 72, 256], tape = [440, 264, 72, 56]
const end = [440, 328, 72, 48], hole = [440, 384, 72, 48], cord = [440, 440, 72, 72]
function paper(rare) {
  const material = new T.MeshLambertMaterial({ userData: { late: true, unpainted: true } })
  if (typeof document === 'undefined') return material
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const g = canvas.getContext('2d')
  rocketPrint(g, rare)
  for (const [area, colour] of [[wood, '#cfa572'], [card, '#ad794d'], [tape, '#413630'],
    [end, '#805b42'], [hole, '#201d1b'], [cord, '#286148']]) {
    g.fillStyle = colour
    g.fillRect(...area)
  }
  // Along the grain on the pine stick, across the overlap on the brown paper.
  for (let i = 0; i < 72; i++) {
    g.fillStyle = i % 3 ? '#5c372430' : '#f4d59a55'
    g.fillRect(392 + i * 17 % 40, i * 79 % 512, 1 + i % 2, 58 + i * 13 % 123)
    g.fillRect(440 + i * 19 % 72, i * 11 % 256, 12 + i % 19, 1)
    g.fillRect(440 + i, 440 + i % 4 * 18, 1, 9)
  }
  for (const y of [264, 291, 315]) {
    g.fillStyle = '#b9a57a66'
    g.fillRect(440, y, 72, 3)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  material.map = map
  return material
}

function wrap(shape, [x, y, w, h]) {
  const uv = shape.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (x + 2 + (w - 4) * uv.getX(i)) / 512, 1 - (y + 2 + (h - 4) * (1 - uv.getY(i))) / 512)
  return shape
}

// The wick is first in the index buffer, free end first. A planted rocket
// can burn it away a ring at a time without touching the next one's fuse.
const wick = new T.CubicBezierCurve3(
  new T.Vector3(54, 74, 17), new T.Vector3(56, 107, 12),
  new T.Vector3(18, 91, 3), new T.Vector3(20, 134, 0))
const rings = 24, sides = 6
// Millimetres, with the origin on the stick where the glove closes around it.
function shape() {
  const parts = [
    wrap(new T.TubeGeometry(wick, rings, 2.1, sides), cord),
    wrap(new T.BoxGeometry(12, 444, 12).translate(0, 12, 0), wood),
  ]
  const tube = (lo, hi, r, top, print) => {
    const g = new T.CylinderGeometry(top, r, hi - lo, 24, 1, true, -Math.PI - .36)
    parts.push(wrap(g.translate(20, (hi + lo) / 2, 0), print))
  }
  // Recessed plug, exposed kraft and the two turns of binding tape.
  tube(130, 234, 14, 14, card)
  parts.push(wrap(new T.RingGeometry(9, 14, 24).rotateX(Math.PI / 2).translate(20, 130, 0), end))
  parts.push(wrap(new T.CircleGeometry(10, 24).rotateX(Math.PI / 2).translate(20, 131, 0), hole))
  for (const y of [150, 207]) {
    const band = new T.CylinderGeometry(14.7, 14.7, 13, 20).translate(20, y, 0)
    const p = band.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      if (x < 20) p.setX(i, Math.max(-7, 20 + 2.12 * (x - 20)))
    }
    band.computeVertexNormals()
    parts.push(wrap(band, tape))
  }
  // Folded bottom, printed wrapper, then a much shallower rolled paper hood.
  tube(231, 232, 14, 31, end)
  tube(232, 235, 31, 32, card)
  tube(235, 453, 32, 32, [0, 0, 384, 416])
  tube(450, 451, 32, 37, end)
  tube(451, 517, 37, 0, [0, 424, 384, 80])
  return mergeGeometries(parts).scale(.001, .001, .001)
}

let shared
const materials = []
export function rocketModel(rare = 0) {
  return new T.Mesh(shared ??= shape(), materials[rare] ??= paper(rare))
}

export function plantedModel(rare) {
  const model = rocketModel(rare)
  const geometry = new T.BufferGeometry().setIndex(shared.index)
  // Once the rocket in the hand has been drawn, its lists can only be asked for by name.
  for (const key of ['position', 'normal', 'uv']) geometry.setAttribute(key, shared.attributes[key])
  model.geometry = geometry
  function burn(progress, spot) {
    const first = Math.floor(progress * rings) * sides * 6
    geometry.setDrawRange(first, geometry.index.count - first)
    if (spot) wick.getPointAt(progress, spot).multiplyScalar(.001)
  }
  return { model, burn }
}
