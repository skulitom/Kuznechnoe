import assert from 'node:assert/strict'
import test from 'node:test'
import { flatDepth, flatStep } from '../src/flatPlan.js'
import { halfWidth, rise, stairBay, stairBlocked, stairPoint } from '../src/stairPlan.js'
import { advanceKitchen, cartonPoint, kitchenAccessible, kitchenClear, kitchenPoint, kitchenReach, kitchenStores, kitchenTarget } from '../src/kitchenStore.js'
import { food } from '../src/foodPlan.js'
import { actionPrompt, tappedOffer } from '../src/offers.js'

const base = stairBay.sill + flatStep * rise
function stand(u, d) {
  const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
  return { mode: 'walk', stairStep: flatStep, x, z }
}
function aim(s, index, act, eye = base + 1.77) {
  const ray = at => {
    const dx = at.x - s.x, dy = at.y - eye, dz = at.z - s.z
    const length = Math.hypot(dx, dy, dz)
    return [dx / length, dy / length, dz / length]
  }
  const [x, y, z] = ray(kitchenPoint(index, act))
  return kitchenTarget(s, eye, at => {
    const [a, b, c] = ray(at)
    return Math.acos(Math.min(1, x * a + y * b + z * c))
  })?.what
}

test('from the kitchen aisle each pull, its contents and the open handle are separate targets', () => {
  const s = stand(1.53, -4.15)
  assert.equal(stairBlocked(s.x, s.z, s), false)
  assert.deepEqual(kitchenStores.map(store => food(store.item).kind), ['wrapper', 'cup', 'carton'])
  for (const [index, store] of kitchenStores.entries()) {
    assert.deepEqual(aim(s, index, 'open'), { index, act: 'open' })
    assert.ok(!kitchenAccessible(s, index))
    s[store.open] = true
    advanceKitchen(s, .1)
    assert.ok(s[store.at] > 0 && s[store.at] < 1 && !kitchenAccessible(s, index))
    advanceKitchen(s, .35)
    assert.deepEqual(aim(s, index, 'close'), { index, act: 'close' })
    assert.deepEqual(aim(s, index, 'take'), { index, act: 'take' })
    s[store.taken] = true
    assert.notEqual(aim(s, index, 'take')?.act, 'take')
    s[store.open] = false
    advanceKitchen(s, .01, true)
    assert.equal(s[store.at], 0)
  }
})

test('a drawer stops at knees, cannot open through a friend and clears the aisle when shut', () => {
  const s = stand(1.53, -4.15), friend = stand(1.08, -3.96)
  const blocked = () => stairBlocked(friend.x, friend.z, s)
  assert.ok(!blocked() && kitchenClear(s, 0))
  assert.ok(!kitchenClear(s, 0, [friend]) && !kitchenClear(s, 2, [friend]))
  assert.ok(kitchenClear(s, 0, [{ ...friend, stairStep: flatStep - 16 }]))
  const drawer = kitchenStores[0]
  s[drawer.open] = true
  advanceKitchen(s, .04)
  const partway = s[drawer.at]
  assert.ok(partway > 0 && partway < 1 && !blocked())
  assert.equal(advanceKitchen(s, .3, false, [friend]), false)
  assert.equal(s[drawer.at], partway)
  advanceKitchen(s, .3)
  assert.ok(blocked())
  s[drawer.open] = false
  advanceKitchen(s, .3)
  assert.ok(!blocked())
})

test('the cupboard checks the arc of its outside corner even between frames', () => {
  const s = stand(1.53, -4.15), friend = stand(1.01749, -3.78633)
  const door = kitchenStores[2]
  assert.ok(!stairBlocked(friend.x, friend.z, s))
  // Six frames at 30 Hz. The corner grazes the walker here, although
  // both the closed and fully open door miss them.
  s[door.at] = 6 / (30 * .38)
  assert.ok(stairBlocked(friend.x, friend.z, s))
  for (const opening of [true, false]) {
    s[door.open] = opening
    s[door.at] = +!opening
    assert.ok(!stairBlocked(friend.x, friend.z, s))
    assert.ok(!kitchenClear(s, 2, [friend], opening))
    assert.ok(!advanceKitchen(s, .1, true, [friend]))
    assert.ok(advanceKitchen(s, .1, true, [stand(1.01949, -3.78633)]))
  }
})

test('a second keypress or delayed tap on a handle never takes newly exposed contents', () => {
  const s = stand(1.53, -4.15)
  const mark = { getBoundingClientRect: () => ({ left: 20, top: 30, width: 16, height: 16 }) }
  let act = 'open'
  const prompt = actionPrompt(s, () => ({ kind: 'fixture', at: kitchenPoint(0, act), what: aim(s, 0, act) }))
  const tapped = tappedOffer(prompt.update(0), mark, { clientX: 28, clientY: 38 })
  assert.equal(prompt.action(tapped).what.act, 'open')
  s.foilDrawerOpen = true
  advanceKitchen(s, 1)
  act = 'take'
  assert.equal(prompt.action(), undefined)
  prompt.update(150)
  assert.equal(prompt.action(tapped), undefined)
  assert.equal(prompt.action().what.act, 'take')
})

test('no taking through a wall, floor, closed door or the open drawer above the carton', () => {
  const s = stand(1.53, -4.15)
  assert.ok(!kitchenReach(stand(.8, -2.94), 2, 'take'))
  assert.ok(!kitchenReach({ ...s, stairStep: flatStep - 16 }, 2, 'take'))
  assert.ok(!kitchenReach({ x: s.x, z: s.z, y: base + 3 }, 2, 'take'))
  assert.ok(!kitchenReach(stand(2.3, -4.15), 2, 'take'))
  assert.ok(!kitchenAccessible(s, 2))
  for (const i of [0, 2]) s[kitchenStores[i].open] = true
  advanceKitchen(s, 1)
  assert.ok(!kitchenAccessible(s, 2))
  // Looking through the pulled-out drawer can only select its own object.
  assert.deepEqual(aim(s, 2, 'take'), { index: 0, act: 'take' })
})

test('the empty by the bag is visible from the aisle and out of reach from the bathroom or landing', () => {
  const s = stand(1.48, -4.18)
  assert.equal(stairBlocked(s.x, s.z, s), false)
  const look = (changes = {}, off = 0) => kitchenTarget({ ...s, ...changes }, base + 1.62, point =>
    Math.abs(point.y - (base + .1)) < .0001 ? off : 2)
  assert.equal(look(), undefined, 'the original flat in Explore')
  s.cartonTaken = false
  assert.deepEqual(look(), { kind: 'carton', what: true, at: cartonPoint(), off: 0 })
  assert.equal(look({}, .15), undefined)
  assert.equal(look(stand(1.85, -4.05)), undefined, 'behind the cooker')
  assert.equal(look(stand(1.7, -4.55))?.kind, 'carton')
  for (const p of [{ cartonTaken: true }, { seat: true }, { mode: 'map' }, { jump: .1 }, { wave: true },
    { stairStep: flatStep - 1 }, stand(1.3, -2.86), stand(2.93, -4.1)])
    assert.equal(look(p), undefined)
})
