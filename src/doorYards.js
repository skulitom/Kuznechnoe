import { site } from './allotmentPlan.js'
import { elevations } from './frontage.js'
import { dormitoryId } from './ladozhskayaPlan.js'
import { upperOutline, wingId } from './novostroyekPlan.js'
import { roadIndex } from './roads.js'

const { PI, max, min } = Math

// A bench and a paved walk at every staircase of the apartment houses, after a winter
// photograph of the last door of number 4 on Novostroyek. There the bench stands at the right
// edge of the slab, at right angles to the wall, with a bin at its outer end. A worn kerb
// closes the slab, and old asphalt leads on from it to the drive.
export const bench = { length: 1.95, depth: .48, height: .46 }
// Boxes of sheet steel in three colours, and heavy urns of cast concrete.
export const box = { width: .36, depth: .32, height: .62 }, urn = { width: .4, depth: .4, height: .6 }
export const sizeOf = kind => kind === 'urn' || kind === 'white' ? urn : box

// Only the doors where a bin was seen have one. The sources are the photograph, the house photos
// on DomoPhoto of July 2020 and the Yandex street views of May 2025. A few more doors belong to
// a house where all the others in view had the same bin. They are marked "likely".
// 'end' is the outer end of the bench. 'left' and 'right', as one faces the door, are beside the path at
// the drive. Two numbers are metres to the right of the door and out from the wall.
const kept = new Map([
  [wingId + '#5', ['green', 'end']],
  ['23155801#0', ['green', -1.3, .3]], ['23155801#1', ['green', -1.3, .3]], ['23155801#2', ['green', -1.3, .3]], // Yubileynaya 9, #2 likely
  ['23984021#1', ['green', -2.95, .3]], ['23984021#2', ['green', 1.3, .3]], ['23984021#3', ['green', -1.2, .3]], // and 7
  ['23984018#1', ['red', 1.25, .3]], // 5
  ['183583320#0', ['green', -1.3, .3]], // 6
  ['23984016#0', ['urn', 'end']], // 1
  ['39472084#0', ['urn', 'end']], ['39472084#1', ['urn', 'end']], ['39472084#2', ['urn', 'end']], // 2, #0 likely
  // Yubileynaya 10, #0 and #1 likely. They were red in 2020 and are green now.
  ['39472081#0', ['green', 'left']], ['39472081#1', ['green', 'left']], ['39472081#2', ['green', 'left']], ['39472081#3', ['green', 'left']],
  ['132125886#0', ['green', 'end']], ['132125886#1', ['blue', -1.45, .75]], // Gagarina 2
  ['40810480#1', ['red', 'right']], ['175525466#1', ['red', 'left']], // Gagarina 6 and 7
  ['183583310#2', ['green', 'left']], // Sadovaya 3
  ['183583321#0', ['white', -1.35, .36]], // Pionerskaya 14
])

