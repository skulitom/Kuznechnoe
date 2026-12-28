import { Box3, Frustum, Matrix4, Vector3 } from 'three'
import { market, shopFloor } from './novostroyekPlan.js'
import { rear, salesEnd } from './marketPlan.js'

// The entrance is glazed, so the whole supermarket can't be treated as
// a solid house. Use the opaque wall panels in salesFloor individually.
const c = Math.cos(market.a), s = Math.sin(market.a)
const along = [c, s], depth = [s, -c]
const stride = .16, margin = stride + .04

// The sales floor has just one exit. Allow the whole height of the
// glazed bay, including its lintel, whether the doors are open or shut.
const entrance = new Box3(new Vector3(0, 0, -.2), new Vector3(3.3, 5, 0))
const placement = new Matrix4().makeRotationY(-market.a).setPosition(market.x, shopFloor, market.z)

// The least a corner of a world box can project along this direction.
function least({ min, max }, x, z) {
  return x * (x > 0 ? min.x : max.x) + z * (z > 0 ? min.z : max.z)
}

export function marketWalls() {
  let x, y, z, clearance, inside = false
  const frustum = new Frustum(), view = new Matrix4()
  const walls = []
  function update(eye, camera) {
    const was = walls.length > 0
    if (!camera?.isPerspectiveCamera || eye.y <= shopFloor + margin || eye.y >= shopFloor + 4.8 - margin) {
      inside = false
      walls.length = 0
      return was
    }
    const lens = camera.projectionMatrix.elements
    const near = camera.near * Math.hypot(1, (1 + Math.abs(lens[8])) / lens[0], (1 + Math.abs(lens[9])) / lens[5])
    if (was && near === clearance && Math.hypot(eye.x - x, eye.y - y, eye.z - z) <= stride) return false
    walls.length = 0
    x = eye.x
    y = eye.y
    z = eye.z
    clearance = near
    const u = c * (x - market.x) + s * (z - market.z), d = s * (x - market.x) - c * (z - market.z)
    // The whole near plane must clear the walls, raised tile and roof,
    // even after a step within the cached position.
    inside = Math.min(u - .25, salesEnd - .05 - u, d - .2, rear - .05 - d,
      y - shopFloor - .18, shopFloor + 4.8 - y) > near + margin
    // Each side plane goes through the eye and a panel edge. Allow the
    // eye to move a stride in any direction before retesting the street.
    function panel([nx, nz], [tx, tz], gap, beyond, left, right) {
      if (Math.abs(gap) <= near + margin) return
      const distance = Math.abs(gap)
      nx *= Math.sign(gap)
      nz *= Math.sign(gap)
      const slope = reach => (reach - margin) / (distance + Math.sign(reach - margin) * margin)
      const a = slope(left), b = slope(right)
      walls.push({ nx, nz, near: nx * x + nz * z + beyond,
        ax: nx * a + tx, az: nz * a + tz, bx: nx * b - tx, bz: nz * b - tz,
        down: slope(y - shopFloor), up: slope(shopFloor + 4.8 - y) })
    }
    // Keep the entire building and the entrance canopy in front of the cutoff.
    if (d < 0) panel(depth, along, .126 - d, market.d - d + .3, u - 3.3, salesEnd - u)
    if (d < rear) panel(depth, along, rear + .064 - d, market.d - d + .3, u - .2, salesEnd - u)
    else if (d > rear + .2) panel(depth, along, rear + .064 - d, d + 4.5, u - .2, salesEnd - u)
    if (u < 0) panel(along, depth, .141 - u, market.w - u + .3, d - .2, rear - d)
    if (u > salesEnd + .2) panel(along, depth, salesEnd + .056 - u, u + .3, d - .2, rear - d)
    return was || walls.length > 0
  }
  function hidden(box) {
    for (const p of walls) {
      const edge = least(box, p.nx, p.nz)
      if (edge <= p.near) continue
      const distance = edge - p.nx * x - p.nz * z
      if (box.max.y - y >= p.up * distance || y - box.min.y >= p.down * distance) continue
      if (least(box, p.ax, p.az) > p.ax * x + p.az * z && least(box, p.bx, p.bz) > p.bx * x + p.bz * z) return true
    }
    return false
  }
  function closed(camera) {
    if (!inside) return false
    // The view can turn without invalidating the cached wall tests.
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(placement)
    frustum.setFromProjectionMatrix(view, camera.coordinateSystem, camera.reversedDepth)
    return !frustum.intersectsBox(entrance)
  }
  return { update, hidden, closed }
}
