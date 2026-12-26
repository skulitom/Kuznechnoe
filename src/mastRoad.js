import { Color } from 'three'
import { paving } from './paving.js'
import { toLine } from './highway.js'
import { radioMast } from './radioMast.js'
import { roadsidePine } from './novostroyekWing.js'
import {
  blueStop,
  platform,
  platformLift,
  layBy,
  brickHouse,
  brickPath,
  workshop,
  workshopDrive,
  stacks,
  lights,
  yardEntry,
  vergePines,
  vergeTrees,
} from './mastPlan.js'

function stopPaving({ frame, H, asphalt }) {
  const pave = (batch, points, lift, tint) =>
    paving(
      batch,
      points.map(([x, z]) => [x, z, x / 5, z / 5]),
      lift,
      new Color(tint),
      H,
    )
  pave(asphalt, layBy, 0.087, 0x85817d)
  pave(asphalt, platform.ring, platformLift, 0x847974)
  // Keep the painted blocks inside the walking footprint. The returns
  // butt against the front course and the exposed back shows a low riser.
  const { laid } = frame(platform.x, 0, platform.z, platform.a)
  const w = platform.w, d = platform.d, stone = .14
  const paint = i => i % 2 ? 0x4b4741 : 0xe5e3d8
  for (let i = 0; i < 14; i++) {
    const u = (i - 6.5) * w / 14
    laid(u, platformLift - .107, (d - stone) / 2, w / 14 - .006, .23, stone, paint(i))
    const back = (w - 2 * stone) / 14
    laid((i - 6.5) * back, platformLift - .12, .04 - d / 2, back, .23, .08, 0x655d54)
  }
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++)
    laid(side * (w - stone) / 2, platformLift - .107, (i - 2) * (d - stone) / 5 - stone / 2,
      stone, .23, (d - stone) / 5 - .006, paint(i + (side < 0 ? 1 : 0)))
}

function outbound({ frame, rod, H, tops, asphalt }) {
  stopPaving({ frame, H, asphalt })
  const { x, z, a } = blueStop
  const { box: b, local: p } = frame(x, H(x, z) + platformLift, z, a)
  const blue = 0x416f8c,
    steel = 0x345365,
    light = 0x5587a4
  for (const s of [-1, 1]) {
    for (const v of [-0.935, 0.93]) b(s * 2.585, 1.06, v, 0.084, 2.713, 0.081, steel)
    b(s * 2.597, 0.995, 0, 0.043, 1.697, 1.881, blue)
    for (let i = -8; i <= 8; i++) b(s * 2.597, 0.996, i * 0.109, 0.077, 1.696, 0.052, light)
    for (const y of [0.142, 1.859, 2.36]) b(s * 2.59, y, 0, 0.079, 0.067, 1.956, steel)
    b(s * 2.641, 1.294, 0.231, 0.023, 0.213, 0.17, 0xc6c3af)
    b(s * 2.641, 1.068, 0.167, 0.023, 0.157, 0.113, 0xd7d0b5)
  }
  for (const u of [-1.29, 0, 1.29]) b(u, 1.176, -0.934, 0.06, 2.382, 0.071, steel)
  for (const y of [0.142, 1.852, 2.353]) b(0, y, -0.934, 5.241, 0.067, 0.071, steel)
  b(0, 0.99, -0.936, 5.21, 1.698, 0.041, blue)
  for (let i = -23; i <= 23; i++) b(i * 0.109, 0.99, -0.936, 0.052, 1.698, 0.079, light)
  for (const u of [-2.23, -0.747, 0.747, 2.23]) {
    b(u, 0.252, -0.495, 0.064, 0.517, 0.063, steel)
    b(u, 0.443, -0.586, 0.063, 0.063, 0.651, steel)
  }
  for (let j = 0; j < 3; j++) b(0, 0.505, -0.679 + j * 0.151, 4.89, 0.06, 0.143, 0x49616b)
  b(0, 2.427, 0.154, 5.94, 0.218, 2.61, blue)
  for (const v of [-1.148, 1.456])
    for (let j = -28; j <= 28; j++) b(0.104 * j, 2.424, v, 0.05, 0.213, 0.022, light)
  tops.face(
    [p(-2.979, 2.54, -1.16), p(2.979, 2.54, -1.16), p(2.979, 2.54, 1.47), p(-2.979, 2.54, 1.47)],
    0x6c8b9b,
  )
  // Raised marker above the near end of the roof, facing along the road.
  const sign = frame(...p(1.986, 2.54, 0.4), a - Math.PI / 2)
  rod(sign.local(0, -0.02, 0), sign.local(0, 0.965, 0), 0.036, steel)
  sign.box(0, 0.677, 0, 0.604, 0.834, 0.062, 0x8b9ea5)
  for (const k of [-1, 1]) {
    const face = (x, y, w, h, c, t = 0.044) => sign.box(x, y, k * t, w, h, 0.009, c)
    face(0, 0.726, 0.527, 0.57, 0xe1dfcf)
    face(0, 0.711, 0.422, 0.218, 0x514e46, 0.053)
    for (const u of [-0.145, -0.048, 0.049, 0.146]) face(u, 0.747, 0.074, 0.094, 0xb7c6c6, 0.06)
    for (const u of [-0.133, 0.133]) face(u, 0.593, 0.067, 0.07, 0x393632, 0.06)
  }
}

