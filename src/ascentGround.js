import { ascents, forty, north, bankWalks, utilityPoles, treads } from './novostroyekAscent.js'
import { rear, retaining, retainingHeight } from './novostroyekPlan.js'
import { roadsidePine } from './novostroyekWing.js'

const { sin, cos } = Math
const black = 0x393535,
  enamel = 0xd6d6c8

function stairs({ frame, rod, apron }) {
  for (const [i, t] of treads.entries()) {
    const { local: p, box } = frame(t.x, t.top, t.z, t.a)
    const u = t.w / 2,
      w = t.d / 2
    box(0.0075, -0.249, 0, t.w - 0.015, 0.434, t.d - 0.055, 0x736f66)
    box(0.0058, -0.049, 0, t.w - 0.0185, 0.071, t.d, 0x8c877c)
    const off = i * 0.137
    apron.face(
      [p(-u, 0, -w), p(-u, 0, w), p(u - 0.006, 0, w), p(u - 0.006, 0, -w)],
      i % 5 === 0 ? 0x988e86 : 0xa59f96,
      [off, 0, off, 0.52, off + 0.25, 0.52, off + 0.25, 0],
    )
    apron.face(
      [p(-u - 0.001, -0.204, -w), p(-u - 0.001, -0.204, w), p(-u - 0.001, 0, w), p(-u - 0.001, 0, -w)],
      0x726961,
      [off, 0, off, 0.52, off + 0.06, 0.52, off + 0.06, 0],
    )
    // Irregular pale patches on the edges of the smaller stair.
    if (i >= forty.count) {
      for (const s of [-1, 1]) {
        const start = 0.05 + 0.12 * (1 + sin(i * 2.7 + s))
        const lip = (v) => p(-u + 0.01 + v, 0.004, s * (w - 0.026 - 0.025 * sin(i + v * 41)))
        const tip = (v) => p(-u + 0.01 + v, 0.004, s * (w - 0.128 - 0.067 * sin(i + v * 17)))
        for (let j = 0; j < 5; j++) {
          const a = start + j * 0.055,
            b = a + 0.055
          apron.face([lip(a), lip(b), tip(b), tip(a)], 0xe1ded1, [0.2, 0, 0.23, 0, 0.23, 0.1, 0.2, 0.1])
        }
      }
    }
  }
  for (const f of ascents) {
    const { local: p, box } = frame(f.x, f.low, f.z, f.a)
    const long = f === forty
    for (const s of [-1, 1]) {
      const w = s * (f.width / 2 - 0.042)
      const rail = (i, d = 0) => p(f.run * (i + 0.5), 0.935 + f.rise * (i + 1) - d, w)
      let prev = 0
      const end = f.count - (long ? 2 : 1)
      for (let i = 0; i <= end; i++) {
        if (i % 2 && i !== end) continue
        const h = f.rise * (i + 1),
          u = f.run * (i + 0.5)
        const light = long && (i <= 2 || i >= 14)
        box(u, h + 0.017, w, 0.119, 0.037, 0.098, 0x51483e)
        rod(p(u, h, w), rail(i), long ? 0.027 : 0.021, light ? enamel : black)
        if (light) rod(p(u, h + 0.025, w), p(u, h + 0.11 + (i % 3) * 0.046, w), 0.028, 0x645449)
        if (i) {
          rod(rail(prev), rail(i), long ? 0.036 : 0.028, long && i > 12 ? enamel : black)
          if (long) rod(rail(prev, 0.445), rail(i, 0.445), 0.016, black)
        }
        prev = i
      }
    }
  }
}

function poles({ H, frame, cable, rod }) {
  const { local: p } = frame(0, 0, 0, 0)
  const [hill, lane] = utilityPoles.map(([x, z, h], i) => {
    const y = H(x, z)
    const at = (k) => p(x + (i ? -0.049 : 0.026) * k, y + k, z + 0.011 * k)
    rod(at(-0.24), at(h), 0.124, i ? 0x645344 : 0x8d8a7f)
    if (!i) rod(at(-0.16), at(1.38), 0.129, enamel)
    for (const b of [1.36, h - 0.35, h - 0.12]) rod(at(b), at(b + 0.063), 0.133, black)
    return at(h - 0.21)
  })
  const wire = (a, b, drop) => {
    let prev = a
    for (let i = 1; i <= 20; i++) {
      const t = i / 20,
        point = a.clone().lerp(b, t)
      point.y -= drop * 4 * t * (1 - t)
      cable(prev, point, 0x312f31)
      prev = point
    }
  }
  wire(lane, hill, 1.3)
  wire(lane, p(1243.41, 28.77, -12.16), 0.78)
  wire(lane, p(1221.7, 28.32, -4.55), 1.24)
  wire(hill, p(1236.96, 30.65, 23.63), 1.67)
}

