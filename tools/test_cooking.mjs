import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { pieId, pieNeeds, squares } from '../src/berryPie.js'
import { animalLabel, animalOffer, catOffer } from '../src/animalActions.js'
import { neighbourhoodCats, cats } from '../src/cats.js'
import { roomLight } from '../src/atmosphere.js'
import { cookPlay, feast, stove } from '../src/cooking.js'
import { cookTime, dishOf, recipes, takes, treats } from '../src/cookPlan.js'
import { cookView } from '../src/cookView.js'
import { cooking } from '../src/dishModel.js'
import { flatDepth, flatStep, furniture } from '../src/flatPlan.js'
import { morsel } from '../src/foodModel.js'
import { isFish } from '../src/fishPlan.js'
import { dishIds, edible, food, foodIds, isDish, isFood, left, roomFor } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { foodPlay } from '../src/foodPlay.js'
import { forageSounds } from '../src/forageSound.js'
import { homeLabel, stoveOffer } from '../src/homeActions.js'
import { foodItem } from '../src/items.js'
import { pocket } from '../src/pocket.js'
import { powerHouse } from '../src/powerHousePlan.js'
import { flatRoom, halfWidth, rise, stairBay, stairPoint } from '../src/stairPlan.js'
import { flight } from '../src/toss.js'
import { readThing, writeThing } from '../src/tossPlan.js'
import { position, readPosition } from '../src/walkParty.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

const memory = (value = null) => ({ getItem: () => value, setItem: (_, v) => { value = v } })
const at = (x, d) => { const [a, b] = stairPoint(halfWidth + x, -flatDepth - d); return { x: a, z: b } }
// Somebody in the kitchen of the flat, facing the cooker.
function cook(...shopping) {
  const store = memory()
  const earned = [], heard = [], bag = pocket(id => earned.push(id), () => store, null), here = at(stove[0], -4.6), to = at(...stove)
  const s = { mode: 'walk', ...here, y: 0, yaw: Math.atan2(here.x - to.x, here.z - to.z), pitch: .4, jump: 0, crouch: 0, immersion: 0, stairStep: flatStep, fling: Infinity, eating: Infinity, blowing: Infinity }
  const player = { surface: () => 30, climbing: false, onRoof: false, velocity: () => ({ x: 0, z: 0 }) }
  const hold = id => { s.food = id; meals.held() }
  const sound = kind => heard.push(kind)
  const meals = foodPlay({ s, player, bag, inside: () => false, hold, sound, tasted: bag.taste }), kitchen = cookPlay({ s, bag, hold, sound })
  for (const id of shopping) bag.buyFood(id)
  const run = time => { for (let t = 0; t < time; t += .05) { kitchen.step(.05); meals.step(.05) } }
  return { s, bag, player, meals, kitchen, hold, heard, earned, run }
}

test('a choice at the cooker spends the exact pack shown and keeps the hand free', () => {
  const { kitchen, bag, hold, s } = cook('alenka', 'potato', 'muka', 'slon', 'nuri')
  hold('alenka')
  assert.equal(stoveOffer(kitchen, () => false), undefined)
  const first = stoveOffer(kitchen, () => true)
  assert.equal(first.intent, 'nuri')
  const slon = first.more.find(o => o.intent === 'slon')
  assert.notEqual(homeLabel(first, true)[0], homeLabel(slon, true)[0])
  const potato = first.more.find(o => o.intent === 'potato')
  bag.lent.add('potato')
  assert.equal(kitchen.use(potato.what), undefined)
  assert.equal(s.pot, null)
  assert.deepEqual(kitchen.use(slon.what), { started: 'home-tea' })
  assert.equal(s.food, 'alenka')
  assert.ok(bag.portions('nuri') && bag.portions('potato') && bag.portions('muka'))
  assert.deepEqual(kitchen.options(), [])
})

