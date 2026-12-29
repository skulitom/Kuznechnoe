// The old games on the computer in the study: each can be finished, nothing in
// them gets stuck, and a friend in the room sees which one is running.
import assert from 'node:assert/strict'
import test from 'node:test'
import { pilot, pilots } from '../src/friendScreen.js'
import { longRoad, roofTops } from '../src/gameRoads.js'
import { cast, rooms } from '../src/gameRooms.js'
import { across, down, route, squads } from '../src/gameSquads.js'
import { toggleLanguage } from '../src/language.js'
import { controls, games } from '../src/oldGames.js'
import { atComputer, oldNames, readScreen, screens } from '../src/screenPlan.js'
import { position, readPosition } from '../src/walkParty.js'

const { abs, atan2, cos, floor, hypot, max, min, sin } = Math
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const turned = (a, b) => atan2(sin(b - a), cos(b - a))

// The way through the rooms, cell by cell, round the walls and whatever stands in them.
function path(game, to) {
  const { rows, me, things } = game, key = (x, y) => y * 100 + x, start = [floor(me.x), floor(me.y)], from = new Map([[key(...start), null]]), queue = [start], end = [floor(to.x), floor(to.y)]
  const shut = (x, y) => !'.+'.includes(rows[y]?.[x] ?? '#') || things.some(t => t !== to && t !== game.held && ['crate', 'barrel', 'tank'].includes(t.kind) && floor(t.x) === x && floor(t.y) === y)
  while (queue.length) {
    const [x, y] = queue.shift()
    if (x === end[0] && y === end[1]) {
      const way = []
      for (let c = [x, y]; c; c = from.get(key(...c))) way.unshift(c)
      return way
    }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!from.has(key(x + a, y + b)) && !shut(x + a, y + b)) {
      from.set(key(x + a, y + b), [x, y])
      queue.push([x + a, y + b])
    }
  }
}
const facing = (me, to) => turned(me.a, atan2(to.y - me.y, to.x - me.x))
function walkTo(game, to) {
  const way = path(game, to), next = way?.[1] ? { x: way[1][0] + 0.5, y: way[1][1] + 0.5 } : to, off = facing(game.me, next)
  return { x: max(-1, min(1, off * 4)), y: abs(off) < 0.4 ? 1 : 0 }
}

test('every crate, hopper and gate can be reached, and both walks can be finished', () => {
  for (const kind of ['lab', 'town']) for (const seed of [3, 77, 901]) {
    const game = rooms(kind, dice(seed)), gateY = game.rows.findIndex(r => /[LG]$/.test(r)), gate = { x: game.rows[0].length - 1.5, y: gateY + 0.5 }
    for (const t of [...game.things.filter(t => t.kind !== 'tank'), gate]) assert.ok(path(game, t), `${kind} ${t.kind ?? 'gate'} ${t.x}, ${t.y}`)
    assert.ok(game.need > 3)
    game.me.health = 1e4 // The way is what is tried here, not the skill.
    let time = 0
    while (game.state === 'play' && time < 420) {
      const { me, things } = game, near = kind => things.filter(t => t.kind === kind).sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y))
      let input
      const battery = near('battery')[0], crate = near('crate').find(c => c.battery), hopper = near('hopper')[0]
      if (kind === 'lab') {
        const to = battery ?? crate
        input = !to ? walkTo(game, gate) : to === crate && hypot(to.x - me.x, to.y - me.y) < 1.05 ? { x: max(-1, min(1, facing(me, to) * 4)), act: abs(facing(me, to)) < 0.2 } : walkTo(game, to)
      } else if (!hopper) input = walkTo(game, gate)
      else if (!game.held) {
        const barrel = near('barrel').find(b => path(game, b)), away = hypot(barrel.x - me.x, barrel.y - me.y)
        input = away < 1.6 ? { x: max(-1, min(1, facing(me, barrel) * 4)), second: abs(facing(me, barrel)) < 0.12 && floor(time * 60) % 20 === 0 } : walkTo(game, barrel)
      } else {
        const d = hypot(hopper.x - me.x, hopper.y - me.y), open = cast(game.rows, me.x, me.y, (hopper.x - me.x) / d, (hopper.y - me.y) / d).away > d
        input = d < 3.5 && open || d < 1.2 ? { x: max(-1, min(1, facing(me, hopper) * 4)), act: abs(facing(me, hopper)) < 0.06 } : walkTo(game, hopper)
      }
      game.step(1 / 60, input)
      time += 1 / 60
      assert.ok('.+'.includes(game.rows[floor(me.y)][floor(me.x)]), 'never inside a wall')
    }
    assert.equal(game.state, 'won', `${kind} ${seed}: ${game.status()} after ${time | 0} s at ${game.me.x.toFixed(1)}, ${game.me.y.toFixed(1)}`)
  }
})

