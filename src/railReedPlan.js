// Between the two railway lines lies a wetland six hundred metres long. Satellite views of high summer
// show one even bed of tall reeds from the southern lake to the northern one, stands of alder and birch
// in it, a wooded bank along the siding and a closed wood towards the main line. The map has the edge of
// the wetland and of the largest stand. The other outlines follow the satellite view. The height of the
// reeds and every single tree are estimates.
import { edgeField, inRing } from './edgeField.js'
import { matPools } from './railMat.js'
import { marshLevel, railwayLake } from './railMarsh.js'

const { sin, cos, max, min, floor, hypot } = Math
const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
export const reedBox = [52, -728, 316, -172]
const plot = 28

// Alders on slightly higher ground in the northern half, and low willows above the western bay.
const northStand = [[103, -601], [116, -606], [129, -601], [131, -583], [141, -576], [143, -559], [129, -553], [117, -561], [114, -580], [105, -587]]
const bayWillows = [[212, -300], [222, -306], [226, -296], [226.5, -276], [216, -273], [205, -268], [196, -276], [200, -291]]
// The bank between the lake and the main line, and a sunny gap in its wood.
const eastBank = [[270, -152], [281, -152], [283.5, -200], [291, -233], [309, -266], [322, -292], [304, -312], [290, -303], [280, -285], [274, -262],
  [272, -240], [272, -214], [268, -205], [270, -186]]
const glade = (x, z) => hypot((x - 289) / 10, (z + 273) / 12) < 1 || hypot((x - 285) / 6, (z + 243) / 8) < 1

const at = (areas, kind, x, z) => areas?.find(([k, ring]) => k === kind && ring.some(p => p[0] === x && p[1] === z))?.[1]

let last, plan
export function railReeds(data) {
  if (last !== data) {
    last = data
    plan = reedPlan(data)
  }
  return plan
}
function reedPlan({ areas, lakes = [], rails = [] }) {
  const marsh = at(areas, 3, 301.3, -330.7), stand = at(areas, 2, 107.2, -491.3), wood = at(areas, 2, 303.7, -313.8)
  const lake = railwayLake(lakes)?.[1]
  if (!marsh || !stand || !wood || !lake) return null
  // The narrow western bay of the lake has grown over, apart from one pool.
  const from = lake.findIndex(([x, z]) => x === 228.3 && z === -341.8), to = lake.findIndex(([x, z]) => x === 228.3 && z === -306)
  const open = from >= 0 && to > from ? [...lake.slice(0, from + 1), ...lake.slice(to)] : lake
  const tracks = rails.map(line => (Array.isArray(line[0][0]) ? line[0] : line)).filter(line => line.some(([x, z]) => z > -760 && z < -80 && x > 20 && x < 400))
  const siding = tracks.filter(line => line.some(([x, z]) => z > -700 && z < -200 && x < 210))
  let field, holes, shore, pond, bankside, rail, course
  function grids() {
    if (field) return
    field = edgeField([marsh], reedBox, 4, 12)
    pond = edgeField([open], reedBox, 2, 12)
    shore = edgeField([lake], reedBox, 2, 12)
    bankside = edgeField([eastBank], reedBox, 4, 12)
    // A line there and back again encloses nothing and leaves the distance to it.
    rail = edgeField(tracks.map(line => [...line, ...line.slice(1, -1).reverse()]), [40, -728, 372, -88], 2, 9)
    holes = [...[[stand], [northStand], [bayWillows], [matPools[4]]].map(rings => edgeField(rings, reedBox, 4, 12)), pond]
    course = Float32Array.from({ length: 160 }, (_, i) => sidingAt(siding, -724 + 4 * i))
  }
  const within = (grid, x, z) => {
    grids()
    return x > reedBox[0] && x < reedBox[2] && z > reedBox[1] && z < -120 && grid().at(x, z) > 0
  }
  const onLake = (x, z) => within(() => shore, x, z), onPond = (x, z) => within(() => pond, x, z)
  const railGap = (x, z) => {
    grids()
    return -rail.at(x, z)
  }
  // Metres in from the edge of the reeds.
  function depth(x, z) {
    if (x < reedBox[0] || x > reedBox[2] || z < reedBox[1] || z > reedBox[3]) return -12
    grids()
    let d = min(field.at(x, z), reedBox[3] - 3 - z)
    for (const hole of holes) d = min(d, -hole.at(x, z))
    return d
  }
  const tall = (x, z) => 1.75 + .24 * sin(.052 * x + .031 * z) + .2 * sin(.047 * z - .083 * x) + .12 * sin(.21 * x + .17 * z)
  // Thinner at the edge. Narrow leads wander through the bed.
  function cover(x, z) {
    const d = depth(x, z)
    if (d < -1) return 0
    const lead = Math.abs(sin(.043 * x + .9 * sin(.021 * z)) + .6 * sin(.037 * z - .02 * x + .7))
    return ease((d + .8 + .7 * sin(.9 * x + .6 * z)) / 3) * (.3 + .7 * ease(lead / .09))
  }
  // Reeds stand on the ground or in the shallow water of the bay.
  const foot = (x, z, h) => (onLake(x, z) ? marshLevel - .06 : h)
  // How thickly tall grass covers the slope below the siding and the light wood by the main line.
  function verge(x, z) {
    if (z > -176 || z < -700 || x < reedBox[0] || x > reedBox[2]) return 0
    grids()
    const row = (z + 724) / 4, i = floor(row), off = x - course[i] - (course[i + 1] - course[i]) * (row - i)
    if (off < 3 || (off > 30 && bankside.at(x, z) < 0) || depth(x, z) > .6 || onLake(x, z)) return 0
    const patch = .72 + .28 * sin(.23 * x + .4 * sin(.31 * z)) * sin(.19 * z)
    if (off < 30) return ease((off - 3) / 1.6) * patch
    return (glade(x, z) ? 1 : .55) * patch
  }
  // No tree of the coarse forest survey belongs among the reeds or on the lake.
  const bare = (x, z) => x > reedBox[0] && x < reedBox[2] && z > reedBox[1] && z < -120 && (depth(x, z) > .5 || onLake(x, z))
  return { marsh, stand, wood, lake, open, depth, cover, tall, foot, bare, verge, onLake, onPond, railGap, siding, box: reedBox }
}
function sidingAt(siding, z) {
  for (const line of siding) for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [u, v] = line[i]
    if (b !== v && z >= min(b, v) && z <= max(b, v)) return a + (u - a) * (z - b) / (v - b)
  }
  return 999
}

