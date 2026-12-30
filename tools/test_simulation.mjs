import assert from 'node:assert/strict'
import test from 'node:test'
import { simulation } from '../src/simulation.js'
import { softwareFrames } from '../src/drawTiming.js'
import { eatTime } from '../src/forage.js'

function setup(mode = 'walk') {
  const s = { mode }
  const idle = () => false
  const game = {
    s, player: {}, friends: { update: idle, others: [] },
    ambience: { sleds: idle, hearth: idle, update: idle },
    stirWater: idle, stepWildlife: idle,
  }
  const page = { syncSleep: idle, syncMap: idle, syncDeck: idle }
  for (const name of [
    'sledding', 'storm', 'outage', 'fireworkShow', 'petards', 'points', 'tosses', 'pals', 'heavy', 'angels',
    'summits', 'climbs', 'snowmen', 'kitchen', 'tea', 'music', 'fort', 'plumbing', 'meals', 'seeds', 'toys',
    'poppers', 'fishing', 'ropes', 'belaying', 'loose', 'remedy', 'paperwork', 'wild', 'campfire', 'fluff',
    'quarry', 'snow', 'treads',
  ]) game[name] = { step: idle }
  game.campfire.nearest = idle
  return { s, game, page }
}

test('a moving sled requests a paint without skipping guests, events or wildlife', () => {
  const { game, page } = setup()
  const calls = []
  game.sledding.step = () => { calls.push('sled'); return true }
  game.friends.update = function(dt, now) {
    calls.push(['friends', dt, now])
    this.schedulesBlasts = true
    this.others = ['guest']
  }
  game.stirWater = (dt, time) => { calls.push(['water', time]) }
  game.storm.step = (dt, schedule) => { calls.push(['storm', schedule]) }
  game.fireworkShow.step = (dt, schedule) => { calls.push(['fireworks', schedule]) }
  game.music.step = (dt, now) => { calls.push(['music', now]) }
  page.syncDeck = () => calls.push('inventory')
  game.quarry.step = (dt, schedule) => { calls.push(['quarry', schedule]) }
  game.treads.step = (dt, guests) => { calls.push(['treads', guests]) }
  game.stepWildlife = (...args) => { calls.push(['wildlife', ...args]) }
  game.ambience.update = time => { calls.push(['sound', time]) }
  page.covered = true
  const step = simulation(game, page)
  assert.equal(step(.1, 2500, 9000, 2300), true)
  assert.deepEqual(calls, [
    'sled', ['friends', .1, 9000], ['water', 2500], ['storm', true], ['fireworks', true],
    ['music', 9000], 'inventory', ['quarry', false], ['treads', ['guest']], ['wildlife', .1, 2500, 2300], ['sound', 2.5],
  ])
})

test('loose items and player collisions see the load where it is drawn this frame', () => {
  const { game, page } = setup()
  let load = 0, floor
  game.heavy.step = dt => { load += dt; return true }
  game.tosses.step = () => { floor = load }
  const step = simulation(game, page)
  assert.equal(step(.05, 50), true)
  assert.equal(floor, .05)
})

test('visibility gates only the paint and follows a map closing during the tick', () => {
  const { game, page, s } = setup('map')
  let ticks = 0
  game.meals.step = () => { ticks++; return true }
  game.mapper = { step: () => false }
  const step = simulation(game, page)
  assert.equal(step(.01, 10), false)
  page.syncMap = () => { s.mode = 'walk' }
  assert.equal(step(.01, 20), true)
  assert.equal(ticks, 2)
})

test('carried objects, ropes and kitchen activity repaint different views', () => {
  const { s, game, page } = setup()
  const step = simulation(game, page)
  for (const [system, modes] of [[game.heavy, ['walk', 'aerial']], [game.ropes, ['walk', 'aerial', 'photo']], [game.kitchen, ['walk']]]) {
    system.step = () => true
    for (const mode of ['walk', 'aerial', 'map', 'photo']) {
      s.mode = mode
      assert.equal(step(.01, 10), modes.includes(mode))
    }
    system.step = () => false
  }
})

test('world changes appear in a photo only while comparing the model', () => {
  const { game, page } = setup('photo')
  let moves = 0
  game.world = { news: true, ship: { step() { moves++ } }, tv: {} }
  const step = simulation(game, page)
  assert.equal(step(.01, 10), false)
  page.compareModel = true
  assert.equal(step(.01, 20), true)
  game.world.news = false
  assert.equal(step(.01, 30), false)
  assert.equal(moves, 3)
})

test('the last bite finishes before the empty hand closes and the use timer expires independently', () => {
  const { s, game, page } = setup()
  Object.assign(s, { finds: 'berries', berries: 1, use: { left: .05 } })
  game.wild.use = () => { s.berries--; s.eating = 0; return true }
  page.putInHand = item => { s.finds = item }
  const step = simulation(game, page)
  page.nibbling = true
  assert.equal(step(.05, 50), true)
  assert.equal(s.use, null)
  assert.equal(s.finds, 'berries')
  page.nibbling = false
  s.eating = eatTime
  step(.05, 100)
  assert.equal(s.finds, null)
})

test('the last borrowed leaf stays under the control of hand history', () => {
  const { s, game, page } = setup()
  Object.assign(s, { finds: 'leaves', leaves: 0, laying: Infinity })
  page.borrowed = 'leaves'
  page.putInHand = item => { s.finds = item }
  const step = simulation(game, page)
  step(.05, 50)
  assert.equal(s.finds, 'leaves')
  page.borrowed = null
  step(.05, 100)
  assert.equal(s.finds, null)
})

test('the page only loses or regains power on crossing the threshold', () => {
  const { s, game, page } = setup()
  const levels = [.7, .4, .3, 1], changes = []
  game.outage.step = () => { s.mains = levels.shift(); return true }
  page.blackOut = () => changes.push('off')
  page.restorePower = () => changes.push('on')
  const step = simulation(game, page)
  for (let t = 10; t <= 40; t += 10) assert.equal(step(.01, t), true)
  assert.deepEqual(changes, ['off', 'on'])
})

test('a slow software picture leaves the next frame for input without losing the last train update', async () => {
  const { game, page } = setup()
  let time = 0, moving = true, ticks = 0
  const frames = softwareFrames(() => time)
  game.world = {
    software: true, frames, ship: { step() {} }, tv: {},
    freight: { step() { ticks++; return moving }, nearby: () => false },
  }
  const step = simulation(game, page)
  const slow = Promise.resolve()
  frames.sent(slow)
  assert.equal(step(.1, 100, null, 0), false)
  time = 650
  await slow
  assert.equal(step(.1, 200, null, 0), false)
  assert.equal(frames.busy('walk'), false)
  game.world.freight.nearby = () => true
  assert.equal(step(.001, 201, null, 0), true, 'a close train or crossing draws immediately')
  moving = false
  time += 79
  assert.equal(step(.079, 279, null, 0), false)
  game.tosses.step = () => true
  assert.equal(step(.001, 280, null, 0), true, 'foreground changes still draw immediately')
  game.tosses.step = () => false
  time++
  assert.equal(step(.001, 281, null, 0), true, 'paint once even when movement has stopped')
  const quick = Promise.resolve()
  frames.sent(quick)
  time += 20
  await quick
  assert.equal(step(.02, 301, null, 281), false)
  moving = true
  game.world.freight.nearby = () => false
  time += 60
  assert.equal(step(.06, 361, null, 281), true, 'ordinary submission gap resumes after a quick frame')
  assert.equal(ticks, 8)
})
