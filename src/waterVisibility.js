// The water shader projects a world point through the matrix saved with
// its last texture. Between small steps the ripples can use that pair
// again. Limit the error in lens space, and always catch up when stopped.
export function reuseReflection(last, camera, age) {
  if (age < 0 || age >= 0.065) return false
  const a = last.elements, b = camera.matrixWorld.elements
  const lens = Math.max(1, camera.projectionMatrix.elements[5])
  if (Math.abs(a[13] - b[13]) * lens > 0.07 ||
      ((a[12] - b[12]) ** 2 + (a[14] - b[14]) ** 2) * lens ** 2 > 0.48 ** 2) return false
  // At most about one texel of rotation, including roll.
  const tolerance = 0.002 / lens
  for (let i = 0; i < 11; i++) if (Math.abs(a[i] - b[i]) > tolerance) return false
  return true
}

// Sample the actual lake draw against the opaque scene depth. Never wait
// for the GPU. A missing result means we keep the last visibility decision.
// A new view, an exposed stream or swimming requests a fresh reflection.
export function waterVisibility() {
  let query, pending = false, visible = true
  let x, y, z, yawX, yawY, yawZ, fov, aspect
  return {
    needsMirror(gl, camera, nearWater) {
      if (pending && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
        visible = gl.getQueryParameter(query, gl.QUERY_RESULT)
        pending = false
      }
      const m = camera.matrixWorld.elements
      const moved = (m[12] - x) ** 2 + (m[13] - y) ** 2 + (m[14] - z) ** 2
      if (visible || nearWater || moved > 9 || camera.fov !== fov || camera.aspect !== aspect ||
          m[8] * yawX + m[9] * yawY + m[10] * yawZ < 0.996) {
        x = m[12]; y = m[13]; z = m[14]
        yawX = m[8]; yawY = m[9]; yawZ = m[10]
        fov = camera.fov
        aspect = camera.aspect
        return true
      }
      return false
    },
    begin(gl) {
      if (pending) return
      query ??= gl.createQuery()
      if (query) gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, query)
    },
    end(gl) {
      if (pending || !query) return
      gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE)
      pending = true
    },
  }
}
