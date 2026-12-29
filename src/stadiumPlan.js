// Local metres. The long edges of the mapped sports ground are slightly
// skewed relative to the west school wing. Positive v runs towards the woods.
export const schoolId = 621965629
function site(x, z, angle, height) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return {
    x,
    z,
    angle,
    height,
    point: (u, v) => [x + c * u - s * v, z + s * u + c * v],
    axes: (X, Z) => [c * (X - x) + s * (Z - z), c * (Z - z) - s * (X - x)],
  }
}
export const school = site(911.2, -434.1, Math.atan2(7.4, 21.1))
export const field = site(...school.point(-55.4, -7.6), school.angle + 0.032, 25.83)
export const court = site(...school.point(3.1, 35.1), school.angle, 24.72)
export const trackWidth = 33.5,
  trackEnd = 66,
  bend = 20
export const goalLine = 44,
  touchLine = 28,
  post = 3.66
export const goalFrame = { bar: 2.44, roof: .77, depth: 2 }
export const seats = [-25, -17, -9, 9, 17, 25]
// Back of the spectator benches. Leave both paths and the middle aisle open.
export const sideNet = { u: 36, height: 3.65, runs: [[-42, -3], [3, 30]] }
export const courtPost = 11.94
export const courtRim = { at: 10.46, height: 3.05, radius: .23, tube: .021 }
export const courtNet = side => side < 0 ? 'westCourtNet' : 'eastCourtNet'
export const yardCircle = school.point(54.8, 26)
export const yardLinks = [
  [school.point(-16, 26.2), field.point(33.2, 32.4)],
  [school.point(3, 26.2), court.point(0, -6.5)],
  [school.point(54.8, 9.5), yardCircle, school.point(54.8, 39)],
  [
    school.point(87, 7),
    school.point(79, 22),
    school.point(71, 31),
    school.point(60, 36),
    school.point(54.8, 39),
    school.point(20, 39),
  ],
  [school.point(-10, -52), field.point(33.2, -44)],
]
function edge(u, v) {
  const a = Math.abs(u) - trackWidth + bend,
    b = Math.abs(v) - trackEnd + bend
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - bend
}
export function onStadium(x, z, margin = 0) {
  if (x < 791 || x > 943 || z < -550 || z > -365) return false
  if (edge(...field.axes(x, z)) <= margin) return true
  const [u, v] = court.axes(x, z)
  return Math.abs(u) < 13 + margin && Math.abs(v) < 7.2 + margin
}

// Above the back drive, looking towards the school with the pitch on
// the right. The granite lip, tree groups and stumps are estimates from
// the winter views. Keep a gap between the two stands at the skyline.
export const schoolPines = [
  [-4.8, -96, 16, .24], [-8.1, -95, 15, .2], [-11, -100, 13, .19],
  [15.4, -98, 17, .23], [19, -95, 15, .22], [20, -104, 16, .18],
  [-1.7, -108, 14, .18], [-6, -112, 17, .24], [12.4, -110, 16, .21],
  [17, -114, 14, .17], [-12.4, -124, 16, .2], [21, -123, 18, .25],
  [26, -134, 16, .22], [24, -139, 14, .17], [26, -146, 19, .25],
  // The group beside the pitch frames the downhill view. Looking back
  // uphill, a thinner row separates the two ledges from the cutover.
  [1.4, -102.4, 15.8, .19], [-2.6, -100.3, 13.4, .16], [-4.2, -106.2, 13, .15],
  [-7.1, -117.9, 15.4, .18], [14.3, -117.3, 14.7, .19],
  [22.4, -150.8, 13.8, .16], [26.4, -153.1, 15.7, .17],
]
export const schoolSnags = [
  [-16, -134, 8.4, .13], [-12, -146, 10, .14], [-6, -152, 7.4, .1],
  [3, -157, 11.3, .16], [13, -152, 8.3, .12], [20, -146, 6.2, .1],
  [-2, -139, 5.7, .095], [9, -146, 6, .105],
  [1.7, -158.6, 6.2, .087], [16, -161, 7.3, .088], [-14, -151.7, 9.1, .096],
]

// Keep the open school grounds clear of procedural forest. Hand-placed
// trees in the little garden and planters still use the same terrain.
export function schoolClearing(x, z) {
  if (x < 785 || x > 1030 || z < -640 || z > -350) return false
  if (onStadium(x, z, 6)) return true
  const [u, v] = school.axes(x, z)
  if (v < -69 && v > -199) {
    const edge = 33 + 3 * Math.sin(v * .24) + 2 * Math.cos(u * 1.4 + v * .43)
    if (Math.abs(u - 6) < edge && v > -198 + .019 * (u - 6) ** 2) return true
  }
  return u > -24 && u < 116 && v < 45 && v > (u < 18 ? -69 : -20)
}

// North of the stumps, the winter skyline is a low belt of scrub. The
// survey's surface stays close to the ground through v = -215, then
// climbs gradually above it. Keep the tall pines on the flanks.
export function schoolRegrowth(x, z, height) {
  if (x < 910 || x > 1080 || z < -710 || z > -552) return height
  const [u, v] = school.axes(x, z)
  const side = (Math.abs(u - 9) - 22) / 23
  const end = Math.max((v + 169) / 26, (-v - 215) / 60)
  const t = Math.min(1, Math.max(0, side, end))
  return height * (.22 + .78 * t * t * (3 - 2 * t))
}

