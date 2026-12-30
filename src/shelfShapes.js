import * as T from 'three'

// An offer keeps its slots even when the batch is sorted for drawing.
// Raycast those instances alone using the same matrices as the display.
const cast = new T.Raycaster(), hits = [], probes = new WeakMap()
export function hitInstances(meshes, slots, eye, look, only) {
  cast.set(eye, look)
  for (const [key, index] of slots) {
    if (only !== undefined && key !== only) continue
    const mesh = meshes.get(key)
    if (!mesh) continue
    let probe = probes.get(mesh)
    if (!probe) probes.set(mesh, probe = new T.Mesh(mesh.geometry, mesh.material))
    mesh.getMatrixAt(index, probe.matrixWorld)
    probe.raycast(cast, hits)
  }
  let near = Infinity
  for (const hit of hits) near = Math.min(near, hit.distance)
  hits.length = 0
  return near
}

const ray = new T.Ray(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), point = new T.Vector3()
// Test one sale's triangles, using the live index so a bought pack
// leaves a gap on the same sheet as its neighbours.
export function hitSheet(beam, page, start, end) {
  if (!page.index) return Infinity
  const { points, index: { array } } = page
  let nearest = Infinity
  for (let i = start; i < end; i += 3) {
    a.fromArray(points, array[i] * 3)
    b.fromArray(points, array[i + 1] * 3)
    c.fromArray(points, array[i + 2] * 3)
    if (beam.intersectTriangle(a, b, c, false, point)) nearest = Math.min(nearest, beam.origin.distanceToSquared(point))
  }
  return Math.sqrt(nearest)
}

function hitShape(page, pieces, eye, look) {
  ray.set(eye, look)
  let nearest = Infinity
  for (const { start, end, box } of pieces) {
    if (pieces.length > 1 && !ray.intersectsBox(box)) continue
    nearest = Math.min(nearest, hitSheet(ray, page, start, end))
  }
  return nearest
}

// Different silhouettes can share one draw. Leave positions and paint on
// the reusable prototypes alone, baking the shop's light as we place them.
export function shelfShapes() {
  const items = [], page = {}
  const place = new T.Object3D()
  let vertices = 0, count = 0
  function shape(geometry, x, y, d, w = 1, h = 1, l = 1, color = 0xffffff, angle = 0, tilt = 0, roll = 0) {
    const n = geometry.attributes.position.count
    vertices += n
    count += geometry.index?.count ?? n
    items.push({ geometry, x, y, d, w, h, l, color, angle, tilt, roll, end: count })
  }
  function placeShape({ x, y, d, w, h, l, angle, tilt, roll }) {
    place.position.set(x, y, -d)
    place.scale.set(w, h, l)
    place.rotation.set(tilt, angle, roll, 'YXZ')
    place.updateMatrix()
  }
  // Called just after laying one sale. A low crust or a tilted pile can
  // extend beyond the ticket's box, even below the lip of the tray.
  function target(part) {
    const bounds = new T.Box3(), pieces = []
    for (let i = items.length - 1; i >= 0 && items[i].end > part.start; i--) {
      const item = items[i], { geometry } = item
      if (!geometry.boundingBox) geometry.computeBoundingBox()
      placeShape(item)
      const box = geometry.boundingBox.clone().applyMatrix4(place.matrix)
      bounds.union(box)
      pieces.push({ box, start: items[i - 1]?.end ?? 0, end: item.end })
    }
    return { bounds, pick: hitShape.bind(null, page, pieces) }
  }

  function* build(group) {
    if (!count) return
    yield
    const points = new Float32Array(vertices * 3), colors = new Float32Array(vertices * 3)
    const indices = vertices > 65535 ? new Uint32Array(count) : new Uint16Array(count)
    const tint = new T.Color(), paint = new T.Color()
    const slope = new T.Matrix3(), point = new T.Vector3(), dir = new T.Vector3()
    let offset = 0, at = 0, next = 6000
    for (const item of items) {
      if (offset >= next) {
        yield
        next = offset + 6000
      }
      placeShape(item)
      const { geometry, x, y, color } = item
      slope.getNormalMatrix(place.matrix)
      const { position, normal, color: base } = geometry.attributes
      const beam = .91 + .09 * Math.cos(2.586 * (x - 1.05))
      tint.set(color).multiplyScalar(beam * (.55 + .45 * T.MathUtils.smoothstep(y, .1, .91)))
      for (let i = 0; i < position.count; i++) {
        const j = (offset + i) * 3
        point.fromBufferAttribute(position, i).applyMatrix4(place.matrix).toArray(points, j)
        dir.fromBufferAttribute(normal, i).applyNormalMatrix(slope)
        const light = .76 + .23 * dir.y + .1 * dir.x + .085 * dir.z
        paint.copy(tint)
        if (base) {
          paint.r *= base.getX(i)
          paint.g *= base.getY(i)
          paint.b *= base.getZ(i)
        }
        paint.multiplyScalar(light).toArray(colors, j)
      }
      const index = geometry.index
      if (index) for (let i = 0; i < index.count; i++) indices[at++] = offset + index.getX(i)
      else for (let i = 0; i < position.count; i++) indices[at++] = offset + i
      offset += position.count
    }
    items.length = 0
    const g = new T.BufferGeometry()
    page.points = points
    page.index = new T.BufferAttribute(indices, 1).setUsage(T.DynamicDrawUsage)
    g.setIndex(page.index)
    g.setAttribute('position', new T.BufferAttribute(points, 3))
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    group.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
  }
  return { shape, build, page, target, get count() { return count } }
}
