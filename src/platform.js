import * as T from 'three'
import {
  serviceWagons,
  shunter,
  yardTowers,
  express,
  islandTrain,
  wirePosts,
  platformApron,
  apronHeight,
  stationSurface,
  accessRamp,
  blueW,
  blueTurn,
  cabStart,
  carLength,
  cars,
  bearing,
  board,
  datum,
  deck,
  flights,
  island,
  lower,
  railPoint,
  seats,
  stationBins,
} from './stationPlan.js'
import { snowBanks } from './snowBanks.js'
import { rollingStock } from './rollingStock.js'
import { looseGround } from './grit.js'

export function platform(ctx) {
  const { frame, apron, rod, cable, plants, H } = ctx
  const updateTrain = rollingStock(ctx)
  ballastShadows(ctx)
  const drifts = []
  for (const [from, to] of [
    [4.66, 14.2],
    [19.42, 56.71],
  ]) {
    for (let u = from; u < to; u += 1.93)
      drifts.push([
        ...railPoint(u, -2.65),
        1.69,
        0.67 + 0.12 * Math.sin(u),
        bearing,
        0.35 + 0.086 * Math.cos(u * 0.8),
      ])
  }
  snowBanks(ctx, drifts)
  function at(u, w, rot = 0) {
    const [x, z] = railPoint(u, w)
    return frame(x, datum, z, bearing + rot)
  }
  const platformFrame = at(0, 0)
  const { box, local } = platformFrame
  const green = 0xe0ded1,
    iron = 0x4e4b42,
    stone = 0x8b8271,
    white = 0xc5bfad
  const line = (a, b, r = 0.033, colour = green) => rod(local(...a), local(...b), r, colour)
  function slab(u0, w0, u1, w1, h, col) {
    const p = [
      [u0, w0],
      [u0, w1],
      [u1, w1],
      [u1, w0],
    ]
    apron.face(
      p.map(([u, w]) => local(u, h, w)),
      col,
      p.flatMap(([u, w]) => [u / 4, w / 4]),
    )
  }
  // The island is concrete. The two passenger decks share the gravel and
  // asphalt textures of the approach, with worn paint at the track edge.
  const surfacing = new ctx.Batch()
  for (const [a, b, l, r, h] of [
    [4.33, 57.43, -2.52, 1.9, deck],
    [61.29, 175.63, -2.06, 1.85, lower],
    [-19.2, 18.66, 5.7, 7.63, island],
  ]) {
    const len = b - a,
      mid = (b + a) / 2
    box(mid, h - 0.141, (l + r) / 2, len, 0.268, r - l, stone)
    if (h === island) slab(a, l, b, r, h, 0xd9cebb)
    else platformTop(surfacing, local, [[a, l], [a, r], [b, r], [b, l]], () => h, r)
    if (h === lower) box(mid, 0.146, 0, len, 0.299, 3.43, 0x827663)
    else {
      for (let u = a + 0.65; u < b; u += 4.12) {
        box(u, (h - 0.21) / 2, (r + l) / 2, 0.367, h - 0.1, r - l - 0.58, 0x757164)
        box(u, h - 0.28, (r + l) / 2, 0.487, 0.159, r - l - 0.216, stone)
      }
      box(mid, h - 0.398, (l + r) / 2, len, 0.298, r - l - 0.98, 0x635e54)
    }
    for (const edge of h === lower ? [r] : [l, r]) {
      box(mid, h - 0.048, edge, len, 0.105, 0.092, white)
      if (h === island) box(mid, h + 0.007, edge === l ? l + 0.123 : r - 0.123, len, 0.014, 0.154, white)
    }
    if (h === deck) {
      for (let u = a; u < b; u += 4.12) {
        const width = Math.min(4.12, b - u)
        box(u + width / 2, deck - 0.39, l + 0.062, width - 0.02, 0.52, 0.133, 0xbdbdb2)
        box(u + width / 2, deck - 0.106, l - 0.012, width - 0.02, 0.184, 0.074, 0xd7d6ca)
      }
    }
    if (h === island) box(mid, h + 0.009, l + 0.425, len, 0.016, 0.079, 0xe3dccc)
    if (h === island)
      for (let u = a + .6; u < b; u += 2) box(u, h + .004, (l + r) / 2, .012, .008, r - l, 0x726e61)
  }
  line([-19.2, 0.395, 5.65], [18.66, 0.395, 5.65], 0.055, 0x2d6289)
  // Platform-edge watering pipe and numbered distance marker facing the crossing.
  for (const u of [-9.6, -17.9]) {
    line([u, 0.14, 0.86], [u, 1.16, 0.86], 0.061, 0x315d8b)
    line([u, 1.16, 0.86], [u, 1.16, 1.25], 0.051, 0x315d8b)
    box(u, 0.918, 0.86, 0.275, 0.413, 0.243, 0x335f90)
    line([u, 0.252, 0.86], [u + 1.16, 0.209, 0.115], 0.032, 0x36648e)
  }
  const { base, left, right } = accessRamp
  const lip = base.u - base.length
  // The ramp is slightly wider than the edge of the low platform.
  slab(base.u, left, base.u + accessRamp.landing, -2.06, lower, 0xd9cebb)
  box(
    base.u + accessRamp.landing / 2,
    lower / 2 - 0.006,
    (left - 2.06) / 2,
    accessRamp.landing,
    lower,
    -2.06 - left,
    stone,
  )
  const r0 = local(base.u, base.lo, left),
    r1 = local(lip, base.hi, left),
    r2 = local(lip, base.hi, right),
    r3 = local(base.u, base.lo, right)
  apron.face([r0, r1, r2, r3], 0xa39a8b, [0, 0, 1, 0, 1, 0.39, 0, 0.39])
  ctx.solid.face([local(lip, 0, left), local(base.u, 0, left), r0, r1], 0xbcbbaa)
  ctx.solid.face([local(base.u, 0, right), local(lip, 0, right), r2, r3], 0xbcbbaa)
  for (const w of [left, right, 1.45]) {
    for (let i of [0, 1]) {
      const u = i ? lip : base.u,
        y = i ? deck : lower
      line([u, y - 0.044, w], [u, y + 0.942, w], 0.035)
      line([u, y + 0.26, w], [u, y + 0.31, w], 0.037, 0x962d2c)
    }
    line([base.u, lower + 0.94, w], [lip, deck + 0.94, w], 0.041)
    if (w === left) line([base.u, lower + 0.48, w], [lip, deck + 0.48, w], 0.024)
    line([base.u, lower + 0.031, w], [lip, deck + 0.031, w], 0.037)
  }
  for (const a of flights) {
    const f = at(a.u, a.w, a.dir),
      len = a.length / a.n
    for (let j = 0; j < a.n; j++) {
      const top = a.lo + ((a.hi - a.lo) * (j + 1)) / a.n
      f.box(len * (j + 0.5), top / 2 - 0.003, 0, len, top - 0.006, a.width, 0x9d9588)
      const pts = [
        [j * len, -a.width / 2],
        [j * len, a.width / 2],
        [(j + 1) * len, a.width / 2],
        [(j + 1) * len, -a.width / 2],
      ]
      apron.face(
        pts.map(([u, w]) => f.local(u, top, w)),
        0xe4dac8,
        pts.flatMap(([u, w]) => [u / 2, w / 2]),
      )
      f.box(j * len + 0.022, top - 0.027, 0, 0.064, 0.046, a.width + 0.009, 0xc2b8a4)
    }
    if (a.n === 3 || a === base) continue
    for (const side of a.u === 0 ? [-1] : [-1, 1]) {
      const z = (a.width / 2 - 0.04) * side
      for (let t of [0.04, 0.5, 0.96]) {
        f.box(a.length * t, a.lo + t * (a.hi - a.lo) + 0.46, z, 0.059, 1.17, 0.061, green)
      }
      for (const y of [0.45, 1.02]) rod(f.local(0, a.lo + y, z), f.local(a.length, a.hi + y, z), 0.036, green)
    }
  }
  // The continuous track runs through the gaps between the boards.
  for (const [a, b] of [
    [1.45, 2.928],
    [3.086, 4.405],
    [4.579, 4.84],
  ]) {
    const n = Math.ceil((b - a) / 0.207)
    for (let i = 0; i < n; i++) {
      const w = a + ((b - a) * (i + 0.5)) / n
      box(-1.81, board - 0.061, w, 2.18, 0.122, (b - a) / n - 0.009, [0x997d5c, 0x92795d, 0xa68b66][i % 3])
      for (const k of [-0.94, 0.94]) box(-1.81 + k, board, w, 0.03, 0.009, 0.03, 0x41392f)
    }
  }
  platformTop(surfacing, local, [...platformApron].reverse(), apronHeight, 1.85)
  for (let j = 1; j < platformApron.length; j++) {
    const [u, w] = platformApron[j - 1], [v, z] = platformApron[j]
    ctx.solid.face([local(u, -.09, w), local(u, apronHeight(w), w),
      local(v, apronHeight(z), z), local(v, -.09, z)], stone)
  }
  approachSurface(ctx, local, surfacing)
  box(-1.81, 0.158, 1.4, 2.24, 0.306, 0.153, 0xa99f8b)
  for (const [lo, hi] of [
    [4.38, 15.17],
    [18.23, 57.36],
  ]) {
    for (let u = lo; u < hi; u += 2.32) {
      line([u, deck - 0.11, -2.469], [u, deck + 1.01, -2.469], 0.031)
      line([u, deck + 0.177, -2.469], [u, deck + 0.246, -2.469], 0.033, 0xa63c32)
    }
    for (const y of [0.451, 1.009]) line([lo, deck + y, -2.47], [hi, deck + y, -2.47])
  }
  // Roof outline 721857925 is a waiting shelter, open to the platform. In August 2021 it had white
  // sheets on white posts below a low barrel roof, and the roof was white in September 2016 too.
  {
    const sheet = 0xfdfcf7, post = 0xf1efe7, ribs = 10
    const arch = (k, lift = 0) => [deck + 2.24 + 0.4 * Math.sin(Math.PI * k) + lift, -2.74 + 2.1 * k]
    for (const u of [29.84, 31.45, 33.06]) {
      for (const w of [-2.35, -1.072]) box(u, deck + 1.18, w, 0.05, 2.36, 0.05, post)
      for (const y of [0.32, 2.2]) line([u, deck + y, -2.35], [u, deck + y, -1.072], 0.018, post)
    }
    for (let i = 0; i < ribs; i++) {
      const [y, w] = arch(i / ribs), [Y, W] = arch((i + 1) / ribs)
      ctx.solid.face([local(29.56, y, w), local(33.34, y, w), local(33.34, Y, W), local(29.56, Y, W)], sheet)
      for (const u of [29.56, 33.34]) {
        line([u, y, w], [u, Y, W], 0.03, 0xb9b3a4)
        ctx.solid.face([local(u, deck + 2.24, w), local(u, deck + 2.24, W), local(u, Y, W), local(u, y, w)], sheet)
      }
    }
    ctx.roof.awning(local, 31.45, deck + 2.6, -1.69, 3.78, 2.1)
    for (const w of [-2.35, -1.072]) line([29.84, deck + 2.24, w], [33.06, deck + 2.24, w], 0.024, post)
    for (const u of [30.65, 32.26]) box(u, deck + 1.24, -2.37, 1.56, 1.78, 0.03, sheet)
    for (const u of [29.84, 33.06]) box(u, deck + 1.24, -1.99, 0.03, 1.78, 0.74, sheet)
  }
  for (const [u, w] of [...seats, [31.45, -2.019]]) {
    const y = w > -3 ? deck : 0.105
    for (const d of [-0.69, 0.69]) box(u + d, y + 0.184, w, 0.139, 0.456, 0.43, iron)
    for (let j = 0; j < 4; j++) box(u, y + 0.443, w - 0.178 + j * 0.119, 1.92, 0.075, 0.107, 0x724734)
    if (w > -3) {
      for (const d of [-0.73, 0.73]) box(u + d, y + 0.67, w - 0.229, 0.053, 0.581, 0.047, iron)
      for (const h of [0.728, 0.89]) box(u, y + h, w - 0.201, 1.918, 0.128, 0.064, 0x794a31)
    }
  }
  for (const [u, w, h] of stationBins) {
    box(u, h + 0.33, w, 0.414, 0.66, 0.417, 0x697c75)
    box(u, h + 0.657, w, 0.441, 0.077, 0.444, iron)
    box(u, h + 0.695, w, 0.371, 0.011, 0.362, 0x221f1a)
  }
  for (const [u, w, height, k] of [
    [48.9, -9.65, 9, 1],
    [41.54, -9.67, 8.4, 2],
    [37.15, -10.5, 12, -3],
    [33.34, -7.19, 9, 0],
    [3.6, -7.6, 10, 1],
    [6.9, -8.8, 11.1, 2],
    [8, -12.2, 12, -2],
    // The July 2013 platform view has a nearly continuous broadleaf
    // edge. Leave the passage below the steps and the wire posts clear.
    [56.4, -8.6, 13.6, 2], [62.9, -10.2, 12.3, 2], [69.6, -8.1, 14.2, 2],
    [75.4, -8.9, 12.8, 2], [84.1, -9.4, 14.9, 3], [90.8, -7.5, 12.8, 2],
    [99.1, -8.3, 12.5, 2], [109.5, -9.2, 11.2, 2], [120.2, -7.5, 9.1, 0],
    // Dark spruce groups flank the approach opposite the brick store.
    [68.3, -52.3, 17.4, -2], [71.6, -53.1, 14.9, -1], [76.1, -50.2, 16.2, -2],
    [89.4, -51.3, 18.9, -3], [93.6, -53.8, 14.7, -2], [98.1, -50.4, 17.8, -1],
    [74.6, -33.5, 11.2, 2], [89.3, -29.4, 13.7, 1], [95.1, -38.2, 11.9, 3],
    // Mixed stand in front of the office and the back of the cottages.
    [88, -17, 15.2, -2], [93, -19, 12.4, 2], [111, -17, 18.5, -1],
    [174, -10, 10.8, 1], [186, -7, 13.5, -2], [239, -17, 15.5, 3],
    [232, -34, 18.2, -2], [240, -38, 13.7, 1], [235, -51, 17.2, -1],
    [249, -43, 17.3, -3], [266, -47, 13.6, 2], [266, -31, 20.4, -2],
    [302, -40, 16.6, -2], [293, -23, 14.7, 1],
    // The limes stand in two rows in the views of 2013 and 2021.
    [59.2, -14.2, 12.4, 2], [66.4, -13.4, 13.7, 2], [72.8, -13.9, 12.9, 2], [80.1, -8.2, 13.8, 2], [79.6, -13.6, 14.3, 2],
    [87.6, -12.8, 13.2, 2], [95.2, -7.9, 13.4, 2], [104.6, -8.1, 12.6, 2], [115.1, -8.4, 11.8, 2],
  ]) {
    plants.trees.push([...railPoint(u, w), height, k])
  }
  oldWillow(ctx)
  // Lattice floodlight towers at the buffer stops and down the sidings.
  for (const [u, w] of yardTowers) {
    const [x, z] = railPoint(u, w)
    const tower = frame(x, H(x, z), z, bearing)
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) {
        tower.box(s * 0.604, 10.6, j * 0.604, 0.089, 21.21, 0.089, 0x443932)
        tower.box(s * 0.604, 0.207, j * 0.604, 0.249, 0.398, 0.249, 0x4b463e)
      }
      for (let i = 0; i < 12; i++) {
        const y = 0.32 + i * 1.71
        tower.box(s * 0.6, y, 0, 0.066, 0.064, 1.238, iron)
        tower.box(0, y, s * 0.6, 1.238, 0.064, 0.066, iron)
        for (const k of [-1, 1]) {
          rod(tower.local(0.59 * k, y, s * 0.6), tower.local(-0.59 * k, y + 1.71, s * 0.6), 0.036, iron)
          rod(tower.local(s * 0.6, y, 0.59 * k), tower.local(s * 0.6, y + 1.71, -0.59 * k), 0.036, iron)
        }
      }
    }
    tower.box(0, 20.85, 0, 2.18, 0.154, 2.18, iron)
    for (const side of [-1, 1]) tower.box(0, 21.27, 0.954 * side, 1.874, 0.43, 0.094, 0x98978d)
    for (const side of [-1, 1]) {
      tower.box(0, 21.69, side, 2.26, 0.066, 0.064, iron)
      for (const du of [-0.93, 0.93]) tower.box(du, 21.23, side, 0.064, 0.96, 0.064, iron)
      for (const du of [-0.64, 0, 0.64]) {
        tower.box(du, 21.98, side, 0.54, 0.43, 0.32, iron)
        tower.box(du, 21.98, 1.17 * side, 0.46, 0.33, 0.048, 0xc7c7ba)
      }
    }
  }
  for (const [u, w] of [
    [-0.46, -4.73],
    [-1.03, -10.51],
  ]) {
    for (const s of [-0.77, 0.77]) {
      line([u, 0.22, w + s], [u - 0.53, 1.33, w + s], 0.085, iron)
      line([u - 1.85, 0.22, w + s], [u - 0.53, 1.33, w + s], 0.085, iron)
    }
    box(u - 0.54, 1.27, w, 0.24, 0.29, 2.94, 0x7f4132)
    for (const s of [-0.861, 0.861]) box(u - 0.68, 1.27, w + s, 0.065, 0.261, 0.61, white)
  }
  platformLighting(platformFrame, line, cable)
  return updateTrain
}

