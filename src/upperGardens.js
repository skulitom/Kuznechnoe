import * as T from 'three'
import { lakePlan, lanePlan, plotPlan, gardenFences, plotTrees, plotPosts, plotCars, plotDrives } from './upperPlots.js'

// A single batch for the vertical planks. Grain runs from the ground up,
// with slightly different lengths, levels of wear and splits at the top.
export function upperGardens({
  H,
  frame,
  rod,
  cable,
  strip,
  turnoff,
  gravel,
  plants,
  data,
  shade,
  grass,
  shrub,
  clump,
  random: sample,
  scene,
  assets,
  Batch,
  roadLookup,
}) {
  const palings = new Batch()
  for (const { walls } of [...plotPlan(data.buildings), ...lanePlan(data.buildings), ...lakePlan(data.buildings)]) {
    for (const { length, angle, point } of walls) {
      const n = Math.ceil(length / 3)
      for (let i = 0; i < n; i++) shade(...point((length * (i + 0.5)) / n, 0), 3.81, 0.41, 2.36, angle)
    }
  }
  // Keep estimated corner fencing from changing the random layout of the other plots.
  let grain = 35623
  const pick = () => (grain = (Math.imul(grain, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [k, { x, z, length, angle, point, paint, wire, height: fixedHeight }] of gardenFences.entries()) {
    const random = fixedHeight ? pick : sample
    const count = Math.ceil(length / 2.44),
      span = length / count
    const { box, local } = frame(x, 0, z, angle)
    const height = fixedHeight ?? (wire ? 1.026 : 1.014 + 0.32 * random())
    const metal = fixedHeight ? paint : 0x6d6b61
    const foot = (u) => H(...point(u, 0))
    const wood = new T.Color(paint)
    const endGrain = wood.clone().multiplyScalar(0.65)
    const side = [0, 1, 2, 9, 10, 19, 20, 21, 23].includes(k) ? -1 : 1
    const rails = wire ? [0.12, height] : [0.225, height - 0.2]
    for (let j = 0; j <= count; j++) {
      const u = span * j
      const y = foot(u)
      const width = (wire ? 0.067 : 0.115) + (k % 5) * 0.008 // neighbouring fences share their end posts
      // At the crossroads the posts stand behind the boards and end below their tops.
      const back = fixedHeight && !wire
      box(u, y + height * (back ? 0.4 : 0.45), back ? side * 0.12 : 0, width, height + (back ? -0.2 : 0.285), width + 0.04, wire ? metal : endGrain)
      if (!back) box(u, y + height * 0.95 + 0.143, 0, width + 0.036, 0.047, width + 0.072, 0x5a5751)
      if (j === count) break
      const b = u + span
      const y2 = foot(b)
      shade(...point(u + 0.5 * span, 0), span, 0.214, 0.651, angle)
      for (const h of rails) {
        const off = wire ? 0 : side * 0.058
        rod(local(u, y + h, off), local(b, y2 + h, off), wire ? 0.021 : 0.046, wire ? metal : endGrain)
      }
      if (wire) {
        if (fixedHeight) {
          const right = j % 2 === 0
          rod(local(u, y + (right ? 0.14 : height), 0), local(b, y2 + (right ? height : 0.14), 0), 0.022, metal)
          box(u + span / 2, (y + y2) / 2 + height - 0.065, 0, span, 0.11, 0.056, metal)
          for (const h of [0.34, height - 0.24]) box(u, y + h, 0.05, 0.17, 0.068, 0.061, 0x434236)
        }
        // Interlaced diagonals clipped to the end posts.
        const dy = height - 0.12
        for (const dir of [-1, 1])
          for (let p = -dy; p < span; p += 0.168) {
            const a = Math.max(p, 0),
              b = Math.min(p + dy, span)
            const mesh = (v) =>
              local(u + v, y + ((y2 - y) * v) / span + (dir > 0 ? 0.12 + v - p : height - v + p), 0)
            cable(mesh(a), mesh(b), 0x777876)
          }
        continue
      }
      const n = Math.round(span / 0.117)
      for (let i = 0; i < n; i++) {
        const gap = fixedHeight ? 0.002 : 0.005
        const a = u + (i * span) / n + gap,
          b = a + span / n - 2.2 * gap
        const t = foot((a + b) / 2),
          level = t + height + (random() - 0.5) * 0.049
        const h = t + 0.019 + 0.038 * random(),
          d = 0.013 * (random() - 0.5)
        const tone = wood.clone().multiplyScalar(fixedHeight ? 1.05 + random() * 0.5 : 0.945 + random() * 0.95)
        const du = random() * 0.85,
          dv = random() * 0.4
        const dx = du + 0.066
        const uv = [du, dv, dx, dv, dx, dv + 0.6, du, dv + 0.6]
        palings.face(
          [local(a, h, d), local(b, h, d), local(b, level, d), local(a, level + 0.012, d)],
          tone,
          uv,
        )
        if (random() < 0.23) {
          const crack = a + 0.026 + 0.033 * random()
          palings.face(
            [
              local(crack, level, d + 0.002),
              local(crack + 0.005, level, d + 0.002),
              local(crack + 0.009, level - 0.16 * random(), d + 0.002),
            ],
            endGrain,
            uv.slice(0, 6),
            [0, 1, 2],
          )
        }
      }
      // Weeds grow in patches around the post feet, avoiding openings.
      for (let i = 0; i < 22; i++) {
        const [a, b] = point(u + random() * span, (random() - 0.5) * 1.46)
        if (!roadLookup.blocked(a, b, null, 0.24))
          plants.meadow.push(a, H(a, b) - 0.017, b, 0.115 + random() ** 2 * 0.326)
      }
      if (!fixedHeight && j > 0 && random() < 0.31) {
        const [a, b] = point(u, (random() - 0.5) * 1.6)
        if (!roadLookup.blocked(a, b, null, 0.9)) clump(a, b, 0.66, 0.7 + random() * 1.11, 7)
      }
    }
    if ([0, 2, 7, 9, 12, 17, 21, 24, 26].includes(k)) {
      const u = [7, 17, 24].includes(k) ? 0.349 : length - 0.35,
        y = foot(u) + 0.845
      box(u, y, -side * 0.069, 0.375, 0.346, 0.147, k % 3 === 0 ? 0x346280 : 0x47574f)
      box(u, y + 0.19, -side * 0.074, 0.402, 0.054, 0.166, 0x5c5a59)
      box(u, y + 0.103, -side * 0.147, 0.246, 0.029, 0.021, 0x161519)
      box(u, y - 0.085, -side * 0.148, 0.035, 0.037, 0.024, 0xb4b1a1)
    }
  }
  const boards = palings.finish(scene, assets.concrete_wall_004, {}, true)
  boards.material.bumpMap = assets.concrete_wall_004
  boards.material.bumpScale = 0.038

  for (const line of plotDrives) strip(turnoff, line, 1.81, 0.064, 0xc6baa7, 3.6)
  // Worn gravel between the asphalt edge and the gates and parking spaces.
  for (const [a, b, w] of [
    [[-264.8, -468.7], [-257.2, -472.87], 6.74],
    [[-255.29, -419], [-248.37, -422.83], 6.96],
    [[-263.65, -457.2], [-275.35, -455.42], 3.61],
    [[-288.94, -452.71], [-274.66, -455.37], 4.07],
    [[-306, -479.6], [-298.1, -489.01], 2.44],
    [[-275.85, -491.99], [-301.16, -483.56], 3.51],
    [[-257.17, -426.74], [-262.63, -428.04], 2.51],
    [[-287.87, -539.07], [-276.31, -542.81], 6.12],
    [[-263.38, -457.8], [-255.81, -459.13], 3.43],
    [[-232.09, -482.5], [-231.45, -485.96], 4.31],
  ])
    strip(turnoff, [a, b], w, 0.058, 0xbdaf9b, 4.6)
  for (const [x, z, a] of plotCars) {
    const { local } = frame(x, 0, z, a)
    const ends = [-3, 3].map((u) => {
      const p = local(u, 0, 0)
      return [p.x, p.z]
    })
    strip(gravel, ends, 2.71, 0.067, 0x96897b, 4.76)
  }
  for (const [j, t] of plotTrees.entries()) {
    const [x, z] = t
    plants.trees.push(t)
    if (j % 3 === 1) clump(x, z, 1.45, 1.81, 13)
    grass(x, z, 4.53, 4.02, 78)
  }
  for (const [x, z, h] of [
    [-252, -443.15, 1.78],
    [-262.2, -411.7, 1.58],
    [-276.9, -440.7, 2.42],
    [-283.6, -448.2, 1.6],
    [-250.74, -501.17, 1.18],
    [-306.1, -523.49, 2.32],
    [-299.5, -528.03, 1.69],
    [-304.8, -552.3, 2.81],
    [-267.1, -512.53, 2.23],
    [-237.2, -475.34, 1.38],
    [-283.5, -470.2, 1.79],
    [-250.5, -448.1, 1.71],
    [-221.3, -462.72, 1.62],
    [-240.3, -514, 2.26],
    [-249, -528.1, 1.24],
  ]) {
    clump(x, z, 2.16, h, 24)
  }
  for (const [x, z, a] of [
    [-244.65, -449.73, -0.23],
    [-281.7, -475.6, 1.31],
    [-261.82, -492.71, 1.32],
    [-232.1, -504.23, 1.25],
    [-267, -532.4, -0.29],
  ]) {
    const { local } = frame(x, 0, z, a)
    for (let i = 0; i < 3; i++) {
      const v = i * 1.12
      const ends = [0, 5.3].map((u) => {
        const p = local(u, 0, v)
        return [p.x, p.z]
      })
      strip(gravel, ends, 0.835, 0.036, 0x736045, 2.09)
      for (let j = 0; j < 12; j++) {
        const p = local(j * 0.437 + 0.1, 0, v + (sample() - 0.5) * 0.33)
        shrub(p.x, p.z, 0.31 + sample() * 0.54, 5 + i)
      }
    }
  }

  roadsideUtility(plotPosts, -0.305, { frame, H, rod, cable, shade })
}
export function roadsideUtility(posts, angle, { frame, H, rod, cable, shade }) {
  const wires = []
  for (const [j, [x, z, lit = j % 2 === 0, lean]] of posts.entries()) {
    const { box, local: upright, lamp } = frame(x, H(x, z), z, j < 2 && posts === plotPosts ? -0.19 : angle)
    const local = lean ? (u, h, v) => upright(u + lean * h / 7.4, h, v) : upright
    if (lean) {
      // An old timber pole, bound with wire to a short concrete stub.
      rod(local(0, 0.25, 0), local(0, 7.5, 0), 0.115, 0x7b7062)
      box(-0.2, 0.55, 0, 0.17, 1.9, 0.2, 0x938f85)
      for (const h of [0.6, 1.3]) rod(local(0, h - 0.03, 0), local(0, h + 0.03, 0), 0.135, 0x4b463f)
      rod(local(-0.75, 7.05, 0), local(0.75, 7.05, 0), 0.05, 0x5f574c)
    } else {
      box(0, 3.58, 0, 0.185, 7.81, 0.193, 0x8b8980)
      box(0, 0.37, 0, 0.232, 1.07, 0.249, 0x757368)
      for (const h of [1.65, 5.68, 6.45, 7.24]) box(0, h, 0, 0.22, 0.047, 0.218, 0x524e47)
      box(0, 7.051, 0, 1.496, 0.092, 0.108, 0x524f4a)
    }
    shade(x, z, 0.78, 0.29)
    if (lit) lamp([0, 5.69, 0], [1.95, 6.49, 0], 0.82)
    for (const [k, [u, h]] of [
      [-0.592, 7.09],
      [0.58, 7.09],
      [-0.113, 6.45],
    ].entries()) {
      const shift = lean ? lean * h / 7.4 : 0
      box(u + shift, h + 0.083, 0, 0.048, 0.183, 0.045, 0x544d44)
      for (const m of [0, 0.064]) box(u + shift, h + 0.132 + m, 0, 0.124, 0.039, 0.109, 0xaea692)
      const end = local(u, h + 0.173, 0)
      const start = wires[k]
      if (start) {
        let prev = start
        for (let i = 1; i <= 11; i++) {
          const t = i / 11,
            p = start.clone().lerp(end, t)
          p.y -= t * (1 - t) * (k === 2 ? 3.45 : 2.49)
          cable(prev, p, 0x343334)
          prev = p
        }
      }
      wires[k] = end
    }
  }
}
