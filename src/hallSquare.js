import { openBin } from './openBin.js'
import { addCrown, dandelion } from './treePlacement.js'
import { plantedTrees } from './squareTrees.js'
import { islandPaving, squareGarden } from './squareGarden.js'
import {
  club,
  hallBin,
  clubPoint,
  porch,
  terrace,
  terraceLevel,
  island,
  islandEdge,
  bustCentre,
  bollards,
  seats,
  serviceCover,
  opening,
  squareLevel,
  stepSurface,
  stairPlanters,
  pots,
  shelter,
  shelterFloor,
  yardFence,
  playHouse,
  climbingFrame,
  planCoordinates,
} from './plazas.js'
import { paving } from './paving.js'
import { Color } from 'three'

// The landing and treads are independent of the 4 m terrain resolution.
// Use the same world heights as the walker's feet. Texture the risers
// vertically, with separate horizontal slabs that collect snow.
export function hallSquare(site) {
  const { frame, rod, H, apron, solid, plants } = site
  const { local, box } = frame(club.x, 0, club.z, club.angle)
  const ground = (u, w) => H(...clubPoint(u, w))
  islandPaving(site)
  const garden = squareGarden(site, local)
  const stone = 0xb9afa5,
    shadow = 0x736760
  function slab(u, v, w, t, y, end = y, color = 0xbeb4ac, scale = 4.6) {
    apron.face([local(u, y, w), local(u, end, t), local(v, end, t), local(v, y, w)], color, [
      u / scale,
      w / scale,
      u / scale,
      t / scale,
      v / scale,
      t / scale,
      v / scale,
      w / scale,
    ])
  }
  function ledge(u, v, w, t, y, depth, colour) {
    box((u + v) / 2, y - 0.015 - depth / 2, (w + t) / 2, v - u, depth, t - w, colour)
    slab(u - 0.015, v + 0.015, w, t + 0.024, y, y, 0xc2b9b1)
    box((u + v) / 2, y - 0.024, t + 0.005, v - u + 0.03, 0.045, 0.04, 0xb6aca4)
  }
  // Continuous cap at the entrance, interrupted only between the cheeks.
  ledge(0, club.width, 0, porch.back, porch.top, 1.22, 0x927d73)
  for (let [u, v] of [
    [0, porch.left],
    [porch.right, club.width],
  ]) {
    ledge(u, v, porch.back + 0.026, porch.front, porch.top, 1.14, 0x937d71)
    for (let a = u + 1.33; a < v; a += 1.33) box(a, 21.34, porch.front + 0.005, 0.015, 0.51, 0.015, shadow)
  }
  for (const u of [porch.left - 0.28, porch.right + 0.28])
    ledge(u - 0.27, u + 0.27, 1.35, 2.76, 21.73, 0.86, 0x8c7669)
  const y = terraceLevel(2.7)
  slab(-6.8, 24.57, 2.7, 9.8, y, terrace.top, 0xb8afa8)
  // Drop face between the broad sloping slab and the first tread.
  box(6.95, terrace.top - 0.37, terrace.back - 0.049, 26.1, 0.74, 0.1, 0x8d8076)
  box(6.95, terrace.top - 0.024, terrace.back + 0.004, 26.1, 0.049, 0.043, stone)
  // Side entrance to the service drive and the low stone retaining walls.
  slab(-6.8, 0, 0, 2.7, 20.81, y)
  solid.face(
    [local(-6.8, 20.81, 0), local(-6.8, y, 2.7), local(-6.8, 20.25, 2.7), local(-6.8, 20.25, 0)],
    0x928273,
  )
  solid.face(
    [local(24.57, y, 2.7), local(24.57, terrace.top, 9.8), local(24.57, 20.25, 9.8), local(24.57, 20.25, 2.7)],
    0x998b7b,
  )
  box(-6.82, 20.54, 6.25, 0.29, 1.28, 7.13, 0x98857b)
  slab(-7.01, -6.63, 2.68, 9.82, 21.21, 21.17, stone)

  box(22.65, 20.45, 9.74, 3.86, 1, 0.13, 0x8f7768)
  box(22.65, 20.96, 9.76, 3.86, 0.048, 0.17, stone)
  for (const f of [porch, terrace]) {
    for (let k = 0; k < f.count; k++) {
      const { start, end, y } = stepSurface(f, k)
      const span = f.right - f.left,
        mid = (f.left + f.right) / 2
      box(mid, y - 0.528, (start + end) / 2, span, 1, end - start, 0x847469)
      box(mid, y - 0.032, end - 0.036, span, 0.052, 0.112, 0xac9d92)
      box(mid, y - 0.01, end + 0.009, span, 0.019, 0.035, 0xd3ccc4)
      slab(f.left, f.right, start, end + 0.025, y, y, k % 2 ? 0xbab0a5 : 0xc4baaf, 5.23)
      for (let u = f.left + 0.8 + (k % 2) * 0.81; u < f.right; u += 2.57) {
        box(u, y - 0.081, end + 0.003, 0.016, 0.098, 0.014, shadow)
        box(u, y + 0.001, (start + end) / 2, 0.013, 0.004, end - start, shadow)
      }
    }
  }
  for (const [u] of stairPlanters) {
    ledge(u - 0.42, u + 0.42, 9.79, 12.66, 21.06, 1.17, 0x988179)
    box(u, 20.38, 12.67, 0.89, 0.12, 0.084, 0x857265)
  }
  // Clip the square to terrain triangles, blending into the foot of
  // the bottom step. Extend the pavement to the edge of the lower lane.
  for (const [w, t] of [
    [12.6, 13.2],
    [13.2, 13.8],
    [13.8, 14.4],
    [14.4, 18.45],
  ]) {
    const quad = [
      [-6.9, w],
      [-6.9, t],
      [20.82, t],
      [20.82, w],
    ].map(([u, v]) => [...clubPoint(u, v), u / 5.9, v / 5.9])
    paving(apron, quad, 0, new Color(0xbcb5af), (x, z) => squareLevel(planCoordinates(club, x, z)[1], H(x, z)))
  }
  // Slight batter to the blue polygonal concrete flower bowls. A series
  // of narrow facets leaves the mould lines visible at walking distance.
  function bowl(u, w, y, r, colour) {
    const ring = (j, k, h) =>
      local(u + r * k * Math.cos((j * Math.PI) / 3), y + h * r, w + r * k * Math.sin((j * Math.PI) / 3))
    for (let j = 0; j < 6; j++) {
      for (const [a, b, h, t, c] of [
        [0.61, 0.61, -0.16, 0.2, 0x827e70],
        [0.61, 0.94, 0.2, 0.43, colour],
        [0.94, 1, 0.43, 0.59, colour],
        [1, 1, 0.59, 0.67, 0x376d9d],
        [1, 0.84, 0.67, 0.67, 0x7895a1],
        [0.84, 0.8, 0.67, 0.56, 0x203f46],
        [0.8, 0, 0.56, 0.56, 0x45352a],
      ]) {
        solid.face([ring(j, a, h), ring(j, b, t), ring(j + 1, b, t), ring(j + 1, a, h)], c)
      }
    }
    garden.pot(u, w, y + 0.56 * r, r)
    for (let k = 0; k < 4; k++) {
      const q = local(u + 0.28 * r * Math.sin(k * 4), y + 0.49 * r, w + 0.42 * r * Math.cos(k * 4))
      addCrown(plants, q.x, q.y, q.z, r * 0.34, 6, 0.58, 0.51, k * 0.24, 0)
    }
  }
  for (const [u, w] of stairPlanters) bowl(u, w, 21.09, 0.54, 0x285c52)
  for (const [u, w] of pots)
    bowl(u, w, ground(u, w) + (w === 30.51 || w === 40.45 ? 0.103 : 0.04), 0.61, 0x235182)
  garden.finish()
  // Dark green litter bin, just outside the last pair of doors.
  const [binU, binW] = hallBin
  box(binU, 21.74, binW, 0.46, 0.083, 0.42, 0x1d4439)
  openBin(box, binU, binW, 0.45, 0.39, 21.74, 22.43, 0x366054, { rim: 0x1d4439, edge: 0.06 })
  // Raised stone edging alongside the two diverging paths. Leave
  // openings into the transverse walk and across the foot of the island.
  function curb(u, w, v, t) {
    const n = Math.ceil(Math.hypot(v - u, t - w) / 1.15)
    for (let i = 0; i < n; i++) {
      const a = u + ((v - u) * i) / n,
        b = w + ((t - w) * i) / n,
        c = u + ((v - u) * (i + 1)) / n,
        d = w + ((t - w) * (i + 1)) / n
      const normal = Math.atan2(d - b, c - a)
      function at(x, z, side, h) {
        return local(x - 0.074 * side * Math.sin(normal), ground(x, z) + h, z + 0.074 * side * Math.cos(normal))
      }
      const light = i % 5 ? 0xc9c3b5 : 0xb3ada3
      solid.face([at(a, b, -1, 0.14), at(a, b, 1, 0.14), at(c, d, 1, 0.14), at(c, d, -1, 0.14)], light)
      for (let s of [1, -1])
        solid.face([at(a, b, s, 0.14), at(c, d, s, 0.14), at(c, d, s, -0.14), at(a, b, s, -0.14)], 0xa29b90)
    }
  }
  const { back, front, left, right, crossStart, crossEnd, spur } = island
  const [mid] = bustCentre
  for (const u of [left, right]) {
    curb(u, back, islandEdge(u, crossStart), crossStart)
    curb(islandEdge(u, crossEnd), crossEnd, islandEdge(u, front), front)
    const edge = mid + (u === left ? -spur : spur)
    curb(islandEdge(u, front), front, edge, front)
    curb(edge, crossEnd, edge, front)
  }
  curb(left, back, right, back)
  // Flare out into the avenue. The low bollards guard the two paths
  // and leave the middle open all the way to the road.
  const mouth = [
    [opening[0], front],
    [opening[0], 46.69],
    [opening[1], 46.69],
    [opening[1], front],
  ]
  paving(
    site.asphalt,
    mouth.map(([u, w]) => [...clubPoint(u, w), u / 5, w / 5]),
    0.096,
    new Color(0x958e86),
    H,
  )
  for (const [u, w] of bollards) {
    const groundY = ground(u, w) + 0.096
    function dome(i, j) {
      const a = (i * Math.PI) / 8,
        b = (j * Math.PI) / 10,
        r = 0.3 * Math.cos(b)
      return local(u + r * Math.cos(a), groundY + 0.237 * Math.sin(b), w + r * Math.sin(a))
    }
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 5; j++)
        solid.face(
          [dome(i, j), dome(i, j + 1), dome(i + 1, j + 1), dome(i + 1, j)],
          [0x827970, 0x928c82, 0x9e968c, 0xaaa49a, 0xb6b2a6][j],
        )
  }
  // Backless benches on the west side. The seat matches walkingLevel.
  for (const [u, w] of seats) {
    const y = ground(u, w)
    for (const z of [-0.76, 0.76]) box(u, y + 0.221, w + z, 0.504, 0.53, 0.176, 0x9b988b)
    for (const x of [-0.184, 0, 0.184]) box(u + x, y + 0.517, w, 0.17, 0.062, 1.91, 0x997655)
  }
  // Low green vent on the lawn between the walks and Gagarina Street.
  const [a, b] = serviceCover,
    y0 = ground(a, b)
  const skirt = (i, top) => {
    const r = top ? 0.51 : 1
    return local(a + (i === 1 || i === 2 ? r : -r), y0 + (top ? 0.745 : -0.2), b + (i > 1 ? r : -r) * 0.84)
  }
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4
    solid.face([skirt(j, false), skirt(k, false), skirt(k, true), skirt(j, true)], 0x317966)
    rod(skirt(j, false), skirt(j, true), 0.02, 0x245747)
  }
  box(a, y0 + 0.744, b, 1.09, 0.052, 0.925, 0x458475)
  // The two limewashed trees stand on a small raised island.
  curb(18.1, 43.27, 28.94, 43.27)
  curb(28.94, 43.27, 28.94, 46.32)
  curb(28.94, 46.32, 18.1, 46.32)
  curb(18.1, 46.32, 18.1, 43.27)
  curb(opening[0], 43.17, opening[0], 46.3)
  curb(-24.28, 43.17, opening[0], 43.17)
  curb(-23.22, 40.14, -1.19, 40.14)
  curb(17.98, 40.14, 34.55, 40.14)
  // Compact border on the west return and taller planting by the
  // side steps. Keep the sight line from both street cameras open.
  for (let i = 0; i < 57; i++) {
    const u = i < 17 ? 21.19 + i * 0.34 : -7.58 - Math.max(0, i - 29) * 0.51
    const w = i < 17 ? 11.45 + Math.cos(i) * 0.32 : 13 + (i < 30 ? (i - 17) * 0.49 : 6.02)
    const [x, z] = clubPoint(u, w)
    plants.shrubs.push(
      x,
      H(x, z) - 0.04,
      z,
      0.49 + 0.31 * Math.sin(i * 18) ** 2,
      6 + (i % 2),
      0.42,
      (i * 0.628) % 1,
      (i * 0.379) % 1,
    )
  }
  plantedTrees(site, local)
  playShelter(site, local, box)
  playYard(site, local, box)
}

