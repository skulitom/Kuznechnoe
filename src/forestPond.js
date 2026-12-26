import * as T from 'three'
import { roadsidePine } from './novostroyekWing.js'
import { pondTrails, pondPaths, pondPoles, pondHuts, pondFences, northTrack, southTrack, pondRoad } from './forestPondPlan.js'

// The brace shadows fall on the outside of the curve. Follow the change
// in bearing, so each crossarm bisects the wires leading into the bend.
function poleLine({ H, rod, cable, frame }) {
  let previous
  for (const [i, [x, z]] of pondPoles.entries()) {
    const [a, b] = pondPoles[i - 1] || [x, z]
    const [u, v] = pondPoles[i + 1] || [x, z]
    const angle = Math.atan2(v - b, u - a)
    const { local: p, box } = frame(x, H(x, z), z, angle)
    const colour = 0x958e80
    rod(p(0, -0.25, 0), p(0, 8.56, 0), 0.126, colour)
    if (i === 2 || i === 3 || i === 8) {
      const foot = p(0.72, 0, -2.28)
      foot.y = H(foot.x, foot.z) - 0.18
      rod(foot, p(0, 6.51, -0.094), 0.117, colour)
      for (const y of [6.02, 6.36]) box(0, y, -0.105, 0.32, 0.072, 0.56, 0x4c4a44)
    }
    box(0, 7.76, 0, 0.126, 0.105, 2.22, 0x453f3a)
    const pins = [-1, 0, 1].map((side, k) => {
      const h = side ? 8.07 : 8.8
      const pin = p(0, h, side * 0.936)
      if (side) rod(p(0, 7.053, 0), p(0, 7.72, side * 0.79), 0.024, 0x524c43)
      rod(p(0, h - 0.31, side * 0.936), pin, 0.028, 0x433f3c)
      for (const dy of [0.05, 0.112]) {
        rod(p(0, h - dy, side * 0.936), p(0, h - dy - 0.046, side * 0.936), 0.075, 0x4d615c)
      }
      if (previous) {
        let from = previous[k]
        for (let j = 1; j <= 10; j++) {
          const t = j / 10
          const next = previous[k].clone().lerp(pin, t)
          next.y -= t * (1 - t) * Math.hypot(x - a, z - b) * 0.078
          cable(from, next, 0x393934)
          from = next
        }
      }
      return pin
    })
    previous = pins
  }
}

