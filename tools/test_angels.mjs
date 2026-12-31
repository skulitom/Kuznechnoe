// Snow angels: where one fits, how it grows, and who else sees it.
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import * as T from 'three'
import { across, angelField, armAngle, eyesOf, lies, most, neck, readAngel, soles, steps, strokes, writeAngel } from '../src/angelPlan.js'
import { angelPlay, fallTime, strokeTime } from '../src/angels.js'
import { angelView } from '../src/angelView.js'
import { forageSounds } from '../src/forageSound.js'
import { choose } from '../src/offers.js'
import { trailWalker } from '../src/trailWalker.js'
import { walker } from '../src/walk.js'
import { invitation, position, readPosition, walkParty } from '../src/walkParty.js'
import { installCanvas } from './pageParts.mjs'

const { hypot, abs, PI } = Math
installCanvas()

const lake = [5, [[-60, -60], [60, -60], [60, 60], [-60, 60]], []]
// Somebody on a frozen lake, looking down at the snow.
function lying({ season = 3, x = 0, z = 0, yaw = 0, buildings = [], height = () => 5, ...rest } = {}) {
  const s = { mode: 'walk', x, z, yaw, pitch: .8, season, jump: 0, crouch: 0 }, heard = [], sent = [], asked = [], puffs = []
  const player = walker({ buildings, lakes: [lake] }, s, true, height, height)
  player.start(x, z, yaw, false, true)
  s.pitch = .8
  const play = angelPlay({ s, player, sound: kind => heard.push(kind), send: text => sent.push(text), ask: text => asked.push(text), puff: at => puffs.push(at), ...rest })
  const run = (time, right = 0, back = 0) => { for (let t = 0; t < time - 1e-6; t += .05) { player.step(.05, right, back, false); play.step(.05) } }
  return { s, player, play, heard, sent, asked, puffs, run }
}
const making = fallTime + 2 * strokeTime + .3

test('looking down at fresh snow offers a fall into it, and nowhere else', () => {
  const on = lying()
  assert.ok(on.play.target(), 'the frozen lake')
  assert.ok(!lying({ season: 0 }).play.target(), 'no snow')
  for (const change of [{ pitch: .3 }, { food: 'mishka' }, { seat: {} }, { jump: .2 }, { mode: 'map' }, { onShoulders: true }, { binoculars: true }, { swimming: true }]) {
    const t = lying()
    Object.assign(t.s, change)
    assert.ok(!t.play.target(), JSON.stringify(change))
  }
  assert.ok(!lying({ soft: () => false }).play.target(), 'a road or a floor')
  assert.ok(!lying({ height: x => 5 + .5 * x, x: 80 }).play.target(), 'a slope')
  assert.ok(lying({ height: x => 5 + .02 * x, x: 80 }).play.target(), 'a yard that is nearly level')
  assert.ok(!lying({ friends: () => [{ slot: 2, x: 0, z: 1 }] }).play.target(), 'not onto a friend')
  assert.ok(!lying({ fires: () => [{ x: .4, z: .8 }] }).play.target(), 'nor into a campfire')
})

test('it is offered last, after everything else that is there', () => {
  const snow = { kind: 'snow', off: Infinity }
  assert.equal(choose([() => snow]).kind, 'snow')
  assert.equal(choose([() => ({ kind: 'friend', off: .5 }), () => snow]).kind, 'friend')
})

test('there has to be room for the arms, or it turns a little', () => {
  const wall = (x, z, w, d) => [2, [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]]]
  const straight = lying().play.target()
  assert.ok(abs(straight.angel.yaw) < .01)
  // A wall right behind.
  const turned = lying({ buildings: [wall(0, 2.2, 3, .5)] }).play.target()
  assert.ok(turned && abs(turned.angel.yaw) > .9, 'away from the wall')
  const boxed = [wall(0, 2, 3, .4), wall(0, -2, 3, .4), wall(2, 0, .4, 3), wall(-2, 0, .4, 3)]
  assert.ok(!lying({ buildings: boxed }).play.target(), 'too narrow')
  assert.equal(lies({ x: 0, z: 0, yaw: 0 }, () => undefined), undefined)
})

