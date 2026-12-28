import { batches, pieId, pieNeeds, squares } from './berryPie.js'
import { cookTime, dishOf, recipes } from './cookPlan.js'
import { needsTea, refillTea } from './flask.js'
import { foodCount, roomFor } from './foodPlan.js'
import { flatStep, furniture } from './flatPlan.js'
import { story } from './gameMode.js'
import { flatRoom } from './stairPlan.js'
import { spot, tableTop, worktop } from './teaPlan.js'

// The cooker and the electric kettle in the kitchen of the flat, by its own
// measurements and on the ground plan of the town.
const [l, front, r, back] = furniture.oven
export const stove = [(l + r) / 2, (front + back) / 2 - .003], jug = [.4, -3.95]
// The player's two front rings and the place beside the kettle, shared with cookView.
export const hob = .932, serving = {
  pot: [stove[0] + .13, stove[1] - .115], pan: [stove[0] - .13, stove[1] - .1], kettle: [.6, -3.93],
}
const portions = { pot: spot(serving.pot, hob + .074), pan: spot(serving.pan, hob + .02), kettle: spot(serving.kettle, worktop + .06) }
// Grandma sets the winter salad on the empty stool by the window when the
// near end of the table is laid for breakfast.
const [leftEdge, farEdge, rightEdge, nearEdge] = furniture.windowStool
const stool = [(leftEdge + rightEdge) / 2, (farEdge + nearEdge) / 2]
export const feast = { dish: 'home-olivier', season: 3,
  get at() { return story() ? stool : [2.52, -4.262] },
  get height() { return story() ? .463 : tableTop },
}
const spots = { pot: spot(stove, hob), pan: spot(stove, hob), kettle: spot(jug, worktop) }
// The cooker and the shared kettle use overlapping two-second recordings.
// Don't start a fresh one in the last fraction of a beat, or on catching up.
export function heatingBeat(before, age, end) {
  const beat = 1.9
  return age > before && age <= end - beat && (!before || Math.floor(before / beat) !== Math.floor(age / beat))
}