test('dropping or firing a barrel against the first wall leaves room to back out', () => {
  for (const action of ['act', 'second']) for (const turn of [10, 12, 14]) {
    const game = rooms('town', dice(5)), { me } = game
    const step = (input, frames = 1) => {
      for (let i = 0; i < frames; i++) game.step(1 / 60, input)
    }
    step({ x: -1 }, turn)
    step({ second: true })
    const barrel = game.held
    assert.ok(barrel)
    step({ y: 1 }, 190)
    step({}, 45)
    step({ [action]: true })
    step({}, 60)
    assert.ok(!game.held && !barrel.fly)
    assert.ok(hypot(me.x - barrel.x, me.y - barrel.y) >= .5, 'the player has space')
    for (const u of [-.2, .2]) for (const v of [-.2, .2])
      assert.ok('.+'.includes(game.rows[floor(barrel.y + v)][floor(barrel.x + u)]), 'the barrel clears the wall')
    const x = me.x, y = me.y
    step({ y: -1 }, 60)
    assert.ok(hypot(me.x - x, me.y - y) > 1, 'back out without picking up the barrel again')
  }
})

test('the held barrel follows a tight turn around the first corner', () => {
  const game = rooms('town', dice(5)), { me } = game
  me.a = 0
  game.step(1 / 60, { second: true })
  const barrel = game.held
  for (let i = 0; i < 112; i++) {
    game.step(1 / 60, { x: i < 30 ? .936 : 0, y: 1 })
    assert.equal(game.held, barrel)
    if (i >= 30) assert.ok(hypot(me.x - barrel.x, me.y - barrel.y) < 1.2)
  }
  assert.ok(me.y > 5 && barrel.y > 5)
})

test('a barrel rolls clear of the gate, and stays on the tool if a corner is packed solid', () => {
  const game = rooms('town', dice(5)), { me, things } = game
  const gate = game.rows.findIndex(r => r.endsWith('G')), x = game.rows[gate].length - 2
  const shot = { kind: 'barrel', x: x - .5, y: gate + .5, fly: { x: 11, y: 0 } }
  things.push(shot)
  for (let i = 0; i < 60; i++) game.step(1 / 60)
  assert.ok(!shot.fly && (floor(shot.x) !== x || floor(shot.y) !== gate))

  me.a = 0
  game.step(1 / 60, { second: true })
  const barrel = game.held
  assert.ok(barrel)
  Object.assign(me, { x: 1.27, y: 1.23, a: 3.77 })
  Object.assign(barrel, { x: me.x, y: me.y })
  for (const [x, y] of [[1.87, 1.97], [1.29, 2.13], [2.25, 1.29], [1.75, 1.47]])
    things.push({ kind: 'barrel', x, y })
  game.step(1 / 60, { act: true })
  assert.equal(game.held, barrel)
  assert.ok(!barrel.fly)
})

test('a player who is not careful loses the underground walk', () => {
  const game = rooms('lab', dice(5))
  game.me.health = 12
  game.things.push({ kind: 'hopper', x: game.me.x + 1, y: game.me.y, wait: 0, jump: 0 })
  for (let i = 0; i < 300; i++) game.step(1 / 60)
  assert.equal(game.state, 'lost')
})

