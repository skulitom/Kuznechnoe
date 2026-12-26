import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { mapperId } from '../src/mapperPlan.js'
import { sampler } from '../src/paving.js'
import { places } from '../src/places.js'
import { pocket } from '../src/pocket.js'
import { returnLanding, returnObstacle, returnStop } from '../src/returnVisit.js'
import { stairEntry, stairPoint } from '../src/stairPlan.js'
import { walker } from '../src/walk.js'
import { bedside } from '../src/flatSeats.js'
import { readTown, readHeights } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const town = readTown(), ground = sampler(readHeights())
const stops = ['power', 'marsh-bridge', 'quarry']
function visit(saved = {}) {
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(saved), setItem() {} }), null)
  const s = { x: 1203.3, z: 88, yaw: 0, pitch: 0, mode: 'walk', season: 1, weather: 'clear' }
  const player = walker(town, s, true, ground)
  return { s, bag, player }
}

test('only personal visits and a map in this bag enable the three story returns', () => {
  const { bag } = visit()
  bag.visit('power')
  assert.equal(returnStop('power', bag), undefined)
  bag.buyFood(mapperId)
  assert.equal(returnStop('power', bag)?.id, 'power')
  assert.equal(returnStop('quarry', bag), undefined)
  for (const p of places) {
    bag.visit(p.id)
    assert.equal(!!returnStop(p.id, bag), stops.includes(p.id), p.id)
  }
  assert.equal(returnStop({ id: 'power', walk: [1, 1] }, bag), undefined)
  play('explore')
  assert.equal(returnStop('power', bag), undefined)
})

test('a fresh visit to the save reuses dry outdoor approaches and avoids occupied positions', () => {
  const { bag, player } = visit({ food: { [mapperId]: 1 }, visited: stops })
  bag.nextDay({ gear: false, limit: 0 })
  for (const id of stops) {
    const [x, z] = returnStop(id, bag).walk
    const at = returnLanding(id, bag, player, [])
    assert.ok(at && Math.hypot(x - at.x, z - at.z) <= 2, id)
    assert.ok(!player.waterAt(at.x, at.z) && Number.isFinite(at.yaw) && Number.isFinite(at.pitch))
    const next = returnLanding(id, bag, player, [at])
    assert.ok(next && Math.hypot(at.x - next.x, at.z - next.z) >= .99, id)
  }
  assert.equal(returnLanding('quarry', bag, { start: () => ({ error: 'blocked' }) }, []), undefined)
})

test('a personal shortcut lasts through morning and requires a map in this bag', () => {
  const { bag } = visit({ food: { [mapperId]: 1 } })
  bag.stitch('tea')
  bag.stitch('show')
  assert.equal(returnStop('home', bag), undefined)
  bag.stitch('sew')
  bag.nextDay({ gear: true, limit: 0 })
  assert.equal(returnStop('home', bag)?.id, 'home')
  const { bag: restored } = visit(bag.state())
  assert.equal(returnStop('home', restored)?.id, 'home')
  assert.equal(returnStop('power', restored), undefined)
  restored.eatFood(mapperId)
  assert.equal(returnStop('home', restored), undefined)
  play('explore')
  assert.equal(returnStop('home', bag), undefined)
})

test('returning home faces the front door and leaves room for four walkers outside', () => {
  const { bag, player } = visit({ food: { [mapperId]: 1 }, kerchief: { met: true, inside: true } })
  const [x, z] = stairPoint(stairEntry.x, stairEntry.w)
  const others = []
  for (let i = 0; i < 4; i++) {
    const at = returnLanding('home', bag, player, others)
    assert.ok(at && !at.stairStep && !player.waterAt(at.x, at.z))
    assert.ok(others.every(p => Math.hypot(p.x - at.x, p.z - at.z) >= .99))
    const dx = at.x - x, dz = at.z - z
    assert.ok(Math.hypot(dx, dz) < 7)
    assert.ok((dx * Math.sin(at.yaw) + dz * Math.cos(at.yaw)) / Math.hypot(dx, dz) > .95)
    others.push(at)
  }
})

test('opening the map does not turn indoor, injured, busy or airborne walkers into safe arrivals', () => {
  const { s, player } = visit()
  assert.equal(returnObstacle(s, player, 100), undefined)
  assert.equal(returnObstacle({ ...s, food: mapperId }, player, 100), undefined)
  assert.ok(returnObstacle(s, player, 99))
  assert.ok(returnObstacle(s, player, 100, true))
  for (const change of [bedside, { stuck: 'bog' }, { stuck: 'snow' }, { swimming: true }, { wading: true }, { seat: {} },
    { seat: { cycle: { speed: 0 } } }, { seatMotion: {} }, { ride: {} }, { jump: .5 }, { limp: 1 }, { smart: .2 },
    { arms: .9 }, { food: 'kryuk' }, { hold: 'log' },
    { onShoulders: true }, { tied: {} }, { offer: 'belay' }, { fling: 0 }]) {
    assert.ok(returnObstacle({ ...s, ...change }, player, 100), JSON.stringify(change))
  }
  for (const key of ['reeling', 'climbing', 'onRoof', 'sliding'])
    assert.ok(returnObstacle(s, { [key]: true }, 100), key)
})
