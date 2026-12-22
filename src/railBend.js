import { Color } from 'three'
import { paving } from './paving.js'
import { shelter } from './townEntrance.js'
import {
  railStop,
  stopSign,
  returnSign,
  litterBin,
  railZebra,
  sidewalks,
  platformHeight,
  pavementRise,
  bendHouse,
  porch,
  plotScreens,
  onBendPaving,
} from './railBendPlan.js'

// Keep the original sections beyond the station stops. The crossing
// line on the map is a walking link across the asphalt, not a dirt path.
export function bendFootway(line, strip, asphalt) {
  const [x, z] = line[0]
  if (x === 757.5 && z === 749.1) return true
  if (x === 661.4 && z === 793.9) {
    strip(asphalt, [line[0], [697.1, 774.61]], 1.72, 0.062, 0x928c86)
    return true
  }
  if (x !== 620.7 || z !== 809.2) return false
  const end = line.findIndex(([u, v]) => u === 817.5 && v === 746.4)
  if (end < 0) return false
  strip(asphalt, [...line.slice(0, 3), [695.52, 764.45]], 1.86, 0.062, 0x928c86)
  strip(asphalt, [[817.71, 747.17], ...line.slice(end + 1)], 1.97, 0.062, 0x928c86)
  return true
}

function platforms(ctx) {
  const { H, frame, asphalt, solid } = ctx
  const top = (x, z) => H(x, z) + pavementRise(x)
  const pave = (batch, ring, h, tint, ground = H) =>
    paving(
      batch,
      ring.map(([x, z]) => [x, z, x / 4, z / 4]),
      h,
      new Color(tint),
      ground,
    )
  for (const { a, b, side, depth, start, end } of sidewalks) {
    const front = (t, off = 0) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + off * side]
    const quad = [front(0), a.slice(2), b.slice(2), front(1)]
    pave(asphalt, side > 0 ? quad : quad.reverse(), 0, 0x888381, top)
    // Fill the gutter up to the edge of the existing carriageway.
    const gutter = [front(0, -depth), front(0), front(1), front(1, -depth)]
    pave(asphalt, side > 0 ? gutter : gutter.reverse(), 0.094, 0x837e79)
    for (const edge of [start && a, end && b]) {
      if (!edge) continue
      const [x, z, u, v] = edge
      const cap = [
        [x, top(x, z), z],
        [u, top(u, v), v],
        [u, top(u, v) - 0.25, v],
        [x, top(x, z) - 0.25, z],
      ]
      solid.face((edge === a) === side > 0 ? cap.reverse() : cap, 0x807b74)
    }
    const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.22)
    for (let i = 0; i < count; i++) {
      const at = (t, v, h) => {
        const [x, z] = front(t / count, v)
        return [x, top(x, z) + h, z]
      }
      const A = at(i, 0, 0.009),
        B = at(i + 1, 0, 0.009)
      const C = at(i, 0.158, 0.009),
        D = at(i + 1, 0.158, 0.009)
      const stone = [0xb4aa99, 0x9d9587, 0xaaa391, 0xaaa79d][i % 4]
      solid.face(side > 0 ? [A, C, D, B] : [B, D, C, A], stone)
      const face = [A, B, at(i + 1, 0, -0.16), at(i, 0, -0.16)]
      solid.face(side > 0 ? face : face.reverse(), 0x807b74)
      const outer = (t) => {
        const x = a[2] + (t * (b[2] - a[2])) / count,
          z = a[3] + (t * (b[3] - a[3])) / count
        return [x, top(x, z), z]
      }
      const l = outer(i),
        r = outer(i + 1)
      const rear = [r, l, [l[0], l[1] - 0.26, l[2]], [r[0], r[1] - 0.26, r[2]]]
      solid.face(side > 0 ? rear : rear.reverse(), 0x655f53)
    }
  }
  for (let i = -4; i <= 4; i++) {
    const row = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([x, z]) => railZebra.point(1.8 * x, i * 0.81 + z * 0.202))
    pave(solid, row, 0.116, i % 3 ? 0xdfdbc9 : 0xd2cebf)
  }
  shelter(ctx, railStop, [stopSign, returnSign], platformHeight, 'Кузнечное')
  const { x, z, a } = litterBin
  const { box } = frame(x, H(x, z) + platformHeight, z, a)
  box(0, 0.396, 0, 0.405, 0.58, 0.38, 0x285341)
  box(0, 0.684, 0, 0.42, 0.022, 0.399, 0x181f19)
  for (const side of [-1, 1]) {
    box(side * 0.223, 0.34, 0, 0.037, 0.74, 0.06, 0x42483f)
    box(0, 0.7, side * 0.188, 0.43, 0.053, 0.036, 0x3a7452)
  }
}

