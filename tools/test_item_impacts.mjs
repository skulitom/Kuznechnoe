import assert from 'node:assert/strict'
import test from 'node:test'
import { crackerPlay } from '../src/crackers.js'
import { itemReactions } from '../src/disturbance.js'
import { ascent, fireworks, fuseTime } from '../src/fireworks.js'
import { swallow } from '../src/foodPlan.js'
import { pocket } from '../src/pocket.js'
import { popperPlay } from '../src/popperPlay.js'
import { snowPlay } from '../src/snowPlay.js'
import { tossPlay } from '../src/toss.js'
import { along, knocks, readThing, writeThing } from '../src/tossPlan.js'
import { toyPlay } from '../src/toyPlay.js'

const walk = () => ({ mode: 'walk', x: 6, z: 10, yaw: 0, pitch: .2, crouch: 0, jump: 0, bob: 0, season: 1 })
const player = {
  surface: () => 2, snowGround: () => 2, wallAt: () => false, snowBlocked: () => false,
  roofTop: () => -Infinity, waterAt: () => null, velocity: () => ({ x: 0, z: 0 }),
  dropPoint: () => ({ x: 6, y: 2, z: 9 }),
}

// Every group hears the same event, at the place and time of contact.
function listeners(notice) {
  const hear = () => ({ events: [], disturb(event) { this.events.push(event) } })
  const world = { residents: hear(), cats: hear(), birds: hear(), animals: hear(), crickets: hear(), glowworms: hear(),
    snakes: hear(), insects: hear(), dragonflies: hear(), groundLife: hear() }
  function check(...expected) {
    for (const group of Object.values(world)) {
      assert.equal(group.events.length, expected.length)
      for (const [i, [kind, at]] of expected.entries()) {
        const event = group.events[i]
        assert.deepEqual([event.kind, event.x, event.y, event.z], [kind, at.x, at.y, at.z])
        assert.ok(Number.isFinite(event.radius) && event.radius > 0)
      }
      assert.deepEqual(group.events, world.cats.events)
    }
    return world.cats.events
  }
  return { reactions: itemReactions(world, undefined, undefined, notice), check }
}

function throwing(k, impact) {
  const bag = pocket(undefined, () => null), drops = new Map()
  bag.buyFood(k)
  const s = { ...walk(), food: k, foodLeft: bag.portions(k) }
  const toss = tossPlay({
    s, player, bag, impact, drops: () => drops, random: () => .5,
    hold(id) { s.food = id; toss.changed() },
    send(item) {
      drops.set(1, readThing(writeThing(item)))
      return true
    },
  })
  return { toss, drops }
}

test('paper, a bouncing ball and breaking glass each disturb animals once at first contact', () => {
  for (const [id, kind] of [['samolyotik', 'paper'], ['tetrad', 'paper'], ['rest-alenka', 'paper'], ['myach', 'impact'], ['buratino', 'blast']]) {
    const { reactions, check } = listeners()
    const { toss, drops } = throwing(id, reactions.landing)
    toss.press()
    toss.step(1.4)
    assert.equal(toss.release(), id)
    const item = drops.get(1)
    if (id === 'myach' || id === 'tetrad') assert.ok(knocks(item).length > 1)
    if (id === 'buratino') assert.equal(item.crash, item.touch)
    const hit = along(item, item.touch, {})
    toss.step(item.touch - .005)
    check()
    toss.step(.01)
    check([kind, hit])
    toss.step(item.time + 1)
    check([kind, hit])
  }
})

test('throwing bread or a sausage to the animals lets them come and eat', () => {
  for (const id of ['borodinsky', 'sosiski']) {
    const { reactions, check } = listeners()
    const { toss, drops } = throwing(id, reactions.landing)
    toss.press()
    toss.step(1.4)
    assert.equal(toss.release(), id)
    const item = drops.get(1)
    assert.ok(knocks(item)[0].hard > .35)
    toss.step(item.time + 1)
    check()
  }
})

