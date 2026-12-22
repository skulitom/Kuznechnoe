import { fork, meadowDistance, outlineDistance, pathDistance, stripDistance } from './ridgeClearings.js'
import { byYard } from './novYards.js'
import * as T from 'three'
import {
  basinDistance,
  pineDistance,
  trailX,
  rimGap,
  eastPines,
  lowCanopy,
  bendRoad,
  ridgeTrack,
  highTrack,
  woodlandRoad,
} from './eastRidge.js'
import { woodland, ferns } from './undergrowth.js'
import { pineSprays, tussocks } from './bogForest.js'
import { saplings } from './saplings.js'
import { rockRoots } from './outcrop.js'

// `stand` is the ground with the rock of the church ridge on it.
export function eastWood(scene, data, H, assets, plants, roads, season, overcast, small, breeze, stand = H) {
  let seed = 675332246
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const { sin, cos, hypot } = Math
  const young = [[], [], []],
    straw = [],
    sprouts = [],
    needles = []
  const { tree, wood, finish } = woodland(scene, H, assets, plants, rand)
  const bush = (x, z, h) => {
    const row = [x, H(x, z) - 0.037, z, h, 4 + Math.floor(rand() * 4), rand() * 0.65, rand(), rand()]
    if (!onStone(x, z)) plants.shrubs.push(...row)
  }
  const birch = (x, z, h, pine = false) => {
    const row = [x, z, lowCanopy(x, z) ? h * 0.43 : h, Math.floor(rand() * 4) - (pine ? 4 : 0)]
    if (!onStone(x, z)) plants.trees.push(row)
  }
  const onStone = (x, z) => stand(x, z) - H(x, z) > 0.05
  const tuft = (x, z, h, dry = false) => {
    if (!onStone(x, z)) (dry ? straw : plants.meadow).push(x, H(x, z) + 0.008, z, h)
  }
  function scatter(x, z, h, kind) {
    if (hypot(x - 1601, z - 42) < 1.54 || hypot(x - 1612, z - 26) < 1.3) return
    if (
      hypot(x - 1601, z - 42) < (small ? 15 : 24) ||
      hypot(x - 1612, z - 26) < 11 ||
      hypot(x - 1636, z - 62) < 6
    )
      young[kind].push([x, z, h])
    else if (h > 0.27) birch(x, z, h * 1.1, !kind)
  }
  // Windblown seeds in drifts with gaps of bare granite. Keep taller
  // saplings near the former banks and a broken rim of mixed woodland.
  for (let i = 0; i < 13300; i++) {
    const x = 1549 + 262 * rand(),
      z = -23 + rand() * 173
    const d = basinDistance(data.infill, x, z)
    if (d < -3 || roads.blocked(x, z, null, 1)) continue
    if (d < 2.3) {
      if (i % 2 === 0) birch(x, z, 2.3 + rand() * 7.8, rand() < 0.36)
      else bush(x, z, 0.9 + rand() * 2.7)
      continue
    }
    const drift = sin(x * 0.23 + z * 0.372) + cos(0.68 * x - 0.21 * z) + sin(0.11 * x + 0.21 * z)
    if (drift < -1.51 || (d > 8 && drift < 0.4 && rand() < 0.31)) continue
    const pine = rand() < 0.29
    const h = (0.19 + rand() ** 1.7 * (pine ? 1.62 : 1.08)) * (d < 9 ? 1.6 : 1)
    scatter(x, z, h, pine ? 0 : 1)
    if (i % 6 === 0) tuft(x, z, 0.08 + 0.18 * rand(), true)
  }
  for (let i = 0; i < 321; i++) {
    const x = 1599 + rand() * 22,
      z = 31 + rand() * 21
    scatter(x, z, 0.18 + rand() ** 1.31 * 1.07, rand() < 0.32 ? 0 : 1)
  }
  for (const item of [
    [1602.8, 43.85, 0.59],
    [1606.9, 41.8, 1.36],
    [1607.8, 42.8, 0.63],
    [1608.2, 46, 1.82],
    [1615, 47.1, 1.16],
  ])
    young[item[2] > 1 ? 0 : 1].push(item)

  rockRoots(scene, eastPines.slice(0, 7).map(([x, z, , r]) => [x, z, r]), stand, assets)
  // Open-grown pines on a steep lip. Lower whorls reach almost to the
  // rock. Sprays tilt upwards with the youngest growth near each tip.
  const V = (...p) => new T.Vector3(...p)
  for (const [x, z, h, r] of eastPines) {
    let base = V(x, stand(x, z) - 0.14, z)
    for (let j = 0; j < 11; j++) {
      const t = j / 11
      const mid = base.clone().add(V(0.072 * rand() - 0.036, h / 11, 0.065 * rand() - 0.032))
      wood(base, mid, r * (1 - t), r * (1.03 - t - 1 / 11), 0x694638)
      base = mid
      if (j === 0) continue
      for (let i = 0; i < 4; i++) {
        const angle = i * 1.57 + j * 2.05 + rand() * 0.64
        const reach = h * (0.114 + rand() * 0.123) * (1.19 - t)
        const tip = mid.clone().add(V(cos(angle) * reach, h * (0.01 + t * 0.064), sin(angle) * reach))
        const fork = mid.clone().lerp(tip, 0.51)
        fork.y -= h * 0.033
        wood(mid, fork, r * 0.29, r * 0.182, 0x593a2e)
        wood(fork, tip, r * 0.182, r * 0.044, 0x674637)
        for (let k = 0; k < 3; k++) {
          const pt = tip.clone().lerp(fork, k * 0.43)
          const a = angle + (k === 1 ? 1.34 : -1.34),
            size = h * (0.044 + rand() * 0.089)
          if (k) {
            pt.x += 0.37 * size * cos(a)
            pt.z += 0.37 * size * sin(a)
          }
          needles.push([pt.x, pt.y, pt.z, size])
        }
      }
    }
  }
  for (let i = 0; i < 1550; i++) {
    const x = 1550 + rand() * 61,
      z = 427 + rand() * 66
    const r = hypot(x - 1584, z - 460)
    if (
      Math.hypot(x - 1589.6, z - 455) < 1.41 ||
      r < 4 ||
      roads.blocked(x, z, null, 1.33) ||
      (x > 1584 && Math.abs(z - 460) < 2.4)
    )
      continue
    if (r > 15 && meadowDistance(x, z) > 0) {
      tuft(x, z, 0.18 + rand() * 0.39, i % 3 === 0)
    } else if (r > 15) {
      if (rand() < 0.51) birch(x, z, 2 + rand() ** 1.38 * (Math.abs(z - 459) < 6 ? 4 : 9), rand() < 0.43)
      else bush(x, z, 1.5 + rand() * 2.37)
    } else if (r > 8) {
      if (i % 4 === 0) bush(x, z, 0.51 + rand() * 1.22)
      else if (i % 8 === 1) young[i % 3].push([x, z, 0.72 + rand() * 2.46])
      else tuft(x, z, 0.21 + rand() * 0.37, true)
    } else if (sin(x * 1.31 + z * 0.55) > 0.76) tuft(x, z, 0.13 + rand() * 0.26, true)
  }
  for (const [x, z, h] of [
    [1587.7, 450.8, 2.37],
    [1588.3, 449, 1.82],
    [1593, 450, 1.72],
    [1589, 451, 1.83],
    [1589.3, 453, 1.48],
    [1590.7, 452.5, 1.32],
  ])
    young[2].push([x, z, h])

  // The two wheel tracks and centre grass use the same cross section.
  for (const [line] of data.roads) {
    if (!woodlandRoad(line)) continue
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [a, b] = line[i],
        length = hypot(a - x, b - z)
      const dx = (a - x) / length,
        dz = (b - z) / length
      for (let j = 0.21; j < length; j += 0.34) {
        const u = x + j * dx,
          v = z + j * dz
        if (bendRoad(line) && i > 13) continue
        const high = highTrack(line)
        if (high && Math.abs(v - 460) < 2) continue
        if (!high && j % 1.02 > 0.36) continue
        if (roads.blocked(u, v, line, 2.1)) continue
        if (sin(u * 0.19 + v * 0.16) + sin(v * 0.77) + rand() > 0.28)
          plants.meadow.push(u, H(u, v) + 0.096, v, 0.06 + 0.15 * rand())
        for (const side of [-1, 1]) {
          const at = (r) => [u - dz * r * side, v + dx * r * side]
          const [X, Z] = at(1.24 + rand() * 1.01)
          if (roads.blocked(X, Z, line, 0.26)) continue
          tuft(X, Z, 0.21 + rand() * 0.38)
          if (rand() < 0.44) tuft(X, Z, 0.29 + rand() * 0.42)
          if (rand() < 0.09) plants.flowers.push(X, H(X, Z), Z, 0.53 + 0.58 * rand())
          const [A, B] = at(2.85 + rand() * 1.89)
          if (high && meadowDistance(A, B) > 0 && rand() < 0.92) continue
          if (byYard(A, B, 1) || roads.blocked(A, B, line, 1.3)) continue
          if (rand() < 0.54) bush(A, B, 1.1 + rand() * 1.91)
          if (j % 1.17 < 0.35) young[1].push([A, B, 0.8 + rand() * 0.89])
          if (rand() < 0.14) birch(A, B, 4.3 + rand() * 5.28)
          if (high && (v < 450 || v > 468)) {
            if (rand() < 0.29) sprouts.push([X, Z])
            if (j % 5.4 < 0.34) {
              const scale = lowCanopy(A, B) ? 0.32 : 1
              const height = scale * (7.8 + rand() * 6.55)
              if (meadowDistance(A, B) > -8) birch(A, B, height * 0.7)
              else tree(A, B, height, scale * (0.083 + rand() * 0.102))
            }
          }
        }
      }
    }
  }
  // Verge grass grows in broad ribbons, with gaps of leaf litter.
  const main = ridgeTrack
  for (let i = 1; i < main.length; i++) {
    const [x, z] = main[i - 1],
      [u, v] = main[i],
      d = hypot(u - x, v - z)
    for (let j = 0.16; j < d; j += 0.16) {
      const k = (rand() < 0.5 ? 1 : -1) * (1.3 + rand() ** 1.34 * 1.6)
      const a = x + ((u - x) * j - (v - z) * k) / d,
        b = z + ((v - z) * j + (u - x) * k) / d
      if ((Math.abs(b - 460) < 2.1 && a < 1600) || roads.blocked(a, b, main, 0.42)) continue
      tuft(a, b, 0.25 + rand() * 0.54)
      if (rand() < 0.37) bush(a, b, 0.24 + rand() * 0.36)
    }
  }
  finish()
  ferns(scene, sprouts, season, rand, H)
  pineSprays(scene, needles, season, overcast, rand)
  // Seed separately from the older field so its distribution is repeatable.
  seed = 38071
  // Patches of short pines on granite sand. Use the branching models
  // along the east side, and cheaper silhouettes across the hollow.
  for (let i = 0; i < 4360; i++) {
    const x = 1678 + 193 * rand(),
      z = 257 + 195 * rand()
    const d = pineDistance(x, z)
    if (d < -6 || roads.blocked(x, z, null, 1)) continue
    const lane = Math.abs(x - trailX(z))
    if ((z < 347 && lane < 1.7) || pathDistance(x, z) < 1.8) continue
    if (rimGap(x, z) && d < 4) continue
    const fringe = d < 1.5
    const patch = sin(z * 0.32 - x * 0.2) + cos(z * 0.15 + x * 0.45)
    if (fringe) {
      if (i % 3) birch(x, z, 2 + 6.3 * rand(), rand() < 0.21)
      else bush(x, z, 1.15 + rand() * 2)
    } else if (patch > -0.86) {
      const pine = rand() < 0.72
      const h = (0.28 + rand() ** 1.45 * (pine ? 1.68 : 1.2)) * (d > 5 ? 1 : 1.55)
      if (hypot(x - 1826, z - 348) < (small ? 11 : 20)) young[pine ? 0 : 1].push([x, z, h])
      else birch(x, z, h, pine)
    }
    if (i % 4 === 0) tuft(x, z, 0.12 + rand() * 0.32, true)
  }

  // Broken strings of deciduous seedlings around the conifers.
  for (let i = 0; i < 1730; i++) {
    const x = 1720 + 120 * rand(),
      z = 293 + 138 * rand()
    if (pineDistance(x, z) < 3 || sin(x * 0.44 + z * 0.21) + cos(z * 0.39) < 0) continue
    if (hypot(x - 1826, z - 345) < 16) continue
    bush(x, z, 0.35 + 0.87 * rand())
  }
  seed = 2000526
  // In the sheltered pockets dry stems survive above the snow.
  for (let i = 0; i < 2300; i++) {
    const x = 1801 + 44 * rand(),
      z = 330 + 40 * rand()
    if ((Math.abs(x - trailX(z)) < 1.47 && z < 346) || pathDistance(x, z) < 1.67) continue
    const clump = sin(x * 0.93 + z * 0.37) + cos(z * 0.57 + x * 0.38)
    if (clump < 0) continue
    const height = 0.13 + rand() * 0.35 + 0.23 * clump
    tuft(x, z, -height, true)
    if (i % 4 === 0 && clump > 0.55) young[1].push([x, z, height * 1.06])
  }
  // Thin birch scrub rises up the scarp, with taller stems near the toe.
  for (let i = 0; i < 2690; i++) {
    const x = 1640 + 184 * rand(),
      z = 377 + 104 * rand()
    if (hypot((x - 1732) / 92, (z - 429) / 52) > 1 || pineDistance(x, z) > -4) continue
    const height = H(x, z)
    if (rimGap(x, z) || hypot(x - 1686, z - 451) < 5 || hypot(x - 1723, z - 456) < 4) continue
    const h = 0.95 + rand() ** 1.21 * (height > 34 ? 3.75 : 11.2)
    if (height > 34 && rand() < 0.38) tuft(x, z, 0.45, true)
    else if (i % 5 === 0) bush(x, z, h * 0.45)
    else birch(x, z, h, rand() < 0.12)
  }
  for (let i = 0; i < 243; i++) {
    const z = 232 + 104 * rand()
    const x = trailX(z) + (i % 2 ? 1 : -1) * (1.96 + 6 * rand())
    if (i % 3) birch(x, z, 1.24 + 6.37 * rand())
    else tuft(x, z, 0.35 + 0.28 * rand(), true)
  }

  // Higher trees beside the mound, and a belt of stems rooted along
  // the edge of the hollow rather than evenly spaced across the slope.
  birch(1831.5, 343, 10.1, true)
  for (let i = 0; i < 580; i++) {
    const x = 1670 + 170 * rand(),
      z = 409 + 53 * Math.tanh((x - 1740) / 41) + rand() * 18 - 12
    if (rimGap(x, z) || (x < 1730 && z > 435)) continue
    birch(x, z, 2.5 + 8.8 * rand(), rand() < 0.11)
  }
  for (let i = 0; i < 220; i++) {
    const x = 1788 + rand() * 10,
      z = 456 + rand() * 11
    if (Math.abs(x - 1793 + (466 - z) * 0.11) < 1.8) continue
    if (i % 21 === 0) young[1].push([x, z, 1.2 + rand() * 3.8])
    else tuft(x, z, -0.22 - rand() * 0.52, true)
  }
  for (let i = 0; i < 1450; i++) {
    const x = 1672 + 66 * rand(),
      z = 435 + 24 * rand()
    if (sin(x * 0.7 + z * 0.39) + cos(z * 0.61) < -0.96) continue
    if (i % 12 === 0) young[1].push([x, z, 0.45 + rand() * 1.45])
    else tuft(x, z, -0.28 - rand() * 0.65, true)
  }
  // Two exposed shelves, with young trees rooted in the joints.
  for (const [a, b, radius] of [
    [1564, 416, 16],
    [1631, 592, 20],
  ]) {
    for (let i = 0; i < 400; i++) {
      const r = Math.sqrt(rand()) * radius,
        angle = 6.28 * rand()
      const x = a + r * cos(angle),
        z = b + r * sin(angle)
      if (roads.blocked(x, z, null, 1.4)) continue
      if ((x < 1560 && Math.abs(z - 420) < 2.5) || r < 9 || i % 4 === 0)
        tuft(x, z, -0.16 - 0.43 * rand(), true)
      else if (i % 3 === 0) young[i % 2].push([x, z, 0.6 + 2.5 * rand()])
      else birch(x, z, 0.93 + 3.8 * rand(), rand() < 0.28)
    }
  }
  for (const [x, z, h, k] of [
    [1825.4, 348.8, 1.35, 0],
    [1827.6, 349.7, 1.52, 0],
    [1822.1, 349.6, 1.13, 0],
    [1561, 415, 3.74, 1],
    [1549.5, 417.5, 6.38, 1],
    [1549.7, 417.9, 6.1, 1],
    [1553.1, 424.3, 3.82, 1],
    [1555.7, 416.8, 4.58, 1],
    [1555, 417.5, 2.46, 1],
    [1553.8, 423.6, 2.23, 0],
    [1632.1, 590.3, 3.15, 0],
    [1627.2, 591.5, 3.44, 0],
    [1629.8, 595.4, 3.29, 0],
    [1631.5, 592, 2.13, 1],
    [1628.3, 593.9, 2.88, 1],
    [1685.2, 445.7, 3.57, 1],
    [1689.4, 444, 2.14, 1],
    [1726, 451.9, 4.5, 1],
    [1807, 260.5, 2.21, 1],
    [1806.2, 261.7, 1.86, 1],
  ])
    young[k].push([x, z, h])

  // The old dry basin is much wider than the strip still open today.
  // Let mixed woodland reclaim its shoulders without filling either pond.
  seed = 78905
  for (let i = 0; i < 8500; i++) {
    const x = 1549 + 262 * rand(), z = -23 + rand() * 173
    if (basinDistance(data.infill, x, z) < 0 || roads.blocked(x, z, null, 1.7)) continue
    const edge = stripDistance(x, z) + 2.7 * sin(x * 0.16 + z * 0.13)
    if (edge < -2) {
      if (i % 3 === 0) bush(x, z, 1.3 + 2.2 * rand())
      else birch(x, z, 3.2 + Math.min(10, -edge * 0.79) * rand(), rand() < 0.64)
    } else if (hypot(x - 1601, z - 42) > 8 && hypot(x - 1636, z - 62) > 6) {
      tuft(x, z, 0.18 + 0.38 * rand(), i % 4 !== 0)
    }
  }

  // Willow scrub around the two remaining pools. Use their actual shores
  // and elevations so the vegetation doesn't spill out into open water.
  const pools = data.lakes.filter(([, ring]) =>
    ring.some(([x, z]) => Math.abs(x - 1714) < 38 && Math.abs(z) < 35),
  )
  for (let i = 0; i < 3700; i++) {
    const x = 1658 + rand() * 94, z = -36 + rand() * 73
    if (roads.blocked(x, z, null, 1.6)) continue
    for (const [level, ring] of pools) {
      const edge = -outlineDistance(ring, x, z)
      if (edge < 0.4 || edge > 6.8 || H(x, z) < level - 0.04) continue
      if (edge < 1.5) tuft(x, z, 0.43 + 0.55 * rand(), true)
      else if (i % 4 === 0) birch(x, z, 2.4 + 4.9 * rand())
      else bush(x, z, 0.77 + 2.1 * rand())
    }
  }

  // Tussocks in broad swathes on the ridge, with shrubs only at the lip.
  // Keep the old ruts, rock approaches and sightline to the dome clear.
  seed = 51235
  for (let i = 0; i < 8900; i++) {
    const x = 1563 + 86 * rand(), z = 410 + rand() * 146
    const d = meadowDistance(x, z)
    if (d < -6 || roads.blocked(x, z, null, 0.41) || hypot(x - 1584, z - 460) < 9) continue
    if (x < 1601 && Math.abs(z - 460) < 2.7) continue
    const swath = sin(x * 0.53 - z * 0.25) + cos(x * 0.24 + z * 0.34)
    if (d < 2 + 1.8 * swath && i % 3 === 0) {
      if (d < -1 && i % 2 === 0) birch(x, z, 1.6 + 4.1 * rand())
      else bush(x, z, 0.46 + 1.34 * rand())
    } else if (swath + rand() > -0.66) {
      const h = 0.19 + 0.29 * rand() + 0.1 * Math.max(0, swath)
      tuft(x, z, h, swath < 0.31)
      if (swath > -0.3) {
        tuft(x + 0.19, z - 0.22, h * 0.88, true)
        tuft(x - 0.23, z + 0.14, h * 1.13, true)
      }
      if (swath > 0.8 && i % 6 === 0) plants.flowers.push(x, H(x, z), z, h * 1.56)
    }
  }

  // An uneven lower layer joins the taller tufts across the open field.
  // Keep the wheel tracks and the viewing knoll open on its western side.
  seed = 44038
  for (let z = 416; z < 551; z += .65) {
    for (let x = 1570; x < 1641; x += .65) {
      const u = x + rand() * .82, v = z + rand() * .82
      if (meadowDistance(u, v) < .2 || (u < 1601 && Math.abs(v - 460) < 3) ||
          hypot(u - 1584, v - 460) < 9 || roads.blocked(u, v, null, .78)) continue
      const wave = sin(u * .57 - v * .31) + cos(v * .47 + u * .19)
      if (wave + rand() < -1.63) continue
      tuft(u, v, .34 + .34 * rand() + .082 * wave, true)
      if (wave > .86 && rand() < .18) plants.flowers.push(u, H(u, v), v, .64 + rand() * .48)
    }
  }

  // The January 2017 views from the entrance and the opposite rim show
  // the rows below eye level, with taller growth towards the sandy fork.
  // Keep the seeded spacing and use the existing whorls near the junction.
  seed = 8011
  for (let row = -23; row <= 23; row++) {
    const spacing = row * 6.9 + 0.9 * rand()
    const growth = 0.74 + rand() * 0.47
    for (let j = -40; j <= 40; j++) {
      const along = j * 3.42 + rand() * 1.1
      const across = spacing + sin(along * 0.061 + row * 0.15) + 0.56 * rand()
      const x = 1760 - 0.68 * along + 0.733 * across
      const z = 345 + 0.733 * along + 0.68 * across
      if (pineDistance(x, z) < 1 || pathDistance(x, z) < 2.8 || rand() < 0.16) continue
      if ((z < 347 && Math.abs(x - trailX(z)) < 3) || hypot(x - 1825, z - 346) < 11) continue
      const d = hypot(x - fork[0], z - fork[1])
      const h = growth * (0.62 + rand() * 1.23) * (1 + 1.48 * Math.max(0, 1 - d / 63))
      if (d < (small ? 13 : 24)) young[0].push([x, z, h])
      else birch(x, z, h, rand() > 0.055)
    }
  }
  // Ragged verges keep the path legible at eye level.
  for (let i = 0; i < 13500; i++) {
    const x = 1673 + 159 * rand(), z = 216 + 196 * rand()
    const d = pathDistance(x, z)
    if (d < 1.73 || d > 6 || (z < 347 && Math.abs(x - trailX(z)) < 1.6)) continue
    if (d > 3.2 && i % 8 === 0) bush(x, z, 0.3 + 0.84 * rand())
    else {
      const h = 0.12 + 0.31 * rand()
      tuft(x, z, h, i % 3 === 0)
      tuft(x + 0.15, z + 0.19, h * 0.75, true)
      tuft(x - 0.22, z, h * 1.2, true)
    }
  }
  for (const [i, group] of young.entries())
    young[i] = group.filter(([x, z, h]) => pathDistance(x, z) > 1.64 + 0.22 * h)

  saplings(scene, young, H, season, rand, small, overcast)
  return tussocks(scene, straw, season, overcast, rand, small, breeze, true)
}
