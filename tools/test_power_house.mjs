import assert from 'node:assert/strict'
import test from 'node:test'
import { readHeights, readTown } from './townData.mjs'
import { flooring } from '../src/footing.js'
import { sampler } from '../src/paving.js'
import { shopAt } from '../src/openShops.js'
import {
  advanceHouse, bench, chair, corner, desk, dialling, dialTurn, farPanels, figures, gradePowerHouse, heldHelmet, helmets, houseAction, houseSeats, inner, keyDesk, keys, lengthways, level, mainOpening, opening, panels, phoneAt,
  powerHouse, readHelmet, ringing, room, shell, toggleHelmet, useHouse, windows, yardLevel, yardWall, zoneOf,
} from '../src/powerHousePlan.js'
import { crops, size } from '../src/powerPrint.js'
import { garageId } from '../src/substationPlan.js'
import { hums, humMap } from '../src/townHums.js'
import { doorKinds, leaves } from '../src/doorAudio.js'
import { walker } from '../src/walk.js'
import { passOn, poseActions, position, readPosition, shorten } from '../src/walkParty.js'

const town = readTown()
const raw = readHeights(), before = raw.slice()
gradePowerHouse(raw)
const H = sampler(raw)
const at = (x, d, more) => { const [X, Z] = powerHouse.point(x, d); return { mode: 'walk', season: 1, timeOfDay: 'daytime', weather: 'clear', x: X, z: Z, yaw: 0, pitch: 0, crouch: 0, jump: 0, stairStep: 0, ...more } }
const open = { powerHouseOpen: true, powerHouseSwing: 1, powerHouseMainOpen: true, powerHouseMainSwing: 1 }
function visit(x, d, more) {
  const s = at(x, d, more), p = walker(town, s, true, (x, z) => powerHouse.floor(x, z) ?? H(x, z), H)
  const go = (x, d, seconds = 9) => {
    const [a, b] = powerHouse.point(x, d)
    for (let t = 0; t < seconds && Math.hypot(s.x - a, s.z - b) > 0.15; t += 0.05) { s.yaw = Math.atan2(s.x - a, s.z - b); p.step(0.05, 0, -1, false) }
    return Math.hypot(s.x - a, s.z - b) <= 0.15
  }
  return { s, p, go }
}
// Somebody at (x, d) who looks at a point in the room, y above its floor.
function looking(x, d, [u, y, v], more) {
  const s = at(x, d, more), [X, Z] = powerHouse.point(u, v), dx = X - s.x, dz = Z - s.z
  s.yaw = Math.atan2(-dx, -dz); s.pitch = Math.atan2(level + 1.62 - (level + y), Math.hypot(dx, dz))
  return s
}
const eye = level + 1.62, call = [desk.x + 0.62, phoneAt.y - level, desk.d + 0.02]

test('the house fills the yard side of the mapped building and the ground stays below its floor', () => {
  const ring = town.buildings.find(([id]) => id === garageId)[1]
  assert.ok(ring.some(([x, z]) => Math.hypot(x - corner[0], z - corner[1]) < 0.2))
  let moved = 0
  for (let i = 0; i < raw.length; i++) moved += raw[i] !== before[i]
  assert.ok(moved > 0 && moved <= 6, 'only a few points of the survey change')
  for (let x = room.left; x <= room.right; x += 0.5) for (let d = room.front; d <= room.back; d += 0.5) assert.ok(H(...powerHouse.point(x, d)) < level - 0.02, [x, d, H(...powerHouse.point(x, d))])
  assert.ok(Math.abs(yardLevel + powerHouse.sill - level) < 1e-9)
})

