// What grows along roads, tracks, paths and the railway: the belts and their order, and that the ways stay bare.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { eastMap } from '../src/eastRidge.js'
import { belts, edgePlants, edgeRecords } from '../src/edgePlants.js'
import { blooming, fieldPlan, flowers, houseDistance, landCover, side } from '../src/fieldPlan.js'
import { flowerShape } from '../src/fieldView.js'
import { mownLawn } from '../src/gagarinaPlan.js'
import { onGardenStreets } from '../src/gardenStreetsPlan.js'
import { vergeTaken } from '../src/landscape.js'
import { surveyWoods } from '../src/mushroomPlan.js'
import { onMouths, pathNetwork } from '../src/pathJunctions.js'
import { roadSections } from '../src/paving.js'
import { streetLawn } from '../src/pionerskayaPlan.js'
import { tile } from '../src/plantAtlas.js'
import { onCorners, roadCorners } from '../src/roadCorners.js'
import { roadIndex } from '../src/roads.js'
import { nettleStands } from '../src/weedPlan.js'
import { kinds, plantShape } from '../src/wildPlants.js'
import { wornEdges } from '../src/wornEdges.js'

const { abs, cos, floor, hypot, max, min, sin } = Math
// All that comes up between two corners of the map, plot by plot.
function grown(field, x0, z0, x1, z1) {
  const rows = []
  for (let i = floor(x0 / side); i * side < x1; i++) for (let j = floor(z0 / side); j * side < z1; j++) {
    const work = field(i, j)
    let step = work.next()
    while (!step.done) step = work.next()
    for (const [list, names] of [[step.value.herbs, kinds], [step.value.blooms, flowers]]) for (let k = 0; k < list.length; k += 5)
      rows.push({ x: list[k], y: list[k + 1], z: list[k + 2], size: list[k + 3], name: names[list[k + 4]] })
  }
  return rows
}
// Level open ground without a house.
function lay({ roads = [], ...more }) {
  const index = roadIndex(roads)
  return edgePlants({ roads, soil: () => 0, clear: (x, z, r) => !index.blocked(x, z, null, r), house: () => 48, woods: { each() {} }, kind: () => 8, ...more })
}
const treesEvery = gap => ({ each(x, z, r, visit) {
  for (let a = Math.ceil((x - r) / gap); a * gap <= x + r; a++) for (let b = Math.ceil((z - r) / gap); b * gap <= z + r; b++) visit(a * gap, b * gap)
} })
// A straight road of 1600 m, far from the village, and what stands beside it, with the way from its edge.
const long = 1600, west = 4000, middle = 4008
const straight = (width, dirt, stairs = null) => [[[west - 40, middle], [west + long + 40, middle]], width, dirt, '', '', stairs]
function beside(road, more) {
  const rows = grown(lay({ roads: [road], ...more }), west, middle - 8, west + long, middle + 8)
  for (const p of rows) p.gap = abs(p.z - middle) - road[1] / 2
  return rows
}
const share = (rows, name) => rows.filter(p => p.name === name).length / rows.length
const named = rows => [...new Set(rows.map(p => p.name))].sort()
const mats = ['whiteclover', 'silverweed', 'rosettes'], accents = ['dock', 'mugwort', 'tansy', 'meadowsweet']
const wide = p => p.size * (p.name === 'rosettes' ? 2.36 : 1)
const ways = { asphalt: [6, false], gravel: [5, true], track: [2.8, true], path: [1.6, true] }

