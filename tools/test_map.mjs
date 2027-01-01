import assert from 'node:assert/strict'
import { test } from 'node:test'
import { roadIndex as mapRoads, mapContext, searchIndex, labelSpace, mapScale, visibleLines } from '../src/mapLayout.js'
import { hillshade, mapRelief } from '../src/atlas.js'
import { atOnce, walkPicture } from '../src/frameBudget.js'
import { houseNumber } from '../src/mapText.js'
import { places } from '../src/places.js'
import { oldWest } from '../src/hikePlan.js'
import { openGround } from '../src/outskirts.js'
import { climbWood } from '../src/climbPlan.js'
import { readTown } from './townData.mjs'

const town = readTown()

test('map layers and detached relief use the software hint only for a software walk', () => {
  const layer = { getContext: (...args) => args }
  const software = { ...layer, closest: selector => selector === '#app.software' }
  assert.deepEqual(mapContext(layer), ['2d'])
  assert.deepEqual(mapContext(layer, { closest: () => null }), ['2d'])
  assert.deepEqual(mapContext(software), ['2d', { willReadFrequently: true }])
  assert.deepEqual(mapContext(layer, software), mapContext(software))
})

test('relief tiles match one continuous survey, including every join and outer edge', () => {
  const H = (x, z) => Math.sin(x / 64) * 30 + Math.cos(x / 34 + z / 120) * 13
  const all = atOnce(hillshade(H, 40))
  for (const x of [0, 70]) for (const y of [0, 70]) {
    const tile = atOnce(hillshade(H, 40, 70, x, y))
    for (let row = 0; row < 70; row++) {
      const from = ((y + row) * 140 + x) * 4
      assert.deepEqual(tile.subarray(row * 280, (row + 1) * 280), all.subarray(from, from + 280))
    }
  }
})

test('map relief pauses when hidden and only surveys the latest viewport and its margin once', async t => {
  const canvas = { hidden: true }, painted = [], turns = []
  let samples = 0, redraws = 0
  const mock = {
    ImageData: class { constructor(data, width) { this.width = width } },
    document: { createElement: () => ({ getContext: () => ({
      drawImage() {},
      putImageData({ width }, x, y) { painted.push([width, x, y]) },
    }) }) },
    requestIdleCallback: cb => turns.push(cb),
  }
  for (const [name, value] of Object.entries(mock)) {
    const old = globalThis[name]
    t.after(() => { if (old === undefined) delete globalThis[name]; else globalThis[name] = old })
    globalThis[name] = value
  }
  async function drain() {
    await new Promise(setImmediate)
    while (turns.length) {
      turns.shift()({ timeRemaining: () => 12 })
      await new Promise(setImmediate)
    }
  }
  const relief = mapRelief(canvas, () => ++samples, () => redraws++)
  const town = () => relief(20, 20, 90, 90)
  const hills = () => relief(900, 900, 1000, 1000)
  assert.equal(town(), undefined)
  await drain()
  assert.equal(samples, 0)
  canvas.hidden = false
  town()
  hills() // Pan before the first idle slice.
  await drain()
  assert.equal(redraws, 2)
  assert.deepEqual(painted, [[175, 0, 0], [100, 900, 900]])
  const sheet = hills()
  assert.equal(sheet.width, 1400)
  assert.equal(town(), sheet)
  await drain()
  assert.deepEqual(painted.slice(2).sort(), [[100, 600, 600], [100, 600, 700], [100, 700, 600], [100, 700, 700]])
  const before = samples
  assert.ok(before < 100000, 'two local views need a fraction of the two million survey heights')
  town()
  hills()
  await drain()
  assert.equal(redraws, 3)
  assert.equal(samples, before)
})

test('map culling keeps crossing roads, enclosing areas and the edges of wide strokes', () => {
  const visible = visibleLines(-10, -5, 10, 5)
  assert.ok(visible([[-15, 1], [12, 1]]))
  assert.ok(visible([[-20, -20], [20, -20], [20, 20], [-20, 20]]))
  const road = [[12, -8], [12, 8]]
  assert.ok(!visible(road))
  assert.ok(visible(road, 2))
  assert.ok(visibleLines(11, 3, 20, 4)(road))
  assert.ok(!visibleLines(11, 9, 20, 15)(road))
})

