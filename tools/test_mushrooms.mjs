// Mushrooms in the forest: where they grow, picking them, and what becomes of them.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { dishOf, recipes } from '../src/cookPlan.js'
import { onStick } from '../src/firePlan.js'
import { edible, food, isFood, remainder } from '../src/foodPlan.js'
import { foodModel } from '../src/foodModel.js'
import { treeIndex } from '../src/fallenSticks.js'
import { foodPlay } from '../src/foodPlay.js'
import { foragePlay } from '../src/forage.js'
import { crops, ripe } from '../src/foragePlan.js'
import { foodItem } from '../src/items.js'
import { fits, kinds, space } from '../src/lostPlan.js'
import { meadow } from '../src/meadow.js'
import { mushroomGeometry, mushroomView } from '../src/mushroomModel.js'
import { goodMushrooms, isMushroom, mushroomIds, mushrooms, mushroomSpots, poisonous, surveyWoods } from '../src/mushroomPlan.js'
import { pocket } from '../src/pocket.js'
import { partPlants } from '../src/wildPlants.js'

const raw = readFileSync('public/geo/trees.bin'), trees = new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
const woods = surveyWoods(trees)
const pick = ({ food, x, z, late, size }) => [food, x, z, late, size]

test('mushrooms come up in the same places for everybody, whichever way they come', () => {
  const one = mushroomSpots(woods, () => 7), other = mushroomSpots(woods, () => 7)
  for (const [x, z] of [[1120, 60], [1160, 90], [900, 150]]) other(x, z, 20)
  const here = one(1130, 70, 60), there = other(1130, 70, 60)
  assert.ok(here.length > 40, `${here.length}`)
  assert.deepEqual(here.map(pick), there.map(pick))
  assert.ok(one(1140, 75, 30).every(p => here.includes(p)), 'a mushroom that was picked stays the same one')
  assert.ok(here.every(p => Math.hypot(p.x - 1130, p.z - 70) < 60 && p.y === 7 && p.crop === 1 && p.size > .8 && p.size < 1.5))
})

test('they grow among the trees, clear of the trunks, and where the ground allows', () => {
  const heard = [], spots = mushroomSpots(woods, () => 7, x => x > 1450, [[1500.5, 300.5]], p => heard.push(p))
  const here = spots(1500, 300, 80)
  assert.ok(here.every(p => p.x > 1450))
  assert.equal(new Set(heard).size, heard.length, 'each is told of once')
  assert.ok(here.every(p => heard.includes(p)))
  assert.ok(here.some(p => Math.hypot(p.x - 1500.5, p.z - 300.5) < 1.5), 'there are always some in the glade')
  for (const p of here) {
    let near = 0
    woods.each(p.x, p.z, 10, (x, z) => { near += Math.hypot(x - p.x, z - p.z) < 10 })
    assert.ok(near >= 4, `${p.food} ${p.x} ${p.z}`)
    // A thick trunk keeps them farther off, and honey mushrooms stay at its foot.
    let bark = Infinity
    woods.each(p.x, p.z, 3, (x, z, tall) => { bark = Math.min(bark, Math.hypot(x - p.x, z - p.z) - .03 * tall) })
    assert.ok(bark > .05 && (!mushrooms[p.food].trunk || bark < .25), `${p.food} ${bark}`)
  }
  assert.deepEqual(mushroomSpots(surveyWoods(new Uint16Array([28000, 28000, 100])), () => 7)(0, 0, 200), [], 'not under a lone tree')
  assert.deepEqual(mushroomSpots(woods, () => NaN)(1500, 300, 60), [], 'and not where there is no ground')
})

test('every kind can be found, and a fly agaric is rare', () => {
  const all = mushroomSpots(woods, () => 7)(1100, 100, 700), count = id => all.filter(p => p.food === id).length
  for (const id of mushroomIds) assert.ok(count(id) > 5, `${id} ${count(id)}`)
  assert.ok(goodMushrooms.every(id => count(id) > count('muhomor')))
  const share = count('muhomor') / all.length
  assert.ok(share > .005 && share < .03, `${share}`)
  // Autumn has more of them, and spring and winter none.
  const [spring, summer, autumn, winter] = [0, 1, 2, 3].map(season => all.filter(p => ripe(p, season)).length)
  assert.deepEqual([spring, winter, autumn], [0, 0, all.length])
  assert.ok(summer > .25 * autumn && summer < .65 * autumn, `${summer} ${autumn}`)
  assert.ok(all.filter(p => mushrooms[p.food].late).every(p => !ripe(p, 1)))
  // Slippery jacks and saffron milk caps keep to the conifers.
  const leafy = id => {
    const shares = all.filter(p => p.food === id).map(p => {
      let n = 0, broad = 0
      woods.each(p.x, p.z, 8, (x, z, h, b) => { n++; broad += b })
      return broad / n
    })
    return shares.reduce((a, b) => a + b) / shares.length
  }
  assert.ok(leafy('maslenok') + .1 < leafy('berezovik') && leafy('ryzhik') + .1 < leafy('osinovik'))
})

