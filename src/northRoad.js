import { shoulderLip, vergeCoord, vergePoint, vergeRise } from './okunovkaVerge.js'
import { roadIndex } from './roads.js'
import { lakeView } from './lakeWoods.js'

export const onNorthRoad = ([x, z]) => (x === -299.2 && z === -571.9) || (x === -597.4 && z === -1303.4)
const { sin, cos, hypot } = Math
function generator(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
// Stable locations for the nearest pines. Both the collision grid and the
// renderer use these, including gaps where the side tracks enter the woods.
const plans = new WeakMap()
export function northStand(roads) {
  if (plans.has(roads)) return plans.get(roads)
  const trunks = [],
    verges = []
  plans.set(roads, { trunks, verges })
  const road = roads.filter(([p, w, dirt]) => !dirt && w > 6 && onNorthRoad(p[0]))
  if (!road.length) return { trunks, verges }
  const lookup = roadIndex(roads),
    random = generator(7847)
  for (const [path, width] of road)
    for (let j = 1; j < path.length; j++) {
      const [x, z] = path[j - 1],
        [X, Z] = path[j],
        length = hypot(X - x, Z - z)
      const u = (X - x) / length,
        v = (Z - z) / length
      for (const s of [-1, 1])
        for (let d = 0.5 + random(); d < length; d += 0.67 + random() * 0.46) {
          const point = (t) => [x + u * d - s * v * (t + width * 0.5), z + v * d + s * u * (t + width * 0.5)]
          const [a, b] = point(0.7)
          if (b > -734 || b < -1532 || (b < -1490 && s < 0)) continue
          if (!lookup.blocked(a, b, path, 1.6)) verges.push(point)
          const [px, pz] = point(1.93 + random() * 2.23)
          if (random() > 0.119 || lookup.blocked(px, pz, null, 1.75)) continue
          if (trunks.some(([a, b]) => (px - a) ** 2 + (pz - b) ** 2 < 2.6 ** 2)) continue
          const h = 11.41 + random() * 8.26
          trunks.push([px, pz, h, 0.129 + h * 0.004 * random()])
        }
    }
  // The pines above the lake stand beyond the drainage hollow. Keep
  // their feet on that bank, preserving gaps at mapped turnoffs.
  for (const stem of trunks) {
    const [u, w] = vergeCoord(stem[0], stem[1])
    if (u < -32 || u > 75 || w < 0 || w >= 7.5) continue
    const [x, z] = vergePoint(u, w + 2.65)
    if (!lookup.blocked(x, z, null, 1.75)) {
      stem[0] = x
      stem[1] = z
    }
  }
  const pine = generator(16548)
  for (let j = 0; j < 96; j++) {
    const u = pine() * 122 - 36
    const w = j % 3 === 1 ? 8.9 + pine() * 5.6 : -6.4 - pine() * 7.7
    const [x, z] = vergePoint(u, w)
    if (lookup.blocked(x, z, null, 1.75) || trunks.some(([a, b]) => hypot(a - x, b - z) < 1.62)) continue
    trunks.push([x, z, 10.5 + pine() * 8.5, 0.084 + pine() * 0.094])
  }
  // The embankment pinches between the road and the stream mouth.
  // Trim the same trees from the rendered set and the Walk obstacles.
  for (let j = trunks.length - 1; j >= 0; j--) {
    const [x, z] = trunks[j]
    const [u, w] = vergeCoord(x, z)
    if ((u > 26 && u < 95 && w > 10.65) || hypot(x + 689.3, z + 1443.7) < 3.7) trunks.splice(j, 1)
  }
  // The large pines bracketing the thinner, forked stems are common to
  // both 2017 views. Keep their planned positions in the collision set.
  for (const [u, w, height, radius] of [
    [2.61, 9.34, 14.2, .096], [3.91, 8.03, 16.38, .122], [5.79, 9.74, 17.04, .19],
  ]) trunks.push([...vergePoint(u, w), height, radius])
  // Only the stretch above the lake is planted here. See lakeWoods.js for the rest of the way.
  for (let j = trunks.length - 1; j >= 0; j--) if (!lakeView(trunks[j][0], trunks[j][1])) trunks.splice(j, 1)
  return { trunks, verges }
}

export function forestShoulders({ scene, H: base, plants, roads, Batch, assets, frame, rod, cable }) {
  const H = (x, z) => base(x, z) + vergeRise(x, z)
  const { trunks, verges } = northStand(roads)
  const delta = frame(0, 0, 0, 0).local
  const random = generator(9062)
  const shrub = (x, y, z, h, k) =>
    plants.shrubs.push(x, y, z, h, k, random() * 0.53, random() * 0.64, random())
  for (const point of verges) {
    const spot = point(0.59 + random() * 0.81)
    if (!lakeView(...spot)) continue
    // Keep a packed strip up to the lip. Shorter tufts grow along the
    // rim, the taller ones farther down the bank. Hold the seeded order.
    const [along, off] = vergeCoord(...spot)
    const lip = off > 0 ? shoulderLip(along) : 4.04
    const gap = Math.abs(off) - lip
    const [x, z] = gap < .11 ? vergePoint(along, Math.sign(off) * (lip + .11 + (.11 - gap) * .47)) : spot
    const y = H(x, z),
      h = (0.16 + random() * 0.39) * Math.min(1, .51 + 1.8 * Math.abs(gap))
    plants.grass.push(x, y - 0.04, z, h)
    if (random() < 0.63) plants.meadow.push(x, y - 0.033, z, h * 0.82)
    if (random() < 0.25) plants.flowers.push(x, y - 0.04, z, h * 0.96)
    const edge = 1.32 + random() * 1.37
    const [a, b] = point(edge)
    const density = 0.57 + 0.27 * sin(x * 0.24 + z * 0.47) + 0.29 * cos(z * 0.182)
    // Single bushes with gaps between them. A row of them reads as a clipped hedge.
    if (random() < density * .3) shrub(a, H(a, b) - 0.16, b, 0.5 + random() * 1.05, random() > 0.5 ? 5 : 7)
    if (random() < 0.074) {
      const [u, v] = point(3.44 + random() * 1.5)
      plants.trees.push([u, v, 3 + random() * 4.9, -1 - Math.floor(random() * 4)])
    }
  }
  // Pines have a dark, coarse foot and orange-grey upper bark. Use a separate
  // patch of branches per crown so it has depth from both sides of the road.
  const tiles = new Map()
  for (const [x, z, h, r] of trunks) {
    const k = Math.floor(z / 130)
    if (!tiles.has(k)) tiles.set(k, new Batch())
    const bark = tiles.get(k),
      y = H(x, z)
    plants.posts.push(x, y + h, z, r)
    const leanX = random() - 0.5,
      leanZ = random() - 0.5
    const stem = (t) => [x + leanX * t, y + h * t, z + leanZ * t]
    const [u, w] = vergeCoord(x, z)
    const byLake = u > -41 && u < 92 && Math.abs(w) < 22
    const highCrown = byLake && w > 0 && Math.abs(u) < 22
    function branch(a, b, r0, r1, n, color) {
      const [u, v, w] = a,
        dx = b[0] - u,
        dy = b[1] - v,
        dz = b[2] - w
      const l = hypot(dx, dy, dz),
        alpha = Math.atan2(dz, dx)
      const c = cos(alpha),
        s = sin(alpha)
      function ring([X, Y, Z], rad, i) {
        const t = (i * 2 * Math.PI) / n,
          A = cos(t) * rad,
          B = sin(t) * rad
        return [X - A * s - (B * c * dy) / l, Y + (B * hypot(dx, dz)) / l, Z + A * c - (B * s * dy) / l]
      }
      for (let i = 0; i < n; i++) {
        const q = i / n,
          d = (i + 1) / n
        bark.face([ring(a, r0, i), ring(b, r1, i), ring(b, r1, i + 1), ring(a, r0, i + 1)], color, [
          q,
          0,
          q,
          l * 0.4,
          d,
          l * 0.4,
          d,
          0,
        ])
      }
    }
    branch(stem(-0.027), stem(0.039), 1.66 * r, r, 8, 0x514039)
    branch(stem(0.039), stem(0.34), r, r * 0.81, 8, byLake ? 0x483c31 : 0x735951)
    branch(stem(0.34), stem(0.73), r * 0.81, r * 0.57, 7, byLake ? 0x805332 : 0xa87554)
    branch(stem(0.73), stem(1), r * 0.57, 0.028, 6, 0xa87d5d)
    for (let i = 0; i < 19; i++) {
      const t = 0.16 + i * 0.043,
        angle = i * 2.4 + random() * 0.56
      const living = t > (byLake ? 0.296 : 0.49) + 0.109 * sin(x + z),
        span = living ? (0.53 + random() * 0.68) * h * 0.114 * (1.6 - t) : 0.21 + random() * 0.54
      const a = stem(t)
      const b = [
        a[0] + cos(angle) * span,
        a[1] + (living ? 0.42 : -0.24) * random(),
        a[2] + sin(angle) * span,
      ]
      branch(a, b, r * (living ? 0.24 : 0.162), 0.013, 4, 0x705140)
      if (living) {
        const scale = 2.46 + random() * 1.97
        // Dry lower branches at the lake. Keep the same three random
        // draws as a leafy spray so trees along the rest of the road stay put.
        if (highCrown && t < .54 + .087 * sin(x + z)) {
          const end = delta(...b)
          cable(end, end.clone().add(delta(.35 * random(), .12 + .23 * random(), .51 * random() - .25)), 0x4e4032)
        } else shrub(b[0], b[1] - 0.24 * scale, b[2], scale, 8 + (i % 4))
      }
    }
    shrub(x + leanX, y + 0.893 * h, z + leanZ, 3.61, 8)
  }
  shoreUnderstory({ plants, H, frame, rod, cable, lookup: roadIndex(roads) })
  ditchPlants(H, plants, cable, frame)
  for (const batch of tiles.values()) {
    const mesh = batch.finish(scene, assets.concrete_moss, {}, true)
    mesh.material.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        `
       vec2 c=vMapUv;
       float grain=texture2D(map,c*vec2(2.4,.68)).r;
       float knots=texture2D(map,c*vec2(.83,.38)).g;
       float split=texture2D(map,c*vec2(4.8,1.6)).g;
       float groove=texture2D(map,c*vec2(3.6,.57)).r;
       float ridges=smoothstep(.385,.471,grain*.58+knots*.26+split*.41);
       diffuseColor.rgb*=max(.23,.015+.31*grain+.82*ridges+.76*groove);
     `,
      )
    }
  }
}

