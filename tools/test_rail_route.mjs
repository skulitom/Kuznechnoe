import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, PerspectiveCamera, Scene, Vector3 } from 'three'
import { freightTraffic, placeTrain } from '../src/freight.js'
import { atmosphere, outdoorMaterials } from '../src/atmosphere.js'
import { sceneOutput } from '../src/sceneOutput.js'
import { throughTrainModel, freightLength } from '../src/throughTrainModel.js'
import { programKind } from '../src/warmUp.js'
import { terrain as H, town, visitor } from './land.mjs'
import { gate, levelCrossing, trackPosition } from '../src/levelCrossing.js'
import { places } from '../src/places.js'
import { streetProps } from '../src/streetProps.js'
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

test('the two crossing walks start behind opposite gates and see different first trains', () => {
  const crossing = places.find(p => p.id === 'crossing')
  for (const [spot, side] of [[crossing, -1], [crossing.otherWalk, 1]]) {
    const { walk: [x, z], heading } = spot
    const { s, player } = visitor(x, z, -heading * Math.PI / 180)
    assert.deepEqual(player.start(x, z, 0), { x, z })
    assert.ok(trackPosition(x, z)[0] * side > gate.u + gate.spindle + .4)
    const { run } = fixture()
    const train = run(s, 1)
    assert.equal(train.direction, -side)
    assert.ok(train.untilFront > 19 && train.untilFront < 21)
  }
})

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
  const back = scene.children[1]
  assert.ok(!group.visible && back.visible)
  assert.ok(back.children[0].position.z < back.children[1].position.z)
  assert.ok(back.children[1].name.startsWith('Empty'))
})

