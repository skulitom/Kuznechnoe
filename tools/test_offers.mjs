import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { actionPrompt, choices, choose, focusPosition, sameOffer, tappedOffer } from '../src/offers.js'
import { aimedWare, stall, takeWare, warePosition } from '../src/wares.js'
import { foodPlay } from '../src/foodPlay.js'
import { palOffer } from '../src/palActions.js'

test('an explicit choice survives reordering but never switches ingredients or recipients', () => {
  const s = { mode: 'walk' }, friend = {}
  const list = ['greet', 'feed'].map(intent => ({ kind: 'friend', off: 0, intent, subject: friend }))
  let current = choices(list)
  const prompt = actionPrompt(s, () => current)
  const shown = prompt.update(0), picked = shown.more[0]
  assert.equal(prompt.action(undefined, picked), list[1])
  current = choices([{ ...picked, off: .05 }, list[0]])
  assert.equal(prompt.action(), undefined)
  assert.equal(prompt.action(undefined, picked), current)
  current = choices([list[0], { ...picked, subject: {} }])
  assert.equal(prompt.action(undefined, picked), undefined)
  current = choices([list[0]])
  assert.equal(current, list[0])
  assert.equal(prompt.action(undefined, picked), undefined)
  current = choices([])
  assert.equal(prompt.action(undefined, picked), undefined)
})

test('only the point of the winning action is projected, using its actual height', () => {
  const seat = { kind: 'seat', off: .12, at: { x: 3, y: 16, z: 2 } }
  const plant = { kind: 'plant', off: .01, at: { x: 4, y: 15.5, z: 1 } }
  const selected = choose([() => seat, () => plant])
  const project = (x, y, z) => {
    assert.deepEqual([x, y, z], [4, 15.5, 1])
    return [159.6, 89.1, .95]
  }
  assert.deepEqual(focusPosition(selected, project, 390, 844), [160, 89])
  assert.equal(focusPosition(null, project, 390, 844), undefined)
  assert.equal(focusPosition({ kind: 'seat', at: null }, project, 390, 844), undefined)
})

test('a target behind the camera, clipped or beyond the screen leaves no ring', () => {
  for (const point of [[150, 95, 1.05], [150, 95, -2], [5, 100, .5], [391, 90, .5], [90, 835, .5], [90, -3, .5]]) {
    assert.equal(focusPosition({ at: {} }, () => point, 390, 844), undefined)
  }
})

test('the ring follows the actual product on a rotated shop shelf', () => {
  const parent = new T.Group()
  parent.position.set(20, 12, -5)
  parent.rotation.y = Math.PI / 2
  parent.updateMatrixWorld()
  const ware = { x: 2, y: 1.25, z: -3 }
  const at = warePosition({ ware, shop: { parent } })
  assert.ok(at.distanceTo(new T.Vector3(17, 13.25, -7)) < 1e-8)
  assert.deepEqual(ware, { x: 2, y: 1.25, z: -3 })
})

const mark = { getBoundingClientRect: () => ({ left: 92, top: 192, width: 16, height: 16 }) }
const tap = { clientX: 100, clientY: 200 }
const spot = { x: 2, y: 5, z: 7, yaw: 1 }
const seat = { kind: 'seat', at: spot, what: spot }

test('a small visible ring accepts a thumb tap, while a hidden or covered one cannot', () => {
  assert.equal(tappedOffer(seat, mark, { ...tap, clientX: 124 }), seat)
  assert.equal(tappedOffer(seat, mark, { ...tap, clientY: 225 }), undefined)
  assert.equal(tappedOffer(seat, { hidden: true }, tap), undefined)
  const covered = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) }
  assert.equal(tappedOffer(seat, covered, { clientX: 10, clientY: 10 }), undefined)
  assert.equal(tappedOffer(undefined, mark, tap), undefined)
})