// Leafless stems carry through winter. Groups of deciduous crowns fill
// their higher forks in summer, with dark spruce seedlings underneath.
function shoreUnderstory({ plants, H, frame, rod, cable, lookup }) {
  const rand = generator(21904)
  const delta = frame(0, 0, 0, 0).local
  const stems = [
    [1.64, 6.62, 4.3],
    [3.32, 6.98, 2.15],
    [-2.18, 7.8, 7.41],
    [7.44, 7.35, 8.7],
    [8.02, 7.21, 7.68],
    [11.06, 7.18, 9.46],
  ]
  for (let j = 0; j < 220; j++) {
    const u = rand() * 118 - 37
    const w = (j % 2 ? 1 : -1) * (6.32 + rand() * 6.8)
    const h = rand() < 0.36 ? 0.82 + rand() * 2.13 : 3.5 + rand() * 6.28
    if (Math.abs(u) < 4 && w > 0 && w < 9) continue
    stems.push([u, w, h])
  }
  // The shore slopes away rapidly beyond the rim. Use tall, narrow
  // forked stems on that lower ground, with foliage only at their tips.
  // A nearly upright sapling and a low fork mark the bottom of the
  // hollow in both January views. Keep their feet below the root shelf.
  stems.push([1.48, 5.86, 5.32], [2.54, 5.79, 1.44])
  for (const [u, w] of [
    [-7.29, 11.4], [-5.31, 9.48], [-4.07, 10.6], [-3.46, 9.37],
    [-2.89, 12.37], [-1.34, 10.6], [-.8, 9.38], [.64, 13.5], [1.51, 11.86], [2.22, 12.5],
    [4.83, 13.21], [6.87, 12.94], [9.05, 10.25], [12.83, 9.5],
  ]) stems.push([u, w, 9.6 + 2.36 * sin(u * 5), true])
  for (const [u, w, h, slender] of stems) {
    const [x, z] = vergePoint(u, w)
    if (lookup.blocked(x, z, null, 0.76) || H(x, z) < 43.84) continue
    const { local } = frame(x, H(x, z), z, 0)
    const crowns = []
    const trunks = w < 6 ? 1 : h < 3.2 ? 4 : 2
    const brush = w > 0 && Math.abs(u) < 22
    const lowFork = brush && w < 6 && h < 2
    for (let n = 0; n < trunks; n++) {
      const a = n * 2.55 + rand() * 1.1
      const lean = (0.054 + 0.12 * rand()) * h * (slender ? .6 : brush && w < 6 && h > 4 ? .15 : 1)
      const reach = h * (1 - 0.16 * n)
      const color = rand() < 0.26 ? 0x685f51 : rand() < 0.4 ? 0x4f4638 : 0x38332f
      let base = local(0.08 * n, -0.156, 0.03 * n)
      for (let i = 1; i <= 5; i++) {
        const t = i * 0.2
        const tip = local(t * lean * sin(a) + 0.1 * rand(), reach * t, t * lean * cos(a) + 0.1 * rand())
        const radius = (0.002 + (slender ? .0036 : lowFork ? .016 : .007) * h) * (1.1 - .76 * t)
        if (radius > 0.01) rod(base, tip, radius, color)
        else cable(base, tip, color)
        if (i > 1 || (slender && i === 1)) {
          for (let b = 0; b < 2; b++) {
            const angle = a + i * 2.44 + b * 2.63
            const width = 0.08 + (1.46 - t) * (0.059 + 0.096 * rand()) * h
            const end = tip
              .clone()
              .add(delta(width * sin(angle), width * (0.31 + 0.89 * rand()), width * cos(angle)))
            if (lowFork && i < 4) rod(tip, end, .009, color)
            else cable(tip, end, color)
            if (brush) {
              // Fine side shoots hang below the crowns when the leaves fall.
              const side = angle + 1.32
              const joint = end.clone().add(delta(.27 * sin(side), .29 + .18 * sin(a), .27 * cos(side)))
              cable(end, joint, color)
              cable(joint, joint.clone().add(delta(.21 * sin(angle), .34, .22 * cos(angle))), color)
              cable(joint, joint.clone().add(delta(.36 * sin(side), .16, .21 * cos(side))), color)
            }
            for (let k = 0; k < 3; k++) {
              const spur = end
                .clone()
                .add(delta(0.85 * rand() - 0.42, 0.08 + 0.42 * rand(), 0.73 * rand() - 0.37))
              cable(k === 2 ? end : tip.clone().lerp(end, 0.54 + k * 0.22), spur, color)
            }
          }
          if (i >= (slender ? 4 : 3)) {
            // Thin tops with the lake and the sky showing through, not one round head.
            const size = Math.min(h * 0.42, .74 + 0.62 * rand())
            crowns.push([tip.x, tip.y - 0.3 * size, tip.z, size, .3])
            const turn = a + i * 2.44, out = size * .62
            crowns.push([tip.x + out * sin(turn), tip.y - .55 * size, tip.z + out * cos(turn), size * .82])
          }
        }
        base = tip
      }
    }
    plants.trees.push([x, z, h, 2, 0, crowns])
  }
  // Short, spreading spruce tips break up the silhouettes at the ice.
  // Keep their bases on the downhill side of the bank, clear of the lane.
  const spray = generator(32542)
  for (const [u, w, h] of [
    [-4.1, 9.6, 1.31], [-1.09, 8.27, 1.48], [.67, 9.3, 1.91],
    [2.34, 7.57, .72], [5.02, 9.3, 1.37], [6.03, 8.95, 1.82], [11.4, 8.15, 1.66],
  ]) {
    const [x, z] = vergePoint(u, w)
    const y = H(x, z)
    for (let i = 0; i < 3; i++) {
      const size = h * (.69 - .12 * i)
      plants.shrubs.push(x + .11 * sin(u + i), y + h * (.055 + i * .26), z, size,
        8 + Math.floor(spray() * 4), .24, .32, spray())
    }
  }
  // Scattered, short firs on the grassy rim. Leave the view to the lake
  // below the canopy, and a denser second row on the inland side.
  for (let j = 0; j < 445; j++) {
    const u = rand() * 135 - 43
    const w = (j % 2 ? 1 : -1) * (6.7 + rand() * 8.4)
    const [x, z] = vergePoint(u, w)
    if (H(x, z) < 43.78 || lookup.blocked(x, z, null, 1.9)) continue
    const size = rand()
    // The ice shows between the trunks over a low, broken fringe.
    // The opposite bank has taller growth and very little open sky.
    const h = w > 0 ? .32 + size ** 2 * (u > -14 && u < 31 ? 1.07 : 1.87)
      : .87 + size ** 1.32 * 7.42
    plants.trees.push([x, z, h, -1 - Math.floor(rand() * 4)])
  }
}