test('low mats and tufts stand at the edge, clover and grass behind them, and the tall grass last', () => {
  const rows = beside(straight(6, false)), [a, b, c, end] = belts.open.asphalt
  // Small flowers may stand among them.
  const low = rows.filter(p => (kinds.includes(p.name) || p.name === 'rosettes') && !accents.includes(p.name))
  const near = low.filter(p => p.gap < b - .2), then = low.filter(p => p.gap > b + .2 && p.gap < c - .2), last = low.filter(p => p.gap > c + .2)
  assert.deepEqual(named(near), ['fieldhorsetail', 'hairgrass', 'silverweed', 'whiteclover'])
  assert.deepEqual(named(then), ['clover', 'grass', 'whiteclover'])
  assert.deepEqual(named(last), ['clover', 'cream', 'grass'])
  const mean = rows => rows.reduce((s, p) => s + p.size, 0) / rows.length
  assert.ok(mean(near.filter(p => p.name === 'hairgrass')) < .2 && mean(last.filter(p => p.name === 'grass')) > 1.5 * mean(then.filter(p => p.name === 'grass')))
  // Everybody who counts them finds the shares that were asked for, however many kinds there are.
  for (const [belt, name, part] of [[near, 'whiteclover', .357], [near, 'silverweed', .19], [near, 'fieldhorsetail', .095], [then, 'grass', .366], [last, 'grass', .684], [last, 'cream', .079]])
    assert.ok(abs(share(belt, name) - part) < .05, `${name} ${share(belt, name).toFixed(3)} and not ${part}`)
  for (const [from, to, many] of [[a, b, 2.08], [b, c, 3.22], [c, end, 1.4]]) {
    const found = low.filter(p => p.gap >= from && p.gap < to).length / long / 2
    assert.ok(found > .85 * many && found < 1.15 * many, `${found.toFixed(2)} on a metre from ${from} to ${to} m`)
  }
  assert.ok(rows.every(p => p.gap >= a && p.gap < end + .4))
})

test('narrower ways have narrower belts, and nobody has found hawkweed rosettes beside asphalt', () => {
  let last = 9
  for (const [name, [width, dirt]] of Object.entries(ways)) for (const more of [{}, { woods: treesEvery(6) }]) {
    const rows = beside(straight(width, dirt), more), limits = (more.woods ? belts.shady : belts.open)[name], end = limits.at(-1)
    assert.ok(rows.length > 2000 && min(...rows.map(p => p.gap)) >= limits[0], name)
    // A mat keeps off the way with half its width, everything else stays in its belt. More tansies and the heads of
    // a clover may stand a step farther on.
    for (const p of rows) assert.ok(mats.includes(p.name) ? p.gap >= .5 * wide(p) - 1e-6 && p.gap < max(end, .41) : p.gap < end + (['tansy', 'zigzag'].includes(p.name) ? .3 : 0), `${p.name} at ${p.gap} beside ${name}`)
    if (!more.woods) {
      assert.ok(end < last)
      last = end
      assert.equal(share(rows, 'rosettes') > .05, name !== 'asphalt')
    }
  }
  // Steps and roads under the hill have no belts.
  assert.equal(beside(straight(2, false, [9, 0, 0])).length, 0)
})

test('under three trees it is strawberries, bramble, lilies and tall clover, but not close to the houses', () => {
  const under = ['bramble', 'cowwheat', 'lily', 'strawberry', 'sward'], open = ['grass', 'cream', 'silverweed', 'fieldhorsetail', 'rosettes', ...accents]
  for (const [name, [width, dirt]] of Object.entries(ways)) {
    const rows = beside(straight(width, dirt), { woods: treesEvery(6) })
    for (const kind of under) assert.ok(rows.some(p => p.name === kind), `${kind} beside ${name}`)
    for (const kind of open) assert.ok(!rows.some(p => p.name === kind), `${kind} beside ${name}`)
    assert.ok(rows.some(p => p.name === 'bellflower'))
    assert.ok(rows.filter(p => p.name === 'clover').every(p => p.size > .59 && p.size < .86))
    // Eight or nine heads of zigzag clover stand on a square metre of the outer belt, three to a flower.
    const [, from, to] = belts.shady[name], heads = 3 * rows.filter(p => p.name === 'zigzag').length / (2 * long * (to - from))
    assert.ok(heads > 7.5 && heads < 11, `${heads.toFixed(1)} heads beside ${name}`)
    for (const more of [{ house: () => 39 }, { woods: { each(x, z, r, visit) { visit(x, z); visit(x + 1, z) } } }]) {
      const lit = beside(straight(width, dirt), { woods: treesEvery(6), ...more })
      assert.ok(!lit.some(p => under.includes(p.name)) && lit.some(p => p.name === 'grass'), name)
    }
  }
  // Needles cover the grit of an asphalt road in the wood, so that fewer plants stand on it than by a lane.
  const count = (width, dirt) => beside(straight(width, dirt), { woods: treesEvery(6) }).filter(p => p.gap > .2 && p.gap < .4 && p.name !== 'zigzag').length
  assert.ok(count(6, false) < .85 * count(5, true))
})