test('the traffic keeps to the streets, and an errand is paid when it is done in time', () => {
  for (const seed of [5, 88]) {
    const town = roofTops(dice(seed))
    for (let i = 0; i < 60 * 60; i++) town.step(1 / 60)
    assert.equal(town.cars.filter(c => town.inside(c.x, c.y, 3)).length, 0)
    assert.ok(town.cars.filter(c => c.goes && c.v > 5).length > 10, 'most of them move')
    for (const p of town.phones) assert.ok(!town.inside(p.x, p.y, 2.5))
  }
  const town = roofTops(dice(5)), { me } = town
  town.step(1 / 60, { act: true })
  assert.ok(me.car, 'a car stands within reach of the start')
  town.step(1 / 60, { act: true })
  assert.ok(!me.car && !town.inside(me.x, me.y, 2.5))
  for (let i = 0; i < 5; i++) {
    Object.assign(me, { x: town.phones[i].x, y: town.phones[i].y })
    town.step(1 / 60)
    const { errand } = town
    assert.ok(errand.left > 40 && !town.inside(errand.x, errand.y, 6))
    if (!i) {
      // Too late: the same phone rings again.
      Object.assign(me, { x: 260, y: 300 })
      for (let n = 0; n < 60 * 49; n++) town.step(1 / 60)
      assert.deepEqual([town.errand, town.done], [null, 0])
      Object.assign(me, { x: town.phones[0].x, y: town.phones[0].y })
      town.step(1 / 60)
    }
    Object.assign(me, { x: town.errand.x, y: town.errand.y })
    town.step(1 / 60)
    assert.equal(town.done, i + 1)
  }
  assert.ok(town.state === 'won' && town.score >= 1000)
})

test('traffic turns along the outer street without jumping a block back into town', () => {
  for (const [x, y, a] of [[8, 94, 2], [592, 506, 0], [506, 8, -1], [94, 592, 1]]) {
    const town = roofTops(dice(5)), [car] = town.cars
    town.cars.length = 1
    Object.assign(car, { x, y, a: a * Math.PI / 2, v: 38 })
    let corner = false
    for (let i = 0; i < 240; i++) {
      const { x, y } = car
      town.step(1 / 60)
      assert.ok(hypot(car.x - x, car.y - y) < 1, `jump from ${x}, ${y} to ${car.x}, ${car.y}`)
      assert.ok(!town.inside(car.x, car.y, 6))
      if (min(car.x, 600 - car.x) < 7 && min(car.y, 600 - car.y) < 7) corner = true
    }
    assert.ok(corner && hypot(car.x - x, car.y - y) > 80)
  }
})

test('a car squeezed against a wall or driven into a corner comes out again', () => {
  // Two cars alone in the town: the one that is driven, and one parked beside it.
  const alone = () => {
    const town = roofTops(dice(5)), { cars, me } = town
    cars.splice(0, cars.length - 2)
    const [other, own] = cars
    town.step(1 / 30, { act: true })
    assert.equal(me.car, own)
    Object.assign(other, { x: 300, y: 300, goes: false })
    return { town, me, own, other }
  }
  // The parked car has a house behind it, so the driven one gives way, but not into the edge of the town.
  for (let turn = 0; turn < 8; turn++) {
    const { town, me, own, other } = alone(), a = turn * Math.PI / 4
    Object.assign(own, { x: 89, y: 593, a, v: 0 })
    Object.assign(other, { x: 86, y: 586.1 })
    let most = 0
    for (let i = 0; i < 30 * 6; i++) {
      town.step(1 / 30, { y: floor(i / 45) % 2 ? -1 : 1 })
      assert.ok(!town.inside(own.x, own.y, 6), `${turn}: in a wall at ${own.x.toFixed(1)}, ${own.y.toFixed(1)}`)
      most = max(most, hypot(me.x - 89, me.y - 593))
    }
    assert.ok(most > 5, `${turn}: moved ${most.toFixed(1)}`)
  }
  // Neither does it matter where the car stood that somebody gets into.
  for (const [x, y] of [[206, 1], [306, 598], [2, 306], [594.9, 294]]) {
    const town = roofTops(dice(5)), { cars, me } = town
    cars.splice(0, cars.length - 1)
    Object.assign(cars[0], { x, y, a: atan2(300 - y, 300 - x), v: 0 })
    Object.assign(me, { x: max(8, min(592, x)), y: max(8, min(592, y)) })
    town.step(1 / 30, { act: true })
    for (let i = 0; i < 60; i++) town.step(1 / 30, { y: 1 })
    assert.ok(me.car && hypot(me.x - x, me.y - y) > 20, `the car from ${x}, ${y} stands still`)
  }
  // The driver on a friend's screen notices that it gets nowhere, though the wheels spin.
  for (const [x, y] of [[6.2, 6.2], [593.8, 6.2], [6.2, 593.8], [593.8, 593.8]]) for (let from = 0; from < 17; from++) {
    const { town, me, own } = alone(), steer = pilots.gta2(town)
    Object.assign(own, { x, y, a: atan2(y - 300, x - 300), v: 14 })
    Object.assign(me, { x, y })
    let time = 0
    for (; time < 30 && hypot(me.x - x, me.y - y) < 40; time += 1 / 30) town.step(1 / 30, steer(from + time))
    assert.ok(time < 7, `${x}, ${y}, ${from}: away after ${time.toFixed(1)} s`)
  }
})

