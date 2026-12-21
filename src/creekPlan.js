// Local metres, east and south. Share the axes and heights between Walk,
// the deck mesh, the guard rail and both boards over the railway.
export const span = [347.8, 8.2, Math.atan2(3.12, -9.1)]
export const reach = Math.hypot(9.1, 3.12)
export const deckHeight = (u) => 10.194 + u * 0.024
export const crossings = [
  [322.5, 27.4, Math.atan2(108.4, 36.2)],
  [316, 30.7, Math.atan2(29.5, 11.6)],
]
export const hatchCovers = [
  [357.6, 3.5],
  [360.1, 3.7],
]
export const brace = [372.5, -18.1, -0.29]
export const portal = [405.7, 28.6, -0.31]
export const trees = [
  [360.8, 13.4, 15.9, 1],
  [358.31, -4.71, 11.86, 3],
  [354.7, -19.1, 13, 2],
  [367.48, 24.02, 9.47, 1],
  [373.53, 39.61, 8.55, 3],
  [381.25, 57.1, 13.38, 1],
  [387.73, 36.45, 13.3, 1],
  [398.7, 61.84, 12.4, 1],
  [403.87, 64.36, 14.1, 2],
  [375.1, -52.98, 12.9, 2],
  [357.5, -59, 13.18, 1],
  [346.44, -44, 9.77, 1],
]
export const vergePosts = [
  [393.6, 59.2],
  [403.38, 80.3],
  [415.21, 111.43],
  [427.69, 144.1],
]
export const glasshouse = [405.3, 60.92, 1.199]
export const mast = [392.22, -36.7, 0.16]

export function creekFloor(x, z, ground) {
  if (x < 311 || x > 362 || z < 2 || z > 36) return ground
  const relative = ([a, b, t]) => [
    (x - a) * Math.cos(t) + (z - b) * Math.sin(t),
    (z - b) * Math.cos(t) - (x - a) * Math.sin(t),
  ]
  const [u, v] = relative(span)
  if (Math.abs(v) < 0.94 && u >= -0.87 && u <= reach + 0.84) {
    if (u < -0.001 || u > reach + 0.001) return Math.max(ground, deckHeight(u) - 0.078)
    return Math.max(ground, deckHeight(u))
  }
  for (const axis of crossings) {
    const [along, side] = relative(axis)
    if (Math.abs(along) < 1.5 && Math.abs(side) < 2.11) return ground + (Math.abs(side) < 1.7 ? 0.298 : 0.17)
  }
  for (const [a, b] of hatchCovers) if (Math.hypot(x - a, z - b) < 0.61) return ground + 0.124
  return ground
}

export function creekObstacles() {
  const rings = []
  function rect([x, z, t = 0], u, v, w, d, top) {
    const ring = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => {
      const i = u + (a * w) / 2,
        j = v + (b * d) / 2
      return [x + Math.cos(t) * i - Math.sin(t) * j, z + Math.sin(t) * i + Math.cos(t) * j]
    })
    rings.push({ ring, top })
  }
  rect(span, reach * 0.5, 0.891, reach, 0.054, (x, z) =>
    deckHeight((x - span[0]) * Math.cos(span[2]) + (z - span[1]) * Math.sin(span[2])) + 1.056)
  rect(brace, 0, 0, 0.24, 0.24)
  rect(brace, 3.38, 0, 0.23, 0.24)
  for (const s of [-1, 1]) {
    rect(portal, 0, s * 2.53, 0.33, 0.33)
    rect(portal, -3.92, s * 2.53, 0.29, 0.29)
  }
  for (const p of [...trees, ...vergePosts]) rect(p, 0, 0, 0.18, 0.18)
  rect(glasshouse, 0, 0, 6.1, 3)
  rect(mast, 0, 0, 1.61, 1.61)
  return rings
}