test('docks, mugwort and tansy rise singly beside open roads, with meadowsweet where trees are near', () => {
  const rows = beside(straight(6, false)), size = { dock: [.6, 1.2], mugwort: [.8, 1.35], tansy: [.55, 1], meadowsweet: [.7, 1.2] }
  // A metre of one side has so many. Tansy comes in twos and threes.
  for (const [name, many] of [['dock', .038], ['mugwort', .03], ['tansy', .0875]]) {
    const found = rows.filter(p => p.name === name)
    assert.ok(found.length > .7 * many * 2 * long && found.length < 1.3 * many * 2 * long, `${found.length} of ${name}`)
    assert.ok(found.every(p => p.size >= size[name][0] && p.size <= size[name][1] && p.gap >= (name === 'dock' ? .15 : 1.7)))
  }
  const docks = rows.filter(p => p.name === 'dock'), front = docks.filter(p => p.gap < .6).length
  assert.ok(front > .3 * docks.length && front < .7 * docks.length, 'half of the docks stand at the very edge')
  assert.ok(!rows.some(p => p.name === 'meadowsweet'))
  assert.ok(beside(straight(6, false), { bushy: () => 1 }).some(p => p.name === 'meadowsweet' && p.size >= .7 && p.size <= 1.2))
  // Twice as many by sidings and works, half as many between houses, and none by a wall.
  const some = more => beside(straight(6, false), more).filter(p => accents.includes(p.name)).length
  assert.ok(some({ kind: () => 6 }) > 1.6 * some({}) && some({ kind: () => 7 }) < .65 * some({}))
  assert.equal(some({ house: () => 3 }), 0)
  // Tracks and paths have none of them, only now and then a narrow-leaved hawkweed.
  for (const [width, dirt] of [ways.track, ways.path]) {
    const rows = beside(straight(width, dirt)), hawkweed = rows.filter(p => p.name === 'tallhawkweed')
    assert.ok(!rows.some(p => accents.includes(p.name)))
    assert.ok(hawkweed.length > .02 * 2 * long && hawkweed.length < .06 * 2 * long && hawkweed.every(p => p.size >= .45 && p.size <= .7), hawkweed.length)
  }
})

// Lowest, tallest and the belts of the small flowers, and how many come up on a metre of one side.
const little = {
  trefoil: [.12, .25, 0, 2], dandelion: [.12, .22, 0, 1], chamomile: [.3, .55, 0, 1], pineapple: [.1, .15, 0, 1], eyebright: [.1, .2, 1, 2],
  yarrow: [.3, .45, 1, 2], pink: [.15, .25, 1, 2], knapweed: [.35, .6, 2, 3], toadflax: [.35, .5, 2, 3], bellflower: [.25, .35, 2, 3],
}
test('small flowers stand on the grit and behind it, two for every three metres of one side', () => {
  const asked = {
    asphalt: { trefoil: .26, dandelion: .095, chamomile: .04, eyebright: .08, yarrow: .065, knapweed: .06, toadflax: .045, bellflower: .04 },
    gravel: { trefoil: .25, dandelion: .095, chamomile: .04, pineapple: .12, eyebright: .08, yarrow: .065, pink: .04, knapweed: .06, toadflax: .05, bellflower: .04 },
    track: { trefoil: .23, dandelion: .045, eyebright: .08, yarrow: .06, pink: .04, knapweed: .06, toadflax: .045, bellflower: .04 },
    path: { trefoil: .245, dandelion: .045, eyebright: .08, yarrow: .06, pink: .04 },
  }
  for (const [name, [width, dirt]] of Object.entries(ways)) {
    const rows = beside(straight(width, dirt)).filter(p => little[p.name]), limits = belts.open[name]
    assert.deepEqual(named(rows), Object.keys(asked[name]).sort(), name)
    for (const [kind, many] of Object.entries(asked[name])) {
      const found = rows.filter(p => p.name === kind).length / long / 2
      assert.ok(found > .6 * many && found < 1.5 * many, `${found.toFixed(3)} and not ${many} of ${kind} beside ${name}`)
    }
    const all = Object.values(asked[name]).reduce((sum, many) => sum + many)
    assert.ok(abs(rows.length / long / 2 - all) < .15 * all, `${rows.length / long / 2} flowers beside ${name}`)
    for (const p of rows) {
      const [low, tall, first, last] = little[p.name]
      assert.ok(p.size >= low && p.size <= tall && p.gap >= limits[first] && p.gap < limits[last], `${p.name} of ${p.size} at ${p.gap} beside ${name}`)
    }
  }
})

