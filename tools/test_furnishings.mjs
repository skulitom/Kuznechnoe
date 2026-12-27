import assert from 'node:assert/strict'
import test from 'node:test'
import { advanceChairs, chairPoint, chairs } from '../src/chairPlan.js'
import { advanceDrapes, drapePoint, drapes } from '../src/drapes.js'
import { furnishings } from '../src/furnishings.js'
import { spot } from '../src/teaPlan.js'

const aisle = [[4.8, -2.34], [1.3, 3.82], [2.77, 5.5], [5.26, 2.54], [4.88, 2.52]]
const windows = [[1.6, 7.3], [5.42, -3.17], [1.55, -4.2]]
const pull = { act: 'pull', index: 0 }, tuck = { act: 'tuck', index: 0 }
const seat = spot([chairs[0].x, chairs[0].d + chairs[0].dd])

function walker(slot = 0, reduced = true) {
  const s = spot(aisle[0]), sent = [], asked = [], sounds = [], nearby = []
  const play = furnishings({ s, reduced, guest: () => !!slot, slot: () => slot, others: () => nearby,
    send: text => sent.push(text), ask: text => !!asked.push(text), sound: (...args) => sounds.push(args) })
  return { ...play, s, sent, asked, sounds, nearby }
}

test('each rail moves independently and a reload settles the saved destinations in silence', () => {
  const host = walker()
  for (const [index, at] of [...aisle, ...windows].entries()) {
    const chair = index < chairs.length, i = chair ? index : index - chairs.length
    const item = (chair ? chairs : drapes)[i]
    Object.assign(host.s, spot(at))
    const origin = chair ? chairPoint(host.s, i) : drapePoint(host.s, i)
    const action = { act: chair ? 'pull' : 'draw', index: i }
    assert.ok(host.use(action))
    assert.ok(!host.use(action))
    assert.equal(host.s[item.at], 1)
    assert.equal(host.row(), '1'.repeat(index + 1).padEnd(8, '0'))
    assert.deepEqual(host.sounds.at(-1), [chair ? 'chair' : 'curtain', origin])
  }
  assert.equal(host.sounds.length, 8)
  const back = walker(0, false)
  assert.ok(back.match(host.row()))
  for (const c of [...chairs, ...drapes]) assert.equal(back.s[c.at], 1)
  back.fresh()
  assert.equal(back.row(), '00000000')
  for (const c of [...chairs, ...drapes]) assert.equal(back.s[c.at], 0)
  assert.deepEqual(back.sounds, [])
})

test('only the host moves a chair, after checking the actor, the host and the other walkers', () => {
  const host = walker(), guest = walker(1, false)
  assert.ok(guest.use(pull))
  assert.equal(guest.row(), '00000000')
  assert.deepEqual(guest.sounds, [])
  const request = guest.asked[0]
  Object.assign(host.s, seat)
  assert.ok(!host.requested(request, guest.s, 1))
  Object.assign(host.s, spot(aisle[1]))
  host.nearby.push({ ...seat, slot: 2 })
  assert.ok(!host.requested(request, guest.s, 1))
  host.nearby.pop()
  assert.ok(!host.requested(request, seat, 1))
  assert.ok(host.requested(request, guest.s, 1))
  assert.ok(!host.requested(request, guest.s, 2))
  const first = host.sent.at(-1)
  assert.ok(guest.match(first))
  assert.ok(!guest.match(first))
  assert.equal(guest.s[chairs[0].at], 0)
  advanceChairs(guest.s, .2)
  assert.ok(!guest.use(tuck))
  advanceChairs(guest.s, .5)
  assert.ok(guest.use(tuck) && host.requested(guest.asked.at(-1), guest.s, 1))
  assert.ok(guest.match(host.sent.at(-1)))
  assert.ok(!guest.match(first))
  assert.equal(guest.row(), host.row())
  assert.equal(guest.sounds.length, 2)
  // A replacement host starts at zero. Its initial snapshot supersedes
  // the previous host's sequence and its first live action is accepted.
  const replacement = walker()
  assert.ok(guest.match(replacement.row()))
  assert.ok(replacement.use(pull) && guest.match(replacement.sent[0]))
  assert.equal(guest.sounds.length, 3)
})

test('a reduced-motion guest who just stepped into the aisle can step away before the chair moves', () => {
  const host = walker(), guest = walker(1)
  Object.assign(guest.s, seat)
  assert.ok(host.use(pull) && guest.match(host.sent[0]))
  assert.equal(guest.s[chairs[0].at], 0)
  Object.assign(guest.s, spot(aisle[0]))
  assert.ok(advanceChairs(guest.s, 0, true))
  assert.equal(guest.s[chairs[0].at], 1)
})

test('drawn curtains win a race with a local sash, without affecting the other windows', () => {
  const host = walker(), guest = walker(1, false), late = walker(2)
  const draw = { act: 'draw', index: 1 }, part = { act: 'part', index: 1 }
  Object.assign(guest.s, spot(windows[1]))
  assert.ok(guest.use(draw))
  const request = guest.asked[0]
  host.s.windows = { computer: { open: false, swing: .4 } }
  assert.ok(!host.requested(request, guest.s, 1))
  host.s.windows.computer.swing = 0
  assert.ok(host.requested(request, guest.s, 1))
  for (const player of [guest, late]) {
    player.s.windows = { computer: { open: true, swing: .6 }, living: { open: true, swing: 1 } }
    assert.ok(player.match(player === late ? host.row() : host.sent[0]))
    assert.deepEqual(player.s.windows.computer, { open: false, swing: 0 })
    assert.deepEqual(player.s.windows.living, { open: true, swing: 1 })
  }
  assert.equal(late.s[drapes[1].at], 1)
  assert.deepEqual(late.sounds, [])
  assert.equal(guest.s[drapes[1].at], 0)
  advanceDrapes(guest.s, 1)
  assert.ok(guest.use(part) && host.requested(guest.asked.at(-1), guest.s, 1))
  assert.ok(guest.match(host.sent.at(-1)))
  assert.equal(guest.row(), host.row())
  assert.deepEqual(guest.sounds.map(([kind]) => kind), ['curtain', 'curtain'])
})

test('out-of-reach actions, malformed state and actions from an invalid slot change nothing', () => {
  const host = walker(), guest = walker(1), p = guest.s
  for (const text of [null, '', 'pull -1', 'pull 5', 'draw 3', 'pull 0 extra', 'draw 0', 'pull 1', 'sit 0'])
    assert.ok(!host.requested(text, p, 1))
  for (const slot of [0, -1, 4, 1.5, undefined]) assert.ok(!host.requested('pull 0', p, slot))
  for (const y of [NaN, Infinity, undefined, p.y + 2.96]) assert.ok(!host.requested('pull 0', { ...p, y }, 1))
  assert.ok(!guest.requested('pull 0', p, 2))
  assert.ok(!host.match('10000000 live 1'))
  for (const text of [undefined, '', '0000000', '000000000', '10000200', '10000000 live', '10000000 live 0'])
    assert.ok(!guest.match(text))
  assert.equal(host.row(), '00000000')
  assert.equal(guest.row(), host.row())
  assert.deepEqual(host.sent, [])
  assert.deepEqual(guest.sounds, [])
})
