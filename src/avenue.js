import { retailGround } from './retailPlan.js'
import { onFairPaving } from './fairPlan.js'
import { addCrown } from './treePlacement.js'
import { schoolGrounds } from './pionerskaya.js'
import { club, opening, planCoordinates, squareTrees } from './plazas.js'
import { planted as byHand, trodden } from './yubileynayaPlan.js'
export function avenueTree(at, random, rod, plants) {
  const r = 0.132 + random() * 0.073,
    lean = (random() - 0.5) * 0.69,
    bark = lean > 0 ? 0x5c5348 : 0x665f52
  const rise = 2.08 + (r - 0.132) * 19
  const elbow = at(lean * 1.25, rise, lean * 0.51),
    split = at(lean * 0.4, 0.9 + lean * 0.45, 0)
  rod(at(0, -0.19, 0), split, r + 0.02, 0xd5d2c7)
  rod(split, elbow, r, bark)
  plants.posts?.push(...at(0, rise, 0), r + 0.02)
  const size = 7.42 + random() * 4.6
  const crown = at(lean * 1.62, 4.97, lean * 0.54)
  rod(elbow, crown, r * 0.74, bark)
  // The leader was cut back once and has sprouted again.
  addCrown(plants, crown.x, crown.y - size * 0.11, crown.z, size * 0.5, 5, 0.2 + 0.3 * Math.abs(lean), 0.45, 0, 0.22)
  for (let j = 0; j < 3; j++) {
    const t = j * 2.1 + random() * 0.45 + 9.2 * lean
    const spread = 1.56 + 0.51 * Math.sin(t * 2.77)
    const tip = at(lean + Math.cos(t) * spread, 5.1 + random() * 1.91, Math.sin(t) * spread)
    const girth = r * (0.49 + random() * 0.29)
    const fork = elbow.clone().lerp(crown, 0.16 + j * 0.31)
    const joint = fork.clone().lerp(tip, 0.43)
    joint.x += 0.18 * Math.sin(t * 2.77)
    joint.z += 0.23 * Math.cos(1.53 * t)
    rod(fork, joint, girth * 0.81, bark)
    rod(joint, tip, girth * 0.55, bark)
    rod(joint, at(lean + Math.cos(t - 1.24) * 1.43, 5.92, Math.sin(t - 0.83) * 1.89), girth * 0.34, bark)
    const h = size * (j === 0 ? 0.93 : 0.63)
    addCrown(plants, tip.x, tip.y - h * 0.218, tip.z, h, j === 1 ? 7 : 5, random() * 0.58, random(), random(), 0.218)
  }
}

// Yubileynaya. Use the actual street tangent at every tree, including the
// bend near the eastern end. The space between kerb and footway is narrow.
export function avenue({ roads, lookup, H, plants, rod, frame }) {
  const [line, width] = roads.find((r) => r[3] === 'Юбилейная улица')
  let seed = 8394
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  let next = 3
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      dx = line[i][0] - x,
      dz = line[i][1] - z
    const len = Math.hypot(dx, dz),
      angle = Math.atan2(dz, dx)
    if (!len) continue
    const { local } = frame(x, 0, z, angle)
    for (let j = 0; j < len; j += 1.08) {
      for (const side of [-1, 1]) {
        const p = local(j, 0, side * (width / 2 + 0.56 + random() * 1.7))
        if (p.x < 976 || p.x > 1397 || lookup.blocked(p.x, p.z, line, 0.72)) continue
        const y = H(p.x, p.z),
          h = random() * 0.22 + 0.16
        const [u, w] = planCoordinates(club, p.x, p.z)
        if (!retailGround(p.x, p.z) && !onFairPaving(p.x, p.z) && !trodden(p.x, p.z) && (w > 47 || u < opening[0] || u > opening[1]))
          plants.grass.push(p.x, y - 0.035, p.z, h)
        if (side === 1 && random() < 0.56) {
          const q = local(j, 0, 5.65 + random() * 4)
          if (lookup.blocked(q.x, q.z, line, 0.9) || (q.x > 1217 && q.x < 1256)) continue
          const foliage = [1 + random() * 2.43, 5, random(), random(), random()]
          const [a, b] = planCoordinates(club, q.x, q.z)
          if (retailGround(q.x,q.z) || onFairPaving(q.x, q.z) || byHand(q.x, q.z) || trodden(q.x, q.z) || (a > 12 && a < 27 && b > 51 && b < 65)) continue
          plants.shrubs.push(q.x, H(q.x, q.z) - 0.27, q.z, ...foliage)
        }
      }
    }
    for (; next < len; next += 8.4 + random() * 3.55) {
      for (const side of [-1, 1]) {
        const p = local(next + random() * 1.3, 0, side * (4.33 + random() * 0.41))
        const { x, z } = p
        if (
          x < 981 ||
          x > 1424 ||
          lookup.blocked(x, z, line, 0.38) ||
          [1038, 1084, 1148, 1233, 1245, 1281].some((t) => Math.abs(x - t) < 4.3)
        )
          continue
        const y = H(x, z),
          { local: at } = frame(x, y, z, angle)
        // Keep the other sections of the avenue on the same random sequence.
        const clear = (x > 1087 && x < 1135) || (x > 1181 && x < 1217) || (x > 1231 && x < 1267 && side === 1) || byHand(x, z) || trodden(x, z)
        const [u, w] = planCoordinates(club, x, z)
        const planted = squareTrees.some(([a, b]) => Math.hypot(a - u, b - w) < 4.5)
        if (clear || planted || retailGround(x,z) || onFairPaving(x, z)) avenueTree(at, random, () => {}, { shrubs: [] })
        else avenueTree(at, random, rod, plants)
      }
    }
    next -= len
  }
  schoolGrounds({ lookup, H, plants, frame })
}
