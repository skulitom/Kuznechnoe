import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { sameOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'
import { sidingPlay, sidingLabel } from '../src/pressSiding.js'
import { pressLandings, pressMachine, pressPoint } from '../src/pressSidingPlan.js'
import { pressSidingView } from '../src/pressSidingView.js'
import { clues, dayContext, dayPlan, questBits, questRows } from '../src/questTracker.js'
import { controls } from '../src/roomProof.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  if (english) toggleLanguage()
  play('explore')
})

const ink = [10, 150, 1751, -1, 1432]
const seed = { neural: true, weighbill: 3, issued: true, learned: ['direct-line'], loadInk: ink }

function pose(p, at) {
  const x = p.x - at.x, z = p.z - at.z
  return { ...p, yaw: Math.atan2(x, z), pitch: Math.atan2(p.y + 1.77 - at.y, Math.hypot(x, z)) }
}

function atPress(initial = seed, slot = 0, reduced = false) {
  let raw = JSON.stringify(initial)
  const disk = { getItem: () => raw, setItem(_, value) {
    if (disk.full) throw Error('quota')
    raw = value
  } }
  const load = () => pocket(undefined, () => disk, null)
  const bag = load(), s = { mode: 'walk', watch: { day: 1 }, ...pressLandings(1)[slot] }
  const eye = () => s.y + 1.77
  const offBy = at => {
    const x = s.x - at.x, y = eye() - at.y, z = s.z - at.z
    const d = (Math.sin(s.yaw) * x + Math.cos(s.yaw) * z) * Math.cos(s.pitch) + Math.sin(s.pitch) * y
    return Math.acos(Math.min(1, d / Math.hypot(x, y, z)))
  }
  const sounds = []
  const siding = sidingPlay({ s, bag, eye, offBy, sound: key => sounds.push(key) })
  const step = (t = .1, others = [], turning = false) => siding.step(t, null, null, others, slot, turning, reduced)
  const use = part => siding.use(part, null, null, [], slot)
  const aim = key => {
    Object.assign(s, pose(s, controls[key]))
    return siding.target()
  }
  const press = (key, act) => {
    const shown = aim(key)
    assert.equal(shown?.act, act, key)
    const label = sidingLabel(shown)
    toggleLanguage()
    assert.notEqual(label, sidingLabel(shown))
    toggleLanguage()
    assert.equal(use(shown), true)
    return shown
  }
  const tasks = () => dayPlan(questBits(s, bag), s, bag, 50).map(row => row.task)
  step()
  press('lever', 'print')
  step(3.6)
  assert.ok(s.roomProof)
  return { s, p: s.roomProof, step, use, aim, press, tasks, sounds, bag, load, disk }
}

test('a helper can aim at the lamp without the hook errand popping up across the controls', () => {
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(seed), setItem() {} }), null)
  bag.rememberGrandma('tea')
  bag.learn('hook-knot')
  const lamp = { ...pose(pressLandings(1)[1], controls.lamp), mode: 'walk', sharedJournal: true, flashlight: true }
  const behind = { ...lamp, ...pressPoint(pressMachine, 0, 0, -1.1) }
  const hud = at => questRows(questBits(at, bag), at, bag)
  const first = at => dayPlan(questBits(at, bag), at, bag)[0]
  assert.match(first(lamp).text[1], /blue ring/)
  assert.deepEqual(hud(lamp), [])
  assert.deepEqual(hud({ ...lamp, paper: 'rubbing' }), [])
  assert.notEqual(dayContext(lamp, bag), dayContext(behind, bag))
  assert.ok(hud(behind).length)
  assert.ok(bag.focusOn(String(first(lamp).task)) && hud(lamp).length)
  assert.ok(bag.focusOn(''))
  assert.ok(!bag.knows('day-press') && !bag.knows('proof-light'))
  // Arriving by train and returning to a print both have a local lead.
  for (const [record, task] of [['granite-run', 'siding'], ['day-press', 'little-room']]) {
    assert.ok(bag.learn(record))
    assert.equal(first(lamp).task, task)
    assert.equal(hud(lamp).length, 1)
  }
  assert.ok(bag.takePaper('summitCopy'))
  const reading = { ...lamp, paper: 'summitCopy' }
  assert.equal(first(reading).paper, reading.paper)
  assert.ok(hud(reading).length)
})

