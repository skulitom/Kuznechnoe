import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { foodIds } from '../src/foodPlan.js'
import { pits, sandcastles, sandPoint, sandStyle } from '../src/sandcastles.js'
import { sandcastleView } from '../src/sandcastleView.js'
import { position } from '../src/walkParty.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const H = sampler(readHeights()), town = readTown()
const { sin, cos } = Math
function setup(site = 0, options = {}) {
  const [x, z, a] = pits[site].at
  const s = { mode: 'walk', x: x - 1.94 * sin(a), z: z + 1.94 * cos(a), yaw: -a, pitch: .62,
    jump: 0, season: 1, crouch: 0, immersion: 0, fling: Infinity }
  const player = { surface: H, climbing: false }, sounds = []
  const play = sandcastles({ s, player, H, sound: cue => sounds.push(cue), ...options })
  const pose = () => JSON.parse(JSON.stringify(position(s, player)))
  return { s, player, sounds, play, pose }
}
test('all three pits are reachable and the beach pit leaves with the summer fittings', () => {
  for (const [i, pit] of pits.entries()) {
    const { s } = setup(i)
    const player = walker(town, s, true, H, H)
    const game = sandcastles({ s, player, H })
    const [x, z, a] = pit.at
    let approaches = 0
    for (let j = 0; j < 12; j++) {
      const angle = a + j * Math.PI / 6
      Object.assign(s, { x: x - 2.14 * sin(angle), z: z + 2.14 * cos(angle), yaw: -angle })
      if (player.start(s.x, s.z, 0).error) continue
      assert.equal(game.target()?.site, i)
      s.season = 3
      assert.equal(!!game.target(), !pit.summer)
      s.season = 1
      s.yaw += Math.PI
      assert.equal(game.target(), undefined)
      approaches++
    }
    assert.ok(approaches >= 3, `only ${approaches} available approaches at pit ${i}`)
  }
})

test('host and guest fill different corners even when building at once, and keep their tools', () => {
  const pending = [], updates = []
  const a = setup(0, { send: text => updates.push(text) })
  const b = setup(0, { guest: () => true, slot: () => 1, ask: text => !!pending.push(text) })
  b.s.food = 'pail-blue'
  b.s.foodLeft = 1
  for (let i = 0; i < 2; i++) {
    a.s.food = i ? 'truck-yellow' : null
    a.s.foodLeft = i
    const what = a.play.target(), same = b.play.target()
    assert.equal(what.i, same.i)
    assert.ok(b.play.use(same) && a.play.use(what))
    assert.ok(a.play.requested(pending.shift(), b.pose(), 1))
    for (const text of updates.splice(0)) assert.ok(b.play.match(text))
    assert.equal(a.play.row(), b.play.row())
    assert.equal(b.play.cells.filter(Boolean).length, 2 * i + 2)
  }
  assert.equal(b.play.target().i, 4)
  assert.ok(b.play.use(b.play.target()) && a.play.requested(pending.shift(), b.pose(), 1))
  b.play.match(updates.shift())
  assert.equal(a.play.cells.filter(n => n === 6).length, 3)
  assert.equal(b.s.food, 'pail-blue')
  assert.equal(b.s.foodLeft, 1)
  assert.ok(a.play.cells.includes(1))
  assert.equal(a.play.cells.filter(n => sandStyle(n).kind === 'truck').length, 1)
  // One last chance to dress a mound, with no way to overwrite a friend's sculpted work.
  assert.ok(a.play.use(a.play.target()))
  assert.equal(a.play.target(), undefined)
  assert.equal(a.sounds.length, 6)
  assert.ok(b.play.match(updates.shift()))
  assert.ok(b.play.match(a.play.row()))
  assert.equal(b.sounds.length, 6)
  const late = setup()
  assert.ok(late.play.match(a.play.row()))
  assert.equal(late.play.row(), a.play.row())
  assert.deepEqual(late.sounds, [])
  late.play.fresh()
  assert.ok(late.play.cells.every(n => !n))
})

test('refuse remote reaches, invalid records and unrelated items without spending anything', () => {
  const { play, s, pose } = setup(1)
  const original = play.row()
  for (const invalid of ['{}', '[]', 'x', 42, JSON.stringify(Array(15).fill(14)), original.replace('0', '-1'), original.replace('0', '1.5')])
    assert.ok(!play.match(invalid))
  for (const site of [1, '', '2', '0', '3', '1 2', '11'])
    assert.ok(!play.requested(site, pose(), 1))
  for (const change of [{ y: Infinity }, { climbing: true }, { seatYaw: 0 }, { food: foodIds.indexOf('alenka') }, { food: '0' }, { x: s.x + 6 }])
    assert.ok(!play.requested('1', { ...pose(), ...change }, 2))
  const target = play.target()
  s.food = 'alenka'
  assert.ok(!play.target() && !play.use(target))
  assert.equal(play.row(), original)
  s.food = 'truck-red'
  assert.equal(play.target().kind, 'truck')
  s.pitch = -.15
  assert.equal(play.target(), undefined)
})

test('one batch per visible pit, only a new contribution grows, with stable geometry once finished', () => {
  const scene = new Scene(), show = sandcastleView(scene, H, false)
  const { play } = setup()
  const eye = sandPoint(pits[0], 0, H)
  const render = time => show(play, 1, eye, null, time)
  assert.ok(!render(1))
  assert.equal(scene.children.length, 0)
  play.use(play.target())
  assert.ok(render(1.1))
  const mesh = scene.children[0], low = mesh.geometry
  low.computeBoundingBox()
  const first = low.boundingBox.max.y
  assert.ok(!render(1.6))
  low.computeBoundingBox()
  assert.ok(low.boundingBox.max.y > first + .3)
  play.match(JSON.stringify([5, 2, 3, 10, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]))
  render(2)
  render(3)
  const { geometry } = mesh
  assert.equal(scene.children.length, 1)
  assert.ok(geometry.attributes.position.count < 30000)
  for (const attribute of Object.values(geometry.attributes)) assert.ok(attribute.array.every(Number.isFinite))
  render(4)
  assert.equal(mesh.geometry, geometry)
  show(play, 3, eye, () => eye.y + .43, 5)
  assert.ok(mesh.position.y >= eye.y + .42)
  play.fresh()
  render(6)
  assert.ok(!mesh.visible)
})

test('crossing the draw distance reuses the finished castle but catches up on work done away', () => {
  const scene = new Scene(), show = sandcastleView(scene, H, false)
  const { play } = setup()
  const [x, z] = pits[0].at
  const render = (distance, time) => show(play, 1, { x: x + distance, z }, null, time)
  render(67, 0)
  play.use(play.target())
  assert.ok(render(67, .1))
  const mesh = scene.children[0], { geometry } = mesh
  geometry.computeBoundingBox()
  const first = geometry.boundingBox.max.y
  assert.ok(!render(69, .2) && !mesh.visible)
  assert.ok(!render(67, .3) && mesh.visible)
  assert.ok(mesh.geometry === geometry)
  geometry.computeBoundingBox()
  assert.ok(geometry.boundingBox.max.y > first + .3)

  render(69, 1)
  play.use(play.target())
  assert.ok(!render(67, 2) && mesh.visible)
  assert.ok(mesh.geometry !== geometry)
  assert.ok(mesh.geometry.attributes.position.count > geometry.attributes.position.count)
  render(69, 3)
  play.fresh()
  assert.ok(!render(67, 4) && !mesh.visible)
  render(69, 5)
  assert.ok(!render(67, 6) && !mesh.visible)
})