export function forestPond(ctx) {
  const { H, plants, rocks, roadLookup } = ctx
  poleLine(ctx)
  let seed = 2753
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const occupied = [...pondHuts, ...pondFences]
  const free = (x, z, margin) => !roadLookup.blocked(x, z, null, margin) &&
    !pondTrails.blocked(x, z, null, margin) && H(x, z) > 13.6 &&
    (x < 1965 || z < 103 || !occupied.some(p => p.contains(x, z, margin)))

  // Granite follows the cross slope. Use the same rock instances for
  // movement and rendering, including the steps on the forest path.
  function block(x, z, a, r, d, h) {
    const c = Math.cos(a), s = Math.sin(a)
    const dx = (H(x + r, z) - H(x - r, z)) / (2 * r)
    const dz = (H(x, z + r) - H(x, z - r)) / (2 * r)
    const transform = new T.Matrix4().set(
      c*r, 0, -s*d, x,
      (c*dx + s*dz)*r*0.64, h, (c*dz - s*dx)*d*0.64, H(x, z) - 0.22*h,
      s*r, 0, c*d, z,
      0, 0, 0, 1,
    )
    rocks.push([transform])
  }
  for (const slab of [
    [1925, 21, 0.73, 5.2, 3.3, 2.46], [1933, 29, 0.78, 5.9, 3.8, 2.12],
    [1938, 37, 0.89, 3.3, 2.25, 1.83], [1943, 29, 1.12, 6.2, 4.3, 2.5],
    [1949, 45, 0.8, 3.61, 2.91, 1.08], [1953, 58, -0.49, 5.38, 3.8, 1.46],
    [1913, 47, -0.21, 4.82, 3.1, 1.15], [1920, 55, 0.74, 4, 2.85, 0.89],
    [1929, 241, -0.84, 4.14, 3.51, 2.68], [1933, 245.1, -0.27, 3.33, 2.6, 1.78],
    [1925.6, 246.4, -0.55, 2.14, 1.51, 1.01], [1940, 239, 0.18, 4.73, 3.8, 2.47],
    [1930, 258, 0.21, 4.08, 2.69, 2.67], [1937, 255, -0.12, 3.89, 2.08, 1.46],
    [1948, 253, -0.66, 2.6, 1.72, 1.32], [1923, 267, 1.46, 2.06, 1.68, 1.93],
    [1955, 187, 0.41, 3.72, 2.68, 2.48], [1960, 190, 0.5, 2.25, 1.51, 1.54],
    [1998, 168, 0.53, 1.45, 1.16, 0.91], [1980, 166, 0.16, 2.07, 1.25, 0.73],
  ]) block(...slab)

  // The exposed outside shoulder is lined with broken blocks. Leave
  // small gaps around the pole feet and both mouths of the tracks.
  for (let i = 0; i < 49; i++) {
    const z = 21 + i * 1.47
    const x = (z < 42 ? 1920.7 + (z - 21) * 0.66 : 1934.6 + 5.9 * Math.min(1, (z - 42) / 22)) + rand() * 1.7
    const r = 0.4 + rand() * 0.79
    if (!free(x, z, r * 0.71) || pondPoles.some(([a, b]) => Math.hypot(x - a, z - b) < 1.42)) continue
    block(x, z, 0.77 + rand(), r, r * 0.68, r * (0.47 + rand() * 0.66))
  }
  for (const [x, z, height] of [
    [1898, 24.7, 17], [1902, 26.4, 12.4], [1916, 13.9, 16.8], [1938, 19, 14.1],
    [1953, 38.4, 11.3], [1945.5, 83, 15.6], [1920, 77, 14.7], [1919.2, 118, 16.5],
    [1938, 144, 13.9], [1918.3, 168, 17.6], [1936.1, 184.9, 14.4],
    [1926.3, 228.2, 12.9], [1925, 243.1, 16.8], [1928.5, 255, 15.4],
    [1934.8, 241, 14.3], [1939.4, 254.1, 13.6], [1948, 241, 12.8], [1953, 249.5, 15.5],
    [1967, 156, 15], [2005, 163, 13.2], [2028, 201, 12.3], [2013, 214, 14.2],
  ]) {
    rand() // so that everything planted later stays where it was
    roadsidePine(ctx.plants, x, z, height)
  }

  function brush(x, z, h) {
    plants.shrubs.push(x, H(x, z) - 0.09, z, h, 4 + Math.floor(rand() * 4), rand(), rand(), rand())
  }
  // Young evergreens on the inside of the bend.
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 11; i++) {
      const x = 1822 + i * 6.16 + row * 2.5
      plants.trees.push([x, -10 + (x - 1808) * 0.396 + row * 5.23 + rand(), 2.47 + rand() * 2.2, -1 - i % 3])
    }

  for (const [line, width] of [[pondRoad, 3.35], [northTrack, 1.5], [southTrack, 1.4], ...pondPaths.map(line => [line, 0.78])]) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z
      const length = Math.hypot(dx, dz)
      if (x > 2135) break
      for (let j = 0; j < length * 5; j++) {
        const t = rand(), off = (rand() < 0.5 ? 1 : -1) * (width + 0.32 + 11 * rand() ** 2)
        const a = x + t * dx - dz * off / length, b = z + t * dz + dx * off / length
        if (!free(a, b, 0.18)) continue
        const y = H(a, b)
        const open = a < 1978 && b < 84
        if (Math.abs(off) > width + 3 && !open && j % 13 === 0 && free(a, b, 2.29)) {
          plants.trees.push([a, b, 4.7 + rand() * 8, Math.floor(rand() * 7) - 3])
        } else if (Math.abs(off) > width + 1.1 && rand() < (open ? 0.1 : 0.46)) {
          brush(a, b, (0.6 + rand() * 1.45) * (open ? 0.58 : 1))
        } else if (j % 6 === 0) {
          const r = 0.1 + rand() ** 2 * 0.37
          block(a, b, rand() * 6.28, r, 0.77 * r, 0.59 * r)
        } else plants.meadow.push(a, y - 0.042, b, 0.16 + rand() * 0.28)
      }
    }
  }
  // Breaking up the edge of the two tracks with grass and loose scree
  // keeps the view through the open junction distinct from the climb.
  for (const [cx, cz, dx, dz, count] of [
    [1934, 55, 26, 22, 2400], [1930, 247, 20, 16, 2100], [1991, 154, 25, 14, 1200],
    [2014, 119, 26, 24, 930], [2036, 191, 15, 30, 900], [2037, 242, 23, 19, 730],
  ]) {
    for (let j = 0; j < count; j++) {
      const x = cx + (2 * rand() - 1) * dx, z = cz + (2 * rand() - 1) * dz
      if (!free(x, z, 0.29)) continue
      const density = Math.sin(1.63*x + 0.47*z) + 0.51*Math.sin(0.9*z - x)
      if (density < -0.53) continue
      plants.meadow.push(x, H(x, z) - 0.036, z, 0.13 + 0.164*rand() + density*0.066)
      if (j % 9 === 0 && z < 90) {
        const r = 0.04 + rand() ** 2 * 0.36
        block(x, z, rand() * 6, r, r * 0.73, r * 0.59)
      }
    }
  }
  // Dense alder pockets on the long bank opposite the cultivated plots.
  for (let i = 0; i < 730; i++) {
    const x = 1946 + rand() * 89, z = 155 + rand() * 62
    const h = H(x, z)
    if (h < 13.61 || h > 15.43 || !free(x, z, 1.6)) continue
    if (x > 1971 && x < 1995 && z < 174) continue
    if (i % 8 === 0) plants.trees.push([x, z, 4.32 + rand() * 4, i % 3])
    else brush(x, z, 0.47 + rand() * 1.47)
  }
}
