// Distance to a convex outline, zero inside.
export function outside(ring, u, w) {
  let gap = Infinity, side = 0, within = true
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = ring[i], [A, B] = ring[(i + 1) % ring.length]
    const du = A - a, dw = B - b
    const turn = Math.sign(du * (w - b) - dw * (u - a))
    if (turn && side && turn !== side) within = false
    side ||= turn
    const t = Math.min(1, Math.max(0, ((u - a) * du + (w - b) * dw) / (du * du + dw * dw)))
    gap = Math.min(gap, Math.hypot(u - a - t * du, w - b - t * dw))
  }
  return within ? 0 : gap
}
export const nearest = (rings, u, w) => Math.min(...rings.map(ring => outside(ring, u, w)))

// Whether a spot lies within a margin of any of these outlines. Plants, stones and
// steps ask this all the time, mostly from far away, so look at the extents first.
export function region(rings) {
  const extents = rings.map(ring => {
    const us = ring.map(p => p[0]), ws = ring.map(p => p[1])
    return [ring, Math.min(...us), Math.max(...us), Math.min(...ws), Math.max(...ws)]
  })
  return (u, w, pad = 0) => {
    const reach = pad + 1e-3
    for (const [ring, left, right, low, high] of extents)
      if (u > left - reach && u < right + reach && w > low - reach && w < high + reach && outside(ring, u, w) < pad + 1e-6) return true
    return false
  }
}