test('a pause can reuse one still picture until a step, turn or resize', () => {
  const picture = walkPicture()
  const walk = { mode: 'walk', x: 1, z: 2, yaw: 3, pitch: 0, fov: 56 }
  picture.cover()
  assert.ok(!picture.uncover(walk))
  picture.drawn(walk)
  picture.cover()
  assert.ok(picture.uncover(walk))
  assert.ok(!picture.uncover(walk))
  for (const change of [{ z: 2.02 }, { yaw: 3.01 }, { fov: 75 }, { crouch: .2 }, { target: true }]) {
    picture.drawn(walk)
    picture.cover()
    assert.ok(!picture.uncover({ ...walk, ...change }))
    assert.ok(!picture.uncover(walk))
  }
  picture.drawn(walk)
  picture.clear()
  picture.cover()
  assert.ok(!picture.uncover(walk), 'changing resolution clears the canvas even while paused')
})

test('only the same walk can show its previous picture for one frame on return', () => {
  const picture = walkPicture()
  const walk = { mode: 'walk', x: 12, z: 6, yaw: 1, fov: 75 }
  const map = { mode: 'map' }
  picture.drawn(map, true)
  assert.ok(!picture.uncover(walk))
  picture.drawn(walk)
  picture.drawn(map, true)
  assert.ok(!picture.uncover(map))
  picture.drawn(map, true)
  assert.ok(picture.uncover(walk))
  assert.ok(!picture.uncover(walk))
  for (const change of [{ x: 45 }, { yaw: .9 }, { fov: 60 }, { jump: 1 }, { mode: 'aerial' }]) {
    picture.drawn(walk)
    picture.drawn(map, true)
    assert.ok(!picture.uncover({ ...walk, ...change }))
  }
  picture.drawn(walk)
  picture.drawn(map, true)
  for (const pose of [{ seat: { yaw: 1 } }, { crouch: .67 }]) {
    picture.drawn({ ...walk, ...pose })
    picture.drawn(map, true)
    assert.ok(picture.uncover({ ...walk, ...pose }))
    picture.drawn(map, true)
    assert.ok(!picture.uncover(walk))
  }
  picture.drawn(walk)
  picture.drawn(map, true)
  picture.clear() // Resize or lost WebGL context.
  assert.ok(!picture.uncover(walk))
  picture.drawn(walk)
  picture.drawn({ mode: 'photo' })
  picture.drawn(map, false)
  assert.ok(!picture.uncover(walk))
})

test('map search finds the same destination in either language and excludes remote road fragments', () => {
  const { streets } = mapRoads(town.roads)
  const find = searchIndex(places, streets)
  assert.equal(find('вокзал')[0].id, 'station')
  assert.equal(find('station')[0].id, 'station')
  assert.equal(find('ОКУНЕВКА')[0].id, 'beach')
  assert.equal(find('Okunevka')[0].id, 'beach')
  assert.equal(find('Yubile')[0], find('Юбилейная')[0])
  assert.ok(find('Юбилейная')[0].lines.length)
  assert.deepEqual(find('ЮБИЛЕЙНАЯ'.normalize('NFD')), find('Юбилейная'))
  assert.equal(find('Пятерочка')[0].id, 'pyaterochka')
  assert.deepEqual(find('xyzwoooo'), [])
  for (const { pose: [x, z], angle } of streets) {
    assert.ok(openGround(x, z), `${x} ${z}`)
    assert.ok(Math.abs(angle) <= Math.PI / 2)
  }
  const cross = [[[-3000, 0], [-3000, 0], [3000, 0]], 6, false, 'Cross']
  const outside = [[[3000, 0], [4000, 0]], 6, false, 'Outside']
  const roads = mapRoads([cross, outside])
  assert.equal(roads.streets.length, 1)
  assert.ok(Math.abs(roads.streets[0].pose[0] - (oldWest + climbWood.east) / 2) < 15)
})