// Prefer a held ingredient, then the bookmarked dish, then the last
// suitable purchase. An existing pot stays where it was left.
export function cookPlay({ s, bag, hold, sound = () => {}, fits = () => true, offBy = () => Infinity }) {
  const bowl = spot(feast.at, feast.height + .06)
  let cooked = 0
  function batch(ready) {
    return { dish: pieId, age: ready ? cookTime.pan : 0, ready: !!ready, pieces: ready || squares }
  }
  const tin = bag.tin?.state, saved = bag.pot
  s.pot = tin ? batch(tin === 'baking' ? 0 : tin) : null
  if (saved) s.pot = { ...saved, age: saved.ready ? cookTime[recipes.get(saved.dish).on] : 0 }

  function near() {
    if (s.mode !== 'walk' || s.seat || s.wave || s.binoculars || s.stairStep !== flatStep || flatRoom(s.x, s.z) !== 'kitchen') return false
    return [spots.pot, spots.kettle].some(({ x, z }) => {
      const dx = x - s.x, dz = z - s.z, far = Math.hypot(dx, dz)
      return far < 1.45 && (dx * -Math.sin(s.yaw) + dz * -Math.cos(s.yaw)) / far > .62
    })
  }
  function baking() {
    if (!near()) return 'away'
    if (s.pot) return 'busy'
    if (!batches(bag, pieNeeds)) return 'missing'
    return 'ready'
  }
  function bake() {
    if (baking() !== 'ready' || !bag.tin.mix()) return false
    s.pot = batch(0)
    if (s.finds === 'blueberries' || s.food === 'muka') {
      const id = s.finds || s.food
      hold(bag.stackSize(id) ? id : null)
    }
    return true
  }
  function larder() {
    if (dishOf(s.food) && bag.portions(s.food) && !bag.lent.has(s.food)) return s.food
    // An explicit choice should never quietly use the wrong groceries if
    // a friend takes the last ingredient or the next morning comes.
    const wanted = bag.markedDish
    return bag.foods().findLast(id => !bag.lent.has(id) && (wanted ? dishOf(id) === wanted : dishOf(id)))
  }
  // Standing, you have to look at the bowl. On the couch it is within reach.
  function helping() {
    if (s.season !== feast.season || s.mode !== 'walk' || s.wave || s.binoculars || s.stairStep !== flatStep || s.food === feast.dish) return
    if (Math.hypot(bowl.x - s.x, bowl.z - s.z) < 1.6 && offBy(bowl) < .24) return { dish: feast.dish, ready: true, bowl: true }
  }
  const target = () => helping() ?? (s.seat ? undefined : cooker())
  function cooker() {
    if (!near()) return
    if (s.pot) return s.pot.ready ? { dish: s.pot.dish, ready: true } : undefined
    if (s.food === 'thermos' && needsTea(s, bag)) return { flask: true, dish: 'thermos' }
    const marked = bag.markedDish === pieId && !dishOf(s.food)
    if (s.finds === 'blueberries' || marked) {
      if (baking() === 'ready') return { from: 'blueberries', dish: pieId }
      return marked ? { dish: pieId, missing: true } : undefined
    }
    const from = larder()
    if (from) return { from, dish: dishOf(from) }
    if (bag.markedDish) return { dish: bag.markedDish, missing: true }
  }
  function options() {
    const first = target()
    if (!first || first.ready) return first ? [first] : []
    const list = [first]
    for (const from of bag.foods().reverse()) {
      const dish = dishOf(from)
      if (dish && from !== first.from && !bag.lent.has(from)) list.push({ from, dish })
    }
    if (first.dish !== pieId && baking() === 'ready') list.push({ from: 'blueberries', dish: pieId })
    return list
  }
  function use(picked) {
    const found = picked ? options().find(o => o.dish === picked.dish && o.from === picked.from &&
      o.ready === picked.ready && o.bowl === picked.bowl && o.missing === picked.missing) : target()
    if (!found) return
    if (found.missing) return { missing: found.dish }
    const { dish, from, ready, flask, bowl: shared } = found
    if (flask) {
      if (!refillTea(s, bag)) return
      sound('pour', spots.kettle)
      return { started: dish }
    }
    if (ready) {
      if (foodCount(bag) >= roomFor || !fits(dish)) return 'full'
      if (dish === pieId) {
        if (!bag.tin.take()) return 'full'
        if (--s.pot.pieces === 0) s.pot = null
        hold(dish, 'reach', portions.pan)
        sound('dish', portions.pan)
        return { taken: dish }
      }
      if (shared) {
        bag.buyFood(dish)
        sound('clink', bowl)
      } else {
        if (!bag.takeDish(dish)) return
        sound('dish', spots[recipes.get(dish).on])
        s.pot = null
      }
      hold(dish, 'reach', shared ? bowl : portions[recipes.get(dish).on])
      return { taken: dish }
    }
    if (dish === pieId) return bake() ? { started: dish } : undefined
    if (!bag.startDish(from)) return
    s.pot = { dish, age: 0, ready: false }
    if (s.food === from) hold(bag.portions(from) ? from : null)
    return { started: dish }
  }
  function step(dt) {
    const { pot } = s
    if (!pot) return false
    if (!pot.ready) {
      const { on } = recipes.get(pot.dish), before = pot.age, at = spots[on]
      pot.age += dt
      if (heatingBeat(before, pot.age, cookTime[on])) sound({ pot: 'simmer', pan: 'fry', kettle: 'kettle' }[on], at)
      const pourAt = cookTime.kettle * .7
      if (on === 'kettle' && before < pourAt && pot.age >= pourAt && pot.age < cookTime.kettle) sound('pour', at)
      if (pot.age >= cookTime[on]) {
        if (pot.dish === pieId) bag.tin.finish()
        else bag.finishDish()
        pot.ready = true
        cooked++
        if (on !== 'kettle') sound('clink', at)
      }
    }
    // The steam only moves for somebody who is there to see it.
    return s.stairStep === flatStep && Math.hypot(spots.pot.x - s.x, spots.pot.z - s.z) < 7
  }
  function dawn() {
    s.pot = null
  }
  return { target, options, helping, use, step, baking, bake, dawn, status: () => ({ pot: s.pot && { ...s.pot }, offer: target() ?? null, cooked }) }
}