test('visiting the bend never lists unseen errands. Each blocked control makes its own impression', () => {
  const { s, p, aim, bag, press, tasks, load } = atPress({ neural: true, issued: true })
  const ids = ['wagon-mark', 'balance-mark', 'ivory-mark']
  const hud = () => questRows(questBits(s, bag), s, bag)
  assert.deepEqual(hud(), [])
  for (const id of ids) assert.ok(!tasks().includes(id))
  for (const [key, act, id] of [['slip', 'fold', ids[0]], ['wheel', 'wind', ids[1]], ['lamp', 'light', ids[2]]]) {
    assert.ok(!tasks().includes(id))
    press(key, act)
    assert.equal(p.cue, id)
    assert.equal(tasks()[0], id)
    assert.ok(load().knows(id))
    assert.equal(hud().length, 1)
    assert.ok(!hud()[0].done)
    if (id === 'wagon-mark') assert.ok(bag.focusOn(id))
  }
  assert.deepEqual(tasks().filter(id => ids.includes(id)).sort(), ids.slice().sort())
  assert.equal(p.stamps, 0)
  assert.ok(!p.filed && !p.lit && !bag.roomOrder)
  assert.equal(aim('lever').act, 'print')
  const read = fieldNotes({}, bag, 'rail')
  assert.deepEqual(savedDiscoveries(read.map(row => row.id))[0].notes, read)
})

test('the stuck wheel recognises my existing paper, even when I ignored the other two controls', () => {
  for (const [weighbill, paper] of [[1, 'rubbing'], [2, 'meterStrip'], [2, 'waybill']]) {
    const { s, bag, press, tasks } = atPress({ neural: true, issued: true, weighbill,
      papers: paper === 'waybill' ? ['waybill'] : [] })
    press('wheel', 'wind')
    const [first] = dayPlan(questBits(s, bag), s, bag)
    assert.equal(first.paper, paper)
    assert.doesNotMatch(first.detail[1], /lamp|phone|stamp|roller|minute|substation|printer|wagon|morning/i)
    assert.ok(!tasks().includes('wagon-mark') && !tasks().includes('ivory-mark'))
  }
})

test('one jam is enough for a return lead. Its pin follows the evidence until that same control works', () => {
  const cases = [
    ['lamp', 'light', 'ivory-mark', 'proof-light', bag => bag.learn('direct-line'), /lamp/],
    ['slip', 'fold', 'wagon-mark', 'proof-fold', bag => bag.scratchLoad(ink), /scratch/],
    ['wheel', 'wind', 'balance-mark', 'proof-clock', bag => [1, 2, 3].every(n => bag.fileWeighing(n)), /wheel/],
  ]
  for (const [key, act, id, lesson, find, pattern] of cases) {
    const { s, bag, press, load, step } = atPress({ neural: true, issued: true })
    press(key, act)
    assert.ok(bag.focusOn(id))
    s.z += 31
    step()
    assert.ok(find(bag))
    const plan = () => dayPlan(questBits(s, bag), s, load(), 100)
    const [lead] = plan()
    assert.equal(lead.task, id)
    assert.match(lead.text[1], pattern)
    assert.equal(lead.paper, key === 'wheel' ? 'waybill' : undefined)
    assert.equal(plan().filter(row => cases.some(c => c[2] === row.task)).length, 1)
    assert.ok(!load().knows(lesson) && !plan().some(row => row.task === 'little-room'))
    s.z -= 31
    step()
    press('lever', 'print')
    step(3.6)
    press(key, act)
    s.z += 31
    step()
    assert.ok(load().knows(lesson) && !plan().some(row => row.task === id))
    const read = fieldNotes({}, load(), 'rail')
    assert.ok(read.some(row => row.id === lesson))
    assert.deepEqual(savedDiscoveries(read.map(row => row.id))[0].notes, read)
  }
})

test('a waybill read in front of the stuck wheel changes the machine and the open lead together', () => {
  const { s, p, press, step, bag } = atPress({ neural: true, issued: true, weighbill: 2, papers: ['waybill'] })
  s.discoveries = clues.right
  press('wheel', 'wind')
  assert.equal(p.counterweight, null)
  assert.ok(bag.fileWeighing(3))
  step()
  assert.equal(p.counterweight, 40)
  const [lead] = dayPlan(questBits(s, bag), s, bag)
  assert.match(lead.text[1], /wheel/)
  assert.equal(lead.paper, 'waybill')
  press('wheel', 'wind')
  assert.ok(!p.cue && p.stamps === 1 && !p.wired && !bag.knows('proof-light'))
})

