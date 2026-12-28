import assert from 'node:assert/strict'
import test from 'node:test'
import { firstAid } from '../src/firstAid.js'
import { fieldLabel, fieldOffer } from '../src/fieldActions.js'
import { foldButton } from '../src/foldRoomPlan.js'
import { play } from '../src/gameMode.js'
import { changeWear } from '../src/lostPlan.js'
import { resolveChoice } from '../src/offers.js'
import { pharmacy } from '../src/pharmacyPlan.js'
import { pocket } from '../src/pocket.js'
import { benchOffer, fitAt, workbench } from '../src/retrofit.js'
import { sharedDoors, readDoor, readDoors } from '../src/sharedDoors.js'
import { surveyPoint } from '../src/surveyPlan.js'
import { treadOf } from '../src/tread.js'
import { walker } from '../src/walk.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function save(initial) {
  const data = new Map()
  if (initial) data.set('kuznechnoe.tuesday.v2.pocket.v1', JSON.stringify(initial))
  const store = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) }
  return () => pocket(() => {}, () => store, null)
}

test('old conversations keep the extra dressing space and the actual supply on reload', () => {
  const load = save({ kerchief: { met: true, tea: true, inside: true, days: 7 }, care: { dressings: 1 } })
  const bag = load()
  const aid = firstAid({ s: { mode: 'walk' }, bag, sound() {} })
  assert.deepEqual(bag.visits, { met: true, tea: true, mark: false, inside: true, pocket: true })
  assert.equal(aid.capacity, 3)
  assert.equal(aid.status().dressings, 1)
  bag.rememberGrandma('show')
  aid.enlarge()
  const next = load()
  assert.deepEqual(next.visits, { met: true, tea: true, mark: true, inside: true, pocket: true })
  assert.equal(next.care.dressings, 1)
  assert.equal(Object.hasOwn(next.state(), 'kerchief'), false)
  assert.equal(Object.hasOwn(next.state().visits, 'days'), false)
})

test('a saved capacity flag cannot substitute for a conversation', () => {
  const bag = save({ visits: { met: true, tea: 'yes', mark: 1, pocket: true } })()
  const aid = firstAid({ s: { mode: 'walk' }, bag, sound() {} })
  assert.equal(aid.capacity, 2)
  assert.equal(bag.rememberGrandma('tea').pocket, false)
  assert.equal(bag.rememberGrandma('show').pocket, true)
  aid.enlarge()
  assert.equal(aid.status().dressings, 3)
})

test('treatment, refills and walking shoes survive reloading without affecting another game', () => {
  const load = save(), bag = load(), s = { mode: 'walk', x: 10, z: 10 }
  assert.ok(!bag.wear('felt'))
  assert.ok(!bag.tryPair('missing'))
  assert.ok(bag.tryPair('felt'))
  assert.ok(bag.tryPair('rubber'))
  const patient = bag => firstAid({ s, bag, sound() {} })
  patient(bag).impact(12, 'stone', 0)
  const back = load(), aid = patient(back)
  assert.equal(back.shoes, 'rubber')
  assert.ok(back.wear('felt'))
  assert.ok(aid.status().bleeding)
  assert.ok(aid.bandage())
  assert.ok(!aid.bandage())
  assert.equal(patient(load()).status().dressings, 1)
  assert.ok(patient(load()).status().bandaged)
  const stand = (u, v) => { [s.x, s.z] = pharmacy.point(u, v) }
  stand(5.31, 4.2)
  assert.ok(!aid.target(() => 0))
  stand(5.31, 2.68)
  assert.ok(!aid.target(() => .7))
  assert.equal(aid.target(() => .1).kind, 'dressings')
  aid.refill()
  assert.equal(patient(load()).status().dressings, 2)
  assert.ok(!aid.target(() => 0))
  aid.dawn()
  assert.equal(patient(load()).status().health, 100)
  assert.equal(load().shoes, 'felt')
  play('explore')
  assert.equal(load().shoes, 'street')
  assert.ok(!load().tryPair('felt'))
  assert.ok(!load().care)
})

test('a dressing can be used looking down unless promised to another walker', () => {
  const bag = save()(), s = { mode: 'walk', pitch: .5, x: 10, z: 10 }
  const aid = firstAid({ s, bag, sound() {} })
  const aim = () => fieldOffer(s, bag, {}, aid, () => true)
  aid.impact(12, 'stone', 0)
  assert.ok(aid.status().bleeding)
  assert.equal(aim(), undefined)
  s.pitch = 1.16
  const treat = aim()
  assert.equal(treat.kind, 'bandage')
  assert.equal(aid.status().dressings, 2)
  const settle = aid.reserve()
  assert.equal(resolveChoice(aim(), treat), undefined)
  assert.equal(aid.bandage(), false)
  settle(false)
  assert.equal(aim().kind, 'bandage')
  assert.ok(aid.bandage())
  assert.equal(aid.status().dressings, 1)
  assert.equal(aim(), undefined)
  assert.ok(!aid.bandage())
})