test('a tap cannot buy a product, discard empties or spend supplies on a fire', () => {
  for (const kind of ['ware', 'bin', 'hearth', 'dish', 'tea', 'action']) {
    const offer = { kind, at: spot, what: kind === 'action' ? 'rockets' : {} }
    assert.equal(tappedOffer(offer, mark, tap), undefined)
    assert.equal(sameOffer(offer, offer), false)
    assert.equal(sameOffer(seat, offer), false)
  }
})

test('a new offer must still refer to the same object, even in a pile', () => {
  for (const kind of ['cat', 'animal', 'plant', 'find', 'strip', 'tin']) {
    const first = { kind, at: spot, what: { id: 'item' } }
    assert.equal(tappedOffer(first, mark, tap), first)
    assert.ok(sameOffer(first, { ...first, at: { ...spot } }))
    assert.ok(!sameOffer(first, { ...first, what: { ...first.what } }))
    assert.ok(!sameOffer(first, undefined))
  }
  const drop = { kind: 'action', at: spot, what: 'pickup', id: 'a' }
  assert.ok(sameOffer(drop, { ...drop }))
  assert.ok(!sameOffer(drop, { ...drop, id: 'b' }))
  assert.ok(!sameOffer(drop, { ...drop, what: 'can' }))
})

test('a shove cannot transfer to another load or a two-person lift when the prompt changes', () => {
  const push = id => ({ kind: 'heavy', at: spot, intent: 'push', subject: id, what: { act: 'push', id } })
  const crate = push('crate0')
  assert.equal(tappedOffer(crate, mark, tap), crate)
  assert.ok(sameOffer(crate, push('crate0')))
  assert.ok(!sameOffer(crate, push('crate1')))
  assert.ok(!sameOffer(push('log'), { kind: 'heavy', at: spot, what: { act: 'log' } }))
})

test('a tap on a bicycle follows that frame, even when a different bike is left beside it', () => {
  const cycle = id => ({ kind: 'cycle', at: spot, what: { ...spot, id } })
  const blue = cycle(0)
  assert.equal(tappedOffer(blue, mark, tap), blue)
  assert.ok(sameOffer(blue, cycle(0)))
  assert.ok(!sameOffer(blue, cycle(1)))
  assert.ok(!sameOffer(blue, { kind: 'cycle', what: 'park' }))
})

test('recomputing a seat or light is safe only while its place and action stay the same', () => {
  const place = extra => {
    const what = { ...spot, ...extra }
    return { kind: 'seat', what, at: what }
  }
  assert.ok(sameOffer(seat, place({})))
  assert.ok(!sameOffer(seat, place({ x: 2.74 })))
  assert.ok(!sameOffer(seat, place({ lying: true })))
  assert.ok(!sameOffer(seat, { ...seat, at: null }))
  const lamp = on => ({ kind: 'lamp', at: spot, what: { name: 'hall', on } })
  assert.ok(sameOffer(lamp(true), lamp(true)))
  assert.ok(!sameOffer(lamp(true), lamp(false)))
})

const walker = () => ({ mode: 'walk', yaw: 0, pitch: 0, x: 0, z: 0, jump: 0, crouch: 0, bob: 0 })

test('a finger released after a repaint still belongs to the button that was pressed', () => {
  const lid = {}, root = { kind: 'bin', what: true, at: lid }
  const tie = x => ({ kind: 'rope', what: { act: 'tie', rope: { x, z: 2 } } })
  const tap = { kind: 'water', intent: 'open', subject: {}, what: { tap: 'sink' } }
  for (const [first, replacement] of [
    [root, { ...root, at: {} }],
    [tap, { ...tap, intent: 'close' }],
    [{ kind: 'ware', what: { id: 'apple' } }, { kind: 'ware', what: { id: 'apple' } }],
    [{ kind: 'action', what: 'computer' }, { kind: 'action', what: 'tv' }],
    [tie(3), tie(4)],
    [{ kind: 'rope', what: { act: 'up', id: 1 } }, { kind: 'rope', what: { act: 'up', id: 2 } }],
  ]) {
    let current = first
    const prompt = actionPrompt(walker(), () => current)
    const down = prompt.update(0)
    current = { ...first }
    prompt.update(120)
    assert.equal(prompt.action(undefined, down), current)
    current = replacement
    prompt.update(240)
    assert.equal(prompt.action(undefined, down), undefined)
    assert.equal(prompt.action(), replacement, 'a fresh keyboard press still works')
  }
})

