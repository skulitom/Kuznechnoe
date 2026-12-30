import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A hand's breadth of red braid. The two sets of yarns pass alternately
// over and under each other, picking out the same tracers as the hung rope.
const { sin, cos, floor, PI } = Math
const width = 64, height = 128
function braid() {
  const pixels = new Uint8Array(4 * width * height)
  const rust = [211, 72, 44], sun = [225, 86, 52], ink = [42, 44, 50], straw = [241, 201, 117]
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const a = (x - y) / 8 + 16, b = (x + y + 1) / 8
    const over = (floor(a) + floor(b)) % 2
    const thread = over ? (floor(a) % 4 ? sun : ink) : (floor(b) % 8 ? rust : straw)
    const t = (over ? a : b) % 1
    const light = .73 + .28 * sin(PI * t) + .05 * cos(6 * PI * t)
    const i = 4 * (y * width + x)
    for (let j = 0; j < 3; j++) pixels[i + j] = thread[j] * light
    pixels[i + 3] = 255
  }
  // A single plain texel for the sleeves on the cut ends.
  pixels.fill(255, 0, 4)
  const map = new T.DataTexture(pixels, width, height)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// Spend the rings at the bends and knots, with just a few on the straight
// runs. Measure the braid separately so its pitch stays even everywhere.
class Turns extends T.CatmullRomCurve3 {
  getUtoTmapping(u) { return u }
}
const vector = p => new T.Vector3(...p)
function cord(points, closed = false, shade = 1) {
  const curve = new Turns(points.map(vector), closed)
  const rings = 2 * (closed ? points.length : points.length - 1)
  const tube = new T.TubeGeometry(curve, rings, 6.1, 6, closed)
  const { uv, position } = tube.attributes, colors = [], along = curve.getLengths(rings)
  const length = along.at(-1), repeats = closed ? Math.round(length / 75) : length / 75
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getY(i), repeats * along[Math.round(uv.getX(i) * rings)] / length)
    const depth = Math.abs(position.getZ(i))
    const light = shade * (.7 + .3 * T.MathUtils.smoothstep(depth, 0, 30))
    colors.push(light, light, light)
  }
  tube.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return tube
}

// Overhand stoppers on the exposed strands. Leave the trefoil open on
// one side, where the rope enters above the knot and leaves below it.
function knot(x, y, z, side) {
  return Array.from({ length: 13 }, (_, i) => {
    const a = .62 + (2 * PI - 1.24) * i / 12
    return [x + side * 6 * (cos(a) - 2 * cos(2 * a)), y + 6 * (sin(a) + 2 * sin(2 * a)), z + 7 * sin(3 * a)]
  })
}

// All dimensions here in millimetres. The doubled loop through the fist
// is upright. The bound turns below it fan out to different lengths.
function hank() {
  const list = []
  for (let i = 0; i < 12; i++) {
    const layer = floor(i / 3), row = i % 3, x = 3 * cos(i * 2.4), z = 13 * (layer - 1.5)
    const neck = 11 + 13 * row, w = 43 + 15 * row + 2 * sin(i * 4.1), long = 291 + 21 * row + 7 * sin(i * 1.8)
    function half(side) {
      const edge = x + side * w, front = z * 1.5 + 2 * sin(i + side)
      const tied = (layer === 0 || layer === 3) && side === (i % 2 ? 1 : -1)
      return [
        [x + side * neck * .76, -84 + 9 * row, z], [x + side * neck, -96, z],
        [x + side * neck, -139, z], [edge - side * 12, -181, front],
        ...(tied ? knot(edge - side * 5, -212 - 10 * row + 7 * sin(i), front, side) : [[edge, -212, front]]),
        [edge, -long + 46, front], [edge - side * 15, -long + 13, z * 1.4],
      ]
    }
    list.push(cord([[x, -79 + 12 * row, z], ...half(1), [x + 6 * sin(i), -long, z * 1.3], ...half(-1).reverse()], true, .84 + .08 * row))
  }
  // The two strands sit together in the fist and open out above the thumb.
  list.push(cord([[0, -100, -15], [0, -51, -7], [0, 30, -6], [9, 45, -8],
    [13, 55, -5], [0, 64, 0], [-13, 55, 5], [-9, 45, 8], [0, 30, 6], [0, -51, 7], [0, -100, 15]]))

  // One continuous spiral, with a bight drawn up over the binding and
  // the ends tucked through. Dark protective tubing and a pale marker.
  const turns = Array.from({ length: 56 }, (_, i) => {
    const a = i * PI / 5
    return [51 * sin(a), -86 - 1.24 * i + 2.4 * sin(a), 36 * cos(a)]
  })
  list.push(cord([[-20, -97, 19], [-17, -87, 33], ...turns, [-26, -155, -20], [-35, -146, 0]]))
  list.push(cord([[15, -151, 20], [15, -156, 37], [11, -138, 48], [-5, -99, 48], [-8, -79, 38], [4, -72, 30], [19, -87, 27]]))
  for (const s of [-1, 1]) {
    const x = s * 22, z = s > 0 ? 35 : -35
    list.push(cord([[0, -126, z * .5], [s * 6, -152, z], [x - s * 6, -171, z], [x, -196, z]]))
    for (const [y, h, r, paint] of [[-203, 24, 6.5, 0x323139], [-208, 4, 6.8, 0xe1ca8a]]) {
      const band = new T.CylinderGeometry(r, r, h, 8).translate(x, y, z)
      const { uv } = band.attributes, colors = [], tint = new T.Color(paint)
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, .5 / width, .5 / height)
        colors.push(tint.r, tint.g, tint.b)
      }
      band.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      list.push(band)
    }
  }
  const shape = mergeGeometries(list)
  // Preserve the measured outside dimensions used for tossing and stacking.
  shape.computeBoundingBox()
  const size = shape.boundingBox.getSize(new T.Vector3())
  return shape.scale(.175 / size.x, .419 / size.y, .103 / size.z)
}

let whole, material, shelf
// Keep the stopper knots and dark sleeves on display. The braid only needs
// its fine woven texture once the player picks it up.
export function hangingRope() {
  if (shelf) return shelf
  whole ??= hank()
  shelf = whole.clone()
  const { color } = shelf.attributes, thread = new T.Color(0xd3482c)
  for (let i = 0; i < color.count; i++) {
    const light = color.getX(i)
    if (light === color.getY(i) && light === color.getZ(i))
      color.setXYZ(i, thread.r * light, thread.g * light, thread.b * light)
  }
  return shelf
}
export function ropeInHand() {
  whole ??= hank()
  material ??= new T.MeshLambertMaterial({ map: braid(), vertexColors: true, userData: { late: true, unpainted: true } })
  return new T.Mesh(whole, material)
}

// Lying on the ground, on its flat side.
export function ropeCoil() {
  const mesh = ropeInHand(), box = whole.boundingBox
  const center = box.getCenter(new T.Vector3())
  mesh.rotation.x = -PI / 2
  mesh.position.set(-center.x, -box.min.z, center.y)
  return mesh
}
