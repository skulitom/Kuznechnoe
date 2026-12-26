import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { strideLength, trotLength } from '../src/catModel.js'
import { cats, neighbourhoodCats } from '../src/cats.js'
import { shopPosition } from '../src/marketPlan.js'
import { maxPaws } from '../src/pawPrints.js'
import { sandLife, sandPrints, sandPrintView } from '../src/sandPrints.js'
import { printLife, snowPlay } from '../src/snowPlay.js'
import { pawSteps } from '../src/snowView.js'

function yard(season = 3, ground = () => 'sand', terrain = {}) {
  const player = { surface: () => 5, snowGround: () => 5, waterAt: () => null, ...terrain }
  const s = { mode: 'walk', season, x: 0, z: 3, yaw: 0 }
  const play = season === 3 ? snowPlay(s, player) : sandPrints(s, player, ground)
  const cat = { name: 'Sima', x: 0, z: 0, y: 5, cycle: 0, pace: .8 }
  const step = (cycles = 0, stride = strideLength) => {
    cat.z -= cycles * stride
    cat.cycle = (cat.cycle + cycles) % 1
    return play.step(.1, [], [cat])
  }
  return { s, cat, play, step, prints: play.paws.prints }
}

test('a cat walking down the street leaves a trail on the snow behind it', () => {
  const { s, play, prints } = yard()
  Object.assign(s, { x: cats[0].x, z: cats[0].z + 4, pitch: .5, weather: 'clear' })
  const pets = neighbourhoodCats(new T.Scene(), () => 5, undefined, () => .41)
  for (let i = 0; i < 30 * 8; i++) {
    play.step(1 / 30, [], pets.roaming)
    pets.step(s, 1 / 30)
  }
  assert.ok(prints.length > 10)
  const here = pets.at(0), last = prints.at(-1)
  assert.ok(Math.hypot(last.x - here.x, last.z - here.z) < .3)
  assert.equal(play.prints.length, 0)
})

test('pawprints alternate on footfalls, even across a full cycle boundary at a trot', () => {
  const { cat, step, prints } = yard()
  step()
  step(.25)
  assert.equal(prints.length, 0)
  step(.25)
  assert.equal(prints.length, 1)
  assert.equal(prints[0].z, -strideLength / 2)
  cat.pace = 3
  for (let i = 0; i < 5; i++) step(.4, trotLength)
  assert.equal(prints.length, 5)
  for (let i = 1; i < prints.length; i++) {
    const a = prints[i - 1], b = prints[i]
    assert.equal(a.side, -b.side)
    assert.ok(a.x * b.x < 0 && Math.abs(a.z - b.z - trotLength / 2) < 1e-6)
  }
})

test('no prints from turning, teleporting, disappearing, indoor or distant cats', () => {
  const { s, cat, play, step, prints } = yard()
  step()
  step(.5, 0)
  cat.z -= 5
  step(.5)
  play.step(.1, [])
  step(.5)
  cat.x = 40
  step(.5)
  step(.5)
  cat.y = 6
  cat.x = 0
  step(.5)
  step(.5)
  const [x, z] = shopPosition(8, 8)
  Object.assign(s, { x, z })
  Object.assign(cat, { x, z, y: 5 })
  step(.5)
  step(.5)
  assert.equal(prints.length, 0)
})

test('dry sand takes prints, water, bare ice, raised surfaces and grass do not', () => {
  for (const [place, count] of [
    [yard(1), 1], [yard(1, () => 'grass'), 0], [yard(1, undefined, { waterAt: () => ({ level: 5 }) }), 0],
    [yard(3, undefined, { sled: { ice: () => true } }), 0], [yard(3, undefined, { surface: () => 6 }), 0],
  ]) {
    place.step()
    place.step(.5)
    assert.equal(place.prints.length, count)
  }
})

test('pawprints have their own limit, fade away with the boots and clear when the ground changes', () => {
  for (const [season, life] of [[3, printLife], [1, sandLife]]) {
    const { s, play, step, prints } = yard(season)
    const cats = [0, 1, 2].map(x => ({ name: 'cat' + x, x, z: 0, y: 5, cycle: 0, pace: 2 }))
    play.step(.1, [], cats)
    s.z--
    for (let i = 0; i < 60; i++) {
      for (const cat of cats) {
        cat.z -= strideLength / 2
        cat.cycle = 1 / 2 - cat.cycle
      }
      play.step(.1, [], cats)
    }
    assert.equal(prints.length, maxPaws)
    assert.equal(play.prints.length, 1)
    assert.equal(play.step(life - 4, []), true)
    assert.ok(prints.length > 0 && prints.length < maxPaws)
    assert.equal(play.step(.25, []), true)
    play.step(5, [])
    assert.equal(prints.length, 0)
    step()
    step(.5)
    assert.equal(prints.length, 1)
    s.season = season === 3 ? 1 : 3
    play.step(.1, [])
    assert.equal(prints.length, 0)
  }
})

test('the paw trail is a single batch, fades without rebuilding and draws on sand with no boots', () => {
  const scene = new T.Scene(), roads = { blocked: () => false }
  const snow = yard(), draw = pawSteps(scene, roads)
  snow.step()
  snow.step(.5)
  draw(snow.play.paws)
  const [mesh] = scene.children, { geometry } = mesh, { position, color } = geometry.attributes
  assert.ok(mesh.visible && geometry.drawRange.count === 6)
  assert.equal(position.count, 4 * maxPaws)
  assert.ok(Math.abs(position.getX(0) - position.getX(1)) < .12)
  const version = position.version
  snow.play.step(printLife - 3)
  draw(snow.play.paws)
  assert.equal(position.version, version)
  assert.ok(color.getW(0) > 0 && color.getW(0) < 1)
  snow.play.clear()
  draw(snow.play.paws)
  assert.ok(!mesh.visible)
  const sand = yard(1), show = sandPrintView(scene, roads)
  sand.step()
  sand.step(.5)
  show(sand.play, new T.Vector3(1, 1, 0), 1)
  assert.deepEqual(show.group.children.map(mesh => mesh.visible), [false, true])
})