const gates = [-3.46, .07, 3.5]
// The three paired steel gates on the gravel turn. Keep the same spans,
// but let the blockwork turn back into the opening. The recess and the
// individual heights of the cast sills are estimates.
function workshopFront({ b: box, p }, { stone, metal }, H, height, colour) {
  const front = workshop.d / 2, edge = workshop.w / 2, head = 2.65
  const wall = (l, r, low, high) => {
    const a = (l + edge) / 4.16, b = (r + edge) / 4.16, c = (low + 1.47) / 3.08, d = (high + 1.47) / 3.08
    stone.face([p(l, low, front), p(r, low, front), p(r, high, front), p(l, high, front)], colour,
      [a, c, b, c, b, d, a, d])
  }
  const pier = (l, r) => {
    wall(l, r, .231, head)
    box((l + r) / 2, -.633, front - .11, r - l, 1.728, .29, 0x766f62)
  }
  wall(-edge, edge, head, height)
  let left = -edge
  for (const u of gates) {
    pier(left, u - 1.52)
    left = u + 1.52
    const ground = [-1.52, 0, 1.52].map(k => H(...workshop.point(u + k, front + .11)))
    const sill = Math.max(...ground) - p(u, 0, front).y + .096
    box(u, (sill - .55) / 2, front - .062, 3.04, sill + .55, .417, 0x918679)
    box(u, (sill + head) / 2, front - .213, 3.04, head - sill, .08, 0x372f29)
    box(u, 2.699, front - .038, 3.22, .116, .37, 0x887e70)
    for (const k of [-1, 1]) {
      const jamb = u + k * 1.52
      stone.face([p(jamb, sill, front), p(jamb, sill, front - .2), p(jamb, head, front - .2), p(jamb, head, front)],
        0xa29689, [0, 0, .048, 0, .048, (head - sill) / 3.08, 0, (head - sill) / 3.08])
      const at = (x, y) => p(u + x * k, y, front - .111)
      const paint = u > 1 ? 0x63605a : 0x735951
      metal.face([at(.015, sill + .022), at(1.44, sill + .022), at(1.44, 2.57), at(.015, 2.57)],
        paint, [.01, 0, .99, 0, .99, 1, .01, 1])
      box(u + k * .726, sill + .063, front - .109, 1.429, .094, .053, 0x50453c)
      for (const h of [sill + .39, 2.25]) box(u + k * 1.32, h, front - .111, .396, .086, .061, 0x494138)
      box(u + k * .084, 1.17, front - .091, .081, .17, .059, 0x362d2a)
    }
  }
  pier(left, edge)
}

