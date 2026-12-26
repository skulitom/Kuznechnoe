// Distances and positions along a segment on the town map, in metres [x, z].
const { hypot } = Math
export const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// Metres along the line from its first point to each successive vertex.
export function lineDistances(line) {
  const at = [0]
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + dist(line[i - 1], line[i]))
  return at
}
