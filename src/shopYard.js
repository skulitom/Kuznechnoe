import { looseGround } from './grit.js'
import { courtWinter } from './courtWinter.js'
import * as T from 'three'
import { fadeTwigs } from './spatialBatches.js'
import { paving } from './paving.js'
import { wholeTree } from './treePlacement.js'
import {
  shopAngle,
  shopPoint,
  channel,
  courtBank,
  channelTop,
  channelBack,
  terraceLevel,
  binSpots,
  binApronLift,
  openBins,
  yardTree,
} from './shopPlan.js'

export function shopYard({ frame, rod, H, scene, surface, assets, Batch, season, plants, cable }) {
  const [x, z] = shopPoint(0, 0)
  const { local, box } = frame(x, 0, z, shopAngle)
  const H0 = (u, w) => H(...shopPoint(u, w))
  const iron = 0x392f29
  const tube = (a, b, r = 0.023, c = iron) => rod(local(...a), local(...b), r, c)
  let seed = 953
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const cement = new Batch(),
    moss = new Batch(),
    lot = new Batch(),
    binMetal = new Batch()
  const rect = (batch, l, r, a, b, h, c = 0xffffff) => {
    batch.face([local(l, h, a), local(l, h, b), local(r, h, b), local(r, h, a)], c, [
      l / 2,
      a / 2,
      l / 2,
      b / 2,
      r / 2,
      b / 2,
      r / 2,
      a / 2,
    ])
  }
  // The middle panel continues beneath the timber boards. Keep the
  // lifting eyes on exposed panels only, clear of the stair opening.
  const { start, end, front, left, right, height, width } = channel
  const back = channelBack
  function slab(l, r, crossing) {
    const a = front,
      b = back
    const top = crossing ? () => 27.512 : channelTop
    const cap = (u, w, offset = 0) => local(u, top(u) + offset, w)
    for (const [u, w, v, d] of [
      [r, a, l, a],
      [l, b, r, b],
      [l, a, l, b],
      [r, b, r, a],
    ]) {
      const length = Math.hypot(v - u, d - w)
      const f = 0.83 + random() * 0.18
      const offset = random() + l * 0.713
      function band(bottom, upper, tint) {
        moss.face([cap(u, w, bottom), cap(v, d, bottom), cap(v, d, upper), cap(u, w, upper)], tint, [
          offset,
          (height + bottom) / 1.82,
          offset + length / 2.5,
          (height + bottom) / 1.82,
          offset + length / 2.5,
          (height + upper) / 1.82,
          offset,
          (height + upper) / 1.82,
        ])
      }
      const body = new T.Color(f, f * 0.96, f * 0.86)
      band(-height, -0.024, body)
      band(-0.024, 0, 0xcac3ab)
    }
    cement.face([cap(l, a), cap(l, b), cap(r, b), cap(r, a)], 0xafa79a, [
      l / 2,
      a / 2,
      l / 2,
      b / 2,
      r / 2,
      b / 2,
      r / 2,
      a / 2,
    ])
    if (crossing || r < 19) return
    for (const u of [l + 0.88, r - 0.88]) {
      for (const w of [a + 0.166, b - 0.166]) {
        const pt = (j) =>
          cap(u + 0.061 * Math.cos((Math.PI * j) / 7), w, 0.089 * Math.sin((Math.PI * j) / 7) - 0.006)
        for (let j = 0; j < 7; j++) rod(pt(j), pt(j + 1), 0.009, 0x473527)
      }
    }
  }
  const joints = [start, 6.22, 12.25, left, right, 22.78, 28.8, end]
  for (let j = 1; j < joints.length; j++) {
    const l = joints[j - 1],
      r = joints[j]
    slab(l + 0.009, r - 0.009, l === left)
    if (r < end) {
      const top = r === left || r === right ? 27.512 : channelTop(r)
      box(r, top - height * 0.5 - 0.023, (front + back) * 0.5, 0.022, height, width - 0.009, 0x28251f)
    }
  }
  // The top tread leads onto a short boarded crossing over the cover.
  const span = (back - 20.788) / 6
  for (let i = 0; i < 6; i++) {
    const w = 20.788 + span * (i + 0.5)
    box((left + right) * 0.5, 27.728, w, right - left, 0.074, span - 0.009, 0x685546)
    rect(cement, left, right, w - span * 0.47, w + span * 0.47, 27.767, i % 2 ? 0x988371 : 0x8c7864)
    for (const u of [left + 0.091, right - 0.091]) box(u, 27.768, w, 0.022, 0.004, 0.022, iron)
  }
  for (const u of [left + 0.065, right - 0.065])
    box(u, 27.59, (back + 20.788) * 0.5, 0.093, 0.22, back - 20.788, iron)
  // Gravel rises to just below the rear edge before falling back to
  // the drive. Use the same slope as the walkable floor.
  for (let i = 0; i < 48; i++)
    for (let j = 0; j < 14; j++) {
      const point = (i, j) => {
        const u = 12.25 + (i * (end - 12.25)) / 48,
          w = back + (j * (27.19 - back)) / 14
        return local(u, Math.max(terraceLevel(u, w), H0(u, w) + 0.039), w)
      }
      const l = i * 0.117,
        a = j * 0.107
      lot.face([point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j)], 0x978b76, [
        l,
        a,
        l,
        a + 0.107,
        l + 0.117,
        a + 0.107,
        l + 0.117,
        a,
      ])
    }
  // Grass and grit over the far end, tapering back into the lawn.
  function bankPoint(i, j) {
    const u = 10 + i * 0.24,
      w = 16.78 + j * 0.24
    return local(u, courtBank(u, w, H0(u, w)) - 0.018, w)
  }
  for (let i = 0; i < 35; i++)
    for (let j = 0; j < 23; j++) {
      lot.face(
        [bankPoint(i, j), bankPoint(i, j + 1), bankPoint(i + 1, j + 1), bankPoint(i + 1, j)],
        0x968168,
        [0, 0, 0, 0.11, 0.11, 0.11, 0.11, 0],
      )
    }
  // Painted timber retaining posts on the upper side.
  for (const u of [16.51, 18.12]) {
    const y = H0(u, 23.25)
    box(u, y + 0.388, 23.25, 0.106, 1.263, 0.109, 0x5a372a)
    box(u, y + 1.019, 23.25, 0.112, 0.036, 0.11, 0x96857d)
  }
  const treads = (v) => 27.17 + (0.6 * (v - 18.155)) / 2.556
  for (const u of [18.39]) {
    tube([u, 27.988, 18.155], [u, 28.59, 20.71], 0.031, 0x312827)
    tube([u, 27.309, 18.155], [u, 27.91, 20.71], 0.017)
    for (let i = 0; i < 5; i++) {
      const w = 18.155 + i * 0.63875,
        h = treads(w)
      box(u, h + 0.386, w, 0.043, 0.963, 0.042, iron)
      if (i === 4) break
      for (const dir of [-1, 1]) {
        const pt = (j) => {
          const a = j * 0.266,
            r = 0.142 - 0.0046 * j
          const v = w + 0.319 + dir * (0.136 - r * Math.cos(a))
          return [u, treads(v) + 0.432 + r * Math.sin(a), v]
        }
        for (let j = 0; j < 22; j++) tube(pt(j), pt(j + 1), 0.011, 0x4d372b)
      }
    }
  }
  // Gravel and compacted snow turn continuously from the through road
  // into the court. The upper drive runs behind the blocks to the bins.
  function paved(points, dy = 0.087, colour = 0x8f8981, batch = lot) {
    paving(
      batch,
      points.map(([u, w]) => [...shopPoint(u, w), u / 4.62, w / 4.62]),
      dy,
      new T.Color(colour),
      H,
    )
  }
  // Carry gravel between the terrace, parking area and upper lane.
  // The former temporary cover hid a wedge of bare lawn here.
  paved(
    [
      [20.72, 26.94],
      [20.72, 40.91],
      [31.09, 36.93],
      [33.7, 26.21],
    ],
    0.088,
    0x8e836e,
  )
  paved(
    [
      [0, 0],
      [0, 4.41],
      [15.49, 4.41],
      [14.2, 0],
    ],
    0.073,
    0xada194,
  )
  // Footway between the shop and No. 4, then a rounded lawn corner.
  paved(
    [
      [13.86, -0.67],
      [13.86, 0.74],
      [22.29, 0.84],
      [22.29, -0.5],
    ],
    0.079,
    0xb3aba0,
  )
  paved(
    [
      [-11.2, 4.37],
      [-10.4, 8.99],
      [19.85, 11.09],
      [18.52, 4.37],
    ],
    0.083,
  )
  paved(
    [
      [18.52, 4.37],
      [19.85, 11.09],
      [25.91, 11.83],
      [25.91, 3.24],
      [20.01, 3.24],
    ],
    0.083,
  )
  paved(
    [
      [20.01, 3.24],
      [25.91, 3.24],
      [25.91, -0.7],
      [21.69, -0.7],
    ],
    0.083,
  )
  // Blend the worn turning area into the narrower approach. No square
  // cut across the tracks when facing back towards Novostroyek.
  paved(
    [
      [21.69, -0.7],
      [25.91, -0.7],
      [25.56, -8.45],
      [21.85, -8.45],
    ],
    0.083,
  )
  paved(
    [
      [18.35, 10.57],
      [19.49, 17.353],
      [30.25, 17.938],
      [25.91, 6.82],
    ],
    0.084,
  )
  paved(
    [
      [10.27, 9.11],
      [18.2, 18.48],
      [20.22, 17.85],
      [15.67, 8.59],
    ],
    0.084,
  )
  paved(
    [
      [16.02, 10.45],
      [18.42, 17.71],
      [20.38, 17.83],
      [20.02, 9.56],
    ],
    0.079,
  )
  paved(
    [
      [20.1, 17.514],
      [20.3, 19.86],
      [33.78, 19.906],
      [33.769, 16.14],
    ],
    0.075,
  )
  paved(
    [
      [26.1, 13.87],
      [26.1, 18.338],
      [33.91, 16.5],
      [33.937, 14.681],
    ],
    0.082,
    0x938c81,
  )
  paved(
    [
      [17.15, 18.211],
      [18.48, 18.238],
      [19.92, 17.881],
      [19.2, 14.744],
    ],
    0.082,
  )
  paved(
    [
      [7.7, 27.02],
      [7.8, 33.6],
      [21.32, 32.48],
      [21.22, 27.02],
    ],
    0.076,
  )
  paved(
    [
      [7.82, 32.57],
      [5.44, 39.94],
      [20.71, 43.1],
      [21.56, 31.01],
    ],
    0.087,
  )
  paved(
    [
      [13.03, 41.2],
      [16.82, 50.3],
      [24.45, 50.3],
      [23.605, 35.27],
    ],
    binApronLift,
  )
  paved(
    [
      [-4.71, -9.21],
      [-5.87, 5.21],
      [0.02, 4.28],
      [0, -8.76],
    ],
    0.072,
  )
  paved(
    [
      [-9.56, -5.1],
      [-9.56, 5.03],
      [-4.62, 5.12],
      [-4.21, -4.98],
    ],
    0.078,
  )
  paved(
    [
      [0.38, 35.3],
      [0.53, 42.56],
      [10.29, 44.63],
      [14.36, 34.15],
    ],
    0.074,
  )
  // The waste collection node is at the end of the unpaved lane.
  // The number and spacing of individual containers are estimates.
  const binPaint = [0x3f5950, 0x4c605a, 0x47716e, 0x597276]
  for (const [i, u] of binSpots.entries()) {
    const w = 49.533,
      y = H0(u, w) + 0.071
    const pt = (s, t, a) =>
      local(u + s * (0.557 + 0.131 * t), y + 0.118 + 1.103 * t, w + a * (0.449 + 0.127 * t))
    for (const [l, r, a, b] of [
      [-1, 1, -1, -1],
      [1, 1, -1, 1],
      [1, -1, 1, 1],
      [-1, -1, 1, -1],
    ]) {
      binMetal.face(
        [pt(l, 0, a), pt(r, 0, b), pt(r, 1, b), pt(l, 1, a)],
        binPaint[i],
        [0, 0, 1, 0, 1, 1, 0, 1],
      )
      rod(pt(l, 1, a), pt(r, 1, b), 0.039, 0x45483f)
      rod(pt(l, 0, a), pt(l, 1, a), 0.024, 0x71513f)
      rod(pt(l, 0, a), pt(r, 0, b), 0.031, 0x3c433d)
    }
    // Two of the four stand open, about two thirds full.
    if (openBins.includes(i)) {
      box(u, y + 0.79, w, 1.26, 0.04, 1.03, 0x272728)
      for (const [a, b, r, colour] of [[-0.36, -0.2, 0.2, 0x34383c], [0.08, 0.2, 0.22, 0xd4d3cb], [0.38, -0.16, 0.18, 0x5b86a8], [-0.3, 0.26, 0.15, 0xb7986a]])
        box(u + a, y + 0.83 + 0.02 * i, w + b, 1.7 * r, r, 1.4 * r, colour, a + i)
    } else box(u, y + 1.131, w, 1.329, 0.025, 1.103, 0x272728)
    for (const d of [-1, 1]) {
      for (const a of [-1, 1]) box(u + 0.482 * a, y + 0.049, w + d * 0.352, 0.089, 0.223, 0.148, iron)
      box(u + d * 0.692, y + 0.709, w, 0.121, 0.136, 0.442, 0x744c35)
      tube([u + 0.509 * d, y + 0.212, w - 0.473], [u + 0.584 * d, y + 1.12, w - 0.572], 0.018, 0x484443)
    }
    if (!openBins.includes(i)) {
      box(u, y + 1.233, w, 1.369, 0.057, 1.141, 0x343c37)
      box(u, y + 1.269, w, 1.376, 0.021, 1.153, 0x585d56)
      rect(cement, u - 0.682, u + 0.682, w - 0.562, w + 0.56, y + 1.281, 0x776e62)
    }
  }
  const rear = H0(20.53, 50.23)
  for (const u of [17.28, 20.54, 23.81]) box(u, rear + 0.607, 50.284, 0.066, 1.728, 0.071, 0x4f493d)
  for (const a of [0.183, 1.329]) box(20.54, rear + a, 50.284, 6.53, 0.06, 0.057, iron)
  for (let i = 0; i < 73; i++)
    box(17.29 + 0.09 * i, rear + 0.748, 50.292, 0.09, 1.26, 0.033, i % 2 ? 0x5a6d68 : 0x475451)

  // Weathered granite and scree on the verge beside the tiled base.
  for (const [u, w, r] of [
    [37, 26.3, 0.923],
    [37.62, 26.6, 0.486],
    [-3.34, 38.09, 0.867],
    [-4.79, 38.56, 0.505],
    [-1.973, 38.0, 0.282],
    [36.11, 25.88, 0.265],
    [35.22, 25.89, 0.181],
    [35.76, 26.46, 0.204],
  ]) {
    const y = H0(u, w) + 0.048
    const pt = (j, s, t) =>
      local(u + s * r * Math.cos(j * 0.7854), y + r * t, w + s * r * 0.751 * Math.sin(j * 0.7854))
    for (let j = 0; j < 8; j++) {
      const ptEdge = (k) =>
        pt(k, 0.685 + 0.156 * Math.sin(k * 2.35619), 0.57 + 0.102 * Math.cos(k * 0.785398))
      const a = ptEdge(j),
        b = ptEdge(j + 1)
      moss.face([pt(j, 1, -0.13), pt(j + 1, 1, -0.13), b, a], 0xe8c7b1, [0, 0, 0.33, 0, 0.33, 0.27, 0, 0.27])
      rectTriangle(a, b, pt(j, 0, 0.796))
    }
  }
  function rectTriangle(a, b, c) {
    cement.face([a, b, c], 0x9c8b7c, [0, 0, 0.46, 0, 0.28, 0.3], [0, 1, 2])
  }
  // Paired timber utility poles and low catenaries along the court.
  for (const [u, w] of [
    [0.83, 5.13],
    [24.87, 41.7],
    [-5.22, 41.19],
  ]) {
    const y = H0(u, w) + (u < 0 ? 0.865 : 0)
    tube([u, y - 1.23, w], [u + 0.068, y + 6.464, w], 0.114, 0x5d5040)
    tube([u - 0.96, y - 1.43, w + 0.58], [u + 0.026, y + 5.713, w], 0.092, 0x746553)
    for (const dy of [5.762, 6.182]) box(u, y + dy, w, 0.097, 0.076, 0.77, iron)
    for (const d of [-0.317, 0.233]) {
      if (u === 24.87) continue
      let p = local(u, y + 6.207, w + d)
      if (u < 0) {
        let link = p
        for (let i = 1; i <= 17; i++) {
          const t = i / 17
          const other = local(
            u + (24.87 - u) * t,
            y + 6.207 + (H0(24.87, 41.7) - y) * t - 0.96 * Math.sin(Math.PI * t),
            w + d + 0.51 * t,
          )
          cable(link, other, 0x443f3b)
          link = other
        }
      }
      for (let j = 1; j <= 17; j++) {
        const t = j / 17
        const a = local(u - 34 * t, y + 6.207 - 1.334 * Math.sin(t * Math.PI), w + d + 3.6 * t)
        cable(p, a, 0x393731)
        p = a
      }
    }
  }
  // Winter silhouettes use the same branch junctions as the summer crowns.
  // Thin twigs avoid the solid outline of a snow-tinted leafy billboard.
  for (let i = 0; i < 2; i++) {
    let before = local(34.74, 40.84 - i * 0.21, -1.03)
    for (let j = 1; j <= 24; j++) {
      const t = j / 24
      const tip = local(
        34.74 - t * 41,
        40.84 - i * 0.21 - 4.1 * t - 1.64 * Math.sin(t * Math.PI),
        -1.03 + 28.79 * t,
      )
      cable(before, tip, 0x464447)
      before = tip
    }
  }
  const branches = [],
    twigs = []
  // Main limbs are fixed in the same local frame as the path and shop.
  // Use a separate seed for the finer shoots so the rest of the yard stays put.
  let twigSeed = 442
  const twigRand = () => (twigSeed = (Math.imul(twigSeed, 1664525) + 1013904223) >>> 0) / 4294967296
  function shoots(a, b, strength) {
    const v = b.clone().sub(a)
    for (let j = 0; j < 3; j++) {
      const angle = j * 2.39 + twigRand() * 1.4
      const length = strength * (0.38 + twigRand() * 0.68)
      const base = a.clone().lerp(b, 0.19 + j * 0.258)
      const end = base.clone().addScaledVector(v, 0.21 + twigRand() * 0.31)
      end.x += Math.cos(angle) * length
      end.y += length * (0.5 + twigRand() * 0.73)
      end.z += Math.sin(angle) * length
      const joint = base.clone().lerp(end, 0.62)
      joint.y -= length * 0.138
      twigs.push(...base, ...joint, ...joint, ...end)
      const sprig = joint.clone().lerp(end, 0.76)
      sprig.x += length * 0.39 * Math.cos(angle + 1.76)
      sprig.z += length * 0.39 * Math.sin(angle + 1.76)
      twigs.push(...joint, ...sprig)
    }
  }
  const forward = [
    [29.28, H0(29.28, 19.276) - 0.07, 19.276],
    [29.31, 27.36, 19.27],
    [29.3, 28.34, 19.22],
    [29.14, 29.065, 18.92],
    [29.09, 29.601, 18.43],
    [29.24, 30.135, 17.92],
    [29.07, 30.369, 17.38],
    [28.86, 30.489, 16.79],
    [28.8, 30.871, 16.11],
    [28.61, 31.138, 15.66],
  ].map((p) => local(...p))
  for (let i = 1; i < forward.length; i++) {
    const a = forward[i - 1],
      b = forward[i]
    rod(a, b, 0.036 * Math.pow(0.742, i - 1), 0x302822)
    shoots(a, b, 0.195)
    if (i < 3) continue
    const tip = b
      .clone()
      .add(new T.Vector3(-0.19 + 0.16 * twigRand(), 0.21 + 0.39 * twigRand(), i % 2 ? -0.22 : 0.33))
    branches.push(...b, ...tip)
    shoots(b, tip, 0.14)
  }
  // Three leaders on the multi-stem tree below the window. The joints
  // are fitted to the winter silhouette, including the high fork which
  // sweeps diagonally up past the wire. All lengths are in world metres.
  const leaders = [
    [
      forward[2],
      [29.04, 28.92, 19.05],
      [28.93, 29.96, 18.58],
      [28.76, 30.37, 18.39],
      [28.72, 30.59, 18.14],
      [28.67, 30.89, 17.62],
      [28.64, 31.12, 17.31],
      [28.57, 31.6, 17.06],
      [28.48, 32.1, 16.7],
      [28.51, 32.59, 16.5],
      [28.54, 33.02, 16.26],
    ],
    [
      forward[2],
      [28.98, 28.97, 19.3],
      [28.84, 29.88, 19.1],
      [28.67, 30.6, 18.97],
      [28.77, 31.06, 18.96],
      [28.8, 31.51, 18.84],
      [28.81, 31.88, 18.63],
      [28.71, 32.39, 18.49],
      [28.57, 32.92, 18.21],
    ],
    [
      forward[3],
      [28.86, 29.32, 18.87],
      [28.78, 29.74, 18.22],
      [28.96, 29.95, 17.54],
      [28.97, 30.21, 17.29],
      [29.11, 30.51, 17.05],
      [29.03, 30.85, 16.62],
      [28.98, 31.08, 16.28],
    ],
  ].map(([root, ...path]) => [root, ...path.map((p) => local(...p))])
  for (const path of leaders) {
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j],
        taper = 1 - j / path.length
      rod(a, b, 0.0031 + 0.016 * taper * taper, 0x292622)
      if (j < 2) continue
      shoots(a, b, 0.082 + 0.114 * taper)
      const joint = b
        .clone()
        .add(
          new T.Vector3(
            0.099 * twigRand(),
            0.091 + 0.11 * twigRand(),
            (j % 2 ? 1 : -1) * (0.106 + 0.126 * twigRand()),
          ),
        )
      branches.push(...b, ...joint)
      shoots(b, joint, 0.093)
    }
  }
  function tree([u, w, h], index) {
    const y = H0(u, w)
    const [x, z] = shopPoint(u, w)
    const origin = local(u, y - 0.135, w)
    const forks = index === 1 ? 4 : index === 0 ? 1 : 3
    const direction = new T.Vector3()
    const crowns = []
    function fork(pos, len, a, angle, r, depth) {
      direction.set(Math.cos(a) * Math.sin(angle), Math.cos(angle), Math.sin(a) * Math.sin(angle))
      const tip = pos.clone().addScaledVector(direction, len)
      // Attach the summer foliage to individual upper branches. The
      // shrub tiles only contain leaves, so the trunk stays continuous.
      if (depth === 2 && tip.y > y + h * (index === 0 ? 0.53 : 0.334)) {
        const size = Math.min(h * 0.289, h * 0.087 + len * 1.61)
        const crownY = tip.y - size * 0.368
        const overBank = index === 1 || index === 5
        crowns.push([tip.x, overBank ? Math.max(crownY, channelTop(u) + 0.23) : crownY, tip.z, size, 0.368])
      }
      if (depth > 2 || r > 0.015) {
        const bend = pos.clone().lerp(tip, 0.38 + random() * 0.19)
        bend.x += len * (random() - 0.5) * 0.167
        bend.z += len * (random() - 0.5) * 0.14
        rod(pos, bend, r, depth === 5 ? 0x4e493f : 0x433a32)
        rod(bend, tip, r * 0.78, depth === 5 ? 0x575048 : 0x3a352d)
        if (depth > 3) fork(bend, len * 0.51, a + 2.5, angle + 0.47, r * 0.301, depth - 2)
      } else {
        const meet = pos.clone().lerp(tip, 0.61)
        meet.x += len * (random() - 0.5) * 0.16
        meet.z += len * (random() - 0.5) * 0.18
        branches.push(...pos, ...meet, ...meet, ...tip)
        if ((index === 1 || index === 0 || index === 2 || index === 4) && len > 0.183)
          shoots(pos, tip, Math.min(0.245, len * 0.46))
        if (!depth) {
          const end = tip.clone().sub(pos).multiplyScalar(0.397).add(tip)
          end.x += 0.161 * (random() - 0.5)
          end.z += 0.16 * (random() - 0.5)
          branches.push(...tip, ...end)
        }
      }
      if (depth === 0 && index < 4) {
        // Extend the narrow tips beyond the heavier scaffold. Fine shoots
        // curve towards the light near the terminal buds.
        const v = tip.clone().sub(pos)
        let origin = tip
        const sway = (twigRand() < 0.5 ? 1 : -1) * 0.135
        const growth = v.clone().multiplyScalar(0.19 + twigRand() * 0.19)
        growth.x += sway * Math.sin(a)
        growth.z += sway * Math.cos(a)
        growth.y += 0.091 * twigRand()
        for (let step = 0; step < 3; step++) {
          const end = origin.clone().addScaledVector(growth, 1 - step * 0.18)
          end.x += (twigRand() - 0.5) * 0.046
          end.z += (twigRand() - 0.5) * 0.042
          twigs.push(...origin, ...end)
          origin = end
          growth.y += 0.011
        }
      }
      if (depth <= 0) return
      fork(
        tip,
        len * (0.621 + 0.242 * random()),
        a + (random() - 0.5) * 1.38,
        angle * 0.937 + 0.333 * (random() - 0.42),
        r * 0.698,
        depth - 1,
      )
      fork(
        tip,
        len * (0.536 + 0.331 * random()),
        a + 1.97 + 0.93 * random(),
        angle + 0.228 + random() * 0.432,
        r * 0.537,
        depth - 1,
      )
      if (depth < 4 || depth === 5)
        fork(
          tip,
          len * (0.43 + 0.277 * random()),
          a - 1.88 - random(),
          angle + 0.135 + 0.38 * random(),
          r * 0.434,
          depth - 1,
        )
    }
    if (index === 0) {
      let p = origin
      for (let j = 1; j < 14; j++) {
        const scale = 0.06 - 0.0027 * j
        const q = local(
          u - 0.048 * Math.sin(0.7 * j) + 0.019 * j,
          y + j * 0.136,
          w - 0.019 * j + 0.072 * Math.sin(j * 0.51),
        )
        rod(p, q, scale, [0x524939, 0x685f52, 0x4f493f, 0x5b5143, 0x948978][j % 5])
        const t = p.clone().lerp(q, 0.26)
        rod(t, t.clone().lerp(q, 0.16), scale + 0.004, 0x352b23)
        if (j === 5 || j === 9) fork(q, 0.618, j * 0.62, 0.428, scale * 0.61, 4)
        p = q
      }
      fork(p, 0.885, -0.83, 0.213, 0.031, 5)
      fork(p, 0.576, 1.41, 0.724, 0.024, 5)
      for (let j = 0; j < 17; j++) {
        const a = j * 2.4
        fork(
          local(u + 0.22 * Math.cos(a), y + 0.037, w + 0.26 * Math.sin(a)),
          0.156 + 0.17 * random(),
          a,
          0.176 + random() * 0.69,
          0.008,
          2,
        )
      }
    } else
      for (let j = 0; j < forks; j++)
        fork(
          origin,
          h * (0.234 + 0.108 * random()),
          j * 2.38 + 0.64,
          0.025 + j * 0.068,
          h * (index === 1 ? 0.0067 : j ? 0.0042 : 0.008),
          5,
        )
    if (index === 1) {
      for (const p of [...forward.slice(4), ...leaders.flatMap((path) => path.slice(4))])
        crowns.push([p.x, p.y - 0.16, p.z, 0.47, 0.34])
    }
    if (index === 0) {
      for (const [du, dw, t] of [
        [0.27, 0.36, 1.42],
        [-0.16, -0.27, 1.77],
        [0.34, -0.39, 2.16],
        [-0.48, 0.4, 2.08],
      ]) {
        const p = local(u + du, y + t, w + dw)
        crowns.push([p.x, p.y, p.z, 0.83])
      }
    }
    plants.trees.push([x, z, h, index % 4, 0, crowns])
  }
  yardTree.forEach(tree)
  for (const [u, w, h] of [
    [12, 51.56, 13.4],
    [26.7, 47.77, 10.76],
    [10.23, 43.58, 15.13],
    [-34.7, 38.51, 5.87],
    [-13.44, 12.61, 9.7],
    [31.6, 48.4, 12.2],
  ]) {
    const [x, z] = shopPoint(u, w)
    plants.trees.push(wholeTree(x, z, h, -2, 2.784))
  }
  for (const [l, r, a, b] of [
    [20.67, 33.6, 18.92, 19.87],
    [29.86, 33.29, 17.56, 19.13],
    [26.46, 27.51, 1.66, 12.18],
    [17.95, 19.58, 1.18, 3.24],
    [0.43, 3.33, 17.33, 26.83],
    [7.22, 12.25, 42.51, 51.27],
    [24.27, 33.5, 43.96, 49.65],
    [28.7, 30.11, 18.58, 19.04],
    [21.4, 31.92, 22.1, 22.38],
  ]) {
    for (let j = 0; j < 171; j++) {
      const u = l + (r - l) * random(),
        w = a + (b - a) * random()
      const p = local(u, H0(u, w), w)
      plants.meadow.push(p.x, p.y - 0.037, p.z, 0.083 + random() * 0.328)
      if (j % 5 === 0)
        branches.push(...p, p.x + random() * 0.19 - 0.097, p.y + 0.47 * random(), p.z + random() * 0.137)
    }
  }
  // Light stems and exposed seed heads by the bank and granite.
  for (const [a, b, d, r, n] of [
    [-13, 40.46, 12.86, 1.613, 337],
    [-2.86, 38.377, 1.59, 0.87, 132],
    [-5, 28.69, 5.9, 0.525, 198],
    [26.45, 22.24, 5.59, 0.15, 217],
    [32.46, 21.07, 0.165, 0.99, 51],
    [26.14, 13.43, 0.52, 0.543, 82],
  ]) {
    for (let j = 0; j < n; j++) {
      const u = a + d * (2 * random() - 1),
        w = b + r * (2 * random() - 1)
      const y = H0(u, w) + 0.011,
        h = 0.089 + 0.37 * random() ** 2
      const start = local(u, y, w)
      const bend = local(u + 0.18 * (random() - 0.5), y + h * 0.74, w + 0.214 * (random() - 0.5))
      const end = local(u + 0.267 * (random() - 0.5), y + h, w + 0.272 * (random() - 0.5))
      branches.push(...start, ...bend, ...bend, ...end)
    }
  }
  // The higher coat of gravel and the raised terrace obscure grass planted
  // at terrain height. Root the tufts on the finished surface by the wall.
  for (let j = 0; j < 289; j++) {
    const u = 20.68 + 12.43 * random()
    const w = 19.874 - random() ** 1.8 * (0.59 + 0.25 * Math.sin(1.284 * u))
    const p = local(u, H0(u, w) + 0.041, w)
    plants.meadow.push(p.x, p.y, p.z, 0.058 + random() ** 2 * 0.334)
  }
  const tips = new T.BufferGeometry()
  tips.setAttribute('position', new T.Float32BufferAttribute(twigs, 3))
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(branches, 3))
  scene.add(
    fadeTwigs(new T.LineSegments(tips, new T.LineBasicMaterial({ color: 0x332d28, transparent: true, opacity: 0.356, depthWrite: false }))),
    fadeTwigs(new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0x423933, transparent: true, opacity: 0.699 }))),
  )
  // Pitted faces, shaded joints and separate top materials so the snow
  // stays on the coping and parking surface.
  const wall = moss.finish(scene, assets.concrete_moss, {}, true)
  wall.material.bumpMap = assets.concrete_wall_004
  wall.material.bumpScale = 0.092
  wall.material.onBeforeCompile = (s) => {
    s.uniforms.chip = { value: assets.rocky_gravel }
    s.fragmentShader =
      `uniform sampler2D chip;
    float pore(vec2 p){
      vec2 s=fract(p*.1031);
      s+=dot(s,s.yx+33.33);
      return fract((s.x+s.y)*s.x);
    }
    float crust(vec2 p){
      vec2 v=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(pore(v),pore(v+vec2(1.,0.)),f.x),mix(pore(v+vec2(0.,1.)),pore(v+1.),f.x),f.y);
    }
    ` +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
     vec3 growth=texture2D(map,vMapUv).rgb;
     float pit=texture2D(bumpMap,vMapUv*1.41).g;
     float shade=clamp(.034+.61*pit+.21*growth.r+.82*texture2D(chip,vMapUv*vec2(1.9,1.13)).r,0.,1.);
     float bloom=texture2D(chip,vMapUv*vec2(.48,.298)).r;
     shade*=clamp(.08+3.86*bloom,.53,1.91);
     float dirt=smoothstep(.17,.68,growth.g-growth.b+pit*.21);
     vec3 cement=mix(vec3(.166,.15,.112),vec3(.105,.126,.082),dirt);
     vec2 q=vMapUv*vec2(6.4,4.35);
     float patchiness=.56*crust(q)+.26*crust(q*2.76)+.18*crust(q*5.43)+.31*(pit-.27);
     float colony=smoothstep(.538,.643,patchiness);
     float rind=smoothstep(.614,.701,patchiness+.163*(crust(q*7.)-.55));
     cement=mix(cement,mix(vec3(.044,.048,.018),vec3(.012,.019,.009),rind),colony);
     cement=mix(cement,vec3(.319,.264,.168),.84*smoothstep(.68,.77,crust(q*1.55+2.32)*.6+pit*.41+.18*crust(q*8.6))*colony);
     float stain=smoothstep(.456,.632,texture2D(map,vMapUv*vec2(3.4,.65)).g+.57*texture2D(chip,vMapUv*vec2(1.23,.464)).g-.21*vMapUv.y);
     diffuseColor.rgb*=shade*cement*(.82+.42*smoothstep(.025,.91,vMapUv.y))*(1.-.75*stain)*(.54+1.14*texture2D(bumpMap,vMapUv*vec2(5.21,3.742)).r);
   `,
      )
  }
  const container = binMetal.finish(
    scene,
    surface(512, 512, (g, w, h) => {
      g.fillStyle = '#c2cbc8'
      g.fillRect(0, 0, w, h)
      g.globalCompositeOperation = 'multiply'
      g.globalAlpha = 0.59
      g.drawImage(assets.concrete_wall_004.image, 0, 0, w, h)
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 0.38
      for (let j = 0; j < 3626; j++) {
        const v = 2 * Math.PI * random(),
          r = random() ** 2
        g.fillStyle = j % 2 ? '#7b3722' : '#b35d33'
        g.fillRect(
          205 + r * 245 * Math.cos(v) + random() * 98,
          481 - r * 355 * Math.sin(v),
          1 + random() * 12,
          random() * 17,
        )
      }
    }),
    {},
    true,
  )
  container.material.emissive.setHex(0x0c0a08)
  const top = cement.finish(scene, assets.concrete_wall_004, {}, true)
  const base = lot.finish(scene, assets.gravel_road, {
    polygonOffset: true,
    polygonOffsetUnits: -1,
    polygonOffsetFactor: -1,
  })
  top.userData.ground = base.userData.ground = true
  // The horizontal concrete and the drivable surface compile different snow shaders.
  base.material.defines = { COURT_GROUND: 1 }
  for (const mesh of [top, base]) {
    mesh.material.onBeforeCompile = (shader) => {
      shader.uniforms.weather = season
      shader.uniforms.stone = { value: assets.rocky_gravel }
      shader.vertexShader =
        'varying vec2 yard;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       vec2 delta=position.xz-vec2(1184.7,60.9);
       yard=vec2(dot(delta,vec2(.93356,.35843)),dot(delta,vec2(-.35843,.93356)));
     `,
        )
      shader.fragmentShader =
        'varying vec2 yard; uniform vec3 weather;uniform sampler2D stone;\n' +
        shader.fragmentShader.replace('#include <map_fragment>', '').replace(
          '#include <color_fragment>',
          `
       #include <color_fragment>
       vec2 p=yard;
       float sand=texture2D(map,vMapUv).g;
       float grit=texture2D(stone,p*.82).r;
       float chips=texture2D(stone,p*.151).g;
       float fine=texture2D(map,p*.61).r;
       float dirt=texture2D(stone,p*.26+vec2(.4,.12)).g;
       // Twin tracks sweep across the parking bay and turn down the lane.
       float lane=abs(p.y-6.6-.047*p.x);
       if(p.x>16.68 && p.y<21.)lane=p.y<14.3?abs(length(p-vec2(16.68,14.3))-7.02):abs(p.x-23.7);
       if(p.y<8.4) lane=min(lane,abs(p.x-23.7));
       if(p.y>24.)lane=abs(p.x-18.6-.088*(p.y-32.));
       float track=(1.-smoothstep(.055,.31,abs(lane-.748+.247*(chips-.31))))*(1.-smoothstep(44.,48.,p.y));
       float scuff=(1.-smoothstep(1.3,2.55,lane))*.04;
       float crust=fine*.18+grit*.435+chips*.274+dirt*.19;
       float drift=texture2D(stone,p*vec2(.061,.087)).b;
       float driven=smoothstep(23.,30.,p.y)*(1.-smoothstep(39.,45.,p.y));
       float snow=smoothstep(.202,.389,crust+.365*(drift-.145)-track*(.064+.103*grit)-scuff-.044*driven);
       float rim=max(smoothstep(23.,26.,p.x)*smoothstep(26.,32.,p.y),smoothstep(42.,45.,p.y));
       snow=mix(snow,.918,rim*.662);
       float bed=distance(p,vec2(26.19,13.414))-.73*(grit-.37);
       snow*=.14+.86*smoothstep(.194,.637,bed);
       float wear=clamp(.705+sand*.42+grit*.29,.65,1.17);
       #ifdef COURT_GROUND
         // Use world coordinates across the clipped quads. The worn centre
         // of the turn is a finer mix than the loose stones at the edges.
         float outcrop=texture2D(stone,p.yx*.035+vec2(.13,.064)).g-.264;
         vec2 patchUV=mat2(.081,-.061,.061,.081)*p;
         float coarse=texture2D(stone,patchUV).r-.411;
         float blotch=outcrop*.75+.49*coarse+.572*(drift-.411);
         float marks=track*(.53+.4*smoothstep(-.094,.08,blotch));
         float wheelPath=1.-smoothstep(1.13,2.55,lane+blotch);
         float surfaceMix=smoothstep(-.104,.054,blotch-.075+.234*wheelPath);
         float roughness=clamp(1.+.84*(grit-.411)+.82*(chips-.264)+1.08*blotch,.43,1.59);
         vec3 loose=vec3(.247,.208,.166)*roughness*clamp(1.+(fine-.474)*3.5,.65,1.23);
         vec3 pressed=vec3(.197,.179,.156)*clamp(.94+coarse*.824,.46,1.43);
         vec3 ground=mix(loose,pressed,surfaceMix*.92)*(1.-.288*marks+.128*wheelPath);
         float scrape=smoothstep(.178,.239,blotch+.62*(sand-.346)+.37*(grit-.411));
         ground=mix(ground,vec3(.137,.104,.074)*roughness,.654*scrape);
         float grassEdge=abs(p.y-19.858)-.46-.217*sin(1.284*p.x);
         float lip=(1.-smoothstep(.04,.6,grassEdge+blotch*3.))*smoothstep(20.,20.67,p.x);
         lip=max(lip,smoothstep(26.17,29.5,p.x)*smoothstep(16.3,18.43,p.y+blotch*2.)*(1.-smoothstep(20.,21.,p.y)));
         float trunk=1.-smoothstep(.48,1.48,bed+blotch*2.1);
         float mound=1.-smoothstep(.43,1.03,length((p-vec2(14.2,19.45))/vec2(4.03,2.61))+blotch*1.3);
         float verge=max(max(trunk,lip),mound);
         if(p.x>18. && p.y<9.8){
           float gritEdge=.32*(fine-.37)+.45*(grit-.39)+.53*blotch;
           float run=abs(p.x-23.75);
           float path=abs(p.y-.09)-.54;
           float width=1.64+.52*smoothstep(-5.,1.4,p.y);
           float rim=min(run-width,path+.72*smoothstep(21.,22.5,p.x));
           rim=min(rim,2.95-p.y);
           if (p.x>24.4)rim=p.x-25.65;
           rim+=gritEdge;
           float taper=1.-smoothstep(4.4,9.8,p.y);
           float erosion=smoothstep(-.47,.2,rim)*taper;
           float wearLine=p.y+3.8+2.54*blotch+.96*gritEdge-.72*run+1.67*track;
           if(p.y<-.95 && wearLine<0.)discard;
           if(p.y<3.16 && rim>.15)discard;
           verge=max(verge,erosion);
           ground*=.91+.13*smoothstep(-.21,.16,blotch+gritEdge);
         }
         vec3 growth=mix(vec3(.071,.082,.028),vec3(.146,.163,.048),smoothstep(-.049,.081,blotch));
         growth=mix(growth,vec3(.175,.109,.044),weather.y*.779);
         diffuseColor.rgb=mix(ground,growth*roughness,verge*.86);
         // Tyres press the stones into the lanes and throw the loose ones to the sides.
         stony=mix(.56,.2,max(wheelPath,.7*surfaceMix))*(1.-.85*verge)*(1.-.7*weather.z);
       #else
         float aggregate=texture2D(stone,p*.36).g;
         diffuseColor.rgb*=wear*(.26+1.48*sand)*(.635+grit*.79)*clamp(.36+aggregate*1.91,.55,1.31);
         float lip=min(p.y-${front},${back}-p.y);
         diffuseColor.rgb*=.67+.33*smoothstep(.01,.23,lip+.114*grit);
       #endif
       diffuseColor.rgb=mix(vec3(.082,.057,.027)*(.5+grit),diffuseColor.rgb,smoothstep(.18,.85,bed));
       diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.198,.187,.168),vec3(.86,.915,.974),snow)*wear,weather.z*.986);
       float edge=abs(p.y-20.3);
       float occlusion=smoothstep(.91,1.29,abs(p.x-19.28))*(1.-smoothstep(.32,.93,edge))*
         smoothstep(13.,14.,p.x)*step(p.y,${front});
       // The full-width cover now has a back face on the upper drive.
       float rear=abs(p.y-${back});
       occlusion+=smoothstep(${start - 0.28},${start},p.x)*(1.-smoothstep(${end},${end + 0.28},p.x))*
         (1.-smoothstep(.02,.24,rear))*.44*step(${back},p.y);
       float pillars=abs(mod(p.x-2.26+1.38,2.76)-1.38);
       occlusion+=step(1.6,p.x)*step(p.x,14.1)*(1.-smoothstep(.28,.82,length(vec2(pillars,p.y-4.375))));
       float binShade=smoothstep(16.43,18.04,p.x)*(1.-smoothstep(23.38,24.51,p.x));
       occlusion+=binShade*(1.-smoothstep(.29,1.475,abs(p.y-49.57)));
       occlusion+=1.-smoothstep(.01,1.05,bed);
       diffuseColor.rgb*=1.-.58*min(1.,occlusion);`,
        )
      if (mesh !== base) return
      courtWinter(shader, season, assets, 'float edge=abs(p.y-20.3);')
      looseGround(shader, assets, 'weather.z')
    }
  }
}
