import { driftNear } from './snowDrifts.js'

// Let raised marks disappear before the distant snow joins the old terrain.
export const printFade = `smoothstep(${driftNear - 7}., ${driftNear + 1}., distance(position.xz, cameraPosition.xz))`

// Above the drawn snow, or on the old surface where the wind has cleared
// it. Paving can still stand proud of a shallow drift.
export function printHeight(base, x, z, snowDepth, depth, paved = false) {
  if (!depth) return base + (paved ? .104 : .014)
  const top = snowDepth.surface ? snowDepth.surface(x, z) : base + depth
  return Math.max(top + .014, base + (paved ? .104 : .014))
}

// A sole (or paw) fits within a metre in every direction. Its four corners
// can straddle a ridge of the snow mesh, so split it on any of the three
// grid lines it crosses. Keep UVs continuous on the new shared edges.
export function cutPrint(points) {
  let faces = [[2, 3, 1, 0]]
  for (const project of [p => p.x, p => p.z, p => p.x + p.z]) {
    const at = points.map(project), first = Math.min(...at), cut = Math.floor(first) + 1
    if (cut >= Math.max(...at)) continue
    const split = []
    for (const face of faces) {
      const low = [], high = []
      let a = face.at(-1)
      for (const b of face) {
        const before = at[a] - cut, after = at[b] - cut
        if (before * after < 0) {
          const f = before / (before - after), p = points[a], q = points[b]
          low.push(points.length)
          high.push(points.length)
          points.push({ x: p.x + f * (q.x - p.x), z: p.z + f * (q.z - p.z),
            u: p.u + f * (q.u - p.u), v: p.v + f * (q.v - p.v) })
        }
        if (after <= 0) low.push(b)
        if (after >= 0) high.push(b)
        a = b
      }
      if (low.length > 2) split.push(low)
      if (high.length > 2) split.push(high)
    }
    faces = split
  }
  const index = []
  for (const face of faces)
    for (let i = 2; i < face.length; i++) index.push(face[0], face[i - 1], face[i])
  return index
}