test('falling, two strokes, and up again beside the finished angel', () => {
  const t = lying(), { s, play } = t, feet = { x: s.x, z: s.z }
  assert.ok(play.use())
  assert.ok(s.seat.lying && s.seat.snow)
  t.run(making)
  assert.equal(play.list.length, 1)
  const [angel] = play.list
  assert.deepEqual([angel.arm, angel.leg, angel.rub], [steps, steps, 4])
  assert.equal(s.sweep, 0, 'the arms come to rest')
  assert.ok(hypot(across(angel, 0, soles - neck).x - feet.x, across(angel, 0, soles - neck).z - feet.z) < .02, 'the heels stay where they were')
  assert.ok(hypot(eyesOf(angel).x - s.x, eyesOf(angel).z - s.z) < .02)
  assert.equal(t.heard.filter(k => k === 'flop').length, 1)
  assert.equal(t.heard.filter(k => k === 'sweep').length, 4)
  assert.deepEqual([...new Set(t.heard)].filter(kind => !forageSounds.includes(kind)), [], 'every sound exists')
  assert.equal(t.puffs.length, 4)
  // Lying still costs nothing.
  assert.equal(play.step(.05), false)
  t.player.toggleSeat()
  t.run(.5)
  assert.ok(!s.seat)
  const past = across(angel, 0, soles)
  assert.ok(hypot(s.x - past.x, s.z - past.z) < .8 && !play.list.some(a => hypot(s.x - a.x, s.z - a.z) < 1.4), 'past the feet, not on the wings')
  assert.ok(abs(Math.cos(s.yaw - angel.yaw) + 1) < .01 && s.pitch > .6, 'looking back down at it')
  assert.ok(!play.target(), 'not on top of the last one')
})

test('holding on keeps sweeping, sideways too, and a step gets up', () => {
  for (const more of ['press', 'keys']) {
    const t = lying()
    t.play.use()
    t.run(making)
    if (more === 'press') assert.ok(t.play.press())
    t.run(strokeTime * 1.4, more === 'keys' ? 1 : 0)
    assert.ok(t.s.sweep > 0 && t.s.seat, more)
    t.play.release()
    t.run(strokeTime + .2)
    assert.equal(t.s.sweep, 0, 'the stroke is finished')
    assert.equal(t.heard.filter(k => k === 'sweep').length, 8, 'one sound each way')
    assert.equal(t.play.list[0].rub, 8, more)
    t.play.press()
    t.run(20)
    assert.equal(t.play.list[0].rub, strokes, 'there is only so much snow')
    t.play.release()
    t.run(.05, 0, -1)
    assert.ok(!t.s.seat, 'forward gets up')
    t.run(.3)
    assert.equal(t.play.press(), false)
  }
})

test('getting up at once leaves only what was made', () => {
  const early = lying()
  early.play.use()
  early.run(.3)
  early.player.toggleSeat()
  early.run(.3)
  assert.equal(early.play.list.length, 0, 'never touched the snow')
  const half = lying()
  half.play.use()
  half.run(fallTime + .5)
  half.player.toggleSeat()
  half.run(.3)
  assert.ok(half.play.list[0].arm > 2 && half.play.list[0].arm < steps)
  assert.deepEqual(readAngel(half.sent.at(-1)), half.play.list[0], 'friends have the same')
})

test('angels are written, checked and kept apart', () => {
  const angel = { x: -849.51, z: -1401.35, yaw: 2.793, arm: 20, leg: 20, rub: 4 }
  assert.deepEqual(readAngel(writeAngel(angel)), angel)
  assert.equal(readAngel(writeAngel({ ...angel, yaw: 2.793 + 4 * PI })).yaw, 2.793)
  for (const bad of ['', null, 5, 'x', '1 2 3', '1 2 9 1 1 1', '1 2 3 21 1 1', '1 2 3 1 1 99', '1e5 2 3 1 1 1', '1 2 3 1 1 1 1', '99999 2 3 1 1 1']) assert.equal(readAngel(bad), undefined, String(bad))
  const field = angelField()
  assert.ok(field.add({ ...angel, arm: 3, leg: 3, rub: 0 }))
  assert.ok(field.add(angel) && !field.add({ ...angel, arm: 5 }), 'it only grows')
  assert.equal(field.list.length, 1)
  assert.ok(field.near(angel.x, angel.z, .5) && !field.near(angel.x + 4, angel.z, .5))
  for (let i = 0; i < most + 5; i++) field.add({ ...angel, x: i * 5 })
  assert.equal(field.list.length, most)
  assert.ok(!field.near(angel.x, angel.z, 1), 'the oldest is snowed over')
  field.clear()
  assert.equal(field.list.length, 0)
})