test('both orders work, stale pulls and a friend’s hand cannot file my version. Stepping away clears the machine', () => {
  for (const [slot, light] of [true, false, true, false].entries()) {
    const { p, s, aim, step, press, use, tasks, sounds, bag, load } = atPress(seed, slot)
    const stale = aim('lever')
    if (light) press('lamp', 'light')
    const wind = press('wheel', 'wind')
    assert.equal(p.stamps, light ? 2 : 1)
    assert.ok(!use(wind))
    step(.7)
    press('wheel', 'wind')
    assert.equal(p.stamps, light ? 2 : 1)
    step(.7)
    press('lamp', light ? 'dark' : 'light')
    press('wheel', 'wind')
    assert.equal(p.stamps, 3)
    assert.ok(!p.rise && bag.knows('proof-clock'))
    press('slip', 'fold')
    assert.equal(aim('lever'), undefined)
    step(1, [], true)
    assert.equal(p.rise, 0)
    step(.43)
    assert.ok(p.rise > 0 && p.rise < 1)
    step(.55, [{ ...pressLandings(1)[1], slot: 1, use: controls.lever }])
    assert.equal(s.pressCycle, 1)
    assert.equal(s.roomProof, p)
    assert.equal(p.rise, 1)
    assert.ok(!tasks().includes('little-room'))
    assert.deepEqual(questRows(questBits(s, bag), s, bag), [])
    const send = aim('lever')
    assert.ok(!sameOffer(stale, send) && !use(stale))
    if (light) {
      press('out', 'tuck')
      assert.ok(!aim('in'))
      step(.5)
      assert.equal(aim('in').act, 'pull')
      aim('lever')
      assert.ok(!use(send))
    }
    press('lever', light ? 'send-in' : 'send-out')
    assert.equal(aim('lever'), undefined)
    step(2)
    assert.ok(sounds.includes('printer') && p.sealed)
    const place = light ? 'in' : 'out'
    assert.deepEqual(load().roomOrder, { line: ink, seen: false, place })
    assert.ok(!load().roomPrint)
    assert.equal(aim('lever').act, 'print')
    s.z += 31
    step()
    assert.ok(!s.roomProof && !s.pressInk && !s.pressCycle)
    assert.equal(bag.roomOrder.place, place)
    assert.equal(tasks()[0], 'night-room')
    assert.equal(questRows(questBits(s, bag), s, bag).length, 1)
  }
})

test('a partner on the correct side of the sheet can light it. A lone walker has time to turn', () => {
  const { p, press, s, step, aim, bag } = atPress()
  const beam = { ...pose(pressLandings(1)[1], controls.lamp), torch: true }
  const behind = { ...pose(pressPoint(pressMachine, -.4, 0, -1.2), controls.lamp), torch: true }
  step(.1, [behind, { ...beam, busy: 'away' }])
  assert.ok(!p.beam)
  step(.1, [{ told: beam }])
  assert.equal(p.beam, 2.4)
  assert.ok(!bag.knows('proof-light'))
  press('wheel', 'wind')
  assert.equal(p.stamps, 2)
  assert.ok(bag.knows('proof-light'))
  step(2.5)
  assert.equal(p.beam, 0)
  s.flashlight = true
  aim('lamp')
  step()
  s.flashlight = false
  aim('wheel')
  step(1.5)
  assert.ok(p.beam > 0)
  step(1)
  press('wheel', 'wind')
  assert.equal(p.stamps, 3)
  assert.ok(!bag.roomOrder)
  const before = atPress({ ...seed, learned: [] })
  before.step(.1, [beam])
  assert.ok(!before.p.beam)
})

