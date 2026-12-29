import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Scene, Vector3 } from 'three'
import { batchesFor } from '../src/townBatch.js'
import { hoops } from '../src/basketball.js'
import { streetProps } from '../src/streetProps.js'
import { courtBaskets } from '../src/stadium.js'
import { courtRim } from '../src/stadiumPlan.js'
import { hillCourt } from '../src/hillCourt.js'
import { playYard } from '../src/stationGardens.js'
import { playground } from '../src/stationPlots.js'
import { slideProfile } from '../src/playgroundPlan.js'
import { advanceRide, chuteTime, freshMotion, rides, seatAt, shove, slideAt, slideTime } from '../src/ridePlan.js'

const close = (a, b, epsilon = .001) => assert.ok(Math.abs(a - b) < epsilon, `${a} differs from ${b}`)
const run = (m, inputs, seconds, fps = 60) => {
  for (let i = 0; i < seconds * fps; i++) advanceRide(m, 1 / fps, inputs)
  return m
}
test('pumping, coasting and braking are independent of refresh rate', () => {
  for (const fps of [20, 30, 60, 144]) {
    const m = run(freshMotion('hillLeft'), [1], 5, fps)
    const other = run(freshMotion('hillLeft'), [1], 5, 120)
    close(m.q, other.q, .035)
    close(m.v, other.v, .08)
    assert.ok(Math.abs(m.q) + Math.abs(m.v) > .5)
    run(m, [-1], 5, fps)
    close(m.q, 0, .01)
    close(m.v, 0, .01)
    const rotor = run(freshMotion('roundabout'), [1, 1], 2, fps)
    assert.ok(rotor.v > 1.4)
    run(rotor, [1, -2], 1, fps)
    assert.ok(rotor.v > .2 && rotor.v < 1.4)
    run(rotor, [-2], 3, fps)
    assert.ok(rotor.v < -.5)
  }
})

test('one rider weighs down the board and two riders can balance or bounce together', () => {
  const m = run(freshMotion('seesaw'), [0], 12)
  assert.ok(m.q > .1)
  run(m, [0, 0], 12)
  close(m.q, 0)
  const range = [0, 0]
  for (let i = 0; i < 450; i++) {
    advanceRide(m, 1 / 30, [1, 1])
    const [a, b] = [0, 1].map(seat => seatAt({ ...m, seat }))
    close((a.y + b.y) / 2, .49 + .1325 * Math.cos(m.q) + .015)
    range[0] = Math.min(range[0], a.y - b.y)
    range[1] = Math.max(range[1], a.y - b.y)
  }
  assert.ok(range[0] < -.45 && range[1] > .45)
})

test('shoves stay bounded and unattended equipment comes to rest', () => {
  for (const [key, ride] of Object.entries(rides)) {
    if (ride.kind === 'slide') continue
    const m = freshMotion(key)
    for (let i = 0; i < 120; i++) {
      if (i % 7 === 0) shove(m)
      advanceRide(m, .05, [0])
      assert.ok(Math.abs(m.q) <= ride.limit && Math.abs(m.v) <= ride.fastest)
    }
    run(m, [], 23, 30)
    close(m.v, 0)
    if (ride.kind !== 'roundabout') close(m.q, 0)
  }
})

test('all four slide rides follow the rungs and the folded metal, including the exit lip', () => {
  const slides = Object.entries(rides).filter(([, ride]) => ride.track)
  assert.equal(slides.length, 4)
  for (const [key, ride] of slides) {
    let old = seatAt({ key, q: 0 })
    for (let i = 1; i <= 500; i++) {
      const q = i / 500 * slideTime, at = seatAt({ key, q }), p = slideAt(ride, q)
      assert.ok(Math.hypot(at.x - old.x, at.z - old.z, at.y - old.y) < .06, key)
      if (q >= chuteTime) close(at.y, ride.lift + slideProfile(ride.track.chute, p.u))
      old = at
    }
    close(slideAt(ride, slideTime).u, ride.track.chute.at(-1)[0])
    close(old.y, ride.lift + ride.track.chute.at(-1)[1])
  }
})

test('the actual boards follow their riders with no second seat left at the starting point', () => {
  const scene = new Scene(), H = () => 12, props = streetProps(scene, H, [])
  const Batch = batchesFor(H), solid = new Batch()
  hillCourt({ ...props, solid, H, tops: solid, shade() {}, plants: { trees: [] },
    grass() {}, clump() {}, shrub() {}, pad() {}, strip() {}, random: () => .3, roadLookup: { blocked: () => true } })
  for (const i of [0, 3])
    playground({ ...props, H, solid, Batch, walks: { add() {} } }, playYard[i], playYard[i + 1], playYard[i + 2])
  courtBaskets(props)
  props.finish()
  const seats = [...props.hinges].filter(([key]) => rides[key])
  assert.equal(seats.length, 8)
  assert.equal(props.hinges.size, 12)
  for (const { key, x, y, z, rim } of hoops(H)) {
    const net = scene.getObjectByName(key), sway = props.hinges.get(key)
    const centre = () => {
      scene.updateMatrixWorld(true)
      return new Box3().setFromObject(net, true).getCenter(new Vector3())
    }
    const still = centre()
    close(still.x, x, .013)
    close(still.y, y - (rim === courtRim ? .185 : .1975), .003)
    close(still.z, z, .013)
    sway(.3)
    assert.ok(centre().distanceTo(still) > .025, key)
    sway(0)
    close(centre().distanceTo(still), 0)
  }
  const ray = ({ x, y, z }, dist = .1) => new Raycaster(new Vector3(x, y + .05, z), new Vector3(0, -1, 0), 0, dist)
  for (const [key, set] of seats) {
    const ride = rides[key]
    for (const q of [ride.limit * .75, -ride.limit * .66, 0]) {
      set(q)
      scene.updateMatrixWorld(true)
      for (let seat = 0; seat < ride.count; seat++) {
        const at = seatAt({ key, seat, q }, 12)
        const hit = ray(at).intersectObject(scene.getObjectByName(key))[0]
        assert.ok(hit, key)
        close(hit.point.y, at.y)
        if (ride.kind === 'swing' && q)
          assert.equal(ray(seatAt({ key, seat, q: 0 }, 12)).intersectObject(scene).length, 0)
      }
    }
  }
})
