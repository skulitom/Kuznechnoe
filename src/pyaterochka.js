import { installMarket } from './marketInterior.js'
import * as T from 'three'
import { deliveryYard } from './deliveryYard.js'
import {
  market, shopFloor, marketApron, marketLift, marketLawns, marketVerge, windowSteps, serviceApron, lobby,
} from './novostroyekPlan.js'
import { paving, roadSections } from './paving.js'
import { outlineDistance } from './ridgeClearings.js'
import { shopBays } from './shopApproaches.js'
import { marketSigns, steelSheets } from './streetPaint.js'

const { sin, cos, PI } = Math

// A low precast kerb with a worn arris. Both sides meet at the same
// section on a bend, even where the ground falls away to the yard.
function lawnKerb(line, apron, H) {
  const sections = roadSections(line.map(([u, v]) => market.point(u, v)), 0.075)
  const profile = [[-0.072, -0.015], [-0.072, 0.136], [-0.058, 0.152],
    [0.058, 0.152], [0.072, 0.136], [0.072, -0.015]]
  const course = (a, b, t) => profile.map(([offset, lift]) => {
    const x = a.x + (b.x - a.x) * t + offset * (a.nx + (b.nx - a.nx) * t)
    const z = a.z + (b.z - a.z) * t + offset * (a.nz + (b.nz - a.nz) * t)
    return [x, H(x, z) + lift, z]
  })
  const cap = edge => apron.face(edge, 0x817c71,
    profile.flatMap(([offset, lift]) => [.16 + offset, .02 + lift]),
    [0, 1, 4, 0, 4, 5, 1, 2, 3, 1, 3, 4])
  let previous = course(sections[0], sections[1], 0)
  if (line === marketVerge) cap(previous)
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i]
    const length = Math.hypot(b.x - a.x, b.z - a.z)
    const count = Math.ceil(length / 1.04)
    for (let j = 1; j <= count; j++) {
      const next = course(a, b, j / count)
      const stone = [0xaaa598, 0xbbb6aa, 0xb4afa3, 0xbcb7ae][(i + j) % 4]
      const end = length / count * .48
      for (let k = 0; k < profile.length - 1; k++) {
        const tint = k === 0 || k === 4 ? 0x817c71 : k === 2 ? stone : 0xc9c3b8
        apron.face([previous[k], previous[k + 1], next[k + 1], next[k]], tint,
          [.12, 0, .21, 0, .21, end, .12, end])
      }
      previous = next
    }
  }
  if (line === marketVerge) cap(previous)
}

function plantLawns(plants, H) {
  // Use the actual kerb outlines as the planting mask. Leave a scuffed
  // margin for feet, and vary the length of the grass in clumps.
  for (let i = 0; i < 1950; i++) {
    const u = -7.24 + 5.2 * ((i * .754877666) % 1)
    const v = -17 + 15.1 * ((i * .569840291) % 1)
    if (!marketLawns.some(ring => outlineDistance(ring, u, v) > .18)) continue
    const [x, z] = market.point(u, v)
    const y = H(x, z)
    const h = .175 + .044 * sin(2.63 * u + v) + .048 * cos(v * 2) + .059 * sin(i * 7.52)
    plants.grass.push(x, y - .025, z, h)
    if (i % 4 === 1) plants.meadow.push(x, y - .034, z, h + .082)
    if (i % 15 === 0 && h > .16) plants.flowers.push(x, y - .024, z, h + .054)
  }
}

