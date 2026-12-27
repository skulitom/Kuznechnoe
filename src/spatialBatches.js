import * as T from 'three'
import { variationOf } from './treePlacement.js'
import { nearSides } from './nearSides.js'

// A sphere around a long street or flat ground tile can cover a lot of
// empty sky. Keep the sphere for sorting / LOD, but let each pass test
// the actual extents. Most batches are already in world coordinates.
// This runs for every batch in every pass, so it is written out in plain numbers.
const worldBox = new T.Box3()
// The boxes lie side by side in one table, and so do the six planes. Following a mesh to its
// box and on to both corners costs more than the sums do, as nothing of it is at hand after a
// pause between two frames.
// After each box comes the sphere, for the few that are tested against both.
let table = new Float64Array(10 * 2048), used = 10
const sides = new Float64Array(24)
const place = (box, at) => {
  const { min, max } = box
  table[at] = min.x; table[at + 1] = min.y; table[at + 2] = min.z
  table[at + 3] = max.x; table[at + 4] = max.y; table[at + 5] = max.z
}
function enter(box, sphere) {
  const at = used
  used += 10
  if (used > table.length) {
    const longer = new Float64Array(2 * table.length)
    longer.set(table)
    table = longer
  }
  place(box, at)
  if (sphere) {
    table[at + 6] = sphere.center.x; table[at + 7] = sphere.center.y; table[at + 8] = sphere.center.z
    table[at + 9] = sphere.radius
  }
  return at
}
const same = ({ normal: n, constant }, i) => sides[i] === n.x && sides[i + 1] === n.y && sides[i + 2] === n.z && sides[i + 3] === constant
// Three sides that meet in a point pin down a view and its angle. The far end can move by itself.
export function take({ planes }) {
  if (same(planes[0], 0) && same(planes[2], 8) && same(planes[5], 20) && sides[19] === planes[4].constant) return
  for (let i = 0; i < 6; i++) {
    const { normal: n, constant } = planes[i]
    sides[4 * i] = n.x; sides[4 * i + 1] = n.y; sides[4 * i + 2] = n.z; sides[4 * i + 3] = constant
  }
}
const entry = new T.Box3()
export function boxOf(at) {
  entry.min.fromArray(table, at)
  entry.max.fromArray(table, at + 3)
  return entry
}
function inView(at) {
  for (let i = 0; i < 24; i += 4) {
    const x = sides[i], y = sides[i + 1], z = sides[i + 2]
    if (x * table[x > 0 ? at + 3 : at] + y * table[y > 0 ? at + 4 : at + 1] + z * table[z > 0 ? at + 5 : at + 2] + sides[i + 3] < 0) return false
  }
  return true
}

// The same for spheres, which lie four numbers apart: centre and radius.
export function ballInView(balls, at) {
  const x = balls[at], y = balls[at + 1], z = balls[at + 2], radius = balls[at + 3]
  for (let i = 0; i < 24; i += 4) if (sides[i] * x + sides[i + 1] * y + sides[i + 2] * z + sides[i + 3] < -radius) return false
  return true
}

// Only a few have a sphere besides their box.
export const boxInSight = at => (!table[at + 9] || ballInView(table, at + 6)) && inView(at)

// Includes the padding for shader-driven movement that geometry.boundingBox
// alone misses (in particular, wind and the full height of a tree card).
const bounds = new WeakMap()
export const batchBox = mesh => bounds.get(mesh)
export function cullByBox(mesh, box) {
  bounds.set(mesh, box)
  mesh.boxAt = enter(box)
  mesh.intersectsFrustum = boxInView
}
// Shared by all of them, so that the browser needs to optimise only one.
function boxInView(frustum) {
  take(frustum)
  const e = this.matrixWorld.elements
  if (e[12] === 0 && e[14] === 0 && e[13] === 0 && e[0] === 1 && e[5] === 1 && e[10] === 1) return inView(this.boxAt)
  // The first place is for a box that has been moved.
  place(worldBox.copy(bounds.get(this)).applyMatrix4(this.matrixWorld), 0)
  return inView(0)
}
function standInView(frustum) {
  take(frustum)
  return boxInSight(this.boxAt)
}