function house({ H, frame, garageBatches, solid, rod }) {
  const { x, z, a, w, d, ring } = bendHouse
  const height = ring.map((p) => H(...p))
  const y = Math.max(...height) - 0.08
  const low = Math.min(...height) - y - 0.3
  const { local: p, box } = frame(x, y, z, a)
  const eave = 3.67,
    ridge = 6.47,
    end = d / 2
  box(0, (low + 0.42) / 2, 0, w + 0.05, 0.42 - low, d + 0.05, 0x797569)
  // Pale coursed gable, green eaves and a low glazed addition behind
  // the fence. The south-east end is visible between the spring shrubs.
  for (const side of [-1, 1]) {
    const u = (side * w) / 2,
      v = side * end
    const wall = (l, r, width) =>
      garageBatches.stone.face([l(0.41), r(0.41), r(eave), l(eave)], 0xd0c3ba, [
        0,
        0,
        width / 3,
        0,
        width / 3,
        1.2,
        0,
        1.2,
      ])
    wall(
      (h) => p(-u, h, v),
      (h) => p(u, h, v),
      w,
    )
    wall(
      (h) => p(u, h, v),
      (h) => p(u, h, -v),
      d,
    )
    solid.face([p(-u, eave, v), p(u, eave, v), p(0, ridge, v)], 0xc1b4ac, null, [0, 1, 2])
    for (let i = 1; i <= 10; i++) {
      const half = u * (1 - i / 11)
      box(0, eave + ((ridge - eave) * i) / 11, v, Math.abs(half) * 2, 0.036, 0.024, 0x968880)
    }
    const verge = (k, t) => p(t * (w / 2 + 0.42), eave - 0.23, k * (end + 0.4))
    garageBatches.cover(verge(-1, side), verge(1, side), p(0, ridge, -end - 0.4), 0x43624c)
    rod(verge(-1, side), verge(1, side), 0.081, 0x434e44)
    for (const k of [-1, 1]) rod(verge(side, k), p(0, ridge, v + side * 0.4), 0.073, 0x30453c)
    for (const j of [-3.96, 0, 3.96]) {
      box(u, 1.83, j, 0.16, 1.66, 1.29, 0xe2ddc8)
      box(u + side * 0.093, 1.84, j, 0.039, 1.48, 1.11, 0x374443)
      box(u + side * 0.13, 1.84, j, 0.05, 1.5, 0.065, 0xd1cabb)
    }
    box(side * 1.15, 4.38, end, 0.94, 1.14, 0.16, 0xded7c8)
    box(side * 1.15, 4.38, end + 0.092, 0.82, 1.01, 0.04, 0x374340)
    box(side * 1.15, 4.38, end + 0.12, 0.046, 1.01, 0.04, 0xc1c9bd)
  }
  garageBatches.cover(p(-2.02, 3.87, end + 0.59), p(-0.28, 3.87, end + 0.59), p(-2.02, 4.09, end), 0x933f46)
  frame(porch.x, y, porch.z, a).box(0, 1.24, 0, porch.w, 2.53, porch.d, 0x736958)
  for (let i = 0; i < 6; i++) {
    box(-3.65 + i * 1.15, 1.71, end + 1.39, 1.04, 1.29, 0.091, 0xbbbdad)
    box(-3.65 + i * 1.15, 1.71, end + 1.45, 0.92, 1.16, 0.04, 0x384340)
  }
  garageBatches.cover(p(-4.56, 2.51, end + 1.67), p(3.34, 2.51, end + 1.67), p(-4.56, 3.31, end), 0x3d7147)
  for (const panel of plotScreens) {
    const { point, w, a } = panel
    const n = Math.ceil(w / 2.6)
    for (let i = 0; i < n; i++) {
      const [x, z] = point(w * ((i + 0.5) / n - 0.5), 0)
      const { box } = frame(x, H(x, z), z, a)
      box(0, 0.77, 0, w / n + 0.008, 2.13, 0.078, i % 2 ? 0x2b5641 : 0x2a5340)
      box(w / n / 2, 0.83, 0, 0.086, 2.11, 0.121, 0x3c453b)
      box(0, 1.83, 0, w / n, 0.046, 0.098, 0x45624e)
    }
  }
}

