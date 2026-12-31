import * as T from 'three'
import { cullByBox } from './spatialBatches.js'
import { measure } from './stretches.js'

const plain = T.Object3D.prototype

function sequence(length) {
  const ids = new Uint32Array(length)
  for (let i = 0; i < length; i++) ids[i] = i
  return ids
}

const noBounds = () => [Infinity, -Infinity, Infinity, -Infinity]
function widen(bounds, x, z) {
  if (x < bounds[0]) bounds[0] = x
  if (x > bounds[1]) bounds[1] = x
  if (z < bounds[2]) bounds[2] = z
  if (z > bounds[3]) bounds[3] = z
}

// Order the faces so each leaf covers a compact piece of ground. Faces keep
// their original order inside a leaf, including thin decals over a surface.
export function faceCells(position, index, stride = 3, limit = 24000, span = 220) {
  const faces = index.length / stride, { array, itemSize } = position
  const x = new Float32Array(faces), z = new Float32Array(faces)
  for (let i = 0, k = 0; i < faces; i++) {
    let sx = 0, sz = 0
    for (const end = k + stride; k < end; k++) {
      sx += array[index[k] * itemSize]
      sz += array[index[k] * itemSize + 2]
    }
    x[i] = sx / stride
    z[i] = sz / stride
  }
  // Both halves of a list stay in its place, one behind the other. Their bounds are known once they are told apart.
  const cells = [], spare = new Uint32Array(faces), stack = [[sequence(faces), noBounds()]]
  for (let i = 0; i < faces; i++) widen(stack[0][1], x[i], z[i])
  while (stack.length) {
    const [list, [west, east, north, south]] = stack.pop()
    // Small leaves cost more in draw calls than they save in vertices.
    if (list.length <= limit || Math.max(east - west, south - north) < span) {
      const part = new Uint32Array(list.length * stride)
      for (let i = 0, k = 0; i < list.length; i++)
        for (let f = list[i] * stride, end = f + stride; f < end; f++) part[k++] = index[f]
      cells.push(part)
      continue
    }
    const wide = east - west > south - north, axis = wide ? x : z, middle = wide ? (west + east) / 2 : (north + south) / 2
    const near = noBounds(), far = noBounds()
    let a = 0, b = 0
    for (let i = 0; i < list.length; i++) {
      const f = list[i], first = axis[f] < middle
      if (first) list[a++] = f
      else spare[b++] = f
      widen(first ? near : far, x[f], z[f])
    }
    list.set(spare.subarray(0, b), a)
    stack.push([list.subarray(a), far], [list.subarray(0, a), near])
  }
  return cells
}