// The round willow behind the ticket office, which stood well above its roof in 2006 and 2013. Many stems from
// one root make a dome, and its rim hangs to the grass. The first stem is among the trees of the forecourt.
function oldWillow({ plants, H }) {
  const around = (r, t) => railPoint(28.4 + r * Math.cos(t), -37 + r * Math.sin(t))
  for (const [count, r, high] of [[5, 3, 14.6], [9, 5.8, 10.8]])
    for (let i = 0; i < count; i++)
      plants.trees.push([...around(r, (i + r) * 2 * Math.PI / count), high + .7 * Math.sin(5.3 * i + r), 2, 0, undefined, undefined, .42, .9])
  for (let i = 0; i < 26; i++) {
    const [x, z] = around(i % 3 ? 7.7 : 6.2, i * 2 * Math.PI / 26)
    plants.shrubs.push(x, H(x, z) - .1, z, 4.1 + .6 * Math.sin(2.7 * i), 5 + 2 * (i % 2), .42, .9, (i * .37) % 1)
  }
}

export function platformLighting({ local, box, lamp }, line, cable) {
  const iron = 0x4e4b42
  for (const [i, [u, w]] of wirePosts.entries()) {
    const wood = 0x7b7161,
      cap = 0xd9d8c7
    const paired = i === 2
    const post = (v, y) => [u + v * (1 - y / 8.96), y, w]
    for (const v of paired ? [0, -1.43] : [0]) {
      line(post(v, -0.19), post(v, 8.92), 0.131, wood)
      line(post(v, 0.04), post(v, 1.34 + stationSurface(u, w)), 0.135, 0xe8e5d8)
    }
    for (const y of [7.7, 8.67]) {
      box(u, y, w, 0.117, 0.131, 3.36, wood)
      for (let s of [-1, 1]) {
        line([u, y - 0.43, w], [u, y, w + s * 0.61], 0.034, iron)
        for (let j of [0.46, 0.965, 1.51]) {
          const z = w + j * s
          line([u, y, z], [u, y + 0.21, z], 0.038, iron)
          line([u, y + 0.143, z], [u, y + 0.248, z], 0.055, cap)
          if (i) {
            const [a, b] = wirePosts[i - 1]
            const sag = (t) => local(a + (u - a) * t, y + 0.174 - 1.44 * t * (1 - t), b + j * s + (w - b) * t)
            for (let k = 0; k < 8; k++) cable(sag(k / 8), sag((k + 1) / 8), 0x433a35)
          }
        }
      }
    }
    // Use the same light field as the town. The neck rises up the
    // pole, then turns towards the waiting area between the wires.
    line([u, 5.36, w], [u, 5.95, w + .15], .038, iron)
    lamp([u, 5.95, w + .15], [u, 7.08, w + 1.48], 1.04)
    for (const y of [5.38, 5.89]) line([u, y, w], [u, y + .06, w], .147, iron)
  }
}

