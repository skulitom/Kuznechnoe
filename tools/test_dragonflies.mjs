// Dragonflies and damselflies: which kinds fly when, where they sit, and how they behave.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { periods, skies } from '../src/conditions.js'
import { dragonflyLife, range } from '../src/dragonflies.js'
import { abroad, besideBrook, dragonflies, finds, flying, most, perches, pick, seatOf } from '../src/dragonflyPlan.js'
import { dragonflyBody, dragonflyView, padGeometry, stemGeometry, wingGeometry } from '../src/dragonflyView.js'
import { programKind } from '../src/warmUp.js'
import { eastGrade, eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/paving.js'
import { fitPonds, lifeAt } from '../src/pondPlan.js'
import { roadIndex } from '../src/roads.js'
import { waterField } from '../src/swimming.js'
import { bogPlan } from '../src/volkovskoye.js'

const { abs, hypot, max, min } = Math
const fair = { mode: 'walk', season: 1, weather: 'clear', timeOfDay: 'daytime', yaw: 0, pitch: 0, crouch: 0, bob: 0, jump: 0 }
const chance = seed => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const known = new Map(dragonflies.map(d => [d.id, d]))

// The real map with its lakes.
const read = name => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const town = eastMap(JSON.parse(read('town.json'))), file = read('height.bin')
const raw = new Int16Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
eastGrade(raw, town)
fitPonds(raw, town.lakes, roadIndex(town.roads))
bogPlan(town).fit(raw)
const ground = sampler(raw), water = waterField(town.lakes)
const field = more => perches({ water, ground, lilies: (x, z) => lifeAt(x, z, 0), brook: (x, z) => besideBrook(x, z) ? abs(x - 326) : Infinity, ...more })
const places = field()

function visit(x, z, { seed = 4, conditions, ...more } = {}) {
  const s = { ...fair, x, z, ...conditions }, life = dragonflyLife({ places, water, ground, random: chance(seed), ...more })
  const run = (seconds, each, others) => { for (let t = 0; t < seconds; t += 1 / 60) { life.step(s, 1 / 60, others); each?.() } }
  life.step(s, 1 / 60)
  return { life, s, run }
}

test('they fly in the sun, never in the rain, at night or in winter', () => {
  for (const weather of skies) for (const timeOfDay of periods) for (let season = 0; season < 4; season++) {
    const some = flying({ season, weather, timeOfDay })
    assert.ok(some >= 0 && some <= 1)
    if (season === 3 || timeOfDay === 'night' || !['clear', 'overcast'].includes(weather)) assert.equal(some, 0, `${season} ${weather} ${timeOfDay}`)
  }
  assert.equal(abroad(fair, 40), most)
  assert.equal(abroad(fair, 0), 0)
  assert.ok(abroad({ ...fair, season: 0 }, 40) < most && abroad({ ...fair, season: 2 }, 40) > 0)
})

test('each season has the kinds that were found in it', () => {
  const all = { stalk: 30, pad: 30, leaf: 30, bare: 30 }
  const met = season => [...new Set(Array.from({ length: 600 }, (_, i) => pick({ season }, 0, 0, all, i / 600)?.id))].sort()
  assert.deepEqual(met(0), ['bluet', 'chaser', 'emerald'])
  assert.deepEqual(met(1), ['bluet', 'chaser', 'demoiselle', 'emerald', 'hawker', 'redEyed', 'spreadwing', 'whiteface', 'yellowWinged', 'youngDarter'])
  assert.deepEqual(met(2), ['blackDarter', 'redDarter'])
  assert.deepEqual(met(3), [undefined])
  // Nobody turns up without a place to sit, and there are never more of a kind than live there.
  for (let i = 0; i < 50; i++) {
    assert.ok(!['whiteface', 'demoiselle'].includes(pick(fair, 0, 0, { stalk: 9 }, i / 50).id))
    assert.notEqual(pick(fair, 0, 0, all, i / 50, id => id === 'bluet' ? 6 : 0).id, 'bluet')
  }
  assert.equal(pick(fair, 0, 0, {}, .5), undefined)
})

test('they have their real size, and every stroke of a wing stays on the picture', () => {
  for (const d of dragonflies) {
    assert.ok(d.length > .03 && d.length < .078 && d.span > d.length && d.span < .11, d.id)
    const g = dragonflyBody(d)
    g.computeBoundingBox()
    const { min: low, max: high } = g.boundingBox
    assert.ok(abs(high.z - low.z - 1) < .03 && high.x < .12, d.id)
    for (const name of ['position', 'normal', 'color']) assert.equal(g.attributes[name].count, g.attributes.position.count)
    assert.ok(g.attributes.position.count < 2400)
  }
  // The picture reaches a little beyond both ends of a wing of one unit.
  const wing = wingGeometry(), xs = Array.from({ length: wing.attributes.position.count }, (_, i) => wing.attributes.position.getX(i))
  assert.ok(min(...xs) < 0 && max(...xs) > 1 && max(...xs) < 1.1)
  // Seen from above the wings show their upper side, or the sun would light them from below.
  const p = wing.attributes.position, side = wing.attributes.wing, at = i => new T.Vector3(p.getX(i) * side.getX(i), 0, p.getZ(i))
  for (let i = 0; i < p.count; i += 3) assert.ok(at(i + 1).sub(at(i)).cross(at(i + 2).sub(at(i))).y > 0)
  const pad = padGeometry(), q = pad.attributes.position, corner = i => new T.Vector3().fromBufferAttribute(q, i)
  for (let i = 0; i < q.count; i += 3) assert.ok(corner(i + 1).sub(corner(i)).cross(corner(i + 2).sub(corner(i))).y > 0)
  for (const g of [stemGeometry(true), stemGeometry(false), pad]) assert.ok(g.attributes.position.count < 100)
  // The dry stem is no pole: a few millimetres thick at every height.
  const stem = stemGeometry(false).attributes, heights = new Map()
  for (let i = 0; i < 54; i++) heights.set(stem.position.getY(i).toFixed(1), [...heights.get(stem.position.getY(i).toFixed(1)) ?? [], stem.position.getX(i)])
  for (const [y, xs] of heights) assert.ok(max(...xs) - min(...xs) < .005, `${max(...xs) - min(...xs)} m at ${y}`)
})

test('everybody finds the same seats: stalks at the bank, leaves only among the lilies', () => {
  const [x, z] = [541, -122], seats = places.around(x, z, 22), again = field().around(x, z, 22)
  assert.deepEqual(seats, again)
  assert.ok(seats.length > 25)
  for (const spot of seats) {
    const lake = water(spot.x, spot.z)
    if (spot.sort === 'pad') {
      assert.ok(lifeAt(spot.x, spot.z, 0) >= .22 && spot.y > lake.level && spot.y < lake.level + .02)
      assert.ok(spot.size > .05 && spot.size < .13)
      continue
    }
    const [a, y, b] = seatOf(spot)
    assert.ok(spot.high > .25 && spot.high < 1.1 && y > spot.y + .2 && hypot(a - spot.x, b - spot.z) < .3)
    assert.equal(spot.y, lake ? lake.level : ground(spot.x, spot.z))
  }
  // Nothing stands where something else does already.
  assert.ok(field({ free: () => false }).around(x, z, 22).every(spot => water(spot.x, spot.z)))
  // Where nothing grows they sit on the ground.
  const stones = field({ free: () => false, bare: () => true }).around(x, z, 22).filter(spot => spot.sort === 'bare')
  assert.ok(stones.length > 6 && stones.every(spot => spot.y === ground(spot.x, spot.z) && water.shore(spot.x, spot.z)))
  // No water, no seats, and the brook has its own.
  assert.equal(places.around(100, 700, 22).length, 0)
  assert.ok(places.around(326, -60, 15).filter(spot => spot.sort === 'leaf').length > 8)
})

test('a kind turns up where it was photographed', () => {
  for (const [kind, x, z, sort] of finds) {
    assert.ok(known.get(kind).sits.includes(sort), kind)
    const own = places.around(x, z, 16).filter(spot => spot.kind === kind)
    assert.ok(own.length >= 3 && own.every(spot => spot.sort === sort), `${kind} ${x} ${z}: ${own.length} seats`)
    let there = 0
    for (let seed = 1; seed <= 20; seed++) there += visit(x + 2, z + 3, { seed }).life.list.some(b => b.sort.id === kind)
    assert.ok(there >= 8, `${kind} ${x} ${z}: ${there} of 20 visits`)
  }
})

test('chasers and darters come back to their post, and damselflies stay low', () => {
  let back = 0, away = 0, high = 0
  for (let seed = 1; seed < 9; seed++) {
    const { life, run } = visit(1502, -700, { seed }), was = new Map()
    run(60, () => {
      for (const b of life.list) {
        const lake = water(b.x, b.z)
        assert.ok([b.x, b.y, b.z, b.yaw, b.pitch, b.roll, b.fore, b.hind, b.sweep].every(Number.isFinite))
        if (lake) assert.ok(b.y >= lake.level, `${b.sort.id} under water`)
        if (b.mode === 'fly' && b.sort.narrow && lake) high = max(high, b.y - lake.level)
        const old = was.get(b)
        // No leaps: even a hawker stays under eight metres a second.
        if (old) assert.ok(hypot(b.x - old.x, b.y - old.y, b.z - old.z) < 9 / 60, `${b.sort.id} ${b.mode} leaps`)
        if (old?.mode === 'sally' && b.mode === 'sit') back += b.seat === old.seat
        if (old?.mode === 'sit' && b.mode === 'fly' && b.sort.life === 'post') away++
        was.set(b, { x: b.x, y: b.y, z: b.z, mode: b.mode, seat: b.seat })
      }
    })
  }
  assert.ok(back > 40 && away > 8 && back > 1.5 * away, `${back} back, ${away} on to another`)
  assert.ok(high < 1.6, `a damselfly ${high} m above the water`)
})

test('a hawker flies its beat along the water and not over the fields', () => {
  let flown = 0, over = 0
  for (let seed = 1; seed < 40 && flown < 60 * 60; seed++) {
    const { life, run, s } = visit(541, -122, { seed })
    run(30, () => {
      for (const b of life.list) if (b.mode === 'beat') {
        flown++
        over += !!(water(b.x, b.z) ?? water.shore(b.x, b.z))
        assert.ok(hypot(b.x - s.x, b.z - s.z) < range.keep)
        assert.ok(b.y - 14 < 60)
      }
    })
  }
  assert.ok(flown > 600 && over > .97 * flown, `${over} of ${flown}`)
})

test('somebody who strides up drives them off, and somebody who creeps does not', () => {
  const come = (speed, crouch) => {
    let left = 0, all = 0
    for (let seed = 1; seed < 16; seed++) {
      const { life, s } = visit(541, -122, { seed }), b = life.list.find(b => b.mode === 'sit' && b.sort.life === 'post' && hypot(b.x - s.x, b.z - s.z) > 4)
      if (!b) continue
      // It would stay for ever.
      for (const other of life.list) other.rest = Infinity
      all++
      s.crouch = crouch
      for (let t = 0; t < 30 && hypot(b.x - s.x, b.z - s.z) > 1.1 && b.mode === 'sit'; t += 1 / 60) {
        const d = hypot(b.x - s.x, b.z - s.z)
        s.x += (b.x - s.x) / d * speed / 60
        s.z += (b.z - s.z) / d * speed / 60
        life.step(s, 1 / 60)
      }
      left += b.mode !== 'sit'
    }
    return [left, all]
  }
  const [quick, all] = come(1.6, 0), [slow] = come(.6, 1)
  assert.ok(all > 8 && quick === all && slow === 0, `${quick} and ${slow} of ${all}`)
})

test('no way leads through a house or into a face, and reduced motion keeps them seated', () => {
  const walls = visit(1502, -700, { clear: () => false })
  walls.run(40, () => assert.ok(walls.life.list.every(b => b.mode === 'sit')))
  const calm = visit(1502, -700, { reduced: true })
  calm.run(40, () => assert.ok(calm.life.list.filter(b => b.sort.life !== 'beat').every(b => b.mode === 'sit')))
  const { life, s, run } = visit(541, -122, { seed: 3 })
  run(90, () => {
    const eye = ground(s.x, s.z) + 1.7
    for (const b of life.list) if (b.mode !== 'sit' && b.mode !== 'leave') assert.ok(hypot(b.x - s.x, b.y - eye, b.z - s.z) > .45)
  })
})

test('the air clears when the weather turns, and away from the water nothing is worked out', () => {
  const { life, s } = visit(541, -122)
  assert.ok(life.list.length > 8)
  s.weather = 'rain'
  life.step(s, 1 / 60)
  assert.equal(life.list.length, 0)
  assert.ok(life.seats.length > 20, 'the stalks stay')
  s.weather = 'clear'
  s.x = 100
  s.z = 700
  life.step(s, 1 / 60)
  assert.equal(life.list.length + life.seats.length, 0)
  assert.equal(life.step(s, 1 / 60), false)
  assert.equal(life.step({ ...s, mode: 'orbit' }, 1 / 60), false)
})

test('the first pond uses prepared body, wing, stem and coloured lily pad programs', () => {
  const scene = new T.Scene(), show = dragonflyView(scene), { life } = visit(541, -122)
  const samples = show.prepare()
  assert.equal(samples.length, 4)
  assert.ok(samples.every(m => !m.visible && m.count === 0))
  const keys = samples.map(m => [m.material, programKind(m)])
  const pad = samples.find(m => m.name === 'leaves')
  const colours = pad.instanceColor
  assert.ok(colours)
  show(life, 1, new T.PerspectiveCamera())
  assert.equal(pad.instanceColor, colours)
  for (const mesh of scene.children[0].children) {
    assert.ok(keys.some(([m, kind]) => m === mesh.material && kind === programKind(mesh)), mesh.name)
  }
})

test('only what is in view is drawn, and leaves to sit on only in July', () => {
  const scene = new T.Scene(), show = dragonflyView(scene), { life, s } = visit(541, -122), group = scene.children[0]
  const camera = new T.PerspectiveCamera(60, 1.6), drawn = name => group.children.filter(m => m.visible && (!name || m.name === name)).reduce((n, m) => n + m.count, 0)
  const look = pitch => {
    camera.position.set(s.x, ground(s.x, s.z) + 40, s.z)
    camera.rotation.set(pitch, 0, 0, 'YXZ')
    camera.updateMatrixWorld()
    return camera
  }
  show(life, 1, look(-Math.PI / 2))
  // A body and its wings each.
  assert.equal(drawn('body') + drawn('wings'), 2 * life.list.length)
  const seats = life.seats.filter(spot => spot.sort !== 'stalk').length
  assert.equal(drawn('leaves'), seats)
  assert.ok(seats > 5)
  assert.equal(drawn('stalks'), life.seats.length - seats)
  show(life, 2, look(-Math.PI / 2))
  assert.equal(drawn('leaves'), 0)
  assert.equal(drawn('stalks'), life.seats.length - seats)
  show(null, 1, camera)
  assert.equal(drawn(), 0)
  // The words that the wings are fitted into are still in the shader of three.js.
  const wings = group.children.find(m => m.name === 'wings').material, { vertexShader, fragmentShader } = T.ShaderLib.lambert, shader = { vertexShader, fragmentShader }
  wings.onBeforeCompile(shader)
  for (const part of ['objectNormal = vec3(-wing.x', 'transformed = vec3(wing.x', 'vMapUv = vec2(uv.x']) assert.ok(shader.vertexShader.includes(part), part)
  assert.ok(shader.fragmentShader.includes('*= vVeil'))
})

test('a splash sends a resting dragonfly off its perch', () => {
  const { life, run } = visit(541, -122)
  const b = life.list.find(b => b.mode === 'sit')
  life.disturb({ x: b.x, y: b.y, z: b.z, radius: 1.2, kind: 'impact' })
  run(.02)
  assert.ok(['fly', 'leave'].includes(b.mode))
})
