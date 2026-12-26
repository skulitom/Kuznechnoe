// Draws what stationRoadsPlan.js lays out along Privokzalnaya and Zavodskaya.
import { Color } from 'three'
import { boxed, toLine } from './highway.js'
import { standingWater } from './hike.js'
import { shoulderTone } from './novostroyekRoad.js'
import { paving } from './paving.js'
import { roadFurniture, sandLot, tapers } from './roadFurniture.js'
import { smoothTar } from './southRoadPlan.js'
import {
  haulRoute, cornerPole, diggers, garage, garageId, lanePoles, laneMeadow, lorries, pavedTo, puddles, roundWillows, sandLots, shelter, shelterWalls, station, stationGrowth, stationRoute, stationShoulders,
  stationStreet, stationWidth, stretch, within, works, worksRoute, worksShoulders, worksStreet, worksWidth, yardWall,
} from './stationRoadsPlan.js'

const { abs, atan2, ceil, floor, hypot, max, min, PI } = Math
const grit = 0xe2e3ee, lanes = [[905.1, 1078.3], [790.1, 1040.4], [766.1, 1004.8]]
const isPiece = (line, [x, z]) => line[0][0] === x && line[0][1] === z

// The generic tapers join successive widths. At the last shoulder the sand
// carries on briefly below the grit past No. 7 and the coat beyond the yards.
function shoulderEnds(route, shoulders, half) {
  const last = max(...shoulders.map(([, end]) => end))
  return shoulders.filter(([, end]) => end === last).map(([, , , edge]) => {
    const side = Math.sign(edge), wide = abs(edge)
    const to = last + 4.5 * (wide - half)
    return { side, last, to, wide, half, spot: route.spot }
  })
}
const dirtHalf = 3.1
const stationEnds = shoulderEnds(station, stationShoulders, dirtHalf)
const worksEnds = shoulderEnds(works, worksShoulders, (worksWidth + 1.1) / 2)

// Both streets and the road past the yards. True if `line` was one of their pieces.
export function stationRoads(line, name, { strip, northRoad, roads, gravel, H }) {
  const lay = (route, wide, shoulders, all) => {
    strip(roads, all, wide + 1.1, .052, shoulderTone)
    for (const [from, to, near, far] of shoulders) strip(roads, stretch(route, from, to), abs(far - near), .05, shoulderTone, 5, (near + far) / 2)
    tapers(roads, shoulders, (wide + 1.1) / 2, shoulderTone, { spot: route.spot, H })
    for (const { side, last, to, wide: outer, half, spot } of route === station ? stationEnds : worksEnds) {
      const corner = (s, reach, u) => [...spot(s, side * reach).slice(0, 2), u, s / 5]
      const pad = [corner(last - .5, half - .5, .5), corner(last - .5, outer, 1),
        corner(to, half, 1), corner(to, half - .5, .5)]
      paving(roads, side > 0 ? pad : pad.reverse(), .046, new Color(shoulderTone), H)
    }
    strip(northRoad, all, wide, .088, smoothTar, 7.2)
  }
  if (name === stationStreet && line.some(([x, z]) => x === stationRoute[0][0] && z === stationRoute[0][1])) {
    lay(station, stationWidth, stationShoulders, stretch(station, 0, pavedTo))
    return true
  }
  // Past the turning at No. 7 the street and its side lanes are pale trodden grit.
  if (name === stationStreet) {
    // The path network keys junctions by their exact coordinates. The drive
    // behind No. 9 meets a through lane at the final mapped vertex.
    const unpaved = stretch(station, pavedTo - 3, station.length)
    strip(roads, unpaved, dirtHalf * 2, .05, shoulderTone)
    strip(gravel, unpaved, 4.8, .074, grit, 5.2)
    return true
  }
  if (lanes.some(end => isPiece(line, end))) {
    strip(gravel, line, 4, .072, grit, 5.2)
    return true
  }
  // The pieces past the garage have no name on the map, but the coat runs on.
  if (isPiece(line, [1086.7, 1142.8]) || isPiece(line, [1108.6, 1182]) || isPiece(line, [1140.6, 1251])) return true
  if (name !== worksStreet) return false
  lay(works, worksWidth, worksShoulders, [...worksRoute, ...haulRoute.slice(6)])
  const sand = new Color(shoulderTone)
  for (const [i, ring] of sandLots.entries()) {
    // The round building and platform drives must show their wheel paths
    // through the bare yard. Their sand used to bury both gravel approaches.
    const lift = i === 0 ? .098 : i === 2 || i === 4 ? .064 : .066
    sandLot(roads, ring, lift, sand, H)
  }
  return true
}

