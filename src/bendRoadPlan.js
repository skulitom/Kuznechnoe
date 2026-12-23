// The carriageway of Novostroyek where it swings up from the station towards Zavodskaya.
// Read from the Street View pass of an overcast spring day (camera at x 806, z 757) and checked
// against the panoramas of 2019 and 2025. The roadworks of that spring are left out.
const nodes = [
  [757, 754.03], [762.5, 754.7], [768.1, 755.4], [779.5, 756.8], [789.5, 757.3], [796.5, 757], [803, 755.95], [808, 754.5],
  [814.1, 752.45], [821.4, 749.8], [829, 746.7], [837, 743.3], [846, 739], [855.4, 733.5], [864, 726.4], [869.4, 720.6],
]

// Points about a metre apart: x, z, distance along, and the unit vector along the road.
export const bendCourse = (() => {
  const line = []
  for (let i = 1; i < nodes.length - 1; i++) {
    const [a, b, c, d] = [nodes[i - 1], nodes[i], nodes[i + 1], nodes[Math.min(nodes.length - 1, i + 2)]]
    const n = Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]))
    for (let j = 0; j < n + (i === nodes.length - 2); j++) {
      const t = j / n
      line.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)))
    }
  }
  let s = 0
  return line.map(([x, z], i) => {
    if (i) s += Math.hypot(x - line[i - 1][0], z - line[i - 1][1])
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], l = Math.hypot(q[0] - p[0], q[1] - p[1])
    return { x, z, s, dx: (q[0] - p[0]) / l, dz: (q[1] - p[1]) / l }
  })
})()
export const bendLength = bendCourse.at(-1).s

// Metres along the road and to the right of its middle, going east, to town metres and back.
export function bendSpot(s, d = 0) {
  let i = 1
  while (i < bendCourse.length - 1 && bendCourse[i].s < s) i++
  const a = bendCourse[i - 1], b = bendCourse[i], t = (s - a.s) / (b.s - a.s)
  const mix = (k) => a[k] + (b[k] - a[k]) * t
  return [mix('x') - mix('dz') * d, mix('z') + mix('dx') * d]
}
const legs = bendCourse.slice(1).map((b, i) => {
  const a = bendCourse[i], l = b.s - a.s
  return { x: a.x, z: a.z, s: a.s, l, ux: (b.x - a.x) / l, uz: (b.z - a.z) / l }
})
export function bendPosition(x, z) {
  let along = 0, off = 0, near = Infinity
  for (const { x: a, z: b, s, l, ux, uz } of legs) {
    const t = Math.max(0, Math.min(l, (x - a) * ux + (z - b) * uz)), u = x - a - ux * t, v = z - b - uz * t
    // Hypot takes its time, so leave out the legs that are plainly further away.
    if (u * u + v * v > near * near * 1.000001) continue
    const far = Math.hypot(u, v)
    if (far < near) { near = far; along = s + t; off = (ux * v - uz * u) < 0 ? -far : far }
  }
  return [along, off]
}