test('each small flower keeps to drifts of its own and to the ground where it was seen', () => {
  // Strewn evenly, the numbers on every four metres of one side would differ by no more than their mean.
  const count = new Float64Array(long / 2)
  for (const p of beside(straight(6, false))) if (p.name === 'trefoil') count[2 * floor((p.x - west) / 4) + (p.z > middle)]++
  const mean = count.reduce((a, b) => a + b) / count.length, spread = count.reduce((sum, n) => sum + (n - mean) ** 2, 0) / count.length / mean
  assert.ok(spread > 1.35, spread)
  const near = house => Object.fromEntries(Object.entries(ways).map(([name, [width, dirt]]) => [name, named(beside(straight(width, dirt), { house: () => house }))]))
  const [village, street, wild] = [near(12), near(25), near(48)]
  for (const name in ways) {
    // Pineapple weed grows on trodden ground, on gravel or near the houses.
    assert.ok(village[name].includes('pineapple') && street[name].includes('pineapple'))
    assert.equal(wild[name].includes('pineapple'), name === 'gravel')
    // Nobody has photographed eyebright in a paved street or maiden pinks beside asphalt.
    assert.equal(village[name].includes('eyebright'), name !== 'asphalt')
    assert.ok(street[name].includes('eyebright') && wild[name].includes('pink') === (name !== 'asphalt'))
  }
  // Under trees only harebells are left of them.
  for (const [width, dirt] of Object.values(ways)) assert.deepEqual(named(beside(straight(width, dirt), { woods: treesEvery(6) }).filter(p => little[p.name])), ['bellflower'])
})

test('plants stand on the loose margin and not in it, and nothing comes up where a road is firm', () => {
  // The margin is 5 cm high and 40 cm wide, and one half of the road has a firm shoulder of a metre.
  const firm = x => x < west + long / 2, gap = z => abs(z - middle) - 3
  const footing = (x, z) => firm(x) && gap(z) < 1 ? undefined : gap(z) < .4 ? .05 : 0
  const rows = beside(straight(6, false), { footing, soil: x => .01 * (x - west) })
  for (const p of rows) {
    if (firm(p.x)) assert.ok(p.gap >= 1)
    const up = p.y - .01 * (p.x - west) - (p.gap < .4 ? .05 : 0)
    assert.ok(up > -.011 && up < .0041, `${p.name} stands ${up} above the ground`)
  }
  assert.ok(rows.filter(p => !firm(p.x) && p.gap < .4).length > 200)
  // The sheet of a footpath runs out over the ground beside it.
  for (const p of beside(straight(1.6, true))) assert.ok(p.gap >= .5 || p.y > .02)
})

test('the store of the drawn roads knows how high their loose margins lie', () => {
  const edges = wornEdges(), points = roadSections([[0, 0], [40, 0]], 3)
  // A road 6 m wide whose outer 60 cm are loose, and a thin margin of a street 5 m wide.
  edges.strip(points, 6, .07, 'gravel', .6)
  const street = roadSections([[0, 50], [40, 50]], 3)
  edges.strip(street, 5, .087, 'asphalt')
  edges.strip(street, 5.84, .052, 'margin', 5.84)
  assert.deepEqual([0, 2.3, 2.5, 2.9, 3.1].map(z => edges.footing(20, z)), [undefined, undefined, .07, .07, 0])
  assert.deepEqual([50, 52.4, 52.6, 52.9, 53].map(z => edges.footing(20, z)), [undefined, undefined, .052, .052, 0])
  assert.equal(edges.paved(20, 52.6), false, 'grit is no paving')
  assert.equal(edges.paved(20, 52.4), true)
  // Yards laid with loose sand stay bare too.
  const batch = {}, H = () => 0
  edges.collect(batch, H, 'margin')
  batch.outline([[60, 0], [70, 0], [70, 10], [60, 10]], .04, { g: .3 }, H)
  assert.deepEqual([edges.footing(65, 5), edges.footing(75, 5), edges.paved(65, 5)], [undefined, 0, false])
  edges.trace()
  assert.deepEqual(edges.outline, [], 'and get no worn rim')
})