test('playground and shop searches find the actual equipment and stock in both languages', () => {
  const find = searchIndex(places, mapRoads(town.roads).streets)
  const yards = ['north-yard', 'south-yard']
  for (const [ids, ...queries] of [
    [['hill-playground'], 'карусель', 'балансир', 'seesaw', 'roundabout'],
    [['umka'], 'умка', 'ведерко', 'кубики', 'toy blocks', 'bucket', 'dominoes', 'pencils', 'матрешка', 'books'],
    [['sunshop', 'umka'], 'магазин игрушек', 'teddy bear', 'blue truck', 'зеленый грузовик'],
    [['sunshop'], 'red truck', 'сиреневый грузовик', 'Жёлтый грузовик'.normalize('NFD')],
    [['sweet-shop'], 'букет', 'розы', 'roses', 'bouquet', 'шарики', 'balloons', 'blue balloon', 'букет желтых роз'],
    [['hill-playground', 'gagarina-yard', ...yards], 'playground slide', 'площадка горка', 'slides'],
    [['north-yard', 'south-yard', 'stadium'], 'basketball', 'баскетбол'],
    [['gagarina-yard', 'gagarina-bars', 'club-bars'], 'monkey bars', 'рукоход'],
  ]) for (const q of queries) assert.deepEqual(find(q).map(p => p.id).sort(), [...ids].sort(), q)
})

test('a newcomer can look up activities and supplies without knowing the place names', () => {
  const find = searchIndex(places, [])
  for (const [id, ...queries] of [
    ['church', 'church', 'церковь'],
    ['church-ridge', 'church overlook'],
    ['milka', 'cafe', 'кафе Милка', 'museum', 'музей'],
    ['pyaterochka', 'супермаркет', 'grocery'],
    ['sunshop', 'toys', 'fireworks', 'бенгальские огни', 'ice cream'],
    ['vulkan', 'веревка', 'rope', 'snow slider'],
    ['tsentralnaya', 'Эверест', 'Everest'],
    ['rink', 'ice rink', 'каток'],
    ['hike', 'hiking', 'поход'],
  ]) {
    for (const query of queries) assert.equal(find(query)[0]?.id, id, query)
  }
  for (const query of ['fishing rod', 'удочка'])
    assert.deepEqual(find(query).map(p => p.id).sort(), ['tsentralnaya', 'vulkan'])
})

test('number labels fall on the footprint even when a courtyard occupies its centre', () => {
  const l = [[0, 0], [60, 0], [60, 9], [10, 9], [10, 37], [0, 37]]
  const label = houseNumber(l, '3Б')
  assert.equal(label.number, '3Б')
  assert.ok(label.x < 10 || label.z < 9)
  for (const [, ring, , , , number] of town.buildings) {
    if (!number) continue
    const { x, z } = houseNumber(ring, number)
    assert.ok(Number.isFinite(x) && Number.isFinite(z))
  }
})

test('map scale fits the available pixels at every zoom and labels avoid controls and each other', () => {
  for (const s of [.09, .18, .62, 1.85, 3.2, 6]) {
    for (const w of [69, 122]) {
      const { metres, pixels } = mapScale(s, w)
      assert.equal(metres * s, pixels)
      assert.ok(pixels <= w && pixels >= w * .39)
    }
  }
  const layout = labelSpace(420, 780, [{ left: 0, top: 0, right: 420, bottom: 100 }])
  assert.equal(layout.pin(205, 60, 114, 34), undefined)
  assert.equal(layout.pin(170, 140, 144, 34).below, true)
  assert.equal(layout.reserve(170, 150, 38, 38), false)
  assert.ok(layout.pin(25, 227, 138, 34).shift > 0)
  assert.equal(layout.pin(24, 225, 145, 34), undefined)
})

test('a pocket lift can use the street only while the whole view stays put', () => {
  const picture = walkPicture()
  const s = { mode: 'walk', x: 1, z: 2, yaw: 3, pitch: 0, fov: 56, weather: 'clear' }
  assert.equal(picture.matches(s), false)
  picture.drawn(s)
  s.food = 'stakan'
  assert.ok(picture.matches(s))
  for (const change of [{ x: 1.01 }, { yaw: 2.9 }, { fov: 57 }, { flashlight: true }, { weather: 'rain' }, { jump: .1 }])
    assert.equal(picture.matches({ ...s, ...change }), false)
  assert.ok(picture.matches(s), 'checking the view does not discard it')
  picture.clear()
  assert.equal(picture.matches(s), false)
})