test('the main door in the end wall by the gate leads into a hall and straight on into the dark corridor', () => {
  const [, main] = powerHouse.doors, line = (mainOpening.left + mainOpening.right) / 2, east = shell.right
  assert.equal(main.name, 'powerHouseMain'); assert.equal(main.wall, 'right')
  // It stands in the left third of that wall as seen from the gate, at the end of the way across the yard.
  const [x, z] = powerHouse.point(east, line)
  assert.ok(Math.abs(x - 486.5) < 0.2 && Math.abs(z + 105.5) < 1, [x, z])
  const { s, go } = visit(east + 4, line, open)
  assert.ok(!shopAt(s.x, s.z))
  assert.ok(go(29.4, line) && flooring(s) === 'boards' && zoneOf(29.4, line) === 'front', 'main hall')
  // The arch stands in front of whoever comes in, and the corridor runs on to the older hall.
  const arch = inner.find(wall => !lengthways(wall) && wall.left > 27)
  assert.ok(arch.gap[0] < line - 0.4 && arch.gap[1] > line + 0.4 && arch.top > 2)
  assert.ok(go(25.6, line) && flooring(s) === 'tile' && zoneOf(25.6, line) === 'corridor', 'corridor')
  const room = [[25.6, 4.6], [25.4, 8], [16.9, 8], [17.1, 4.6], [17.1, 2.67]]
  for (const [x, d] of room) assert.ok(go(x, d), `key room: ${[x, d]}, stopped at ${powerHouse.coords(s.x, s.z)}`)
  assert.ok(farPanels.left < keyDesk.left && farPanels.right > keyDesk.right)
  assert.ok(go(8.8, 2.67, 14) && zoneOf(8.8, 2.67) === 'front', 'the older hall')
  assert.ok(go(7.6, 2) && go(7.6, 4.85) && go(12.4, 4.85) && go(16.9, 4.85), 'and round through the switch rooms')
  assert.ok(go(17.1, 2.67) && go(29.4, line, 14) && go(east + 4, line) && !shopAt(s.x, s.z), 'out again')
  const shut = visit(east + 3, line, { powerHouseMainOpen: false, powerHouseMainSwing: 0 })
  assert.ok(!shut.go(29.4, line, 4), 'a closed door is closed')
  assert.equal(main.action(at(east + 1.2, line, { yaw: Math.PI / 2 })), 'open')
})

test('the other door leads straight into a dark corridor and on to every room of switches', () => {
  // Standing in the doorway, nothing hides the wall of panels at the far end.
  const line = (opening.left + opening.right) / 2
  for (const wall of inner) if (lengthways(wall) && wall.left < line && wall.right > line) assert.ok(wall.gap[0] < line - 0.4 && wall.gap[1] > line + 0.4 && wall.top > 2, 'the way ahead is open')
  assert.ok(panels.left < line && panels.right > line)
  const { s, go } = visit(line, -3, open)
  assert.ok(!shopAt(s.x, s.z))
  assert.ok(go(line, 1.2) && shopAt(s.x, s.z) === powerHouse && flooring(s) === 'boards', 'hall')
  assert.ok(go(line, 4.85) && flooring(s) === 'tile', 'corridor')
  for (const [name, ...way] of [['relays', [3.4, 4.85], [line, 4.85]], ['knife switches', [12.4, 4.85], [line, 4.85]], ['control panels', [line, 7.4], [2, 7.7], [14, 7.7], [line, 7.4], [line, 4.85]], ['duty room', [line, 2.1], [4, 2.3], [6.6, 2], [line, 2]]])
    for (const [x, d] of way) assert.ok(go(x, d), `${name}: ${[x, d]}, stopped at ${powerHouse.coords(s.x, s.z)}`)
  assert.ok(go(line, -3) && !shopAt(s.x, s.z), 'and out again')
})

test('walls, furniture and the locked room hold', () => {
  const { s, go } = visit(7.6, 2, open)
  for (const [x, d] of [[11, 2], [2.7, 0.9], [7.6, 9.4], [12, 6.1], [3, 3.7]]) {
    go(7.6, 2); go(x, d, 3)
    const [u, v] = powerHouse.coords(s.x, s.z)
    assert.ok(Math.hypot(u - x, v - d) > 0.3, [x, d])
    go(u, 4.85, 1); go(7.6, 4.85, 5)
  }
  const shut = visit(7.6, -2, { powerHouseOpen: false, powerHouseSwing: 0 })
  assert.ok(!shut.go(7.6, 1.2, 4), 'a closed door is closed')
  assert.ok(windows.filter(w => w.milky).every(w => w.left > 9.65), 'nobody can look into the locked room')
  const battery = visit(14.2, 2.67, open)
  assert.ok(!battery.go(14.2, 1, 3), 'the batteries are locked away')
})

test('the outer wall leaves out the door and the windows and nothing else', () => {
  const p = [454.9, -102.3], q = [486.5, -102.5], low = 17, foot = 19.4, high = 25.4, long = Math.hypot(q[0] - p[0], q[1] - p[1])
  const area = pieces => pieces.reduce((sum, [a, b, c, d]) => sum + (b - a) * (d - c), 0)
  const holes = (opening.right - opening.left) * opening.top + windows.reduce((sum, w) => sum + (w.right - w.left) * (w.high - w.low), 0)
  for (const [a, b] of [[p, q], [q, p]]) {
    const pieces = yardWall(a, b, low, foot, high)
    assert.ok(Math.abs(area(pieces) + holes - long * (high - low)) < 0.02)
    assert.ok(pieces.every(([a, b, c, d]) => b >= a && d > c))
  }
  assert.equal(yardWall([0, 0], [10, 0], low, foot, high).length, 2)
  assert.equal(yardWall([454.9, -102.3], [454.8, -118], low, foot, high).length, 2, 'the short side has no windows')
  // The end wall by the gate has the main door and the pane over it.
  const e = [486.4, -114.9], wide = Math.hypot(e[0] - q[0], e[1] - q[1])
  for (const [a, b] of [[q, e], [e, q]]) assert.ok(Math.abs(area(yardWall(a, b, low, foot, high)) + (mainOpening.right - mainOpening.left) * mainOpening.pane - wide * (high - low)) < 0.02)
})