// The paint and wear, in the same metres. The southern edge line was moved once and the old one still shows.
export const edgeLine = 3.45, oldEdgeLine = { at: 3.95, from: 45, to: 88 }
// Bare reddish earth from the end of the bus platform to the bushes, narrowing uphill: distance, grass side.
const shoulder = [[42.4, 9.4], [46.9, 9.1], [51.2, 8.4], [58.1, 7.7], [66, 7], [79.7, 6.4], [92, 5.6], [112, 4.6]]
export const platformEnd = 42.6
export function shoulderEdge(s) {
  const next = shoulder.findIndex(([a]) => a >= s), i = next < 0 ? shoulder.length - 1 : Math.max(1, next), [a, p] = shoulder[i - 1], [b, q] = shoulder[i]
  return p + (q - p) * Math.max(0, Math.min(1, (s - a) / (b - a)))
}
// Cracks: half width in metres, how far they wander, then the points.
export const cracks = [
  // The joint down the middle, sealed with bitumen on the way to the crossing.
  [.045, .03, [4, .16], [14, .14], [24, .13], [31, .15], [35.8, .1], [38.4, .2], [41.6, .14], [44.6, .1]],
  [.008, .05, [44.4, .12], [47.1, .37], [48.3, .46], [51.6, .5], [54.5, .3], [60, .34], [68, .28], [77, .38], [86, .3]],
  // South lane.
  [.008, .1, [41.6, 3], [39.8, 2.81], [38.6, 2.74], [37.1, 2.05], [33.1, 1.81], [29, 2.1]],
  [.008, .07, [45.4, 3.2], [47.1, 3.1], [49.6, 2.86], [52.9, 2.55], [59, 2.14], [66, 2.3], [72, 1.9]],
  // The dark one along the bus bay.
  [.013, .06, [47.2, 4.5], [44, 4.8], [42.1, 4.94], [41.1, 4.97], [39.9, 5.08], [38.5, 4.9], [35.6, 5.02], [31.8, 4.7], [27, 4.86]],
  // North lane, round the holes.
  [.008, .09, [42.4, -.2], [40.6, -.8], [39.2, -1.1], [37.2, -1.3], [35.3, -1.7], [33, -1.5], [31.6, -2.4]],
  [.007, .08, [38.4, .1], [37.4, -.7], [36.4, -.9], [35.2, -1.6], [34.6, -2.5]],
  [.006, .08, [56, -1.2], [59.4, -1.6], [63, -1.4], [68.2, -2.1]],
  // Across.
  [.007, .08, [21.4, -3.4], [21.9, -1.2], [21.2, .7], [22, 3]],
  [.006, .08, [57.8, .4], [58.4, 1.6], [57.9, 3.3]],
  [.007, .09, [75.6, -3.3], [76.2, -.8], [75.8, 1.9], [76.4, 4.1]],
  [.006, .08, [12.2, -3.2], [12.8, -.6], [12.3, 2.4]],
]
// Where the asphalt has gone to small pieces beside the middle line.
export const crazed = { from: 45.2, to: 54.6, side: [.14, .92] }
// Shallow holes: along, across, half length, half width, turn.
export const holes = [
  [39.25, -1.16, .62, .2, .25], [38.72, -1.3, .28, .2, 0], [35.4, -1.68, .5, .13, -.2], [34.5, -1.9, .42, .11, .3], [38.35, .3, .3, .11, .5], [66.8, -1.7, .3, .13, .2],
]
export const sandyPatch = [41.15, 5.76, .3, .17, .2]

// Trodden earth at the foot of the path to the rest house, and the wet hollow and the standing
// water in it. Behind the other pavement a strip of black soil runs along the ditch.
export const pathMouth = [[800.9, 766.3], [807.3, 764.9], [806.6, 766.7], [803.9, 768.7], [801.9, 771.8], [799.3, 771.8], [799.7, 768.6]]
export const pathPuddles = [[800.7, 770.75, .82, .34, -.55], [799.75, 772.75, .55, .13, -.3]]
export const ditch = { from: 3.5, to: 43, near: -6.2, deep: [1, 1.9] }

export function onShoulder(x, z, margin = 0) {
  if (x < 806 - margin || x > 864 + margin || z < 720 - margin || z > 767 + margin) return false
  const [s, d] = bendPosition(x, z)
  return s > platformEnd - margin && s < bendLength - 2 && d > 3 && d < shoulderEdge(s) + margin
}
export function inPathMouth(x, z) {
  if (x < 799 || x > 808 || z < 764 || z > 772) return false
  let inside = false
  for (let i = 0, j = pathMouth.length - 1; i < pathMouth.length; j = i++) {
    const [a, b] = pathMouth[i], [c, d] = pathMouth[j]
    if (b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) inside = !inside
  }
  return inside
}
export function inDitch(x, z) {
  if (x < 764 || x > 808 || z < 740 || z > 754) return false
  const [s, d] = bendPosition(x, z)
  return s > ditch.from && s < ditch.to && d < ditch.near + .3 && d > ditch.near - 1.5
}