test('only the right owned shoes are offered to get unstuck, without trying on shop stock', () => {
  const bag = save({ pairs: ['rubber', 'felt'], shoes: 'felt' })()
  const s = { mode: 'walk', pitch: 0, get shoes() { return bag.shoes } }
  const aim = (free = true) => fieldOffer(s, bag, {}, null, () => free)
  assert.equal(aim(), undefined)
  s.stuck = 'bog'
  assert.equal(aim(false), undefined)
  assert.equal(fieldOffer(s, save()(), {}, null, () => true), undefined)
  const boot = aim()
  assert.equal(fieldLabel(boot)[2].garment, 'rubber')
  s.stuck = 'snow'
  assert.equal(resolveChoice(aim(), boot), undefined)
  assert.equal(aim(), undefined, 'already wearing felt')
  s.stuck = 'bog'
  assert.ok(changeWear(s, bag, 'feet', aim().what))
  assert.equal(s.shoes, 'rubber')
  assert.equal(aim(), undefined)
  s.stuck = 'snow'
  assert.equal(aim().what, 'felt')
  s.jump = .1
  assert.equal(aim(), undefined)
  s.jump = 0
  play('explore')
  assert.equal(aim(), undefined)
})

test('on ice, shop grips and crafted cleats remain distinct and require a stop', () => {
  const bag = save({ pairs: ['studs'], crafts: { cleats: 1 } })()
  const s = { mode: 'walk', pitch: 1.2, season: 3, onIce: true, get shoes() { return bag.shoes } }
  let speed = .4
  const aim = () => fieldOffer(s, bag, { velocity: () => ({ x: speed, z: 0 }) }, null, () => true)
  assert.equal(aim(), undefined)
  speed = 0
  const cleats = aim()
  assert.equal(cleats.kind, 'cleats')
  const grips = cleats.more[0]
  assert.equal(grips.what, 'studs')
  assert.ok(changeWear(s, bag, 'feet', grips.what))
  assert.equal(aim(), undefined)
  assert.equal(resolveChoice(aim(), cleats), undefined)
})

test('the switch remains primary and stale choices cannot toggle it or alter the wrong item', () => {
  const bag = save()(), s = { mode: 'walk', x: surveyPoint.x + 1, z: surveyPoint.z + .5 }
  const eye = () => surveyPoint.y + .3
  const at = (what, free = true) => benchOffer({ kind: 'strand', what, off: .01 }, s, eye, bag, () => free)
  const start = at(surveyPoint)
  assert.equal(start.intent, 'start')
  assert.equal(start.more, undefined)
  s.surveyOn = true
  const stop = at(surveyPoint)
  assert.equal(stop.intent, 'stop')
  assert.equal(resolveChoice(stop, start), undefined)
  const upgrade = stop.more[0]
  assert.equal(upgrade.id, 'lens')
  assert.equal(bag.fitted('lens'), false, 'looking at the machine never alters gear')
  assert.equal(resolveChoice(at(surveyPoint, false), upgrade), undefined)
  assert.equal(at({ act: 'wire' }).more, undefined)
  s.surveyOn = false
  assert.equal(resolveChoice(at(surveyPoint), upgrade), undefined)
  assert.equal(resolveChoice(at(surveyPoint), stop), undefined)
  s.surveyOn = true
  s.x += 4
  assert.equal(resolveChoice(at(surveyPoint), upgrade), undefined)
  s.x -= 4
  bag.useLens()
  assert.equal(at(surveyPoint).more, undefined)
  bag.takeLens()
  assert.ok(fitAt(s, eye, bag, resolveChoice(at(surveyPoint), upgrade).id))
  assert.equal(at(surveyPoint).more, undefined)
  const what = { ...foldButton, act: 'fold' }
  const fold = () => benchOffer({ kind: 'strand', what }, s, () => what.y + .5, bag, () => true)
  Object.assign(s, { x: what.x, z: what.z - 1.3, foldOpen: true, foldOn: true })
  assert.equal(fold().more, undefined, 'bring the slippers first')
  bag.tryPair('felt')
  assert.equal(fold().more[0].id, 'felt')
  assert.equal(resolveChoice(fold(), upgrade), undefined)
  play('explore')
  assert.equal(fold().more, undefined)
})

