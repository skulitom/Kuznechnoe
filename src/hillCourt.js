import { benchAngle, hillPlay, hillPoint as place, hillSlide, hillSwing, movingPart } from './playgroundPlan.js'
import { wholeTree } from './treePlacement.js'

// Local axes parallel to the edges of OSM 32956092. The equipment and
// planting are approximations. Keep way 1304723641 open across the sand.
const { hut, swing, seeSaw, sand, roundabout } = hillPlay
export const seats = [place(-8.6, -10, 1.571), place(8.7, -4, -1.571), place(5.55, 11.65)]
const trees = [
  [-290.25, -419.18, 13.34, 1],
  [-295.8, -424, 15.12, -3, 5.8],
  [-285.42, -422.4, 9.89, 2],
  [-293.9, -401.34, 11.73, 1],
  [-295.75, -394.7, 12.7, -2, 3.12],
  [-299.1, -392.71, 8.9, 1],
  [-290.85, -385.1, 13.17, 0],
  [-285.77, -378, 9.12, 2],
  [-316.39, -445.7, 8.9, 2],
  [-319.92, -441.6, 12.34, 1],
  [-320.8, -460.4, 10.29, -3, 3.98],
  [-343.69, -419.61, 13.75, 1],
  [-337.3, -433.97, 12.32, 2],
  [-338.47, -417, 8.35, 1],
  [-339.94, -422.21, 8.7, 2],
  [-326.82, -410.4, 6.67, 1],
  [-340.42, -429.41, 12.8, 1],
  [-283.6, -442.41, 12.39, -2, 4.12],
]
// 186276 faces the gable of 9. In 186281 a silver crossover is parked
// across the turning area at 17. Leave the marked wire gate accessible.
export const hillCars = [
  [-324.93, -417.32, -0.82, 0x502e37, 'suv', 0.096],
  [-346.66, -419.17, 0.603, 0x92999f, 'suv', 0.096],
  [-316.56, -413.7, 0.66, 0x8f8c84, 'car', 0.094],
  [-298.92, -418.8, 2.14, 0x42535a, 'wagon'],
]
export function hillObstacles(at) {
  at(hut)(0, 0, 1.36, 1.36)
  at(hut)(1.85, 0, 2.44, 0.73)
  at(hut)(-1.18, 0, 1.07, 0.82)
  for (const u of [-2.06, 2.06]) at(swing)(u, 0, 0.11, 2.25)
  for (const u of [-0.92, 0.92]) at(swing)(u, 0, 0.62, 0.31)
  at(seeSaw)(0, 0, 3.2, 0.44)
  at(sand)(0, 0, 2.44, 2.44)
  at(roundabout)(0, 0, 2.05, 2.05)
}