// Low spruces and coarse stubble rooted on the sides of the hollow.
// Keep them out of the road, where the grader clears a wide shoulder.
function ditchPlants(H, plants, cable, frame) {
  const random = generator(71301)
  for (let j = 0; j < 1830; j++) {
    const u = random() * 99 - 31
    const w = (random() < 0.72 ? 1 : -1) * (5.29 + random() * 2.98)
    const [x, z] = vergePoint(u, w)
    const y = H(x, z)
    if (random() < 0.072) {
      const h = 0.28 + random() ** 2 * 0.81
      plants.trees.push([x, z, h, -1 - Math.floor(random() * 4)])
    } else {
      plants.grass.push(x, y - 0.036, z, 0.093 + 0.178 * random())
      if (random() < 0.54) plants.meadow.push(x, y - 0.031, z, 0.12 + random() * 0.21)
      if (random() < 0.13)
        plants.shrubs.push(x, y - 0.085, z, 0.26 + random() * 0.49, 5, random(), random(), random())
    }
    if (Math.abs(u) < 24 && random() < 0.26) {
      const { local } = frame(x, y, z, 0)
      for (let s = 0; s < 3; s++) {
        const t = s * 2.13 + random()
        const h = 0.09 + random() * 0.26
        const dx = sin(t) * .14, dz = cos(t) * .14
        const mid = local(dx * .47, h * .63, dz * .47)
        cable(local(0, -.065, 0), mid, 0x514634)
        cable(mid, local(dx, h, dz), 0x615440)
      }
    }
  }
}
