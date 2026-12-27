// Local u points along the nave towards the altar. The outer walls use
// the axes and extent of the four corners of OSM way 23983780.
export const parishId = 23983780
export const churchAxis = 0.943
export const churchCentre = [1204.8, 425.6]
const c = Math.cos(churchAxis),
  s = Math.sin(churchAxis)
export const churchPoint = (u, w) => [churchCentre[0] + u * c - w * s, churchCentre[1] + u * s + w * c]
export const churchLocal = (x, z) => [
  (x - churchCentre[0]) * c + (z - churchCentre[1]) * s,
  (z - churchCentre[1]) * c - (x - churchCentre[0]) * s,
]
export const naveCentre = 2.47,
  naveRadius = 6.08,
  altar = 8.55,
  apseRadius = 3.55
export const memorial = [14.75, -0.12]
export const churchBase = 26.25
export const porchStart = -11.8
export const stepRun = .314, stepHalf = 2.02
export const stepRise = 0.157
export const treads = 6
export const porchLevel = treads * stepRise
export const pier = { u: -11.05, w: 1.56, width: .976, depth: .952, radius: .406 }
export const crossPost = [0, 1.287, 0, .129, 2.48, .143]
export const crossArms = [[0, 1.944, 0, .133, .144, 2.029], [0, 2.282, 0, .129, .137, .731]]
export const plaque = [.097, 1.502, .513, .057, .489, .714]

// Each drain is measured along its wall, with the spout turned to one
// side. Keep the copper tube and its collision path on the same centreline.
export const drainRadius = .083
export function drainLine(point, x, y) {
  return [
    point(x + .24, .24, .49), point(x, .57, .23), point(x, y - .6, .23),
    point(x, y - .19, .46), point(x, y, .46),
  ]
}
const rectangle = (u, w, a, b) =>
  [
    [u - a, w - b],
    [u + a, w - b],
    [u + a, w + b],
    [u - a, w + b],
  ].map((p) => churchPoint(...p))
export function churchBarriers(terrain = () => churchBase) {
  const parts = [
    rectangle(naveCentre, 0, naveRadius, 5.98),
    rectangle(-6.1, 0, 2.5, 5.69),
    Array.from({ length: 49 }, (_, i) =>
      churchPoint(
        altar + apseRadius * Math.cos((i * Math.PI) / 48 - Math.PI / 2),
        apseRadius * Math.sin((i * Math.PI) / 48 - Math.PI / 2),
      ),
    ),
  ]
  const round = (u, w, r) => Array.from({ length: 12 }, (_, i) =>
    churchPoint(u + r * Math.cos(i * Math.PI / 6), w + r * Math.sin(i * Math.PI / 6)))
  function drain(point, x, high) {
    const line = drainLine(point, x, high)
    for (let i = 1; i < line.length; i++) {
      const [a, y, b] = line[i - 1], [A, Y, B] = line[i]
      const count = Math.max(1, Math.ceil(Math.hypot(A - a, B - b) / drainRadius))
      for (let j = 0; j < count; j++) {
        const t = (j + .5) / count
        parts.push({ ring: round(a + (A - a) * t, b + (B - b) * t, drainRadius),
          underside: churchBase + y + (Y - y) * j / count - drainRadius,
          to: churchBase + y + (Y - y) * (j + 1) / count + drainRadius })
      }
    }
  }
  for (const side of [-1, 1]) {
    const w = side * pier.w, ring = rectangle(pier.u, w, pier.width / 2, pier.depth / 2)
    parts.push({ ring, from: -Infinity, to: churchBase + 1.66 },
      { ring: round(pier.u, w, pier.radius), from: -Infinity, to: churchBase + 2.88 },
      { ring, underside: churchBase + 2.822, to: churchBase + 3.462 })
    drain((x, y, d) => [-8.6 - d, y, -x], side * 5.6, 6.38)
    for (const end of [-1, 1]) drain((x, y, d) => [naveCentre - side * x, y, side * (5.98 + d)], end * (naveRadius - .119), 8.537)
  }
  const [mu, mw] = memorial, base = terrain(...churchPoint(mu, mw))
  parts.push({ ring: rectangle(mu, mw, .59, .705), top: () => base + .1855 })
  for (const sign of [-1, 1]) {
    parts.push({ ring: rectangle(mu, mw + sign * .664, .593, .04), top: () => base + .278 },
      { ring: rectangle(mu + sign * .558, mw, .04, .6895), top: () => base + .278 })
  }
  for (const piece of [crossPost, ...crossArms, plaque]) {
    const [u, y, w, width, height, depth] = piece
    const ring = rectangle(mu + u, mw + w, width / 2, depth / 2), to = base + y + height / 2
    parts.push(piece === crossPost ? { ring, from: -Infinity, to } : { ring, underside: base + y - height / 2, to })
  }
  return parts
}

export function churchFloor(x, z, ground) {
  if (Math.abs(x - 1205) > 16 || Math.abs(z - 426) > 16) return ground
  const [u, w] = churchLocal(x, z)
  if (u < porchStart || u > -8.566 || Math.abs(w) > stepHalf) return ground
  const count = Math.min(treads, 1 + Math.floor((u - porchStart) / stepRun))
  return Math.max(ground, churchBase + count * stepRise)
}

// The skyline in the approach photograph is open on the lake side of
// the gravel lane. Keep the two wooded flanks and the trees at the crest.
export function churchOpening(x, z) {
  if (x < 1080 || x > 1240 || z < 318 || z > 495) return false
  const verge = z - 321.2 - ((x - 1081.6) * 73.9) / 95.5
  return (
    (x <= 1182 && Math.abs(verge) < 6.64) ||
    (x > 1114 && x < 1185 && verge > 0 && z < 481 && x > 1119 - 0.27 * (z - 373)) ||
    Math.hypot(x - 1205, (z - 426) * 0.73) < 26 ||
    (x > 1192 && x < 1214 && z > 386 && z < 415)
  )
}
export function churchGrade(raw) {
  const n = Math.sqrt(raw.length),
    s = 5600 / (n - 1)
  for (let x = 1192; x <= 1236; x += s)
    for (let z = 420; z <= 456; z += s) {
      const [u, w] = churchLocal(x, z)
      const cut = 1.15 * Math.exp(-(((u - 16.8) / 5.56) ** 2 + ((w + 2.4) / 5.57) ** 2))
      raw[((z + 2800) * n + x + 2800) / s] -= Math.round(100 * cut)
    }
}
