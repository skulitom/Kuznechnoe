// What grows along the edge of lake Okunovka: a belt of bogbean, marsh cinquefoil and water arum
// that reaches out from the bank, rafts of small water-lilies farther out, and thin stems of water
// lobelia. The stretches and spots listed here were photographed on 20 July 2025. Of the shore between
// them nothing is known, so where it has such a belt and how wide that is are estimates, and so are
// the lilies there. The beach and the granite stay open.
import { drift, hash } from './fallenSticks.js'
import { bedGrid } from './lakeBed.js'
import { outlineDistance } from './outline.js'
import { shoreWander } from './shoreline.js'
import { okunovka, shoreRock } from './shoreRockPlan.js'

const { floor, hypot, max, min, sqrt } = Math
const smooth = (a, b, v) => (v = min(1, max(0, (v - a) / (b - a)))) * v * (3 - 2 * v)
// Rows of plants hold the place of the kind in this list.
const sorts = ['bogbean', 'cinquefoil', 'calla', 'umbel', 'waterhorsetail', 'loosestrife', 'lobelia']
const tall = { bogbean: .27, cinquefoil: .42, calla: .2 }

// The closed belts of the photographs, along the bank from one point to the next. Each point says how
// many metres the bogbean reaches out there. The shares are how much of the ground a plant covers,
// and `spots` how far apart the patches of water arum lie.
const stretches = [
  { bank: [[-735, -1250, 4], [-719, -1213, 4], [-713, -1203, 9], [-699, -1190, 11], [-682, -1188, 11], [-674.5, -1187.3, 8], [-669, -1195, 4]], bogbean: .8, cinquefoil: .7, calla: .7, spots: 10, deep: 2.6, swamp: true },
  { bank: [[-851, -1273, 4], [-836, -1278, 4]], bogbean: .4, cinquefoil: .3, calla: .5, spots: 7, deep: 1.6 },
  { bank: [[-993, -1412, 1], [-983, -1399, 1]], bogbean: 0, cinquefoil: .15, calla: 0 },
  { bank: [[-955, -1362, 4], [-940.5, -1351.6, 4]], bogbean: .75, cinquefoil: .3, calla: 0 },
  { bank: [[-1045.9, -1492.5, 2], [-1045.7, -1479.6, 2]], bogbean: 0, cinquefoil: .75, calla: .3, spots: 5, deep: .8 },
]
// Water-lilies on the photographs: the middle of a raft, its reach, and the share of the water under
// the small leaves and under the large white ones.
const rafts = [
  [-757, -1274, 7, .65, 0], [-748, -1277, 7, .65, 0], [-741.5, -1272.5, 5, .55, 0], [-741, -1270.5, 2.6, 0, .8],
  [-836, -1286, 4.5, .4, .12], [-990, -1412, 5, .25, 0], [-984, -1406, 5, .25, 0], [-1044, -1487, 5.5, .3, .3], [-673, -1378, 4.5, .08, 0],
]
// Single plants on the photographs: kind, middle, how many copies stand along the bank, and their size.
// They are moved to where the lake has its bank here and no boulder lies, the first loosestrife by 20 m
// and the others by a few.
const singles = [
  ['waterhorsetail', -739.9, -1259.9, 3, 1.1], ['waterhorsetail', -681.5, -1190.5, 3, .8],
  ['loosestrife', -989.9, -1407.6, 1, 1], ['loosestrife', -1045.4, -1496.2, 1, 1.1], ['loosestrife', -748.5, -1265, 1, .95],
  ['lobelia', -987.6, -1414.4, 7, 1], ['lobelia', -944.3, -1361.2, 3, 1],
]