// The same as computeBoundingSphere, straight from the numbers. Nothing for a shape that reaches farther.
function sphereAround(position, reach) {
  const { array, itemSize, count } = position
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (let i = 0, k = 0; i < count; i++, k += itemSize) {
    const x = array[k], y = array[k + 1], z = array[k + 2]
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  if (Math.max(x1 - x0, z1 - z0) > 2 * reach) return
  const x = (x0 + x1) * .5, y = (y0 + y1) * .5, z = (z0 + z1) * .5
  let most = 0
  for (let i = 0, k = 0; i < count; i++, k += itemSize) {
    const a = x - array[k], b = y - array[k + 1], c = z - array[k + 2], d = a * a + b * b + c * c
    if (d > most) most = d
  }
  return new T.Sphere(new T.Vector3(x, y, z), Math.sqrt(most))
}

function eligible(mesh) {
  const { geometry: g, material } = mesh
  if (!(mesh.isMesh || mesh.isLineSegments) || mesh.isInstancedMesh || mesh.isSkinnedMesh) return false
  if (g.isInstancedBufferGeometry || g.groups.length || g.drawRange.count !== Infinity || !(g.attributes.position?.array instanceof Float32Array)) return false
  if (Array.isArray(material) || !mesh.frustumCulled || mesh.children.length) return false
  // The painter's order of blended layers must survive unless they commute.
  if (material.transparent && !mesh.userData.commutes) return false
  return mesh.onBeforeRender === plain.onBeforeRender && mesh.onBeforeShadow === plain.onBeforeShadow
}

function attach(mesh, piece) {
  const child = new mesh.constructor(piece, mesh.material)
  // Later changes of the owner's finish or visibility apply to every piece.
  Object.defineProperty(child, 'material', { get: () => mesh.material, set: value => { mesh.material = value } })
  child.name = mesh.name
  child.renderOrder = mesh.renderOrder
  child.castShadow = mesh.castShadow
  child.receiveShadow = mesh.receiveShadow
  child.customDepthMaterial = mesh.customDepthMaterial
  child.matrixAutoUpdate = false
  child.matrixWorldNeedsUpdate = true
  mesh.add(child)
  return child
}

// Many surfaces of one material span the whole town. Share their vertex
// buffers, but let the camera and the shadow pass reject one piece at a time.
const streetFaces = 8000
export function cullCells(scene, { software = false, least = streetFaces, reach = 110 } = {}) {
  const owners = new Map()
  scene.traverse(object => {
    if (!object.geometry) return
    if (!owners.has(object.geometry)) owners.set(object.geometry, [])
    owners.get(object.geometry).push(object)
  })
  let split = 0
  for (const [geometry, meshes] of owners) {
    const mesh = meshes[0], { position } = geometry.attributes
    if (!position) continue
    const stride = mesh.isLineSegments ? 2 : 3
    const count = (geometry.index ?? position).count
    // A road and its snow layer use one set of faces. Divide both or neither.
    if (count / stride < least || !meshes.every(eligible)) continue
    if (!geometry.boundingSphere) {
      if (position.isInterleavedBufferAttribute || geometry.morphAttributes.position) geometry.computeBoundingSphere()
      else geometry.boundingSphere = sphereAround(position, reach) ?? null
    }
    const span = geometry.userData.cellSpan
    if (!span && geometry.boundingSphere && !(geometry.boundingSphere.radius > reach)) continue
    const index = geometry.index?.array ?? sequence(count)
    // A single 24k-face leaf can cover several streets. Limit the
    // triangles revealed together at a corner, but keep dense, compact
    // stands with an explicit span on their own budget.
    const cells = faceCells(position, index, stride, span ? undefined : streetFaces, span)
    if (cells.length < 2) {
      geometry.boundingSphere ??= sphereAround(position)
      continue
    }
    // A bend can hide most of a road. Only software rendering has
    // enough terrain checks to test these shorter sections on a turn.
    const step = software && !mesh.material.transparent && mesh.material.userData.pavement ? 64 : 512
    cells.forEach((part, i) => {
      const piece = i ? new T.BufferGeometry() : geometry
      if (i) for (const [name, value] of Object.entries(geometry.attributes)) piece.setAttribute(name, value)
      piece.setIndex(new T.BufferAttribute(position.count > 65535 ? part : new Uint16Array(part), 1))
      piece.boundingBox = measure(piece, 3 * step)
      piece.boundingSphere = piece.boundingBox.getBoundingSphere(new T.Sphere())
      // Leave room for raised winter surfaces and decals.
      const box = piece.boundingBox.clone().expandByScalar(0.5)
      for (const owner of meshes) cullByBox(i ? attach(owner, piece) : owner, box)
    })
    split += cells.length
  }
  return split
}

// Fog is applied with optical depth h * viewZ. At 2.6 optical depths
// less than 0.05% of the source colour survives. Include the corners of
// the view cone and the whole sphere of each patch. Horizontal range also
// covers reflections in a horizontal lake, independently of camera pitch.
export function hazeCells(scene) {
  const cells = []
  const identity = new T.Matrix4()
  scene.traverse(object => {
    if (!object.isMesh || object.matrixAutoUpdate || !object.frustumCulled ||
        object.layers.mask !== 1 || object.material.userData?.terrain || !object.matrix.equals(identity)) return
    // Static world coordinates only. Leave moving models and their children
    // to their own visibility controls.
    if (object.parent !== scene && !(object.parent.parent === scene &&
        !object.parent.matrixAutoUpdate && object.parent.matrix.equals(identity))) return
    // An uninitialised instance bound is null. Its base geometry alone
    // does not enclose the copies, which may be kilometres away.
    const sphere = object.boundingSphere === undefined ? object.geometry.boundingSphere : object.boundingSphere
    if (sphere && sphere.radius < 1100) cells.push({ object, sphere })
  })
  let previous = Infinity, x, z
  return (camera, haze) => {
    const m = camera.projectionMatrix.elements
    const range = haze > 0 ? 2.6 * Math.hypot(1, 1 / m[0], 1 / m[5]) / haze : Infinity
    const limit = range < camera.far ? Math.max(range, 350) : Infinity
    if (previous === limit && (limit === Infinity ||
        Math.abs(x - camera.position.x) + Math.abs(z - camera.position.z) < 8)) return
    x = camera.position.x
    z = camera.position.z
    previous = limit
    for (const { object, sphere } of cells) {
      const dx = sphere.center.x - x, dz = sphere.center.z - z
      const reach = limit + sphere.radius + 8
      // Layers are independent of seasonal visibility and do not hide a
      // neighbouring tile that happens to be a child of this one.
      if (dx * dx + dz * dz > reach * reach) object.layers.disable(0)
      else object.layers.enable(0)
    }
  }
}

// Move all corners in a small cube to the first of them, and drop the faces that close up. If
// they went to different corners, the surface would come apart and let the sky through. At a
// hard edge several vertices stand at that corner. Each face takes the one that has its colour
// and general direction. The result indexes the original vertices, so a distant model needs no
// buffers of its own apart from this short list.
export function* coarseSteps(geometry, size, batch = 6000) {
  const { position, normal, color } = geometry.attributes
  const index = geometry.index?.array, count = index?.length ?? position.count
  const cube = new Int32Array(position.count).fill(-1), kind = new Uint16Array(position.count)
  const cubes = new Map(), corner = [], twins = new Map(), result = [], half = 32768
  function sort(i) {
    if (cube[i] >= 0) return
    // Sixteen bits for each axis fit exactly in a number.
    const place = ((Math.round(position.getX(i) / size) + half) * 65536 + Math.round(position.getY(i) / size) + half) * 65536 +
      Math.round(position.getZ(i) / size) + half
    let id = cubes.get(place), way = 0
    if (id === undefined) cubes.set(place, id = corner.push(i) - 1)
    cube[i] = id
    if (normal) {
      const x = normal.getX(i), y = normal.getY(i), z = normal.getZ(i)
      const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z)
      way = b >= a && b >= c ? (y > 0 ? 0 : 1) : a > c ? (x > 0 ? 2 : 3) : z > 0 ? 4 : 5
    }
    if (color) way = way * 512 + (Math.min(7, color.getX(i) * 8) << 6 | Math.min(7, color.getY(i) * 8) << 3 | Math.min(7, color.getZ(i) * 8))
    kind[i] = way
    const first = corner[id], key = id * 4096 + way
    if (!twins.has(key) && position.getX(i) === position.getX(first) && position.getY(i) === position.getY(first) && position.getZ(i) === position.getZ(first)) twins.set(key, i)
  }
  const vertex = i => twins.get(cube[i] * 4096 + kind[i]) ?? corner[cube[i]]
  for (let i = 0; i < count; i++) {
    if (i && i % (3 * batch) === 0) yield
    sort(index ? index[i] : i)
  }
  yield
  const kept = new Set()
  for (let i = 0; i < count; i += 3) {
    if (i && i % (3 * batch) === 0) yield
    const a = index ? index[i] : i, b = index ? index[i + 1] : i + 1, c = index ? index[i + 2] : i + 2
    const p = cube[a], q = cube[b], r = cube[c]
    if (p === q || q === r || p === r) continue
    // Merged strips leave several copies of one face.
    const low = Math.min(p, q, r), high = Math.max(p, q, r)
    const even = (p < q) + (q < r) + (r < p) === 2
    const face = ((low * 131072 + p + q + r - low - high) * 131072 + high) * 2 + even
    if (kept.has(face)) continue
    kept.add(face)
    result.push(vertex(a), vertex(b), vertex(c))
  }
  return result
}
export function coarseIndex(geometry, size) {
  const steps = coarseSteps(geometry, size)
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
  }
}

