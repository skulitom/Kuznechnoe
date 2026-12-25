// Two surfaces in one plane, facing the same way, take turns to show and
// flicker as one walks. Find such pairs among the boxes and flat panels of a
// model, leaving out what lies inside something solid and what looks the same.
import * as T from 'three'

const corners = [
  [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]],
  [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
  [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]],
  [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
  [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
  [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]],
]

function surfaces(root) {
  const faces = [], solids = []
  root.updateMatrixWorld(true)
  root.traverse(mesh => {
    if (!mesh.isMesh || mesh.material.transparent) return
    const { geometry } = mesh
    if (mesh.isInstancedMesh) {
      if (geometry.type !== 'BoxGeometry') return
      const own = new T.Matrix4(), tint = new T.Color()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, own)
        const world = own.clone().premultiply(mesh.matrixWorld)
        mesh.getColorAt(i, tint)
        const solid = solids.push({ inverse: world.clone().invert() }) - 1
        for (const side of corners) {
          const points = side.map(p => new T.Vector3(...p).multiplyScalar(0.5).applyMatrix4(world))
          faces.push({ points, solid, look: '#' + tint.getHexString() })
        }
      }
      return
    }
    const at = geometry.getAttribute('position'), index = geometry.index, uv = geometry.getAttribute('uv')
    if (!index) return
    const point = i => new T.Vector3().fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld)
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => index.getX(i + k)), points = [a, b, c].map(point)
      const look = `print ${mesh.material.id} ${uv ? [uv.getX(a), uv.getY(a)].map(v => v.toFixed(3)) : ''}`
      faces.push({ points, look, thin: true })
      if (mesh.material.side === T.DoubleSide) faces.push({ points: points.toReversed(), look, thin: true })
    }
  })
  return { faces: faces.filter(f => plane(f)), solids }
}

function plane(f) {
  const [a, b, c] = f.points
  f.normal = new T.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a))
  if (f.normal.length() < 1e-8) return false
  f.normal.normalize()
  f.offset = f.normal.dot(a)
  f.box = new T.Box3().setFromPoints(f.points)
  return true
}

// Cut one convex outline by another, both in the same plane.
function shared(f, g) {
  let points = f.points
  for (let i = 0; i < g.points.length && points.length; i++) {
    const a = g.points[i], inward = new T.Vector3().crossVectors(g.normal, g.points[(i + 1) % g.points.length].clone().sub(a)).normalize()
    const far = points.map(p => inward.dot(p) - inward.dot(a)), out = []
    points.forEach((p, k) => {
      const n = (k + 1) % points.length
      if (far[k] >= 0) out.push(p)
      if (far[k] * far[n] < 0) out.push(p.clone().lerp(points[n], far[k] / (far[k] - far[n])))
    })
    points = out
  }
  return points
}

function area(points, normal) {
  const sum = new T.Vector3()
  for (let i = 1; i + 1 < points.length; i++)
    sum.add(new T.Vector3().crossVectors(points[i].clone().sub(points[0]), points[i + 1].clone().sub(points[0])))
  return sum.dot(normal) / 2
}

// `gap` is how near two planes may be, in metres, and `least` the smallest patch worth a look.
export function overlaps(root, { gap = 0.0006, least = 0.0003, visible = () => true } = {}) {
  const { faces, solids } = surfaces(root), shelves = new Map(), found = []
  const key = (f, step) => [f.normal.x, f.normal.y, f.normal.z].map(v => Math.round(v * 200)).join() + '|' + (Math.floor(f.offset / 0.01) + step)
  for (const f of faces) (shelves.get(key(f, 0)) ?? shelves.set(key(f, 0), []).get(key(f, 0))).push(f)
  const inside = p => solids.some(({ inverse }) => {
    const q = p.clone().applyMatrix4(inverse)
    return Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)) < 0.5
  })
  // A print or plaster a few millimetres in front covers it as well.
  const thin = faces.filter(f => f.thin)
  const covered = (p, normal) => thin.some(f => {
    const ahead = f.offset - f.normal.dot(p)
    if (f.normal.dot(normal) < 0.999 || ahead <= gap || ahead > 0.012) return false
    return f.points.every((a, i) => new T.Vector3().crossVectors(f.normal, f.points[(i + 1) % f.points.length].clone().sub(a)).dot(p.clone().sub(a)) > -1e-6)
  })
  const seen = new Set()
  for (const f of faces) for (const step of [-1, 0, 1]) for (const g of shelves.get(key(f, step)) ?? []) {
    if (f === g || f.look === g.look || f.solid !== undefined && f.solid === g.solid) continue
    if (Math.abs(f.offset - g.offset) > gap || f.normal.dot(g.normal) < 0.99999 || !f.box.clone().expandByScalar(gap).intersectsBox(g.box)) continue
    const patch = shared(f, g), size = area(patch, f.normal)
    if (size < least) continue
    const middle = patch.reduce((sum, p) => sum.add(p), new T.Vector3()).divideScalar(patch.length)
    // Behind a lid, a wall or a thin gap nobody sees it.
    if ([0.002, 0.012].some(d => inside(middle.clone().addScaledVector(f.normal, d))) || covered(middle, f.normal) || !visible(middle, f.normal)) continue
    const id = [middle.x, middle.y, middle.z].map(v => v.toFixed(3)).join() + [f.look, g.look].sort().join()
    if (seen.has(id)) continue
    seen.add(id)
    found.push({ middle, normal: f.normal, size, looks: [f.look, g.look], patch })
  }
  return found.sort((a, b) => b.size - a.size)
}