// The bank as a way round the lake. It runs where the ground dips under the water, a little inside
// the outline of the map. `near` tells how far along it a spot lies and how far out on the water,
// or below zero how far inland, and `at` turns that round.
function bankWay(ring) {
  const reach = 18, cell = 9, sides = [], filed = new Map(), key = (i, j) => i * 4096 + j
  let area = 0, long = 0
  ring.forEach(([a, b], k) => {
    const [u, v] = ring[(k + 1) % ring.length], length = hypot(u - a, v - b)
    area += a * v - b * u
    if (length) sides.push({ a, b, dx: (u - a) / length, dz: (v - b) / length, length, from: long })
    long += length
  })
  const inward = area > 0 ? 1 : -1
  sides.forEach((side, k) => {
    const { a, b, dx, dz, length } = side, last = sides.at(k - 1), next = sides[(k + 1) % sides.length]
    // At a corner both sides count, or a spot behind it would seem to lie on the wrong side.
    side.out = [last, side, next].map((p, n) => n === 1 ? [-dz * inward, dx * inward] : [-(p.dz + dz) * inward, (p.dx + dx) * inward])
    for (let i = floor((min(a, a + dx * length) - reach) / cell); i <= (max(a, a + dx * length) + reach) / cell; i++)
      for (let j = floor((min(b, b + dz * length) - reach) / cell); j <= (max(b, b + dz * length) + reach) / cell; j++)
        filed.set(key(i, j), [...filed.get(key(i, j)) ?? [], side])
  })
  return {
    long, cells: [...filed.keys()].map(k => [floor(k / 4096 + .5) * cell, (k - 4096 * floor(k / 4096 + .5)) * cell, cell]),
    near(x, z) {
      let least = reach * reach, found
      for (const side of filed.get(key(floor(x / cell), floor(z / cell))) ?? []) {
        const { a, b, dx, dz, length, from, out } = side, t = min(length, max(0, (x - a) * dx + (z - b) * dz))
        const u = x - a - t * dx, v = z - b - t * dz, d = u * u + v * v
        if (d >= least) continue
        const [m, n] = out[t === 0 ? 0 : t === length ? 2 : 1]
        least = d
        found = { along: from + t, out: u * m + v * n < 0 ? -1 : 1 }
      }
      if (found) found.out = found.out * sqrt(least) - shoreWander(x, z)
      return found
    },
    at(along, out = 0) {
      const { a, b, dx, dz, from } = sides.find(side => along <= side.from + side.length) ?? sides.at(-1), t = along - from
      const x = a + dx * t, z = b + dz * t, off = out + shoreWander(x, z)
      return [x - dz * inward * off, z + dx * inward * off]
    },
  }
}

const onBeach = (x, z) => x > -870 && x < -760 && z < -1490
const onGranite = (x, z) => x > -846 && x < -732 && z > -1304 && z < -1254

