import * as T from 'three'
import { paving } from './paving.js'
import {
  market,
  marketLift,
  marketLawns,
  marketVerge,
  windowSteps,
  docks,
  dockStairs,
  shopFloor,
  shedCenter,
  storeShed,
  palletStacks,
  yardBins,
  binFence,
  yardPole,
} from './novostroyekPlan.js'

const trim = 0xd4d7d5,
  steel = 0x787f82,
  iron = 0x4b5052
const { sin, cos, PI } = Math

// Wall coordinates increase to the right when facing each elevation.
// The platforms are exterior access only. The shop still closes behind
// the cold cabinets and stock room on the other side of these panels.
function platform({ side, mid, width, depth, dir, wall }, { frame, rod, tops, solid }) {
  const { box, local: p } = frame(wall.x, shopFloor, wall.z, wall.a)
  const rail = (a, b, r = 0.022, color = steel) => rod(p(...a), p(...b), r, color)
  const { run, rise, count } = dockStairs
  const start = mid - (dir * width) / 2,
    end = mid + (dir * width) / 2
  const last = end + dir * count * run
  const w = side ? 1.33 : 2.02
  box(mid, 1.096, 0.12, w + 0.12, 2.24, 0.07, 0x858680)
  box(mid, 1.078, 0.162, w, 2.162, 0.036, iron)
  const seam = mid + (side ? 0.31 : 0)
  for (const [l, r] of [
    [mid - w / 2, seam],
    [seam, mid + w / 2],
  ]) {
    box((l + r) / 2, 1.087, 0.186, r - l - 0.023, 2.125, 0.035, side ? 0xa1a9a6 : 0xbebcb4)
    for (const h of [0.21, 1.92]) box(l === seam ? r : l, h, 0.202, 0.043, 0.126, 0.056, steel)
  }
  box(seam - 0.089, 0.957, 0.216, 0.052, 0.169, 0.027, iron)
  box(seam - 0.145, 0.995, 0.259, 0.142, 0.026, 0.046, 0xcac7b7)
  box(mid, -0.078, depth / 2, width, 0.126, depth, iron)
  box(mid, -0.017, depth / 2, width + 0.041, 0.034, depth, 0x939189)
  for (let i = 0; i <= 3; i++) {
    const x = start + (dir * width * i) / 3
    for (const z of [0.31, depth - 0.07]) {
      box(x, -0.689, z, 0.093, 1.29, 0.093, iron)
      box(x, -1.197, z, 0.192, 0.337, 0.192, 0x77716c)
    }
    rail([x, 0, depth], [x, 0.974, depth])
  }
  for (const h of [0.14, 0.526, 0.972]) {
    rail([start, h, depth], [end, h, depth])
    rail([start, h, 0.19], [start, h, depth])
  }
  rail([start, 0, 0.22], [start, 0.98, 0.22])
  for (const z of [0.328, depth - 0.078]) {
    rail([end, -0.091, z], [last, -1.222, z], 0.063, iron)
    rail([end, 0.96, z], [last, 0.96 - count * rise, z], 0.028)
    for (const i of [0, 3, 7]) {
      const x = end + dir * run * i
      rail([x, -rise * i - 0.092, z], [x, 0.96 - rise * i, z])
    }
  }
  for (let i = 1; i <= count; i++) {
    const x = end + dir * run * (i - 0.5)
    box(x, -i * rise - 0.029, (depth + 0.22) / 2, run, 0.058, depth - 0.22, steel)
    box(
      x + dir * (run / 2 - 0.015),
      -i * rise - 0.014,
      (depth + 0.22) / 2,
      0.029,
      0.031,
      depth - 0.21,
      0xbebdb3,
    )
  }
  if (side) return
  // Corrugated loading hoods extend over the stairs. They shelter a
  // walkable recess, so only their upper face should catch a roof grab.
  const cx = (start + last) / 2,
    l = Math.min(start, last) - 0.17,
    r = Math.max(start, last) + 0.17
  const edge = depth + 0.25
  for (const x of [l + 0.14, r - 0.14]) {
    for (const z of [0.29, edge - 0.12]) {
      box(x, 1.01, z, 0.132, 4.78, 0.132, steel)
      box(x, 3.22, z, 0.21, 0.14, 0.19, iron)
    }
    box(x, 3.296, edge / 2, 0.154, 0.15, edge, iron)
  }
  box(cx, 3.52, edge / 2, r - l, 0.31, edge, 0xbfc0ba)
  box(cx, 3.53, edge, r - l + 0.06, 0.35, 0.083, trim)
  box(cx, 3.71, edge / 2, r - l + 0.13, 0.065, edge + 0.19, steel)
  box(mid, 3.33, 0.89, 1.12, 0.069, 0.21, 0xf3f3e7)
  for (let i = 0; i < 18; i++) box(cx + (i - 8.5) * 0.325, 3.34, edge / 2, 0.056, 0.06, edge - 0.12, 0x929794)
  const roof = [
    p(l - 0.1, 3.755, -0.06),
    p(l - 0.1, 3.755, edge + 0.12),
    p(r + 0.1, 3.755, edge + 0.12),
    p(r + 0.1, 3.755, -0.06),
  ]
  solid.face(roof, 0xb5b8b9)
  tops.roof.awning(p, cx, 3.755, edge / 2, r - l + 0.2, edge + 0.24)
}