test('everything that needs cooking has a dish, and every dish can be made', () => {
  for (const id of foodIds) if (food(id).way === 'cook') assert.ok(dishOf(id), id)
  assert.deepEqual([...recipes.keys()].sort(), [...dishIds].sort())
  for (const { dish, on, goods, ask, needs } of recipes.values()) {
    assert.ok(cookTime[on] >= 3 && cookTime[on] <= 8 && ask.every(Boolean) && goods.length, dish)
    if (needs) {
      assert.equal(dish, pieId)
      assert.deepEqual(goods, ['blueberries', 'muka'])
      assert.equal(dishOf('blueberries'), dish)
      assert.equal(dishOf('muka'), 'home-pancakes')
      assert.deepEqual(needs, { blueberries: 6, muka: 1 })
    } else for (const id of goods) assert.ok(isFood(id) && !isDish(id) && dishOf(id) === dish, id)
    if (on !== 'kettle') assert.ok(cooking(dish).food.getAttribute('position').count > 20, dish)
  }
  for (const id of treats) assert.ok((edible(id) || isFish(id)) && !isDish(id) && morsel(id).isMesh, id)
})

test('the shopping becomes a hot dinner on the cooker', () => {
  const [l, front, r, back] = furniture.oven
  assert.ok(stove[0] > l && stove[0] < r && stove[1] > front && stove[1] < back, 'the prompt is at the cooker')
  for (const { dish, on, goods: [id], needs, makes } of recipes.values()) {
    const bought = needs ? 'muka' : id
    const { s, bag, kitchen, meals, heard, run } = cook('mishka', bought)
    const { portions } = food(bought), used = takes(bought, portions)
    if (needs) {
      s.finds = id
      s[id] = pieNeeds.blueberries
      bag.bindForage(s)
    }
    assert.equal(flatRoom(s.x, s.z), 'kitchen')
    assert.deepEqual(kitchen.target(), { from: id, dish })
    assert.deepEqual(kitchen.use(), { started: dish })
    assert.equal(bag.portions(bought), portions - used)
    if (needs) assert.equal(s[id], 0)
    assert.ok(!kitchen.target() && !kitchen.use(), 'it has to cook first')
    run(cookTime[on] - .2)
    assert.ok(!s.pot.ready)
    run(.4)
    assert.deepEqual(kitchen.target(), { dish, ready: true })
    const heat = on === 'pot' ? 'simmer' : 'fry'
    assert.deepEqual(heard, on === 'kettle' ? ['kettle', 'kettle', 'pour'] : [heat, heat, heat, 'clink'], dish)
    assert.deepEqual(kitchen.use(), { taken: dish })
    assert.equal(heard.at(-1), 'dish')
    assert.equal(s.food, dish)
    assert.equal(s.foodLeft, food(dish).portions)
    if (makes) assert.equal(s.pot.pieces, squares - 1)
    else assert.equal(s.pot, null)
    // It is served open, and goes down like anything else.
    assert.ok(meals.press())
    assert.ok(s.mealAge >= 0)
    run(3 * food(dish).portions)
    assert.equal(bag.portions(dish), 0, dish)
    assert.deepEqual([...new Set(heard)].filter(kind => !forageSounds.includes(kind)), [])
    assert.ok(heard.length > 2)
  }
})

test('what is in the hand is cooked first, and a box of tea lasts', () => {
  const { s, bag, kitchen, hold, run } = cook('slon', 'grechka')
  assert.equal(kitchen.target().from, 'grechka', 'the latest shopping')
  hold('slon')
  assert.equal(kitchen.target().from, 'slon')
  for (let glasses = food('slon').portions; glasses; glasses--) {
    kitchen.use()
    assert.equal(s.food, glasses > 1 ? 'slon' : null)
    run(cookTime.kettle + .1)
    kitchen.use()
    hold(bag.portions('slon') ? 'slon' : null)
  }
  assert.ok(!bag.portions('slon') && bag.portions('home-tea') === 6 * food('home-tea').portions)
  // Half a packet of noodles is still a bowl, and leaves the next one whole.
  bag.buyFood('doshirak', food('doshirak').portions + 2)
  hold('doshirak')
  kitchen.use()
  assert.equal(bag.portions('doshirak'), food('doshirak').portions)
  assert.equal(left('doshirak', bag.portions('doshirak')), food('doshirak').portions)
})