test('a thaw gets them up and hides the angels until the next snow', () => {
  const t = lying()
  t.play.use()
  t.run(making)
  t.s.season = 0
  t.run(.2)
  assert.ok(!t.s.seat)
  assert.equal(t.play.list.length, 0)
  t.s.season = 3
  t.run(.2)
  assert.equal(t.play.list.length, 1)
  t.play.fresh()
  assert.deepEqual([t.play.list, t.play.news()], [[], []], 'a new morning')
})

test('friends share one field, and a visit leaves your own alone', () => {
  const host = lying()
  let away = true
  const guest = lying({ x: 20, guest: () => away })
  guest.play.restore([writeAngel({ x: 1, z: 1, yaw: 0, arm: 9, leg: 9, rub: 1 }), 'nonsense', 7])
  assert.equal(guest.play.list.length, 0, 'your own snow is at home')
  guest.play.use()
  guest.run(making)
  assert.ok(guest.asked.length >= 4 && guest.asked.length < 40 && !guest.sent.length)
  const pose = { x: guest.s.x, z: guest.s.z }
  assert.equal(host.play.requested(guest.asked.at(-1), { x: 50, z: 50 }), false, 'only somebody who is there')
  assert.equal(host.play.requested('nonsense', pose), false)
  for (const text of guest.asked) assert.ok(host.play.requested(text, pose))
  assert.deepEqual(host.play.list, guest.play.list)
  host.play.use()
  host.run(making)
  for (const text of host.play.news()) guest.play.receive(text)
  assert.equal(guest.play.list.length, 2)
  away = false
  guest.play.step(.05)
  assert.deepEqual(guest.play.list.map(a => a.x), [1], 'back home')
  // After a refresh.
  const again = lying()
  again.play.restore(host.play.news())
  assert.deepEqual(again.play.list, host.play.list)
  again.play.restore('nonsense')
})

test('somebody who joins from summer finds the angels when winter arrives', () => {
  const t = lying({ season: 1, guest: () => true })
  t.play.receive('1 2 0 20 20 4')
  t.run(.2)
  t.s.season = 3
  t.run(.2)
  assert.equal(t.play.list.length, 1)
  t.s.season = 0
  t.run(.2)
  assert.equal(t.play.list.length, 0, 'under the grass')
})

test('a friend is heard falling and sweeping', () => {
  const others = [{ slot: 2, x: 8, z: 0 }], t = lying({ friends: () => others })
  t.run(.2)
  assert.deepEqual(t.heard, [])
  for (const sweep of [0, .3, .8, 1, .6, 0, 0, .4]) {
    others[0] = { slot: 2, x: 8, z: 0, lying: true, sweep }
    t.play.step(.05)
  }
  assert.deepEqual(t.heard, ['flop', 'sweep', 'sweep', 'sweep'])
})

test('a new visitor falls in fresh snow even if the last one was still sweeping', () => {
  const others = [], t = lying({ friends: () => others })
  for (const visit of [{}, {}]) for (const sweep of [0, .5, 1]) {
    others[0] = { slot: 2, visit, x: 8, z: 0, lying: true, sweep }
    t.play.step(.05)
  }
  assert.deepEqual(t.heard, ['flop', 'sweep', 'flop', 'sweep'])
})

test('the pose tells how far the arms are out', () => {
  const t = lying()
  assert.ok(!('sweep' in readPosition(JSON.stringify(position(t.s, t.player)))))
  t.play.use()
  t.run(fallTime + .5)
  const pose = readPosition(JSON.stringify(position(t.s, t.player)))
  assert.ok(pose.lying && pose.sweep > .1 && pose.sweep <= 1)
  const raw = position(t.s, t.player)
  for (const sweep of [2, -1, 'x', null]) assert.ok(!('sweep' in (readPosition(JSON.stringify({ ...raw, sweep })) ?? {})), String(sweep))
})

test('a friend stands straight, falls over, sweeps and gets up', () => {
  const stand = { x: 0, y: 5, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0 }, avatar = trailWalker(), box = new T.Box3()
  const run = (pose, time) => { for (let t = 0; t < time; t += .02) avatar.update(pose, .02, 2, null) }
  const size = () => { avatar.root.updateMatrixWorld(true); return box.setFromObject(avatar.root).getSize(new T.Vector3()) }
  run(stand, 1)
  const tall = size().y
  assert.ok(tall > 1.6, 'nobody crouches who was never in the snow: ' + tall)
  const down = { ...stand, ...eyesOf({ x: 0, z: 1.44, yaw: 0 }), seatYaw: 0, lying: true, sweep: 0 }
  run(down, .3)
  assert.ok(size().y > .9, 'still falling')
  run(down, 1)
  const narrow = size()
  assert.ok(narrow.y < .8 && narrow.z > 1.5, 'flat on their back')
  run({ ...down, sweep: 1 }, .6)
  assert.ok(size().x > narrow.x + .5, 'arms out')
  assert.ok(abs(armAngle(1) - 2.16) < .01)
  run({ ...stand, z: -.4 }, 2)
  assert.ok(abs(size().y - tall) < .05, 'upright again')
})