export function ascentGround(ctx) {
  const { H, frame, rod, strip, footway, downhill, apron, plants } = ctx
  stairs(ctx)
  poles(ctx)
  for (const [line, width] of bankWalks) {
    strip(footway, line, width, .044, 0xb29983, 3.1)
    // Small, broken clumps around the shortcuts. Keep clear of the
    // landings and the bar car park, which has no grassy shoulder.
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1]
      const dx = line[i][0] - x, dz = line[i][1] - z
      const len = Math.hypot(dx, dz)
      for (const s of [-1, 1]) {
        for (let t = .11; t < len; t += .19) {
          if (sin(2.76*t + x) + cos(4.8*t + z*s) < .11) continue
          const v = s * (.5*width + .18 + .16*sin(37*t + z))
          const X = x + (dx*t - dz*v)/len, Z = z + (dz*t + dx*v)/len
          const u = forty.along(X,Z)
          if (u < -11 || u > 33 || Math.abs(forty.across(X,Z)) < 1 || Z < 7 && X < 1217) continue
          plants.grass.push(X, H(X,Z) - .021, Z, .092 + .108*sin(21*t + x)**2)
        }
      }
    }
  }
  // Turnouts keep the mouths of the steps free of parked cars.
  strip(
    downhill,
    [
      [1224.6, -40.88],
      [1233.24, -37.29],
      [1244.1, -34.28],
    ],
    7.6,
    0.049,
    0x988477,
    4.6,
  )
  strip(
    downhill,
    [
      [1229.8, -13.94],
      [1235.2, -12.4],
      [1243.9, -9.1],
    ],
    12.1,
    0.053,
    0xb19889,
    5.2,
  )
  strip(downhill, [rear.point(8, 4.63), rear.point(13.48, 4.63)], 10.2, 0.06, 0xaa9285, 5)
  strip(
    downhill,
    [
      [1208.4, 44.91],
      [1213.51, 47.08],
    ],
    4.92,
    0.054,
    0xac9380,
    4.9,
  )
  const { box, local: q } = frame(retaining.x, 0, retaining.z, retaining.a)
  for (let i = 0; i < 5; i++) {
    const v = ((i - 2) * retaining.d) / 5
    const y = retainingHeight(i)
    box(0.01, y - 1.6, v, 0.304, 3.2, retaining.d / 5 - 0.016, 0x89867b)
    box(0, y + 0.024, v, 0.383, 0.077, retaining.d / 5 - 0.016, 0x9b978b)
    apron.face(
      [
        q(-0.164, y - 3.2, v - 0.949),
        q(-0.164, y, v - 0.949),
        q(-0.164, y, v + 0.949),
        q(-0.164, y - 3.2, v + 0.949),
      ],
      0x918b80,
      [0, 0, 0, 1, 0.6, 1, 0.6, 0],
    )
  }
  // Shrubby edging to the wooded descent, open on the path axis.
  const shrub = (x, z, h, i) => plants.shrubs.push(x, H(x, z) - 0.068, z, h, 5 + (i % 3), 0.43, 0.59, 0.51)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 78; i++) {
      const u = 0.12 + i * 0.153,
        v = side * (2.53 + 0.48 * sin(i * 4.39) + 1.66 * (1 + cos(i * 2.4)))
      const gap = side === -1 && u > 7
      shrub(...north.point(u, v), (gap ? 0.84 : 1.14) + 0.28 * cos(i * 0.42) + 0.14 * sin(i * 6.48), i)
    }
    for (const [u, v, h] of [
      [1.31, 3.95, 8.6],
      [4.44, 2.61, 7.82],
      [7.39, 3.82, 10.28],
      [9.86, 2.32, 7.1],
      [11.57, 4.8, 8.5],
    ]) {
      const [x, z] = north.point(u + side * 0.304, (v + (side === -1 && u > 7 ? 1 : 0)) * side)
      plants.trees.push([x, z, h, side === 1 ? 1 : 3])
    }
    for (let i = 0; i < 57; i++) {
      const u = i * 0.612,
        v = side * (5.8 + 1.41 * sin(i * 1.43) + 1.63 * sin(i * 2.33) ** 2)
      shrub(...forty.point(u, v), 0.82 + 0.53 * cos(i * 5.1), i)
    }
  }
  for (let i = 0; i < 58; i++)
    shrub(...rear.point(15.55 + 0.37 * sin(i), 1.45 + i * 0.165), 1.7 + 0.68 * sin(i * 2.65), i)
  for (const [u, v, h] of [
    [14.59, 3.63, 7.24],
    [15.2, 6.03, 8.33],
    [13.92, 8.62, 6.81],
  ])
    plants.trees.push([...rear.point(u, v), h, 1])
  for (const [u, v, h] of [
    [4.3, 4.98, 12.39],
    [12.26, 4.83, 14.2],
    [20.68, 6.07, 13.12],
    [32.89, -4.98, 10.61],
    [39.71, 3.91, 11.47],
    [39.42, -4.53, 10.45],
  ]) {
    roadsidePine({ H, frame, rod, plants }, ...forty.point(u, v), h, u)
  }
}