function network(lines) {
  const paths = pathNetwork()
  for (const [line, width, surface] of lines) paths.add(roadSections(line, width / 2), width, .07, surface, .5)
  return paths
}

test('nothing stands in the turn of a road, where wheels have rounded the corner', () => {
  const x = 4400, z = 4400, across = [[x - 90, z], [x, z], [x + 90, z]], down = [[x, z], [x, z + 90]]
  for (const [width, surface] of [[6, 'asphalt'], [4, 'asphalt'], [5, 'gravel'], [2.8, 'gravel']]) {
    const paths = network([[across, 6, 'asphalt'], [down, width, surface]])
    const rows = grown(lay({ roads: [[across, 6, false, '', '', null], [down, width, surface === 'gravel', '', '', null]] }), x - 60, z - 60, x + 60, z + 60)
    const covered = onCorners(roadCorners(paths.nodes.values())), worn = onMouths(paths.junctions())
    const near = rows.filter(p => hypot(p.x - x, p.z - z) < 9)
    assert.ok(near.length > 20)
    // The drawn corner of two hard roads and the worn mouth of a lane, both with a hand's breadth of grit.
    const wrong = near.filter(p => surface === 'asphalt' ? covered(p.x, p.z, -.15) : worn(p.x, p.z) > .55)
    assert.ok(wrong.length <= .02 * near.length, `${wrong.length} of ${near.length} in the mouth of a road of ${width} m`)
    // The belt goes on round the bend.
    assert.ok(near.some(p => p.x > x + width / 2 + .5 && p.x < x + width / 2 + 5 && p.z > z + 3.5 && p.z < z + 8), 'and the corner is not bare')
  }
})

test('the ballast is bare, with a green strip at its foot and dry grass on the bank', () => {
  const z0 = 4008, line = z => [[west - 40, z], [west + long + 40, z]], off = (p, z = z0) => abs(p.z - z)
  const rows = grown(lay({ rails: [[line(z0), 0]] }), west, z0 - 8, west + long, z0 + 8)
  const [foot, bank, end] = belts.bank
  assert.ok(rows.length > 4000 && rows.every(p => off(p) >= foot && off(p) < end + .1))
  const strip = rows.filter(p => off(p) < bank), slope = rows.filter(p => off(p) > bank + .1)
  for (const name of ['clover', 'hairgrass', 'whiteclover', 'rosettes', 'knapweed', 'yarrow', 'bellflower']) assert.ok(share(strip, name) > .01, name)
  assert.ok(share(slope, 'grass') > .5 && !strip.some(p => p.name === 'grass' || p.name === 'tallhawkweed'))
  // Elsewhere on the line the hawkweed belt is an estimate and fills less than a quarter of the length.
  const far = grown(lay({ rails: [[[[0, 6008], [9000, 6008]], 0]] }), 0, 6000, 9000, 6016), belt = far.filter(p => p.name === 'tallhawkweed')
  const metres = new Set(belt.map(p => floor(p.x / 4))).size * 4 / 9000
  assert.ok(metres > .05 && metres < .25 && belt.every(p => p.size >= .6 && p.size <= .95), metres)
  // Between two tracks that lie close together nothing grows, and platforms have no bank.
  const pair = grown(lay({ rails: [[line(z0), 0], [line(z0 + 5), 0]] }), west, z0 - 8, west + long, z0 + 24)
  assert.ok(pair.length > 4000 && pair.every(p => p.z < z0 - 2.3 || p.z > z0 + 7.3))
  assert.equal(grown(lay({ rails: [[line(z0), 1]] }), west, z0 - 8, west + long, z0 + 8).length, 0)
})

