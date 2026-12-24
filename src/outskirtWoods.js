// The woods beside the ways that leave the old walking limits. The map's own trees are sparse out
// there, about 45 to the hectare. outskirtWoods.json holds the height of the stand for each square of
// 8 m, read from the elevation survey by tools/outskirt_woods.py. This fills the stands up to what the
// street views of May 2025 show: pine with some spruce inside, and a band of young birch, alder and
// aspen along the open edge of every road. In the north and by the garden streets in the south-east the
// views from above show mixed leaf wood with spruce instead, and hardly a pine.
import stands from './outskirtWoods.json' with { type: 'json' }
import { climbDistance } from './climbPlan.js'
import { ways } from './outskirts.js'
import { streetLine } from './streetLine.js'

const { abs, floor, max, min, sin, sqrt } = Math
const mixed = new Set(['north', 'east'])
const tall = letter => letter === '.' ? -1 : letter <= '9' ? +letter : letter.charCodeAt(0) - 87
const lines = Object.fromEntries(Object.entries(ways).map(([name, list]) => [name, list.map(([points, half]) => {
  const xs = points.map(p => p[0]), zs = points.map(p => p[1]), room = 75
  return { ...streetLine(points), half, west: min(...xs) - room, east: max(...xs) + room, north: min(...zs) - room, south: max(...zs) + room }
})]))

export function standAt(x, z) {
  for (const { name, west, north, cell, rows } of stands) {
    if (name === 'crags') continue
    const row = rows[floor((z - north) / cell)], letter = row?.[floor((x - west) / cell)]
    if (letter && letter !== '.') return tall(letter)
  }
  return -1
}
// The wood round the granite steps east of the town: pine and birch on the rock, spruce between
// them, and a few young ones at the foot.
function cragWoods({ H, plants, clear }, { west, north, cell, rows }, rand) {
  let count = 0
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const stand = tall(row[i])
      if (stand < 3) continue
      const x0 = west + i * cell, z0 = north + j * cell, away = climbDistance(x0 + cell / 2, z0 + cell / 2)
      const many = (away < 24 ? 1.9 : 1.3) * (.7 + .6 * rand()), patch = sin(.071 * x0 + 1.7 * sin(.043 * z0)) + sin(.063 * z0 - .4)
      for (let n = 0; n < many; n++) {
        const x = x0 + cell * rand(), z = z0 + cell * rand(), roll = rand(), size = rand(), kind = rand(), own = [rand(), rand(), rand()]
        if (roll > many - n || climbDistance(x, z) < 4.4 || !clear(x, z, 1.7)) continue
        const h = min(19, 1.12 * stand + 1.8) * (size < .3 ? .4 + .8 * size : .74 + .3 * size), leaf = kind < .36 - .14 * patch
        plants.trees.push([x, z, max(2.2, h), leaf ? [0, 1, 2, 1, 3][floor(5 * rand())] : kind > .72 ? -1 - floor(3 * rand()) : -4, 0, undefined, undefined, ...own])
        count++
      }
      if (away > 9 && away < 26 && rand() < .4) {
        const x = x0 + cell * rand(), z = z0 + cell * rand(), h = .6 + 1.5 * rand() * rand(), turn = [rand(), rand(), rand()]
        if (climbDistance(x, z) > 9 && clear(x, z, .5 + .6 * h)) plants.shrubs.push(x, H(x, z) - .06 - .08 * h, z, h, 4 + floor(4 * rand()), ...turn)
      }
    }
  })
  return count
}
// Metres from the middle of the nearest open way.
export function wayDistance(name, x, z) {
  let near = Infinity
  for (const line of lines[name]) {
    if (x < line.west || x > line.east || z < line.north || z > line.south) continue
    const [s, off] = line.along(x, z)
    near = min(near, abs(off) + max(0, -s, s - line.length))
  }
  return near
}

// `clear` says whether nothing stands or is driven on within a margin of a point.
export function outskirtWoods({ H, plants, clear }) {
  let seed, count = 0
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const { name, west, north, cell, rows } of stands) {
    // Each side of the town has its own numbers, so a new way leaves the others as they were.
    seed = name === 'south' ? 30517 : 30517 + 7919 * name.charCodeAt(0)
    if (name === 'crags') { count += cragWoods({ H, plants, clear }, { west, north, cell, rows }, rand); continue }
    const leafy = mixed.has(name)
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const stand = tall(row[i])
        const x0 = west + i * cell, z0 = north + j * cell
        // Damp scrub between the plots and the railway: willow and alder no taller than a man or two.
        if (leafy && stand > 0 && stand < 3) for (let n = stand; n > 0; n--) {
          const x = x0 + cell * rand(), z = z0 + cell * rand(), h = 1 + .9 * stand * rand(), turn = [rand(), rand(), rand()]
          if (clear(x, z, .5 + .6 * h)) plants.shrubs.push(x, H(x, z) - .06 - .08 * h, z, h, 4 + floor(4 * rand()), ...turn)
        }
        if (stand < 3) continue
        const away = wayDistance(name, x0 + cell / 2, z0 + cell / 2)
        // Pine and birch take turns in patches of forty or fifty metres.
        const patch = sin(.071 * x0 + 1.7 * sin(.043 * z0)) + sin(.063 * z0 - .4), edge = away < 17
        const many = (edge ? 4.6 : away < 34 ? 3.4 : 2) * (.8 + .4 * rand())
        for (let n = 0; n < many; n++) {
          const x = x0 + cell * rand(), z = z0 + cell * rand(), roll = rand(), size = rand(), kind = rand()
          if (roll > many - n || !clear(x, z, 1.7)) continue
          const leaf = leafy ? kind < (edge ? .8 : .62) - .1 * patch : edge ? kind < .62 - .16 * patch : kind < .24 - .14 * patch
          // Under the crowns of the survey some trees are younger and lower.
          const h = min(19, 1.12 * stand + 1.8) * (size < .3 ? .45 + .8 * size : .74 + .3 * size) * (edge && leaf ? .84 : 1)
          plants.trees.push([x, z, max(2.2, h), leaf ? [0, 1, 2, 1, 3][floor(5 * rand())] : leafy || kind > .9 ? -1 - floor(3 * rand()) : -4])
          count++
        }
        // Young growth and bushes fill the edge, a few stand deeper in.
        for (let n = edge ? 2 : away < 34 ? 1 : 0; n > 0; n--) {
          const x = x0 + cell * rand(), z = z0 + cell * rand(), h = .6 + 1.7 * rand() * rand() + (edge ? .5 : 0), turn = [rand(), rand(), rand()]
          if (clear(x, z, .5 + .6 * h)) plants.shrubs.push(x, H(x, z) - .06 - .08 * h, z, h, 4 + floor(4 * rand()), ...turn)
        }
      }
    })
    // Rough grass on both sides of every open way, thinner between the trunks.
    for (const { length, spot } of lines[name]) for (let s = 0; s < length; s += .42) for (const side of [-1, 1]) {
      const off = side * (1.8 + 9.5 * rand() ** 1.5), [x, z] = spot(s, off), size = rand(), stand = standAt(x, z)
      if (rand() > (stand > 3 ? .62 : .95) || !clear(x, z, .34)) continue
      plants.meadow.push(x, H(x, z) - .03, z, .12 + .2 * size + .1 * max(0, sin(.17 * s + side)))
    }
  }
  return count
}