test('a call passes to someone entering the duty room and ends when the last person steps out', () => {
  const desk = at(3.25, 1.89), hall = at(6.1, 1.1)
  const here = at(3.8, 1.9, { dutyPhoneOpen: true })
  advanceHouse(here, .05, false)
  Object.assign(here, at(7.6, 4.85))
  advanceHouse(here, .05, false, [{ ...hall, told: desk }])
  assert.ok(here.dutyPhoneOpen)
  advanceHouse(here, .05, false, [{ ...desk, told: hall }])
  assert.ok(!here.dutyPhoneOpen)
  here.dutyPhoneOpen = true
  advanceHouse(here, .05, false, [hall])
  assert.ok(!here.dutyPhoneOpen)
})

test('the telephone is lifted, dialled and put back', () => {
  const s = looking(3.25, 1.75, call), act = () => houseAction(s, eye)?.act, run = seconds => { for (let t = 0; t < seconds; t += 0.05) advanceHouse(s, 0.05, false) }
  assert.equal(act(), 'lift')
  useHouse(s, houseAction(s, eye)); run(1)
  assert.equal(s.dutyPhoneSwing, 1); assert.equal(act(), 'dial')
  useHouse(s, houseAction(s, eye)); run(1)
  assert.equal(act(), 'hang')
  run(dialling)
  assert.ok(s.dutyCall > ringing - 2 && !s.dutyDialOpen)
  assert.equal(act(), 'hang', 'a call can be ended while it rings')
  run(ringing + 1)
  assert.ok(!s.dutyCall); assert.equal(act(), 'hang')
  useHouse(s, houseAction(s, eye)); run(1)
  assert.equal(act(), 'lift'); assert.equal(s.dutyPhoneSwing, 0)
  // Whoever walks off leaves it on the hook, unless a friend is still there.
  useHouse(s, { act: 'lift' }); const [x, z] = powerHouse.point(7.6, 4.85), friend = { x: s.x, z: s.z }
  Object.assign(s, { x, z }); advanceHouse(s, 0.05, false, [friend]); assert.ok(s.dutyPhoneOpen)
  advanceHouse(s, 0.05, false); assert.ok(!s.dutyPhoneOpen)
  assert.equal(houseAction(looking(3.25, 1.75, call, { mode: 'aerial' }), eye), undefined)
  // The dial goes one way round and comes to rest between two figures.
  for (let k = 0; k <= figures.length; k++) assert.ok(Math.abs(dialTurn(k / figures.length)) < 1e-9)
  for (let t = 0; t <= 1; t += 0.01) assert.ok(dialTurn(t) <= 0 && dialTurn(t) > -2 * Math.PI)
})

test('the back rooms are dark until somebody turns the light on', () => {
  // Each circuit has a key at either end.
  for (const [i, { spots, open, at }] of keys.entries()) for (const [x, y, d, nx, nd] of spots) {
    const s = looking(x + nx * 0.8 - nd * 0.3, d + nd * 0.8 + nx * 0.3, [x, y, d]), first = houseAction(s, eye)
    assert.deepEqual([first.act, first.n], ['light', i])
    useHouse(s, first); advanceHouse(s, 0.2, false)
    assert.ok(s[open] && s[at] === 1); assert.equal(houseAction(s, eye).act, 'dark')
    assert.ok(leaves.some(leaf => leaf.open === open && leaf.at === at && leaf.kind === 'switch'), 'friends see and hear it')
  }
})

test('helmets hang on the right of the main hall, one for each head', () => {
  assert.ok(helmets.length >= 4)
  for (const [i, { spot: [x, y, d], ru, en }] of helmets.entries()) {
    assert.ok(x > bench.left && x < bench.right && d > mainOpening.right + 1 && ru && en, 'to the right of whoever comes in')
    const s = looking(x, 4.4, [x, y, d]), take = houseAction(s, eye)
    assert.deepEqual([take.act, take.n], ['don', i + 1])
    assert.notEqual(houseAction(s, eye, [i + 1])?.n, i + 1, 'a friend is wearing that one')
    useHouse(s, take); assert.equal(s.helmet, i + 1); assert.equal(houseAction(s, eye).act, 'doff')
    const { s: walking, p } = visit(x, 4.4, { ...open, helmet: i + 1 })
    p.reset()
    assert.equal(readPosition(JSON.stringify(position(walking, p)))?.helmet, i + 1, 'friends see it')
    useHouse(s, houseAction(s, eye)); assert.equal(s.helmet, undefined)
  }
  for (const n of [0, -1, 1.5, '1', null, helmets.length + 1]) assert.equal(readHelmet(n), undefined)
})