const raw = readFileSync('public/geo/trees.bin'), woods = surveyWoods(new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)))
const town = eastMap(JSON.parse(readFileSync('public/geo/town.json'))), roads = roadIndex(town.roads), kind = landCover(town.areas)
const rails = town.rails.filter(([, platform]) => !platform), tracks = roadIndex(rails.map(([line]) => [line, 3, 1, '']))
const real = edgePlants({
  roads: town.roads, rails: town.rails, soil: (x, z) => .02 * x, woods, kind, house: houseDistance(town.buildings),
  clear: (x, z, r) => !roads.blocked(x, z, null, r) && !tracks.blocked(x, z, null, .4) && !vergeTaken(x, z, roads) && ![4, 5, 11].includes(kind(x, z)),
})
const around = (x, z, r) => grown(real, x - r, z - r, x + r, z + r).filter(p => hypot(p.x - x, p.z - z) < r)

test('on the real map every row is sound, the ways are free and everybody sees the same', () => {
  const plots = new Set(), seen = {}
  for (const [line] of [...town.roads, ...rails]) for (const [x, z] of line) plots.add(floor(x / side) + ' ' + floor(z / side))
  let n = 0
  for (const key of plots) {
    if (n++ % 9) continue
    const [i, j] = key.split(' ').map(Number), x = i * side, z = j * side, rows = grown(real, x, z, x + side, z + side)
    assert.ok(rows.length < 500, `${rows.length} plants in the plot at ${x}, ${z}`)
    for (const p of rows) {
      seen[p.name] = (seen[p.name] ?? 0) + 1
      assert.ok([p.x, p.y, p.z, p.size].every(Number.isFinite) && p.name && p.size > .1 && p.size < 1.4, JSON.stringify(p))
      assert.ok(p.x > x - 1 && p.x < x + side + 1 && p.z > z - 1 && p.z < z + side + 1, 'it stands in its own plot or a step beside it')
      assert.ok(!roads.blocked(p.x, p.z, null, .07) && !tracks.blocked(p.x, p.z, null, .89), `${p.name} at ${p.x}, ${p.z}`)
    }
    if (n % 90 === 1) assert.deepEqual(rows, grown(real, x, z, x + side, z + side))
  }
  for (const name of ['whiteclover', 'silverweed', 'rosettes', 'tallhawkweed', 'dock', 'tansy', 'mugwort', 'strawberry', 'lily', 'clover', 'grass']) assert.ok(seen[name] > 20, `${name}: ${seen[name]}`)
})

test('the narrow-leaved hawkweed stands where it was photographed, by the curve north of the village', () => {
  const rows = around(114, 461, 38), belt = rows.filter(p => tracks.blocked(p.x, p.z, null, belts.bank[2] - 1.5) && !tracks.blocked(p.x, p.z, null, belts.bank[1] - 1.4))
  assert.ok(share(belt, 'tallhawkweed') > .5, share(belt, 'tallhawkweed'))
})

test('plants that visitors photographed grow near the place, by the road or on the open ground where they stood', () => {
  let all = 0
  for (const [name, places] of Object.entries(edgeRecords)) for (const [x, z, tall, many, spread, open] of places) {
    const own = around(x, z, 16).filter(p => p.name === name && wide(p) > .84 * tall && wide(p) < 1.16 * tall)
    // The densest group of them, and how far its middle is from the photograph.
    const group = own.map(a => own.filter(b => hypot(a.x - b.x, a.z - b.z) < 1.3 * spread + .3)).reduce((a, b) => b.length > a.length ? b : a, [])
    const [a, b] = ['x', 'z'].map(k => group.reduce((sum, p) => sum + p[k], 0) / group.length), off = hypot(a - x, b - z), at = `${name} of ${x}, ${z}`
    assert.ok(many > 1 && many <= 40 && group.length >= .75 * many, `${group.length} of ${many}: ${at}`)
    assert.ok(off < (open ? 2.5 : 13), `${at} is ${off.toFixed(1)} m off`)
    // By a road they stand in the strip beside it, unless there is no road near.
    if (!open && roads.blocked(x, z, null, 15)) for (const p of group) assert.ok(roads.blocked(p.x, p.z, null, 2.6), `${at} is off the road`)
    all += group.length
  }
  assert.ok(all < 450, all)
})

