// There is nothing in the inventory that cannot be thrown away, and nobody gets stuck without it.
import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { apparelIds, isApparel, isOnlyOne, outlastsNight, wearPlace } from '../src/apparel.js'
import { crackerIds } from '../src/crackerPlan.js'
import { findIds } from '../src/foragePlan.js'
import { foodIds } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { garments } from '../src/garments.js'
import { isHat } from '../src/hats.js'
import { carried } from '../src/items.js'
import { bareFor, changeWear, fits, kinds, space, tryOnLayer, tryOnPair } from '../src/lostPlan.js'
import { looseIds, paperIds } from '../src/paperPlan.js'
import { dayPlan } from '../src/questTracker.js'
import { layerRack, shoeRack } from '../src/shoes.js'
import { canIds } from '../src/sprayPlan.js'
import { deckId } from '../src/tapeList.js'
import { flingTime, isThing } from '../src/tossPlan.js'
import { installCanvas } from './pageParts.mjs'
import { walker } from './throwFixture.mjs'
import { collectToken, deliver } from './tokenFixture.mjs'

installCanvas()
const { thingModel } = await import('../src/thingView.js')
const { pocketMirror } = await import('../src/pocketMirror.js')

afterEach(() => play('explore'))

const linked = { neural: true, issued: true }
const story = (data = {}, more) => walker({ ...linked, ...data }, { game: 'tuesday', ...more })
const ids = (s, bag) => kinds(s, bag).map(i => i.id)
// The old jacket goes by another name on the ground.
const inBag = id => id === 'jacketBlue' ? 'starterJacket' : id, onGround = id => id === 'starterJacket' ? 'jacketBlue' : id
const inTheHand = { rockets: 'rocket', sparklers: 'sparkler' }

// How to get one of each. What the inventory shows and is not in this list fails the test below.
const get = id => ({ s, bag }) => {
  if (id === 'helmet') s.packedHelmet = 4
  else if (id === 'token') assert.ok(changeWear(s, bag, 'ear', null))
  else if (isHat(id)) assert.ok(bag.takeHat(id))
  else if (id === 'backpack') {
    bag.takePack()
    assert.ok(changeWear(s, bag, 'back', null))
  } else if (isApparel(id)) {
    // A watch may find its free clip first. The second one is in the pocket.
    for (let i = 0; i < 2 && !bag.packed(id); i++) assert.ok(bag.takeWear(id, false), id)
    assert.ok(bag.packed(id), id)
  } else if (id === 'lens') assert.ok(bag.lenses || bag.takeLens())
  else if (id === 'rockets') bag.takeRockets(1)
  else if (id === 'sparklers') bag.takeSparklers(1)
  else if (id === 'snowball') Object.assign(s, { hasSnowball: true, season: 3 })
  else if (crackerIds.includes(id)) bag.takeCrackers(id, 1)
  else if (canIds.includes(id)) bag.cans.add(id)
  else if (findIds.includes(id)) Object.assign(s, { [id]: 1, ...(id === 'clocks' && { fluff: 2 }) })
  else bag.buyFood(id)
}
const things = ['lens', 'rockets', 'sparklers', 'snowball', ...crackerIds, ...canIds, ...findIds, ...foodIds,
  ...new Set(apparelIds.map(inBag))]

test('whatever can be in the inventory can be thrown out of the hand and picked up again', () => {
  for (const id of things.filter(id => id !== deckId)) {
    const t = story(), { s, bag, hold, lying } = t
    get(id)(t)
    const owned = () => carried(s, bag, false).concat(kinds(s, bag)).find(i => i.id === id), before = owned()
    assert.ok(before, id)
    hold(inTheHand[id] ?? id)
    assert.equal(t.toss.inHand()?.k, onGround(id), id)
    // A snowball bursts and has a throw of its own. It can still be laid down.
    if (id === 'snowball') assert.equal(t.toss.put(), id)
    else assert.equal(t.throwIt(.7), onGround(id), id)
    t.run(flingTime + .1)
    assert.equal(lying.size, 1, id)
    const now = owned()
    assert.ok(!now || (now.count ?? 1) < (before.count ?? 1) || now.portions < before.portions, `${id} has left the bag`)
    assert.ok(thingModel(lying.get(1)).userData.half > 0, id)
    assert.ok(!t.toss.refuses(lying.get(1)), `${id} can be taken back`)
    assert.ok(t.lift(), id)
    assert.ok(carried(s, bag, false).some(i => i.id === id) || bag.wears(id), `${id} is back`)
  }
})

