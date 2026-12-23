import { addCrown } from './treePlacement.js'
// Only replace the automatic trees within the photographed lawns. These
// are estimates of crown positions, fitted to the July views in courts.js.
export const courtTrees = [
  [187.64, 114.28, 14.3, -3, 4.35],
  [192, 118, 11.8, 2, 1.94],
  [-310.1, -343.28, 15.25, -2, 3.73],
  [-321.2, -414.34, 14.98, -3, 3.9],
  [49.28, -179.56, 12.68, 2, 1.35],
  [47.38, -193.7, 12.1, 0, 1.37],
]
export const courtLawn = (x, z) =>
  (x > 143 && x < 161 && z > 24 && z < 51) ||
  (x > -352 && x < -322 && z > -430 && z < -380) ||
  (x > 1247 && x < 1262 && z > -257 && z < -232)

export function courtGardens({
  plants,
  shade,
  grass,
  shrub,
  clump,
  random,
  H,
  frame,
  rod,
  roadLookup,
  pad,
  gravel,
}) {
  const row = (x, z, a, b, h) => {
    const n = Math.ceil(Math.hypot(a - x, b - z) * 4)
    for (let i = 0; i <= n; i++) {
      const u = x + ((a - x) * i) / n + 0.41 * (random() - 0.5),
        v = z + ((b - z) * i) / n + 0.41 * (random() - 0.5)
      if (!roadLookup.blocked(u, v, null, 0.47)) shrub(u, v, h * (0.73 + 0.33 * random()))
    }
  }
  function grove(x, z, h, species, lift) {
    const { local } = frame(x, H(x, z), z, 0)
    plants.trees.push([x, z, h, species, lift])
    rod(local(0, -0.32, 0), local(0, lift + h * 0.47, 0), 0.013 * h, 0x51493a)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        y = lift + h * (0.19 + 0.035 * i),
        reach = h * (0.15 + 0.13 * random()) * (species === -2 ? 0.48 : 1)
      const tip = local(Math.cos(a) * reach, y + 0.6 + random(), Math.sin(a) * reach)
      rod(local(0, y, 0), tip, h * 0.0038, 0x564b3d)
      if (species >= 0)
        addCrown(
          plants,
          tip.x,
          tip.y - 0.19,
          tip.z,
          h * 0.218,
          5 + (i % 3),
          random() * 0.58,
          random(),
          random(),
          0.19 / (h * 0.218),
        )
    }
  }
  // Low, irregular lawn under the pine by the corner of 4. Keep the two
  // drives and the footpath through the middle of the block open.
  grass(173.3, 98, 19, 27, 3207)
  grass(169.6, 67.6, 21, 22, 2668)
  grass(145.5, 46.5, 23, 19, 2564)
  grove(...courtTrees[0])
  grove(...courtTrees[1])
  clump(181, 107, 2, 1.83)
  clump(174.2, 105.81, 2.26, 1.12)
  clump(177.2, 116.87, 1.68, 1.57)
  row(173.7, 94.3, 167.5, 100.9, 0.509)
  // Narrow poplar and the clipped hedge in front of 6.
  row(155.4, 62.8, 172.65, 66.67, 1.16)
  row(173.1, 65.47, 174.9, 61.78, 1)
  for (let i = 0; i < 3; i++) row(180.1 + 7.1 * i, 47.8 - 20.7 * i, 175.9 + 7.1 * i, 59 - 20.7 * i, 0.935)
  const column = frame(170.71, H(170.71, 60.8), 60.8, 0)
  rod(column.local(0, 0, 0), column.local(-0.03, 5.9, 0.05), 0.067, 0x4e463d)
  for (let j = 0; j < 7; j++)
    addCrown(
      plants,
      170.71,
      H(170.71, 60.8) + 0.52 + j * 0.84,
      60.8,
      1.57 - 0.12 * Math.abs(j - 3),
      6,
      0.04,
      0.15,
      random(),
    )
  plants.trees.push([162.34, 58.91, 6.16, 1], [175.32, 58.68, 4.61, 2], [187.94, 59.3, 13.37, 0])
  clump(160.7, 57.97, 1.136, 1.83)
  row(142, 46.2, 153.9, 51.81, 1.53)
  row(151, 42, 157.7, 48.29, 1.14)
  clump(142.7, 54.01, 1.25, 1.77)
  plants.trees.push([155.51, 43.2, 7.4, 1])
  for (let i = 0; i < 10; i++)
    addCrown(
      plants,
      158.53 + 0.27 * random(),
      H(159, 50) + i * 0.8,
      49.86 + 0.64 * random(),
      2,
      5 + (i % 3),
      0.075,
      0.28,
      random(),
    )
  // No. 5, gravel forecourt and planting beneath the end balcony.
  pad(
    gravel,
    [
      [-307.95, -342.53],
      [-295.27, -348.08],
      [-298.68, -359.95],
      [-308.57, -353.62],
    ],
    0.069,
    0xaaa4a3,
  )
  row(-294.3, -346.52, -290.74, -339.82, 0.853)
  row(-294.25, -347.09, -290.93, -340.52, 1.28)
  row(-290.82, -357.42, -288.06, -352.76, 1.95)
  row(-288.4, -363.26, -283.14, -356.37, 1.81)
  grass(-291.4, -348, 11, 9, 965)
  grove(...courtTrees[2])
  // The cellar side of 7 and the lane below 9.
  clump(-334.01, -396.73, 1.035, 1.93)
  clump(-336.7, -390.17, 2.01, 2.6)
  plants.trees.push([-337.4, -390.17, 6.38, 2], [-329.1, -380.7, 8.6, 1])
  grass(-337.7, -395.6, 11, 12, 1479)
  grass(-325.43, -427.5, 14, 16, 1679)
  grass(-323.71, -419.61, 9, 6, 760)
  grove(...courtTrees[3])
  plants.trees.push([-316.4, -416.8, 7.9, 0], [-310.85, -413.96, 8.56, 1])
  clump(-316.71, -417.38, 2.46, 1.82)
  // Canopy by the three lattice porches.
  grove(...courtTrees[4])
  grove(...courtTrees[5])
  grass(48.46, -188.47, 9, 14, 1246)
  // Sadovaya. Leave breaks in the beds for the shop and stair doors.
  grass(1256.5, -242.36, 13.5, 23.8, 2615)
  row(1256.9, -252.2, 1261.04, -249.13, 1.31)
  for (const [a, b] of [
    [0.46, 1.37],
    [3.25, 7.3],
    [11.15, 17.15],
    [20.61, 26],
  ]) {
    row(1260.52 - a * 0.36, -250.21 + a * 0.93, 1260.52 - b * 0.36, -250.21 + b * 0.93, 0.72)
  }
  const pole = frame(1259.6, H(1259.6, -253.36), -253.36, 0)
  pole.box(0, 4.54, 0, 0.21, 9.78, 0.21, 0x8a8575)
  pole.box(0, 9.1, 0, 0.73, 0.065, 0.087, 0x404443)
  for (const i of [-1, 1])
    rod(pole.local(0.27 * i, 9.12, 0), pole.local(0.27 * i + 7.21, 7.95, -20.6), 0.014, 0x343430)
  shade(1259.6, -253.36, 1, 0.34)
}