function brush({ H, plants, roadLookup, frame, rod, cable }) {
  let seed = 43218
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [cx, cz, rx, rz, h] of [
    [695, 751, 4.9, 6.7, 4.3],
    [701, 748, 5, 10, 3.3],
    [689, 756, 6.1, 3.6, 3.5],
    [710, 741, 6.8, 8.6, 3.7],
    [728, 742, 7.1, 5.8, 3.9],
    [719, 734, 7.4, 6.4, 3.7],
    [751, 736, 8, 8, 3.1],
    [765, 734, 9, 9, 2.8],
    [776, 740, 7.5, 6, 3.4],
    [789, 742, 6, 4.9, 3.1],
    [799, 739, 8, 5.6, 3.2],
    [809, 733, 7, 7, 3.6],
  ]) {
    for (let i = 0; i < 32; i++) {
      const t = 2.4 * i,
        r = Math.sqrt(random())
      const x = cx + rx * r * Math.cos(t),
        z = cz + rz * r * Math.sin(t)
      const size = h * (0.38 + 0.55 * random() + 0.27 * (1 - r))
      if (
        roadLookup.blocked(x, z, null, 0.46 + size * 0.76) ||
        onBendPaving(x, z, size * 0.77) ||
        bendHouse.contains(x, z, 1.72) ||
        railStop.contains(x, z, 2.9) ||
        Math.hypot(x - 689.4, z - 755.41) < size * 0.65 + 1.5
      )
        continue
      const y = H(x, z)
      plants.shrubs.push(x, y - 0.095, z, size, 5 + (i % 3), random(), random(), random())
      if (i % 5) continue
      const { local } = frame(x, y, z, 0)
      for (let j = 0; j < 4; j++) {
        const dx = random() - 0.5,
          dz = random() - 0.5
        const tip = local(dx * size, size * (0.57 + random() * 0.32), dz * size)
        const fork = local(dx * size * 0.36, size * 0.32, dz * size * 0.43)
        rod(local(0, -0.05, 0), fork, 0.025, 0x514536)
        cable(fork, tip, 0x49432d)
        cable(fork, local(-dz * size, 0.52 * size, dx * size), 0x574a32)
      }
    }
  }
  for (const [x, z, h] of [
    [692, 753, 7.1],
    [697, 750, 6.6],
    [701, 741, 8],
    [711, 736, 6.4],
    [723, 739, 10.4],
    [732, 743, 7.6],
    [754, 726, 11],
    [770, 727, 10.6],
    [779, 739, 6.1],
    [789, 733, 7.4],
    [808, 726, 7.3],
    [819, 732, 6.7],
  ])
    plants.trees.push([x, z, h, 1])
  // Vary the depth of the grass between the rear kerb and scrub line.
  for (const { a, b, side } of sidewalks) {
    for (let i = 0; i < (b[2] - a[2]) * (side < 0 ? 32 : 10); i++) {
      const t = random(),
        x = a[2] + (b[2] - a[2]) * t
      const z = a[3] + (b[3] - a[3]) * t + side * (0.18 + random() ** 1.36 * 4.7)
      if (onBendPaving(x, z, 0.14) || roadLookup.blocked(x, z, null, 0.18)) continue
      const height = 0.134 + random() * 0.18 + 0.064 * Math.sin(x * 1.1 + z * 1.65)
      plants.grass.push(x, H(x, z) - 0.038, z, height)
    }
  }
}

export function railBend(context) {
  platforms(context)
  house(context)
  brush(context)
}