// Static, world-space stands and stone fields often run along a diagonal.
// Their instanced sphere and box can each reject corners the other includes.
export function boundInstances(mesh) {
  mesh.matrixAutoUpdate = false
  mesh.computeBoundingSphere()
  mesh.computeBoundingBox()
  bounds.set(mesh, mesh.boundingBox)
  mesh.boxAt = enter(mesh.boundingBox, mesh.boundingSphere)
  mesh.intersectsFrustum = standInView
}

// Enclose the camera and its reflection in a horizontal wedge. Use the
// widest edge of the tilted view. A view that includes straight up or
// down needs all directions, as does an orthographic camera.
export function viewSlope(camera, forward) {
  camera.getWorldDirection(forward)
  const lens = camera.projectionMatrix.elements
  const level = Math.hypot(forward.x, forward.z), tilt = Math.abs(forward.y)
  forward.y = 0
  forward.normalize()
  if (!camera.isPerspectiveCamera || !level) return 0
  // When the sled banks, a corner can reach beyond the upright picture.
  // Project its half-width and half-height onto the level camera axes.
  const axes = camera.matrixWorld.elements
  if (Math.abs(axes[1]) > 1e-9) {
    const sin = Math.abs(axes[1]) / level, cos = Math.abs(axes[5]) / level
    const width = cos / lens[0] + sin / lens[5], height = sin / lens[0] + cos / lens[5]
    return Math.max(0, (level - tilt * height) / width)
  }
  return Math.max(0, (level - tilt / lens[5]) * lens[0])
}

// Test both side planes with clearance for the full width of an object.
// A zero slope deliberately disables rejection for steep overhead views.
export function outsideView(x, z, forward, slope, clearance) {
  const along = x * forward.x + z * forward.z
  const across = Math.abs(x * forward.z - z * forward.x)
  return slope > 0 && across * slope - along > clearance
}

// World coordinates in this survey span less than 60 cells per axis.
export function cellKey(x, z, span) {
  return Math.floor(x / span) * 1000 + Math.floor(z / span)
}

// Group a planted stand only after its random poses and colours are fixed.
// Keep the original sphere for detail switches shared by all the patches.
export function* plantCells(stand, minimum, span) {
  if (stand.count < minimum) {
    yield stand
    return
  }
  const cells = new Map(), matrix = new T.Matrix4(), tint = new T.Color()
  for (let i = 0; i < stand.count; i++) {
    stand.getMatrixAt(i, matrix)
    const key = cellKey(matrix.elements[12], matrix.elements[14], span)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(i)
  }
  if (cells.size === 1) {
    yield stand
    return
  }
  stand.computeBoundingSphere()
  for (const list of cells.values()) {
    const mesh = new T.InstancedMesh(stand.geometry, stand.material, list.length)
    for (const [i, original] of list.entries()) {
      stand.getMatrixAt(original, matrix)
      mesh.setMatrixAt(i, matrix)
      if (stand.instanceColor) {
        stand.getColorAt(original, tint)
        mesh.setColorAt(i, tint)
      }
    }
    yield mesh
  }
}

// Keep sparse areas in large batches. Divide the busiest blocks so a street
// behind the viewer can be culled independently of the nearest railing. Every
// batch costs a draw call, and that is dearer than the boxes in it.
export function* propCells(parts, span = 320, software = false) {
  const cells = new Map()
  for (const part of parts) {
    const e = part[0].elements
    const key = cellKey(e[12], e[14], span)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(part)
  }
  for (const cell of cells.values()) {
    // On the CPU, one railing can otherwise pull an entire block of
    // fittings into a picture. Keep sparse stretches in the larger cells.
    const dense = software ? cell.length > 600 && span > 40 : cell.length > 5000 && span > 160
    if (dense) yield* propCells(cell, span / 2, software)
    else yield cell
  }
}