test('the long road can be ridden before sunset, but not by standing still', () => {
  for (const seed of [3, 77, 901]) {
    const road = longRoad(dice(seed)), steer = pilots.andreas(road)
    for (let i = 0; i < 60 * 140 && road.state === 'play'; i++) road.step(1 / 60, steer(i / 60))
    assert.equal(road.state, 'won')
    assert.ok(road.score < 115, String(road.score))
  }
  const road = longRoad(dice(1))
  for (let i = 0; i < 60 * 131; i++) road.step(1 / 60)
  assert.equal(road.state, 'lost')
  assert.deepEqual([...new Set(longRoad(dice(1)).road.map(r => r.land))], ['city', 'wood', 'desert', 'shore'])
})

test('a thin corner of a ruin blocks fire in both directions until the squad moves clear', () => {
  const field = squads(dice(5)), blue = field.all[0], red = field.all[4]
  field.all.splice(0, field.all.length, blue, red)
  Object.assign(blue, { x: 3.5, y: 2.6 })
  Object.assign(red, { x: 2.5, y: 3.35 })
  field.step(1 / 60)
  assert.ok(!blue.at && !red.at)
  assert.equal(blue.health, 100)
  assert.equal(red.health, 100)
  red.y = 3.45
  field.step(1 / 60)
  assert.equal(blue.at, red)
  assert.equal(red.at, blue)
  assert.ok(blue.health < 100 && red.health < 100)
})

test('somebody who gives an order every other second wins the battle, and nobody walks through a ruin', () => {
  const base = { x: 1.2, y: 8.6 }, d = (a, b) => hypot(a.x - b.x, a.y - b.y)
  for (const seed of [3, 77, 901]) {
    const field = squads(dice(seed))
    let time = 0, next = 0, turn = 0
    while (field.state === 'play' && time < 900) {
      if (time > next) {
        next = time + 1.7
        const s = field.all[turn++ % 4], own = field.all.filter(o => !o.side && o !== s && !o.away)
        if (!s.away && s.health < 35) field.order(s, base)
        else if (!s.away && !s.way.length && (d(s, base) > 2.4 || s.health > 85)) {
          const to = field.beacons.filter(b => (b.side || b.hold < 1) && !own.some(o => d(o.way.at(-1) ?? o, b) < 1.4)).sort((a, b) => d(a, s) - d(b, s))[0]
          if (to && d(to, s) > 1.1) field.order(s, to)
        }
      }
      field.step(1 / 30)
      time += 1 / 30
      for (const s of field.all) for (const p of s.way) assert.ok(route(s, p).length || d(s, p) < 1.5)
    }
    assert.ok(field.state === 'won' && time > 120, `${field.state} after ${time | 0} s`)
  }
  const idle = squads(dice(3))
  for (let i = 0; i < 30 * 600; i++) idle.step(1 / 30)
  assert.equal(idle.state, 'lost')
  const field = squads(dice(3))
  field.press(field.all[2].x * 20, field.all[2].y * 20)
  assert.equal(field.chosen, field.all[2])
  field.press(4.5 * 20, 6.5 * 20)
  assert.deepEqual([field.all[2].way.at(-1).x, field.all[2].way.at(-1).y], [4.5, 6.5])
  assert.deepEqual(route({ x: 0.5, y: 0.5 }, { x: 2.5, y: 1.5 }), [], 'not into a wall')
  assert.ok(route({ x: 0.5, y: 0.5 }, { x: across - 0.5, y: down - 0.5 }).length > 12)
})

test('keys, a finger and the buttons reach the game once each', () => {
  const input = controls()
  assert.ok(input.press('KeyW') && input.press('ArrowRight') && input.press('Space') && input.press('KeyE') && input.press('Digit3') && !input.press('Escape'))
  assert.deepEqual(input.read(), { x: 1, y: 1, act: true, second: true, choose: 2 })
  assert.deepEqual(input.read(), { x: 1, y: 1, act: false, second: false, choose: undefined })
  input.release('KeyW')
  input.stick.x = -0.5
  assert.deepEqual([input.read().x, input.read().y], [0.5, 0])
  for (const code of ['Space', 'KeyE', 'Digit4']) input.press(code)
  input.clear()
  assert.deepEqual(input.read(), { x: 0, y: 0, act: false, second: false, choose: undefined })
})