function services({ frame, rod }) {
  for (const { wall, side } of docks.slice(0, 2)) {
    const { box, local: p } = frame(wall.x, shopFloor, wall.z, wall.a)
    const pipe = (a, b, r = 0.018, c = steel) => rod(p(...a), p(...b), r, c)
    for (const [x, bottom, top] of side
      ? [
          [9.24, 3.62, 6.74],
          [17.05, 3.48, 7.07],
        ]
      : [
          [3.1, 3.74, 6.67],
          [8.31, 3.62, 7.06],
          [14.19, 3.74, 6.6],
        ]) {
      const z = 0.367
      pipe([x, bottom, 0.064], [x, bottom + 0.17, z], 0.121, iron)
      pipe([x, bottom + 0.16, z], [x, top, z], 0.113, 0xb9bdbb)
      for (let y = bottom + 0.29; y < top; y += 0.377) pipe([x, y, z], [x, y + 0.029, z], 0.12, steel)
      pipe([x, top, z], [x, top + 0.08, z], 0.205, iron)
      pipe([x, top + 0.08, z], [x, top + 0.11, z], 0.173, steel)
    }
    const flue = side ? 6.94 : 28.59
    box(flue, 5.53, 0.335, 0.55, 2.68, 0.48, 0xb5b6b3)
    box(flue, 4.141, 0.293, 0.567, 0.156, 0.491, steel)
    box(flue, 4.026, 0.21, 0.536, 0.1, 0.301, iron)
    for (const y of [4.28, 5.41, 6.62, 6.89]) box(flue, y, 0.34, 0.57, 0.041, 0.505, steel)
    box(flue, 6.985, 0.337, 0.437, 0.139, 0.437, iron)
    box(flue, 7.084, 0.337, 0.823, 0.064, 0.672, steel)
    if (side) {
      // Access ladder with curved safety hoops and a step over the coping.
      const x = 11.32,
        rust = 0x695649
      for (const s of [-1, 1]) {
        const u = x + 0.323 * s
        pipe([u, 2.24, 0.417], [u, 7.14, 0.417], 0.034, rust)
        pipe([u, 7.14, 0.417], [u, 7.14, -0.63], 0.024, rust)
        pipe([u, 7.14, -0.63], [u, 5.71, -0.63], 0.025, rust)
        for (const y of [2.49, 4.16, 5.89]) pipe([u, y, 0.093], [u, y, 0.417], 0.029, rust)
      }
      for (let i = 0; i < 14; i++)
        pipe([x - 0.32, 2.265 + i * 0.288, 0.417], [x + 0.32, 2.265 + i * 0.288, 0.417], 0.022, rust)
      const at = (i, y) => [x + 0.381 * cos((i * PI) / 10), y, 0.39 + 0.617 * sin((i * PI) / 10)]
      for (let k = 0; k < 9; k++)
        for (let i = 0; i < 10; i++) pipe(at(i, 2.34 + k * 0.6), at(i + 1, 2.34 + k * 0.6), 0.018, rust)
      for (let i = 1; i <= 9; i += 2) pipe(at(i, 2.34), at(i, 7.14), 0.011, rust)
      for (const u of [8.73, 12.32, 15.82]) pipe([u, 3.35, 0.11], [u, 3.35, 0.188], 0.133, iron)
      pipe([16.42, 2.91, 0.15], [16.42, 2.76, 0.59], 0.033)
      box(16.42, 2.83, 0.601, 0.314, 0.127, 0.144, 0xcacbc8)
      box(16.565, 2.83, 0.601, 0.04, 0.096, 0.117, 0x272b2e)
    } else {
      box(7.55, 2.11, 0.129, 0.95, 1.081, 0.144, trim)
      box(7.55, 2.11, 0.212, 0.763, 0.89, 0.04, 0x404c50)
      box(7.55, 2.11, 0.24, 0.045, 0.91, 0.028, trim)
      for (const u of [5.22, 16.99, 21.07, 25.48]) {
        box(u, 2.89, 0.329, 0.948, 0.638, 0.44, 0xc0bfb6)
        pipe([u - 0.117, 2.89, 0.543], [u - 0.117, 2.89, 0.569], 0.265, 0x4c5352)
        for (let j = 0; j < 9; j++) box(u - 0.117, 2.669 + 0.055 * j, 0.575, 0.523, 0.015, 0.022, 0x95999a)
        pipe([u + 0.342, 2.59, 0.289], [u + 0.342, 2.34, 0.129], 0.032)
      }
    }
  }
}

