import { cookTime, dishOf, recipes, takes } from './cookPlan.js'
import { count, food, left, roomFor } from './foodPlan.js'
import { flatDepth, flatStep, furniture } from './flatPlan.js'
import { flatRoom, halfWidth, stairPoint } from './stairPlan.js'

// The cooker and the electric kettle in the kitchen of the flat, by its own
// measurements and on the ground plan of the town.
const [l, front, r, back] = furniture.oven
export const stove = [(l + r) / 2, (front + back) / 2 - .003], jug = [.4, -3.95]
const place = ([x, d]) => { const [a, b] = stairPoint(halfWidth + x, -flatDepth - d); return { x: a, z: b } }
const spots = { pot: place(stove), pan: place(stove), kettle: place(jug) }
const beat = 1.9

// Standing at the cooker, whatever is in the hand goes in the pot, or else the
// last thing bought that can be cooked. `s.pot` stays where it was left.
export function cookPlay({ s, bag, hold, sound = () => {}, fits = () => true }) {
  let cooked = 0
  s.pot = null

  function near() {
    if (s.mode !== 'walk' || s.seat || s.wave || s.binoculars || s.stairStep !== flatStep || flatRoom(s.x, s.z) !== 'kitchen') return false
    return [spots.pot, spots.kettle].some(({ x, z }) => {
      const dx = x - s.x, dz = z - s.z, far = Math.hypot(dx, dz)
      return far < 1.45 && (dx * -Math.sin(s.yaw) + dz * -Math.cos(s.yaw)) / far > .62
    })
  }
  const larder = () => dishOf(s.food) ? s.food : bag.foods().findLast(dishOf)
  function target() {
    if (!near()) return
    if (s.pot) return s.pot.ready ? { dish: s.pot.dish, ready: true } : undefined
    if (s.food === 'thermos') return s.foodLeft < food('thermos').portions ? { flask: true, dish: 'thermos' } : undefined
    const from = larder()
    if (from) return { from, dish: dishOf(from) }
  }
  function use() {
    const found = target()
    if (!found) return
    const { dish, from, ready, flask } = found
    if (flask) {
      bag.buyFood('thermos', food('thermos').portions - s.foodLeft)
      s.foodLeft = food('thermos').portions
      sound('pour', spots.kettle)
      return { started: dish }
    }
    if (ready) {
      if (bag.foods().reduce((n, id) => n + count(id, bag.portions(id)), 0) >= roomFor || !fits(dish)) return 'full'
      bag.buyFood(dish)
      s.pot = null
      hold(dish)
      return { taken: dish }
    }
    bag.eatFood(from, takes(from, left(from, bag.portions(from))))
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
      const passed = t => before < t && pot.age >= t
      if (!before || Math.floor(before / beat) !== Math.floor(pot.age / beat)) sound({ pot: 'simmer', pan: 'fry', kettle: 'kettle' }[on], at)
      if (on === 'kettle' && passed(cookTime.kettle * .7)) sound('pour', at)
      if (pot.age >= cookTime[on]) {
        pot.ready = true
        cooked++
        if (on !== 'kettle') sound('clink', at)
      }
    }
    // The steam only moves for somebody who is there to see it.
    return s.stairStep === flatStep && Math.hypot(spots.pot.x - s.x, spots.pot.z - s.z) < 7
  }
  return { target, use, step, status: () => ({ pot: s.pot && { ...s.pot }, offer: target() ?? null, cooked }) }
}
