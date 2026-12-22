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
export const seats = [-25, -17, -9, 9, 17, 25]
// Back of the spectator benches. Leave both paths and the middle aisle open.
export const sideNet = { u: 36, height: 3.65, runs: [[-42, -3], [3, 30]] }
export const courtPost = 11.94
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
export function stadiumObstacles() {
  const shapes = []
  for (const [u, v, , r] of [...schoolPines, ...schoolSnags]) barrier(school, u, v, r * 2, r * 2)
  function barrier(site, u, v, w, d, h) {
    const p = site.point
    shapes.push({
      ring: [
        p(u - w / 2, v - d / 2),
        p(u + w / 2, v - d / 2),
        p(u + w / 2, v + d / 2),
        p(u - w / 2, v + d / 2),
      ],
      top: h ? () => site.height + h : undefined,
    })
  }
  for (const end of [-1, 1]) {
    // Leave the goal mouth open. The two side nets and the rear stop a walker.
    for (const sign of [-1, 1]) barrier(field, sign * post, end * (goalLine + 1), 0.12, 2.1)
    barrier(field, 0, end * (goalLine + 2), post * 2, 0.1)
    barrier(field, 0, end * 48.5, 21, 0.11)
    barrier(court, end * courtPost, 0, 0.18, 0.18)
    barrier(field, 1.2 + end * 5.2, 55.075, 0.12, 5.07)
  }
  barrier(field, 1.2, 55.05, 0.76, 3.4)
  for (const [a, b] of sideNet.runs) barrier(field, sideNet.u, (a + b) / 2, .1, b - a, sideNet.height)
  for (const v of seats) barrier(field, 34.55, v, 0.63, 3.8, 0.49)
  return shapes
}