test('the cooker is only offered beside it, facing it, with something to cook', () => {
  const { s, bag, kitchen, heard, run } = cook('ris'), { yaw, x, z } = s
  assert.ok(kitchen.target())
  s.yaw = yaw + Math.PI
  assert.ok(!kitchen.target(), 'behind your back')
  s.yaw = yaw
  s.seat = {}
  assert.ok(!kitchen.target())
  s.seat = null
  s.stairStep = flatStep + 16
  assert.ok(!kitchen.target(), 'another floor')
  s.stairStep = flatStep
  Object.assign(s, at(4, 1))
  assert.ok(!kitchen.target(), 'another room')
  Object.assign(s, { x, z })
  kitchen.use()
  // It cooks on while you are away, and waits.
  Object.assign(s, { x: x + 300, stairStep: 0 })
  run(30)
  assert.ok(!kitchen.target() && s.pot.ready)
  Object.assign(s, { x, stairStep: flatStep })
  bag.buyFood('alenka', roomFor * food('alenka').portions)
  assert.equal(kitchen.use(), 'full')
  assert.ok(!heard.includes('dish'))
  assert.ok(s.pot, 'nothing is lost when the bag is full')
  const empty = cook('mishka')
  assert.ok(!empty.kitchen.target() && !empty.kitchen.use())
})

test('a reload keeps the groceries in the pot until the serving is in the bag', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const { s } = cook()
  const store = memory()
  const open = () => {
    const bag = pocket(undefined, () => store, null)
    const kitchen = cookPlay({ s, bag, hold() {} })
    return { bag, kitchen }
  }
  for (const id of ['muka', 'ris', 'slon']) {
    const dish = dishOf(id), n = food(id).portions
    const start = open()
    start.bag.buyFood(id)
    assert.deepEqual(start.kitchen.use(), { started: dish })
    const back = open()
    assert.equal(back.bag.portions(id), n - takes(id, n))
    assert.deepEqual(s.pot, { dish, age: 0, ready: false })
    back.kitchen.step(cookTime[recipes.get(dish).on])
    const ready = open()
    assert.deepEqual(ready.kitchen.target(), { dish, ready: true })
    // A blocked save can leave the local serving playable. Reloading
    // must then find the ready pot, with no serving in the saved bag.
    const write = store.setItem
    store.setItem = () => { throw Error('quota') }
    assert.deepEqual(ready.kitchen.use(), { taken: dish })
    store.setItem = write
    const retry = open()
    assert.equal(retry.bag.portions(dish), 0)
    assert.deepEqual(retry.kitchen.use(), { taken: dish })
    const served = open()
    assert.equal(s.pot, null)
    assert.equal(served.bag.portions(dish), food(dish).portions)
  }
  open().kitchen.use()
  assert.ok(s.pot)
  open().bag.nextDay()
  open()
  assert.equal(s.pot, null)
})

test('a damaged stove save never creates a dish or replaces a paid pie', () => {
  const { s } = cook()
  for (const pot of [1, {}, { dish: 'missing', ready: true }, { dish: pieId, ready: true }, { dish: 'home-tea', ready: 1 }]) {
    const store = memory(JSON.stringify({ pot }))
    cookPlay({ s, bag: pocket(undefined, () => store, null), hold() {} })
    assert.equal(s.pot, null)
  }
  const store = memory(JSON.stringify({ pie: 2, pot: { dish: 'home-tea', ready: true } }))
  cookPlay({ s, bag: pocket(undefined, () => store, null), hold() {} })
  assert.equal(s.pot.dish, pieId)
  assert.equal(s.pot.pieces, 2)
})

test('catching up after an absence never starts a finished kettle or pour', () => {
  const { kitchen, heard } = cook('slon')
  kitchen.use()
  kitchen.step(cookTime.kettle + 2)
  assert.deepEqual(heard, [])
  assert.equal(kitchen.target().ready, true)
})