const at = (food, x, z, more) => ({ kind: 'mushroom', food, x, y: 7, z, seed: .4, yaw: 0, size: 1.2, crop: 1, ...more })
function forager(plants, season = 2, behind) {
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .9, crouch: 0, jump: 0, bob: 0, season }
  const player = { surface: () => 7, snowBlocked: () => false, waterAt: () => null, velocity: () => ({ x: 0, z: 0 }), climbing: false }
  const heard = [], meals = foodPlay({ s, player, bag, inside: () => false, hold() {}, fits: id => fits(s, bag, id) })
  const play = foragePlay({ s, player, plants: [], more: (x, z, r) => plants.filter(p => Math.hypot(p.x - x, p.z - z) < r), basket: id => meals.stow(id), behind, sound: kind => heard.push(kind) })
  const run = time => { for (let t = 0; t < time; t += .25) play.step(.25) }
  const look = p => {
    s.yaw = Math.atan2(s.x - p.x, s.z - p.z)
    s.pitch = Math.atan2(7 + 1.7 - p.y - .08, Math.hypot(p.x - s.x, p.z - s.z))
  }
  return { bag, s, meals, play, heard, run, look }
}

test('the one in view is the one that is picked, and it grows again later', () => {
  const cep = at('bely', -.25, -1.3), red = at('muhomor', .25, -1.3), far = at('lisichka', 0, -4)
  const { bag, s, play, heard, run, look } = forager([cep, red, far])
  look(red)
  assert.equal(play.target(), red)
  assert.equal(play.status().aimed, 'muhomor')
  assert.deepEqual(Object.keys(play.status().nearest).sort(), ['bely', 'lisichka', 'muhomor'])
  assert.equal(play.pick(), 'muhomor')
  assert.deepEqual([bag.portions('muhomor'), bag.portions('bely'), heard], [1, 0, ['pluck']])
  assert.ok(play.taken(red) && !play.pick(red), 'only once')
  look(cep)
  assert.equal(play.pick(), 'bely')
  look(far)
  assert.equal(play.target(), undefined, 'out of reach')
  run(crops.mushroom.regrow + 1)
  assert.ok(play.taken(red), 'not while somebody stands beside it')
  s.x = 30
  run(1)
  assert.ok(!play.taken(red))
})

test('nobody picks one through a trunk', () => {
  // A tree twenty metres tall is almost half a metre across.
  const { between } = treeIndex(new Float32Array([0, 7, -.8, 20]), 1), cep = at('bely', 0, -1.5)
  const { s, play, look } = forager([cep], 2, between)
  look(cep)
  assert.equal(play.target(), undefined)
  assert.equal(play.pick(), undefined)
  // A step round the tree brings it into view.
  s.x = .9
  s.z = -.9
  look(cep)
  assert.equal(play.target(), cep)
  assert.ok(!between({ x: 0, z: -.7 }, cep), 'an eye inside the bark still sees out')
  assert.ok(!between(cep, { x: 0, z: -3 }) && !between(cep, cep))
})

test('they wait for their season', () => {
  const early = at('bely', 0, -1.2), late = at('openok', 0, -1.2, { late: true })
  for (const [plant, seasons] of [[early, [1, 2]], [late, [2]]]) for (const season of [0, 1, 2, 3]) {
    const { play, look } = forager([plant], season)
    look(plant)
    assert.equal(play.target(), seasons.includes(season) ? plant : undefined, `${plant.food} ${season}`)
  }
})

test('all the mushrooms share one place in the pockets', () => {
  const { bag, s, play, look } = forager(mushroomIds.map(id => at(id, 0, -1.2)))
  const shopping = ['alenka', 'babaev', 'mishka', 'korovka', 'zefir', 'halva', 'potato', 'onion', 'carrot', 'pepsi']
  for (const id of shopping) if (kinds(s, bag).length < space(bag) - 1) bag.buyFood(id)
  assert.equal(kinds(s, bag).length, space(bag) - 1)
  look(at('bely', 0, -1.2))
  for (const _ of mushroomIds) assert.ok(isMushroom(play.pick()))
  assert.ok(mushroomIds.every(id => bag.portions(id) === 1))
  assert.equal(kinds(s, bag).length, space(bag))
  assert.ok(!fits(s, bag, 'nikola') && fits(s, bag, 'bely'))
  const full = forager([at('bely', 0, -1.2)])
  for (const id of shopping) full.bag.buyFood(id)
  full.look(at('bely', 0, -1.2))
  assert.equal(full.play.pick(), 'full')
  assert.ok(full.play.target(), 'it is still there')
})

