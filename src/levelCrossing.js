import * as T from 'three'
import { paving } from './paving.js'

// Four shared road/rail nodes. Positive u runs towards the village, w south
// along the tracks. The slight taper follows the road up onto the panels.
export const crossing = { x: 594.25, z: 823.25, angle: Math.atan2(-7.3, 13.7) }
const c = Math.cos(crossing.angle),
  s = Math.sin(crossing.angle)
export function trackPosition(x, z) {
  const dx = x - crossing.x,
    dz = z - crossing.z
  return [c * dx + s * dz, c * dz - s * dx]
}
export function crossingTracks(data) {
  const keys = new Set(data.rails.filter((r) => !r[1]).flatMap(([line]) => line.map((p) => p.join(','))))
  const nodes = new Map()
  for (const [line, , , street] of data.roads) {
    if (street !== 'улица Новостроек') continue
    for (const p of line) {
      const key = p.join(',')
      if (!keys.has(key)) continue
      const [u, w] = trackPosition(...p)
      if (Math.abs(u) < 10 && Math.abs(w) < 0.25) nodes.set(key, [u, w])
    }
  }
  return [...nodes.values()].sort((a, b) => a[0] - b[0])
}
// The western spur is askew to the road. Interpolate separately on the
// two mapped rail segments so the deck retains the change of tangent.
export const spur = trackPosition(555.7, 843.8)
const slopes = [
  [539.6, 836.4],
  [594.6, 867.6],
].map((p) => {
  const [u, w] = trackPosition(...p)
  return (u - spur[0]) / (w - spur[1])
})
function skew(w) {
  return spur[0] + (w - spur[1]) * slopes[w > spur[1] ? 1 : 0]
}
export function crossingFloor(x, z, h) {
  if (Math.abs(x - 556) < 14 && Math.abs(z - 844) < 12) {
    const [u, w] = trackPosition(x, z)
    if (Math.abs(u - spur[0]) < 9 && Math.abs(w) < 4.24)
      return h + 0.091 + 0.192 * Math.min(1, (9 - Math.abs(u - spur[0])) / 3)
  }
  if (Math.abs(x - 594) > 21 || Math.abs(z - 823) > 17) return h
  const [u, w] = trackPosition(x, z)
  if (Math.abs(w) > 4.25 || Math.abs(u) > 15) return h
  return h + 0.091 + 0.192 * Math.min(1, (15 - Math.abs(u)) / 4)
}
export function onRailApproach(x, z) {
  if (Math.abs(x - 594) > 100 || Math.abs(z - 823) > 120) return false
  const [u, w] = trackPosition(x, z)
  return (Math.abs(u) < 24 && Math.abs(w) < 92) || (Math.abs(u) < 56 && w < 13 && w > -27)
}

