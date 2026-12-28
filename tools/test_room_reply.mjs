import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { claimStamp } from '../src/claimPaper.js'
import { dialId } from '../src/dialPlan.js'
import { hookId, wireId } from '../src/strandTools.js'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { pressLandings, pressMachine } from '../src/pressSidingPlan.js'
import { dayPlan, questBits } from '../src/questTracker.js'
import { returnObstacle } from '../src/returnVisit.js'
import { replyCard } from '../src/roomCard.js'
import { foldRoom, replyPoint, replyTarget, studyLanding } from '../src/roomReply.js'
import { roomReplyView } from '../src/roomReplyView.js'
import { flatRoom, stairFloor, stairStep } from '../src/stairPlan.js'
import { spot } from '../src/teaPlan.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { eyeHeight, walker } from '../src/walk.js'
import { walkView } from '../src/walkView.js'
import { readHeights, readTown } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  if (english) toggleLanguage()
  play('explore')
})

const town = readTown(), { H } = walkingTerrain(readHeights(), town)
const line = [2048, 9173, 13848, -1, 8923]
const order = { place: 'out', line, seen: false }
const house = { mode: 'walk', watch: { day: 5 }, weather: 'clear', season: 1, stairStep: flatStep,
  ...spot([4.6, -2]), arms: 1, bob: 0, fling: Infinity }
const bend = { ...house, stairStep: 0, ...pressLandings(1)[0], roomProof: {} }
const ink = { neural: true, issued: true, weighbill: 3, loadInk: line, learned: ['direct-line', 'day-press'] }
const open = data => pocket(undefined, () => ({ getItem: () => JSON.stringify(data), setItem() {} }), null)
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)

test('no letter on an ordinary morning, while filing or on an unsigned or incomplete save', () => {
  const scene = new Scene(), show = roomReplyView(scene)
  for (const data of [{}, ink, { ...ink, roomOrder: order }, { ...ink, roomPrint: order, loadInk: null },
    { ...ink, roomPrint: order, weighbill: 2 }, { ...ink, roomPrint: order, learned: ['day-press'] }]) {
    const s = { ...house, roomPrint: open(data).roomPrint }
    show(s)
    assert.ok(!s.roomPrint)
    assert.ok(!replyTarget(s, () => s.y + 1.62, () => 0))
    assert.equal(scene.children.length, 0)
  }
  const bag = open(ink)
  assert.ok(bag.sendRoom('out', bag.loadInk))
  assert.equal(bag.roomPrint, undefined)
  bag.nextDay()
  assert.deepEqual(bag.roomPrint, order)
  const s = { ...house, roomPrint: bag.roomPrint }
  show(s)
  assert.equal(scene.children.length, 1)
  const clip = scene.children[0]
  assert.ok(clip.visible)
  const hit = () => replyTarget(s, () => s.y + 1.62, () => 0)
  assert.ok(hit())
  assert.ok(!replyTarget(s, () => s.y + 1.62, () => .4))
  for (const where of [{ chairSlide: .5 }, { seat: {} }, { binoculars: {} }, { wave: 1 },
    { jump: .1 }, { stairStep: 0 }, spot([5.38, -3.2]), spot([4.7, -.85])])
    assert.ok(!replyTarget({ ...s, ...where }, () => s.y + 1.62, () => 0))
  show(bend)
  assert.ok(!clip.visible)
  play('explore')
  show(s)
  assert.ok(!clip.visible && !hit())
})