// A regular height field already has a known topology. Skip rows and
// columns directly instead of welding thousands of vertices while walking.
// Keep the last row and column even if the stride does not divide the grid.
export function gridIndex(geometry, stride) {
  const { widthSegments, heightSegments } = geometry.parameters
  const w = Math.floor(widthSegments), h = Math.floor(heightSegments)
  const count = Math.ceil(w / stride) * Math.ceil(h / stride) * 6
  const Index = geometry.index.array.constructor
  const index = new Index(count)
  let k = 0
  for (let j = 0; j < h; j += stride) {
    const down = Math.min(stride, h - j) * (w + 1)
    for (let i = 0; i < w; i += stride) {
      const a = j * (w + 1) + i, b = a + Math.min(stride, w - i)
      index[k++] = a
      index[k++] = a + down
      index[k++] = b
      index[k++] = a + down
      index[k++] = b + down
      index[k++] = b
    }
  }
  return new T.BufferAttribute(index, 1)
}

// Precomputed lists share the original positions, colours and normals.
// Select per camera, including when the lake switches to its own view.
export function preparedDetail(mesh, size, simplified) {
  const { geometry } = mesh, full = geometry.userData.full = geometry.index
  geometry.computeBoundingSphere()
  const sphere = new T.Sphere()
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const near = sphere.copy(geometry.boundingSphere).applyMatrix4(mesh.matrixWorld).distanceToPoint(camera.position)
    const far = near > 0.62 * size * renderer.domElement.height * camera.projectionMatrix.elements[5]
    geometry.setIndex(far ? simplified : full)
  }
  mesh.onBeforeShadow = () => geometry.setIndex(full)
  return mesh
}