test('setting paper down quietly leaves the animals alone', () => {
  const { reactions, check } = listeners()
  const { toss } = throwing('tetrad', reactions.landing)
  assert.equal(toss.put(), 'tetrad')
  toss.step(2)
  check()
})

test('a friend’s firecracker scares animals where the fuse runs out, and a party popper at the hand', () => {
  const { reactions, check } = listeners(), s = walk()
  const crackers = crackerPlay({ s, player, bangs: reactions.cracker })
  crackers.receive({ kind: 0, x: 3, y: 4, z: 5, vx: 0, vy: 0, vz: -4, left: .5, seed: 7, at: 0 })
  crackers.step(.4)
  check()
  crackers.step(.2)
  const [bang] = crackers.blasts
  assert.ok(bang.z < 5)
  check(['blast', bang])
  const poppers = popperPlay({ s, player, heard: reactions.popper, random: () => .5 })
  const pop = poppers.pop()
  poppers.step(3)
  check(['blast', bang], ['blast', pop.from])
})

test('a rocket scares animals at launch and again over the town, never while the fuse burns', () => {
  const seen = [], { reactions, check } = listeners((...cue) => seen.push(cue))
  const show = fireworks({ s: walk(), sound: reactions.firework })
  const shot = { x: 1, y: 2, z: 3, yaw: 0, angle: 1.4, seed: 7, at: 0, fuse: true }
  show.receive(shot)
  const { peak } = show.shells[0]
  show.step(fuseTime - .05)
  check()
  show.step(.1)
  check(['blast', shot])
  assert.deepEqual(seen, [], 'walkers wait for the burst')
  show.step(ascent)
  const [launch, burst] = check(['blast', shot], ['blast', peak])
  assert.ok(burst.radius > launch.radius)
  show.step(.5)
  assert.deepEqual(seen, [['firework', peak]])
  assert.ok(peak.y > shot.y + 60)
})

test('a snowball startles animals where it bursts, and footsteps leave them alone', () => {
  const seen = [], { reactions, check } = listeners((...cue) => seen.push(cue)), s = { ...walk(), season: 3, snowball: true }
  const snow = snowPlay(s, player, undefined, false, undefined, reactions.snow)
  snow.puff({ x: s.x, y: 2, z: s.z })
  assert.equal(snow.use(), 'throw')
  snow.step(.05)
  check()
  assert.deepEqual(seen, [])
  snow.step(.5)
  const hit = snow.bursts.at(-1)
  assert.ok(hit.z < s.z)
  check(['impact', hit])
  assert.deepEqual(seen, [['snow', hit]])
  assert.equal(hit.by, 'me')
})

test('a relayed snowball lets walkers distinguish a direct hit from a nearby impact, once', () => {
  const seen = [], { reactions } = listeners((...cue) => seen.push(cue))
  const snow = snowPlay({ ...walk(), season: 3 }, player, undefined, false, undefined, reactions.snow)
  const thrower = { slot: 0, x: 6, y: 2, z: 4, yaw: Math.PI, pitch: 0, crouch: 0 }
  const target = { ...thrower, slot: 1, z: 6 }
  snow.receive(thrower, 0)
  snow.step(.2, [thrower, target])
  const [hit] = snow.bursts
  assert.ok(hit.hit && hit.y > target.y + 1 && hit.outZ < 0)
  assert.deepEqual([hit.by, hit.target], [0, 1])
  snow.step(.5, [thrower, target])
  assert.deepEqual(seen, [['snow', hit]])
})

test('water from the pistol startles animals only when it splashes down', () => {
  const { reactions, check } = listeners(), s = { ...walk(), food: 'pistolet', mealAge: swallow.squirt }
  let splash
  const toys = toyPlay({ s, player, impact: reactions.squirt, random: () => .5,
    sound(kind, at) { if (kind === 'spatter') splash = at },
  })
  toys.step(.05)
  assert.ok(toys.drops.length)
  check()
  s.mealAge = Infinity
  toys.step(1)
  assert.ok(splash.z < s.z)
  check(['impact', splash])
})
