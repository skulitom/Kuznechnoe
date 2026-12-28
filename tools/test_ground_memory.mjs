import test from 'node:test'
import assert from 'node:assert/strict'
import { settleSnow, snowCoverGLSL } from '../src/snowCover.js'
import { atmosphere, outdoorMaterials } from '../src/atmosphere.js'
import * as T from 'three'
import { grassTrail } from '../src/grassTrail.js'
import { groundMemory } from '../src/groundMemory.js'
import { snowPlay, maxPrints, printLife } from '../src/snowPlay.js'
import { sandPrints, sandLife } from '../src/sandPrints.js'

function yard(season) {
  const s = { mode: 'walk', season, x: 100, z: 100, yaw: 0, jump: 0 }
  const player = { surface: () => 1, snowGround: () => 1, waterAt: () => false }
  const snow = snowPlay(s, player), sand = sandPrints(s, player, () => 'sand')
  let time = 1000000
  return { s, play: season === 3 ? snow : sand, memory: groundMemory(s, snow, sand, { now: () => time }), wait(t) { time += t * 1000 } }
}

test('boots and paws outlast a reload in their own season without extending their lifetime', () => {
  for (const [season, life] of [[3, printLife], [1, sandLife]]) {
    const { s, play, memory, wait } = yard(season)
    play.step(.1)
    s.x++
    play.step(.1)
    play.paws.prints.push({ x: 100, z: 100, yaw: .25, side: -1, born: play.paws.time })
    const record = JSON.parse(JSON.stringify(memory.keep()))
    assert.equal(record.boots.length, 1)
    wait(life / 2)
    assert.deepEqual(memory.keep(), record)
    memory.fresh()
    assert.equal(play.prints.length + play.paws.prints.length, 0)
    memory.restore(record)
    assert.deepEqual(memory.keep(), record)
    assert.ok(play.prints[0].born < 0 && play.paws.prints[0].born < 0)
    play.step(life / 2 + .1)
    assert.equal(play.prints.length + play.paws.prints.length, 0)
    wait(life)
    memory.restore(record)
    assert.equal(play.prints.length + play.paws.prints.length, 0)
  }
})

test('a town cannot restore unbounded, malformed, future or wrong-season footprints', () => {
  const { play, memory } = yard(3)
  const stamp = [100, 100, 0, 1, 1000000]
  memory.restore({ winter: false, boots: [stamp] })
  assert.equal(play.prints.length, 0)
  memory.restore({ winter: true, boots: Array(maxPrints + 50).fill(stamp),
    paws: [null, [1], [1, 2, 0, 0, 1000000], [1, 2, 0, 1, 1100000], [1e8, 2, 0, 1, 1000000]] })
  assert.equal(play.prints.length, maxPrints)
  assert.equal(play.paws.prints.length, 0)
})

test('grass far from the camera keeps settling without repainting the new view', () => {
  const trail = grassTrail(new T.Scene())
  const s = { mode: 'walk', season: 1, x: 0, z: 0 }
  const step = dt => trail.step(dt, s, {}, [], false)
  step(.05)
  s.x = .5
  step(.05)
  const first = trail.uniforms.bends.value[0]
  assert.equal(first.z, 1)
  s.x = 200
  trail.draw([s], { x: 200, z: 0 })
  for (let i = 0; i < 10; i++) assert.equal(step(.05), false)
  assert.ok(first.z > 0 && first.z < 1)
  // A fixed camera can be away from the player. Use the lens position
  // and include a bend pressing a stem just inside the 18 m boundary.
  trail.draw([s], { x: 0, z: 18.77 })
  assert.equal(step(.05), true)
  s.x += .5
  assert.equal(step(.79), true)
  assert.equal(step(.02), true, 'the last local stem straightens even with a distant bend left')
  assert.equal(first.z, 0)
  assert.equal(step(.1), false)
  trail.draw([s], { x: 200, z: 0 })
  assert.equal(step(.1), true)
  assert.equal(step(1.4), true)
  assert.equal(step(.05), false)
})