// How far each porch reaches to either side of its door, and out from the wall.
const usual = [1.2, 1.5]
const porches = new Map([
  [wingId, [1, 1.4]],
  [23984016, [1.2, 3.1]], // the glazed porches of Yubileynaya 1
  [75039773, [1.2, 4.7]], // and the long ones of number 4
  [23984017, [1.2, 1.5]], [39472084, [1.2, 1.8]],
  [39472081, [1.5, 1.2]], [39472082, [1.5, 1.2]], [39472085, [1.5, 1.2]], [170846912, [1.5, 1.2]],
  [40810477, [1.1, 1.4]], [132125886, [1.1, 1.4]], [69713250, [1.1, 1.4]], [175525466, [1.1, 1.4]],
  [40810480, [1, 1.5]], [77045657, [1, 1.4]],
  [166152622, [1.1, 1.4]], [166152623, [1.1, 1.4]],
  [34071611, [1.3, 1.6]], [60770951, [1.3, 1.6]], [60770957, [1.4, 1.6]],
  [58881418, [1.4, 2.4]], [39472086, [1.5, 1.8]], [60770959, [1, .3]],
  [137880257, [1, .3]], [146972225, [1, .3]], [146972226, [1, .3]],
  [175525465, [1, .3]], [175525469, [1, .3]], [183583319, [1, .3]], [183583310, [1, .7]],
  [138475038, [1.1, 1.4]], [138475042, [1, .5]], [138475045, [1, .5]], [138475048, [1.1, 1.1]],
  [171779352, [1.1, 1.6]], [183583318, [1.6, 3.4]], [223392936, [1.2, 1]],
])
// Doors where something already stands to the right. Counted along the walls of each house.
const leftHand = new Set([
  '58881418#0', '58881418#1', '58881418#2', '58881420#0', '58881420#1', '58901616#0', '58901616#1', '138475038#0',
  '23984021#3', '170846912#3',
  // The photographs show these on the left.
  '39472084#0', '39472084#1', '39472084#2', '132125886#0',
])
// A house corner leaves just enough wall for the bench.
const corner = '23984017#1'
// How far the slab and the path go on the side away from the bench, where a tree, a car or a row of tyres is in the way.
const narrow = new Map([['223392936#1', [1.75, .35]], ['138475038#0', [.9, .8]], ['146972226#0', [.75, .7]]])
// And where the middle of the path runs, if a tree stands straight ahead.
const aside = new Map([['166152622#0', .15]])
// A hedge closes the front of the dormitory. Its path turns off to the walk at the end of the house.
const hedged = '60770959#0'
// The door in the photograph has a wider step, with the bench in front of its end. The gravel
// court of the shop reaches up to it, and the asphalt goes round the old tree there.
const photographed = wingId + '#5'

const plans = new WeakMap()
export function doorYards(data) {
  if (!plans.has(data)) plans.set(data, data.architecture && data.roads ? plan(data) : [])
  return plans.get(data)
}

function plan(data) {
  const roads = roadIndex(data.roads), yards = []
  for (const [id, outline, kind] of data.buildings) {
    const entrances = data.architecture[id]?.entrances
    // The yard of the dormitory on Ladozhskaya has a plan of its own.
    if (!entrances || (kind !== 'apartments' && kind !== 'dormitory') || id === dormitoryId) continue
    const upper = id === wingId ? upperOutline(outline, entrances) : { ring: outline, entrances }
    let k = 0
    for (const { x, z, length, angle, doors } of elevations(upper.ring, upper.entrances))
      for (const { u, type } of doors) {
        const name = id + '#' + k++
        if (type !== 'staircase' && !(type === 'main' && kind === 'dormitory')) continue
        const wall = site(x, z, 0, 0, angle)
        // A door beside a projecting part of the house has its free side the other way.
        const hand = leftHand.has(name) || (length - u < 3 && u > 6) ? -1 : 1
        yards.push(yard({ name, id, hand, angle, roads, at: (a, w) => wall.point(u + hand * a, w) }))
      }
  }
  return yards
}