let builtFrame = -1
// Use the short list once the cube is narrower than a pixel. Build it on first
// use, a few thousand faces in a frame, so neither loading nor walking stalls.
export function distantDetail(mesh, size = 0.12) {
  const { geometry } = mesh
  // Several copies of one carving share both lists.
  const lists = geometry.userData.lists ??= {
    every: geometry.index ?? new T.BufferAttribute(sequence(geometry.attributes.position.count), 1),
  }
  const { every } = lists
  let steps = null
  if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  const sphere = new T.Sphere()
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const near = sphere.copy(geometry.boundingSphere).applyMatrix4(mesh.matrixWorld).distanceToPoint(camera.position)
    // Half the pixels across the view, per metre of size at this distance.
    const far = near / camera.projectionMatrix.elements[5] > 0.62 * size * renderer.domElement.height
    if (far && !lists[size] && builtFrame !== renderer.info.render.frame) {
      builtFrame = renderer.info.render.frame
      steps ??= coarseSteps({ attributes: geometry.attributes, index: every }, size)
      const { done, value } = steps.next()
      if (done) {
        const Index = geometry.attributes.position.count > 65535 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute
        lists[size] = new Index(value, 1)
        steps = null
      }
    }
    geometry.setIndex(far && lists[size]?.count ? lists[size] : every)
  }
  mesh.onBeforeShadow = () => geometry.setIndex(every)
  return mesh
}
