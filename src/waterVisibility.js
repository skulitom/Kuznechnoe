// The reflection takes in a little more than the view. A flat mirror shows
// the same picture whichever way the eye is turned, so the spare edge can be
// used for a turn of the head before the landscape has to be drawn again.
export const spareView = 1.25
export const distantWater = (clearance, fov) => clearance >= 64 && fov >= 50

// The water shader projects a world point through the matrix saved with
// its last texture. Between small steps the ripples can use that pair
// again. Limit the error in lens space, and always catch up when stopped.
export function reuseReflection(last, camera, age, clearance = 0, fov = camera.fov) {
  // Far inland the same step moves the reflected landscape through
  // a much smaller angle. Still refresh for a zoom, a large turn,
  // or after half a second, even if the player has stopped.
  const distant = distantWater(clearance, camera.fov)
  if (age < 0 || age >= (distant ? .5 : .065)) return false
  if (fov !== camera.fov && (!distant || Math.abs(fov - camera.fov) > 1)) return false
  const a = last.elements, b = camera.matrixWorld.elements
  const { elements: p } = camera.projectionMatrix
  const lens = Math.max(1, p[5])
  const step = distant ? Math.min(3, clearance * .02) : .48
  if (Math.abs(a[13] - b[13]) * lens > (distant ? step * .1 : .07) ||
      ((a[12] - b[12]) ** 2 + (a[14] - b[14]) ** 2) * lens ** 2 > step ** 2) return false
  // All four corners of the view must still fall inside the picture, with
  // room for the ripples to bend it.
  const edge = spareView * .96 * (fov === camera.fov ? 1 : Math.tan(fov * Math.PI / 360) * p[5])
  for (let i = 0; i < 4; i++) {
    const u = (i & 1 ? 1 : -1) / p[0], v = (i & 2 ? 1 : -1) / p[5]
    const x = b[0] * u + b[4] * v - b[8], y = b[1] * u + b[5] * v - b[9], z = b[2] * u + b[6] * v - b[10]
    const depth = a[8] * x + a[9] * y + a[10] * z
    if (depth >= 0 ||
        Math.abs(a[0] * x + a[1] * y + a[2] * z) * p[0] > -depth * edge ||
        Math.abs(a[4] * x + a[5] * y + a[6] * z) * p[5] > -depth * edge) return false
  }
  return true
}

// Sample the actual lake draw against the opaque scene depth. Never wait
// for the GPU. A missing result means we keep the last visibility decision.
// Every frame asks again, so water that comes into view while turning gets its
// reflection a frame or two later. Also wait for that answer when jumping
// across town on foot, unless a shore or stream is close enough to matter.
export function waterVisibility() {
  const free = [], asked = []
  let active = null, made = 0, visible = true, ignore = 0
  let x, y, z, yawX, yawY, yawZ, fov, aspect
  let seenX, seenY, seenZ
  return {
    needsMirror(gl, camera, nearWater, inland = false) {
      while (asked.length && gl.getQueryParameter(asked[0].query, gl.QUERY_RESULT_AVAILABLE)) {
        const sample = asked.shift()
        const seen = !!gl.getQueryParameter(sample.query, gl.QUERY_RESULT)
        free.push(sample)
        if (ignore) ignore--
        else {
          visible = seen
          seenX = sample.x; seenY = sample.y; seenZ = sample.z
        }
      }
      const m = camera.matrixWorld.elements
      const across = (m[12] - x) ** 2 + (m[14] - z) ** 2
      const distance2 = across + (m[13] - y) ** 2
      const still = distance2 <= 9 &&
        m[8] * yawX + m[9] * yawY + m[10] * yawZ >= 0.95 &&
        Math.abs(camera.fov - fov) < 5 && camera.aspect === aspect
      x = m[12]; y = m[13]; z = m[14]
      yawX = m[8]; yawY = m[9]; yawZ = m[10]
      fov = camera.fov
      aspect = camera.aspect
      // Indoors even a short jump can expose the entire town to the
      // reflection camera. Wait for water pixels from the new position.
      if (!made || !still && (!inland || distance2 > 9)) {
        visible = !inland || made === 0
        seenX = yawX; seenY = yawY; seenZ = yawZ
        ignore = asked.length
      }
      // A reply can be several turns old. Inland, water behind us is
      // no reason to draw the town again. Keep asking in the new view.
      return nearWater || visible && (!inland || yawX * seenX + yawY * seenY + yawZ * seenZ >= 0)
    },
    begin(gl) {
      if (!free.length && made < 4) {
        const query = gl.createQuery()
        if (!query) return
        made++
        free.push({ query })
      }
      active = free.pop()
      if (active) {
        active.x = yawX; active.y = yawY; active.z = yawZ
        gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, active.query)
      }
    },
    end(gl) {
      if (!active) return
      gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE)
      asked.push(active)
      active = null
    },
  }
}
