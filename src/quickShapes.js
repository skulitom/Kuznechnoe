import { Box3, BufferAttribute, BufferGeometry, Color, ColorManagement, InstancedMesh, LinearSRGBColorSpace, Sphere, SRGBColorSpace } from 'three'
import { addNormals, normalize } from './meshNormals.js'

// Three takes every corner of a shape through a vector and half a dozen calls. The town has tens
// of millions of corners, and nearly all of them are plain lists of three numbers each. For those
// the same sums are done here straight from the numbers, in the same order, so that they come out
// the same to the last digit. Everything else still goes to Three's own code.
const plain = (list) => list?.isBufferAttribute && list.itemSize === 3 && !list.normalized && list.array instanceof Float32Array

function quicken({ prototype }, name, quick) {
  const own = prototype[name]
  prototype[name] = function (a, b) {
    return quick.call(this, a, b) ?? own.call(this, a, b)
  }
}

quicken(Box3, 'setFromBufferAttribute', function (list) {
  // Lists woven into one another have the numbers of a corner further apart.
  const { array, stride = list.itemSize } = list.data ?? list
  if (list.normalized || !(array instanceof Float32Array)) return
  const first = list.offset ?? 0, end = first + stride * list.count, { min, max } = Math
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
  for (let i = first; i < end; i += stride) {
    const x = array[i], y = array[i + 1], z = array[i + 2]
    x0 = min(x0, x)
    y0 = min(y0, y)
    z0 = min(z0, z)
    x1 = max(x1, x)
    y1 = max(y1, y)
    z1 = max(z1, z)
  }
  this.min.set(x0, y0, z0)
  this.max.set(x1, y1, z1)
  return this
})

const box = new Box3()
quicken(BufferGeometry, 'computeBoundingSphere', function () {
  const { position } = this.attributes
  if (!plain(position) || this.morphAttributes.position) return
  const sphere = this.boundingSphere ??= new Sphere()
  const { x, y, z } = box.setFromBufferAttribute(position).getCenter(sphere.center)
  const { array } = position, end = 3 * position.count
  let most = 0
  for (let i = 0; i < end; i += 3) {
    const a = x - array[i], b = y - array[i + 1], c = z - array[i + 2]
    most = Math.max(most, a * a + b * b + c * c)
  }
  // Three says what is wrong with a broken shape.
  if (isNaN(most)) return
  sphere.radius = Math.sqrt(most)
  return true
})

// Three turns all eight corners of the box for each of the copies. The furthest of them is where
// every one of the three sides goes furthest.
quicken(InstancedMesh, 'computeBoundingBox', function () {
  const { geometry, count, instanceMatrix: { array: e } } = this
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  if (geometry.boundingBox.isEmpty()) return
  const { min: { x: a, y: b, z: c }, max: { x: d, y: f, z: g } } = geometry.boundingBox, { min, max } = Math
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < 16 * count; i += 16) {
    if (e[i + 3] || e[i + 7] || e[i + 11] || e[i + 15] !== 1) return
    for (let j = 0; j < 3; j++) {
      const x = e[i + j], y = e[i + 4 + j], z = e[i + 8 + j], at = e[i + 12 + j]
      low[j] = min(low[j], min(x * a, x * d) + min(y * b, y * f) + min(z * c, z * g) + at)
      high[j] = max(high[j], max(x * a, x * d) + max(y * b, y * f) + max(z * c, z * g) + at)
    }
  }
  this.boundingBox ??= new Box3()
  this.boundingBox.min.fromArray(low)
  this.boundingBox.max.fromArray(high)
  return true
})

quicken(BufferGeometry, 'computeVertexNormals', function () {
  const { index, attributes: { position, normal } } = this
  if (!plain(position) || normal && !(plain(normal) && normal.count === position.count)) return
  const p = position.array, n = normal ? normal.array.fill(0) : new Float32Array(p.length)
  if (index) addNormals(p, index.array, n)
  else for (let i = 0; i < n.length; i += 9) {
    const x = p[i + 3], y = p[i + 4], z = p[i + 5]
    const u = p[i + 6] - x, v = p[i + 7] - y, w = p[i + 8] - z
    const s = p[i] - x, t = p[i + 1] - y, r = p[i + 2] - z
    n[i] = n[i + 3] = n[i + 6] = v * r - w * t
    n[i + 1] = n[i + 4] = n[i + 7] = w * s - u * r
    n[i + 2] = n[i + 5] = n[i + 8] = u * t - v * s
  }
  normalize(n)
  if (!normal) this.setAttribute('normal', new BufferAttribute(n, 3))
  this.attributes.normal.needsUpdate = true
  return true
})

quicken(BufferAttribute, 'applyMatrix4', function (matrix) {
  if (!plain(this)) return
  const { array } = this, end = 3 * this.count
  const [a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p] = matrix.elements
  for (let q = 0; q < end; q += 3) {
    const x = array[q], y = array[q + 1], z = array[q + 2], w = 1 / (d * x + h * y + l * z + p)
    array[q] = (a * x + e * y + i * z + m) * w
    array[q + 1] = (b * x + f * y + j * z + n) * w
    array[q + 2] = (c * x + g * y + k * z + o) * w
  }
  return this
})

quicken(BufferAttribute, 'applyNormalMatrix', function (matrix) {
  if (!plain(this)) return
  const { array } = this, end = 3 * this.count
  const [a, b, c, d, e, f, g, h, i] = matrix.elements
  for (let q = 0; q < end; q += 3) {
    const x = array[q], y = array[q + 1], z = array[q + 2]
    const u = a * x + d * y + g * z, v = b * x + e * y + h * z, w = c * x + f * y + i * z
    const k = 1 / (Math.sqrt(u * u + v * v + w * w) || 1)
    array[q] = u * k
    array[q + 1] = v * k
    array[q + 2] = w * k
  }
  return this
})

// A box or a ball that is copied would first be made in its usual size, only to be overwritten.
quicken(BufferGeometry, 'clone', function () {
  if (!this.parameters) return
  const copy = Reflect.construct(BufferGeometry, [], this.constructor)
  copy.type = this.type
  return copy.copy(this)
})

// Reading a colour takes three powers, each of one of the same 256 numbers.
const grey = new Color(), levels = Array.from({ length: 256 }, (_, i) => grey.setHex(i).b)
quicken(Color, 'setHex', function (hex, space = SRGBColorSpace) {
  if (space !== SRGBColorSpace || !ColorManagement.enabled || ColorManagement.workingColorSpace !== LinearSRGBColorSpace) return
  hex = Math.floor(hex)
  this.r = levels[hex >> 16 & 255]
  this.g = levels[hex >> 8 & 255]
  this.b = levels[hex & 255]
  return this
})
