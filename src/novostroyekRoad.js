// Draws what novostroyekRoadPlan.js lays out: the road into the town as it was in September 2019.
import { Color } from 'three'
import { boxed, toLine } from './highway.js'
import {
  brokenLines, coatWidth, crossingAt, freshTar, mouths, poles, road, roadsideShop, route, sandLots, shoreStart, shoulders, solidLines, stopSign, streetName, stretch, townGrowth,
} from './novostroyekRoadPlan.js'
import { onCentreBay } from './centrePlan.js'
import { onEastSite } from './novostroyekPlan.js'
import { crossSection, paving, roadSections } from './paving.js'
import { lineDistances, mix } from './lineGeometry.js'
import { inside } from './pavedGround.js'
import { pathLift } from './footpaths.js'
import { roadFurniture, sandLot, tapers, zebraBars } from './roadFurniture.js'

const { abs, ceil, floor } = Math
// Pale sand is told from paint and brown gravel by a tone with more green than red.
export const linePaint = 0xe3e3df, shoulderTone = 0xbcc4b4
export const paleSand = `
  if (vColor.g > vColor.r * 1.04) {
    float fine = texture2D(aggregate, courtXY * 1.26).g - .266;
    float grit = texture2D(aggregate, courtXY * .57).g - .266;
    float sand = texture2D(aggregate, courtXY * .185).g - .266;
    if (vRoadSize.x <= 0. && min(vMapUv.x, 1. - vMapUv.x) * 3. + .5 * grit + .4 * fine + .8 * sand < .1) discard;
    diffuseColor.rgb = mix(vec3(.31,.27,.236), vec3(.46,.41,.365), smoothstep(-.12,.14,sand + .4 * grit)) * clamp(1. + .15 * fine + .5 * grit, .6, 1.4);
    stony = .26;
    sandy = .45;
  }
`

// The road from the edge of the map to the place where the shore road takes over. True if `line`
// was one of its pieces.
export function novostroyekRoad(line, name, w, { strip, northRoad, roads, H }) {
  const highway = name === 'Приозерское шоссе' && line[0][0] === 2800
  if (highway) {
    strip(roads, line, w + 2.2, .052, shoulderTone)
    strip(northRoad, line, coatWidth, .088, freshTar, 7.2)
    for (const off of [-3.42, 3.42]) strip(roads, line, .11, .12, linePaint, 8, off)
    return true
  }
  // The old main road past the forecourt, with its turning.
  if (!name && line.some(([x, z]) => x === 1591.4 && z === -67.7)) {
    strip(roads, line, w + 2.4, .05, shoulderTone)
    strip(northRoad, line, w + 1, .083, freshTar, 7.2)
    return true
  }
  if (name !== streetName || ![1919.8, 1589.8, 1534.8].includes(line[0][0])) return false
  if (line[0][0] !== 1919.8) return true
  const all = stretch(0, shoreStart)
  strip(roads, all, w + 1.7, .052, shoulderTone)
  for (const [from, to, near, far] of shoulders)
    strip(roads, stretch(from, to), abs(far - near), .05, shoulderTone, 5, (near + far) / 2)
  tapers(roads, shoulders, (w + 1.7) / 2, shoulderTone, { spot: road.spot, H })
  strip(northRoad, all, coatWidth, .088, freshTar, 7.2)
  for (const [from, to, off, wide] of solidLines) strip(roads, stretch(from, to), wide, .12, linePaint, 6, off)
  const white = new Color(linePaint), sand = new Color(shoulderTone), tar = new Color(freshTar)
  // The garage lots sit below the drives. By the shops the shortcuts to
  // No. 4 cross the same sand, much lower than the gravel drives.
  for (const ring of sandLots) sandLot(roads, ring, ring[0][0] < 1400 ? pathLift - .005 : .066, sand, H)
  for (const [near, far] of mouths)
    for (let i = 1; i < near.length; i++) {
      const at = ([x, z], u) => [x, z, u, (x + z) / 7.2]
      paving(northRoad, [at(near[i - 1], .5), at(near[i], .5), at(far[i], .7), at(far[i - 1], .7)], .096, tar, H)
    }
  // Follow the coat's mitres. Jumping from one leg's normal to the next
  // used to stretch a metre of edge paint by up to 24 cm on the bend.
  const sections = roadSections(route, coatWidth / 2), marks = lineDistances(route)
  const stripe = (s, off) => {
    const i = marks.findIndex(d => d >= s && d > 0)
    return mix(crossSection(sections[i - 1], off), crossSection(sections[i], off), (s - marks[i - 1]) / (marks[i] - marks[i - 1]))
  }
  for (const [from, to, off, wide, long, gap] of brokenLines)
    for (let s = from; s + long <= to; s += long + gap) {
      const corner = (d, side) => [...stripe(d, off + side * wide / 2), .5 + side * .3, d / 6]
      paving(roads, [corner(s, -1), corner(s, 1), corner(s + long, 1), corner(s + long, -1)], .121, white, H)
    }
  zebraBars({ s: crossingAt, long: 3.6 }, 3.9, { spot: road.spot, solid: roads, H })
  return true
}