// `at(a, w)` counts a towards the bench and w out from the wall.
function yard({ name, id, hand, angle, roads, at }) {
  const special = name === photographed
  const [half, out] = special ? [1.8, 1.7] : porches.get(id) ?? usual
  // Where the drive passes, up to 16 m in front of the door.
  let drive = 0
  for (let w = .5; w < 16 && !drive; w += .1) if (roads.blocked(...at(0, w), null, 0)) drive = w
  const quad = (a, b, near, far) => [at(a, near), at(a, far), at(b, far), at(b, near)]
  const put = (a, w, turn, { length, width = length, depth }) => {
    const [x, z] = at(a, w)
    return site(x, z, width, depth, angle + turn)
  }
  // `end` is where the bench ends, `path` the sides of the path where it meets the drive.
  const binAt = (end, path) => {
    if (!kept.has(name)) return
    const [kind, place, out] = kept.get(name), size = sizeOf(kind), way = place === 'left' ? -hand : hand
    const [a, w, turn] = place === 'end' ? [...end, 0] : out ? [hand * place, out, 0] : [way < 0 ? path[0] - .38 : path[1] + .38, drive - .5, PI / 2]
    return { ...put(a, w, turn, size), ...size, kind }
  }
  const outer = special ? 1.56 : half + .4
  const start = special ? 1.82 : drive ? min(max(1, out - .25), drive - 2.75) : 1
  if (start < .85) {
    // Hardly any ground between the wall and the drive. The bench stands along the wall.
    const w = max(.56, min(.72, drive - .28)), a = half + (name === corner ? .2 : .5), end = a + bench.length + .2
    const edge = min(drive + .15, 1.35), slabs = [quad(half + .12, end, .1, edge)]
    if (drive > out + .2) slabs.push(quad(-half - .3, half + .12, .1, drive + .15))
    return {
      name, id, hand, angle, at, drive, along: true, slabs, kerbs: [], paths: [], lift: 0,
      bench: put(a + bench.length / 2, w, 0, bench), bin: binAt([end + .2, w], [-half - .3, half + .3]),
      walks: [[[at(-half - .2, edge / 2), at(end, edge / 2)], edge], ...slabs[1] ? [[[at(0, .4), at(0, drive)], 2 * half + .4]] : []],
    }
  }
  const tail = start + bench.length, far = tail + .3, close = far + .42
  const [slab, lane] = narrow.get(name) ?? [half + .55, half + .55]
  const left = special ? -2.35 : -slab, right = outer + .1
  // The kerb runs slightly askew, nearer to the wall at the bin.
  const kerbs = [[at(left, close + .16), at(right + .32, close - .04)]]
  const slabs = [[at(left, .1), at(left, close + .16), at(right, close - .02), at(right, .1)]]
  const reach = drive ? max(drive + .5, close + .6) : close + 1.4
  const middle = (left + right) / 2, centre = aside.get(name) ?? middle, side = 1.05
  // Between the grass it soon narrows to the width that people walk.
  const rows = reach - close > 2.4
    ? [[.12 - lane, right + .15, .3], [centre - side, centre + side, 1.4], [centre - side, centre + side, reach - close - .8], [centre - 1.5, centre + 1.5, reach - close]]
    : [[.12 - lane, right + .15, .3], [-lane, right + .25, reach - close]]
  // Where the drive passes at a slant, one corner has further to go.
  const meet = a => {
    let w = reach
    while (drive && w < reach + 2 && !roads.blocked(...at(a, w), null, 0)) w += .1
    return w < reach + 2 ? w : reach
  }
  const paths = rows.slice(1).map(([a, b, far], i) => {
    const [c, d, near] = rows[i], end = side => i + 2 < rows.length ? close + far : meet(side)
    return [at(c, close + near), at(a, end(a)), at(b, end(b)), at(d, close + (i ? near : .1))]
  })
  const walks = [[[at(middle, .4), at(middle, close)], right - left], [[at(outer, start), at(outer, far)], .84]]
  let line = [at(centre, close), at(centre, reach - .3)]
  if (special) {
    paths.splice(0, 3, [at(-2.2, 4.8), at(-.85, 6.7), at(2.5, 6.7), at(1.85, 4.56)], [at(-.85, 6.7), at(-.55, 9.3), at(3, 9.1), at(2.5, 6.7)])
    kerbs.push([at(-.6, 9.4), at(3.05, 9.2)])
    line = [at(-.2, 4.4), at(.9, 7), at(1.2, 9)]
  }
  if (name === hedged) {
    paths.splice(0, 3, [at(left, 1.75), at(-7.5, 2.1), at(-7.5, 3.5), at(left, 3.3)])
    line = [at(left, 2.5), at(-7.4, 2.8)]
  }
  walks.push([line, name === hedged ? 1.5 : special ? 3 : rows.length > 2 ? 2 * side : right - left])
  return {
    name, id, hand, angle, at, drive, along: false, slabs, kerbs, paths, lift: special ? .044 : 0,
    bench: put(outer, start + bench.length / 2, PI / 2, bench), bin: binAt([outer, far], rows.at(-1)),
    walks,
  }
}

// The paved ground in the form of the town's roads, for whatever has to keep off it.
export const yardWalks = data => doorYards(data).flatMap(y => y.walks)