test('all that is worn can be laid down straight off the body, and stays away after a reload', () => {
  const worn = [...Object.keys(garments), ...layerRack.map(i => i.id), ...shoeRack.map(i => i.id), 'backpack', 'watch', 'light', 'token']
  for (const id of worn) {
    const t = story(), { s, bag, load } = t
    if (id === 'backpack') bag.takePack()
    else if (garments[id]) assert.ok(bag.takeWear(id, true))
    else if (wearPlace(id) !== 'ear' && !bag.wears(id)) assert.ok(changeWear(s, bag, wearPlace(id), id) || bag.takeWear(id, true), id)
    assert.ok(bag.wears(id), id)
    assert.equal(t.toss.put(id), id, id)
    assert.equal(t.toss.put(id), undefined, 'there is only one')
    for (const it of [bag, load()]) assert.ok(!it.wears(id) && !it.packed(id) && !it.owned(id), id)
    assert.ok(t.lift(), id)
    assert.equal(load().owned(id), 1, id)
  }
})

test('a helmet keeps its colour, and nobody has two', () => {
  const t = walker(), { s, bag, toss, lying } = t
  s.helmet = 3
  assert.equal(toss.put('helmet'), 'helmet')
  assert.deepEqual([s.helmet, s.packedHelmet], [undefined, undefined])
  assert.equal(lying.get(1).r, 3)
  s.helmet = 1
  assert.equal(toss.refuses(lying.get(1)), 'hand')
  delete s.helmet
  assert.equal(toss.refuses(lying.get(1)), false)
  assert.ok(t.lift())
  assert.equal(s.packedHelmet, 3, 'it is in the hand first')
  assert.ok(changeWear(s, bag, 'head', 'helmet'))
  assert.equal(s.helmet, 3)
})

test('a backpack goes on the back at once, and what does not fit any more stays', () => {
  const food = Object.fromEntries(foodIds.filter(id => id !== deckId).slice(0, 26).map(id => [id, 1]))
  const t = walker({ pack: true, food }), { s, bag, toss } = t
  const before = ids(s, bag)
  assert.ok(before.length > 20)
  assert.equal(toss.put('backpack'), 'backpack')
  assert.equal(space(bag), 20)
  assert.deepEqual(ids(s, bag), before, 'nothing falls out')
  assert.equal(fits(s, bag, 'puffer'), false, 'and nothing new goes in')
  assert.equal(toss.refuses({ k: 'backpack' }), false, 'but the backpack does')
  assert.deepEqual(t.lift(), { item: null, equipped: true, gained: { backpack: 1 } })
  assert.ok(bag.pack && t.load().pack)
  assert.equal(toss.refuses({ k: 'backpack' }), 'hand')
})

test('the campfire and desk cannot replace gear before the host answers a pickup', () => {
  for (const k of ['backpack', 'token']) {
    for (const accepted of [true, false]) {
      const { toss, bag, load } = walker({}, { game: 'tuesday', slot: 1 })
      if (k === 'token') assert.ok(deliver(bag))
      const take = () => k === 'token' ? bag.takeToken() : bag.takePack()
      assert.equal(toss.refuses({ k }), false)
      const release = toss.reserve({ k })
      assert.equal(take(), false)
      assert.equal(bag.owned(k), 0)
      release()
      assert.ok(accepted ? toss.collect({ k }) : take())
      assert.equal(bag.owned(k), 1)
      assert.equal(load().owned(k), 1)
    }
  }
})

test('a backpack only goes into a bin that is wide enough', () => {
  for (const [r, inside] of [[.2, false], [.6, true]]) {
    const t = walker({ pack: true }, { rims: [{ i: 0, x: 0, y: .6, z: -1.3, r, deep: .4, wide: r }] })
    t.s.pitch = .6
    assert.ok(changeWear(t.s, t.bag, 'back', null))
    t.hold('backpack')
    assert.equal(t.throwIt(.05), 'backpack')
    assert.equal(t.lying.get(1).b === 0, inside, `${r}`)
  }
})