export function novostroyekVerges({ data, H, V, frame, rod, cable, solid, plants }) {
  if (!data.buildings.some(([id]) => id === roadsideShop)) return
  let seed = 77031
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  // ----- Poles on the lake side, some of them leaning -----
  const { wire } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, road.spot)
  let last
  for (const [s, off, lean, kind] of poles) {
    const [x, z, a] = road.spot(s, off), site = frame(x, H(x, z), z, a), { local, box } = site
    const concrete = kind === 'concrete', high = concrete ? 8.4 : 8.9, at = (y, w = 0) => local(y * lean, y, w)
    if (concrete) {
      rod(at(-.4), at(high * .5), .125, 0xa3a19a)
      rod(at(high * .48), at(high), .1, 0xaeaca5)
    } else {
      rod(at(-.4), at(2.3), .135, 0xa9a69d)
      rod(at(.7, .17), at(high, .06), .1, [0x6f6455, 0x7c705f, 0x665b4d][floor(s) % 3])
      for (const y of [.95, 1.95]) rod(at(y, -.02), at(y + .05, .15), .15, 0x4b4742)
    }
    box((high - .55) * lean, high - .55, .06, .09, .09, 1.42, 0x4a443b)
    const pins = [-.62, 0, .62].map(w => {
      rod(at(high - .5, w + .06), at(high - .3, w + .06), .034, 0xc9ccc6)
      return at(high - .29, w + .06)
    })
    if (kind === 'lamp') site.lamp([(high - 1.5) * lean, high - 1.5, .1], [(high - 1) * lean, high - .95, 2.4], .92)
    if (last && s - last.s < 60) for (const k of [0, 1, 2]) wire(last.pins[k], pins[k])
    last = { s, pins }
  }

  // ----- The stop sign: a blue plate with a bus, and the number of the bus below -----
  {
    const { local, box } = frame(stopSign.x, H(stopSign.x, stopSign.z), stopSign.z, stopSign.a)
    rod(local(0, -.3, 0), local(0, 3.2, 0), .035, 0x9b9f9d)
    box(0, 2.72, .05, .62, .92, .03, 0x2c5f9e)
    box(0, 2.78, .069, .46, .46, .012, 0xe9ebe8)
    box(0, 2.8, .078, .34, .2, .008, 0x22262a)
    for (const u of [-.105, 0, .105]) box(u, 2.83, .084, .08, .08, .006, 0xd9dddc)
    for (const u of [-.1, .1]) box(u, 2.68, .078, .07, .06, .008, 0x22262a)
    box(0, 2.03, .05, .5, .3, .02, 0xe4e5df)
  }

  // ----- Growth -----
  const { trees, bushes } = townGrowth(data)
  plants.trees.push(...trees)
  for (const [x, z, h, kind] of bushes) plants.shrubs.push(x, H(x, z) - .08, z, h, kind, .35 + .4 * random(), .35 + .4 * random(), .25 + .55 * random())
  const lanes = data.roads.filter(([line, , , name]) => name !== streetName && line.some(([x, z]) => x > 850 && x < 1940 && z > -150 && z < 740))
  const beside = boxed(lanes.map(([line]) => line), i => lanes[i][1] / 2)
  const open = (x, z) => beside(x, z, (line, i) => toLine(line, x, z) > lanes[i][1] / 2 + .1)
  const lots = boxed(sandLots, () => 0)
  // Long autumn grass between the gravel and the bushes.
  for (const [side, from, to, near, far, every] of [
    [1, 2, 138, 5.6, 10, .34], [-1, 2, 128, 5.7, 10, .34], [1, 206, 262, 5.8, 10, .36], [-1, 210, 306, 5.7, 10, .36], [-1, 338, 648, 5.4, 9.6, .28], [1, 478, 604, 5.8, 9.6, .28],
    [-1, 672, 910, 5.6, 9.6, .34], [1, 782, 1000, 6.9, 11.6, .3], [-1, 932, 1000, 5.3, 9.6, .3],
  ])
    for (let i = 0; i < ceil((to - from) / every); i++) {
      const [x, z] = road.spot(from + (i + random()) * every, side * (near + (far - near) * random() ** 1.5))
      const [s, off] = road.along(x, z)
      if (!open(x, z) || onEastSite(x, z) || onCentreBay(x, z, .3) || abs(off) < near - .3) continue
      const tuft = i % 5 > 1, h = (tuft ? .2 : .24) + .36 * random()
      // Keep the same seed beyond each lot. Follow the sandy tapers
      // (4.5 metres per metre of spread) as well as the straight edges.
      if (!lots(x, z, ring => !inside(ring, x, z))) continue
      if (shoulders.some(([start, end, , edge]) =>
        Math.sign(off) * edge - Math.max(0, start - s, s - end) / 4.5 > abs(off) - .17)) continue
      ;(tuft ? plants.meadow : plants.grass).push(x, H(x, z) - .03, z, h)
    }
}