test('a failed save can be retried. A scratch made later cannot change a room which has already left', () => {
  const { s, press, step, aim, use, disk, load, bag, p, tasks } = atPress(seed, 0, true)
  press('slip', 'fold')
  press('wheel', 'wind')
  step()
  press('lamp', 'light')
  press('wheel', 'wind')
  step()
  assert.equal(p.rise, 1)
  assert.equal(p.receipt, 1)
  const lever = aim('lever')
  disk.full = true
  assert.equal(typeof use(lever), 'string')
  assert.ok(!p.sealed && !bag.roomOrder && !load().roomOrder)
  disk.full = false
  assert.equal(use(lever), true)
  assert.ok(bag.scratchLoad([1619]))
  assert.ok(Object.isFrozen(bag.roomOrder.line))
  bag.nextDay()
  s.watch.day++
  step()
  assert.ok(!s.roomProof && !load().roomOrder)
  assert.deepEqual(load().loadInk, [1619])
  assert.deepEqual(load().roomPrint.line, ink)
  assert.equal(tasks()[0], 'return-room')
  const home = { ...s, x: 1211, z: 94 }
  const hud = (at = home) => questRows(questBits(at, bag), at, bag)
  assert.equal(hud().length, 1)
  assert.ok(bag.focusOn('dispatch') && !hud()[0].done)
  assert.equal(dayPlan(questBits(home, bag), home, bag)[0].task, 'return-room')
  const sheet = bag.roomPrint
  assert.ok(!bag.openRoom(load().roomPrint))
  disk.full = true
  assert.ok(!bag.openRoom(sheet) && !bag.knows('spare-place') && !bag.roomPrint.seen)
  disk.full = false
  assert.ok(bag.openRoom(sheet) && load().knows('spare-place') && load().roomPrint.seen)
  assert.ok(!tasks().includes('return-room') && !load().knows('quiet-room'))
  assert.ok(hud().length && hud(s).length && bag.focusOn(''))
  for (const at of [home, s]) {
    assert.deepEqual(hud(at), [])
    assert.ok(dayPlan(questBits(at, bag), at, bag).length)
  }
  assert.ok(hud({ ...s, x: 777, z: 1066 }).length)
  bag.nextDay()
  assert.deepEqual(load().roomPrint.line, ink)
})

test('the press shows the actual drawing and every control can be seen from each of four arrivals', () => {
  const scene = new Scene(), render = pressSidingView(scene)
  const { s, p } = atPress()
  const item = name => scene.getObjectByName(name)
  const check = (keys, patch) => {
    Object.assign(p, patch)
    render(s)
    scene.updateMatrixWorld()
    const visible = []
    item('dawn press').traverseVisible(mesh => { if (mesh.isMesh) visible.push(mesh) })
    for (const [slot, at] of pressLandings(1).slice(0, 4).entries()) {
      const eye = new Vector3(at.x, at.y + 1.77, at.z)
      for (const [key, name] of Object.entries(keys)) {
        const ray = new Raycaster(eye, new Vector3().subVectors(controls[key], eye).normalize())
        const [hit] = ray.intersectObjects(visible, false)
        assert.ok(name.includes(hit?.object.name), slot + ' ' + key + ' ' + hit?.object.name)
      }
    }
  }
  const parts = { lamp: ['green shade', 'light switch'], lever: ['press lever'], wheel: ['flywheel'] }
  check(parts, { counterweight: null, wired: false })
  assert.ok(!item('test cut').visible && !item('telephone eye').visible)
  for (const counterweight of [20, 40, 60, 0, 40]) {
    check(parts, { counterweight, wired: true })
    assert.ok(item('test cut').visible && item('telephone eye').visible)
    const labels = item('test cut').children.filter(child => child.visible)
    assert.deepEqual(labels.map(child => child.name), counterweight ? [counterweight + ' g'] : [])
  }
  for (const cue of ['ivory-mark', 'wagon-mark', 'balance-mark']) {
    check({ ...parts, slip: ['carbon slip', 'pencil mark'] }, { cue })
    assert.ok(item(cue).visible)
  }
  const pilot = item('telephone eye').material.color
  assert.equal(pilot.getHex(), 0x66ffbf)
  check(parts, { cue: null, beam: 1.4 })
  assert.equal(pilot.getHex(), 0xffdc82)
  check(parts, { beam: 0 })
  assert.equal(pilot.getHex(), 0x66ffbf)
  check({ ...parts, out: ['fifth castor'] },
    { cue: null, stamps: 3, lit: true, receipt: 1, rise: 1, filed: true })
  assert.equal(pilot.getHex(), 0xffdc82)
  assert.ok(item('CRT 06:01').visible && !item('CRT 05:59').visible && !item('balance-mark').visible)
  check({ ...parts, in: ['fifth castor'] }, { slide: 0, out: false })
  assert.ok(!item('CRT 06:01').visible && !item('CRT 05:59').visible)
  assert.ok(!item('blanket print').visible && !item('dispatch').visible)
  check({ bed: ['study furniture', 'blanket print'] }, { sealed: true, seal: 1 })
  assert.ok(item('blanket print').visible && item('dispatch').visible)
  s.roomProof = null
  render(s)
  assert.ok(!item('double register').visible && !item('fifth castor').visible && item('six o’clock').visible)
})