test('returning to a still view refreshes the prompt once and protects the last displayed choice', () => {
  const s = walker()
  let current = { kind: 'plant', what: 'berry' }
  const prompt = actionPrompt(s, () => current)
  const shown = prompt.update(0)
  assert.ok(!prompt.due(1))
  current = { kind: 'seat', what: 'bench' }
  prompt.refresh()
  assert.ok(prompt.due(1))
  assert.equal(prompt.shown, shown)
  assert.equal(prompt.action(shown), undefined)
  assert.equal(prompt.update(2), current)
  assert.ok(!prompt.due(200))
  prompt.refresh()
  prompt.clear()
  assert.ok(!prompt.due(200))
})

test('the first turn finds a target immediately, a long sweep bounds searches and the last frame catches up', () => {
  const s = walker()
  let searches = 0
  const prompt = actionPrompt(s, () => {
    searches++
    if (s.yaw > .1) return { kind: 'plant', what: s.yaw }
  })
  prompt.update(0)
  for (let i = 1; i < 90; i++) {
    s.z -= .008 // running over empty ground
    s.yaw = i % 2 * .002
    prompt.update(i)
  }
  assert.equal(searches, 1)
  s.yaw = .2
  assert.equal(prompt.update(90).what, .2)
  for (let i = 1; i <= 120; i++) {
    s.yaw += .06
    prompt.update(90 + i * 1000 / 120)
  }
  assert.ok(searches <= 33, searches)
  s.pitch = .4
  s.yaw += .2
  prompt.update(1091)
  assert.ok(prompt.due(1124))
  assert.equal(prompt.update(1124).what, s.yaw)
  assert.ok(!prompt.due(1300), 'a settled target does not cause idle redraws')
})

test('two cups on one counter share a refill but not a pending purchase', () => {
  const s = walker(), counter = {}, left = {}, right = {}
  let part = left
  const shelf = () => ({ kind: 'ware', what: counter, stock: { ware: counter, part } })
  const prompt = actionPrompt(s, shelf, shelf)
  const original = prompt.update(0)
  part = right
  assert.equal(prompt.action(), undefined, 'the pointer moved before the next frame')
  assert.equal(prompt.update(8).stock.part, right)
  assert.equal(prompt.action(undefined, original), undefined, 'the touch started over the first cup')
  assert.equal(prompt.action().stock.part, right)
})

test('a shelf correction between full searches follows the exact pack, and pressing never buys its neighbour', () => {
  const s = walker(), shop = stall(new T.Group()), taken = [], held = []
  for (const x of [-.045, .045]) shop.offer('alenka', x, 1.67, 1.5, [.08, .2, .1], { take: () => taken.push(x) })
  const [left, right] = shop.goods
  let searches = 0, rays = 0
  const meals = foodPlay({
    s, player: { surface: () => 0 }, inside: () => true, bag: { foods: () => [], buyFood() {} }, hold: (...args) => held.push(args),
    aim(...args) { rays++; return aimedWare(...args) },
  })
  function shelf() {
    const stock = meals.target()
    return stock && { kind: 'ware', what: stock.ware, stock, at: warePosition(stock) }
  }
  const prompt = actionPrompt(s, () => { searches++; return shelf() }, shelf)
  s.yaw = .03
  assert.equal(prompt.action(), undefined, 'a purchase needs a visible offer')
  const initial = searches
  assert.equal(prompt.update(0).what, left)
  s.yaw = -.03
  assert.equal(prompt.update(8).what, right)
  s.yaw = .03
  assert.equal(prompt.update(16).what, left)
  assert.equal(prompt.shown.at.x, left.x)
  s.yaw = -.03
  assert.equal(prompt.update(24).what, right)
  assert.equal(searches - initial, 2)
  s.yaw = .03
  assert.equal(prompt.action(), undefined, 'the finger is faster than the next frame')
  assert.equal(prompt.update(25).what, left)
  const before = rays
  const { stock, at } = prompt.action()
  assert.equal(meals.buy(stock, at), 'alenka')
  assert.equal(rays - before, 1, 'one fresh ray on the press')
  assert.deepEqual(taken, [left.x])
  assert.deepEqual(held[0], ['alenka', 'reach', warePosition({ ware: left, shop })])
  meals.next('mishka')
  assert.deepEqual(held[1], ['mishka'], 'nothing from the bag inherits the shelf position')
  assert.ok(!right.gone)
  assert.equal(prompt.update(26), undefined)
})

