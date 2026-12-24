// The drive at No. 4. Positions relative to the west end of the block.
// Positive along points east and positive across points towards the play area.
const laneAngle = 0.36989
const c = Math.cos(laneAngle),
  s = Math.sin(laneAngle)
export const lanePoint = (a, b) => [1126 + c * a + s * b, -41.8 + s * a - c * b]
const nearEntrance = (a, margin) => Math.abs(((a + 12) % 16) - 8) < margin
export function onPorchPath(x, z, h) {
  const a = c * (x - 1126) + s * (z + 41.8)
  const b = s * (x - 1126) - c * (z + 41.8)
  return a > -1 && a < 104 && b > -1 && b < 8 && (b < 2.31 + h * 0.58 || nearEntrance(a, 1.9 + h * 0.6))
}
export const onLane = (line) => line[0][0] === 1229.5 && line[0][1] === -14.3
export const laneCars = [
  [-4.12, 12.01, 3.15, 0xb4b8b9, 'hatch'],
  [1.84, 12.01, 0.016, 0x69292a, 'van'],
  [11.1, 12.18, 3.139, 0x6b7481, 'car', 0.12],
  [18.77, 14.18, 1.572, 0xcac9c5, 'van'],
  [23.01, 14.16, -1.629, 0x303944, 'suv'],
  [28.33, 12.03, 3.12, 0x292633, 'hatch'],
  [35.75, 7.83, 3.114, 0x324e66, 'car'],
  [58.24, 12.02, 0.03, 0x765b4c, 'car'],
  [63.78, 12.02, -3.107, 0x969a9d, 'car'],
  [69.78, 14.08, 1.465, 0x29252b, 'hatch'],
  [82.21, 11.97, 3.12, 0x584745, 'suv'],
].map(([a, b, ang, ...rest]) => [...lanePoint(a, b), laneAngle + ang, ...rest])
export const forkLamps = [
  // The west post stands on the small triangle between the two shortcuts.
  [1062.23, -75.39, .327],
  [1077.56, -68.91, laneAngle],
  [1095.66, -62.08, laneAngle],
]
export const laneLamps = [
  ...forkLamps,
  ...[-6.28, 38.51, 70.52, 96.42].map((u) => [...lanePoint(u, 6.63), laneAngle]),
]
export const laneHatch = [...lanePoint(-16.45, 5.57), laneAngle]

export const laneTrees = [
  [-36.3, 18, 6.7],
  [-12, 19, 8.7],
  [-9.3, 6.21, 12.46],
  [1, 5, 10],
  [-6.21, 16.75, 9.35],
  [3, 14.8, 11.2],
  [7, 16, 12.7],
  [30.4, 15.24, 8.32],
  [38, 16, 13.7],
  [49, 3.8, 10.87],
  [54.1, 4.92, 13.79],
  [64.81, 4.6, 12.26],
  [59.21, 15.41, 13.62],
  [62.31, 16.64, 11.77],
  [77.83, 15, 12.07],
  [80.1, 6.17, 10.66],
  [89, 14.7, 13.4],
].map(([a, b, h]) => [...lanePoint(a, b), h, b < 7 ? 0 : 2])
export const vergeTrees = [
  [5.61, 4.88, 8.7, 1],
  [19.32, 5.19, 11, 0],
  [23.74, 4.02, 8.4, 1],
  [35.05, 5.09, 14, 1],
  [39.02, 4.53, 8, 0],
  [68.95, 5.74, 11, 1],
  [83.51, 4.54, 12, 1],
].map(([a, b, h, k]) => [...lanePoint(a, b), h, k])

