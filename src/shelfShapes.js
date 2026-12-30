import * as T from 'three'

// Different silhouettes can share one draw. Leave positions and paint on
// the reusable prototypes alone, baking the shop's light as we place them.
export function shelfShapes() {
  const items = [], page = {}
  let vertices = 0, count = 0
  function shape(geometry, x, y, d, w = 1, h = 1, l = 1, color = 0xffffff, angle = 0, tilt = 0, roll = 0) {
    const n = geometry.attributes.position.count
    vertices += n
    count += geometry.index?.count ?? n
    items.push({ geometry, x, y, d, w, h, l, color, angle, tilt, roll })
  }

  function* build(group) {
    if (!count) return
    yield
    const points = new Float32Array(vertices * 3), colors = new Float32Array(vertices * 3)
    const indices = vertices > 65535 ? new Uint32Array(count) : new Uint16Array(count)
    const place = new T.Object3D(), tint = new T.Color(), paint = new T.Color()
    const slope = new T.Matrix3(), point = new T.Vector3(), dir = new T.Vector3()
    let offset = 0, at = 0, next = 6000
    for (const { geometry, x, y, d, w, h, l, color, angle, tilt, roll } of items) {
      if (offset >= next) {
        yield
        next = offset + 6000
      }
      place.position.set(x, y, -d)
      place.scale.set(w, h, l)
      place.rotation.set(tilt, angle, roll, 'YXZ')
      place.updateMatrix()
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
    page.index = new T.BufferAttribute(indices, 1).setUsage(T.DynamicDrawUsage)
    g.setIndex(page.index)
    g.setAttribute('position', new T.BufferAttribute(points, 3))
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    group.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
  }
  return { shape, build, page, get count() { return count } }
}