// Ribbed siding reuses the shop sheet texture turned through 90 degrees.
// The screen opens toward the truck lane. Keep the gap to the shed clear.
function storage({ frame, rod, H, tops, panels, solid, cable }) {
  const { box, local: p } = frame(market.x, 0, market.z, market.a)
  const ground = (u, v) => H(...market.point(u, v)) + marketLift
  function ribs(x, z, w, d, top, rise = 0) {
    const length = Math.hypot(w, d)
    const a = ground(x, z) - 0.08,
      b = ground(x + w, z + d) - 0.08
    const l = p(x, top, z),
      r = p(x + w, top + rise, z + d)
    panels.face([p(x, a, z), l, r, p(x + w, b, z + d)], 0xa0a5a5, [
      0,
      0,
      0.401,
      0,
      0.401,
      length / 6.6,
      0,
      length / 6.6,
    ])
    rod(l, r, 0.042, iron)
    for (let i = 0; i <= length; i += 0.82) {
      const u = x + (i * w) / length,
        v = z + (i * d) / length
      rod(p(u, ground(u, v) - 0.03, v), p(u, top + (rise * i) / length, v), 0.021, 0x72787b)
    }
  }
  const [u, v] = shedCenter,
    w = storeShed.w / 2,
    d = storeShed.d / 2
  const y = ground(u, v),
    high = y + 2.24,
    low = high - 0.24
  box(u, y + 0.874, v, 2 * w - 0.06, 2.187, 2 * d - 0.05, 0x666668)
  for (const s of [-1, 1]) {
    ribs(u + s * w, v - d, 0, d * 2, s < 0 ? high : low)
    ribs(u - w, v + s * d, 2 * w, 0, high, -0.32)
    const z = v + s * (d + 0.146)
    rod(p(u - w - 0.135, high + 0.071, z), p(u + w + 0.135, low + 0.029, z), 0.048, iron)
    box(u + s * (w + 0.121), (s < 0 ? high : low) + 0.032, v, 0.082, 0.099, 2 * d + 0.31, iron)
  }
  const roof = (s, t) => p(u + s * (w + 0.146), high - 0.1 - 0.178 * s, v + t * (d + 0.156))
  tops.face([roof(-1, -1), roof(-1, 1), roof(1, 1), roof(1, -1)], 0x929ca2)
  for (let i = -24; i <= 24; i++) rod(roof(-1, i / 24), roof(1, i / 24), 0.023, 0x80898d)
  box(u - w - 0.028, y + 1.013, v + 1.99, 0.064, 2.028, 2.34, 0x626c6e)
  for (const s of [-1, 1]) {
    box(u - w - 0.071, y + 1.013, v + 1.99 + s * 0.578, 0.041, 1.977, 1.119, 0x8d989b)
    box(u - w - 0.114, y + 1.012, v + 1.99 + s * 0.084, 0.059, 0.192, 0.033, iron)
  }
  for (const [x, z, width, depth] of binFence) {
    const along = width > depth
    ribs(
      x - (along ? width / 2 : 0),
      z - (along ? 0 : depth / 2),
      along ? width : 0,
      along ? 0 : depth,
      ground(x, z) + 1.896,
    )
  }
  for (const [u, v, count] of palletStacks) {
    const y = ground(u, v)
    for (let i = 0; i < count; i++) {
      const h = y + i * 0.148,
        a = sin(i * 7 + u) * 0.025
      for (let k = -1; k <= 1; k++) {
        box(u + k * 0.501, h + 0.071, v, 0.115, 0.113, 0.837, 0x7d5e3b, a)
        box(u, h + 0.014, v + k * 0.36, 1.19, 0.029, 0.114, 0x9b794d, a)
      }
      for (let k = -2; k <= 2; k++)
        box(u, h + 0.13, v + k * 0.189, 1.197, 0.036, 0.135, k % 2 ? 0xb69367 : 0x98784e, a)
    }
  }

  // Cartons against the railing, with a gap to the dock door.
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < (j === 3 ? 1 : 2); i++) {
      const x = 24.682,
        y = shopFloor + 0.156 + j * 0.312,
        z = -18.38 - i * 0.482
      box(x, y, z, 0.633, 0.31, 0.47, (j + i) % 2 ? 0xbc9055 : 0xb49e7d)
      box(x + 0.321, y, z, 0.013, 0.303, 0.037, 0x8a6a47)
      box(x + 0.325, y + 0.019, z + 0.114, 0.016, 0.084, 0.136, j === 2 ? 0xaf513a : 0xe8dbc0)
    }
  function sack(x, y, z, size, c) {
    const at = (i, h, r) =>
      p(x + size * (cos((i * PI) / 4) * r + h * 0.06), y + h * size, z + size * sin((i * PI) / 4) * r * 0.91)
    const rings = [
      [0, 0.68],
      [0.58, 1],
      [1.28, 0.73],
      [1.71, 0.12],
      [1.95, 0.29],
    ]
    for (let i = 0; i < 8; i++)
      for (let j = 1; j < rings.length; j++) {
        const a = rings[j - 1],
          b = rings[j]
        solid.face([at(i, ...a), at(i, ...b), at(i + 1, ...b), at(i + 1, ...a)], c)
      }
  }
  for (const [i, [x, z]] of yardBins.entries()) {
    const h = ground(x, z)
    const edge = (a, b, t) =>
      p(x + a * (0.526 + t * 0.135), h + 0.13 + t * 1.054, z + b * (0.411 + t * 0.146))
    const corners = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ]
    for (const [j, corner] of corners.entries()) {
      const next = corners[(j + 1) % 4]
      const l = edge(...corner, 0),
        r = edge(...next, 0),
        a = edge(...corner, 1),
        b = edge(...next, 1)
      solid.face([l, a, b, r], i ? 0x414f57 : 0x3a4958)
      rod(a, b, 0.04, 0x302f2e)
      rod(l, a, 0.022, 0x73503e)
      rod(l, r, 0.024, iron)
      const [s, t] = corner
      rod(
        p(x + 0.43 * s, h + 0.083, z + 0.31 * t),
        p(x + 0.43 * s + 0.085, h + 0.083, z + 0.31 * t),
        0.083,
        0x313033,
      )
    }
    box(x, h + 1.031, z, 1.28, 0.081, 1.04, 0x27262a)
    for (let j = 0; j < 5; j++)
      sack(
        x + ((j % 3) - 1) * 0.39,
        h + 1.035,
        z + (j < 3 ? -0.23 : 0.23),
        0.193 + 0.059 * sin(j + i),
        [0x868b98, 0xc9d2da, 0x494348, 0xddd8c4, 0x7290a4][(i + j) % 5],
      )
    box(x + 0.36, h + 1.162, z + 0.21, 0.34, 0.26, 0.292, i ? 0xac5144 : 0xb7986a, 0.24)
  }
  for (const [x, z, r] of [
    [17.35, -28.7, 0.24],
    [17.72, -28.48, 0.21],
    [17.39, -28.24, 0.17],
  ])
    sack(x, ground(x, z), z, r, 0xb9bfbd)
  const [x, z] = yardPole,
    h = ground(x, z)
  const tip = p(x, h + 6.21, z)
  rod(p(x, h - 0.26, z), tip, 0.102, 0x74604e)
  rod(p(x - 2.1, h - 0.51, z), p(x, h + 5.98, z), 0.099, 0x756658)
  box(x, h + 5.96, z, 0.18, 0.074, 0.87, iron)
  const end = p(26, shopFloor + 5.79, -18.04)
  let prev = tip
  for (let i = 1; i <= 15; i++) {
    const pt = tip.clone().lerp(end, i / 15)
    pt.y -= 0.47 * sin((i * PI) / 15)
    cable(prev, pt, 0x343433)
    prev = pt
  }
}

