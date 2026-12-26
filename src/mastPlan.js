import { site } from './allotmentPlan.js'

// OSM 824580432 and 252472709. The tower's height and taper are
// estimates from the angular span in the two views along Novostroyek.
export const mast = site(1763, -17.4, 5.64, 5.64, -0.24)
export const mastHeight = 67
export const radioHut = site(...mast.point(6.42, -1.26), 2.75, 5.27, mast.a)
export const hutPath = [
  [1772, -39],
  [1764, -31],
  [1762, -27],
  [1766.4, -24.43],
  [1768.3, -22.72],
]
// The two railed platforms: the middle of the plate and its top, above the feet of the mast. The
// ladder goes up through a hatch in both. The walls are for those who stand up there.
export const galleries = [60.2, 63.6].map(h => ({ h, top: h + .079 }))
export const hatch = { left: -.35, right: .35, back: -.06, front: .75 }
export const galleryRails = base => galleries.flatMap(({ top }) => [[0, -1.34, 2.72, .04], [0, 1.34, 2.72, .04], [-1.34, 0, .04, 2.72], [1.34, 0, .04, 2.72]]
  .map(([u, w, width, depth]) => ({ ring: site(...mast.point(u, w), width, depth, mast.a).ring, from: base + top - .4, to: base + top + 1.5 })))
export const footings = mast.ring.map(([x, z]) => site(x, z, 1.15, 1.15, mast.a))

// South side of the bend, across from the monument's island.
// Face the open side towards the road. Positive local depth points north.
export const blueStop = site(1589.28, -49.96, 5.26, 1.94, Math.PI + 0.052)
export const platform = site(...blueStop.point(0, 0.72), 12.72, 4.5, blueStop.a)
export const platformLift = 0.184
export const layBy = [
  [1571.4, -56.74],
  [1582.91, -53.15],
  [1595.66, -52.48],
  [1609, -55.07],
  [1597.12, -56.08],
  [1580.54, -57.12],
]
export const brickHouse = site(1614.46, -45.25, 6.4, 5.66, 0.924)
export const brickPath = [
  [1604.32, -54.7],
  [1606.6, -51.28],
  [1607.07, -48.04],
  [1608.84, -44.31],
  // Straighten up at the door. Let the rounded end meet the concrete step.
  brickHouse.point(-1.06, 5.02),
  brickHouse.point(-.28, 4.66),
  brickHouse.point(0, 4.16),
  brickHouse.point(0, brickHouse.d / 2 + .7),
]
export const lights = [
  [1596.8, -48.55],
  [1603.7, -45.43],
  [1611.54, -38.95],
  [1627.1, -38.01],
]
// Low masonry workshop, stacks of concrete panels and the gravel
// turning to the existing rows. Unseen yard details are approximate.
export const workshop = site(1617.45, -73.2, 10.7, 6.38, -0.036)
export const stacks = [site(1626.1, -67.8, 4.45, 1.68, 0.13), site(1622.84, -66.74, 2.17, 1.38, -0.1)]
export const yardEntry = [
  [1623, -61.18],
  [1631.75, -65.65],
  [1632.6, -70.1],
  [1631, -76],
  [1632, -81.68],
  [1640, -88.9],
  [1650, -90],
]
// The worn centre of the workshop turn swings between the last gate
// and the concrete stacks before meeting the drive to the garage rows.
export const workshopDrive = [[1608, -67.88], [1619, -67.4], [1624.13, -69.84], [1629.86, -69.5]]
// The truck warning faces outbound traffic. The faded blue plate is
// several metres nearer town, at the other end of the disturbed ground.
export const truckWarning = [1676.43, -51.11]
export const blueMarker = [1667.04, -50.84]
export const vergePines = [
  [1602.51, -65.81, 14.12],
  [1604.77, -65.16, 12.24],
  [1614.7, -65.04, 9.74],
  [1614.38, -40.05, 5.63],
]
export const vergeTrees = [
  [1591.6, -44.8, 10.6, 2],
  [1593.7, -45.5, 9.8, 2],
  [1597.36, -43.2, 10.7, 3],
  [1600.14, -42.34, 7.6, 0],
  [1609.36, -49.47, 3.92, 2],
  [1608.47, -40.34, 5.04, -2],
  [1619.72, -49.17, 4.67, -2],
  [1623.6, -48.1, 8.72, 2],
  [1625.62, -44.04, 8.4, -3],
  [1630.2, -49.75, 5.74, 2],
  [1634, -46.2, 8.78, 1],
  [1643, -47.6, 8.27, -2],
  [1599.63, -68.9, 14.6, -3],
  [1604.4, -72.68, 13.62, -1],
  [1628.15, -80.75, 10.54, -2], // On the bank, outside the turn to the garages.
  [1637.6, -66.1, 7.71, 3],
  [1642.67, -69.25, 10, -1],
  [1646.6, -69.48, 11.46, 2],
  [1651.72, -50.2, 6.34, 1],
  [1650.4, -45.7, 7.24, -2],
  [1659.6, -48.8, 5.61, 3],
  [1665.7, -47.42, 7.93, 0],
  [1654.25, -50.76, 9.12, 3],
  [1656.35, -47.59, 11.65, -2],
  [1658.7, -50.19, 9.78, 0],
  [1660.15, -49.91, 8.22, 2],
  [1663.7, -49.27, 11.14, 3],
  [1664.5, -50.68, 6.53, 2],
  [1668.04, -47.06, 9.59, 0],
  [1671.48, -47.64, 8.29, 1],
  [1676.94, -47.65, 12.86, 3],
  [1678.31, -49.19, 7.58, 0],
  [1683.04, -50.53, 9.18, 1],
  [1690.71, -49.86, 11.78, 3],
  [1679.82, -48.1, 7.56, 2],
  [1693.8, -49.37, 6.64, 1],
  [1703.36, -45.23, 8.54, -1],
  [1711.4, -50.2, 8.02, 2],
  [1726.3, -45.1, 6.72, 3],
  [1748.1, -21.8, 10, 2],
  [1753.78, -14.94, 9.5, -2],
  [1771.7, -11.9, 9.4, 3],
]
export function mastClearing(x, z) {
  if (x < 1572 || x > 1778 || z > -6 || z < -91) return false
  if (x < 1648 && z < -33 && z > -84) return true
  // Leave the lower truss half hidden by birches, but keep tall spruces
  // back from the two approaches and the service track.
  return (
    (x >= 1648 && x < 1744 && z > -56 && z < -44) ||
    (x > 1750 && z < -7 && z > -34) ||
    (x > 1764 && z <= -34 && z > -43)
  )
}
export function mastObstacles() {
  const screen = (x, z, w, d) => site(...blueStop.point(x, z), w, d, blueStop.a).ring
  return [
    screen(0, -0.935, 5.26, 0.076),
    screen(-2.59, 0, 0.082, 1.94),
    screen(2.59, 0, 0.082, 1.94),
    screen(0, -0.52, 4.81, 0.39),
    ...[brickHouse, workshop, radioHut, ...stacks, ...footings].map((f) => f.ring),
    ...[truckWarning, blueMarker].map(([x, z]) => site(x, z, 0.104, 0.104, 0).ring),
  ]
}
