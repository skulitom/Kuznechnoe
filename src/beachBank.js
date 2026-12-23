import * as T from 'three'
import { sandTrack, beachReeds } from './shoreAccess.js'
import { vergePoint, vergeRise } from './okunovkaVerge.js'
import { slabs } from './beachStone.js'

// The shallow, reedy west lip of the swimming beach. Positions are estimated
// from the bend in the mapped shore, looking west from the centre of the sand.
export const clump = [-839.8, -1512.95]
export const driftwood = [-837.4, -1513.5]
// A sawn log on the other side of the narrow offcut (January 2017).
export const sawnLog = [-843.35, -1517.1]

export function beachBank({ H: terrain, frame, rod, shadow, rocks, plants, tops, roadLookup, scene, Batch }) {
  const H = (x, z) => terrain(x, z) + vergeRise(x, z)
  let seed = 3127
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const up = new T.Vector3(0, 1, 0)
  const stone = (x, z, w, h, d, angle) => {
    const m = new T.Matrix4().compose(
      new T.Vector3(x, H(x, z) - h * 0.16, z),
      new T.Quaternion().setFromAxisAngle(up, angle),
      new T.Vector3(w, h, d),
    )
    rocks.push([m, 0x70665d])
  }
  // Loose blocks at the foot of the ledges on the south shore. The ledges are in
  // shoreRockPlan.js, and these keep the places of ten larger lumps drawn earlier.
  for (const [x, z, w, h] of [
    [-784, -1280.6, 1.3, 0.8],
    [-778, -1278.4, 1.1, 0.7],
    [-772, -1275.4, 1.5, 0.9],
    [-769, -1273.4, 0.9, 0.6],
    [-764, -1274, 1.6, 1],
    [-758.6, -1269.6, 1.2, 0.8],
    [-755.4, -1266.4, 0.9, 0.55],
    [-750.4, -1268.4, 1.4, 0.8],
    [-747, -1272, 1.1, 0.7],
    [-740.6, -1267.6, 1.3, 0.75],
  ]) {
    stone(x, z, w, h, w * 0.77, random() * 1.4 - 0.81)
    for (let i = 0; i < 5; i++) {
      const scale = 0.2 + random() * 0.62
      stone(x + 3.4 * w * (2 * random() - 1), z + 0.6 - random() * 2.2, scale, scale * 0.76, scale * 0.81, random() * 3)
    }
  }
  // One rough boulder among the cut slabs, with a few small stones around.
  for (const [x, z, w, h, d] of [
    [-831.9, -1518.3, 0.66, 0.62, 0.56],
    [-822.55, -1516.47, 0.33, 0.19, 0.25],
    [-835.1, -1519.6, 0.31, 0.16, 0.24],
    [-830.7, -1513.4, 0.29, 0.14, 0.22],
  ]) {
    stone(x, z, w, h, d, random())
    shadow([x, z], w * 1.64, d * 1.89, 0.6)
  }
  // Dry grass holds on where a mower or a boot can't reach it.
  for (const { at, width, depth, bent, world, name } of slabs) {
    const tufts = { shore: 26, long: 9, wedge: 8, offcut: 6 }[name] ?? 0
    for (let i = 0; i < tufts; i++) {
      const t = random() * 2 - 1, out = 0.03 + 0.13 * random(), end = random() * (width + depth) < depth
      const flip = random() < 0.5 ? -1 : 1
      const [u, v] = bent(end ? flip * width / 2 : t * width / 2, end ? t * depth / 2 : flip * depth / 2)
      const [x, z] = world(u + (end ? flip * out : 0), v + (end ? 0 : flip * out))
      if (Math.hypot(x - at[0], z - at[1]) < 0.2) continue
      plants.grass.push(x, H(x, z) - 0.03, z, 0.1 + 0.14 * random())
    }
  }
  const [x, z] = driftwood
  const { local } = frame(x, H(x, z), z, -1.34)
  shadow(driftwood, 1.41, 0.37, 0.79, -1.34)
  rod(local(-1.08, 0.11, 0), local(1.08, 0.072, 0), 0.152, 0x48372b)
  rod(local(0.27, 0.12, 0), local(0.41, 0.318, 0.128), 0.046, 0x514233)
  tops.face(
    [
      local(-1.08, 0.267, -0.105),
      local(1.08, 0.23, -0.105),
      local(1.08, 0.23, 0.105),
      local(-1.08, 0.267, 0.105),
    ],
    0x695947,
  )
  {
    const [x, z] = sawnLog
    const { local } = frame(x, H(x, z), z, 0.62)
    shadow(sawnLog, 0.62, 0.3, 0.8, 0.62)
    rod(local(-0.44, 0.115, 0), local(0.44, 0.125, 0), 0.128, 0x4e4034)
    for (const s of [-1, 1]) rod(local(s * 0.436, 0.12, 0), local(s * 0.446, 0.12, 0), 0.114, 0xa88559)
    tops.face([local(-0.43, 0.247, -0.07), local(0.43, 0.257, -0.07), local(0.43, 0.257, 0.07), local(-0.43, 0.247, 0.07)], 0x695947)
  }

  // Forked alders have bare shoots right down to the water in January.
  // Small crowns use the seasonal leaf atlas, leaving the branches visible.
  const twigs = new Batch()
  // Narrow tapering branch segments, split into a few bent sections. Give
  // twigs a sharp end even when the camera is only a step from the clump.
  let skipped = false
  function branch(a, b, r, tip, color) {
    if (skipped) return
    const axis = b.clone().sub(a).normalize()
    const u = axis
      .clone()
      .cross(new T.Vector3(1, 0, 0))
      .normalize()
    const v = axis.clone().cross(u)
    const edges = r > 0.032 ? 6 : 3
    const ring = []
    for (let i = 0; i <= edges; i++) {
      const theta = (i * Math.PI * 2) / edges
      const offset = u.clone().multiplyScalar(Math.cos(theta)).addScaledVector(v, Math.sin(theta))
      const p = a.clone().addScaledVector(offset, r)
      const q = b.clone().addScaledVector(offset, tip)
      if (i) twigs.face([ring[0], p, q, ring[1]], color)
      ring[0] = p
      ring[1] = q
    }
  }
  function alder(x, z, h, spread, count) {
    const ground = Math.max(H(x, z), 43.45)
    const { local } = frame(x, ground, z, random() * 6.28)
    const radius = h * (h > 4 ? 0.011 : 0.0076)
    const color = h > 5 ? 0x493f36 : 0x5c4d3f
    for (let j = 0; j < count; j++) {
      const a = (6.28 * j) / count + random() * 0.55
      const dx = Math.cos(a) * spread,
        dz = Math.sin(a) * spread
      const tip = h * (0.68 + 0.35 * random())
      let prev = local(dx * 0.074, -0.115, dz * 0.074)
      for (let k = 1; k <= 7; k++) {
        const t = k / 7
        const next = local(dx * t + tip * 0.04 * (random() - 0.5), tip * t, dz * t)
        branch(prev, next, radius * (1.15 - t), radius * (1.02 - t), color)
        const b = a + 2.41 * k
        const span = (0.066 + random() * 0.159) * tip * (1.27 - t * 0.59)
        const fork = prev.clone().lerp(next, 0.34 + random() * 0.43)
        const reach = new T.Vector3(span * Math.cos(b), span, span * Math.sin(b))
        const joint = fork.clone().addScaledVector(reach, 0.55)
        const end = fork.clone().add(reach)
        end.y += span * 0.46
        branch(fork, joint, radius * 0.39, radius * 0.21, color)
        branch(joint, end, radius * 0.21, 0.00045, color)
        const side = joint.clone().add(new T.Vector3(-0.46 * reach.z, span * 0.68, 0.35 * reach.x))
        branch(joint, side, radius * 0.168, 0.00035, color)
        // The summer leaf sprays disappear in January. Keep the finer
        // wood of the old alder silhouetted over the lake year-round.
        if (h > 8 && k > 2) {
          for (const tip of [end, side]) {
            const fan = tip.clone().sub(joint)
            for (const sign of [-1, 1]) {
              const start = joint.clone().lerp(tip, 0.78 + sign * 0.21)
              const shoot = fan.clone().multiplyScalar(0.85).applyAxisAngle(up, sign * 1.18)
              shoot.y *= 0.67
              const split = start.clone().add(shoot)
              branch(start, split, 0.012, 0.005, color)
              for (const angle of [-0.91, 1.14]) {
                const twig = shoot.clone().applyAxisAngle(up, angle)
                branch(split, split.clone().addScaledVector(twig, 0.72), 0.005, 0.0005, color)
              }
            }
          }
        }
        prev = next
      }
      if (h > 4 && !skipped) {
        // The alder already has a forked 3D stem, down to the roots.
        plants.trees.push([prev.x, prev.z, h * 0.67, 5 + (j % 3), prev.y - terrain(prev.x, prev.z) - h * 0.42, undefined, 0.42 / 0.67])
      }
    }
    if (h < 4) plants.shrubs.push(x, ground - 0.03, z, h * 0.96, 5, random(), random(), random())
  }
  shadow(clump, 1.65, 1.35)
  // The tall clump by the logs is drawn with the other old trees, in oldTrees.js. Run
  // through the same random numbers, so that everything after it stays in place.
  skipped = true
  alder(...clump, 8.56, 1.86, 4)
  skipped = false
  alder(-842.95, -1513.43, 4.28, 0.99, 3)
  for (let i = 0; i < 24; i++) {
    const x = -846 + random() * 9.5
    const z = -1511.44 - Math.max(0, -838.7 - x) * 0.31 + random() * 1.22 - 0.34
    alder(x, z, 0.34 + random() ** 1.4 * 1.82, 0.096 + random() * 0.27, 2 + (i % 3))
  }
  // Dense mixed belt behind the shelf, with a narrow opening at rock level.
  for (let j = 0; j < 342; j++) {
    const x = -846 + random() * 131
    const z = -1282 + Math.max(0, x + 793) * 0.4 + 22 * random()
    if (H(x, z) < 44.04 || roadLookup.blocked(x, z, null, 3.1)) continue
    plants.trees.push([x, z, 7.5 + random() * 10.8, Math.floor(random() * 7) - 4])
  }
  // Low conifers behind the sedges close the view up the southern inlet.
  for (let j = 0; j < 230; j++) {
    const x = -736 + random() * 85,
      z = -1208 + random() * 37
    if (H(x, z) < 44 || roadLookup.blocked(x, z, null, 4.45)) continue
    plants.trees.push([x, z, 4.8 + random() * 10.7, Math.floor(random() * 5) - 4])
  }
  for (let j = 0; j < 105; j++) {
    const x = -789 + random() * 39
    const z = -1532 + Math.max(0, x + 777) * 0.82 + 12 * random()
    if (H(x, z) < 44 || roadLookup.blocked(x, z, null, 2.2)) continue
    plants.trees.push([x, z, 5.6 + random() * 11.1, Math.floor(random() * 8) - 4])
  }
  // A screen of tall bare saplings between the ditch and the lake.
  for (let i = 0; i < 50; i++) {
    const along = random() * 53 - 31
    const offset = 6.5 + random() * 9.4
    const [x, z] = vergePoint(-along, offset)
    if (H(x, z) < 44.1 || roadLookup.blocked(x, z, null, 2.62)) continue
    if (i % 4 === 0) alder(x, z, 3.8 + random() * 5, 0.51 + random() * 0.89, 2)
    else plants.trees.push([x, z, 4.7 + random() * 6.9, i % 4])
  }
  // From the court the two stands either side of the roadside lookout
  // form a continuous skyline. Keep the centre of the view down the bank
  // clear, with thin, low branches at the waterline under the taller trees.
  for (let j = 0; j < 190; j++) {
    const u = random() * 151 - 72
    const w = 7 + random() * 35
    if (Math.abs(u - 0.31 * w) < 6 + 0.17 * w) continue
    const [x, z] = vergePoint(u, w)
    if (H(x, z) < 43.81 || roadLookup.blocked(x, z, null, 2.4) ||
        Math.hypot(x + 691, z + 1442.4) < 6) continue
    const h = 9 + 6.6 * random() + Math.min(2.9, w * 0.14)
    plants.trees.push([x, z, h, j % 5 ? -4 + j % 4 : j % 3, 0.04])
  }
  // The same short runs define the rustle audible in Walk. Scatter
  // reeds in loose clumps, avoiding tall stems on the swimming beach.
  for (const band of beachReeds) {
    for (let i = 1; i < band.length; i++) {
      const [a, b] = band[i - 1],
        [u, v] = band[i]
      for (let j = 0; j < Math.hypot(u - a, v - b) * 1.2; j++) {
        const t = random()
        for (let k = 0; k < 7; k++) {
          const x = a + t * (u - a) + random() - 0.5,
            z = b + t * (v - b) + random() * 1.4 - 0.7
          const y = H(x, z)
          if (y < 43.22 || y > 43.73) continue
          plants.grass.push(x, y - 0.07, z, 0.43 + random() * 0.54)
        }
      }
    }
  }
  // Saplings and tufts on the two sloping edges, with bare sand
  // between them. Keep tall branches out of the walkers' line of sight.
  for (const [x, z, h] of [
    [-759.2, -1511.6, 1.45],
    [-766.7, -1515.4, 2.62],
    [-769.1, -1515.8, 1.4],
    [-776.8, -1528.5, 3.64],
    [-782.4, -1527.7, 2.2],
    [-757.4, -1517.4, 1.17],
  ])
    if (!roadLookup.blocked(x, z, null, 1)) plants.trees.push([x, z, h, -2, 0.05])

  // Use tight groups instead of a uniform scatter. Stones and grasses
  // beside the culvert follow the incised bed and the raised verge.
  for (let i = 0; i < 225; i++) {
    const outlet = i < 67
    const a = outlet ? -698 + random() * 16 : -792 + random() * 43
    const b = outlet ? -1450 + random() * 13 : -1530 + random() * 23
    for (let j = 0; j < 13; j++) {
      const x = a + (random() - random()) * 2.5,
        z = b + (random() - random()) * 2.2
      if (roadLookup.blocked(x, z, null, 0.64)) continue
      const y = H(x, z)
      if (y < 43.56) continue
      if (outlet) {
        if (Math.hypot(x + 688.7, z + 1444) < 1.42) continue
      } else {
        const d = sandTrack(x, z)
        if (d < 0.85 + random() * 0.46 || d > 7.8 || (x < -778 && z > -1525 && random() < 0.86)) continue
      }
      const h = 0.14 + random() ** 1.4 * (outlet ? 0.7 : 0.39)
      if (j === 0) plants.shrubs.push(x, y - 0.062, z, 0.43 + h, 5, random(), random(), random())
      else if (j === 1 || (outlet && j === 2)) {
        const r = 0.058 + random() ** 2 * (outlet ? 0.26 : 0.131)
        stone(x, z, r, 0.54 * r, 0.78 * r, random() * 5)
      } else if (j % 3 === 0) plants.meadow.push(x, y - 0.02, z, h)
      else plants.grass.push(x, y - 0.031, z, h)
    }
  }
  alder(-781.16, -1518.29, 6.98, 1.48, 3)
  alder(-776.74, -1517.61, 4.83, 1.3, 2)
  alder(-772.22, -1514.32, 3.32, 1.01, 3)
  // Slender forks screen the ice through the gap between tall trunks.
  // Unlike spruce, these let the far shore show through in winter.
  for (const [u, w, h] of [
    [-7, 8.1, 4.8], [-5, 9.9, 6.7], [0, 10.8, 6.1],
    [4.2, 8.6, 5.8], [5.2, 9.1, 7.6], [13, 8.3, 4.6],
  ]) {
    const [x, z] = vergePoint(u, w)
    alder(x, z, h, 0.48, 3)
  }
  // From the ice, the low crowns carry on behind the eastern pine trunks.
  // Leave a walkable strip along the worn path and both entrances.
  for (let j = 0; j < 62; j++) {
    const x = -790 + random() * 32
    const z = -1528 + Math.max(0, x + 775) * 0.76 + random() * 11
    if (H(x, z) < 43.89 || roadLookup.blocked(x, z, null, 1.4) || sandTrack(x, z) < 2.2) continue
    if (j % 4 === 1) alder(x, z, 2.8 + random() * 2.1, 0.64, 3)
    else plants.trees.push([x, z, 2.71 + random() * 5.3, -1 - (j % 4), -0.06])
  }
  // Brush beside the fence, with a gap at the main entrance.
  for (const [x, z, h] of [
    [-815.8, -1556.7, 3.2],
    [-817.6, -1557.2, 6.1],
    [-818.2, -1557.1, 2.9],
    [-803.7, -1553.8, 3.9],
    [-800.3, -1551.6, 5.3],
  ]) alder(x, z, h, h * 0.17, 3)
  // Shoots form a second, broken line in the shallows, east of the log.
  for (const [x, z, h] of [
    [-834.65, -1512.56, 0.49],
    [-833.75, -1511.3, 1.03],
    [-833.16, -1511.67, 0.69],
    [-832.61, -1511.8, 1.57],
    [-831.8, -1511.73, 1.86],
    [-831.12, -1512.3, 1.26],
  ]) alder(x, z, h, 0.23, 4)
  // The ice edge is a shallow delta here. A few isolated stems project
  // well beyond the main clump and its reflection in summer.
  for (const [x, z, h, shoots] of [
    [-834.3, -1511.4, 0.64, 3], [-833.8, -1510.15, 1.35, 4],
    [-832.93, -1509.71, 1.69, 4], [-831.72, -1510.62, 1.32, 5],
    [-830.5, -1511.03, 1.08, 3], [-830.1, -1509.36, 1.63, 4],
    [-829.8, -1511.87, 0.49, 3], [-829.3, -1510.9, 0.87, 2],
    [-834.84, -1510.21, 0.55, 2],
  ]) {
    alder(x, z, h, 0.14 + 0.09 * h, shoots)
    for (let i = 0; i < 19; i++) {
      const a = random() * 6.28, r = 0.08 + random() ** 2 * 0.81
      const dx = Math.cos(a) * r, dz = Math.sin(a) * r
      const foot = new T.Vector3(x + dx, 43.42, z + dz)
      const end = foot.clone().add(new T.Vector3(dx * 0.45, 0.16 + random() * 0.44, dz * 0.4))
      branch(foot, end, 0.009, 0.0015, i % 3 ? 0x8c7248 : 0x554638)
    }
  }
  // Between the end of the reed bed and the first bend, the shore
  // climbs quickly to the path. Keep the path and fence openings free.
  for (let i = 0; i < 72; i++) {
    const x = -765 + (i + random()) * 0.5
    const z = -1508 + (x + 765) * 0.66 - random() * 6.9
    const y = H(x, z)
    if (y < 43.94 || sandTrack(x, z) < 3.8 || roadLookup.blocked(x, z, null, 2.22)) continue
    const h = Math.min(11.5, 4.3 + random() * 4.8 + (y - 44) * 0.81)
    plants.trees.push([x, z, h, i % 4 === 1 ? 1 : -1 - (i % 4), -0.07])
  }
  twigs.finish(scene)
}