test('in winter a bowl of Olivier salad stands on the kitchen table for everybody', () => {
  const [l, front, r, back] = furniture.table, [x, d] = feast.at
  assert.ok(x > l && x < r && -d < -front && -d > -back || d > Math.min(front, back) && d < Math.max(front, back), 'on the table')
  let off = 0
  const { s, bag } = cook(), hold = id => { s.food = id }
  const kitchen = cookPlay({ s, bag, hold, offBy: () => off })
  Object.assign(s, at(1.7, -4.3), { season: 1 })
  assert.ok(!kitchen.target(), 'only in winter')
  s.season = 3
  assert.equal(kitchen.target().dish, 'home-olivier')
  off = 1
  assert.ok(!kitchen.target(), 'looking elsewhere')
  off = 0
  // One plate after another, also from the couch. The bowl is never empty.
  for (const seat of [null, {}, {}]) {
    Object.assign(s, { seat, food: null })
    const had = bag.portions('home-olivier')
    assert.deepEqual(kitchen.use(), { taken: 'home-olivier' })
    assert.equal(bag.portions('home-olivier'), had + food('home-olivier').portions)
    assert.ok(!kitchen.target(), 'the plate in the hand is still full')
  }
  Object.assign(s, { food: null, seat: null, stairStep: flatStep + 16 })
  assert.ok(!kitchen.target(), 'another floor')
})

test('with breakfast laid, the winter salad can be seen and taken on the spare window stool', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const [l, a, r, b] = furniture.windowStool, [x, d] = feast.at
  assert.ok(x - .1 > l && x + .1 < r && d - .1 > a && d + .1 < b)
  const { s, bag } = cook()
  Object.assign(s, at(1.6, -4.6), { season: feast.season })
  const scene = new T.Scene(), draw = cookView(scene, true)
  draw(null, [], new T.Vector3(s.x, 33, s.z), 2, s.season)
  const dish = scene.children[0].children[0].children.find(c => c.position.x === x && c.position.z === -d)
  assert.ok(dish?.visible && Math.abs(dish.position.y - .463) < .002)
  const target = at(x, d), kitchen = cookPlay({ s, bag, hold() {},
    offBy: p => Math.hypot(p.x - target.x, p.z - target.z) })
  assert.deepEqual(kitchen.use(), { taken: feast.dish })
})

test('people and plates have the light of the room they are in', () => {
  const floor = stairBay.sill + flatStep * rise, { x, z } = at(1.7, -4.3), night = { timeOfDay: 'night', season: 3, weather: 'clear' }
  assert.equal(roomLight(night, x, floor + 1.6, z), 1)
  assert.ok(roomLight({ ...night, lamps: { kitchen: true } }, x, floor + 1.6, z) < .2, 'somebody has turned the lamp off')
  assert.equal(roomLight(night, x, floor + 4.6, z), 0, 'not the flat above')
  const duty = powerHouse.point(7.6, 1.5), back = powerHouse.point(7.6, 5)
  const spot = p => Array.isArray(p) ? p : [p.x, p.z]
  assert.equal(roomLight(night, spot(duty)[0], powerHouse.level + 1.6, spot(duty)[1]), 1)
  assert.ok(roomLight(night, spot(back)[0], powerHouse.level + 1.6, spot(back)[1]) < .3, 'the corridor is dark until somebody turns the key')
  assert.equal(roomLight({ ...night, dutyCorridorSwing: 1 }, spot(back)[0], powerHouse.level + 1.6, spot(back)[1]), 1)
})

test('raw things are not eaten, and a ball is not food', () => {
  for (const id of ['potato', 'russkie', 'slon', 'myach']) {
    const { bag, meals, hold } = cook(id)
    hold(id)
    assert.ok(!meals.press() && !meals.eating(), id)
    assert.equal(bag.portions(id), food(id).portions)
  }
})

test('five different dishes earn a badge, and do not count as snacks', () => {
  const { bag, earned } = cook()
  dishIds.slice(0, 4).forEach(id => bag.taste(id))
  assert.deepEqual(bag.progress('kitchen'), [4, 5])
  assert.deepEqual(bag.progress('snacks'), [0, 10])
  assert.ok(!earned.includes('kitchen'))
  bag.taste(dishIds[0])
  assert.ok(!earned.includes('kitchen'), 'the same dish twice')
  bag.taste(dishIds[9])
  assert.ok(earned.includes('kitchen'))
})

test('the bag says what to do with it', () => {
  const { bag } = cook('grechka', 'sosiski', 'home-pasta', 'myach')
  assert.match(foodItem('grechka', bag).use, /Новостроек, 4|4 Novostroyek/)
  assert.match(foodItem('sosiski', bag).use, /кошку|cat/)
  assert.doesNotMatch(foodItem('grechka', bag).use + foodItem('myach', bag).use, /съесть|eat/)
})