// Tufts for the plots around a visitor. Six numbers each, as for the sedge of the ponds: x, y, z, size,
// kind and a number of its own. Kind 2 is tall reed, 3 the pale sedge of the floating mat, 4 meadow grass.
export function reedPlots(plan, mat, H, blocked) {
  if (!plan) return []
  const [x0, z0, x1, z1] = plan.box, plots = []
  for (let z = z0; z < z1; z += plot) for (let x = x0; x < x1; x += plot) {
    let reeds = false, low = false
    for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) {
      const a = x + i * plot / 4, b = z + j * plot / 4
      reeds ||= plan.depth(a, b) > -1
      low ||= plan.verge(a, b) > 0 || (plan.onPond(a, b) && mat.matEdge(a, b) > -1)
    }
    const centre = [x + plot / 2, max(marshLevel, H(x + plot / 2, z + plot / 2)) + .8, z + plot / 2], radius = plot * .7072 + 2.2
    if (reeds) plots.push({ centre, radius, reed: true, make: () => reedTufts(plan, H, blocked, x, z) })
    if (low) plots.push({ centre, radius, make: () => [...matTufts(plan, mat, x, z), ...grassTufts(plan, H, blocked, x, z)] })
  }
  return plots
}
function scatter(x0, z0, gap, each) {
  let seed = (floor(x0) * 7919 ^ floor(z0) * 104729) >>> 0
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const tufts = []
  for (let b = 0; b < plot - gap / 2; b += gap) for (let a = 0; a < plot - gap / 2; a += gap) {
    const x = x0 + a + gap * random(), z = z0 + b + gap * random(), roll = random(), own = random()
    const tuft = each(x, z, roll, random)
    if (tuft) tufts.push(x, tuft[0], z, tuft[1], tuft[2], own)
  }
  return tufts
}
const reedTufts = (plan, H, blocked, x0, z0) => scatter(x0, z0, .875, (x, z, roll, random) => {
  if (roll > plan.cover(x, z) || blocked(x, z, .5)) return
  return [plan.foot(x, z, H(x, z)) - .06, plan.tall(x, z) * (.84 + .3 * random()), 2]
})
const matTufts = (plan, mat, x0, z0) => scatter(x0, z0, .66, (x, z, roll, random) => {
  if (!plan.onPond(x, z)) return
  const edge = mat.matEdge(x, z)
  if (edge < .15) return
  // Taller tussocks along the pools, low and thin sedge over the moss.
  const rim = 1 - ease((edge - .4) / 2.4), patch = .5 + .5 * sin(.19 * x + .8 * sin(.13 * z)) * cos(.16 * z - .07 * x)
  if (roll > .42 + .4 * rim + .38 * patch) return
  return [mat.matFloor(x, z) - .05, .24 + .2 * patch + .3 * rim + .12 * random(), 3]
})
const grassTufts = (plan, H, blocked, x0, z0) => scatter(x0, z0, .5, (x, z, roll, random) => {
  if (roll > .92 * plan.verge(x, z) || blocked(x, z, .35)) return
  return [H(x, z) - .04, .34 + .36 * random() * (.65 + .35 * sin(.17 * x + .11 * z)), 4]
})