export function shorePlan(lakes, streams, roads) {
  const { west, north, step, cols, rows: lines } = bedGrid, cover = new Uint8Array(3 * cols * lines), lake = okunovka(lakes)
  if (!lake) return { plants: new Float32Array(), cover }
  const [level, ring] = lake, way = bankWay(ring), rows = [], bare = shoreRock(lakes).bare
  const height = (x, z) => streams.shoreHeight(x, z) - level
  // Nothing floats, stands on a path or grows out of the granite. A plant in the water stands a little below its surface.
  const put = (kind, x, z, size, margin = .5) => {
    const y = height(x, z)
    if (roads.blocked(x, z, null, margin) || y > 0 && bare(x, z) > -.3) return false
    rows.push(sorts.indexOf(kind), x, level + max(-.03, y), z, size)
    return true
  }

  // For every half metre of the bank: how far the belt reaches out, and what it is made of.
  const known = stretches.map(({ bank, ...rest }) => ({ bank: bank.map(([x, z, wide]) => [way.near(x, z).along, wide]), ...rest }))
  const belt = Array.from({ length: Math.ceil(2 * way.long) }, (_, n) => {
    const along = n / 2, [x, z] = way.at(along)
    for (const { bank, ...plants } of known) {
      const k = bank.findIndex(([s], i) => i && along <= s)
      if (along < bank[0][0] || k < 0) continue
      const [[s, a], [t, b]] = [bank[k - 1], bank[k]]
      return { ...plants, from: bank[0][0], wide: a + (b - a) * (along - s) / (t - s) }
    }
    const grows = drift(x, z, 38, 901)
    if (grows < .5 || onBeach(x, z) || onGranite(x, z) || roads.blocked(x, z, null, 2.5)) return
    // Water arum wants flat ground. The land behind most of this shore stands higher in the model
    // than it does in the photographs, so only the first steps from the water count.
    const rise = max(...[-1.5, 0, 1.5].map(s => height(...way.at(min(way.long, max(0, along + s)), -2.5))))
    return { bogbean: .75, cinquefoil: .65, calla: rise < .7 ? .6 : 0, deep: 1.2, wide: (2 + 3 * drift(x, z, 14, 902)) * (.3 + .7 * smooth(.5, .57, grows)) * (rise > 1.2 ? .6 : 1) }
  })

  // One place in every square of half a metre, and what comes up there.
  function choose(x, z, along, out) {
    const here = belt[floor(2 * along)]
    if (!here) return
    const lot = hash(x, z, 910), { bogbean, cinquefoil, calla, wide, spots, deep, from, swamp } = here
    // The outer edge is ragged, and there are gaps with dark water.
    const edge = wide - 1.3 * drift(x, z, 1.9, 905), gaps = .55 + .9 * drift(x, z, 1.3, 906)
    if (out > max(edge, deep ?? 0)) return
    const patch = spots ? spots / 2 - Math.abs((along - from + 3 * drift(x, z, 5, 903)) % spots - spots / 2) > spots / 2 - 2 : drift(x, z, 6, 903) > .6
    if (calla && patch && out > -.3 && out < deep) return lot < calla * gaps ? 'calla' : undefined
    if (out < -1.5) {
      // The mapped swamp behind the south-eastern bay, as far as the ground is low enough here.
      if (swamp && x > -735 && x < -674 && z > -1243 && z < -1174 && height(x, z) < 1 && lot < .25) return drift(x, z, 5, 907) > .5 ? 'calla' : 'bogbean'
      return
    }
    if (height(x, z) > .5) return
    if (out < .8 && lot < cinquefoil * gaps * (out < 0 ? 1 : 1 - out)) return 'cinquefoil'
    if (out > 0 && out < edge && hash(x, z, 908) < bogbean * gaps) return 'bogbean'
  }
  const green = new Float32Array(cols * lines)
  for (const [a, b, side] of way.cells) for (let i = 0; i < 2 * side; i++) for (let j = 0; j < 2 * side; j++) {
    const u = a + i / 2, v = b + j / 2, x = u + .25 + .44 * (hash(u, v, 930) - .5), z = v + .25 + .44 * (hash(u, v, 931) - .5)
    const spot = way.near(x, z)
    if (!spot || spot.out < -13 || spot.out > 13) continue
    const kind = choose(x, z, spot.along, spot.out)
    if (!kind || !put(kind, x, z, tall[kind] * (.85 + .3 * hash(x, z, 911))) || spot.out < 0) continue
    // From afar the belt is a green rim on the water, so its share of every square of the bed counts too.
    const p = (x - west) / step, q = (z - north) / step, k = floor(p), l = floor(q)
    for (const [m, n] of [[0, 0], [1, 0], [0, 1], [1, 1]]) green[(l + n) * cols + k + m] += (1 - Math.abs(p - k - m)) * (1 - Math.abs(q - l - n))
  }
  // Single white umbels of cowbane and milk-parsley, one to every twelve metres of the belt.
  for (let n = 0; n < way.long / 12; n++) {
    const along = 12 * (n + hash(n, 0, 912)), [x, z] = way.at(along, .7 * hash(n, 0, 913) - .5)
    if (belt[floor(2 * along)]?.wide > 1.5) put('umbel', x, z, .78 + .22 * hash(n, 0, 914))
  }

  // Loose groups, strung out along the bank.
  const group = (kind, along, out, count, size) => {
    for (let n = 0; n < count; n++) {
      const [x, z] = way.at(along + .8 * (n - (count - 1) / 2) + .5 * hash(along, n, 915), out + 1.4 * (hash(along, n, 916) - .5))
      put(kind, x, z, size * (.9 + .2 * hash(x, z, 917)))
    }
  }
  for (const [kind, x, z, count, size] of singles) {
    const { along, out } = way.near(x, z)
    if (count > 1) group(kind, along, out, count, size)
    else put(kind, x, z, size)
  }
  // Three more groups of lobelia off gentle banks are a guess.
  let last = -Infinity
  for (let along = 60, more = 3; along < way.long && more; along += 5) {
    const [x, z] = way.at(along), open = singles.every(([kind, u, v]) => kind !== 'lobelia' || hypot(u - x, v - z) > 60), here = belt[floor(2 * along)]
    if (along < last + 90 || !open || here?.from || drift(x, z, 40, 922) < .7 || onBeach(x, z) || onGranite(x, z) || height(...way.at(along, -2.5)) > .8) continue
    group('lobelia', along, max(5.5, (here?.wide ?? 0) + 1.5), 4, 1)
    last = along
    more--
  }
  // Another lake to the west has some in its eastern arm.
  const arm = lakes.find(([, outline]) => outlineDistance(outline, -1206, -1522.5) > 0)
  if (arm) for (let n = 0; n < 3; n++) rows.push(sorts.indexOf('lobelia'), -1206.6 + .7 * n, arm[0] - .03, -1523.2 + .8 * n + .3 * (n % 2), 1)

  // The lilies are painted on the water, from their share of every square of the bed.
  for (let j = 0; j < lines; j++) for (let i = 0; i < cols; i++) {
    const x = west + i * step, z = north + j * step, n = j * cols + i, spot = way.near(x, z)
    if (!spot || spot.out < -.5) continue
    const { out } = spot, belted = min(1, green[n] / 9)
    let small = 0, white = 0
    for (const [a, b, r, few, large] of rafts) {
      const near = 1 - smooth(.62 * r, 1.15 * r, hypot(x - a, z - b))
      small = max(small, few * near)
      white = max(white, large * near)
    }
    if (hypot(max(0, Math.abs(x + 815) - 55), max(0, z + 1490)) > 25 && !onGranite(x, z)) {
      const near = smooth(.5, 1.6, out) * (1 - smooth(7.5, 10.5, out))
      small = max(small, near * (.45 - .03 * out) * smooth(.65, .7, drift(x, z, 30, 920)))
      white = max(white, .3 * smooth(2, 3.5, out) * (1 - smooth(8, 9.5, out)) * smooth(.83, .87, drift(x, z, 22, 921)))
    }
    cover.set([small * (1 - belted), white * (1 - belted), belted].map(v => Math.round(255 * v)), 3 * n)
  }
  return { plants: new Float32Array(rows), cover }
}

// The plants of the plan by squares of 16 m, as the woods ask for them. Boulders lie all along this
// shore, which the plan knows nothing about, and nothing grows out of them. `above` gives the height of
// the stone over a spot, or else the height it was asked with.
export function shoreGrowth({ plants }, above) {
  const squares = new Map()
  for (let i = 0; i < plants.length; i += 5) {
    const [sort, x, y, z, size] = plants.subarray(i, i + 5), key = 1000 * floor(x / 16) + floor(z / 16)
    if (!squares.has(key)) squares.set(key, [])
    squares.get(key).push([sorts[sort], x, y, z, size])
  }
  return { grown: (i, j) => (squares.get(1000 * i + j) ?? []).filter(([, x, y, z]) => above(x, z, y) < y + .05) }
}