// Soft occlusion on the ballast below the cars, including in overcast
// weather and on devices with real-time shadows disabled.
function ballastShadows({ scene, Batch, surface }) {
  const shade = surface(128, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, 0)
    for (const [x, alpha] of [
      [0, 0],
      [0.11, 0.22],
      [0.24, 0.64],
      [0.5, 0.79],
      [0.76, 0.64],
      [0.89, 0.22],
      [1, 0],
    ])
      grad.addColorStop(x, 'rgba(25,21,18,' + alpha + ')')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    g.globalCompositeOperation = 'destination-in'
    const ends = g.createLinearGradient(0, 0, 0, h)
    for (const [y, alpha] of [
      [0, 0],
      [0.095, 1],
      [0.905, 1],
      [1, 0],
    ])
      ends.addColorStop(y, 'rgba(0,0,0,' + alpha + ')')
    g.fillStyle = ends
    g.fillRect(0, 0, w, h)
  })
  shade.wrapS = shade.wrapT = T.ClampToEdgeWrapping
  const b = new Batch()
  function base(u, w, l, d, turn = 0) {
    b.face(
      [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ].map(([i, j]) => {
        const [x, z] = railPoint(u + (i * l) / 2, w + (j * d) / 2 + ((i * l) / 2) * turn)
        return [x, datum + 0.208, z]
      }),
      0xffffff,
      [0, 0, 1, 0, 1, 1, 0, 1],
    )
  }
  for (let i = 0; i < cars; i++) {
    const u = cabStart + carLength * (i + 0.5)
    base(u, blueW(u), carLength + 2, 4.94, blueTurn)
  }
  base((express.start + express.end) / 2, express.w, express.end - express.start + 1, 4.94)
  for (const { u, w, length, turn } of islandTrain) base(u, w, length + 1, 4.5, turn)
  for (const [u, w, t] of serviceWagons) base(u, w, 14.5, 4.4, t)
  base(shunter[0], shunter[1], 17, 4.4, shunter[2])
  base(-0.3, 6.65, 39, 3.1)
  base(31, -0.12, 57, 5.52)
  const m = b.finish(scene, shade)
  m.material.dispose()
  m.material = new T.MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
}