// Keep the original surfaces and UVs. Tiny cut edges and end caps no
// longer need triangles in the distance. Use the nearest point of the
// whole group, including for the reflected camera and binoculars.
export function edgeDetail(mesh, surface, distance, distant = surface, far = Infinity, stand, indexFor) {
  const geo = mesh.geometry, full = geo.index
  mesh.onBeforeRender = (renderer, scene, camera) => {
    // Use each patch's nearest edge on a walk. Keep the whole stand
    // together for binoculars and overhead views.
    const local = renderer && stand?.isSphere && camera.near < .2 && camera.fov >= 50
    const bounds = local ? mesh.boundingSphere : stand ?? mesh.boundingSphere
    const near = bounds.distanceToPoint(camera.position) / camera.projectionMatrix.elements[5]
    // A smaller software picture needs fewer facets for the same outline.
    const scale = Math.max(renderer?.software ? .3 : 1, (renderer?.domElement.height ?? 0) / 1080)
    const detail = near > far * scale ? distant : near > distance * Math.min(1, scale) ? surface : full
    geo.setIndex(indexFor ? indexFor(detail) : detail)
  }
  mesh.onBeforeShadow = () => geo.setIndex(indexFor ? indexFor(full) : full)
}

// A thicket can have tens of thousands of short, hairline strokes.
// Fade them together on a software walk once even the longest segment
// approaches a pixel at the nearest edge. Re-evaluate for each lens.
export function fadeTwigs(lines) {
  const { geometry, material } = lines, { position } = geometry.attributes
  const { array } = position
  let longest = 0
  for (let i = 0; i < array.length; i += 6) {
    const x = array[i + 3] - array[i], y = array[i + 4] - array[i + 1], z = array[i + 5] - array[i + 2]
    longest = Math.max(longest, x * x + y * y + z * z)
  }
  const length = Math.sqrt(longest), centre = new T.Vector3()
  geometry.computeBoundingSphere()
  let opacity
  lines.onBeforeRender = (renderer, scene, camera, shape, paint) => {
    if (!renderer.software || !camera.isPerspectiveCamera || camera.fov < 50 || camera.near >= .2 ||
        shape !== geometry || paint !== material || position.version || shape.drawRange.count !== Infinity) return
    const scale = lines.matrixWorld.getMaxScaleOnAxis(), sphere = shape.boundingSphere
    centre.copy(sphere.center).applyMatrix4(lines.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    const depth = -centre.z - sphere.radius * scale
    if (depth <= 0) return
    const height = renderer.getRenderTarget()?.height ?? renderer.domElement.height
    const pixels = length * scale * height * camera.projectionMatrix.elements[5] / (2 * depth)
    if (pixels >= 1.25) return
    opacity = material.opacity
    material.opacity *= T.MathUtils.smoothstep(pixels, .75, 1.25)
    if (!material.opacity) shape.drawRange.count = 0
  }
  lines.onAfterRender = () => {
    if (opacity === undefined) return
    material.opacity = opacity
    geometry.drawRange.count = Infinity
    opacity = undefined
  }
  return lines
}

// How far away a batch still has something to draw, for a picture this tall and
// zoomed in this much. Beyond that it need not be submitted at all.
const reaches = new WeakMap()
export const batchReach = mesh => reaches.get(mesh)

// Furniture of the street, all of one size. It is left out where a piece takes up less than a pixel.
export function boundFurniture(mesh, size) {
  boundInstances(mesh)
  reaches.set(mesh, (height, zoom) => size * Math.max(850, height) * zoom)
}

// Trim is often flush with the wall that carries it, or only millimetres in front, so boxes
// and rods come a little nearer than they are. A pane or a sign on a box has to beat that.
export const onTrim = { polygonOffset: true, polygonOffsetUnits: -4 }

// Static, opaque boxes and six-sided rods. Pack larger fittings first so
// distant cells can submit just a prefix, without rebuilding GPU buffers.
// Use the largest face, with a lower bound for very long thin railings.
export function propMesh(geo, material, parts) {
  Object.assign(material, { polygonOffset: true, polygonOffsetUnits: -3 })
  const rod = geo.type === 'CylinderGeometry'
  const bands = new Map()
  let radius = 0
  let left = Infinity, right = -Infinity, back = Infinity, front = -Infinity
  let bottom = Infinity, top = -Infinity
  // Local unit boxes and rods can be very long and thin. A sphere around a
  // whole street can reach the camera while every part is still far away.
  // Project the enclosing box of each transformed part onto the ground.
  const half = rod ? 1 : 0.5
  for (const part of parts) {
    const e = part[0].elements
    const x = e[0] ** 2 + e[1] ** 2 + e[2] ** 2
    const y = e[4] ** 2 + e[5] ** 2 + e[6] ** 2
    const z = e[8] ** 2 + e[9] ** 2 + e[10] ** 2
    if (rod) radius = Math.max(radius, x)
    const dx = half * (Math.abs(e[0]) + Math.abs(e[8])) + 0.5 * Math.abs(e[4])
    const dy = half * (Math.abs(e[1]) + Math.abs(e[9])) + 0.5 * Math.abs(e[5])
    const dz = half * (Math.abs(e[2]) + Math.abs(e[10])) + 0.5 * Math.abs(e[6])
    bottom = Math.min(bottom, e[13] - dy)
    top = Math.max(top, e[13] + dy)
    left = Math.min(left, e[12] - dx)
    right = Math.max(right, e[12] + dx)
    back = Math.min(back, e[14] - dz)
    front = Math.max(front, e[14] + dz)
    const area = rod ? 2 * Math.sqrt(x * Math.max(4 * x, y)) : Math.sqrt(Math.max(x * y, x * z, y * z))
    const size = Math.sqrt(Math.max(area, Math.max(x, y, z) / 256))
    // Round up in quarter octaves. Always keep structural pieces.
    const band = size > 4 ? Infinity : 2 ** (Math.ceil(Math.log2(Math.max(.0625, size)) * 4) / 4)
    if (!bands.has(band)) bands.set(band, [])
    bands.get(band).push(part)
  }
  const mesh = new T.InstancedMesh(geo, material, parts.length)
  mesh.matrixAutoUpdate = false
  let tint = new T.Color()
  const tints = new Map(), sizes = [...bands.keys()].sort((a, b) => b - a)
  const counts = []
  let total = 0
  for (const size of sizes) {
    for (const [transform, color] of bands.get(size)) {
      mesh.setMatrixAt(total, transform)
      // The same few paints come back thousands of times.
      if (typeof color === 'number') {
        if (!tints.has(color)) tints.set(color, new T.Color(color))
        tint = tints.get(color)
      } else if (color !== undefined) tint = new T.Color(color)
      mesh.setColorAt(total++, tint)
    }
    counts.push(total)
  }
  mesh.boundingBox = new T.Box3(new T.Vector3(left, bottom, back), new T.Vector3(right, top, front))
  mesh.boundingSphere = mesh.boundingBox.getBoundingSphere(new T.Sphere())
  cullByBox(mesh, mesh.boundingBox)
  if (sizes[0] < Infinity) reaches.set(mesh, (height, zoom) => Math.max(95, sizes[0] * Math.max(850, height)) * zoom)
  // The ends of a rod are only needed close up. Re-select both count and
  // index for every camera and shadow.
  const { whole, near, open } = nearSides(geo, material)
  // Paint and snowballs look for the whole shape.
  geo.userData.full = whole
  const endRange = Math.max(95, Math.sqrt(radius) * 1200)
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const { x, z } = camera.position
    const dx = Math.max(0, left - x, x - right), dz = Math.max(0, back - z, z - front)
    const depth = Math.max(mesh.boundingSphere.distanceToPoint(camera.position),
      Math.sqrt(dx * dx + dz * dz)) / camera.projectionMatrix.elements[5]
    geo.setIndex(depth > endRange ? open : near)
    const pixels = Math.max(renderer.software ? 320 : 850, renderer.domElement.height)
    const limit = depth < (renderer.software ? 30 : 95) ? 0 : depth / pixels
    let i = 0
    while (i < sizes.length && sizes[i] >= limit) i++
    mesh.count = i ? counts[i - 1] : 0
  }
  mesh.onBeforeShadow = () => {
    mesh.count = total
    geo.setIndex(whole)
  }
  return mesh
}