// Trees and bushes around the reeds. Kinds as in the other woods: 0 and 1 birch, 2 alder and willow, 3 aspen.
export function wetWood(plan, H, blocked, plants) {
  if (!plan) return
  let seed = 48817
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { marsh, stand, wood, siding, onLake, railGap } = plan
  function grove(ring, gap, place) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    for (let z = min(...zs); z < max(...zs); z += gap) for (let x = min(...xs); x < max(...xs); x += gap) {
      const a = x + gap * random(), b = z + gap * random(), roll = random(), size = random(), kind = random()
      if (inRing(ring, a, b) && !blocked(a, b, 1.2)) place(a, b, roll, size, kind)
    }
  }
  const tree = (x, z, h, kind) => plants.trees.push([x, z, h, kind])
  const bush = (x, z, h) => plants.shrubs.push(x, max(H(x, z), onLake(x, z) ? marshLevel : -99) - .1, z, h, random() < .8 ? 5 : 7, random() * .7, random(), random())
  // Mostly alder, with birches showing through.
  const wet = k => (k < .2 ? 0 : k < .34 ? 1 : k < .93 ? 2 : 3)
  for (const ring of [stand, northStand]) grove(ring, 4.1, (x, z, roll, size, kind) => {
    if (roll < .12) return
    if (roll < .24) return bush(x, z, 1.6 + 1.9 * size)
    tree(x, z, 6 + 7.5 * size, wet(kind))
  })
  // Grey willows are rounder and lower than the alders and lean out in all directions.
  grove(bayWillows, 3, (x, z, roll, size, kind) => {
    if (roll < .5) bush(x, z, 1.7 + 1.7 * size)
    else if (roll < .86) tree(x, z, 2.6 + 2.2 * size, kind < .12 ? 0 : 2)
  })
  // The map ends the wood at the edge of the wetland. North of the second lake it goes on without this row.
  grove(wood.filter(([, z]) => z > -660), 5.4, (x, z, roll, size, kind) => {
    if (z < -650 || inRing(marsh, x, z) || railGap(x, z) < 6 || roll < .2) return
    if (roll < .34) return bush(x, z, 1.3 + 2 * size)
    tree(x, z, 6.5 + 9 * size, kind < .1 ? -1 - floor(3 * size) : wet(kind))
  })
  grove(eastBank, 4.2, (x, z, roll, size, kind) => {
    if (onLake(x, z) || railGap(x, z) < 5.5) return
    if (glade(x, z)) return roll < .13 ? bush(x, z, .8 + 1.1 * size) : undefined
    if (roll < .16) return
    if (roll < .36) return bush(x, z, 1.4 + 2 * size)
    tree(x, z, 5 + 7 * size, wet(kind))
  })
  // A ragged fringe down the eastern slope of the siding: willow bushes, young birch and aspen.
  for (const line of siding) for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [u, v] = line[i], length = hypot(u - a, v - b), s = v < b ? 1 : -1
    if (min(b, v) < -720 || max(b, v) > -90) continue
    const nx = -(v - b) / length * s, nz = (u - a) / length * s
    for (let d = 0; d < length; d += 2.3) {
      const off = 5.6 + 11 * random() ** 1.3, k = (d + 2 * random()) / length
      const x = a + (u - a) * k + nx * off, z = b + (v - b) * k + nz * off, roll = random(), size = random(), kind = random()
      const thick = .5 + .5 * sin(.047 * z + 1.3 * sin(.021 * x))
      if (z > -178 || z < -700 || blocked(x, z, 1.1) || railGap(x, z) < 5 || onLake(x, z)) continue
      if (roll < .18 + .5 * thick) off > 8 && roll < .1 + .36 * thick ? tree(x, z, 3 + 5.5 * size * (.5 + .5 * thick), kind < .3 ? 0 : kind < .8 ? 2 : 3) : bush(x, z, .8 + 1.9 * size)
    }
  }
  // Tall grass with meadowsweet, mugwort and willowherb between the bushes.
  for (let z = -698; z < -176; z += 1.3) for (let x = reedBox[0]; x < reedBox[2]; x += 1.3) {
    if (!plan.verge(x, z)) continue
    const a = x + 1.3 * random(), b = z + 1.3 * random(), roll = random(), size = random()
    if (roll > .8 * plan.verge(a, b) || blocked(a, b, .5) || railGap(a, b) < 3.2) continue
    plants.meadow.push(a, H(a, b) + .006, b, .22 + .6 * size * (.6 + .4 * sin(.13 * a - .09 * b)))
    if (roll < .035 && sin(.09 * b) > -.2) plants.flowers.push(a, H(a, b) - .02, b, .7 + .5 * size)
  }
  // Willows that have rooted on the mat itself.
  for (const [x, z, r, n] of [[280, -327, 4.4, 9], [250.4, -297, 1.2, 2], [254, -213, 5, 4], [246, -202, 2, 2]])
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + random(), away = r * Math.sqrt(i / n), h = .7 + 1.5 * random()
      if (onLake(x + cos(a) * away, z + sin(a) * away)) bush(x + cos(a) * away, z + sin(a) * away, i < 2 && r > 4 ? 2.1 + h * .5 : h)
    }
}
