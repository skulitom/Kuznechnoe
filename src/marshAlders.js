import { marshBed, marshLevel } from './railMarsh.js'

// Multi-stem clumps on the raised margins. The foot of the bridge,
// path to the crossing and long view north stay open between them.
export const bankClumps = [
  [268.04, -105.17, 6.82],
  [266.27, -106.69, 5.37],
  [264.1, -105.23, 3.01],
  [262.18, -107.39, 4.67],
  [258.33, -112.88, 4.75],
  [255.41, -118.57, 3.98],
  [253.14, -122.76, 4.71],
  [249.82, -128.19, 3.64],
  [246.21, -136.98, 4.11],
  [265.05, -98.72, 1.71],
  [267.1, -98.81, 4.15],
  [268.3, -96.14, 5.88],
  [270.78, -92.3, 4.74],
  [273.03, -90.4, 4.25],
  [276.61, -90.51, 5.66],
  [279.02, -94.82, 7.67],
  [279.8, -97.44, 5.23],
  [279.61, -101.85, 6.05],
  [280.72, -103.25, 4.75],
  [280.26, -102.84, 2.16],
  [281.89, -104.74, 1.55],
  [278.14, -111.68, 3.82],
  [277.71, -116.38, 4.96],
  [277.37, -121.82, 4.57],
  [277.08, -125.11, 6.68],
  [277.54, -129.15, 3.42],
  [276.66, -132.2, 6.72],
  [267.74, -109.96, 5.35],
  [264.32, -112.78, 4.54],
  [261.97, -115.59, 5.12],
  [259.54, -119.05, 4.31],
  [255.34, -124.74, 4.25],
  [250.65, -132.17, 4.84],
  [247.02, -140.18, 4.11],
  [244.26, -146.09, 4.23],
  [276.78, -114.7, 5.75],
  [276.43, -117.85, 5.75],
  [276.2, -123, 5.96],
  [274.89, -133.94, 6.53],
  [273.61, -139.55, 6.74],
  [271.66, -147.05, 5.23],
]
export function marshAlders({ frame, H, level, rod, cable, plants }) {
  let seed = 2151
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  for (const [x, z, h] of bankClumps) {
    const base = marshBed(x, z, H(x, z))?.y ?? level(x, z)
    const { local } = frame(x, base, z, 0)
    plants.posts.push(x, base + h, z, .14)
    const leaves = []
    for (let n = 0; n < 7; n++) {
      const a = 2.4 * n + rand() * 0.61
      const height = h * (0.62 + 0.38 * rand())
      const reach = 0.37 + height * rand() * 0.37
      const bark = [0x463e33, 0x534b41, 0x413d36][n % 3]
      let p = local(Math.sin(a) * 0.23, -0.14, Math.cos(a) * 0.23)
      for (let i = 1; i <= 6; i++) {
        const t = i / 6,
          r = 0.23 + reach * t
        const q = local(Math.sin(a) * r + 0.25 * rand(), height * t, Math.cos(a) * r + 0.24 * rand())
        rod(p, q, (0.01 + 0.034 * (1 - t)) * Math.min(1, h / 4.6), bark)
        p = q
        if (i < 2) continue
        const angle = a + (rand() - 0.5) * 4.86
        const reach2 = 0.23 + rand() * 0.66
        const end = p.clone()
        end.x += Math.sin(angle) * reach2
        end.z += Math.cos(angle) * reach2
        end.y += 0.27 + rand() * 0.55
        cable(p, end, bark)
        for (let k = 0; k < 3; k++) {
          const tip = end.clone()
          tip.x += rand() * 0.55 - 0.275
          tip.z += rand() * 0.55 - 0.275
          tip.y += 0.18 + rand() * 0.28
          cable(k === 2 ? p.clone().lerp(end, 0.35) : end, tip, bark)
          // Fine lateral shoots form the silhouette against the winter sky.
          // Vary the tips without changing the seeded summer canopy.
          if (i < 6 && k !== 1) {
            const theta = angle + (k ? -1.2 : 1.2) + t
            const fork = tip.clone()
            fork.x += 0.22 * Math.cos(theta)
            fork.z += 0.22 * Math.sin(theta)
            fork.y += 0.09 + 0.07 * Math.cos(2 * a)
            cable(end.clone().lerp(tip, 0.46), fork, bark)
          }
        }
        if (i % 2 === 0) {
          const crown = (1.05 + rand() * 0.97) * Math.min(1, height / 3.1)
          leaves.push([end.x, end.y - 0.39 * crown, end.z, crown])
        }
      }
    }
    plants.trees.push([x, z, h, 1, 0, leaves])
  }
  // On the south side the low, arching brush reaches over the pool.
  // Anchor each fan at the foot of a standing alder. The opening
  // between the two banks runs almost all the way to the end of the ice.
  for (const [x, z, reach, drift] of [
    [268.3, -96.14, 5.15, -.75], [270.78, -92.3, 3.64, 1.9],
    [273.03, -90.4, 2.39, 1.37], [276.61, -90.51, -1.43, .64],
    [279.02, -94.82, -2.54, 1.62], [279.8, -97.44, -2, .45],
  ]) {
    const y = marshBed(x, z, H(x, z))?.y ?? level(x, z)
    const { local } = frame(x, y, z, 0)
    for (let i = 0; i < 9; i++) {
      const dx = reach * (.32 + rand() * .68)
      const dz = drift + 4 * (rand() - .5)
      const lift = .16 + rand() * 1.18
      const bark = i % 2 ? 0x4e4337 : 0x372f2b
      let p = local(0, -.12, 0)
      for (let j = 1; j <= 6; j++) {
        const t = j / 6
        const q = local(dx * t, lift * t + .26 * Math.sin(t * 3.9), dz * t + rand() * .18)
        if (j < 4) rod(p, q, .027 - .004 * j, bark)
        else cable(p, q, bark)
        for (const sign of [-1, 1]) {
          const twig = q.clone()
          twig.x += dx * (.04 + rand() * .17)
          twig.y += rand() * .76 - .18
          twig.z += sign * (.09 + rand() * .43)
          cable(p, twig, bark)
          const bud = twig.clone()
          bud.y += rand() * .29
          bud.x += .24 * sign
          cable(p.clone().lerp(twig, .56), bud, bark)
        }
        p = q
      }
    }
  }
  // Fallen birches just below the spoil ridge.
  for (const [x, z, reach, offset] of [
    [278.06, -113.86, 2.57, 1.96],
    [277.36, -120.7, 5.68, -3.15],
  ]) {
    const y = (a, b) => Math.max(marshLevel, marshBed(a, b, H(a, b))?.y ?? H(a, b))
    const { local } = frame(x, 0, z, 0)
    const root = local(0, y(x, z) + 0.32, 0)
    const top = local(-reach, y(x - reach, z + offset) + 0.083, offset)
    for (let i = 0; i < 9; i++) {
      const p = root.clone().lerp(top, i / 9)
      const q = root.clone().lerp(top, (i + 1) / 9)
      rod(p, q, 0.079 - i * 0.005, i % 4 === 2 ? 0x746859 : 0xb1a999)
      if (i > 3) {
        const tip = p.clone()
        tip.x -= 0.27
        tip.y += rand() * 0.61
        tip.z += rand() - 0.53
        rod(p, tip, 0.017, 0x837766)
      }
    }
  }
}