export const forestRange = { shrubs: 430, mid: 1520, far: 2700 }

// Billboards are positioned in the vertex shader. Three's default bound would
// enclose only the unit quad at the origin. Use the real bases and leave room
// for the tallest crown to turn, lean and sway, including in the shadow pass.
export function billboards(geo, material, bounds, height) {
  geo.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
  geo.boundingSphere.radius += 2 * height
  const mesh = new T.Mesh(geo, material)
  cullByBox(mesh, bounds.clone().expandByScalar(2 * height))
  mesh.matrixAutoUpdate = false
  return mesh
}

// A gap between houses can reveal one corner of a stand with thousands
// of tree and shrub cards. Split only dense stands, down to a quarter
// of the usual 560 m width, to keep draw calls low across open country.
function* stands(base, span, forest, rows) {
  const cells = new Map()
  const count = rows ? rows.length : base.count
  for (let j = 0; j < count; j++) {
    const i = rows ? rows[j] : j
    const key = cellKey(base.getX(i), base.getZ(i), span)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(i)
  }
  for (const cell of cells.values()) {
    if (forest && cell.length > 3600 && span > 140) yield* stands(base, span / 2, forest, cell)
    else yield cell
  }
}

export function billboardTiles(source, material, span, forest = false) {
  const { base } = source.attributes
  const meshes = []
  for (const indices of stands(base, span, forest)) {
    // The forest shader already clips individual trees. Put the longest
    // ranges first so a whole band can be skipped without a buffer upload.
    let list = indices, farCount, trees
    if (forest) {
      const { species } = source.attributes
      const far = [], mid = [], shrubs = []
      for (const i of indices) {
        if (species.getX(i) > 7.5) shrubs.push(i)
        else if (variationOf(species.getW(i)) < .36) mid.push(i)
        else far.push(i)
      }
      farCount = far.length
      trees = farCount + mid.length
      list = far.concat(mid, shrubs)
    }
    const geo = new T.InstancedBufferGeometry()
    geo.setIndex(source.index)
    for (const [key, attr] of Object.entries(source.attributes)) {
      if (!attr.isInstancedBufferAttribute) {
        geo.setAttribute(key, attr)
        continue
      }
      const size = attr.itemSize
      const values = new attr.array.constructor(list.length * size)
      for (let j = 0; j < list.length; j++) {
        for (let k = 0; k < size; k++) values[j * size + k] = attr.array[list[j] * size + k]
      }
      geo.setAttribute(key, new T.InstancedBufferAttribute(values, size, attr.normalized))
    }
    let height = 0
    for (const i of list) height = Math.max(height, Math.abs(base.getW(i)))
    const bounds = new T.Box3().setFromBufferAttribute(geo.attributes.base), mesh = billboards(geo, material, bounds, height)
    if (forest) {
      // Let buildings and foreground plants fill the depth buffer before
      // the tree cards sample their atlas. Terrain still follows at 50.
      mesh.renderOrder = 1
      // Test the closest possible base, including on the mirrored pass.
      // The sun has no range cutoff and must see the entire patch.
      const all = list.length
      mesh.onBeforeRender = (_, scene, camera) => {
        const d = bounds.distanceToPoint(camera.position) - 1 // leave a metre for float rounding
        geo.instanceCount = d > forestRange.far ? 0 : d > forestRange.mid ? farCount : d > forestRange.shrubs ? trees : all
      }
      mesh.onBeforeShadow = () => { geo.instanceCount = all }
      if (farCount) reaches.set(mesh, () => forestRange.far)
      else reaches.set(mesh, () => trees ? forestRange.mid : forestRange.shrubs)
    }
    meshes.push(mesh)
  }
  return meshes
}