// Four grey doors and two landings on the 2019 street elevation. The
// threshold details and hinges are estimates. The apron falls along the row.
export function serviceEntrances(p, box, rod, H) {
  const steel = 0x717773
  for (const [u, width, y, doors] of [
    [20.86, 1.835, -.187, [20.87]],
    [26.63, 6.384, -.423, [24.57, 26.313, 28.441]],
  ]) {
    for (const x of doors) {
      box(x, y + 1.082, .094, 1.081, 2.152, .148, 0x888887)
      box(x, y + 1.076, .166, .978, 2.087, .087, 0xcdceca)
      box(x, y + .021, .175, 1.09, .042, .257, steel)
      box(x, y + .129, .209, .954, .17, .018, 0xb2b6b4)
      for (const h of [.299, 1.847]) {
        box(x - .463, y + h, .211, .124, .091, .018, 0x989b97)
        rod(p(x - .49, y + h - .077, .219), p(x - .49, y + h + .077, .219), .021, steel)
      }
      box(x, y + 2.167, .21, 1.16, .061, .32, 0xf1eeea)
      box(x, y + 2.125, .358, 1.16, .036, .024, steel)
      box(x + .371, y + .973, .216, .063, .252, .019, 0x4a4a47)
      const point = (h, z) => p(x + .371, y + h, z)
      for (const h of [.914, 1.06]) rod(point(h, .222), point(h, .293), .015, steel)
      rod(point(.914, .293), point(1.06, .293), .017, 0x424643)
      box(x, y + 2.544, .157, .164, .098, .223, 0x8d8f89)
      box(x, y + 2.522, .263, .137, .071, .039, 0xd8ddda)
    }
    // Two equal runs between the landing and the forecourt. The old
    // first tread was only 5 mm below the slab, leaving one huge last drop.
    const end = 1.548, run = .299, front = end + 2 * run
    const ground = H(...market.point(u, front)) + marketLift - shopFloor
    const rise = (y - ground) / 3
    box(u, y - .233, .785, width, .466, 1.526, 0x877f76)
    for (let j = 1; j <= 2; j++) {
      const h = y - j * rise, w = end + j * run
      box(u, h - .32, w - run / 2, width, .60, run, 0x87827f)
      box(u, h - .024, w - run / 2 + .012, width + .022, .048, run + .016, 0xa69e95)
    }
    for (const x of [u - width / 2 + .037, u + width / 2 - .037]) {
      const at = (w, h) => p(x, y + h, w)
      for (const [w, drop] of [[.23, 0], [1.46, 0], [front - .088, 2 * rise]]) {
        rod(at(w, -drop), at(w, .906 - drop), .024, steel)
        rod(at(w, -drop), at(w, .048 - drop), .043, 0x575c5b)
      }
      for (const h of [.448, .906]) {
        rod(at(.23, h), at(1.46, h), .024, steel)
        rod(at(1.46, h), at(front - .088, h - 2 * rise), .024, steel)
      }
    }
  }
}