test('a quick turn skips whole shelves and still finds a narrow turned pack beside the ray', () => {
  const group = new T.Group(), shop = stall(group, 1.2)
  group.position.set(100, 10, 20)
  group.rotation.y = .46
  group.updateMatrixWorld()
  const from = new T.Vector3(0, 1.77, 0).applyMatrix4(group.matrixWorld)
  const aim = (yaw, slack) => aimedWare(from, group.rotation.y + yaw, 0, slack)
  let visited = 0
  for (let i = 0; i < 512; i++) {
    shop.offer('alenka', 1, 1.67, .4, [.1, .2, .1])
    Object.defineProperty(shop.goods.at(-1), 'gone', { get() { visited++; return false } })
  }
  assert.equal(aim(0), undefined)
  assert.equal(visited, 0)
  // The last shelf is still being stocked and has a longer reach than the rest.
  shop.offer('mishka', .275, 1.67, 1.8, [.02, .2, .5], { arm: 2, angle: Math.PI / 2, open: true })
  assert.equal(aim(0, .02), undefined)
  assert.equal(aim(0)?.ware, shop.goods.at(-1))
  assert.equal(aim(-Math.atan2(1, .4))?.ware, shop.goods[0])
  assert.equal(aim(0)?.ware, shop.goods.at(-1))
  shop.wall(0, 1.77, 1, .5, .5, .1)
  assert.equal(aim(0), undefined)
})

test('overlapping packs retain stocking order across shelves until bought or hidden', () => {
  const group = new T.Group(), shop = stall(group)
  group.position.x = -100
  group.updateMatrixWorld()
  const aim = () => aimedWare({ x: -100, y: 1.77, z: 0 }, 0, 0)
  shop.offer('alenka', 0, 1.67, 1.5, [.1, .2, .1], { take() {} })
  for (let i = 0; i < 50; i++) shop.offer('alenka', -1, 1.67, 1, [.1, .2, .1])
  shop.offer('mishka', 0, 1.67, 1.5, [.1, .2, .1])
  assert.equal(aim()?.ware, shop.goods[0])
  takeWare(aim())
  assert.equal(aim()?.ware, shop.goods.at(-1))
  shop.offer(null, 0, 1.67, 1, [.2, .2, .2])
  assert.equal(aim(), undefined, 'the pack in front is not for sale')
})

test('a vanished pickup, a stale tap and a map visit cannot carry a target forward', () => {
  const s = walker()
  let drop = { kind: 'action', what: 'pickup', at: spot, id: 'a' }
  const prompt = actionPrompt(s, () => drop, undefined, id => drop.id !== id)
  const tapped = prompt.update(0)
  drop = { ...drop, id: 'b' }
  assert.equal(prompt.update(1), drop)
  assert.equal(prompt.action(tapped), undefined)
  assert.equal(prompt.action(drop), drop)
  s.mode = 'map'
  assert.equal(prompt.update(2), undefined)
  assert.equal(prompt.shown, undefined)
  assert.ok(!prompt.due(200))
  s.mode = 'walk'
  assert.equal(prompt.update(3), drop)
})

