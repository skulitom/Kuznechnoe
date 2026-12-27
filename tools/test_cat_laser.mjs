import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { cats, visitors, neighbourhoodCats } from '../src/cats.js'
import { doze, sit, stalk, wash } from '../src/catNature.js'
import { hiders } from '../src/hiders.js'
import { laserLife } from '../src/catLaser.js'
import { readCats } from '../src/sharedCats.js'
import { dice } from '../src/synth.js'
import { walker } from '../src/walk.js'
import { roadIndex } from '../src/roads.js'
import { sampler } from '../src/paving.js'
import { readTown, readHeights } from './townData.mjs'

const home = cats[0], dt = 1 / 30, flat = () => 0
const spot = (x, z, grade = 1, who = 'me') => ({ x: home.x + x, y: 0, z: home.z + z, grade, age: 0, who })
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function yard({ terrain = flat, roads, ...land } = {}) {
  const s = { mode: 'walk', x: home.x + 3, z: home.z + 10, yaw: 0, pitch: 0, jump: 0,
    season: 1, timeOfDay: 'daytime', weather: 'clear' }
  const pets = neighbourhoodCats(new Scene(), terrain, roads, dice(4), dice(8))
  const dots = []
  pets.explore({ open: () => true, ...land, lasers: () => dots })
  const step = (others = [], lead = true) => {
    const before = pets.at(0)
    pets.step(s, dt, others, lead)
    assert.ok(distance(before, pets.at(0)) <= dt * 3.25, 'no jump between positions')
    for (const dot of dots) dot.age += dt
    return pets.roaming[0]
  }
  return { s, pets, dots, step }
}

test('a spot in the real forecourt brings the cat within petting distance without awarding a stroke', () => {
  const data = readTown(), terrain = sampler(readHeights())
  const { pets, dots, step, s } = yard({ terrain, roads: roadIndex(data.roads) })
  s.z = home.z + 2.5
  const player = walker(data, s, true, terrain, terrain)
  const open = (x, z) => !player.start(x, z, 0).error
  pets.explore({ level: player.surface, open })
  const dot = spot(2, 2)
  dot.y = player.surface(dot.x, dot.z)
  dots.push(dot)
  let wiggle = 0, dip = 0
  for (let i = 0; i < 90; i++) {
    const c = step()
    wiggle = Math.max(wiggle, c.wiggle)
    dip = Math.max(dip, c.dip)
    assert.ok(open(c.x, c.z))
    assert.ok(Math.abs(c.y - player.surface(c.x, c.z)) < .25)
  }
  const cat = pets.roaming[0]
  assert.ok(wiggle > .5 && dip > .5 && distance(dot, cat) < .3)
  s.yaw = Math.atan2(s.x - cat.x, s.z - cat.z)
  assert.ok(pets.action(s, player.surface) === cat)
  assert.equal(pets.petting, false)
  assert.ok(pets.pet(s, player.surface))
  assert.equal(step().act, sit)
  assert.equal(pets.petting, true)
})

test('one dot gives one chase, then three or eight seconds to catch up before the cat walks home', () => {
  for (const grade of [1, 2]) {
    const { step, dots } = yard()
    const dot = spot(0, 1, grade)
    dots.push(dot)
    assert.equal(step().act, stalk)
    let waiting = 0, back = false
    while (dot.age < laserLife(grade)) {
      const c = step()
      if (c.away && c.act === sit && c.mood === 1) waiting += dt
      if (!c.away) back = true
      if (back) assert.notEqual(c.act, stalk)
    }
    assert.ok(back)
    assert.ok(Math.abs(waiting - (grade === 1 ? 3 : 8)) < 2 * dt, String(waiting))
  }
})

test('another spot leads the same cat round a wall and it retraces the safe route', () => {
  const open = (x, z) => !(x > home.x + 1 && x < home.x + 4 && z > home.z + .5 && z < home.z + 3.25)
  const { step, dots } = yard({ open })
  dots.push(spot(0, 4))
  let there = false, back = false
  for (let i = 0; i < 600; i++) {
    if (i === 90) dots[0] = spot(5, 4)
    const c = step()
    assert.ok(open(c.x, c.z))
    if (i >= 90 && distance(c, dots[0]) < .3) there = true
    if (there && !c.away) { back = true; break }
  }
  assert.ok(back)
})