test('a second finger can press an action without stealing the stick, and only completed taps act', () => {
  const input = controls(), held = new Set()
  const canvas = { setPointerCapture: id => held.add(id), hasPointerCapture: id => held.has(id) }
  const finger = (pointerId, clientX, type, timeStamp = 0) => ({ currentTarget: canvas, pointerId, clientX, clientY: 10, type, timeStamp })
  input.touch(finger(0, 10))
  input.slide(finger(0, 28))
  input.touch(finger(1, 220))
  input.slide(finger(1, 170))
  input.lift(finger(1, 220, 'pointerup', 50))
  input.second()
  assert.deepEqual(input.read(), { x: 0.4, y: 0, act: false, second: true, choose: undefined })
  input.lift(finger(0, 10, 'pointerup', 100))
  assert.equal(input.read().act, false, 'returning to the start of a slide is not a tap')
  for (const type of ['pointercancel', 'lostpointercapture', 'pointerup']) {
    input.touch(finger(2, 50))
    input.lift(finger(2, 50, type, 40))
    assert.equal(input.read().act, type === 'pointerup')
    assert.equal(input.read().act, false)
  }
  input.touch(finger(3, 40))
  input.lift(finger(3, 100, 'pointerup', 80))
  assert.equal(input.read().act, false, 'moved between samples')
  input.touch(finger(4, 40))
  input.slide(finger(4, 85))
  held.clear()
  assert.equal(input.read().x, 0)
  input.touch(finger(5, 40))
  input.clear()
  input.slide(finger(5, 85))
  input.lift(finger(5, 40, 'pointerup', 70))
  assert.deepEqual(input.read(), { x: 0, y: 0, act: false, second: false, choose: undefined })
})

test('a game speaks the language of the page, which can change after its module has run', t => {
  const before = games()
  toggleLanguage()
  t.after(toggleLanguage)
  for (const id of oldNames) for (const words of ['act', 'help']) assert.notEqual(games()[id][words], before[id][words])
})

test('a friend in the room sees which game is on, and an old number is refused', () => {
  assert.deepEqual(Object.keys(games()), oldNames)
  assert.deepEqual(Object.keys(pilots), oldNames)
  const player = { surface: () => 31, onRoof: false, climbing: false }, s = { x: 1212, z: 94, yaw: 0, pitch: 0, crouch: 0, jump: 0, fling: Infinity, immersion: 0 }
  for (let n = 1; n <= screens.length; n++) assert.equal(readPosition(JSON.stringify(position({ ...s, pc: n }, player)))?.pc, n)
  assert.ok(!('pc' in position({ ...s, pc: 0 }, player)))
  for (const n of [0, -1, 1.5, '1', null, screens.length + 1]) assert.equal(readScreen(n), undefined)
  const friend = { x: 1213, y: 31, z: 95, pc: 2 }
  assert.equal(atComputer(s, 31, [{ ...friend, pc: undefined }, friend]), friend)
  assert.equal(atComputer(s, 34, [friend]), undefined, 'not the flat above')
  assert.equal(atComputer(s, 31, [{ ...friend, x: 1220 }]), undefined)
})

test('what plays on the friend\'s screen goes on by itself and starts again at the end', t => {
  // The games made for that screen take their chances from Math.random. Here it is
  // a fixed row of numbers, so that a failure comes back on the next run.
  const chance = t.mock.method(Math, 'random')
  for (const id of oldNames) for (let seed = 1; seed <= 12; seed++) {
    chance.mock.mockImplementation(dice(seed * 7919))
    const shown = pilot(id, games()[id].make), where = ({ game: g }) => JSON.stringify(g.me ? [g.me.x, g.me.y, g.me.at, g.me.a] : g.all.map(s => [s.x, s.y]))
    let before, still = 0, longest = 0
    for (let i = 0; i < 700; i++) {
      shown.step(0.15)
      const now = where(shown), { me, inside } = shown.game
      still = now === before ? still + 0.15 : 0
      longest = max(longest, still)
      before = now
      if (me?.car) assert.ok(!inside(me.x, me.y, 6), `${id} ${seed}: in a wall at ${me.x.toFixed(1)}, ${me.y.toFixed(1)}`)
    }
    assert.equal(shown.game.state, 'play', `${id} ${seed}`)
    assert.ok(longest < 2.5, `${id} ${seed} stood still for ${longest.toFixed(1)} s`)
  }
})