test('the good ones are fried or toasted, and the poisonous one is only for looking at', () => {
  assert.deepEqual(mushroomIds.filter(poisonous), ['muhomor'])
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  for (const id of mushroomIds) {
    assert.ok(isFood(id) && !edible(id) && !remainder(id) && food(id).name.every(Boolean), id)
    bag.buyFood(id)
    assert.ok(foodItem(id, bag).use.length > 20)
    const good = id !== 'muhomor'
    assert.equal(dishOf(id), good ? 'home-mushrooms' : undefined)
    assert.equal(onStick[id], good ? 'fire-mushroom' : undefined)
  }
  assert.match(foodItem('muhomor', bag).use, /ядовит/)
  assert.deepEqual(recipes.get('home-mushrooms').goods, goodMushrooms)
  assert.ok(edible('home-mushrooms') && edible('fire-mushroom'))
})

test('each kind has a model of its own that stands in the ground', () => {
  const looks = new Set()
  for (const id of mushroomIds) for (const small of [false, true]) {
    const g = mushroomGeometry(id, small), { min, max } = g.boundingBox
    assert.ok([...g.attributes.position.array, ...g.attributes.normal.array].every(Number.isFinite), id)
    assert.ok(min.y < 0 && min.y > -.06 && max.y > .055 && max.y < .2, `${id} ${min.y} ${max.y}`)
    assert.ok(max.x - min.x < .2 && max.z - min.z < .2)
    assert.ok(g.index.count / 3 < (small ? 1800 : 2500), `${id} ${g.index.count / 3}`)
    looks.add(g.attributes.position.count + ' ' + max.y)
  }
  assert.ok(looks.size >= mushroomIds.length)
  for (const id of mushroomIds) {
    const { group, hold } = foodModel(id)
    assert.ok(group.children.length && hold[0] === 'wrap' && hold[1] < .05, id)
  }
})

test('the ones that are drawn follow the walker, the season and the basket', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), season = { value: new T.Vector3(0, 1, 0) }, middle = new T.Vector2(1500, 300)
  const near = mushroomSpots(woods, () => 7), view = mushroomView(scene, camera, middle, near, season, false)
  const gone = new Set(), play = { revision: 0, taken: p => gone.has(p) ? 1 : 0 }
  const drawn = () => scene.children.reduce((n, mesh) => n + (mesh.visible ? mesh.count : 0), 0)
  const marks = () => { let n = 0; view.stamp(() => n++); return n }
  camera.position.set(1500, 8.7, 300)
  assert.equal(view.draw(play), true, 'the shade is drawn once at the start')
  const all = drawn(), shaded = marks()
  assert.ok(all > 5 && shaded >= all)
  assert.equal(view.draw(play), false)
  const [first] = near(1500, 300, 20)
  gone.add(first)
  play.revision++
  assert.equal(view.draw(play), true, 'its shade goes with it')
  assert.deepEqual([drawn(), marks()], [all - 1, shaded - 1])
  season.value.set(0, 0, 0)
  assert.equal(view.draw(play), true)
  assert.ok(drawn() > 0 && drawn() < all)
  for (const bare of [[1, 0, 0], [0, 0, 1]]) {
    season.value.set(...bare)
    view.draw(play)
    assert.deepEqual([drawn(), marks()], [0, 0])
  }
  scene.traverse(o => { if (o.isInstancedMesh) assert.ok(o.count <= o.instanceMatrix.count) })
})

test('the grass and the ferns beside a mushroom stay low', () => {
  const patches = new Map([[0, new Float32Array([1, 7, 1, .8, 0, 3, 7, 1, .8, 0, 1.6, 7, 1, .9, 1])], [-1000, new Float32Array([-.2, 7, 1, .6, 0])]])
  partPlants(patches, 1, 1, .24)
  assert.deepEqual([...patches.get(0)].filter((_, i) => i % 5 === 3).map(h => +h.toFixed(2)), [.13, .8, .13])
  partPlants(patches, .1, 1, .24)
  assert.ok(patches.get(-1000)[3] < .14, 'over the edge of a patch as well')
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.6)
  const grass = meadow(scene, [1, 7, 1, .6, 1.3, 7, 1, .5, 4, 7, 1, .6, -.1, 7, 1, .6], { value: new T.Vector3() }, { value: 0 }, false, { value: 0 })
  grass.part(.2, 1, .5)
  grass.part(1, 1, .5)
  camera.position.set(1, 9, 6)
  camera.lookAt(1, 7, 1)
  camera.updateMatrixWorld()
  grass(camera)
  const heights = new Map()
  for (const { geometry: g } of scene.children) for (let i = 0; i < g.instanceCount; i++) heights.set(+g.attributes.root.getX(i).toFixed(1), +g.attributes.root.getW(i).toFixed(2))
  assert.deepEqual([1, 1.3, 4, -.1].map(x => heights.get(x)), [.05, .05, .6, .05])
})