test('mown strips have only flat plants, and the nettles are left alone', () => {
  let n = 0
  for (const [x, z, tidy] of [[1102, -109, mownLawn], [1281, -307, streetLawn], [2329, 2691, onGardenStreets]]) for (const p of around(x, z, 40)) if (tidy(p.x, p.z)) {
    n++
    assert.ok(['whiteclover', 'hairgrass'].includes(p.name), `${p.name} at ${p.x}, ${p.z}`)
  }
  assert.ok(n > 80, n)
  for (const [x, z, turn = 0, wide = 1.6, deep = .55] of nettleStands) for (const p of around(x, z, wide + .5)) {
    const u = p.x - x, v = p.z - z
    assert.ok(abs(u * cos(turn) + v * sin(turn)) >= wide || abs(v * cos(turn) - u * sin(turn)) >= deep, `${p.name} among the nettles at ${x}, ${z}`)
  }
})

test('the belts stay cheap where most of them come together, and are worked out in small steps', () => {
  const faces = new Map(kinds.map(name => [name, plantShape(name).index.count / 3]))
  for (const [x, z, most] of [[382, 674, 1100], [260, 314, 900], [1085, 190, 500], [-620, -1230, 600], [-100, -160, 600], [752, 1058, 900], [114, 461, 1700], [552, -728, 2200]]) {
    const low = around(x, z, 27).filter(p => kinds.includes(p.name)), triangles = low.reduce((sum, p) => sum + faces.get(p.name), 0)
    assert.ok(low.length < most && triangles < 22 * most, `${low.length} plants with ${triangles} triangles at ${x}, ${z}`)
  }
  const work = real(floor(382 / side), floor(674 / side))
  let steps = 1
  while (!work.next().done) steps++
  assert.ok(steps >= 8, `${steps} steps`)
  // Far from every way there is nothing to do.
  const idle = real(400, 400)
  assert.deepEqual(idle.next(), { value: { herbs: [], blooms: [] }, done: true })
})

test('they come up in the plots of the meadow, in the numbers that the shaders and the insects read', () => {
  const field = fieldPlan({ kind: () => 8, house: () => 48, taken: () => false, woods: { each() {} }, soil: () => 0, clear: () => true, edge: lay({ roads: [straight(6, false)] }) })
  const { herbs, blooms, tufts } = field.plot(floor(west / side) + 2, floor(middle / side))
  assert.ok(herbs instanceof Float32Array && blooms instanceof Float32Array && tufts.length > 0)
  assert.ok(herbs.some((k, i) => i % 5 === 4 && kinds[k] === 'whiteclover'))
})

function measure({ attributes, index }) {
  const at = attributes.position.array
  let low = 9, high = -9, reach = 0
  for (let i = 0; i < at.length; i += 3) low = min(low, at[i + 1]), high = max(high, at[i + 1]), reach = max(reach, hypot(at[i], at[i + 2]))
  return { low, high, reach, faces: index.count / 3 }
}

test('the new plants have the size and the shape of the real ones', () => {
  const [clover, silver, hawk, dock] = ['whiteclover', 'silverweed', 'tallhawkweed', 'dock'].map(name => {
    const shape = plantShape(name), { array } = shape.attributes.surface
    for (let i = 0; i < array.length; i += 3) assert.ok(array[i] >= 0 && array[i] <= 1 && array[i + 1] >= 0 && array[i + 1] <= 1 && array[i + 2] === tile[name], name)
    return measure(shape)
  })
  // Mats are as wide as their size says. The heads of white clover stand a hand above it, and silverweed
  // lies flat with runners that reach beyond its leaves.
  assert.ok(clover.reach > .45 && clover.reach < .65 && clover.high > .12 && clover.high < .22 && clover.low < 0)
  assert.ok(silver.reach > .7 && silver.reach < .8 && silver.high < .3)
  for (const tall of [hawk, dock]) assert.ok(tall.high > .9 && tall.high < 1.05 && tall.reach < .6)
  for (const { faces } of [clover, silver, hawk, dock]) assert.ok(faces <= 40, faces)
  // Field horsetail makes a low round brush on the grit, wider than it is high.
  const brush = measure(plantShape('fieldhorsetail'))
  assert.ok(brush.high > .5 && brush.high < .7 && brush.reach > .5 && brush.reach < .8 && brush.faces <= 12, JSON.stringify(brush))
  // The rows of the rosettes give a height, from which their width follows.
  const flat = measure(flowerShape('rosettes', true))
  assert.ok(abs(2 * flat.reach - 2.36) < .2 && flat.high < .25, JSON.stringify(flat))
})

