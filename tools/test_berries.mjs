// Blueberries and lingonberries all over the forest floor.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { berrySpots, lowBerries, smallPlaces } from '../src/berryPlan.js'
import { eatTime, foragePlay } from '../src/forage.js'
import { berryPatches, crops, findIds, findOrder, finds, handful, mouthful, ripe } from '../src/foragePlan.js'
import { blueberryBush, lingonberryBush, lingonberryGeometry, lingonSize } from '../src/forageModel.js'
import { forageView } from '../src/forageView.js'
import { goals } from '../src/badges.js'
import { rooted, surveyWoods } from '../src/mushroomPlan.js'
import { pocket } from '../src/pocket.js'
import { askFor, isThing } from '../src/tossPlan.js'

const raw = readFileSync('public/geo/trees.bin'), woods = surveyWoods(new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)))
const spots = berrySpots(woods, () => 7)
const place = p => [p.kind, p.x, p.z, p.crop, p.size]

test('they grow in the same places for everybody, whichever way they come', () => {
  const other = berrySpots(woods, () => 7)
  for (const [x, z] of [[1520, 280], [1460, 330], [0, 1300]]) other(x, z, 20)
  assert.deepEqual(other(1500, 300, 60).map(place), spots(1500, 300, 60).map(place))
  assert.ok(spots(1510, 305, 30).every(p => spots(1500, 300, 60).includes(p)), 'a bush that was picked stays the same one')
})

test('both are easy to find under the conifers, and neither under the birches', () => {
  const all = spots(1100, 100, 700), kinds = lowBerries.map(kind => all.filter(p => p.kind === kind))
  assert.ok(kinds.every(list => list.length > .35 * all.length))
  for (const p of all.filter((_, i) => i % 40 === 0)) {
    let trees = 0, leafy = 0
    woods.each(p.x, p.z, 10.5, (x, z, tall, broad) => { trees++; leafy += broad })
    assert.ok(trees >= 5 && leafy < .75 * trees, `${p.kind} ${p.x} ${p.z}`)
  }
  assert.ok(all.every(p => !rooted(woods, p.x, p.z)), 'none inside a trunk')
  // Deep in the wood each of them is only a few steps away.
  for (const [x, z] of [[1500, 300], [0, 1300]]) for (const kind of lowBerries) assert.ok(spots(x, z, 35).some(p => p.kind === kind), `${kind} ${x} ${z}`)
  assert.deepEqual(berrySpots(surveyWoods(new Uint16Array([28000, 28000, 100])), () => 7)(0, 0, 200), [], 'not under a lone tree')
})

test('they keep off roads, other berries and small things', () => {
  const patches = [], picky = berrySpots(woods, () => 7, x => x > 1500, (x, z) => z > 300, (bushes, x, z) => patches.push([bushes, x, z]))
  const here = picky(1500, 300, 80)
  assert.ok(here.length > 20 && here.every(p => p.x > 1500 && p.z > 300))
  assert.ok(patches.every(([bushes, x, z]) => bushes.length && bushes.every(p => Math.hypot(p.x - x, p.z - z) < 1.4)))
  assert.equal(new Set(patches.map(p => p[0][0])).size, patches.length, 'each is told of once')
  const close = []
  for (const [x, z] of berryPatches) for (const p of spots(x, z, 2.2)) close.push(p)
  assert.deepEqual(close, [], 'the older patches stay as they were')
  const small = smallPlaces()
  small.add(-3.2, 10.1, .3)
  assert.ok(small.has(-3.2, 10.1) && small.has(-3, 10.3) && !small.has(-4.6, 10.1) && !small.has(-3.2, 11.6))
})

test('blueberries ripen in summer, lingonberries in autumn, and a few blueberries last until then', () => {
  const all = spots(1100, 100, 400), share = (kind, season) => {
    const list = all.filter(p => p.kind === kind)
    return list.filter(p => ripe(p, season)).length / list.length
  }
  assert.deepEqual([0, 1, 2, 3].map(n => share('lingonberry', n)), [0, 0, 1, 0])
  assert.deepEqual([0, 1, 3].map(n => share('blueberry', n)), [0, 1, 0])
  assert.ok(share('blueberry', 2) > .25 && share('blueberry', 2) < .43)
  assert.ok(all.filter(p => p.kind === 'blueberry').every(p => [0, 7].includes(ripe(p, 2))), 'one pinch left')
  assert.ok(all.every(p => p.crop >= 0b111111 && p.crop < 1 << crops[p.kind].most))
})