test('the train keeps running behind a hill without repainting a distant street', () => {
  const { train, run, scene } = fixture()
  const p = run(walk, 1), eye = observer(1200, 310)
  eye.lookAt(p.x, 12, p.z)
  const land = {
    revision: 1,
    hidden(box, car) {
      car.updateMatrixWorld(true)
      assert.ok(box.containsBox(new Box3().setFromObject(car)))
      return true
    },
  }
  train.draw(eye)
  const group = scene.children.find(o => o.visible)
  assert.equal(train.nearby(), false)
  train.hide(land)
  assert.equal(group.visible, false)
  land.hidden = () => true
  assert.equal(train.step(walk, .05), false)
  assert.ok(train.status().head > p.head)
  land.revision = 0
  assert.equal(train.step(walk, .05), true, 'no hill answers available')
  land.revision++
  train.draw(eye)
  assert.equal(group.visible, true)
  assert.equal(train.step(walk, .05), true, 'a reflection may still see it')
  const close = observer(walk.x, walk.z)
  close.lookAt(p.x, 12, p.z)
  train.draw(close)
  train.hide(land)
  assert.equal(train.nearby(), true)
  assert.equal(group.visible, true)
  assert.equal(train.step(walk, .05), true, 'the crossing keeps its cadence')
  train.draw(eye)
  land.hidden = (box, car) => car !== group.children.at(-1)
  train.hide(land)
  assert.equal(group.visible, true, 'the rear wagon is still in view')
  land.hidden = () => true
  assert.equal(train.step(walk, .05), true, 'clear the last visible wagon')
  train.draw(eye)
  train.hide(land)
  assert.equal(train.step(walk, .05), false)
  land.hidden = (box, car) => car !== group.children[0]
  assert.equal(train.step(walk, .05), true, 'a single vehicle coming into view restarts painting')
  train.draw(eye)
  train.hide(land)
  assert.equal(group.visible, true)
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
  assert.equal(train.nearby(), true)
  train.draw(observer(1584, 460))
  assert.equal(train.nearby(), false)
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

test('a flight to the crossing defers first dispatch but never freezes an existing freight', () => {
  const { train, run } = fixture()
  const overview = { mode: 'aerial', x: 1095, z: 125 }
  train.step(overview, .1, null, true)
  assert.equal(train.status(), null)
  const [x, z] = places.find(p => p.id === 'crossing').pose
  const first = run({ mode: 'aerial', x, z }, 1)
  assert.ok(first.untilFront > 19 && first.untilFront < 21)
  train.step(overview, .1, null, true)
  assert.ok(train.status().head > first.head)
})

test('the first freight approaches the walker and keeps moving across changes of view', () => {
  const s = { ...walk, yaw: -205 * Math.PI / 180 }
  const { run } = fixture()
  const first = run(s, 1)
  assert.equal(first.direction, -1)
  assert.equal(first.cargo, 'empty')
  // Aiming the aerial camera at the rails must not make the driver brake.
  const above = run({ mode: 'aerial', x: 587.4, z: 826.9 }, 210)
  assert.ok(above.untilFront < 0 && above.sinceRear < 0)
  assert.equal(above.speed, 10)
  const later = run({ ...walk, yaw: 0 }, 70)
  assert.equal(later.direction, -1)
  assert.ok(Math.abs(first.head - later.head - 280) < .001)
  assert.equal(fixture().run({ ...walk, yaw: 0 }, 1).cargo, 'gravel')
})

test('both trains cross the fade distance with the materials and wheel programs prepared during loading', () => {
  for (const yaw of [0, -Math.PI]) {
    const scene = new Scene(), climate = atmosphere(), ready = new Set()
    const crossing = { update() {}, blocked: () => false }
    const weather = outdoorMaterials(climate, true)
    const train = freightTraffic(scene, { route, crossing }, material => {
      weather.prepare(material)
      ready.add(material)
    }, climate)
    const output = sceneOutput({}, weather.prepare, weather.variant)
    output.attach(scene)
    const samples = train.prepare(output.prepare)
    assert.equal(scene.children.length, 0, 'no train on the line during preparation')
    const glow = samples.find(o => o.isPoints)
    const types = samples.filter(o => o.isMesh).map(o => ({
      material: o.material, key: o.material.customProgramCacheKey(), kind: programKind(o),
      transparent: o.material.transparent, version: o.material.version,
    }))
    assert.equal(types.length, 6)
    assert.equal(ready.size, 4)
    climate.dusk.value = 1
    const s = { ...walk, yaw }
    for (let i = 0; i < 180; i++) train.step(s, .1)
    const { x, z } = train.status()
    const seen = new Set()
    for (const distance of [100, 1280, 1300, 100]) {
      train.draw(observer(x + distance, z))
      scene.traverseVisible(o => {
        if (o.isPoints) {
          assert.equal(o.material.vertexShader, glow.material.vertexShader)
          assert.equal(o.material.fragmentShader, glow.material.fragmentShader)
          assert.equal(o.material.customProgramCacheKey(), glow.material.customProgramCacheKey())
          seen.add(glow)
        }
        if (!o.isMesh) return
        const m = o.material
        const sample = types.find(a => a.material === m && a.kind === programKind(o))
        assert.ok(sample && ready.has(m))
        assert.equal(m.customProgramCacheKey(), sample.key)
        assert.equal(sample.transparent, distance > 1100)
        assert.equal(m.transparent, sample.transparent)
        assert.equal(m.version, sample.version)
        assert.ok(m.forceSinglePass)
        assert.ok(m.transparent ? m.opacity > 0 && m.opacity < 1 : m.opacity === 1)
        seen.add(sample)
      })
    }
    assert.equal(seen.size, 7)
  }
})

test('the searchlight follows each leading cab, lights the track at night and leaves the fire lights alone', () => {
  for (const yaw of [0, -Math.PI]) {
    const scene = new Scene(), climate = atmosphere()
    const crossing = { update() {}, blocked() { return false } }
    const train = freightTraffic(scene, { route, crossing }, () => {}, climate)
    const s = { ...walk, yaw }
    for (let i = 0; i < 180; i++) train.step(s, .1)
    const eye = observer(walk.x, walk.z)
    eye.lookAt(587, 11, 827)
    const data = climate.fires.value.elements
    data[3] = .6
    data[7] = .4
    climate.dusk.value = 1
    train.draw(eye)
    assert.equal(data[11], 1)
    const engine = scene.children[0].children[0]
    const lamp = new Vector3().fromArray(data, 8).applyMatrix4(eye.matrixWorld)
    assert.ok(lamp.distanceTo(engine.localToWorld(new Vector3(8.42, 4.044, 0))) < .0001)
    const aim = new Vector3().fromArray(data, 12).transformDirection(eye.matrixWorld)
    const dir = train.status().direction
    assert.ok(aim.z * dir > .8 && aim.y < -.05)
    assert.equal(data[3], .6)
    assert.equal(data[7], .4)
    train.draw(observer(1600, 800))
    assert.equal(data[11], 0)
    climate.dusk.value = 0
    train.draw(eye)
    assert.equal(data[11], 0)
  }
})

test('the gate lamps and sound share one warning clock in both directions', () => {
  for (const yaw of [0, Math.PI]) {
    const s = { ...walk, yaw }
    const scene = new Scene(), plants = { posts: [], shrubs: [] }
    const batch = { vertices: [], uv: [], colours: [], index: [], face() {} }
    const crossing = levelCrossing({
      ...streetProps(scene, H, plants.posts), data: town, scene, H, plants,
      apron: batch, asphalt: batch, roads: batch, solid: batch, tops: batch, gravel: batch,
    })
    const train = freightTraffic(scene, { route, crossing }, () => {})
    let ringing, last = 0, changes = 0
    const ambience = { crossing(value, seconds) {
      assert.ok(seconds > last)
      assert.equal(value, crossing.warning)
      if (value !== (ringing ?? false)) changes++
      ringing = value
      last = seconds
    } }
    for (let i = 0; i < 460; i++) {
      train.step(s, .1, ambience)
      if (train.status().untilFront < 0 && train.status().sinceRear < 0) assert.equal(ringing, true)
    }
    assert.equal(changes, 2)
    assert.equal(ringing, false)
  }
})