test('four independent landings point at the clipped card with the real study chair in either position', () => {
  const scene = new Scene(), show = roomReplyView(scene)
  const s = { ...bend, roomPrint: order }, player = walker(town, s, true, H)
  const bag = open({ ...ink, roomOrder: order })
  for (const season of [0, 1, 2, 3]) for (const chairSlide of [0, 1]) {
    const arrived = []
    for (let slot = 0; slot < 4; slot++) {
      Object.assign(s, bend, { chairSlide, chairPulled: !!chairSlide, season })
      const at = studyLanding(s, player, [], slot)
      assert.ok(at, 'slot ' + slot)
      assert.deepEqual(foldRoom(s, bag, player, arrived, slot, true), { at })
      const crew = pressLandings(1).slice(0, 4).map((p, i) => ({ ...p, slot: i })).filter(p => p.slot !== slot)
      assert.deepEqual(studyLanding(s, player, crew, slot), at)
      assert.equal(flatRoom(at.x, at.z), 'computer')
      assert.equal(stairStep(at.x, at.z, flatStep), flatStep)
      assert.equal(stairFloor(at.x, at.z, flatStep), house.y)
      assert.ok(arrived.every(a => dist(at, a) > .93))
      arrived.push({ ...at, y: house.y, slot })
      player.reset()
      Object.assign(s, walkView(s, player, { position: at, lens: 65 }))
      assert.deepEqual([s.x, s.z, s.stairStep], [at.x, at.z, flatStep])
      const eye = () => player.surface(s.x, s.z) + eyeHeight(s)
      const from = new Vector3(s.x, eye(), s.z)
      const direction = new Vector3(-Math.sin(s.yaw)*Math.cos(s.pitch), -Math.sin(s.pitch), -Math.cos(s.yaw)*Math.cos(s.pitch))
      const target = replyTarget(s, eye, p => new Vector3().copy(p).sub(from).angleTo(direction))
      assert.equal(target?.what, order, 'must reach the card from slot ' + slot)
      show(s)
      scene.updateMatrixWorld()
      const card = scene.getObjectByName('chair reply')
      assert.ok(card.position.distanceTo(replyPoint(s)) < 1e-6)
      assert.ok(new Raycaster(from, direction).intersectObject(card).length)
    }
  }
})

test('a traveller never lands on Grandma or a moving player. A crowded room can be tried again', () => {
  const s = { ...bend }, player = walker(town, s, true, H)
  const bag = open({ ...ink, roomOrder: order })
  const places = [0,1,2,3].map(slot => studyLanding(s, player, [], slot))
  const peers = [1,2,3].map(slot => ({ ...pressMachine, slot, told: places[slot] }))
  assert.deepEqual(studyLanding(s, player, peers), places[0])
  s.grandma = places[0]
  assert.ok(foldRoom(s, bag, player, peers, 0, true).error)
  const free = peers.pop().told
  assert.deepEqual(studyLanding(s, player, peers), free)
  assert.ok(bag.roomOrder && !bag.roomPrint)
  const crew = [1,2].map(slot => ({ ...pressMachine, slot }))
  assert.deepEqual(studyLanding(s, player, crew), places[3])
})

test('only a signed order grants the bed journey. Only turning the delivered paper releases the crease', () => {
  const s = { ...house }, player = walker(town, s, true, H)
  const bag = open(ink)
  const ride = (home, blocked) => foldRoom(s, bag, player, [], 0, home, blocked)
  assert.ok(!ride(false))
  Object.assign(s, bend)
  assert.ok(!ride(true))
  assert.ok(bag.sendRoom('in', bag.loadInk) && ride(true).at)
  s.roomProof = null
  assert.ok(!ride(true))
  Object.assign(s, house)
  assert.ok(!ride(false))
  bag.nextDay()
  assert.ok(!ride(false))
  assert.ok(bag.openRoom(bag.roomPrint))
  assert.ok(!returnObstacle(s, player, 100, false, 'proof'))
  assert.ok(returnObstacle(s, player, 100, false))
  const hurt = returnObstacle(s, player, 99, false, 'proof')
  assert.ok(hurt)
  assert.deepEqual(ride(false, hurt), { error: hurt })
  const landing = ride(false).at
  assert.equal(landing.stairStep, 0)
  assert.ok(dist(landing, pressLandings(1)[0]) < .01)
  assert.ok(foldRoom(s, { roomPrint: bag.roomPrint }, player, [], 0, false).error)
  Object.assign(s, bend)
  assert.ok(!ride(false) && ride(true).at)
  play('explore')
  assert.ok(!ride(true))
})

test('the return fold can put the wire rocket away, never a live line, a meal or somebody else’s hold', () => {
  const player = walker(town, { ...bend }, true, H)
  for (const food of [wireId, hookId, dialId]) {
    const s = { ...bend, food }
    assert.equal(returnObstacle(s, player, 100, false, 'proof'), undefined)
    assert.ok(returnObstacle(s, player, 100, false, 'freight'))
    for (const patch of [{ cast: true }, { tied: true }, { fling: .1 }, { hold: 'log' }, { jump: .22 }, { food: 'home-tea' }])
      assert.ok(returnObstacle({ ...s, ...patch }, player, 100, false, 'proof'))
    assert.ok(returnObstacle(s, { ...player, reeling: true }, 100, false, 'proof'))
  }
})