test('a watch and a flashlight clip on again by themselves and are back in the morning', () => {
  for (const id of ['watch', 'light']) {
    const t = story(), { s, bag, load } = t
    assert.equal(bag.wornTools()[id], id)
    assert.equal(t.toss.put(id), id)
    assert.equal(bag.wornTools()[id], undefined)
    assert.ok(!kinds(s, load()).some(i => i.id === id))
    assert.equal(changeWear(s, bag, id, id), false, 'there is nothing to clip on')
    assert.equal(t.lift().equipped, true)
    assert.equal(load().wornTools()[id], id)
    assert.equal(t.toss.put(id), id)
    bag.nextDay(s)
    assert.equal(bag.owned(id), 1)
    assert.equal(load().owned(id), 1)
  }
})

test('two watches make a stack, and the spare one is the one that goes', () => {
  const t = story(), { s, bag } = t
  assert.ok(bag.takeWear('watch', false))
  assert.equal(kinds(s, bag).find(i => i.id === 'watch').count, null)
  t.hold('watch')
  assert.equal(t.throwIt(), 'watch')
  assert.equal(bag.wornTools().watch, 'watch')
  assert.equal(bag.owned('watch'), 1)
})

test('the shop lends one of each a day', () => {
  for (const { id } of [...layerRack, ...shoeRack]) {
    const t = story(), { s, bag, load } = t
    const tryOn = who => ['coat', 'legs'].includes(id) ? tryOnLayer(s, who, id) : tryOnPair(s, who, id === 'hands' ? id : 'feet', id)
    assert.ok(bag.onRack(id))
    assert.ok(tryOn(bag), id)
    assert.equal(t.toss.put(id), id)
    for (const it of [bag, load()]) {
      assert.ok(!it.onRack(id), 'the hanger is empty')
      assert.ok(!tryOn(it))
      assert.equal(it.owned(id), 0)
    }
    bag.nextDay(s)
    assert.ok(bag.onRack(id))
    assert.ok(tryOn(bag), 'there is another one tomorrow')
  }
})

test('what was bought can be bought again after it was thrown away', () => {
  const t = story({ roubles: 90000 }), { s, bag, load } = t
  for (const id of Object.keys(garments)) {
    assert.ok(bag.buyGarment(id), id)
    assert.ok(!bag.buyGarment(id), 'one is enough')
    assert.equal(t.toss.put(id), id)
    assert.ok(!load().ownsGarment(id))
  }
  const before = bag.roubles
  assert.ok(bag.buyGarment('teal'))
  assert.ok(bag.roubles < before)
  bag.nextDay(s)
  assert.ok(load().ownsGarment('teal'), 'and it is still there the next day')
})

test('only clothes of one’s own lie about until the next day', () => {
  for (const id of apparelIds) {
    const own = isHat(id) || garments[id] || /^starter|^summerTee|^trainers|^jacket/.test(id)
    assert.equal(outlastsNight(id), !!own, id)
  }
})

test('without its owner a token is just brass, and there is never a second one', () => {
  const t = walker({}, { game: 'tuesday' }), { s, bag, load } = t
  assert.equal(t.toss.refuses({ k: 'token' }), 'unlinked', 'nobody carries one before their own')
  assert.ok(collectToken(bag))
  assert.equal(t.toss.refuses({ k: 'token' }), 'hand')
  t.hold('token')
  assert.equal(t.throwIt(), 'token')
  t.run(flingTime + .1)
  for (const it of [bag, load()]) {
    assert.ok(!it.hasToken && it.tokenOut)
    assert.equal(it.claimStage, 'sent')
    assert.equal(it.takeToken(), false, 'the desk stays empty today')
  }
  assert.equal(dayPlan({}, s, bag)[0].task, 'token')
  assert.equal(t.toss.refuses({ k: 'token' }), false)
  assert.ok(t.lift())
  assert.ok(bag.hasToken && !bag.tokenOut)
  assert.ok(bag.installChip())
  assert.equal(t.toss.put('token'), 'token')
  assert.ok(!bag.neural && bag.linked && !bag.hasToken)
  bag.nextDay(s)
  assert.ok(!load().tokenOut)
  assert.ok(load().takeToken(), 'it is on the desk in the morning')
})

