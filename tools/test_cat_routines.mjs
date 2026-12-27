import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Vector3 } from 'three'
import { cats, neighbourhoodCats } from '../src/cats.js'
import { readCats } from '../src/sharedCats.js'
import { pocket } from '../src/pocket.js'

const home = cats[0], flat = () => 0, dt = 1 / 30
function street(trust, open = () => true) {
  const scene = new Scene(), pets = neighbourhoodCats(scene, flat, null, () => .01)
  const s = { mode: 'walk', x: home.x, z: home.z + 15, season: 1, timeOfDay: 'daytime', weather: 'clear', yaw: 0, pitch: .2 }
  pets.explore({ open, trust: { get: name => name === home.name ? trust : 0 } })
  const run = (seconds, each) => {
    let before = pets.at(0)
    for (let i = 0; i < seconds / dt; i++) {
      pets.step(s, dt)
      const c = pets.roaming[0]
      assert.ok(Math.hypot(c.x - before.x, c.z - before.z) < .103)
      before = pets.at(0)
      each?.(c, i)
    }
    return pets.roaming[0]
  }
  return { s, run, pets, scene }
}

test('Ryzhik recognises a familiar walker across the yard and checks for obstacles before trotting over', () => {
  assert.ok(!street(0).run(4).away)
  assert.ok(!street(75, (x, z) => z < home.z + 7).run(4).away)
  const t = street(22), calls = []
  const c = t.run(4, () => calls.push(...t.pets.words.map(w => w.kind)))
  assert.ok(c.away && c.pace > 2 && c.tail > .95)
  assert.deepEqual(calls, ['trill'])
  t.s.swimming = true
  t.run(12)
  assert.ok(!c.away && !c.gift)
})

test('a trusted visitor gets a leafy sprig at their feet and a friend sees it too', () => {
  const { pets, s, run, scene } = street(48), guest = neighbourhoodCats(new Scene(), flat)
  let pickedUp = false, carried = false
  const c = run(13, (cat, i) => {
    if (!cat.sprig && cat.dip > .8) pickedUp = true
    if (cat.sprig && cat.pace > 2) carried = true
    if (i % 3 === 0) for (const packet of pets.news()) guest.hear(readCats(packet), s, i === 0)
    guest.step(s, dt, [], false)
  })
  assert.ok(pickedUp && carried && !c.sprig && guest.roaming[0].gift)
  assert.ok(Math.hypot(s.x - c.gift.x, s.z - c.gift.z) < 1)
  const draw = () => pets.draw(s, 13, new Vector3(s.x, 1.7, s.z), new Vector3(), 60, false, 1.6)
  draw()
  const gift = scene.getObjectByName('gift from Ryzhik')
  assert.ok(gift?.visible)
  run(62)
  draw()
  assert.ok(!c.gift && !gift.visible)
})

test('a fright interrupts a present without leaving it at the player’s feet', () => {
  const { pets, run } = street(60)
  const c = run(4)
  assert.ok(c.sprig)
  pets.disturb({ kind: 'blast', x: c.x, y: c.y, z: c.z + 1, radius: 8 })
  run(10)
  assert.ok(!c.sprig && !c.gift)
})

test('Ryzhik naps at his forecourt in dry weather and keeps walking in rain', () => {
  for (const weather of ['clear', 'rain']) {
    const pets = neighbourhoodCats(new Scene(), flat, undefined, () => .5)
    const s = { mode: 'walk', x: 0, z: 0, yaw: 0, weather, timeOfDay: 'daytime', season: 1 }
    for (let i = 0; i < 20 * 30; i++) pets.step(s, dt)
    const c = pets.roaming[0]
    if (weather === 'clear') {
      assert.ok(c.sleep > .9)
      assert.ok(Math.hypot(c.x - 1203.5, c.z - 77) < .01)
    } else assert.ok(!c.sleep && c.z < 76)
  }
})

