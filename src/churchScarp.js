import { jointed, rockBack } from './outcropPlan.js'

// The scarp below the church viewpoint. The survey shows a drop of 9 to 12 m within 20 m,
// running for 140 m along the ridge. Trees hide the rock from above, so how the faces are
// broken up, their joints and the slopes between them are estimates.
// Each line is [x, z, rise] along the lip, going south, so that the face looks west.
const faces = [
  [[1564.5, 425.5, 1.6], [1567, 430, 2.6], [1569.6, 436, 3.1], [1571.4, 441.5, 2.7], [1572.6, 446, 1.8]],
  [[1574.4, 449, 2], [1576.2, 454, 3.1], [1576.8, 460, 3.5], [1576, 466, 3], [1574.2, 471, 2]],
  [[1571.8, 477, 1.6], [1572, 483, 2.5], [1570.8, 490, 2.9], [1570.2, 496, 2.4], [1570.4, 501, 1.7]],
  [[1565.6, 451, 1.6], [1567, 457, 2.3], [1566.6, 463, 2.4], [1565, 469, 1.7]],
  [[1583.6, 518, 2], [1586.4, 525, 3.4], [1589.6, 533, 4.2], [1592.8, 541, 4.4], [1595.6, 549, 3.9], [1597.2, 556, 2.4]],
  [[1577.4, 532, 1.7], [1580.2, 539, 2.6], [1583, 546, 2.4], [1585, 551, 1.7]],
]
// The same form as the cliffs traced from the survey: decimetres of x, z, lip and foot.
// The first number, -1, marks a natural face with bare rock behind its lip.
export const scarpFaces = (H) =>
  faces.map((line) => [-1, ...line.flatMap(([x, z, rise]) => {
    const ground = H(x, z)
    return [x, z, ground + 0.62 * rise, ground - 0.38 * rise].map((v) => Math.round(v * 10))
  })])

// Low slabs behind the lip at the viewpoint, broken along the same joints. The ground
// already shows bare rock there. The outlines and heights of the slabs are estimates.
const backs = [
  [[1579.4, 446.5, 2, 0.3], [1580.8, 452, 2.7, 0.46], [1580.4, 458.5, 2.5, 0.34], [1579, 465.5, 2.4, 0.46], [1577.8, 471, 1.7, 0.26]],
  [[1586.6, 445.6, 1.9, 0.28], [1588.6, 450.4, 2.5, 0.5], [1588.2, 455, 1.7, 0.24]],
  [[1584.8, 465.8, 1.7, 0.26], [1586.4, 470.6, 2.3, 0.44], [1585.2, 476.4, 1.9, 0.28]],
].map((line) => rockBack(line, [1.5, 2.1]))
const slabs = jointed((x, z) => Math.max(...backs.map((back) => back(x, z))),
  { angle: 0.16, wide: 1.7, long: 2.9, sheet: 0.21, uneven: 0.07, seam: 0.075, wander: 0.3 })
// The slabs stop short of the lip of the long face in front of them.
const lip = (z) => {
  const line = faces[1], i = Math.max(1, line.findIndex((p) => p[1] > z)), [a, b] = [line[i - 1], line[i]]
  return a[0] + (b[0] - a[0]) * Math.min(1, Math.max(0, (z - a[1]) / (b[1] - a[1])))
}
export const browRise = (x, z) => Math.min(slabs(x, z, 0.92), 0.8 * (x - lip(z)) - 0.25)
export const browSite = {
  box: [1574, 440, 1594, 481],
  angle: 0.16,
  step: 0.16,
  open: 0.1,
  // The way in from the track and the place to stand stay trodden.
  keep: (x, z) => Math.hypot(x - 1584, z - 460) > 2.4 && (x < 1584 || Math.abs(z - 460) > 1.5),
  top: (x, z, ground) => ground + browRise(x, z),
  moss: (x, z) => 0.16 + 0.14 * Math.sin(0.41 * x + 0.27 * z) + 0.1 * Math.sin(1.1 * z - 0.6 * x),
}