test('friends see the pot on the cooker', () => {
  const { s, player, kitchen, run } = cook('beet')
  const send = () => readPosition(JSON.stringify(position({ ...s, x: 1210, z: 80 }, player)))
  assert.equal(send().pot, undefined)
  kitchen.use()
  assert.deepEqual(send().pot, { dish: 'home-borsch', ready: false })
  run(cookTime.pot + .1)
  assert.deepEqual(send().pot, { dish: 'home-borsch', ready: true })
  const raw = position({ ...s, x: 1210, z: 80 }, player)
  assert.ok(JSON.stringify(raw).length < 420)
  for (const pot of [-1, 1.5, 'x', foodIds.length, foodIds.indexOf('alenka')]) assert.equal(readPosition(JSON.stringify({ ...raw, pot })).pot, undefined)
})

test('the winter table waits for a nearby walk and stays out of distant views', () => {
  const scene = new T.Scene(), draw = cookView(scene, true), { x, z } = at(...stove)
  const here = new T.Vector3(x, 33, z), far = here.clone()
  far.x += 100
  draw(null, [], far, 1, feast.season)
  assert.equal(scene.children.length, 0)
  draw.prepare(feast.season, here)
  draw(null, [], here, 2, feast.season)
  const [flat] = scene.children
  assert.equal(flat.visible, true)
  draw(null, [], far, 3, feast.season)
  assert.equal(flat.visible, false)
  draw(null, [], here, 4, 1)
  assert.equal(flat.visible, false)
})

test('pots come and go in the flat, one for each cook', () => {
  for (const reduced of [false, true]) {
    const scene = new T.Scene(), draw = cookView(scene, reduced), { x, z } = at(...stove), eye = new T.Vector3(x, 35, z)
    const meshes = () => { let n = 0; scene.traverseVisible(o => { n += !!o.isMesh }); return n }
    draw(null, [], eye, 1)
    assert.equal(scene.children.length, 0, 'nothing is made before it is needed')
    for (const dish of dishIds) {
      draw({ dish, age: 2 }, [{ pot: { dish: 'home-borsch', ready: true } }, {}], eye, 2)
      const [flat] = scene.children
      eye.y = flat.position.y + flat.children[0].position.y + 1.6
      draw({ dish, age: 2.5 }, [{ pot: { dish: 'home-borsch', ready: true } }], eye, 2.5)
      assert.ok(meshes() >= 3, dish)
      // It stands over the cooker or the worktop.
      const box = new T.Box3()
      flat.traverseVisible(o => { if (o.isMesh) box.expandByObject(o) })
      const floor = flat.position.y + flat.children[0].position.y
      assert.ok(box.min.y > floor + .9 && box.max.y < floor + 1.2, `${dish} ${box.min.y - floor} ${box.max.y - floor}`)
    }
    draw(null, [], eye, 3)
    assert.equal(meshes(), 0)
  }
})

test('the laser is a deliberate extra choice for a street cat in fair weather', () => {
  const { s, meals, hold } = cook('sosiski')
  const what = { name: 'Ryzhik', ru: 'Рыжика' }
  const target = { kind: 'cat', what, off: .05 }
  const offer = (grade = 1, roaming = [what]) =>
    catOffer(target, meals, s, { craftGrade: id => id === 'laser' && grade }, { roaming })
  const options = (...args) => {
    const first = offer(...args)
    return [first, ...(first.more ?? [])].map(o => o.intent)
  }
  assert.deepEqual(options(0), ['pet', 'sosiski'])
  assert.deepEqual(options(1, []), ['pet', 'sosiski'])
  assert.deepEqual(options(), ['pet', 'sosiski', 'laser'])
  const laser = offer().more.at(-1)
  assert.equal(laser.subject, what)
  assert.equal(animalLabel(laser)[2].pose, 'laser')
  hold('sosiski')
  assert.deepEqual(options(2), ['sosiski', 'pet', 'laser'])
  s.weather = 'thunderstorm'
  assert.deepEqual(options(), ['sosiski', 'pet'])
  s.laserOn = true
  assert.deepEqual(options(), ['stowLaser'])
})