function playYard({ H, rod, solid, roof, gravel, strip, footway, plants, roadLookup, petals }, local, box) {
  const blue = 0x267c9d, yellow = 0xe8b444, red = 0xb74c33
  // Worn sand underneath the equipment follows the slope rather than
  // leaving a raised plinth on the downhill side.
  for (const equipment of [playHouse, climbingFrame]) {
    const { u, w, halfWidth: a, halfDepth: b } = equipment
    const h = H(...clubPoint(u, w))
    const p = (x, y, z) => local(u + x, h + y, w + z)
    const pad = [
      [-a - 1, -b], [-a - 0.82, b + 0.65], [-a, b + 1.08], [a, b + 0.81],
      [a + 0.93, b + 0.33], [a + 0.81, -b - 0.6], [a, -b - 1], [-a - 0.52, -b - 0.74],
    ]
    paving(gravel, pad.map(([x, z]) => [...clubPoint(u + x, w + z), x / 4, z / 4]), 0.042, new Color(0xc4ac87), H)
    const house = equipment === playHouse
    if (!house) {
      for (let i = 1; i <= 7; i++) {
        const t = a * (i / 4 - 1)
        rod(p(t, 2.055, -b), p(t, 2.055, b), 0.026, yellow)
      }
    }
    for (const side of [-1, 1]) {
      const x = side * a
      for (const z of [-b, b]) rod(p(x, -0.46, z), p(x, 2.09, z), 0.056, house ? blue : red)
      if (house) {
        for (let i = 0; i < 13; i++)
          box(u + x, h + 0.43, w + (i - 6) * 0.151, 0.046, 1.24, 0.145, i % 4 ? yellow : 0xd69a3e)
        for (const y of [1.07, 2.02]) box(u + x, h + y, w, 0.118, 0.1, 2 * b, blue)
        for (const z of [-b, b]) rod(p(x, 1.54, z), p(x, 2, z * 0.55), 0.042, blue)
        const sheet = [p(0, 2.71, -b - 0.28), p(0, 2.71, b + 0.28),
          p(x * 1.17, 2, b + 0.28), p(x * 1.17, 2, -b - 0.28)]
        solid.face(sheet, 0xa9c0b8)
        roof.face(sheet, undefined, true, 0.025)
        for (const z of [-b - 0.28, b + 0.28]) rod(p(0, 2.71, z), p(x * 1.17, 2, z), 0.054, 0xe4dfc9)
      } else {
        for (let i = 1; i <= 7; i++) {
          rod(p(x, i * 0.286, -b), p(x, i * 0.286, b), 0.031, i % 2 ? yellow : blue)
        }
        rod(p(-a, 2.055, side * b), p(a, 2.055, side * b), 0.045, blue)
      }
    }
  }
  const path = [[15.38, 52.6], [16.62, 54.24], [18.67, 55.84], [25.28, 55.85],
    [29.31, 55.38], [35.79, 56.28], [36.28, 59.1]].map(p => clubPoint(...p))
  strip(footway, path, 0.94, 0.056, 0x988371, 3.9)
  // The verge kerb is low at the turn. Stop it before the service drive.
  for (let i = 0; i < 16; i++) {
    const w = 54.62 + i * 1.36, u = 13.09 - (w - 49.5) * 0.018
    box(u, H(...clubPoint(u, w)) + 0.035, w, 0.16, 0.24, 1.348, 0xaaa393, 0.018)
  }
  for (let i = 0; i < 520; i++) {
    const u = (i % 2 ? 14.32 : 5.76) + (i % 2 ? 0.94 : 2.02) * Math.sin(i * 2.57)
    const [x, z] = clubPoint(u, 64.8 + 10.24 * Math.cos(i * 1.77))
    if (roadLookup.blocked(x, z, null, 0.56)) continue
    const h = H(x, z)
    plants.grass.push(x, h - 0.034, z, 0.22 + 0.066 * Math.sin(i))
    if (i % 3) dandelion(petals, x, h, z, i)
  }
}

