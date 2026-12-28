import assert from 'node:assert/strict'
import test from 'node:test'
import { binAhead, openings } from '../src/bins.js'
import { binKey } from '../src/claimPlan.js'
import { flatDepth, flatStep, studySleepers } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { grandmaPlay } from '../src/grandmaPlay.js'
import { newOpenings } from '../src/litterPlan.js'
import { copyCall } from '../src/mailNotice.js'
import { pocket } from '../src/pocket.js'
import { shiftTarget } from '../src/shiftReader.js'
import { apartmentDoor, stairBay, stairDoor, stairPoint } from '../src/stairPlan.js'
import { spot } from '../src/teaPlan.js'
import { eyeHeight } from '../src/walk.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { floor, town, trees, visitor } from './land.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const bins = openings(floor, town.roads, newOpenings(town))
const stairs = (u, w) => {
  const [x, z] = stairPoint(u, w)
  return { x, z }
}
const landing = stairs(.72, -flatDepth), lobby = stairs(.72, -1.47)
const flights = [landing, lobby, stairs(-.72, -1.47), stairs(-.72, -flatDepth), landing, lobby]
const porch = stairs(.72, 3.54)
const by = (x, z) => bins.find(b => Math.hypot(x - b.x, z - b.z) < .1)
const home = by(1206.34, 87.44), north = by(1192.04, 64.25)
const row = [by(1185.41, 114.23), by(1188.31, 115.34)]
const end = [1185.89, 112.987], tv = [1190, 113.816]
const corner = [[1195.63, 86.45], [1195.14, 87.5], [1195.9, 90.4]]
// The nearest bin, the gap beside the car, a turn round the car and the wide way.
const routes = [
  [[1204, 76], [1193.97, 72.1], [1193.97, 67.5], [1191.45, 67.4], [1191.412, 65.319]],
  [[1195.5, 86.07], ...corner, [1192, 107], [1186.62, 111.7], end],
  [[1201.98, 81], [1196, 81], [1196, 85.58], ...corner, [1192, 107], [1186.62, 111.7], end],
  [[1201.98, 81.3], [1179.6, 81.3], [1179.6, 94], [1187, 98], [1186.62, 111.7], end],
]

for (const [slot, { exit }] of studySleepers.entries()) {
  test(`wake place ${slot + 1} to a different lid and back, walking both ways`, () => {
    const start = spot(exit), { s, player } = visitor(start.x, start.z, 0, {
      shoes: 'street', watch: { day: 1 },
      round(x, z, visit) {
        trees.each(x, z, .9, (a, b, tall) => visit(a, b, trunkRadius(tall)))
      },
    })
    s.stairStep = flatStep
    s.timeOfDay = 'morning'
    s.tea = { placemat: true, boil: null }
    s.routine = { stirring: true }
    const bag = pocket(undefined, () => ({ getItem: () => null, setItem() {} }), null)
    const answer = copyCall(), heard = []
    const eye = () => player.surface(s.x, s.z) + eyeHeight(s)
    const grandma = grandmaPlay({ s, bag, eye, sound() {} })
    let leaving = true
    const walk = ({ x, z }) => {
      for (let i = 0; Math.hypot(s.x - x, s.z - z) > .06; i++) {
        assert.ok(i < 500, `Stopped at ${s.x}, ${s.z} on the way to ${x}, ${z}`)
        s.yaw = Math.atan2(s.x - x, s.z - z)
        player.step(.02, 0, -1, false)
        assert.ok(!s.jump && !s.stuck && !s.swimming && !player.climbing)
        if (leaving) {
          grandma.step(.02)
          assert.ok(Math.hypot(s.grandma.x - s.x, s.grandma.z - s.z) > 2)
          assert.equal(s.grandma.act, 'spoon')
        }
        const sound = answer(s, bins, eye)
        if (sound) {
          assert.ok(Math.hypot(sound.x - s.x, sound.z - s.z) <= 7)
          heard.push(sound.key)
        }
      }
      player.stop()
    }
    const door = d => {
      s.yaw = -stairBay.angle + (d === stairDoor ? Math.PI : Math.PI / 2)
      assert.ok(d.use(s))
      d.advance(s, 1, false)
    }
    const lid = b => {
      const yaw = Math.atan2(s.x - b.x, s.z - b.z)
      const pitch = Math.atan2(eye() - b.y, Math.hypot(s.x - b.x, s.z - b.z))
      assert.equal(binAhead(bins, { x: s.x, y: eye(), z: s.z }, yaw, pitch), b)
    }
    const inside = [[4.58, Math.max(exit[1], -2.52)], [4.57, .02], [2.63, .2], [1.48, .09]].map(point => spot(point))
    inside.forEach(walk)
    leaving = false
    door(apartmentDoor)
    flights.forEach(walk)
    assert.equal(s.stairStep, 0)
    door(stairDoor)
    walk(porch)
    assert.deepEqual(heard, [])
    lid(home)
    assert.ok(bag.fileClaim('read') && bag.fileClaim('pine', binKey(home)))
    s.replyFrom = bag.replyFrom
    s.claimStage = bag.claimStage
    const outside = [[1204.94, 86.38], ...routes[slot]].map(([x, z]) => ({ x, z }))
    outside.forEach(walk)
    assert.equal(heard.length, 1)
    assert.ok((slot ? row : [north]).some(b => binKey(b) === heard[0]), heard[0])
    const other = slot ? row[0] : north
    lid(other)
    assert.ok(bag.fileClaim('copy', binKey(other)))
    s.claimStage = bag.claimStage
    s.replyFrom = bag.replyFrom
    if (slot) {
      walk({ x: tv[0], z: tv[1] })
      assert.equal(shiftTarget(s, floor, () => 0)?.kind, 'tune')
      assert.ok(bag.fileClaim('tune', 5))
    }
    outside.reverse().forEach(walk)
    walk(porch)
    flights.slice().reverse().forEach(walk)
    inside.reverse().forEach(walk)
    walk(start)
    assert.equal(s.stairStep, flatStep)
    assert.equal(heard.length, 1)
    assert.ok(!bag.needsFax && !bag.hasToken)
  })
}