test('toadflax, soapwort, pineapple weed and chamomile have the flowers of the real ones', () => {
  const tones = name => {
    const { array } = flowerShape(name, true).attributes.paint
    return Array.from({ length: array.length / 4 }, (_, i) => array.slice(4 * i, 4 * i + 3))
  }
  const part = (name, is) => tones(name).filter(([r, g, b]) => is(r, g, b)).length / tones(name).length
  const white = (r, g, b) => min(r, g, b) > .55 && max(r, g, b) - min(r, g, b) < .1, gold = (r, g, b) => r > .5 && b < .15, pink = (r, g, b) => r > 1.12 * g && b > g && r > .35, green = (r, g, b) => g > 1.2 * r && g > b
  // Pineapple weed has no rays, only green and yellow cones. A chamomile has white ones round a yellow middle.
  assert.equal(part('pineapple', white), 0)
  assert.ok(part('pineapple', green) > .7 && part('pineapple', (r, g, b) => r > .3 && g > r && b < .1) > .08)
  assert.ok(part('chamomile', white) > .3 && part('chamomile', gold) > .05 && part('chamomile', green) > .3)
  // Toadflax is yellow with an orange lip, soapwort pale pink, and a third of it is over and darker.
  assert.ok(part('toadflax', gold) > .4 && part('toadflax', (r, g, b) => r > .7 && g < .5 && b < .05) > .05 && part('toadflax', white) === 0)
  const old = part('soapwort', (r, g, b) => pink(r, g, b) && r < .5), all = part('soapwort', (r, g, b) => pink(r, g, b))
  assert.ok(all > .5 && old > .15 * all && old < .5 * all, `${old} of ${all}`)
  for (const name of ['toadflax', 'soapwort', 'pineapple', 'chamomile']) {
    const [near, far] = [true, false].map(rich => measure(flowerShape(name, rich)))
    for (const { low, high, reach } of [near, far]) assert.ok(low > -.1 && high > .95 && high < 1.1 && reach > .2 && reach < .7, `${name} ${low} ${high} ${reach}`)
    assert.ok(near.faces < 400 && far.faces <= 52, `${name}: ${near.faces} and ${far.faces} triangles`)
    // They open in summer, a few are left in October, and nothing stands in spring or winter.
    const [spring, summer, autumn, winter] = blooming[name]
    assert.ok(summer >= .8 && autumn > 0 && autumn < .5 && spring + winter === 0)
  }
})

test('loose margins, rounded corners and village paths are strewn with the same pink and grey granite', () => {
  const colours = (file, start) => {
    const text = readFileSync(`src/${file}.js`, 'utf8'), at = text.indexOf(start)
    assert.ok(at > 0, `${file}: ${start}`)
    return [...text.slice(at).matchAll(/vec3\(([\d.]+),([\d.]+),([\d.]+)\)/g)].map(([, ...v]) => v.map(Number))
  }
  const [dark, light] = colours('roadSurface', 'vec3 dust = mix('), [path] = colours('footpaths', 'dirt = mix(dirt, vec3(')
  assert.deepEqual(colours('roadCorners', 'vec3 loose = mix(').slice(0, 2), [dark, light])
  // Measured on photographs of six places, the grit runs from #7a6e69 to #a2958f.
  const shown = v => 255 * (v < .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)
  for (const colour of [dark, light, path]) {
    const [r, g, b] = colour.map(shown)
    assert.ok(r > 116 && r < 168 && g > .88 * r && g < .94 * r && b > .84 * r && b < .9 * r, [r, g, b].map(Math.round).join(' '))
  }
  assert.ok(light[0] > 1.7 * dark[0])
})