test('the cat turns back if the light goes out or a route closes during play', () => {
  for (const obstacle of [true, false]) {
    let closed = false
    const open = (x, z) => !closed || z < home.z + 3
    const { dots, step } = yard({ open })
    dots.push(spot(0, 5))
    let c
    for (let i = 0; i < 40; i++) c = step()
    assert.equal(c.act, stalk)
    assert.ok(c.z > home.z + .5 && c.z < home.z + 3)
    if (obstacle) closed = true
    else dots.length = 0
    for (let i = 0; i < 165 && c.away; i++) {
      c = step()
      assert.ok(open(c.x, c.z))
    }
    assert.ok(!c.away && distance(c, home) < .01)
  }
})

test('unreachable, expired, missing-owner and malformed marks leave the cat alone', () => {
  const { step, dots, s } = yard()
  for (const extra of [{ grade: 0 }, { grade: 3 }, { grade: '1' }, { who: 2 }, { age: 8 }, { age: -1 }, { x: NaN },
    { y: .46 }, { z: Infinity }, { z: home.z + 6.1 }, { z: home.z - 5 }]) {
    dots[0] = { ...spot(0, 3), ...extra }
    assert.ok(!step().away)
  }
  s.weather = 'thunderstorm'
  dots[0] = spot(0, 3)
  assert.ok(!step().away)
  s.weather = 'clear'
  dots[0] = spot(0, 8, 2)
  assert.equal(step().act, stalk)
})

test('no play through unsafe ground or while asleep, washing, startled or being stroked', () => {
  const crosses = (x, z) => z > home.z + 1 && z < home.z + 2
  for (const unsafe of [{ open: (x, z) => !crosses(x, z) }, { level: (x, z) => crosses(x, z) ? 1 : 0 },
    { iced: crosses }, { thawed: crosses }, { places: { low: crosses } }]) {
    const { dots, step } = yard(unsafe)
    dots.push(spot(0, 3))
    assert.ok(!step().away)
  }
  for (const act of [doze, wash]) {
    const { dots, step } = yard()
    step().become(act)
    dots.push(spot(0, 2))
    assert.equal(step().act, act)
  }
  const { dots, step, pets } = yard()
  dots.push(spot(0, 2))
  assert.ok(!step([{ slot: 2, x: home.x + 1, z: home.z, pet: 0 }]).away)
  const startled = yard()
  startled.pets.disturb({ kind: 'blast', x: home.x + 2, y: 0, z: home.z, radius: 8 })
  startled.dots.push(spot(0, 3))
  assert.notEqual(startled.step().act, stalk)
  assert.equal(pets.stroked, null)
})

test('only the leader sends a cat after a guest’s mark, through the ordinary cat poses', () => {
  const host = yard(), guest = yard()
  host.s.z += 20
  host.dots.push(spot(0, 4, 1, 2))
  guest.dots.push(spot(0, 4))
  assert.equal(guest.step([], false).act, sit)
  const friend = { ...guest.s, slot: 2 }
  for (let i = 0; i < 120; i++) {
    const c = host.step([friend])
    if (!i) assert.equal(c.act, stalk)
    if (i % 3 === 0) for (const msg of host.pets.news()) guest.pets.hear(readCats(msg), guest.s)
    guest.step([], false)
  }
  assert.ok(distance(host.pets.at(0), guest.pets.at(0)) < .3)
  assert.ok(distance(host.pets.at(0), host.dots[0]) < .3)
})

test('the indoor cat and missing cats never chase even a dot right beside them', () => {
  const { s, dots, step, pets } = yard()
  const first = cats.length + visitors.length // Nyusha follows the street cats and visitors on the wire.
  for (let i = first; i <= first + hiders.length; i++) {
    const place = pets.at(i)
    s.x = place.x + 3
    s.z = place.z
    dots[0] = { ...spot(0, 0, 2), x: place.x + 1, z: place.z, y: place.y - .36 }
    for (let j = 0; j < 10; j++) step()
    assert.deepEqual(pets.at(i), place)
  }
})