test('losing a pickup between frames cannot spend the E press on a second item or a window', () => {
  const drop = { kind: 'action', what: 'pickup', id: 7, at: spot }
  const other = { ...drop, id: 8 }
  const can = { kind: 'action', what: 'can', id: 'sprayRed' }
  const window = { kind: 'action', what: 'openWindow' }
  for (const [first, next] of [[drop, other], [drop, can], [drop, window], [window, other], [can, { ...can, id: 'sprayBlue' }]]) {
    let target = first
    const prompt = actionPrompt(walker(), () => target, undefined, id => target.id !== id)
    prompt.update(0)
    target = next
    assert.equal(prompt.action(), undefined)
    assert.equal(prompt.update(1), next)
    target = { ...next }
    assert.equal(prompt.action(), target)
  }
})

test('a rope prompt cannot turn into a descent or spend a rope at another tree', () => {
  const tie = x => ({ kind: 'rope', what: { act: 'tie', rope: { x, z: 2 } } })
  const edge = { kind: 'edge', what: true }
  let target = edge
  const prompt = actionPrompt(walker(), () => target)
  prompt.update(0)
  target = tie(1)
  assert.equal(prompt.action(), undefined)
  prompt.update(120)
  target = tie(1)
  assert.equal(prompt.action(), target)
  for (const other of [tie(2), edge, { kind: 'rope', what: { act: 'down' } }, undefined]) {
    target = other
    assert.equal(prompt.action(), undefined)
  }
})

test('a new rope in view cannot replace a climb, a descent or a retrieval on the same press', () => {
  const rope = (act, id) => ({ kind: 'rope', what: { act, id } })
  for (const act of ['up', 'down', 'untie']) {
    const pressed = rope(act, 1)
    let target = pressed
    const prompt = actionPrompt(walker(), () => target)
    prompt.update(0)
    target = rope(act, 1)
    assert.equal(prompt.action(), target)
    for (const next of [rope(act, 2), rope(act === 'up' ? 'down' : 'up', 1), { kind: 'edge', what: true }]) {
      target = next
      assert.equal(prompt.action(), undefined)
      assert.equal(prompt.action(undefined, pressed), undefined)
    }
  }
})

test('a help or belay press follows the named climber through movement but never changes partners', () => {
  for (const [kind, act] of [['help', 'give'], ['help', 'take'], ['belay', 'belay'], ['belay', 'tie']]) {
    const first = {}
    const show = (slot, visit = first) => ({ kind, visit, what: { act, friend: { slot } } })
    let target
    const prompt = actionPrompt(walker(), () => target)
    for (const next of [show(2), show(1, {}), { kind, what: { act: 'rest' } }, { kind: 'edge', what: true }]) {
      const pressed = target = show(1)
      prompt.update(0)
      target = show(1)
      assert.equal(prompt.action(), target)
      assert.equal(prompt.action(undefined, pressed), target)
      target = next
      assert.equal(prompt.action(), undefined)
      prompt.update(200)
      assert.equal(prompt.action(undefined, pressed), undefined)
    }
    target = { kind, what: { act: 'rest' } }
    prompt.update(400)
    assert.equal(prompt.action(), target)
  }
})

test('E only fires at the ring that was shown', () => {
  const ring = () => ({ kind: 'strand', what: { act: 'anchor' }, at: spot })
  let target = ring()
  const prompt = actionPrompt(walker(), () => target)
  assert.equal(prompt.action(), undefined)
  prompt.update(0)
  assert.equal(prompt.action(), target)
  target = ring()
  assert.equal(prompt.action(), undefined)
})