test('the mark lies on the snow, only in winter, and never runs out of room', () => {
  const scene = new T.Scene(), t = lying(), draw = angelView(scene, { reduced: true })
  const mesh = scene.children.find(o => o.isMesh)
  draw(t.s, t.play, t.player, 1, 0)
  assert.ok(!mesh.visible)
  t.play.restore(Array.from({ length: most + 3 }, (_, i) => writeAngel({ x: -50 + 4 * (i % 12), z: 10 * Math.floor(i / 12), yaw: i % 3, arm: 20, leg: 20, rub: 4 })))
  draw(t.s, t.play, t.player, 1, .1)
  assert.ok(mesh.visible)
  assert.equal(mesh.geometry.drawRange.count, most * 12 * 12 * 6)
  const { position: at, made } = mesh.geometry.attributes
  for (let i = 0; i < at.count; i += 97) {
    assert.ok(abs(at.getY(i) - t.player.snowGround(at.getX(i), at.getZ(i)) - .014) < 1e-4)
    assert.equal(made.getW(i), 1, 'on the ice')
  }
  t.s.season = 1
  draw(t.s, t.play, t.player, 1, .2)
  assert.ok(!mesh.visible)
})

test('when the host leaves, the angels of the walk stay with whoever leads now', () => {
  let away = true
  const t = lying({ guest: () => away })
  t.play.restore(['30 30 1 20 20 4'])
  for (const text of ['1 2 0 20 20 4', '9 -8 2 10 12 1']) t.play.receive(text)
  const seen = t.play.list.map(writeAngel)
  t.play.adopt()
  away = false
  t.play.step(.05)
  assert.deepEqual(t.play.list.map(writeAngel), seen)
  assert.deepEqual(t.play.news(), seen)
})

const connection = () => Object.assign(new EventEmitter(), { open: true, serialization: 'raw', out: [], send(text) { this.out.push(text) }, close() { this.open = false } })
const base = { x: 155, z: 24, y: 10, yaw: 0, pitch: 0, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
test('the host passes angels on, and tells whoever comes late', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = Object.assign(new EventEmitter(), { open: true, destroy() {} }), asked = []
  let ticket
  const host = walkParty({ makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => base, receive() {}, angelNews: () => ['1 2 0 20 20 4'],
    onAngel: (text, pose) => { asked.push([text, pose?.x]); return text !== 'bad' } })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const a = connection(), b = connection(), angels = c => c.out.filter(m => m.startsWith('angel '))
  for (const c of [a, b]) {
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', 'angel early')
    c.emit('data', JSON.stringify(base))
  }
  assert.deepEqual(asked, [], 'not before they have arrived')
  assert.deepEqual([angels(a), angels(b)], [['angel 1 2 0 20 20 4'], ['angel 1 2 0 20 20 4']])
  a.emit('data', 'angel good')
  a.emit('data', 'angel bad')
  assert.deepEqual(asked, [['good', 155], ['bad', 155]])
  assert.deepEqual([angels(a).length, angels(b).at(-1), angels(b).length], [2, 'angel good', 2])
  for (let i = 0; i < 60; i++) a.emit('data', 'angel good')
  assert.ok(asked.length < 25, 'nobody can fill the lake at once')
  host.tellAngel('mine')
  assert.equal(angels(b).at(-1), 'angel mine')
  assert.equal(host.askAngel('x'), false)

  const c = connection(), far = Object.assign(new EventEmitter(), { connect: () => c, destroy() {} }), told = []
  const guest = walkParty({ makePeer: () => far, changed() {}, receive() {}, sample: () => base, onAngel: (...all) => told.push(all) })
  t.after(() => guest.leave())
  guest.start(ticket)
  far.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  c.emit('data', 'angel 1 2 0 20 20 4')
  assert.deepEqual(told, [['1 2 0 20 20 4']])
  assert.ok(guest.askAngel('mine'))
  assert.equal(c.out.at(-1), 'angel mine')
  guest.tellAngel('no')
  assert.equal(c.out.at(-1), 'angel mine', 'guests do not speak for the host')
})