function buildings({ H, frame, rod, brick, tops, garageBatches, strip, gravel }) {
  const masonry = (f, height, batch, color, recess = 0) => {
    const { x, z, w, d, a } = f
    const { box, local } = frame(x, H(...f.point(0, d / 2)), z, a)
    const corners = [
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [w / 2, d / 2],
      [-w / 2, d / 2],
    ]
    for (let i = 0; i < 4; i++) {
      if (recess && i === 2) continue
      const [u, v] = corners[i],
        [s, t] = corners[(i + 1) % 4]
      const width = (i % 2 ? d : w) / 4.16,
        rise = (height + 1.47) / 3.08
      batch.face([local(u, -1.47, v), local(s, -1.47, t), local(s, height, t), local(u, height, v)], color, [
        0,
        0,
        width,
        0,
        width,
        rise,
        0,
        rise,
      ])
    }
    box(0, height - 0.055, 0, w + 0.16, 0.164, d + 0.16, 0x4d453e)
    box(0, -0.633, -recess / 2, w + 0.07, 1.728, d + 0.07 - recess, 0x766f62)
    tops.face(
      corners.map(([u, v]) => local(u * 1.027, height + 0.045, v * 1.027)),
      0x504b45,
    )
    return { b: box, p: local }
  }
  const { b, p } = masonry(brickHouse, 4.14, brick, 0xf0d8cd)
  strip(gravel, brickPath, 1.07, 0.041, 0x9c8d79, 3.18)
  const v = brickHouse.d / 2
  b(0, 1.171, v + 0.04, 1.328, 2.28, 0.139, 0x4e423a)
  b(0, 1.113, v + 0.121, 1.12, 2.09, 0.038, 0x72584a)
  b(-0.388, 1.141, v + 0.172, 0.055, 0.213, 0.084, 0x322d28)
  b(0, 2.367, v + 0.083, 1.62, 0.154, 0.29, 0xb19e88)
  b(0, 0.057, v + 0.37, 1.561, 0.207, 0.691, 0x8a8275)
  for (const k of [-1, 1]) {
    b(k * 3.231, 3.07, -0.227, 0.088, 0.116, 2.731, 0xb1a290)
    b(0, 3.955, k * v, 6.512, 0.076, 0.108, 0x744635)
  }
  // Capped zinc vents against the skyline.
  for (const [u, w, h, r] of [
    [-1.94, -0.91, 0.62, 0.257],
    [-1.33, 0.03, 0.492, 0.198],
    [1.94, -1.766, 1.092, 0.086],
  ]) {
    rod(p(u, 4.12, w), p(u, 4.14 + h, w), r, 0xa09d96)
    rod(p(u, 4.121 + h, w), p(u, 4.158 + h, w), r + 0.053, 0x585855)
    rod(p(u, 4.166 + h, w), p(u, 4.212 + h, w), r + 0.072, 0x9b9e99)
  }
  const height = 3.253, colour = 0xc6bcb1
  const hall = masonry(workshop, height, garageBatches.stone, colour, .29)
  workshopFront(hall, garageBatches, H, height, colour)
  const { b: box } = hall
  box(2.42, 3.556, -1.756, 2.657, 1.17, 2.51, 0x857769)
  box(2.42, 4.197, -1.756, 2.91, 0.164, 2.78, 0x51473f)
  strip(gravel, yardEntry, 5.43, 0.044, 0xa99e8a, 5)
  strip(gravel, workshopDrive, 4.55, 0.051, 0x928775, 4)
  // Gravel spills out from each pair of gates onto the turn. Follow
  // the slope to each sill, beneath the wheel marks of the drive.
  for (const u of gates) {
    const toe = [[-1.49, .04], [1.49, .04], [1.64, 1.58], [-1.64, 1.58]]
    paving(gravel, toe.map(([along, out]) => {
      const [x, z] = workshop.point(u + along, workshop.d / 2 + out)
      return [x, z, x / 4, z / 4]
    }), .039, new Color(0x928775), H)
  }
  for (const [i, f] of stacks.entries()) {
    const at = frame(f.x, H(f.x, f.z)-.11, f.z, f.a).box
    at(0, -0.427, 0, f.w + 0.012, 0.88, f.d + 0.018, 0x8a8176)
    for (let j = 0; j < 5 - i * 2; j++) {
      for (const k of [-1, 1]) at(k * f.w * 0.357, 0.017 + j * 0.244, 0, 0.11, 0.132, f.d * 0.941, 0x53443a)
      at(
        Math.sin(3.8 * j) * 0.121,
        0.156 + j * 0.244,
        0,
        f.w,
        0.167,
        f.d,
        j % 2 ? 0x97918a : 0xb0aba3,
        0.033 * Math.sin(j),
      )
    }
  }
}