test('a pocket action cannot change targets or start on a press meant for something else', () => {
  const hole = { x: 1, z: 2 }
  const cast = { kind: 'cast', what: 'ice', intent: 'lower', subject: hole }
  let current = cast
  const prompt = actionPrompt(walker(), () => current)
  assert.equal(prompt.action(), undefined)
  prompt.update(0)
  current = { ...cast }
  assert.equal(prompt.action(), current)
  for (current of [undefined, { ...cast, subject: { ...hole } }, { ...cast, intent: 'cast' },
    { ...cast, kind: 'fish' }, { kind: 'seat', what: {} }]) assert.equal(prompt.action(), undefined)
})

test('an open choice cannot spend tea on a replacement visitor or a different slot', () => {
  let who = {}, friend = { slot: 0 }
  const choose = () => palOffer([{ act: 'five', friend }, { act: 'pour', friend, pocket: true }], () => who, () => .1)
  const prompt = actionPrompt(walker(), choose)
  const picked = prompt.update(0).more[0]
  friend = { slot: 0, x: .2 }
  assert.equal(prompt.action(undefined, picked).what.friend, friend)
  friend = { slot: 1 }
  assert.equal(prompt.action(undefined, picked), undefined)
  friend = { slot: 0 }
  who = {}
  assert.equal(prompt.action(undefined, picked), undefined)
})

test('pressing Give never changes the friend or the item between the prompt and input', () => {
  const visit = {}, show = (slot, k = 'alenka', act = 'give', who = visit) =>
    ({ kind: 'pal', visit: who, what: { act, k, friend: { slot } } })
  let target = show(1)
  const prompt = actionPrompt(walker(), () => target)
  assert.equal(prompt.action(), undefined, 'the name must be visible first')
  for (const next of [show(2), show(1, 'buratino'), show(1, 'thermos', 'pour'),
    show(1, 'alenka', 'give', {}), { kind: 'seat' }, undefined]) {
    target = show(1)
    prompt.update(0)
    target = next
    assert.equal(prompt.update(30).what.friend.slot, 1)
    assert.equal(prompt.action(), undefined)
  }
  target = show(2)
  prompt.update(40)
  target = show(2)
  assert.equal(prompt.action(), target, 'a new pose for the same visitor is fine')
})

test('high fives and toasts keep the named partner and a second tap must show a cancellation first', () => {
  const visit = {}
  for (const act of ['five', 'clink']) {
    const seen = (slot = 1, who = visit, cancel = false) => ({ kind: 'pal', visit: who, what: { act, cancel, friend: { slot } } })
    let target = seen()
    const prompt = actionPrompt(walker(), () => target)
    for (const next of [seen(2), seen(1, {}), seen(1, visit, true)]) {
      target = seen()
      prompt.update(0)
      target = next
      assert.equal(prompt.action(), undefined)
    }
    prompt.update(0)
    assert.equal(prompt.action(), target)
    prompt.update(0)
    target = seen()
    assert.equal(prompt.action(), undefined, 'a timed-out invitation cannot be restarted by lowering a hand')
    prompt.update(0)
    target = seen()
    target.what.back = true
    assert.equal(prompt.action(), target, 'the two can raise their hands at once')
  }
})

test('a second tap on a discarded pack cannot take a letter or empty the whole bag', () => {
  const at = { x: 1, y: 1, z: 1 }, drop = { kind: 'discard', at, what: 'rest-petmol' }
  let here = drop
  const s = { mode: 'walk', x: 1, z: 1, yaw: 0, pitch: .4, jump: 0, crouch: 0, bob: 0 }
  const prompt = actionPrompt(s, () => here)
  prompt.update(0)
  assert.equal(prompt.action(), drop)
  for (here of [{ kind: 'claim', what: at }, { kind: 'bin', what: true }, { ...drop, what: 'rest-alenka' },
    { ...drop, at: { x: 2, y: 1, z: 1 } }, null])
    assert.equal(prompt.action(), undefined)
  here = { kind: 'carton', what: true, at }
  prompt.update(100)
  assert.ok(sameOffer(here, { ...here }))
  here = drop
  assert.equal(prompt.action(), undefined)
})