export function laneWorks({ strip, line, frame, H, rod, cable, stationRoad, gravel, footway, roads, plants }) {
  // Stop the loose shoulder before the paved junction. Otherwise its
  // automatic gravel fan covers the tarmac and the tip of the grass.
  strip(gravel, line.slice(0, -2), 6.18, 0.047, 0x948677, 4.1)
  strip(stationRoad, line, 5.3, 0.08, 0x897f74, 6.7)
  const segment = (a, b, w) => [lanePoint(a, w), lanePoint(b, w)]
  for (const [a, b, sign] of [
    [-24, -13, 1],
    [-8, 15, 1],
    [26, 44, 1],
    [51, 65, 1],
    [76, 94, 1],
    [-9, 33, -1],
    [41, 95, -1],
  ]) {
    const l = segment(a, b, 10.28 + sign * 2.633)
    strip(roads, l, 0.193, 0.12, 0x514f4d)
    strip(roads, l, 0.154, 0.158, 0xc6bfb3)
  }
  for (const [a, b] of [
    [15, 26],
    [65, 76],
  ])
    strip(gravel, segment(a, b, 14.29), 3.76, 0.047, 0x968576, 4.17)
  strip(
    footway,
    [
      lanePoint(-10.8, 12.94),
      lanePoint(-10.31, 15.14),
      lanePoint(-9.14, 19.2),
      lanePoint(-5.11, 24.73),
      lanePoint(-3, 27.3),
    ],
    1.11,
    0.057,
    0xb1a188,
    3.3,
  )
  const at = ([x, z, a]) => frame(x, H(x, z), z, a)
  let previous
  for (const lamp of laneLamps) {
    const { local, box, lamp: hang } = at(lamp)
    const top = local(0, 7.13, 0)
    if (previous) {
      let last = previous
      const drop = previous.distanceTo(top) * .026
      for (let i = 1; i <= 12; i++) {
        const t = i / 12
        const p = previous.clone().lerp(top, t)
        p.y -= 4 * t * (1 - t) * drop
        cable(last, p, 0x393734)
        last = p
      }
    }
    previous = top
    if (forkLamps.includes(lamp)) {
      rod(local(0, -.18, 0), local(0, 7.24, 0), .089, 0x9f9379)
      for (const y of [6.57, 7.12]) box(0, y, 0, .2, .05, .2, 0x57524a)
      hang([0, 6.65, 0], [0, 7.17, -1.39], .74)
      continue
    }
    rod(local(0, -0.3, 0), local(0, 7.25, 0), 0.115, 0x68645d)
    rod(local(0, -0.08, 0), local(0, 1.417, 0), 0.121, 0xc8c2b9)
    box(0, 1.468, 0, 0.224, 0.107, 0.227, 0x4c4642)
    box(0, 6.917, 0, 1.43, 0.078, 0.123, 0x504745)
    hang([0, 6.492, 0], [0, 7.146, -1.204], 0.8)
  }
  const { box } = at(laneHatch)
  box(0, -0.27, 0, 1.648, 0.643, 1.293, 0x605748)
  strip(gravel, [lanePoint(-16, 8.15), lanePoint(-15.1, 5.38)], 4.55, 0.053, 0x937b69, 4)
  for (let i = 0; i < 46; i++) {
    const [x, z] = lanePoint(-28.5 + Math.sin(i * 16.71) * 5.6, 16.44 + Math.cos(i * 1.78) * 1.5)
    plants.shrubs.push(x, H(x, z) - 0.356, z, 1.74 + Math.sin(i * 0.63) * 0.61, 5, 0.37, 0.42, (i * 0.22) % 1)
  }
  for (let i = 0; i < 5; i++)
    box(
      (i % 2) * 0.031,
      0.107 * i - 0.12,
      0,
      1.69 + 0.03 * Math.sin(i),
      0.104,
      1.367,
      i % 2 ? 0x847866 : 0x9c8c75,
    )
  box(0, 0.408, 0, 1.91, 0.146, 1.583, 0x908576)
  box(0, 0.493, 0, 0.871, 0.039, 0.786, 0x4f4641)
  for (let j = -3; j <= 3; j++) box(0.103 * j, 0.526, 0, 0.078, 0.04, 0.77, 0x73695f)
  plants.trees.push(...laneTrees)
  for (const [x, z, h, k] of [...vergeTrees, ...laneTrees]) {
    const { local } = at([x, z, 0])
    const r = h * 0.0109
    const bark = k === 0 ? 0xb2ac99 : 0x5d5346
    rod(local(0, -0.22, 0), local(0.053, h * 0.382, 0.021), r, bark)
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4 + x
      const y = h * (0.247 + j * 0.025)
      rod(
        local(0.044, y, 0.015),
        local(0.92 * Math.cos(a), y + h * 0.087, 0.87 * Math.sin(a)),
        r * 0.31,
        bark,
      )
    }
  }
  for (let i = 0; i < 350; i++) {
    const a = -4 + ((i * 13.461) % 99),
      b = i % 2 === 1 ? 4.75 + Math.sin(i * 1.722) : 16.31 + Math.sin(i * 0.73)
    if (b < 7 && nearEntrance(a, 2.63)) continue
    if (b > 15 && (a < 26 || (a > 43 && a < 51) || (a > 65 && a < 76))) continue
    const [x, z] = lanePoint(a, b)
    plants.shrubs.push(
      x,
      H(x, z) - 0.207,
      z,
      (b > 8 ? 2.58 : 1.06) * (0.77 + 0.31 * Math.sin(i * 0.723)),
      (i % 4) + 4,
      (i * 0.71) % 1,
      (i * 0.43) % 1,
      (i * 0.751) % 1,
    )
  }
}