function roadside({ H, frame, rod, cable, plants }) {
  let previous
  for (const [i, [x, z]] of lights.entries()) {
    const { local: p, box, lamp } = frame(x, H(x, z), z, 0.193)
    const tip = p(i ? 0 : -1.12, 7.17, 0)
    rod(p(0, -0.28, 0), tip, 0.131, 0x8a8276)
    box(i ? 0 : -1.04, 6.705, 0, 0.116, 0.113, 1.35, 0x534c43)
    for (const k of [-1, 1]) {
      const end = p(i ? 0 : -1.04, 6.99, k * 0.58)
      rod(p(i ? 0 : -1.04, 6.703, k * 0.58), end, 0.045, 0x423934)
      if (previous) {
        const start = previous(0, 6.99, k * 0.58)
        let old = start
        for (let j = 1; j <= 7; j++) {
          const point = start.clone().lerp(end, j / 7)
          point.y -= 0.24 * Math.sin((Math.PI * j) / 7)
          cable(old, point, 0x443e3a)
          old = point
        }
      }
    }
    if (!i) lamp([-1.12, 7.17, 0], [-1.724, 8.27, 0.064], 0.75)
    previous = (u, y, v) => p(i ? u : u - 1.04, y, v)
  }
  plants.trees.push(...vergeTrees)
  for (const [x, z, h] of vergePines) roadsidePine(plants, x, z, h)
  // Interrupted belts of low scrub leave the door and the north drive open.
  for (const [cx, cz, w, d, h] of [
    [1591, -45.33, 8.5, 1.41, 1.62],
    [1599.81, -43.25, 6.3, 2.1, 2.8],
    [1602.1, -48.22, 4.22, 2.75, 1.1],
    [1610.67, -49.14, 4.5, 1.86, 1.29],
    [1626.78, -46.06, 12.46, 3.18, 1.83],
    [1650.42, -48.14, 28.73, 3.1, 1.52],
    [1660.45, -48.46, 8.91, 2.62, 1.74],
    [1671.2, -46.12, 19.11, 2.48, 2.39],
    [1685.26, -48.62, 13.12, 2.97, 2.16],
    [1697.53, -48.13, 20.15, 4.36, 2.74],
    [1611.22, -65.64, 5.31, 1.43, 0.86],
    [1648.4, -67.26, 20.67, 4.72, 1.65],
    [1752.54, -22.75, 4.37, 7.71, 2.15],
    [1774.8, -14.25, 3.18, 11.72, 1.7],
  ]) {
    for (let j = 0; j < w * d * 1.53; j++) {
      const x = cx + 0.48 * w * Math.sin(j * 37.344),
        z = cz + 0.5 * d * Math.cos(j * 7.815)
      if (toLine(workshopDrive, x, z) < 2.55 || toLine(yardEntry, x, z) < 3.06 ||
          toLine(brickPath, x, z) < .56 + h * .35 || platform.contains(x, z, h * .35)) continue
      plants.shrubs.push(
        x,
        H(x, z) - 0.09,
        z,
        h * (0.817 + 0.387 * Math.sin(j * 1.07)),
        4 + (j % 4),
        0.455,
        0.317,
        0.53,
      )
    }
  }
  for (let i = 0; i < 650; i++) {
    const x = 1593 + 48 * (0.5 + 0.5 * Math.sin(i * 77.166)),
      z = -49.88 + 9.51 * (0.5 + 0.5 * Math.cos(i * 4.11))
    if (brickHouse.contains(x, z, .18) || toLine(brickPath, x, z) < .67 || platform.contains(x, z, .19)) continue
    plants.meadow.push(x, H(x, z) - 0.038, z, 0.33 + 0.15 * Math.sin(i * 2.1))
  }
}
// The gravel shoulder runs out to the trees in a shallow scallop between
// the two posts. Pin its inside edge just under the painted edge line.
function mastVerge({ H, gravel, tops, plants }) {
  const edge = [[1639, -54.38], [1646, -52.38], [1654.2, -52.54], [1663.6, -52.16],
    [1666.8, -50.64], [1671, -50.19], [1676.8, -51.2], [1681.4, -52.59],
    [1692, -52.47], [1703.6, -53.37], [1711.3, -55.46]]
  const inside = x => [x, x < 1679.3 ? -54.28 + (x - 1679.3) * 0.004 : -54.28 - (x - 1679.3) * 0.038]
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i - 1], b = edge[i]
    const quad = [inside(a[0]), a, b, inside(b[0])]
    // Stay above the sandy verge at 52 mm and under the main road.
    paving(gravel, quad.map(([x, z]) => [x, z, x / 4.6, z / 4.6]), 0.063, new Color(0xab907b), H)
    for (let j = 0; j < (b[0] - a[0]) * 15; j++) {
      const t = j / ((b[0] - a[0]) * 15)
      const x = a[0] + (b[0] - a[0]) * t
      const z = a[1] + (b[1] - a[1]) * t + 1.38 + 1.39 * Math.cos(j * 37.51 + i)
      const h = 0.34 + 0.18 * Math.sin(j * 4.12)
      plants.grass.push(x, H(x, z) - 0.043, z, h)
      if (j % 8 === 2) plants.meadow.push(x, H(x, z) - 0.018, z, h * 1.63)
    }
  }
  // Low heaps of scraped earth, tucked back from the walking line.
  for (const [x, z, radius] of [[1667.8, -51.03, 1.25], [1669.22, -51.2, 0.76],
    [1672.45, -51.5, 1.19], [1673.71, -51.34, 0.91], [1675, -51.55, 0.51]]) {
    const point = (i, r) => {
      const angle = (i % 10) * Math.PI / 5
      const reach = r * radius * (1 + 0.14 * Math.sin(angle * 3 + x))
      const a = x + Math.cos(angle) * reach, b = z + Math.sin(angle) * reach * 0.69
      return [a, H(a, b) + (r === 1 ? 0.012 : radius * (0.27 + 0.07 * Math.cos(angle * 4 + z))), b]
    }
    const top = [x, H(x, z) + radius * 0.346, z]
    for (let i = 0; i < 10; i++) {
      const a = point(i, 0.46), b = point(i + 1, 0.46)
      const face = [point(i, 1), a, b, point(i + 1, 1)]
      gravel.face(face, i % 3 ? 0x806754 : 0x725f50, face.flatMap(([u, , v]) => [u / 2, v / 2]))
      tops.face([a, top, b], i % 2 ? 0x705945 : 0x655445, null, [0, 1, 2])
    }
  }
}

export function mastRoad(ctx) {
  radioMast(ctx)
  outbound(ctx)
  buildings(ctx)
  mastVerge(ctx)
  roadside(ctx)
}