// Across Yubileynaya the green and blue boards stop short of the roof.
// Its back faces the lane, with the open side looking into the grounds.
function playShelter({ H, roof: walkable, solid, rod, Batch, surface, scene, plants }, local, box) {
  // See-through mesh inside the verge. Both runs stop before the side drives.
  const net = new Batch()
  for (const [a, b, c, d] of yardFence) {
    const count = Math.ceil(Math.hypot(c - a, d - b) / 2.43)
    function at(t, h) {
      const u = a + ((c - a) * t) / count,
        w = b + ((d - b) * t) / count
      return local(u, H(...clubPoint(u, w)) + h, w)
    }
    for (let j = 0; j <= count; j++) {
      rod(at(j, -0.11), at(j, 1.73), 0.032, 0x485343)
      if (!j) continue
      for (const h of [0.18, 1.64]) rod(at(j - 1, h), at(j, h), 0.014, 0x545c49)
      net.face(
        [at(j - 1, 0.18), at(j, 0.18), at(j, 1.64), at(j - 1, 1.64)],
        0x485446,
        [0, 0, 16, 0, 16, 10, 0, 10],
      )
      for (let k = 0; k < 27; k++) {
        const p = at(j - k / 27, -0.032)
        const x = p.x + 0.63 * Math.sin(k * 7) - 0.25,
          z = p.z + 0.46 * Math.sin(j * 3 + k)
        plants.grass.push(x, H(x, z) - 0.025, z, 0.29 + 0.16 * Math.cos(j + k))
      }
    }
  }
  const weave = surface(64, 64, (c) => {
    c.strokeStyle = '#dadfd4'
    c.lineWidth = 2.45
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(64, 64)
    c.moveTo(64, 0)
    c.lineTo(0, 64)
    c.stroke()
  })
  net.finish(scene, weave, { alphaTest: 0.22, userData: { net: true } })
  const { near, far, lane, yard } = shelter
  const mid = (near + far) / 2,
    span = (yard + lane) / 2
  const y = shelterFloor(H)
  const roof = (u, w, lap = 0) => local(u, y + 2.54 + 0.069 * (u - lane) + lap, w)
  box(span, y - 0.431, mid, yard - lane, 0.862, far - near, 0x797465)
  for (const u of [lane, yard]) {
    for (const w of [near, mid, far]) {
      rod(local(u, y - 0.14, w), roof(u, w), 0.06, 0x225744)
    }
    box(u, roof(u, mid).y - 0.053, mid, 0.128, 0.148, far - near + 0.41, 0x464d47)
  }
  for (const [w0, w1, color, metal] of [
    [near, mid, 0x178058, 0x5c4942],
    [mid, far, 0x206e94, 0x456c73],
  ]) {
    const centre = (w0 + w1) / 2
    const w = w0 === near ? near : far
    const boards = (length, along) => {
      const n = Math.ceil(length / 0.154)
      const step = length / n
      for (let i = 0; i < n; i++) {
        const paint = i % 5 === 0 ? new Color(color).multiplyScalar(0.86) : color
        const a = (i + 0.5) * step
        box(
          along ? lane : lane + a,
          y + 0.88,
          along ? w0 + a : w,
          along ? 0.068 : step - 0.005,
          1.64,
          along ? step - 0.005 : 0.068,
          paint,
        )
      }
    }
    boards(w1 - w0, true)
    boards(yard - lane, false)
    box(lane, y + 1.74, centre, 0.11, 0.087, w1 - w0, 0x284938)
    box(span, y + 1.74, w, yard - lane, 0.087, 0.11, 0x284938)
    box(yard - 0.64, y + 0.394, centre, 0.38, 0.075, w1 - w0 - 0.32, 0x976e40)
    for (const t of [w0 + 0.37, w1 - 0.37]) box(yard - 0.64, y + 0.166, t, 0.3, 0.368, 0.094, 0x564a3b)
    const line = (u, t) => roof(u, t, w1 === far ? 0.054 : 0)
    const panel = (a, b) => [
      line(lane - 0.31, a),
      line(lane - 0.31, b),
      line(yard + 0.31, b),
      line(yard + 0.31, a),
    ]
    const sheet = panel(w0 - 0.22, w1 + 0.22)
    solid.face(sheet, metal)
    walkable.face(sheet, undefined, true, 0.022)
    for (let t = w0 - 0.19; t < w1 + 0.22; t += 0.237)
      rod(line(lane - 0.32, t), line(yard + 0.32, t), 0.022, metal)
  }
}