test('lingonberries are picked in pinches, eaten and thrown like the others', () => {
  const p = { kind: 'lingonberry', x: 0, z: -1.2, y: 7, size: 1, seed: .4, yaw: 0, crop: 0b111111 }, tasted = []
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: Math.atan2(1.6, 1.2), crouch: 0, jump: 0, bob: 0, season: 2 }
  let hidden = false
  const player = { surface: () => 7, snowBlocked: () => false, waterAt: () => null, velocity: () => ({ x: 0, z: 0 }), climbing: false }
  const play = foragePlay({ s, player, plants: [], more: () => [p], behind: () => hidden, tasted: id => tasted.push(id) })
  assert.equal(play.pick(), 'lingonberries')
  assert.equal(play.status().aimed, 'lingonberry')
  hidden = true
  assert.equal(play.target(), undefined, 'not through a trunk')
  hidden = false
  assert.equal(play.pick(), 'lingonberries')
  assert.deepEqual([s.lingonberries, play.pick()], [6, undefined])
  s.finds = 'lingonberries'
  assert.ok(play.use())
  for (let t = 0; t < eatTime + .1; t += .05) play.step(.05)
  assert.deepEqual([s.lingonberries, tasted], [3, ['lingonberries']])
  assert.ok(isThing('lingonberries') && askFor('lingonberries')[0] === 'бруснику')
  // Friends on an earlier version know the others by their numbers.
  assert.equal(findIds.indexOf(finds.lingonberry), findIds.length - 1)
  assert.ok(findOrder.indexOf('lingonberries') < findOrder.indexOf('burs'))
  assert.equal(handful.lingonberries % mouthful.lingonberries, 0)
})

test('any three kinds of berry fill the basket', () => {
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  assert.equal(goals.berries, 3)
  for (const id of ['blueberries', 'lingonberries']) bag.taste(id)
  assert.deepEqual(bag.progress('berries'), [2, 3])
  bag.taste('raspberries')
  assert.deepEqual(bag.progress('berries'), [3, 3])
})

test('a lingonberry plant is low, and light enough to draw by the dozen', () => {
  for (const [bush, near, far, tall] of [[lingonberryBush, 2400, 700, .22], [blueberryBush, 2600, 1100, .42]]) for (const [fine, most] of [[true, near], [false, far]]) {
    const g = bush(fine)
    g.computeBoundingBox()
    assert.ok(g.index.count / 3 < most, `${g.index.count / 3}`)
    assert.ok(g.boundingBox.max.y < tall && g.boundingBox.min.y < 0)
    assert.ok(Array.from(g.attributes.position.array).every(Number.isFinite))
    // Every berry that can be picked is there to be seen.
    const bits = new Set()
    for (let i = 0; i < g.attributes.part.count; i++) if (g.attributes.part.getX(i) === 2) bits.add(g.attributes.part.getY(i))
    assert.deepEqual([...bits].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8])
  }
  const one = lingonberryGeometry()
  one.computeBoundingSphere()
  assert.ok(one.boundingSphere.radius < .6 && lingonSize < .03)
})

test('the nearest are drawn, with what is left on them', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), season = { value: new T.Vector3(0, 1, 0) }
  camera.position.set(1500, 8.7, 300)
  const view = forageView(scene, camera, [], () => 7, season, { value: 0 }, false, spots)
  const drawn = () => scene.getObjectByName('forage').children.filter(m => m.visible && m.geometry.attributes.trait).flatMap(m => Array.from({ length: m.count }, (_, i) => [m.geometry.attributes.trait.getW(i), m.geometry.attributes.trait.getX(i)]))
  view.draw()
  const autumn = drawn()
  assert.ok(autumn.filter(([kind]) => kind === 5).length > 10 && autumn.filter(([kind]) => kind === 3).length > 10)
  assert.ok(autumn.filter(([kind]) => kind === 5).every(([, crop]) => crop >= 0b111111))
  assert.ok(autumn.filter(([kind]) => kind === 3).every(([, crop]) => crop === 0 || crop === 7))
  season.value.set(0, 0, 0)
  view.draw()
  assert.ok(drawn().filter(([kind]) => kind === 3).every(([, crop]) => crop >= 0b111111))
  const near = spots(1500, 300, 60).sort((a, b) => Math.hypot(a.x - 1500, a.z - 300) - Math.hypot(b.x - 1500, b.z - 300))[0]
  view.draw({ revision: 1, taken: p => p === near ? 7 : 0, loose: [] })
  assert.ok(drawn().some(([, crop]) => crop === (near.crop & ~7)))
})
