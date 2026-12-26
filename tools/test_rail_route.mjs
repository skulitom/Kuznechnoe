import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { freightTraffic, placeTrain } from '../src/freight.js'
import { throughTrainModel, freightLength } from '../src/throughTrainModel.js'
import { terrain as H, town } from './land.mjs'
import { footRails } from '../src/railFootpath.js'
import { trackRuns } from '../src/railTrack.js'
import { railPoint, serviceWagons, shunter } from '../src/stationPlan.js'
import { throughRoute } from '../src/railRoute.js'

const { beds } = footRails(town, H)
const runs = trackRuns(town.rails, beds, H)
const route = throughRoute(runs, beds)

test('the through road follows the steel over the marsh and across Novostroyek', () => {
  assert.ok(Math.abs(route.length - 7055.075) < .01)
  const at = s => route.sample(s, new Vector3())
  assert.equal(at(0).z, -2800)
  assert.equal(at(route.length).x, 2800)
  assert.equal(at(route.crossing).x, 587.4)
  assert.equal(at(route.crossing).z, 826.9)
  for (const { a } of beds.find(b => b.ref === 257711253).segments) {
    const p = route.nearest(a.x, a.z)
    assert.ok(p.distance < .001)
    assert.ok(Math.abs(at(p.s).y - a.y - .21) < .001)
  }
  for (const [u, w] of [...serviceWagons, shunter])
    assert.ok(route.nearest(...railPoint(u, w)).distance > 4.3)
})

test('a missing piece or a disconnected rail cannot carry a service', () => {
  assert.equal(throughRoute(runs, []), null)
  assert.equal(throughRoute(runs.filter(r => r.ref !== 701315583), beds), null)
  assert.equal(throughRoute(runs.filter(r => r.points[0].x !== 1571), beds), null)
})

const walk = { x: 621.55, z: 806.44, mode: 'walk' }
function observer(x, z) {
  const camera = new PerspectiveCamera(50, 1.5, .1, 3000)
  camera.position.set(x, 12, z)
  return camera
}
function fixture() {
  const scene = new Scene()
  const crossing = { update() {}, blocked() { return false } }
  const train = freightTraffic(scene, { route, crossing }, () => {})
  function run(s, ticks) {
    for (let i = 0; i < ticks; i++) train.step(s, .1)
    return train.status()
  }
  return { scene, train, run }
}

test('both bogies stay on the rail and each pair of couplers meets on bends and grades', () => {
  const cars = throughTrainModel(), tip = mesh => mesh.localToWorld(new Vector3(.54, 0, 0))
  for (const dir of [-1, 1]) for (const bend of [2194, 3011, 3110, route.crossing, 4123, 6537]) {
    for (let delta = -15; delta < 120; delta += 2) {
      const nose = bend + dir * delta
      placeTrain(cars, route, nose, dir)
      let last, centre = nose
      for (const car of cars) {
        const { length, bogies, couplers } = car.userData
        for (const axle of bogies) {
          const p = car.localToWorld(axle.position.clone())
          const ideal = route.sample(centre + dir * (axle.position.x - length / 2), new Vector3())
          assert.ok(ideal.distanceTo(p) < .01)
        }
        if (last) assert.ok(tip(last).distanceTo(tip(couplers[1])) < .001)
        last = couplers[0]
        assert.ok(Math.abs(last.scale.x - 1) < .09)
        centre -= dir * length
      }
    }
  }
})

test('a single freight rolls past, disappears offstage and returns engine first', () => {
  const { scene, train, run } = fixture()
  const start = run(walk, 1)
  assert.ok(start.untilFront > 19 && start.untilFront < 21)
  const passing = run(walk, 230)
  assert.equal(passing.speed, 10)
  assert.ok(passing.untilFront < 0 && passing.sinceRear < 0)
  assert.ok(train.blocked(587.4, 826.9))
  assert.ok(!train.blocked(walk.x, walk.z))
  train.draw(observer(walk.x, walk.z))
  const group = scene.children[0]
  assert.ok(group.visible && group.children.length === 7)
  let prev = passing, fastest = 0, away = 0, returning
  for (let i = 0; i < 7000; i++) {
    const p = run(walk, 1)
    if (!p) {
      if (!away) {
        train.draw(observer(2800, 2698))
        assert.equal(group.visible, false)
        assert.ok(prev.head >= route.length + freightLength - 1.51)
      }
      away++
    } else {
      fastest = Math.max(fastest, p.speed)
      if (prev) {
        assert.ok(Math.abs(p.head - prev.head) < 1.51)
        assert.ok(Math.abs(p.speed - prev.speed) < .053)
      }
      if (p.direction < 0 && p.untilFront <= 0) {
        returning = p
        break
      }
    }
    prev = p
  }
  assert.equal(fastest, 15)
  assert.ok(away >= 749 && away <= 751)
  assert.equal(returning.speed, 10)
  train.draw(observer(walk.x, walk.z))
  assert.ok(group.visible && group.children[0].position.z < group.children[1].position.z)
})

test('the train keeps running behind the observer without forcing a repaint', () => {
  const { train, run } = fixture()
  const p = run(walk, 1), eye = observer(walk.x, walk.z)
  eye.lookAt(2 * walk.x - p.x, 12, 2 * walk.z - p.z)
  train.draw(eye)
  assert.equal(train.step(walk, .05), false)
  assert.ok(train.status().head > p.head)
  eye.lookAt(p.x, 12, p.z)
  train.draw(eye)
  assert.equal(train.step(walk, .05), true)
})

test('standing on the track stops the diesel, and stepping clear lets it pull away', () => {
  for (const wait of [0, 178]) {
    const { train, run } = fixture()
    const person = { mode: 'walk', x: 587.4, z: 826.9 }
    run(walk, wait)
    const held = run(person, 420)
    assert.equal(held.speed, 0)
    assert.ok(Math.abs(held.head + 5 - route.crossing) < .2)
    assert.ok(!train.blocked(person.x, person.z))
    const release = run(walk, 10)
    assert.ok(release.speed > .2 && release.speed < .25)
    assert.ok(run(walk, 450).sinceRear > 9)
    assert.ok(!train.blocked(person.x, person.z))
  }
})
