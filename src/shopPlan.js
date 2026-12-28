// Coordinates run along the red shop frontage towards Novostroyek 4.
// Depth increases towards the forest. The OSM building and the two
// entrances anchor the frame. Fittings are estimated from winter views.
export const shopId = 166152619
export const shopAngle = Math.atan2(4.3, 11.2)
const c = Math.cos(shopAngle),
  s = Math.sin(shopAngle)
export const shopPoint = (u, w) => [1184.7 + c * u - s * w, 60.9 + s * u + c * w]
export const shopLocal = (x, z) => [c * (x - 1184.7) + s * (z - 60.9), c * (z - 60.9) - s * (x - 1184.7)]
export const atShop = (x, z) => {
  if (x < 1149 || x > 1235 || z < 32 || z > 134) return false
  const [u, w] = shopLocal(x, z)
  return (u > -10 && u < 36 && w > -16 && w < 29) || (u > 5 && u < 43 && w >= 29 && w < 54)
}
export const posts = [2.26, 5.02, 7.78, 10.54, 13.3]
export const curb = 4.375
// The lawn ends before the Novostroyek 4 drive (u ≈ 23.7 m).
// The two ends define the walking boundary. The optional third entry
// lists intermediate supports along the straight runs, including the piers.
export const shopRails = [
  [[-1.36, curb], [posts[2], curb], [.45, posts[0], posts[1]]],
  [[posts[4], curb], [18.52, curb], [15.04, 16.78]],
  [[18.52, curb], [19.85, 3.36]],
  [[19.85, 3.36], [20.24, 1.7]],
]
export const yardTree = [
  [26.19, 13.414, 6.27],
  [29.28, 19.276, 6.19],
  [2.54, 14.08, 10.34],
  [-3.18, 11.97, 8.9],
  [29.63, 9.18, 9.8],
  [27.44, 19.03, 4.64],
  [1.23, 20.18, 5.3],
  [27.15, 44.32, 7.43],
  [-1.43, 42.41, 10.53],
  [-6.41, 42.05, 8.32],
  [-11.53, 41.11, 9.77],
  [-17.75, 40.18, 7.37],
  [-1.726, 38.97, 2.62],
  [-3.81, 39.66, 3.53],
  [-10.14, 11.684, 12.5],
  [-16.176, 10.15, 11.68],
  [-6.07, 9.436, 6.83],
]
export const binSpots = [18.23, 19.78, 21.33, 22.88]
export const binApronLift = .082
// These have no lid. Parts of old radios lie on the lids of the other two.
export const openBins = [1, 3]
// One continuous run from Gagarina 1 to the recessed wall of No. 4.
// The far end is buried. Only the lower side of the bank exposes the
// concrete, and the timber crossing sits in a shallow rebate in the cap.
export const channel = {
  start: 0.21,
  end: 34.78,
  front: 19.78,
  width: 2.19,
  height: 1.38,
  left: 18.29,
  right: 20.16,
}
const clamp01 = (t) => Math.max(0, Math.min(1, t))
export const channelTop = (u) => 27.736 - 0.17 * clamp01((u - 21) / 8) - 0.28 * clamp01((17 - u) / 6)
export const channelBack = channel.front + channel.width
// Only the exposed lower lip stops a walker. The top is accessible from
// the upper drive and the stair, including all the way to the tiled wall.
export const ledgeRuns = [
  [16.81, channel.left, channel.front, channel.front + 0.047],
  [channel.right, 33.8, channel.front, channel.front + 0.047],
]
export const yardCars = [
  // Same kerbside parking at different dates, represented once.
  [22.92, 16.224, 1.421, 0xa7b1b3, 'hatch'],
  [15.45, 24.48, Math.PI, 0x9fad51, 'car'],
  [10.846, 26.08, 3.24, 0x38434a, 'car', 0.02],
  [-3.08, 1.27, -1.42, 0x283a43, 'car'],
  [-10.98, 0.507, 1.468, 0xd5d7d5, 'car'],
  [-13.83, -0.126, -1.52, 0x474f56, 'suv'],
  [-5.65, 1.61, 1.68, 0xb1b3b0, 'suv'],
  [-8.28, 1.44, 1.58, 0x3b4146, 'car'],
  [14.492, 41.336, 1.256, 0x19232b, 'offroad'],
].map(([u, w, a, ...rest]) => [...shopPoint(u, w), a + shopAngle, ...rest])
export const landingSteps = [
  [1.23, 28.011],
  [1.576, 27.862],
  [1.922, 27.716],
]
// The service door at the back is nearly 70 cm above the lane. The
// concrete stoop is inferred. Depths run away from the back wall.
export const rearStoop = {
  u: 7.46, wall: -8.65, width: 1.64,
  steps: [[.86, 27.95], [1.17, 27.78], [1.48, 27.61], [1.79, 27.44]],
}
export function rearStep(u, w) {
  if (w > rearStoop.wall || Math.abs(u - rearStoop.u) > rearStoop.width / 2) return
  for (const [depth, level] of rearStoop.steps) if (w >= rearStoop.wall - depth) return level
}
export function terraceLevel(u, w) {
  const fall = clamp01((w - channelBack) / 5.22)
  return channelTop(u) - 0.098 - fall * (0.55 + 0.52 * clamp01((u - 21) / 6))
}
// Small grass and gravel bank over the line as it disappears beside the steps.
export function courtBank(u, w, ground) {
  const d = ((u - 14.2) / 4.03) ** 2 + ((w - 19.45) / 2.61) ** 2
  if (d >= 1) return ground
  return ground + (1 - d) ** 2 * (0.66 + 0.073 * Math.sin(3.1 * u + w) * Math.sin(2.07 * w))
}
export function courtFloor(x, z, ground) {
  if (x < 1174 || x > 1218 || z < 53 || z > 104) return ground
  const [u, w] = shopLocal(x, z)
  if (w <= rearStoop.wall) return Math.max(ground, rearStep(u, w) ?? ground)
  if (u >= 8.524 && u <= 11.32 && w >= 0)
    for (const [end, top] of landingSteps) if (w <= end) return Math.max(ground, top)
  if (u > 10 && u < 18.3 && w > 16.8 && w < 22.1) ground = courtBank(u, w, ground)
  if (u >= channel.start && u <= channel.end && w >= channel.front && w < 27.19) {
    const crossing = u >= channel.left && u <= channel.right
    if (crossing && w < 20.79) return ground // tread heights from westStairs
    if (w <= channelBack) return Math.max(ground, crossing ? 27.767 : channelTop(u))
    return Math.max(ground, terraceLevel(u, w))
  }
  return ground
}
export function shopObstacles() {
  const result = []
  function rect(l, r, a, b, height) {
    result.push({ height, ring: [shopPoint(l, a), shopPoint(l, b), shopPoint(r, b), shopPoint(r, a)] })
  }
  for (const u of posts) rect(u - 0.26, u + 0.26, curb - 0.26, curb + 0.26, 1.14)
  for (const [[u, w], [a, b]] of shopRails) {
    const k = 0.036 / Math.hypot(a - u, b - w)
    const dx = (w - b) * k,
      dz = (a - u) * k
    result.push({ height: 0.83, ring: [
      shopPoint(u + dx, w + dz),
      shopPoint(a + dx, b + dz),
      shopPoint(a - dx, b - dz),
      shopPoint(u - dx, w - dz),
    ] })
  }
  rect(8.524, 8.59, 0, 1.894, 0.86)
  rect(11.25, 11.32, 0, 1.894, 0.86)
  // The concrete lip is a finite step in landings.js.
  rect(18.36, 18.421, 18.21, 20.696, 0.85)
  for (const u of binSpots) rect(u - 0.678, u + 0.678, 48.91, 50.123, 1.3)
  rect(17.27, 23.837, 50.219, 50.328, 1.38)
  for (const [u, w] of [
    [0.83, 5.13],
    [-0.12, 5.67],
    [24.87, 41.7],
    [-5.22, 41.19],
    [18.12, 23.25],
    [16.51, 23.25],
  ])
    rect(u - 0.106, u + 0.106, w - 0.106, w + 0.106)
  return result
}