test('after two hand feedings a cat waits at that spot at the same hour on future walks', () => {
  let saved = JSON.stringify({ catMeals: { Busya: { x: null, z: 1, count: 2, when: 'daytime' } } })
  const book = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, v) => { saved = v } })).catTrust
  const cat = home.name, trust = book()
  assert.equal(trust.meal('Busya'), undefined)
  const { pets, s, run } = street(0)
  pets.explore({ trust })
  s.z = home.z + 1.3
  s.pitch = .6
  for (let i = 1; i <= 2; i++) {
    assert.ok(pets.pet(s, flat, 'sosiski'))
    run(4.6)
    assert.equal(book().meal(cat).count, i)
  }
  const again = book()
  // Repeated visits to a new place shift the regular stop there.
  for (let i = 0; i < 2; i++) again.feed(cat, home.x, home.z + 6, 'evening')
  for (const when of ['daytime', 'evening', 'blocked']) {
    const t = street(0, () => when !== 'blocked')
    t.s.timeOfDay = when === 'blocked' ? 'evening' : when
    t.s.z = home.z + 28
    t.pets.explore({ trust: book() })
    const c = t.run(18)
    if (when === 'evening') {
      assert.ok(c.away && !c.sleep && c.pace === 0)
      assert.ok(Math.hypot(c.x - home.x, c.z - home.z - 6) < .03)
      t.s.z = c.z + 4
      t.run(6)
      assert.ok(c.away && Math.abs(t.s.z - c.z) < 1.7)
    } else assert.ok(!c.away)
  }
})

test('a neighbour can feed Ryzhik without giving a passing walker credit for the meal', () => {
  const { run, pets } = street(0)
  const dish = { for: 'Ryzhik', x: home.x + 3, z: home.z - 2 }
  const trust = { get: () => 0, set: assert.fail, feed: assert.fail }
  pets.explore({ dish, trust })
  let ate = false, finished = false
  run(12, c => {
    if (c.dip > .55) {
      assert.ok(Math.abs(Math.hypot(c.x - dish.x, c.z - dish.z) - .34) < .01)
      ate = true
    }
    if (ate && !c.away) finished = true
  })
  assert.ok(ate && dish.eaten && finished)
})

test('a wall, a scare, or a withdrawn helping stops the neighbour’s feeding visit', () => {
  for (const why of ['wall', 'scare', 'gone', 'guest']) {
    const { s, run, pets } = street(0, x => why !== 'wall' || x < home.x + 1)
    const dish = { for: 'Ryzhik', x: home.x + 3, z: home.z - 2 }
    pets.explore({ dish })
    if (why === 'guest') {
      for (let i = 0; i < 180; i++) pets.step(s, dt, [], false)
    } else {
      const c = run(.7)
      assert.equal(c.away, why !== 'wall')
      if (why === 'scare') pets.disturb({ kind: 'blast', x: c.x, y: c.y, z: c.z + 1, radius: 6 })
      if (why === 'gone') dish.gone = true
      run(8)
    }
    assert.ok(!dish.eaten)
  }
})

test('a guest records only completed encounters in their own diary without steering the host’s cat', () => {
  let saved
  const journal = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, v) => { saved = v } }), null)
  const { pets, s } = street(0)
  const bag = journal()
  pets.explore({ trust: bag.catTrust })
  s.z = home.z + 1.3
  s.pitch = .6
  const guest = seconds => {
    for (let i = 0; i < seconds / dt; i++) pets.step(s, dt, [], false)
  }
  assert.ok(pets.pet(s, flat, 'sosiski'))
  s.pitch = .1
  guest(1)
  assert.equal(bag.catTrust.meal(home.name), undefined)
  s.pitch = .6
  assert.ok(pets.pet(s, flat, 'sosiski'))
  guest(5)
  const record = journal().catTrust
  assert.equal(record.meal(home.name).count, 1)
  assert.equal(record.meal(home.name).when, 'daytime')
  assert.equal(record.get(home.name), 22)
  assert.equal(record.meal('Busya'), undefined)
  assert.ok(!pets.roaming[0].away)
})