test('a removal, an unfamiliar impression or a broken order cannot forge a delivery', () => {
  for (const value of [{ neural: false, linked: true }, { weighbill: 1 }, { learned: ['day-press'] }]) {
    const { bag } = atPress({ ...seed, ...value })
    assert.ok(!bag.sendRoom('out', bag.loadInk))
  }
  const { bag } = atPress()
  assert.ok(!bag.sendRoom('over', bag.loadInk) && !bag.sendRoom('out', ink))
  for (const order of [{ place: 'out', line: [-1] }, { place: 'in', line: '123' }, { place: 'in' },
    { place: 'outside', line: ink }, null]) {
    const { bag } = atPress({ ...seed, learned: ['day-press', 'direct-line'], roomOrder: order, roomPrint: order })
    assert.ok(!bag.roomOrder && !bag.roomPrint)
  }
  play('explore')
  const plain = pocket(undefined, () => ({ getItem: () => JSON.stringify({ ...seed, learned: ['day-press', 'direct-line'],
    roomPrint: { place: 'in', line: ink } }) }), null)
  assert.ok(!plain.roomPrint && !plain.sendRoom('in', ink))
})

test('a standalone dawn with no disk space keeps the new proof through a failed reading and reload', () => {
  const { disk } = atPress({ ...seed, learned: ['direct-line', 'day-press'] })
  let copy
  const tab = { getItem: () => copy, setItem: (_, value) => { copy = value } }
  const load = () => pocket(undefined, () => disk, tab)
  const bag = load()
  assert.ok(bag.sendRoom('in', bag.loadInk))
  bag.nextDay()
  assert.ok(bag.openRoom(bag.roomPrint))
  assert.ok(bag.rememberTea(2))
  assert.ok(bag.sendRoom('out', bag.loadInk))
  disk.full = true
  bag.nextDay()
  const resumed = load()
  assert.equal(resumed.roomOrder, undefined)
  assert.equal(resumed.roomPrint.sugar, 2)
  assert.equal(resumed.openRoom(resumed.roomPrint), false)
  disk.full = false
  resumed.keepForage()
  const saved = pocket(undefined, () => disk, null)
  assert.equal(saved.roomOrder, undefined)
  assert.equal(saved.roomPrint.sugar, 2)
  assert.ok(saved.openRoom(saved.roomPrint))
})

test('a sealed proof keeps the order at the lever even if the next glass is different', () => {
  const ready = { ...seed, learned: ['direct-line', 'day-press'] }
  const { bag, load } = atPress(ready)
  assert.ok(bag.rememberTea(1))
  assert.ok(bag.sendRoom('out', bag.loadInk))
  assert.equal(bag.roomOrder.sugar, 1)
  assert.ok(bag.rememberTea(0))
  assert.equal(load().roomOrder.sugar, 1)
  bag.nextDay()
  assert.ok(bag.rememberTea(2))
  assert.equal(load().roomPrint.sugar, 1)
  assert.ok(bag.sendRoom('out', bag.loadInk))
  assert.equal(load().roomOrder.sugar, 2)
  assert.equal(load().roomPrint.sugar, 1)
  assert.ok(bag.sendRoom('in', bag.loadInk))
  assert.equal(load().roomOrder.sugar, undefined)
  for (const v of ['1', -1, 3, .9, {}, null]) {
    const damaged = atPress({ ...ready, lastTea: v, roomPrint: { line: ink, sugar: v, place: 'out' } }).bag
    assert.equal(damaged.roomPrint.sugar, undefined)
    assert.equal(damaged.state().lastTea, undefined)
    assert.equal(damaged.rememberTea(v), false)
  }
  const off = atPress({ ...ready, neural: false, linked: true, lastTea: 0 }).bag
  assert.equal(off.rememberTea(2), false)
  assert.equal(off.state().lastTea, 0)
})
