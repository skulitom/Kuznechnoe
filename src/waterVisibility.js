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
  // Test against the camera that actually produced a hidden result.
  // Motion since the last *reflection* can be large even when every
  // intervening view was tested and the lake was behind the same hill.
  let sample = {}, last = {}
  return {
    needsMirror(gl, camera, nearWater) {
      if (pending && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
        visible = gl.getQueryParameter(query, gl.QUERY_RESULT)
        const old = last
        last = sample
        sample = old
        pending = false
      }
      const m = camera.matrixWorld.elements
      return visible || nearWater || camera.fov !== last.fov || camera.aspect !== last.aspect ||
        (m[12] - last.x) ** 2 + (m[13] - last.y) ** 2 + (m[14] - last.z) ** 2 > 9 ||
        m[8] * last.yawX + m[9] * last.yawY + m[10] * last.yawZ < 0.996
    },
    begin(gl, camera) {
      if (pending) return
      query ??= gl.createQuery()
      if (!query) return
      const m = camera.matrixWorld.elements
      sample.x = m[12]; sample.y = m[13]; sample.z = m[14]
      sample.yawX = m[8]; sample.yawY = m[9]; sample.yawZ = m[10]
      sample.fov = camera.fov
      sample.aspect = camera.aspect
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, query)
    },
    end(gl) {
      if (pending || !query) return
      gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE)
      pending = true
    },
  }
}