test('a stowed treat leaves Pet first, with one portion and the correct wrapper per pack', () => {
  const { s, bag, meals, hold } = cook('sosiski', 'alenka', 'okun', 'sosiski')
  const cat = { name: 'Ryzhik', ru: 'Рыжика' }
  const offer = () => animalOffer({ kind: 'cat', what: cat, off: .05 }, meals, true)
  hold('alenka')
  const pet = offer()
  assert.equal(pet.intent, 'pet')
  assert.equal(pet.subject, cat)
  assert.deepEqual(pet.more.map(o => o.id).sort(), ['okun', 'sosiski'])
  const pack = pet.more.find(o => o.id === 'sosiski')
  assert.equal(animalLabel(pack)[2].item, pack.id)
  const before = s.foodLeft
  for (let i = food(pack.id).portions; i; i--) assert.equal(meals.share(undefined, pack.id), pack.id)
  assert.equal(bag.portions(pack.id), food(pack.id).portions)
  assert.equal(bag.portions('rest-sosiski'), 1)
  assert.equal(s.food, 'alenka')
  assert.equal(s.foodLeft, before)
  assert.ok(!meals.share(undefined, 'alenka'))
  bag.lent.add('okun')
  assert.ok(!meals.share(undefined, 'okun'))
  hold('sosiski')
  assert.equal(offer().id, 'sosiski')
  assert.deepEqual(offer().more.map(o => o.intent), ['pet'])
})

test('a cat takes a treat from the hand, and only what it likes', () => {
  const { s, bag, meals, hold } = cook('sosiski', 'alenka')
  hold('alenka')
  assert.equal(meals.treat(), null)
  hold('sosiski')
  assert.equal(meals.treat(), 'sosiski')
  for (let i = food('sosiski').portions; i; i--) assert.equal(meals.share(), 'sosiski')
  assert.ok(!bag.portions('sosiski') && s.food === 'rest-sosiski' && !meals.share())

  const scene = new T.Scene(), town = neighbourhoodCats(scene, () => 0), [home] = cats
  const near = { mode: 'walk', x: home.x, z: home.z + .9, yaw: 0, pitch: .3, jump: 0, stairStep: 0, season: 0, weather: 'clear', timeOfDay: 'daytime' }
  const cat = town.action(near, () => 0)
  near.x = cat.x
  near.z = cat.z + .9
  for (const treat of [null, 'sosiski']) {
    assert.ok(town.pet(near, () => 0, treat))
    let time = 0
    while (town.petting && time < 9) {
      town.step(near, .05)
      town.draw(near, time += .05, new T.Vector3(near.x, 1.6, near.z), new T.Vector3(), 70, false, 1.6)
    }
    assert.ok(time > (treat ? 4 : 2.8) && time < (treat ? 5 : 3.4), `${treat}: ${time}`)
  }
})

test('a rubber ball bounces higher and rolls farther, and comes to rest', () => {
  const world = { surface: () => 0, wallAt: () => false, roofTop: () => -1 }
  for (const speed of [3, 7, 13]) for (const snow of [false, true]) {
    const shot = { x: 0, y: 1.6, z: 0, vx: speed * .9, vy: speed * .44, vz: 0 }
    const pack = flight(shot, { ...world, snow }), ball = flight(shot, { ...world, snow, lively: true })
    assert.ok(ball.x > pack.x * 1.1, `${speed}: ${ball.x} against ${pack.x}`)
    assert.ok(ball.legs.filter(leg => leg.length === 7).length > pack.legs.filter(leg => leg.length === 7).length)
    assert.ok(ball.x < 60 && Math.abs(ball.y) < .01)
    const text = writeThing({ ...ball, k: 'myach', r: 1, a: 1, s: 5 })
    assert.ok(text.length < 420 && readThing(text)?.k === 'myach', text)
  }
  // Off a wall it comes most of the way back.
  const shot = { x: 0, y: 1.6, z: 0, vx: 9, vy: 2, vz: 0 }, wall = { ...world, wallAt: x => x > 4 }
  assert.ok(flight(shot, { ...wall, lively: true }).x < flight(shot, wall).x - .5)
})