test('a pending helmet pickup blocks the peg and a tap on an old offer until the reply', () => {
  const spot = helmets[0].spot, s = looking(spot[0], 4.4, spot)
  const take = houseAction(s, eye)
  assert.equal(take.act, 'don')
  s.helmetPending = true
  assert.notEqual(houseAction(s, eye)?.act, 'don')
  useHouse(s, take)
  assert.equal(s.helmet, undefined)
  s.helmetPending = false
  useHouse(s, houseAction(s, eye))
  assert.equal(s.helmet, take.n)
})

test('a packed helmet leaves its peg empty and can be worn again or hung straight back up', () => {
  const spot = helmets[1].spot, friend = looking(spot[0], 4.4, spot)
  const { s, p } = visit(spot[0], 4.4, friend)
  p.reset()
  const changed = poseActions(), step = () => position(s, p)
  assert.equal(toggleHelmet(s), false)
  changed(s, p)
  useHouse(s, houseAction(s, eye))
  assert.ok(changed(s, p))
  assert.equal(s.helmet, 2)
  assert.ok(toggleHelmet(s))
  assert.ok(changed(s, p))
  assert.equal(changed(s, p), false)
  assert.equal(s.helmet, undefined)
  assert.equal(heldHelmet(s), 2)
  const sent = JSON.stringify(step())
  for (const other of [readPosition(sent), readPosition(shorten(sent), true), readPosition(passOn(sent))]) {
    assert.equal(other.helmet, undefined)
    assert.equal(heldHelmet(other), 2)
    assert.notEqual(houseAction(friend, eye, [other].map(heldHelmet))?.n, 2)
  }
  useHouse(s, { act: 'don', n: 3 })
  assert.equal(heldHelmet(s), 2, 'a stale pickup cannot make a second helmet')
  assert.ok(toggleHelmet(s))
  assert.equal(s.helmet, 2)
  assert.equal(s.packedHelmet, undefined)
  assert.ok(toggleHelmet(s))
  const hang = houseAction(s, eye)
  assert.equal(hang.act, 'doff')
  useHouse(s, hang)
  assert.ok(changed(s, p))
  assert.equal(heldHelmet(s), undefined)
  assert.equal(houseAction(friend, eye, [step()].map(heldHelmet)).n, 2)
  assert.equal(toggleHelmet(s), false)
})

test('one friend can reserve at most one real helmet', () => {
  const { s, p } = visit(29.4, 4.4, open)
  p.reset()
  const sent = more => readPosition(JSON.stringify({ ...position(s, p), ...more }))
  const both = sent({ helmet: 2, packedHelmet: 3 })
  assert.equal(both.helmet, 2)
  assert.equal(both.packedHelmet, undefined)
  for (const n of [0, -1, 1.5, '1', null, helmets.length + 1]) assert.equal(heldHelmet(sent({ packedHelmet: n })), undefined)
})

test('the hum never stops inside, and the receiver has its own tones', () => {
  const mix = humMap(town), hear = (x, d, more) => mix(at(x, d, more), false, 0)
  for (const name of ['dialtone', 'ringing']) assert.ok(hums.includes(name))
  for (const kind of ['receiver', 'dial', 'switch']) assert.ok(doorKinds.includes(kind))
  const hall = hear(7.6, 2), back = hear(12, 5)
  assert.ok(hall.transformer >= 0.15 && back.transformer > hall.transformer, 'louder behind')
  assert.ok(!hall.dialtone && !hall.ringing)
  assert.ok(hear(3.2, 1.8, { dutyPhoneOpen: true }).dialtone > 0.02)
  assert.ok(hear(3.2, 1.8, { dutyPhoneOpen: true, dutyCall: 5 }).ringing > 0.02)
})

test('seats stand free, and the printed sheet has room for everything', () => {
  assert.equal(houseSeats.length, 3)
  for (const seat of houseSeats) assert.ok(powerHouse.inside(seat.x, seat.z) && seat.y > level + 0.3 && seat.y < level + 0.6)
  assert.ok(chair[1] > desk.d + desk.depth / 2)
  for (const [name, [x, y, w, h]] of Object.entries(crops)) assert.ok(x >= 0 && y >= 0 && x + w <= size && y + h <= size, name)
})