export function stationRoadsides({ data, H, V, frame, rod, cable, solid, tops, plants, garageBatches, scene, season, overcast }) {
  if (!data.buildings.some(([id]) => id === garageId)) return
  let seed = 24029
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { wire, roundWillow } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, station.spot)
  const at = (x, z, a) => frame(x, H(x, z), z, a)

  // ----- Water that stays beside the open yard -----
  const water = standingWater(H, { overcast, season }, puddles.map(([s, off, long, wide]) => ({ long, wide, spot: (u, w) => station.spot(s + u, off + w) })), { lift: .108, open: 1 })
  water.name = 'station road puddles'
  scene.add(water)

  // ----- Timber poles: one with a strut at the corner, one on the grass by the lane -----
  const pins = []
  {
    const { x, z, a, high } = cornerPole, { local, box } = at(x, z, a)
    rod(local(0, -.4, 0), local(.06, high, 0), .13, 0x8b8374)
    rod(local(-.5, -.4, -2.3), local(0, high - .7, -.06), .105, 0x6b4a37)
    box(.05, high - .3, 0, .09, .09, 1.1, 0x4a443b)
    pins.push(local(.05, high - .16, 0))
  }
  for (const { x, z, high, timber } of lanePoles) {
    const { local, box } = at(x, z, -.5)
    rod(local(0, -.4, 0), local(timber ? .12 : 0, high, 0), timber ? .125 : .11, timber ? 0x4c4239 : 0xaeaca5)
    box(timber ? .12 : 0, high - .25, 0, .08, .08, .9, 0x4a443b)
    pins.push(local(timber ? .12 : 0, high - .12, 0))
  }
  wire(pins[1], pins[2])

  // ----- Sheets of corrugated iron round the bins -----
  for (const [[ax, az], [bx, bz]] of shelterWalls) {
    const long = hypot(bx - ax, bz - az), a = atan2(bz - az, bx - ax), n = ceil(long / .19)
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, { box } = at(x, z, a)
      box(0, shelter.high / 2 + .06, i % 2 ? .022 : -.022, long / n, shelter.high - .06, .024, [0x9ea4a5, 0xa8adad, 0x959b9c][floor(random() * 3)])
    }
    const posts = ceil(long / 2.6)
    for (let i = 0; i <= posts; i++) {
      const u = i / posts, { box } = at(ax + (bx - ax) * u, az + (bz - az) * u, a)
      box(0, shelter.high / 2, 0, .075, shelter.high + .3, .1, 0x3f6b4c)
    }
    const mid = at((ax + bx) / 2, (az + bz) / 2, a)
    for (const y of [.35, shelter.high - .2]) mid.box(0, y, .05, long, .06, .05, 0x3f6b4c)
  }

  // ----- The garage of the quarry: pale brick, the red roof falls towards its gates -----
  {
    const { x, z, a, w, d, north, south, ring } = garage, foot = ring.map(([X, Z]) => H(X, Z)), y = max(...foot) - .05, deep = y - Math.min(...foot) + .4
    const { local, box } = frame(x, y, z, a), brick = garageBatches.stone, tone = 0xdcd5c6
    box(0, (.3 - deep) / 2, 0, w + .1, .3 + deep, d + .1, 0x77736b)
    const side = (p, q, hp, hq, long) => brick.face([p(.28), q(.28), q(hq), p(hp)], tone, [0, 0, long / 4.2, 0, long / 4.2, hq / 3.2, 0, hp / 3.2])
    for (const [k, h] of [[-1, north], [1, south]]) side(t => local(-w / 2, t, k * d / 2), t => local(w / 2, t, k * d / 2), h, h, w)
    for (const k of [-1, 1]) {
      side(t => local(k * w / 2, t, -d / 2), t => local(k * w / 2, t, d / 2), north, south, d)
      // The end walls stand a little above the roof, under a cap of pale sheet.
      solid.face([local(k * (w / 2 - .17), north + .34, -d / 2 - .1), local(k * (w / 2 + .19), north + .34, -d / 2 - .1), local(k * (w / 2 + .19), south + .34, d / 2 + .1), local(k * (w / 2 - .17), south + .34, d / 2 + .1)], 0xd8d4ca)
      for (const j of [-1, 1]) solid.face([local(k * w / 2 + j * .18, north - .2, -d / 2 - .1), local(k * w / 2 + j * .18, south - .2, d / 2 + .1), local(k * w / 2 + j * .18, south + .34, d / 2 + .1), local(k * w / 2 + j * .18, north + .34, -d / 2 - .1)], 0xcfc8ba)
    }
    const slope = (v, lift = 0) => (north + (south - north) * (v / d + .5)) + lift, sheets = 15
    for (let i = 0; i < sheets; i++) {
      const u = -w / 2 + .18 + (w - .36) * i / sheets, U = -w / 2 + .18 + (w - .36) * (i + 1) / sheets
      tops.face([local(u, slope(-d / 2 - .3, .1), -d / 2 - .3), local(U, slope(-d / 2 - .3, .1), -d / 2 - .3), local(U, slope(d / 2 + .45, .1), d / 2 + .45), local(u, slope(d / 2 + .45, .1), d / 2 + .45)], [0x93463a, 0x8c4238, 0x9a4c3f][i % 3])
      rod(local(u, slope(-d / 2 - .3, .13), -d / 2 - .3), local(u, slope(d / 2 + .45, .13), d / 2 + .45), .03, 0x7f3b32)
    }
    box(0, south + .02, d / 2 + .42, w - .3, .14, .05, 0x74382f)
    // Three gates in the yard, a door towards the road, and small windows high in the back.
    for (const [i, u] of [-5.3, 0, 5.3].entries()) {
      box(u, 1.72, d / 2 + .03, 3.7, 3.4, .06, 0xbdb6a7)
      for (const k of [-1, 1]) {
        box(u + k * .84, 1.62, d / 2 + .09, 1.64, 3.1, .07, [0x5d6b66, 0x64706b, 0x586660][i])
        for (const h of [.55, 1.6, 2.7]) box(u + k * .84, h, d / 2 + .14, 1.52, .07, .04, 0x4b5752)
      }
      box(u, 1.62, d / 2 + .15, .05, 3.1, .05, 0x3d4744)
      for (const k of [-.62, .62]) box(u + k, 2.45, d / 2 + .14, .36, .4, .03, 0x2f3a3f)
    }
    const end = frame(...local(w / 2, 0, 0), a - PI / 2)
    end.box(1.4, 1.3, .05, 1.1, 2.12, .1, 0x665244)
    for (const [out, top] of [[.55, .2], [1.05, -.02]]) end.box(1.4, top - deep / 2, out / 2, 1.7, deep, out, 0x8b877d)
    end.box(1.4, 2.62, .5, 1.6, .08, 1.05, 0x6f3a31)
    end.box(-1.7, 1.95, .02, 1.32, 1.12, .06, 0xc9c2b3)
    end.box(-1.7, 1.95, .06, 1.12, .92, .03, 0x37444a)
    end.box(-1.7, 1.95, .08, .05, .92, .03, 0xd5cfc2)
    const back = frame(...local(0, 0, -d / 2), a + PI)
    for (const u of [-5.4, -1.8, 1.8, 5.4]) {
      back.box(u, 3.7, .02, 1.5, .84, .06, 0xc9c2b3)
      back.box(u, 3.7, .06, 1.32, .68, .03, 0x37444a)
      back.box(u, 3.7, .08, .05, .68, .03, 0xd5cfc2)
    }
    rod(local(3.4, north - .4, -1.6), local(3.4, north + 1.1, -1.6), .09, 0x5c5a55)
  }

  // ----- Concrete panels across the yard -----
  {
    const [[ax, az], [bx, bz]] = yardWall, long = hypot(bx - ax, bz - az), a = atan2(bz - az, bx - ax), n = Math.round(long / 2.8)
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, { box } = at(ax + (bx - ax) * u, az + (bz - az) * u, a), span = long / n
      box(0, 1.08, 0, span - .05, 2.36, .11, [0xaaa79d, 0xb3afa5, 0xa19e95][i % 3])
      for (const v of [-1, 1]) for (const h of [.72, 1.7]) box(v * span / 4, h, 0, span * .4, .8, .15, 0xb8b4aa)
      box(-span / 2, .95, 0, .2, 2.3, .2, 0x9a978e)
    }
  }

  // ----- Two excavators, known only as yellow shapes from above -----
  for (const [i, { x, z, a }] of diggers.entries()) {
    const { local, box } = frame(x, H(x, z) - .1, z, a), yellow = 0xc09a35, dark = 0x33332f
    for (const k of [-1, 1]) {
      box(0, .44, k * .98, 3.3, .74, .5, dark)
      for (const u of [-1.55, 1.55]) rod(local(u, .44, k * .74), local(u, .44, k * 1.22), .37, dark)
    }
    box(0, .72, 0, 1.6, .4, 1.6, 0x57544c)
    box(-.55, 1.52, 0, 2.5, 1.1, 2.3, yellow)
    box(-1.72, 1.4, 0, .34, 1, 2.24, 0x6b6250)
    box(.62, 1.98, .62, 1.3, 1.62, .98, 0x36444a)
    box(.62, 2.82, .62, 1.42, .1, 1.08, yellow)
    for (const u of [0, 1.24]) for (const v of [.16, 1.08]) box(u, 1.98, v, .08, 1.62, .08, yellow)
    // Boom and stick, with the bucket down on the sand.
    const reach = i ? 4.6 : 5.1, p = (u, y) => local(u, y, -.42)
    rod(p(.5, 1.6), p(2.3, 3.6), .2, yellow)
    rod(p(2.3, 3.6), p(reach - .7, 3), .18, yellow)
    rod(p(reach - .8, 3.15), p(reach, .85), .14, yellow)
    rod(p(1, 1.5), p(2.5, 3.2), .07, 0xa5a7a3)
    box(reach - .1, .42, -.42, .86, .74, .9, 0x55514a)
  }

  // ----- Growth -----
  const { trees, bushes } = stationGrowth(data)
  // The town's own planting keeps off the bare yard and the open grass by the lane.
  // Most of the town's plants grow far from here, so look at the frame of an outline before its sides.
  const framed = points => {
    const [west, east, north, south] = [0, 1].flatMap(k => [min, max].map(f => f(...points.map(p => p[k]))))
    return (x, z) => x >= west && x <= east && z >= north && z <= south
  }
  const area = ring => {
    const near = framed(ring)
    return (x, z) => near(x, z) && within(x, z, ring)
  }
  const lots = sandLots.map(area), bare = lots.slice(0, 5), meadow = area(laneMeadow)
  const near = framed([...sandLots.slice(0, 5), laneMeadow].flat())
  const drop = (x, z, h) => near(x, z) && (bare.some(lot => lot(x, z)) || h > (x < 880 ? 1.4 : 2.6) && meadow(x, z))
  function thin(rows, stride, height) {
    let kept = 0
    for (let i = 0; i < rows.length; i += stride) {
      if (drop(rows[i], rows[i + 2], height ? rows[i + height] : 0)) continue
      if (kept !== i) for (let k = 0; k < stride; k++) rows[kept + k] = rows[i + k]
      kept += stride
    }
    rows.length = kept
  }
  thin(plants.shrubs, 8, 3)
  for (const name of ['grass', 'meadow', 'flowers']) thin(plants[name], 4)
  let kept = 0
  for (const tree of plants.trees) if (!drop(...tree)) plants.trees[kept++] = tree
  plants.trees.length = kept
  plants.trees.push(...trees)
  for (const [x, z, h, kind] of bushes) plants.shrubs.push(x, H(x, z) - .08, z, h, kind, .3 + .4 * random(), .34 + .4 * random(), .2 + .55 * random())
  for (const w of roundWillows) roundWillow({ s: w[0], off: w[1], radius: w[2], high: w[3], stems: 30 }, random)
  const lanes = data.roads.filter(([line, , , name]) => name !== stationStreet && name !== worksStreet && line.some(([x, z]) => x > 640 && x < 1180 && z > 680 && z < 1290))
  const beside = boxed(lanes.map(([line]) => line), i => lanes[i][1] / 2)
  const open = (x, z) => beside(x, z, (line, i) => toLine(line, x, z) > lanes[i][1] / 2 + .1) && !lots.some(lot => lot(x, z))
  // The open grass by the lane, tall and yellow by the end of August.
  for (let i = 0; i < 620; i++) {
    const x = 853 + 50 * random(), z = 1041 + 50 * random()
    if (!within(x, z, laneMeadow) || !open(x, z) || abs(station.along(x, z)[1]) < 4.6) continue
    ;(i % 3 ? plants.grass : plants.meadow).push(x, H(x, z) - .03, z, .3 + .42 * random())
  }
  // Keep the long straw off the changing width of the sand, including
  // where the verge runs out at the last turn. Test its actual position
  // after projection as a point near a bend can fall on the next link.
  const onSand = (line, s, off) => {
    const side = Math.sign(off), d = abs(off) - .19
    const shoulders = line === station ? stationShoulders : worksShoulders
    if (shoulders.some(([from, to, , edge]) => s >= from && s <= to && side * edge > d)) return true
    const ends = line === station ? stationEnds : worksEnds
    return ends.some(end => end.side === side && s >= end.last && s < end.to && d < end.wide - (s - end.last) / 4.5)
  }
  // Long straw at the foot of the bushes and on the banks.
  for (const [line, side, from, to, near, far, every] of [
    [station, -1, 16, 66, 3.5, 6.4, .3], [station, -1, 70, 215, 3.5, 6.2, .26], [station, -1, 228, 262, 3.6, 9, .16],
    [station, 1, 44, 150, 3.6, 6.4, .28], [station, 1, 196, 214, 3.6, 6, .28], [station, 1, 318, 374, 4.4, 8, .3], [station, -1, 322, 366, 4.2, 14, .1],
    [works, -1, 22, 152, 6.5, 11, .3], [works, -1, 152, 350, 5, 8, .4], [works, -1, 374, 484, 4.8, 8, .4],
    [works, -1, 616, 800, 5.6, 8, .4], [works, 1, 640, 720, 5.6, 8, .4], [works, 1, 730, 850, 5.6, 16, .2],
    [works, 1, 16, 152, 6.8, 13, .22], [works, 1, 152, 256, 5.7, 8.6, .4], [works, 1, 254, 284, 5, 15, .16], [works, 1, 284, 484, 5, 8.4, .4],
  ])
    for (let i = 0; i < ceil((to - from) / every); i++) {
      const [x, z] = line.spot(from + (i + random()) * every, side * (near + (far - near) * random() ** 1.4))
      if (!open(x, z)) continue
      const [s, off] = line.along(x, z)
      if (abs(off) < near - .3) continue
      const height = (i % 5 > 1 ? .22 : .28) + .4 * random()
      if (onSand(line, s, off)) continue
      ;(i % 5 > 1 ? plants.meadow : plants.grass).push(x, H(x, z) - .03, z, height)
    }
}

