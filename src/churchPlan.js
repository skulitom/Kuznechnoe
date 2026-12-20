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
export const porchStart = -11.8
export const stepRise = 0.157
export const treads = 6
export const porchLevel = treads * stepRise
const rectangle = (u, w, a, b) =>
  [
    [u - a, w - b],
    [u + a, w - b],
    [u + a, w + b],
    [u - a, w + b],
  ].map((p) => churchPoint(...p))
export function churchBarriers() {
  return [
    rectangle(naveCentre, 0, naveRadius, 5.98),
    rectangle(-6.1, 0, 2.5, 5.68),
    Array.from({ length: 31 }, (_, i) =>
      churchPoint(
        altar + apseRadius * Math.cos((i * Math.PI) / 30 - Math.PI / 2),
        apseRadius * Math.sin((i * Math.PI) / 30 - Math.PI / 2),
      ),
    ),
    ...[-1, 1].map((sign) => rectangle(-11.05, sign * 1.56, 0.48, 0.48)),
    rectangle(...memorial, 0.39, 0.56),
  ]
}

export function churchFloor(x, z, ground) {
  if (Math.abs(x - 1205) > 16 || Math.abs(z - 426) > 16) return ground
  const [u, w] = churchLocal(x, z)
  if (u < porchStart || u > -8.5 || Math.abs(w) > 1.99) return ground
  const count = Math.min(treads, 1 + Math.floor((u - porchStart) / 0.314))
  return Math.max(ground, 26.25 + count * stepRise)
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
