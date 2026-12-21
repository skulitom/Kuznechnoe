// Sample the actual lake draw against the opaque scene depth. Never wait
// for the GPU. A missing result means we keep the last visibility decision.
// A new view, a nearby stream or swimming always gets a fresh reflection.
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