test('one signed address makes an earlier blank at the press worth revisiting, never before', () => {
  const tasks = data => {
    const bag = open(data)
    return dayPlan(questBits(house, bag), house, bag, 100).map(row => row.task)
  }
  const blank = { learned: ['blank-press'] }
  assert.ok(!tasks(blank).includes('retry-press'))
  assert.ok(!tasks({ neural: true }).includes('retry-press'))
  assert.equal(tasks({ ...blank, neural: true })[0], 'retry-press')
  assert.ok(!tasks({ neural: true, learned: ['blank-press', 'day-press'] }).includes('retry-press'))
  const duty = { ...house, x: 460, z: -110, feederOn: true, direct: { answered: false } }
  const bag = open({ ...blank, neural: true, issued: true })
  const leads = dayPlan(questBits(duty, bag), duty, bag, 100).map(row => row.task)
  assert.equal(leads[0], 'handsets', 'a ringing phone comes before an old blank from the press')
  assert.ok(leads.includes('retry-press'))
})

test('the crease, the two possible replies and the tiny wagon number are legible on either language setting', () => {
  for (const place of ['in', 'out']) {
    const reply = { place, line, sugar: 2 }
    for (const en of [false, true]) {
      if (en !== english) toggleLanguage()
      const face = replyCard(reply, false), back = replyCard(reply, true)
      for (const text of ['05:58','14.VI','61543963','7–20','M0 8h.01', en ? '4 Novostroyek' : 'Новостроек, 4']) {
        assert.ok(face.includes(text))
        assert.ok(back.includes(text))
      }
      assert.match(back, place === 'in' ? /Спи\.|Go back to sleep\./ : /два\?|sugars\?/)
      assert.ok(!face.includes('sugars') && !face.includes('Спи.'))
    }
  }
  assert.ok(!replyCard({ place: 'out', line: ['<h1>'] }, true).includes('<h1>'))
})

test('the paper can ask how you take tea, but can only recall a preference it heard', () => {
  for (const [sugar, ru, en] of [
    [undefined, 'Тебе налить?', 'Tea?'], [0, 'Всё так же без сахара?', 'Still no sugar?'],
    [1, 'Тебе один, да?', 'Just the one sugar?'], [2, 'Тебе по-прежнему два?', 'Still two sugars?'],
  ]) for (const useEnglish of [false, true]) {
    if (english !== useEnglish) toggleLanguage()
    const reply = { place: 'out', line, sugar }, message = english ? en : ru
    const back = replyCard(reply, true)
    assert.ok(back.includes(message))
    assert.ok(!replyCard(reply, false).includes(message))
    assert.ok(!replyCard({ ...reply, place: 'in' }, true).includes(message))
    assert.equal(back.match(/<rect /g)?.length ?? 0, sugar ?? 0)
  }
})

test('the dispatch shows the freight scratch, but the hand at home signs with the first envelope', () => {
  const pencil = [641, 4129, -1, 4801, 8199]
  for (const place of ['in', 'out']) for (const mark of ['pine', 'moon', 'fish']) {
    for (const drawing of [pencil, undefined]) {
      const bag = open({ ...ink, claim: { stage: 'sent', mark }, pencil: drawing, roomPrint: { ...order, place } })
      const front = replyCard(bag.roomPrint, false, bag), back = replyCard(bag.roomPrint, true, bag)
      assert.ok(front.includes('M0 8h.01') && !front.includes('M129 2h.01'))
      assert.ok(!front.includes('returnSignature'))
      assert.ok(back.includes('M0 8h.01'), 'the other side still shows through')
      const address = back.split('class="returnSignature"')[1]
      assert.ok(address.includes(claimStamp(mark, 107, 204, .7)))
      assert.equal(address.includes('M129 2h.01'), !!drawing)
      assert.ok(!address.includes('M0 8h.01'))
    }
  }
  const bad = { claim: { mark: '<img>' }, pencil: ['<image>'] }
  const old = replyCard(order, true, bad)
  assert.equal(old, replyCard(order, true))
  assert.ok(!old.includes('<img>') && !old.includes('<image>'))
})