// Soft shadows at ground contacts keep the yard legible in overcast
// weather and on devices without shadow maps. Match the asphalt facets.
function yardShade({ Batch, scene, surface, H }) {
  const shade = new Batch()
  // Bake the returns and kerbs into the existing contact shadow texture.
  // Leave the shop itself uncovered so the mask never crosses the floor.
  const patch = (left, right, front, back) => {
    const corners = [[left, front], [left, back], [right, back], [right, front]]
    paving(shade, corners.map(([u, v]) => [...market.point(u, v), (u + 18) / 51, (v + 32) / 39]),
      marketLift + .004, new T.Color(0xffffff), H)
  }
  patch(0, 33, -market.d, -32)
  patch(-18, 0, 7, -32)
  const map = surface(1020, 780, (c) => {
    c.scale(20, 20)
    c.translate(18, 7)
    const shadow = (x, d, w, l, t, alpha) => {
      c.fillStyle = 'rgba(24,20,19,' + alpha + ')'
      c.filter = 'blur(' + t + 'px)'
      c.fillRect(x - w / 2, d - l / 2, w, l)
    }
    for (const edge of [...marketLawns, marketVerge]) {
      c.beginPath()
      for (const [u, v] of edge) c.lineTo(u, -v)
      if (edge !== marketVerge) c.closePath()
      c.lineWidth = .21
      c.lineJoin = 'round'
      c.strokeStyle = 'rgba(40,31,19,.41)'
      c.filter = 'blur(1.7px)'
      c.stroke()
    }
    const { width, start, top, count, run } = windowSteps
    const end = top + (count - 1) * run
    shadow(-width / 2, (start + end) / 2, width, end - start, 3, .48)
    shadow(0, market.d / 2, .43, market.d, 4, .57)
    shadow(15, 17.85, 30, 0.44, 5, 0.55)
    for (const { side, mid, width, depth } of docks) {
      if (side) continue
      shadow(market.w - mid, market.d + depth / 2, width, depth, 6, 0.52)
    }
    for (const [x, v] of [...palletStacks, ...yardBins]) {
      shadow(x, -v, 1.42, 1.12, 4, 0.51)
      shadow(x, -v, 0.99, 0.77, 2, 0.32)
    }
    shadow(shedCenter[0], -shedCenter[1], storeShed.w + 0.26, storeShed.d + 0.24, 6, 0.55)
    for (const [x, v, w, d] of binFence) shadow(x, -v, w + 0.26, d + 0.16, 4, 0.42)
    c.filter = 'none'
  })
  shade.finish(scene, map, {
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
}

export function deliveryYard(context) {
  yardShade(context)
  for (const dock of docks) platform(dock, context)
  services(context)
  storage(context)
}