export function levelCrossing({
  data,
  frame,
  H,
  rod,
  cable,
  solid,
  tops,
  apron,
  asphalt,
  roads,
  gravel,
  plants,
}) {
  const { local } = frame(crossing.x, 0, crossing.z, crossing.angle)
  function ground(u, w) {
    const p = local(u, 0, w)
    return H(p.x, p.z)
  }
  function patch(batch, l, r, a, b, y, tint, fn = H) {
    const coords = [
      [l, a],
      [l, b],
      [r, b],
      [r, a],
    ].map(([u, w]) => {
      const p = local(u, 0, w)
      return [p.x, p.z, (w + 4.25) / 8.5, u / 7]
    })
    paving(batch, coords, y, new T.Color(tint), fn)
  }
  for (const edge of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const a = edge * (11 + i * 0.5),
        b = a + edge * 0.5
      const ramp = (x, z) => {
        const [u] = trackPosition(x, z)
        return H(x, z) + 0.092 + (0.192 * (15 - Math.abs(u))) / 4
      }
      patch(asphalt, Math.min(a, b), Math.max(a, b), -4.25, 4.25, 0, 0x78736e, ramp)
    }
  }
  patch(asphalt, -11, 11, -4.25, 4.25, 0.271, 0x7d7976)
  // Independent, oblique single-track crossing beyond the fork.
  const center = spur[0]
  for (const [l, r] of [
    [-9, -6],
    [-6, 6],
    [6, 9],
  ]) {
    patch(asphalt, center + l, center + r, -4.22, 4.22, 0, 0x76736e, (x, z) => {
      const [u] = trackPosition(x, z)
      return H(x, z) + 0.092 + 0.18 * Math.min(1, (9 - Math.abs(u - center)) / 3)
    })
  }
  function skewPanel(batch, left, right, a, b, dy, tint) {
    const xy = [
      [left, a],
      [left, b],
      [right, b],
      [right, a],
    ].map(([off, w]) => {
      const u = skew(w) + off * Math.hypot(1, slopes[w > spur[1] ? 1 : 0])
      const p = local(u, 0, w)
      return [p.x, p.z, u / 3, w / 3]
    })
    paving(batch, xy, dy, new T.Color(tint), H)
  }
  for (const [a, b] of [
    [-4.22, spur[1]],
    [spur[1], 4.22],
  ]) {
    skewPanel(apron, -1.34, 1.34, a, b, 0.282, 0xa29e91)
    for (const side of [-0.76, 0.76]) {
      skewPanel(roads, side - 0.124, side + 0.124, a, b, 0.29, 0x373634)
      skewPanel(roads, side - 0.038, side + 0.038, a, b, 0.308, 0xbcb8aa)
    }
  }
  const nodes = crossingTracks(data)
  // Dirt and ballast continue across the narrow gaps in the four-track bed.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const w = side * (4.25 + j * 6)
      const bias = Math.abs(w) * 0.045
      patch(
        gravel,
        -10.7 + bias,
        10.8 + bias,
        Math.min(w, w + 6 * side),
        Math.max(w, w + 6 * side),
        0.062,
        0x73695f,
      )
    }
  }
  for (const [u] of nodes) {
    for (const [left, right] of [
      [-1.51, -0.82],
      [-0.641, 0.641],
      [0.82, 1.51],
    ]) {
      for (let j = 0; j < 4; j++) {
        const w = -4.25 + j * 2.125
        patch(
          apron,
          u + left,
          u + right,
          w + 0.018,
          w + 2.107,
          0.282,
          j === 0 || j === 3 ? 0xb9b4a7 : 0x8a8984,
        )
      }
    }
    for (const dir of [-1, 1]) {
      const v = u + 0.76 * dir
      patch(roads, v - 0.118, v + 0.118, -4.27, 4.27, 0.29, 0x373634)
      patch(roads, v - 0.04, v + 0.04, -4.27, 4.27, 0.306, 0xbdb8aa)
    }
    for (const side of [-1, 1]) {
      const w = side * 4.82
      for (let j = 0; j < 8; j++) {
        const p = local(u - 0.633 + j * 0.181, ground(u, w) + 0.238, w)
        frame(p.x, p.y, p.z, crossing.angle).box(0, 0, 0, 0.181, 0.157, 0.13, j % 2 ? 0x403b38 : 0xe1ded4)
      }
    }
  }
  // Counterweighted booms on the driver's side of each approach.
  const white = 0xeeeade,
    red = 0x9e2823,
    dark = 0x37393a
  for (const side of [-1, 1]) {
    const u = side * 19.5,
      w = -side * 4.53
    const origin = local(u, ground(u, w), w)
    const { box, local: at } = frame(...origin, crossing.angle)
    box(0, 0.61, 0, 0.46, 1.46, 0.53, 0x7d8586)
    box(0, 1.44, 0, 0.34, 0.35, 0.39, 0x525456)
    for (let i = 0; i < 11; i++) {
      rod(
        at(0, 1.48 + 0.465 * i, side * i * 0.054),
        at(0, 1.48 + 0.465 * (i + 1), side * (i + 1) * 0.054),
        0.071,
        i % 2 ? red : white,
      )
    }
    rod(at(side * 0.95, -0.2, 0), at(side * 0.95, 2.86, 0), 0.072, 0x727473)
    for (const d of [-0.34, 0.34]) {
      rod(at(0.89 * side, 2.46, d), at(side * 1.06, 2.46, d), 0.307, dark)
      rod(at(1.06 * side, 2.46, d), at(side * 1.1, 2.46, d), 0.209, 0x512122)
      rod(at(1.05 * side, 2.64, d), at(side * 1.3, 2.64, d), 0.134, 0x272828)
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const pos = side * (10.4 + i * 1.89)
        // The highway turns north at the junction west of the tracks.
        if (side < 0 && sign < 0 && i > 3) continue
        const w = 4.31 * sign
        const p = local(pos, ground(pos, w), w)
        const post = frame(...p, crossing.angle)
        post.box(0, 0.382, 0, 0.119, 0.917, 0.119, white)
        post.box(0, 0.635, 0, 0.122, 0.144, 0.123, 0x382d28)
      }
    }
  }
  // First portal north of the road. The station-side frames start beyond
  // the crossing hut. The four wires pass over the road uninterrupted.
  const north = frame(...local(-1.2, ground(-1.2, -50), -50), crossing.angle + 0.086)
  for (const x of [-11.3, 11.3]) {
    north.box(x, 0.25, 0, 0.94, 1.06, 0.94, 0xbdb8a9)
    north.box(x, 5.38, 0, 0.29, 10.28, 0.29, 0x635c51)
  }
  for (const v of [9.73, 10.46]) north.box(0, v, 0, 23, 0.09, 0.124, dark)
  for (let j = 0; j < 40; j++) {
    const x = j * 0.565 - 11.3
    rod(
      north.local(x, 9.73 + 0.73 * (j % 2), 0),
      north.local(x + 0.565, 10.46 - 0.73 * (j % 2), 0),
      0.037,
      dark,
    )
  }
  for (const [u] of nodes) {
    for (const dy of [0, 1.08]) {
      let prev
      for (let j = -10; j <= 10; j++) {
        const w = j * 5
        const p = local(u + Math.abs(w) * 0.046, ground(0, 0) + 6.86 + dy * (1 + 0.8 * (j / 10) ** 2), w)
        if (prev) cable(prev, p, 0x302b25)
        prev = p
        if (dy && j % 2 === 0) cable(p, local(u + Math.abs(w) * 0.046, ground(0, 0) + 6.86, w), 0x3b3833)
      }
    }
  }

  // Raised corrugated cabin on the mapped footprint. Timber gallery and
  // mesh guard, steps, lower equipment boxes and the two mast footings.
  const hut = data.buildings.find(([id]) => id === 171778300)
  if (hut) {
    const [a, b, d, f] = hut[1]
    const angle = Math.atan2(f[1] - d[1], f[0] - d[0])
    const cx = (a[0] + d[0]) / 2,
      cz = (a[1] + d[1]) / 2
    const { box, local: q } = frame(cx, H(cx, cz), cz, angle)
    const iron = 0x837f76,
      grey = 0xcccac1,
      blue = 0x727b83
    box(0, 0.23, 0, 3.32, 1.09, 4.27, 0x86857f)
    box(0, 0.84, 0, 4.65, 0.26, 5.97, dark)
    box(0, 2.28, -1, 4.45, 2.83, 3.97, grey)
    box(0, 1.38, 1.99, 4.55, 0.96, 2.04, grey)
    for (let j = 0; j < 9; j++) box(0, 1 + j * 0.1, 1.99, 4.59, 0.023, 2.07, j < 2 ? 0xa75455 : 0x9ca4a9)
    box(-0.66, 2.43, 1.04, 2.19, 1.72, 0.14, 0x394143)
    box(0.8, 2.17, 1.05, 0.82, 2.31, 0.14, 0x54575a)
    for (const dir of [-1, 1]) {
      const x = 2.3 * dir
      box(x, 2.25, -0.88, 0.081, 2.45, 4.08, grey)
      for (const z of [-1.8, -0.1]) box(x * 1.02, 2.45, z, 0.09, 1.42, 1.31, 0x475154)
      for (let j = 0; j < 6; j++) box(x, 1 + j * 0.117, -0.98, 0.105, 0.026, 3.98, j ? 0x999c9e : 0xb15f63)
      for (const z of [-2.94, 0.91, 2.96]) box(x, 1.85, z, 0.087, 3.83, 0.087, iron)
      for (let j = 0; j < 8; j++) {
        const y = 1.82 + j * 0.21
        rod(q(x, 1.82, 1.02 + j * 0.23), q(x, 3.49 - y + 1.82, 2.96), 0.011, iron)
        rod(q(x, 1.82, 2.96 - j * 0.23), q(x, 3.49 - y + 1.82, 1.02), 0.011, iron)
      }
    }
    box(0, 3.81, 0, 4.79, 0.88, 6.06, 0xb0b5b3)
    for (let j = -2; j <= 2; j++) box(j * 1.08, 2.65, 3.05, 0.056, 1.61, 0.076, iron)
    for (let j = 0; j < 15; j++) {
      const x = -2.19 + j * 0.3
      for (const dir of [-1, 1]) {
        const end = T.MathUtils.clamp(x + dir * 0.98, -2.24, 2.24)
        rod(q(x, 1.87, 3.06), q(end, 1.87 + Math.abs(end - x) * 1.54, 3.06), 0.008, iron)
      }
    }
    for (const t of [-1, 1]) {
      const x = t * 2.69
      tops.face([q(x, 4.25, -3.4), q(x, 4.25, 3.4), q(0, 4.92, 3.4), q(0, 4.92, -3.4)], 0x59636b)
      solid.face(
        [q(-2.38, 4.22, t * 3.01), q(2.38, 4.22, t * 3.01), q(0, 4.94, t * 3.01)],
        0xb7babc,
        null,
        [0, 1, 2],
      )
      rod(q(t * 0.68, 0.37, 4.92), q(t * 0.68, 1.61, 3.02), 0.029, iron)
    }
    box(0.22, 1.97, 3.064, 0.94, 2.08, 0.05, 0x766e63)
    for (let j = 0; j < 5; j++)
      box(0.22, 0.34 - j * 0.1, 3.18 + j * 0.339, 1.46, 1.04 - j * 0.14, 0.35, 0xaca9a1)
    for (const x of [-0.66, 0.64]) box(x, 0.75, 4, 0.051, 0.86, 0.051, iron)
    for (const z of [-5.82, -7.05, -8.28]) {
      box(-0.61, 1.01, z, 1.03, 2.23, 0.95, 0x9eaaae)
      box(-0.61, 0.71, z, 1.06, 0.095, 0.978, 0x9a4a4a)
      box(-0.61, 2.14, z, 1.15, 0.087, 1.08, 0x76838b)
    }
  }
  for (const u of [-10.21, 11.25]) {
    const w = 6.78
    const { box, local: q } = frame(...local(u, ground(u, w), w), crossing.angle)
    box(0, 0.31, 0, 1.07, 1.26, 0.95, 0xada797)
    rod(q(0, 0.75, 0), q(0, 10.45, 0), 0.178, 0x89847b)
    box(0, 1.17, 0, 0.36, 0.088, 0.36, 0xb05349)
    for (const dir of [-1, 1]) {
      rod(q(0, 4.57, 0), q(0, 5.04, dir * 0.63), 0.038, dark)
      box(0, 5.06, dir * 0.63, 0.32, 0.107, 0.286, 0x454c52)
    }
  }
  cable(local(-10.21, 18.19, 6.78), local(11.25, 18.19, 6.78))
  for (const side of [-1, 1]) {
    const u = spur[0] + side * 8.82,
      w = -4.68 * side
    const { local: pt, box } = frame(...local(u, ground(u, w), w), crossing.angle)
    box(0, 1.43, 0, 0.11, 3.22, 0.11, 0xd7d6ce)
    for (const dir of [-1, 1]) {
      rod(pt(0, 2.86, 0.66 * dir), pt(0, 3.64, -0.66 * dir), 0.095, 0xe2e0d6)
      rod(pt(side * 0.105, 2.95, 0.55 * dir), pt(side * 0.105, 3.55, -0.55 * dir), 0.038, 0xb34133)
      rod(pt(-0.14, 2.43, dir * 0.28), pt(0.14, 2.43, dir * 0.28), 0.24, 0x37332f)
    }
    for (let j = 0; j < 6; j++) {
      const p = local(u + side * (j * 2), ground(u + side * (j * 2), w), w)
      const post = frame(...p, crossing.angle)
      post.box(0, 0.36, 0, 0.125, 0.96, 0.125, white)
      post.box(0, 0.62, 0, 0.133, 0.15, 0.133, dark)
    }
  }
  for (const side of [-1, 1])
    for (let k = 0; k < 104; k++) {
      const u = side * (14.6 + 8.95 * Math.abs(Math.sin(k * 43.71)))
      const w = -84 + k * 1.46
      const p = local(u, 0, w)
      if (Math.abs(w) < 6 || (u < 0 && w < 24 && w > -36)) continue
      plants.shrubs.push(p.x, ground(u, w) - 0.14, p.z, 1.15 + Math.sin(k) ** 2 * 2.89, 5, 0.32, 0.51, 0.36)
    }
}