// Bare quarry ground from the aerial view, which shows as white stone under the wood that has
// stood beside the yards at least since 2016.
export const yardWood = `
  if (rockP.x > 1060. && rockP.x < 1440. && rockP.z > 1120. && rockP.z < 1500.) {
    float drift = texture2D(floorMap, rockP.xz * .021).g + .5 * texture2D(floorMap, rockP.xz * .093).g;
    float leaf = texture2D(floorMap, rockP.xz * .27).g;
    // Past the yards only the side above the road is wood, the other is waste ground.
    float bank = rockP.z - 1315.8 - .71 * (rockP.x - 1198.6);
    float inner = smoothstep(1060., 1076., rockP.x) * smoothstep(1120., 1136., rockP.z) * (1. - smoothstep(1400., 1440., rockP.x))
      * max(1. - smoothstep(1196., 1216., rockP.x), 1. - smoothstep(-2., 7., bank)) * max(1. - smoothstep(1226., 1262., rockP.x), smoothstep(-66., -46., bank))
      * (1. - (1. - smoothstep(1196., 1216., rockP.x)) * smoothstep(1330., 1372., rockP.z));
    vec3 floorTone = mix(vec3(.105, .088, .05), vec3(.075, .098, .034), smoothstep(.3, .62, drift)) * clamp(.35 + 2.1 * leaf, .5, 1.5);
    diffuseColor.rgb = mix(diffuseColor.rgb, floorTone, (1. - season.z) * inner * .94);
  }
`