test('a live bench fits the item in this bag only, even if a friend threw the switch', () => {
  const load = save(), bag = load(), other = save()()
  const s = { mode: 'walk', x: surveyPoint.x + 1, z: surveyPoint.z + .5 }
  const eye = () => surveyPoint.y + .3
  assert.ok(!fitAt(s, eye, bag, 'lens'))
  s.surveyOn = true
  assert.equal(workbench(s, eye), 'lens')
  assert.ok(!fitAt(s, eye, bag, 'felt'))
  assert.ok(bag.useLens())
  assert.ok(!fitAt(s, eye, bag, 'lens'))
  bag.takeLens()
  assert.ok(fitAt(s, eye, bag, 'lens'))
  assert.equal(load().lenses, 1)
  assert.ok(!fitAt(s, eye, bag, 'lens'))
  assert.ok(!other.fitted('lens'))
  s.x -= 2
  s.z -= 1
  assert.ok(!workbench(s, eye))
  const here = () => foldButton.y + .4
  Object.assign(s, { x: foldButton.x, z: foldButton.z - 1.3, foldOpen: true, foldOn: true })
  assert.ok(!fitAt(s, here, bag, 'felt'))
  bag.tryPair('felt')
  assert.ok(!fitAt(s, () => here() + 3, bag, 'felt'))
  s.foldOn = false
  assert.ok(!fitAt(s, here, bag, 'felt'))
  s.foldOn = true
  assert.ok(fitAt(s, here, bag, 'felt'))
  assert.ok(load().fitted('lens') && load().fitted('felt'))
  assert.ok(!load().retrofit('rubber'))
  play('explore')
  assert.ok(!workbench(s, here))
  assert.ok(!load().retrofit('lens'))
})

test('a corrupted load cannot give an unowned pair, a bogus upgrade or extra dressings', () => {
  const bag = save({ pairs: ['missing'], shoes: 'felt', fitted: ['felt', 'jet'], care: { dressings: 12 } })()
  assert.equal(bag.shoes, 'street')
  assert.ok(!bag.hasPair('missing') && !bag.fitted('jet') && !bag.fitted('felt'))
  assert.equal(firstAid({ s: {}, bag }).status().dressings, 2)
})

test('the felt lining cushions an actual drop, leaving very high falls dangerous', () => {
  function fall(padded, height) {
    const s = { x: 0, z: 0, mode: 'walk', season: 1, yaw: 0, pitch: 0, shoes: 'felt', padded }
    const bag = save()()
    const aid = firstAid({ s, bag, sound() {} })
    const flat = () => 5, tread = treadOf({ s, stand: () => p.stand(), underfoot: () => 'stone' })
    const p = walker({ buildings: [], lakes: [] }, s, true, flat, flat, [], undefined, { tread, impact: aid.impact })
    s.jump = height
    p.step(2, 0, 0, false)
    assert.equal(bag.knows('soft-step'), padded && height === 5)
    return aid.status()
  }
  assert.equal(fall(true, .5).health, 100)
  assert.ok(fall(false, 5).bleeding)
  assert.equal(fall(true, 5).health, 100)
  assert.ok(fall(true, 15).bruised)
})

test('older rows keep their switches and start with the feeder off', () => {
  const a = { strandLatch: true, strandSpan: true, surveyOn: true, feederOn: true }, b = {}
  const row = sharedDoors(a).row(), peer = sharedDoors(b)
  const yard = row.slice(0, -3), quarry = row.slice(0, -1)
  assert.equal(readDoors(yard), yard + '000')
  assert.equal(readDoors(quarry), quarry + '0')
  assert.ok(!readDoors(row.slice(0, -2)))
  assert.ok(!readDoors(row.slice(0, -1) + '2'))
  peer.match(readDoors(row), true)
  assert.ok(b.strandSpan && b.surveyOn && b.strandLatch && b.feederOn)
  peer.match(readDoors(quarry), true)
  assert.ok(b.strandSpan && b.surveyOn && b.strandLatch && !b.feederOn)
  peer.match(readDoors(yard), true)
  assert.ok(b.strandLatch && !b.strandSpan && !b.surveyOn && !b.feederOn)
  assert.deepEqual(peer.changes(), [])
})

test('only a story walker can engage the feeder, and there is no off command', () => {
  const s = {}, doors = sharedDoors(s)
  const morning = doors.row()
  assert.equal(s.feederOn, false)
  s.feederOn = true
  const [[i, way]] = doors.changes()
  assert.deepEqual(readDoor(i + ' ' + way), [i, 1])
  assert.equal(readDoor(i + ' 0'), undefined)
  assert.ok(doors.match(morning, true))
  assert.equal(s.feederOn, false)
  assert.deepEqual(doors.changes(), [])
  play('explore')
  const outside = {}, walk = sharedDoors(outside)
  assert.equal(outside.feederOn, undefined)
  outside.feederOn = true
  assert.deepEqual(walk.changes(), [])
  assert.equal(readDoor(i + ' 1'), undefined)
  assert.equal(readDoors(morning), undefined)
})