test('separate crossings wear a grassy path shared with friends, including under reduced motion', () => {
  const scene = new T.Scene(), { paths, step, uniforms } = grassTrail(scene)
  const s = { mode: 'walk', season: 1, x: 0, z: 0 }, friend = { x: 0, z: 0 }
  const H = (x, z) => 10 + .1 * x - .03 * z
  paths.bind(H, (x, z) => x < 8)
  const sheet = scene.getObjectByName('worn paths')
  assert.equal(paths.sheet, sheet)
  assert.equal(sheet.visible, false)
  const draw = others => step(.1, s, {}, others, true)
  for (let i = 0; i <= 20; i++) {
    s.x = i * .5
    draw([])
  }
  assert.ok(paths.keep().length > 10)
  assert.ok(paths.keep().every(([i, j, n]) => i < 16 && j === 0 && n === 1))
  assert.equal(sheet.visible, false)
  for (let i = 0; i <= 20; i++) {
    friend.x = i * .5
    draw([friend])
  }
  assert.ok(sheet.visible)
  const density = () => Math.max(...uniforms.wearMap.value.image.data)
  const once = density()
  assert.ok(once > 0)
  const pos = sheet.geometry.attributes.position
  for (let i = 0; i < pos.count; i++)
    assert.ok(Math.abs(pos.getY(i) - H(pos.getX(i), pos.getZ(i)) - .017) < .001)
  for (let i = 20; i >= 0; i--) {
    s.x = i * .5
    draw([])
  }
  assert.ok(density() > once)
  s.season = 3
  draw([])
  assert.ok(!sheet.visible)
  const rows = paths.keep()
  paths.restore()
  s.season = 1
  draw([])
  assert.ok(!sheet.visible)
  paths.restore(rows)
  draw([])
  assert.ok(sheet.visible)
  s.x = 100 // warp
  draw([])
  assert.ok(!sheet.visible)
  assert.deepEqual(paths.keep(), rows)
})

test('worn path storage is bounded and skips jumps, roads and malformed records', () => {
  const { paths, step } = grassTrail(new T.Scene())
  paths.bind(() => 0, () => true)
  const s = { mode: 'walk', season: 1, x: 0, z: 0, jump: .5 }
  for (let i = 0; i < 10; i++) {
    s.z += .5
    step(.1, s, {}, [], false)
  }
  assert.deepEqual(paths.keep(), [])
  paths.restore([null, [3, 5], [1, 1, -1], [1, 1, 6], [9999, 1, 2]])
  assert.deepEqual(paths.keep(), [])
  paths.restore(Array.from({ length: 5000 }, (_, i) => [i, 0, 3]))
  assert.equal(paths.keep().length, 2048)
})

test('snow settles, fills footprints, survives a reload and melts slowly without changing season', () => {
  const { s, play, memory } = yard(3)
  s.weather = 'snow'
  play.step(.05)
  s.x++
  play.step(.1)
  assert.ok(play.prints.length)
  assert.ok(settleSnow(s, 24))
  assert.equal(s.freshSnow, .5)
  const kept = memory.keep()
  memory.fresh()
  assert.equal(s.freshSnow, 0)
  memory.restore(kept)
  assert.equal(s.freshSnow, .5)
  settleSnow(s, 99)
  assert.equal(s.freshSnow, 1)
  play.step(40)
  assert.equal(play.prints.length, 0)
  s.weather = 'clear'
  settleSnow(s, 40)
  assert.ok(s.freshSnow > .7 && s.freshSnow < 1)
  s.weather = 'rain'
  settleSnow(s, 60)
  assert.equal(s.freshSnow, 0)
  assert.equal(s.season, 3)
  memory.restore({ powder: 1001 })
  assert.equal(s.freshSnow, 0)
})

test('the weather adds powder before lighting on ground and roads, leaving indoor surfaces alone', () => {
  const climate = atmosphere(), outside = outdoorMaterials(climate)
  for (const [key, expected] of [['terrain', true], ['unpaved', true], ['cabin', false], ['CITY_ASPHALT', true]]) {
    const mat = new T.MeshLambertMaterial()
    if (key === 'CITY_ASPHALT') mat.defines = { CITY_ASPHALT: 1 }
    else mat.userData[key] = true
    outside.prepare(mat)
    const shader = { ...T.ShaderLib.lambert, uniforms: {} }
    mat.onBeforeCompile(shader)
    assert.equal(shader.fragmentShader.includes(snowCoverGLSL), expected)
    if (expected) assert.equal(shader.uniforms.freshSnow, climate.freshSnow)
  }
})