export function pyaterochka({
  scene,
  assets,
  Batch,
  surface,
  frame,
  rod,
  gravel,
  apron,
  H,
  asphalt,
  tops,
  strip,
  solid,
  cable,
  plants,
}) {
  const { local: p, box } = frame(market.x, shopFloor, market.z, market.a)
  const L = market.w,
    D = market.d
  const art = new Batch()
  const panels = new Batch()
  const face = (pt, x, y, w, h, l, t, r, b, colour = 0xffffff) => {
    const a = l / 2048,
      c = r / 2048,
      d = 1 - b / 1024,
      e = 1 - t / 1024
    art.face([pt(x, y), pt(x, y + h), pt(x + w, y + h), pt(x + w, y)], colour, [a, d, a, e, c, e, c, d])
  }
  const red = 0xbc172b,
    lime = 0x65af35,
    green = 0x378230,
    trim = 0xd8ddda,
    steel = 0x717773
  const front = (v) => (u, y) => p(u, y, v)
  const pave = (points, batch, dy, col, project = market.point, holes = []) => {
    const vectors = ring => ring.map(([x, y]) => new T.Vector2(x, y))
    const idx = T.ShapeUtils.triangulateShape(vectors(points), holes.map(vectors))
    const path = [points, ...holes].flat().map(([u, v]) => [...project(u, v), u / 6.72, v / 6.72])
    const colour = new T.Color(col)
    for (const tri of idx) paving(batch, tri.map((i) => path[i]), dy, colour, H)
  }
  // These pull-ins are already in world metres. Clip their edges to the
  // same height grid as the drives, including the steep return by No. 4.
  const world = (x, z) => [x, z]
  for (const bay of shopBays) pave(bay.ring, bay.asphalt ? asphalt : gravel, bay.lift, bay.tint, world)
  pave(marketApron, asphalt, marketLift, 0x827e7b, market.point, marketLawns)
  for (const lawn of marketLawns) lawnKerb([...lawn, lawn[0]], apron, H)
  lawnKerb(marketVerge, apron, H)
  plantLawns(plants, H)

  // A short level landing and worn concrete treads beside the last windows.
  const stairs = windowSteps
  for (let i = 0; i < stairs.count; i++) {
    const start = i === 0 ? stairs.start : stairs.top + (i - 1) * stairs.run
    const end = stairs.top + i * stairs.run
    const y = stairs.level - shopFloor - i * stairs.rise
    const pt = (x, d, lift = 0) => p(x, y + lift, -d)
    const w = -stairs.width, t = .18 + (end - start) * .45
    // Join the tread to its riser and return, with no coplanar box lids.
    if (i === 0) apron.face([pt(0, start), pt(w, start), pt(w, start, -.18), pt(0, start, -.18)],
      0x88847c, [.08, .18, .93, .18, .93, .28, .08, .28])
    apron.face([pt(0, start), pt(w, start), pt(w, end), pt(0, end)],
      0xaba89e, [.08, .18, .93, .18, .93, t, .08, t])
    apron.face([pt(0, end), pt(w, end), pt(w, end, -.35), pt(0, end, -.35)],
      0x88847c, [.08, .18, .93, .18, .93, .34, .08, .34])
    apron.face([pt(w, start), pt(w, end), pt(w, end, -.56), pt(w, start, -.56)],
      0x817e77, [.18, .21, t, .21, t, .46, .18, .46])
    box(w / 2, y - .009, -end, stairs.width + .008, .031, .046, 0xb4b0a6)
  }
  pave(serviceApron, asphalt, marketLift, 0x736e6b)
  pave(
    [
      marketVerge.at(-1),
      [6.45, 6.07],
      [7.24, 11.65],
      [-5.23, 11.22],
      [-5.08, 6.96],
      [-5.02, 6.16],
    ],
    gravel,
    marketLift,
    0x968576,
  )

  pave(
    [
      [29.94, -17.83],
      [29.94, 7.76],
      [37.81, 6.62],
      [39.71, -4.2],
      [33.06, -6.7],
      [32.69, -8.16],
      [32.69, -17.83],
    ],
    asphalt,
    0.061,
    0x8a8281,
  )
  const kerb = (u, v, a, b) => {
    const A = market.point(u, v),
      B = market.point(a, b)
    const n = Math.ceil(Math.hypot(u - a, v - b) / 1.18)
    for (let j = 0; j < n; j++) {
      const pt = (t) => [A[0] + ((B[0] - A[0]) * t) / n, A[1] + ((B[1] - A[1]) * t) / n]
      strip(apron, [pt(j), pt(j + 0.991)], 0.134, 0.129, 0xbdb4a7, 1.24)
    }
  }

  kerb(3.1, 5.967, 6.45, 6.07)
  kerb(6.45, 6.07, 7.13, 10.46)
  kerb(35.6, 7.27, 38.42, 6.91)
  kerb(32.69, -8.16, 32.69, -21.22)
  kerb(32.69, -21.22, 30.07, -21.22)
  kerb(30.07, -21.22, 30.07, -30.51)
  kerb(13.67, -27.38, 0.56, -26.76)
  for (let i = 0; i < 760; i++) {
    const u = 33.19 + 8.38 * (0.5 + 0.5 * sin(i * 23.81))
    const v = -26.6 + 17.44 * (0.5 + 0.5 * cos(i * 4.94))
    if (Math.abs(v + 11.13 - (u - 31.05) * 0.207) < 1.05) continue
    const [x, z] = market.point(u, v)
    const h = H(x, z)
    plants.meadow.push(x, h - 0.034, z, 0.207 + 0.069 * sin(i * 1.73))
    if (i % 8 === 1) plants.flowers.push(x, h - 0.039, z, 0.201 + 0.051 * sin(i))
    if (i % 17 === 0 && u < 35.81 && v < -12.2)
      plants.shrubs.push(x, h - 0.06, z, 0.49 + 0.16 * cos(i), 6, 0.36, 0.62, 0.49)
  }
  deliveryYard({ frame, rod, H, panels, solid, tops, cable, scene, Batch, surface })
  // Continuous plinth, sheet joints, raised seams and a metal parapet.
  // Leave the sales floor hollow and keep the original roof and foundation.
  box(L / 2, -0.595, -D / 2, L - 0.09, 1.17, D - 0.08, 0x716965)
  box(L / 2, 5.36, -D / 2, L - 0.09, 0.66, D - 0.08, 0x716965)
  tops.face([p(0, 5.71, 0), p(L, 5.71, 0), p(L, 5.71, -D), p(0, 5.71, -D)], 0xadafaa)
  for (const [ox, oz, angle, width] of [
    [0, 0, 0, L],
    [0, -D, PI / 2, D],
    [L, 0, -PI / 2, D],
    [L, -D, PI, L],
  ]) {
    const base = p(ox, 0, oz)
    const { local: q, box: b } = frame(base.x, base.y, base.z, market.a + angle)
    const side = angle === PI / 2
    const count = width === L ? 5 : 3
    const bay = width / count
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < 5; j++) {
        const tint = [0xc9cdcd, 0xa5aaae, 0xd6d8d7, 0xa9aeb1, red][j]
        const cut = angle === 0 && i === 0 && j < 2 ? lobby[1] : 0
        // The panel face is at +44 mm. Recess its solid backing to the
        // wall line without changing the inner face at -72 mm.
        b((i + 0.5) * bay + cut / 2, 0.623 + j * 1.183, -0.036, bay - cut - 0.012, 1.179, 0.072, tint)
        const x = i * bay + cut + 0.007,
          r = (i + 1) * bay - 0.007,
          y = 0.034 + j * 1.183,
          v = j / 5,
          u = (i % 3) * 0.237
        const skin = (x, y) => q(x, y, 0.044)
        panels.face([skin(x, y), skin(x, y + 1.179), skin(r, y + 1.179), skin(r, y)], tint, [
          u,
          v,
          u,
          v + 0.2,
          u + 1,
          v + 0.2,
          u + 1,
          v,
        ])
      }
      b(i * bay, 2.44, 0.052, 0.139, 4.84, 0.097, 0xd8dada)
      b(i * bay, 5.343, 0.056, 0.041, 1.13, 0.048, 0x85222c)
      b((i + 0.5) * bay, -0.116, 0.03, bay, 0.271, 0.086, 0xb8bfc0)
      b((i + 0.5) * bay, -0.961, -0.061, bay, 1.473, 0.127, 0x856f65)
    }
    const start = angle === 0 ? lobby[1] : 0
    b((width + start) / 2, 0.043, 0.068, width - start, 0.037, 0.092, 0x969798)
    b(width / 2, 5.977, 0, width + 0.157, 0.081, 0.214, 0x797c7a)
    b(width / 2, 4.759, 0.057, width, 0.034, 0.071, 0x82232b)
    for (let k = 0; k < width - 0.61; k += 3.73) {
      rod(q(k + 0.47, 5.931, 0.037), q(k + 0.47, 6.025, 0.41), 0.024, 0x434549)
      b(k + 0.47, 5.989, 0.428, 0.221, 0.126, 0.155, 0x383e40)
      b(k + 0.47, 5.927, 0.429, 0.191, 0.018, 0.112, 0xcecbb6)
    }
    for (const m of [0.084, width - 0.084]) {
      b(m, 2.403, 0.059, 0.157, 4.81, 0.109, trim)
      rod(q(m, 0.136, 0.138), q(m, 4.768, 0.138), 0.072, 0xc9cfce)
      rod(q(m, 0.136, 0.138), q(m, 0.019, 0.271), 0.069, trim)
      for (let j = 0; j < 4; j++) b(m, 0.35 + j * 1.17, 0.135, 0.153, 0.046, 0.16, 0x939a98)
    }
    if (angle !== 0 && !side) continue
    const pane = (a, start, n, stickers) => {
      const w = 1.178
      b(a + (n * w) / 2, start + 0.59, 0.062, n * w + 0.099, 1.257, 0.09, trim)
      for (let j = 0; j < n; j++) {
        const u = a + w * j
        b(u + w * 0.5, start + 0.58, 0.116, 1.088, 1.104, 0.036, 0x353631)
        const v = 519 + j * 379
        face(
          (x, y) => q(x, y, 0.166),
          u + 0.066,
          start + 0.054,
          1.046,
          1.061,
          v,
          528,
          v + 369,
          stickers ? 1012 : 732,
          0xffffff,
        )
        b(u, start + 0.589, 0.148, 0.041, 1.131, 0.105, 0xbcbebd)
      }
      // Close the last glazed light at the free end of each ribbon.
      b(a + n * w, start + .589, .148, .041, 1.131, .105, 0xbcbebd)
      b(a + (n * w) / 2, start + 1.23, 0.153, n * w + 0.265, 0.049, 0.279, trim)
      b(a + (n * w) / 2, start - 0.043, 0.137, n * w + 0.093, 0.049, 0.229, 0xb6bab8)
    }
    for (let i = side ? 0 : 1; i < (side ? 3 : 4); i++) pane(i * bay + 0.694, 2.407, i === 3 ? 3 : 4, !side)
    pane(side ? 2 * bay + 0.694 + 2 * 1.178 : bay + 0.694, 1.193, 2, false)
    for (let k = 0; k < 2; k++) {
      const u = width - 1.214 - k * 2.26
      b(u, 4.064, 0.063, 0.232, 0.229, 0.118, 0xe1e0d9)
      for (let j = 0; j < 4; j++) b(u, 4.006 + j * 0.041, 0.127, 0.181, 0.022, 0.019, steel)
    }
  }
  serviceEntrances(p, box, rod, H)
  // Fan coils and top lights visible above the parapet.
  for (const u of [18.47, 23.37]) {
    box(u, 5.922, -9.051, 2.574, 0.462, 1.391, 0xc8c5ba)
    for (let i = 0; i < 12; i++) box(u - 0.946 + i * 0.171, 6.172, -9.05, 0.098, 0.044, 0.946, 0x777974)
  }
  const badge = (u, y, v, r) => {
    // Support the projecting roundels on the fascia and canopy.
    const wall = v > 4 ? 4.11 : .044
    for (const dy of [-.21, .21]) rod(p(u, y + dy, wall), p(u, y + dy, v - .124), .067, steel)
    rod(p(u, y, v - 0.129), p(u, y, v), r * 0.96, 0xcfcdc6)
    face(front(v + 0.013), u - r, y - r, r * 2, r * 2, 0, 1, 502, 503)
  }
  badge(8.865, 5.292, 0.299, 0.722)
  badge(29.544, 5.317, 0.309, 0.644)
  for (const x of [10.04, 11.435, 12.83, 14.225])
    box(x, 5.347, .111, .042, .86, .139, 0x85222c)
  face(front(0.186), 9.669, 4.778, 4.888, 1.202, 517, 38, 2038, 459)
  const mid = (lobby[0] + lobby[1]) / 2
  // Green glazed wind lobby. The two sliding leaves, mullions, rubber
  // seals and threshold sit in front of the reflected glass.
  box(2.292, -0.17, 2.018, 4.762, 0.34, 4.087, 0xada89d)
  box(2.292, 3.497, 1.995, 4.872, 1.044, 4.231, lime)
  box(2.292, 2.972, 1.995, 4.871, 0.065, 4.228, 0x40782d)
  box(2.292, 2.921, 3.362, 1.539, 0.064, 0.235, 0xe2e6d9)
  box(2.292, 4.059, 1.995, 4.842, 0.094, 4.208, 0x969e94)
  tops.roof?.awning(p, 2.292, 4.106, 1.995, 4.842, 4.208)
  for (const u of [0.094, 4.493]) {
    box(u, 1.494, 3.736, 0.134, 2.989, 0.138, green)
    box(u, 0.063, 3.736, 0.21, 0.127, 0.224, steel)
    box(u, 2.901, 3.736, 0.198, 0.086, 0.191, 0x356927)
    for (let s of [-1, 1]) box(u + s * 0.079, 0.084, 3.825, 0.022, 0.104, 0.024, 0x535553)
  }
  for (let k = 1; k < 10; k++) {
    const along = 2.292 + (k - 5) * 0.4872
    box(along, 3.496, 4.111, 0.014, 1.034, 0.016, 0x538f32)
    for (const x of [-0.145, 4.729]) box(x, 3.496, 1.995 + (k - 5) * 0.4231, 0.014, 1.034, 0.014, 0x538f32)
  }
  box(mid, 0.012, 3.355, 2.068, 0.024, 1.018, 0x353536)
  for (let j = 0; j < 16; j++) box(mid, 0.025, 2.91 + j * 0.059, 1.978, 0.006, 0.017, 0x676360)
  badge(2.268, 3.501, 4.275, 0.545)
  // Nested trolleys, with two exposed casters and a red handle.
  for (let j = 0; j < 3; j++) {
    const v = 0.437 + j * 0.297,
      u = 4.031
    for (let s of [-1, 1]) {
      const x = u + s * 0.287
      rod(p(x, 0.19, v), p(x, 0.919, v + 0.88), 0.019, steel)
      rod(p(x, 0.19, v), p(x, 0.19, v + 0.804), 0.02, steel)
      for (let i = 0; i < 4; i++)
        rod(p(x, 0.448 + i * 0.101, v), p(x, 0.464 + i * 0.127, v + 0.767), 0.01, 0xa7b1b4)
      for (let i = 0; i < 9; i++)
        rod(p(x, 0.45, v + i * 0.09), p(x, 0.764 + i * 0.012, v + i * 0.09), 0.009, steel)
      for (let w of [v, v + 0.78]) rod(p(x - 0.036, 0.102, w), p(x + 0.036, 0.102, w), 0.072, 0x2d2d2c)
    }
    rod(p(u - 0.316, 0.923, v + 0.888), p(u + 0.316, 0.923, v + 0.888), 0.025, red)
  }
  // Avoid transparent fringes around lettering and badge edges.
  panels.finish(scene, steelSheets(surface))
  const signs = marketSigns(surface)
  art.finish(scene, signs, { alphaTest: 0.41 })
  return installMarket(scene, surface, signs, assets)
}