export function hillCourt({
  frame,
  rod,
  solid,
  H,
  tops,
  shade,
  plants,
  grass,
  clump,
  shrub,
  pad,
  gravel,
  asphalt,
  strip,
  random,
  roadLookup,
}) {
  const yellow = 0xdcb447,
    blue = 0x316c89,
    green = 0x487d5b,
    red = 0xb44d38,
    iron = 0x4c514e,
    wood = 0x977048,
    steel = 0x949898
  function fixture([x, z, a], r, d) {
    const { local, box, hinge } = frame(x, H(x, z) + 0.015, z, a)
    const tube = (p, q, t, col) => rod(local(...p), local(...q), t, col)
    const panel = (ps, col, exposed = true) =>
      (exposed ? tops : solid).face(
        ps.map((p) => local(...p)),
        col,
        null,
        ps.length === 3 ? [0, 1, 2] : undefined,
      )
    shade(x, z, r, 0.39, d, a)
    return { local, box, tube, panel, hinge }
  }
  for (const bench of seats) {
    const { box, tube, panel } = fixture(bench, 2.22, 1.02)
    for (const u of [-0.71, 0.71]) {
      tube([u, -0.22, -0.16], [u, 0.431, -0.16], 0.033, iron)
      tube([u, -0.22, 0.18], [u, 0.427, 0.18], 0.033, iron)
      tube([u, 0.406, -0.16], [u, 0.81, 0.31], 0.025, iron)
      tube([u, 0.412, -0.238], [u, 0.412, 0.244], 0.028, iron)
      tube([u, 0.408, 0.174], [u, 0.943, 0.334], 0.025, iron)
    }
    for (let i = 0; i < 4; i++) box(0, 0.466, -0.182 + 0.124 * i, 1.87, 0.058, 0.11, wood)
    for (let i = 0; i < 3; i++) box(0, 0.652 + 0.113 * i, 0.227 + 0.035 * i, 1.87, 0.105, 0.051, 0x8c5f38)
    for (let j = 0; j < 4; j++) {
      const w = -0.182 + 0.124 * j
      panel(
        [
          [-0.935, 0.496, w - 0.054],
          [-0.935, 0.496, w + 0.054],
          [0.935, 0.496, w + 0.054],
          [0.935, 0.496, w - 0.054],
        ],
        wood,
      )
    }
  }
  // Timber tower, inclined access ladder and rolled stainless chute.
  {
    const { tube, box, panel } = fixture(hut, 2.86, 2.32)
    for (const w of [-0.602, 0.602]) {
      for (const u of [-0.602, 0.602]) {
        box(u, 1.25, w, 0.096, 2.99, 0.096, blue)
        box(u, 0.13, w, 0.116, 0.32, 0.116, iron)
      }
      box(0, 2.052, w, 1.18, 0.1, 0.102, yellow)
      box(0, 1.412, w, 1.18, 0.121, 0.092, green)
      for (let j = 0; j < 7; j++) box((j - 3) * 0.151, 1.733, w, 0.124, 0.58, 0.055, j % 2 ? 0x558c62 : green)
      const z = Math.sign(w) * 0.425
      tube([-1.73, 0.08, z], [-0.64, 1.25, z], 0.052, red)
      tube([-1.73, 0.76, z], [-0.64, 1.99, z], 0.025, yellow)
      for (const u of [0, 1])
        tube([-1.73 + 1.09 * u, 0.04 + 1.21 * u, z], [-1.73 + 1.09 * u, 0.76 + 1.23 * u, z], 0.023, red)
    }
    for (const step of hillSlide.steps) box(...step, wood)
    box(...hillSlide.deck, wood)
    for (let i = 0; i < 4; i++) {
      const k = (u, w) =>
        [
          [u, w],
          [-w, u],
          [-u, -w],
          [w, -u],
        ][i]
      const r = (u, w, y) => {
        const [x, z] = k(u, w)
        return [x, y, z]
      }
      const roof = i % 2 ? 0x9c392a : 0xbc4835
      panel([r(-0.8, 0.8, 2.71), r(0.8, 0.8, 2.71), [0, 3.34, 0]], roof)
      tube(r(-0.8, 0.8, 2.71), r(0.8, 0.8, 2.71), 0.055, red)
      tube(r(-0.8, 0.8, 2.71), [0, 3.34, 0], 0.028, roof)
    }
    for (let i = 0; i + 1 < hillSlide.chute.length; i++) {
      const q = (j, z, y = 0) => [hillSlide.chute[j][0], hillSlide.chute[j][1] + y, z]
      panel([q(i, -0.32), q(i, 0.32), q(i + 1, 0.32), q(i + 1, -0.32)], 0xc0c7c6)
      for (const w of [-0.32, 0.32]) {
        panel([q(i, w), q(i, w, 0.144), q(i + 1, w, 0.144), q(i + 1, w)], blue, false)
        tube(q(i, w, 0.15), q(i + 1, w, 0.15), 0.025, steel)
      }
    }
    for (const w of [-0.29, 0.29]) tube([2.7, -0.19, w], [2.7, 0.232, w], 0.034, iron)
  }
  {
    const stand = fixture(swing, 3.45, 1.95), { box, tube } = stand
    tube([-2.21, 2.467, 0], [2.21, 2.467, 0], .058, blue)
    for (const k of [-1, 1]) {
      for (const j of [-1, 1]) {
        tube([k * 2.06, -.214, j * 1.188], [k * 2.06, 2.51, 0], .049, green)
        box(k * .92 + j * .276, 2.46, 0, .071, .147, .157, yellow)
      }
      tube([k * 2.06, .91, -.703], [k * 2.06, .91, .703], .033, green)
      movingPart(stand, hillSwing(k), [k * .92, 2.414, 0], [1, 0, 0], () => {
        for (const j of [-1, 1]) {
          const x = k * .92 + j * .276
          tube([x, 2.414, 0], [x, .511, -.055], .011, steel)
          tube([x, .835, -.05], [x, .484, .115], .01, steel)
        }
        box(k * .92, .501, 0, .602, .062, .3, iron)
        box(k * .92, .536, 0, .541, .023, .271, wood)
      })
    }
  }
  {
    const stand = fixture(seeSaw, 2.58, 1), { box, tube } = stand
    for (const k of [-1, 1]) box(0, .168, k * .167, .22, .698, .089, blue)
    tube([0, .49, -.25], [0, .49, .25], .05, iron)
    movingPart(stand, 'seesaw', [0, .49, 0], [0, 0, 1], () => {
      for (const k of [-1, 1]) {
        box(k * 1.38, .593, 0, .416, .059, .36, red)
        tube([k * 1.033, .53, 0], [k * 1.033, .916, 0], .024, green)
        tube([k * 1.033, .91, -.209], [k * 1.033, .91, .209], .028, green)
        box(k * 1.46, .405, 0, .22, .155, .202, iron)
      }
      box(0, .49, 0, 3.18, .149, .205, yellow)
    })
  }
  {
    const stand = fixture(roundabout, 1.94, 1.94), { tube, box } = stand
    tube([0, -.12, 0], [0, .935, 0], .093, iron)
    // Fixed hand wheel: the four riders pull against the central spindle.
    for (let i = 0; i < 32; i++) {
      const rim = j => [.343 * Math.cos(j * Math.PI / 16), .941, .343 * Math.sin(j * Math.PI / 16)]
      tube(rim(i), rim(i + 1), .023, yellow)
      if (!(i % 8)) tube([0, .914, 0], rim(i), .022, blue)
    }
    const p = (i, r, h) => [r * Math.cos(Math.PI * i / 8), h, r * Math.sin(Math.PI * i / 8)]
    movingPart(stand, 'roundabout', [0, 0, 0], [0, -1, 0], () => {
      for (let i = -8; i <= 8; i++) {
        const v = i * .116
        box(0, .192, v, 1.96 * Math.sqrt(1 - v * v), .048, .114, i % 2 ? wood : 0x9e764c)
      }
      for (let i = 0; i < 16; i++) {
        tube(p(i, 1, .19), p(i + 1, 1, .19), .039, blue)
        if (i % 4) continue
        tube(p(i, .908, .193), p(i, .908, .898), .025, red)
        tube(p(i, .908, .898), p(i, .43, .816), .026, yellow)
        tube(p(i, .43, .816), p(i, .43, .215), .024, red)
        tube(p(i, .908, .898), p(i + 2, .908, .898), .024, red)
        tube(p(i + 2, .908, .898), p(i + 2, .908, .21), .024, red)
        const angle = benchAngle(i / 4)
        for (const end of [i, i + 2]) tube(p(end, .908, .543), p(end, .61, .543), .026, red)
        for (const r of [.595, .739]) box(...p(i + 1, r, .586), .135, .046, .617, i % 8 ? blue : yellow, angle)
        box(...p(i + 1, .838, .79), .039, .142, .681, wood, angle)
      }
    })
  }
  {
    const { box, panel } = fixture(sand, 2.38, 2.31)
    for (const k of [-1, 1]) {
      box(k * 1.135, 0.117, 0, 0.104, 0.289, 2.19, blue)
      box(0, 0.117, k * 1.135, 2.368, 0.289, 0.104, green)
      box(k * 1.135, 0.263, 0, 0.213, 0.036, 2.05, red)
      box(0, 0.263, k * 1.135, 2.47, 0.036, 0.213, yellow)
    }
    box(0, 0.062, 0, 2.19, 0.198, 2.19, 0xc9af7c)
    panel(
      [
        [-1.09, 0.164, -1.09],
        [-1.09, 0.164, 1.09],
        [1.09, 0.164, 1.09],
        [1.09, 0.164, -1.09],
      ],
      0xc9af7c,
    )
  }

  // Unmarked turning aprons. Drape each corner over the same triangles
  // that carry the road and the wheels.
  for (const [x, z, a] of hillCars) {
    const { local } = frame(x, 0, z, a)
    const pt = (u, w) => {
      const p = local(u, 0, w)
      return [p.x, p.z]
    }
    pad(gravel, [pt(-2.79, -1.5), pt(2.53, -1.25), pt(2.38, 1.48), pt(-2.92, 1.43)], 0.063, 0x94938e)
  }
  for (const [index, quad] of [
    [
      [-324.87, -408.31],
      [-319.33, -413.81],
      [-313, -412.28],
      [-321.9, -405.48],
    ],
    [
      [-294.52, -436.07],
      [-289.21, -443.9],
      [-285.93, -439.66],
      [-288.79, -435.6],
    ],
    [
      [-263.71, -426.3],
      [-262.69, -429.74],
      [-257.12, -430.76],
      [-254.87, -420.5],
    ],
  ].entries())
    pad(asphalt, quad, 0.061 + index * 0.001, 0x858482)
  strip(
    gravel,
    [
      [-326.8, -410.3],
      [-323.93, -415.7],
      [-323.9, -419.98],
    ],
    2.25,
    0.058,
    0xb8ad9b,
    4.65,
  )
  // Worn strip along the kerb under the birches at 17.
  strip(
    gravel,
    [
      [-355.84, -413.94],
      [-349.93, -423.03],
      [-330, -453.24],
    ],
    0.93,
    0.06,
    0x928c81,
    4,
  )
  const [x, z, a] = [-356.5, -424.2, -0.978]
  const { local, box } = frame(x, 0, z, a)
  for (let i = 0; i < 49; i++) {
    const u = 0.47 + i * 0.925
    if (Math.abs(u - 8.57) < 1.73 || Math.abs(u - 31.84) < 1.77) continue
    const p = local(u, 0, 4.43)
    box(u, H(p.x, p.z) + 0.035, 4.43, 0.91, 0.146, 0.16, i % 4 === 0 ? 0x73716b : 0x918e83)
  }
  // Irregular undergrowth on the bank. Don't plant through the path or
  // in the doorway aprons, even where the road turns tightly.
  for (const [x, z, h, type, lift = 0] of trees) {
    plants.trees.push(wholeTree(x, z, h, type, lift))
  }
  for (const args of [
    [-290.46, -422.3, 10.1, 12.6, 1495],
    [-293.67, -397.9, 9.9, 21.5, 1614],
    [-292, -389.49, 13, 12, 1183],
    [-278.1, -424, 12, 8, 969],
    [-263.9, -434.84, 9.4, 12, 668],
    [-315.4, -444.92, 11, 13, 1359],
    [-326.5, -427.1, 8.2, 9.1, 1226],
    [-334.42, -425, 10.73, 10.47, 1461],
    [-344.82, -436.42, 12, 9.2, 675],
  ])
    grass(...args)
  for (const [x, z, r, h] of [
    [-296.94, -398, 1.93, 2.26],
    [-291, -402.4, 1.68, 1.5],
    [-291.66, -410.2, 2.37, 2.26],
    [-293.4, -422.8, 1.73, 1.26],
    [-290.6, -419.4, 1.83, 1.8],
    [-285.9, -425.4, 1.64, 1.7],
    [-300, -410.3, 1.2, 1.67],
    [-291.4, -391.54, 1.6, 1.53],
    [-310.25, -440.24, 1.68, 1.73],
    [-315.98, -442.1, 1.89, 2.78],
    [-318.54, -449, 1.96, 1.74],
    [-319, -456, 1.76, 2.28],
    [-333.7, -424.14, 2.2, 1.31],
    [-338.43, -421.2, 2.06, 2.61],
    [-339.83, -414.6, 2.31, 1.86],
    [-318.16, -416.86, 1.34, 2.97],
    [-320.55, -421.1, 1.27, 1.98],
    [-327.49, -420.1, 1.27, 1.15],
    [-331.3, -424.62, 1.71, 1.38],
  ])
    clump(x, z, r, h)
  for (const [x, z, a, b, h] of [
    [-348.7, -432.95, -341.54, -443.61, 1.06],
    [-347.39, -432.83, -340.24, -443.47, 1.13],
    [-353.63, -423.31, -351.14, -427.22, 0.55],
    [-342.82, -436.74, -327.56, -460.42, 0.94],
    [-327.31, -419.75, -334.31, -428.54, 0.86],
    [-327.34, -420.09, -321.74, -422.95, 0.71],
    [-325.52, -427.84, -316.15, -441.7, 0.85],
    [-306.94, -416.7, -298.64, -428.92, 0.51],
  ]) {
    const n = Math.ceil(Math.hypot(x - a, z - b) * 3)
    for (let i = 0; i < n; i++) {
      const u = x + ((a - x) * i) / n + 0.4 * (random() - 0.5),
        v = z + ((b - z) * i) / n + 0.4 * (random() - 0.5)
      if (!roadLookup.blocked(u, v, null, 0.67)) shrub(u, v, h * (0.8 + 0.5 * random()))
    }
  }
}
