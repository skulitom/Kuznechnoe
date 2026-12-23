import { Matrix4 } from 'three'
import { batchBox, batchReach } from './spatialBatches.js'

// Project nearby terrain grid lines onto four horizontal fans. Each bin
// records a *lower* bound on the skyline over the whole angular interval.
// A gap anywhere in that interval keeps the distant scenery visible.
const bins = 64, step = 4 / bins // lateral / forward in [-2, 2]
const reach = 200, slack = 1

export function ridgeHorizon(heights) {
  const width = Math.sqrt(heights.length), center = (width - 1) / 2
  const fans = Array.from({ length: 4 }, () => new Float64Array(bins))
  let x = Infinity, y, z

  function scan(fan, along, across, sign, stride, side) {
    fan.fill(0)
    // A line at most 200 m ahead and 400 m across is always on a full
    // resolution tile (including the 283 m from corner to tile centre).
    const first = Math.round(along / 4)
    for (let offset = 4; offset <= 49; offset += 3) {
      const row = first + sign * offset
      if (Math.abs(row) > center) break
      const d = (4 * row - along) * sign
      const base = (row + center) * stride
      // For a cached eye, movement along the ray's axis can shift the
      // intercept by twice as much as movement across it.
      const margin = 3 * slack
      for (let i = 0; i < bins; i++) {
        const start = across + (i * step - 2) * d
        const lo = Math.floor((start - margin) / 4) + center
        const hi = Math.ceil((start + step * d + margin) / 4) + center
        if (lo < 0 || hi >= width) continue
        let low = 32767
        for (let j = lo; j <= hi; j++) low = Math.min(low, heights[base + j * side])
        // A step back also lengthens the ray to the ridge. Use the
        // longest run and the highest eye allowed by the cache.
        fan[i] = Math.max(fan[i], (low * .01 - y - .1) / (d + slack))
      }
    }
  }

  function update(eye) {
    if (Math.abs(eye.x - x) <= slack && Math.abs(eye.z - z) <= slack &&
        eye.y <= y && eye.y >= y - .6) return false
    x = eye.x
    z = eye.z
    y = eye.y + .3
    scan(fans[0], x, z, 1, 1, width)
    scan(fans[1], x, z, -1, 1, width)
    scan(fans[2], z, x, 1, width, 1)
    scan(fans[3], z, x, -1, width, 1)
    return true
  }

  function hidden({ min, max }) {
    const dx = Math.max(min.x - x, x - max.x), dz = Math.max(min.z - z, z - max.z)
    const near = Math.max(dx, dz)
    if (near <= reach) return false
    const east = dx > dz
    const fan = east ? fans[+(x > max.x)] : fans[2 + (z > max.z)]
    const far = east ? Math.max(max.x - x, x - min.x) : Math.max(max.z - z, z - min.z)
    const left = east ? min.z - z : min.x - x, right = east ? max.z - z : max.x - x
    const start = Math.floor((2 + left / (left < 0 ? near : far)) / step)
    const end = Math.floor((2 + right / (right < 0 ? far : near)) / step)
    if (start < 0 || end >= bins) return false
    const slope = Math.max(0, (max.y - y) / near)
    for (let i = start; i <= end; i++) if (fan[i] <= slope) return false
    return true
  }
  return { update, hidden, get x() { return x }, get z() { return z } }
}

export function ridgeCulling(scene, renderer, sun, heights) {
  const horizon = ridgeHorizon(heights), identity = new Matrix4()
  const shadow = sun.shadow.getFrustum()
  let active = false, revision = 0, x, z, height, zoom
  // For each batch: how it is tested against the view, how far it can be seen, and what was
  // found out for the present place of the walker.
  const tests = [], reaches = [], found = []
  function inSight(frustum) {
    const i = this.hillAt, state = found[i]
    // Only the walk uses this eye. The sun, lake reflections and the
    // one-pixel sight ray still get their own complete view.
    const walking = active && frustum !== shadow && !renderer.getRenderTarget()
    // What a hill hides stays hidden until the walker has moved on.
    if (walking && state === -revision && this.matrixWorld.equals(identity)) return false
    if (!tests[i].call(this, frustum)) return false
    if (!walking || state === revision) return true
    const box = batchBox(this), reach = reaches[i]
    const visible = !(reach && beyond(box, reach(height, zoom))) && !horizon.hidden(box)
    found[i] = visible ? revision : -revision
    return visible || !this.matrixWorld.equals(identity)
  }
  scene.traverse(mesh => {
    if (!batchBox(mesh) || mesh.matrixAutoUpdate) return
    mesh.hillAt = tests.length
    tests.push(mesh.intersectsFrustum)
    reaches.push(batchReach(mesh))
    found.push(0)
    mesh.intersectsFrustum = inSight
  })
  // The eye may have moved by the slack since this was last asked.
  function beyond({ min, max }, reach) {
    const dx = Math.max(0, min.x - x, x - max.x), dz = Math.max(0, min.z - z, z - max.z)
    return Math.hypot(dx, dz) > reach + 2 * slack
  }
  return (eye, tall = 0, closer = 1) => {
    active = !!eye
    if (!active) return
    const zoomed = tall !== height || closer !== zoom
    if (!horizon.update(eye) && !zoomed) return
    revision++
    height = tall
    zoom = closer
    x = horizon.x
    z = horizon.z
  }
}