test('a sheet of paper is thrown as a ball that tells nobody what it was', () => {
  const seed = { claim: { stage: 'tuned', mark: 'fish', source: '1,2' }, duplicateSource: '3,4', papers: looseIds, paperSeen: { workOrder: 1 },
    weighbill: 3, railway: 2, hatchMask: 3, loopMask: 15 }
  const t = walker(seed, { game: 'tuesday' }), { s, bag, load, lying } = t, sheets = [...bag.papers]
  assert.ok(sheets.length > 10)
  const friend = walker({}, { game: 'tuesday' })
  for (const id of sheets) {
    assert.ok(paperIds.includes(id) && isThing(id))
    t.hold(id)
    assert.equal(t.throwIt(), id, id)
    assert.equal(s.paper, id, 'it leaves with the swing of the arm')
    t.run(flingTime + .1)
    assert.equal(s.paper, null)
    for (const it of [bag, load()]) assert.ok(!it.hasPaper(id) && !it.papers.includes(id) && it.crumpled(id), id)
    const thing = [...lying.values()].at(-1)
    assert.equal(friend.toss.refuses(thing), 'hand')
    assert.equal(friend.toss.collect(thing), false)
    assert.equal(t.toss.refuses(thing), false)
    assert.equal(t.lift().item, id)
    assert.ok(load().hasPaper(id), id)
  }
  assert.deepEqual([...load().papers].sort(), sheets.sort())
  const [one, two] = sheets
  assert.equal(t.toss.put(one), one)
  assert.equal(t.toss.put(two), two)
  bag.nextDay(s)
  assert.ok(!bag.crumpled(one) && !bag.crumpled(two))
})

test('throwing away a sheet that was read takes nothing back that it has led to', () => {
  const t = walker({}, { game: 'tuesday' }), { bag, load } = t
  assert.ok(deliver(bag))
  const facts = it => [it.claimStage, it.needsFax, it.paperSeen('fax'), it.noticedRepeat]
  const before = facts(bag)
  for (const id of [...bag.papers]) assert.equal(t.toss.put(id), id)
  assert.equal(bag.papers.length, 0)
  assert.deepEqual(facts(bag), before)
  assert.deepEqual(facts(load()), before)
  assert.ok(bag.takeToken())
})

test('a throw that cannot be saved or sent changes nothing', () => {
  const t = story({ pack: true, layers: ['coat'], wearing: ['coat'], papers: ['workOrder'] }), { s, bag } = t
  s.helmet = 2
  const worn = ['helmet', 'backpack', 'watch', 'light', 'token', 'coat', 'starterJacket']
  const state = () => JSON.stringify([bag.state(), s.helmet, s.packedHelmet, worn.map(id => [bag.owned(id), bag.wears(id)]), bag.papers])
  const before = state()
  t.fill()
  for (const id of [...worn, 'workOrder']) assert.equal(t.toss.put(id), 'full', id)
  assert.equal(state(), before)
  t.fill(false)
  t.quota()
  for (const id of worn) assert.equal(bag.dropWear(id, false, true), false, id)
  assert.equal(bag.crumple('workOrder', true), false)
  assert.equal(state(), before)
})

test('the mirror has a button to put down each piece of gear', () => {
  const { s, bag } = story({ pack: true, layers: ['coat', 'hands'], wearing: ['coat', 'hands'], pairs: ['felt'], shoes: 'felt', tokenOpen: true, hasToken: true })
  s.helmet = 1
  const html = pocketMirror({ s, bag, icon: () => '', slot: 0, used: 0 })
  const offered = Array.from(html.matchAll(/data-put="(\w+)" *>/g), m => m[1])
  for (const id of ['helmet', 'backpack', 'watch', 'light', 'token', 'coat', 'starterJacket', 'hands', 'felt']) {
    assert.ok(offered.includes(id), id)
    assert.ok(bag.wears(id) || id === 'starterJacket', id)
  }
})

test('only what is free can be put on straight from the ground', () => {
  const { s, bag } = story()
  for (const id of apparelIds.filter(isOnlyOne)) assert.equal(bareFor(s, bag, id), id !== 'token', id)
  bag.takePack()
  s.packedHelmet = 1
  for (const id of apparelIds.filter(isOnlyOne)) assert.equal(bareFor(s, bag, id), false, id)
})