// The first texture coordinate is the distance from the track edge.
// Offset it by two whole repeats to distinguish the asphalt in the shader.
function platformTop(batch, local, points, height, edge) {
  batch.face(
    points.map(([u, w]) => local(u, height(w), w)),
    0xffffff,
    points.flatMap(([u, w]) => [2 + (edge - w) / 4.29, u / 6.71]),
  )
}

// Worn unsealed approach in the train photograph. The two fine parallel
// lines are the joints with the concrete kerb alongside the ballast.
function approachSurface({ assets, scene, season, Batch }, local, batch) {
  const lay = (batch, from, to) => {
    const area = [[-23, from], [-23, to], [4.33, to], [4.33, from]]
    batch.face(area.map(([u, w]) => local(u, 0.105, w)), 0xffffff, area.flatMap(([u, w]) => [w / 4.29, u / 6.71]))
  }
  const earth = new Batch()
  lay(earth, -2.55, 1.3)
  lay(batch, 1.3, 1.74)
  const layer = batch.finish(scene, assets.gravel_road, { polygonOffset: true, polygonOffsetUnits: -1 })
  layer.material.userData.pavement = true
  layer.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.uniforms.grit = { value: assets.rocky_gravel }
    s.uniforms.chips = { value: assets.asphalt_02 }
    s.fragmentShader =
      'uniform vec3 season;uniform sampler2D grit;uniform sampler2D chips;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
   float dirt=texture2D(map,vMapUv).r;
   float stones=texture2D(grit,vMapUv*vec2(2.,3.8)).r;
   float dust=texture2D(chips,vec2(vMapUv.y*1.51,vMapUv.x*1.6)).g;
   float grain=texture2D(map,vMapUv*6.7).r;
   vec3 base=vec3(.44,.371,.284)*(.64+dust);
   float joint=abs(fract(vMapUv.y*9.)-.5);
   base*=1.-.41*smoothstep(.485,.5,joint);
   base*=.37+grain*1.31;
   if (vMapUv.x > 1.5) {
     float edge=(vMapUv.x-2.)*4.29;
     float rough=clamp(.45*dirt+.8*dust+.28*grain,0.,1.);
     float wear=smoothstep(.17,.5,dust*.6+stones*.48+grain*.24);
     float x=edge+(grain-.35)*.084+(stones-.3)*.064;
     float aa=clamp(.55*fwidth(edge),.002,.16);
     float stripe=1.-smoothstep(.052-aa,.052+aa,abs(x-.577));
     float curb=1.-smoothstep(.116-aa,.116+aa,x);
     base=vec3(.39,.344,.291)*clamp(.82+(rough-.5)*2.15+(stones-.3)*.63,.36,1.52);
     base=mix(base,vec3(.88,.865,.78)*(.65+grain),max(stripe,curb)*(.26+.74*wear));
   }
   diffuseColor.rgb=mix(base,vec3(.73,.77,.79),season.z*.8);
  `,
      )
  }
  const strip = earth.finish(scene, assets.gravel_road, { polygonOffset: true, polygonOffsetUnits: -1 })
  strip.material.userData.pavement = true
  strip.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader = 'uniform vec3 season;\n' + s.fragmentShader.replace('#include <map_fragment>', `
   // The stones themselves come from grit.js. Feet have worn a paler line along the middle.
   float dirt=texture2D(map,vMapUv).r;
   float trodden=1.-smoothstep(.25,1.1,abs(vMapUv.x*4.29+.62+1.4*(dirt-.48)));
   diffuseColor.rgb=mix(vec3(.332,.252,.175)*pow(max(.3,dirt*2.093),1.4)*(.94+.14*trodden),
     vec3(.74,.79,.87)*(.93+.15*dirt-.07*trodden),season.z*.92);
   stony=mix(.52,.24,trodden)*(1.-.8*season.z);
   sandy=mix(.35,.5,season.z);
  `)
    looseGround(s, assets)
  }
}