// Flatten the playing surface and track together. Extend beyond the lip
// by a grid diagonal so even triangles spanning the boundary stay level.
export function gradeStadium(grid) {
  const n = Math.sqrt(grid.length),
    step = 5600 / (n - 1)
  for (let j = Math.floor((2800 - 553) / step); j <= Math.ceil((2800 - 365) / step); j++) {
    for (let i = Math.floor((2800 + 780) / step); i <= Math.ceil((2800 + 942) / step); i++) {
      const x = i * step - 2800,
        z = j * step - 2800,
        k = j * n + i
      const [u, v] = court.axes(x, z)
      const side = Math.max(Math.abs(u) - 13, Math.abs(v) - 7.2)
      const pitch = edge(...field.axes(x, z))
      const pad = side < pitch ? court : field
      const t = Math.max(0, Math.min(1, (Math.min(pitch, side) - 5.66) / 10))
      if (t < 1) grid[k] = Math.round(pad.height * 100 + (grid[k] - pad.height * 100) * t * t * (3 - 2 * t))
    }
  }
}
// Both frames sit a little above the graded terrain. The uprights stand
// on the ground, but the clearances under the pull-up bars are different.
export const sportLift = .044
export const exercisePosts = [], exerciseRails = []
for (const side of [-1, 1]) {
  const u = 1.2 + side * 5.2
  for (let i = 0; i < 4; i++) {
    const height = 1.4 + i * .35, v = 52.6 + i * 1.65
    exercisePosts.push([u, v, height + .09, .06])
    if (i < 3) exerciseRails.push([u, v, v + 1.65, height, .022])
  }
  const bar = 1.2 + side * .33
  for (const v of [53.6, 56.5]) exercisePosts.push([bar, v, 1.19, .045])
  exerciseRails.push([bar, 53.35, 56.75, 1.19, .035])
}

// Clearance under the equipment, including the open goal mouths.
// A thrown ball can pass under a rail or over it.
export function stadiumLid(x, z, feet, radius = .15) {
  if (x < 791 || x > 943 || z < -550 || z > -365) return Infinity
  const r = Math.min(.15, radius)
  if (Math.abs(x - court.x) < 14 && Math.abs(z - court.z) < 6) {
    const [a, v] = court.axes(x, z), u = Math.abs(a), y = court.height + sportLift
    const { at, radius, tube, height } = courtRim
    if (Math.abs(Math.hypot(u - at, v) - radius) <= tube + r && feet <= y + height + tube)
      return y + height - tube
    return Infinity
  }
  if (Math.abs(x - field.x) > 23 || Math.abs(z - field.z) > 47) return Infinity
  const [u, v] = field.axes(x, z), y = field.height + sportLift
  const d = Math.abs(v) - goalLine
  const { bar, roof, depth } = goalFrame
  if (Math.abs(u) <= post + r + .034 && d >= -r - .062 && d <= depth + r) {
    if (Math.abs(d) <= .062 + r && feet <= y + bar + .062) return y + bar - .062
    // The roof folds down to the grass. Sample the slope at both edges
    // of a head or ball so the net stops it from either direction.
    if (d + r > roof) {
      const slope = bar / (depth - roof)
      const high = Math.min(bar, (depth - d + r) * slope)
      if (feet <= y + high + .034) {
        if (Math.abs(u) >= post - r - .034) return y + .04
        return y + Math.max(0, depth - d - r) * slope
      }
    }
    if (d > 0 && d <= roof && feet <= y + bar + .021) return y + bar - .021
  }
  return Infinity
}

export function stadiumObstacles() {
  const shapes = []
  function outline(site, u, v, w, d) {
    const p = site.point
    return [
      p(u - w / 2, v - d / 2), p(u + w / 2, v - d / 2),
      p(u + w / 2, v + d / 2), p(u - w / 2, v + d / 2),
    ]
  }
  function barrier(site, u, v, w, d, height, support = false) {
    const ring = outline(site, u, v, w, d), y = site.height + sportLift + height
    shapes.push(support ? { ring, top: () => y } : { ring, from: -Infinity, to: y })
  }
  function span(site, u, v, w, d, low, high) {
    const base = site.height + sportLift
    shapes.push({ ring: outline(site, u, v, w, d), underside: base + low, to: base + high })
  }
  const { bar, roof, depth } = goalFrame
  for (const end of [-1, 1]) {
    for (const sign of [-1, 1]) {
      barrier(field, sign * post, end * (goalLine + roof / 2), .124, roof + .124, bar + .062)
      barrier(field, sign * post, end * (goalLine + depth / 2), .076, depth, .078)
      barrier(field, sign * touchLine, end * goalLine, .048, .048, 1.61)
    }
    barrier(field, 0, end * (goalLine + depth), post * 2, .076, .078)
    barrier(field, 0, end * (goalLine + 4.5), 21.126, .126, 5.12)
    barrier(court, end * courtPost, 0, .16, .16, 3.62)
    span(court, end * 10.91, 0, .085, 1.81, 2.905, 4.015)
    span(court, end * 10.77, 0, .2, .12, 3.015, 3.085)
  }
  for (const [u, v, height, radius] of exercisePosts)
    barrier(field, u, v, 2 * radius, 2 * radius, height)
  for (const [u, start, end, h, r] of exerciseRails)
    span(field, u, (start + end) / 2, 2 * r, end - start, h - r, h + r)
  for (const [a, b] of sideNet.runs) barrier(field, sideNet.u, (a + b) / 2, .118, b - a + .118, sideNet.height + .029, true)
  for (const v of seats) {
    barrier(field, 34.55, v, .49, 3.8, .461, true)
    barrier(field, 34.77, v, .075, 3.8, .974, true)
  }
  return shapes
}
