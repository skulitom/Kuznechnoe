import { Matrix4 } from 'three'
import { batchBox } from './spatialBatches.js'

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
  return { update, hidden }
}

export function ridgeCulling(scene, camera, sun, heights) {
  const horizon = ridgeHorizon(heights), identity = new Matrix4()
  let active = false, revision = 0, shadow
  const before = scene.onBeforeRender
  scene.onBeforeRender = function (renderer, scene, eye, target) {
    before.call(this, renderer, scene, eye, target)
    // Reflections and the sight ray each project from their own eye.
    // The sun also tests its own frustum during the main pass.
    active = eye === camera && !target && camera.near === .12
    if (active) {
      shadow = sun.shadow.getFrustum()
      if (horizon.update(camera.position)) revision++
    }
  }
  scene.traverse(mesh => {
    const box = batchBox(mesh)
    if (!box || mesh.matrixAutoUpdate) return
    const intersects = mesh.intersectsFrustum
    let checked = -1, visible
    mesh.intersectsFrustum = function (frustum) {
      if (!intersects.call(this, frustum)) return false
      if (!active || frustum === shadow || !this.matrixWorld.equals(identity)) return true
      if (checked !== revision) {
        visible = !horizon.hidden(box)
        checked = revision
      }
      return visible
    }
  })
}
