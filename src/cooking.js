import { cookTime, dishOf, recipes, takes } from './cookPlan.js'
import { count, food, left, roomFor } from './foodPlan.js'
import { flatDepth, flatStep, furniture } from './flatPlan.js'
import { flatRoom, halfWidth, rise, stairBay, stairPoint } from './stairPlan.js'
import { tableTop } from './teaPlan.js'

// The cooker and the electric kettle in the kitchen of the flat, by its own
// measurements and on the ground plan of the town.
const [l, front, r, back] = furniture.oven
export const stove = [(l + r) / 2, (front + back) / 2 - .003], jug = [.4, -3.95]
const place = ([x, d]) => { const [a, b] = stairPoint(halfWidth + x, -flatDepth - d); return { x: a, z: b } }
// All winter a big bowl of Olivier salad stands at the near end of the table, as for the New Year.
export const feast = { dish: 'home-olivier', season: 3, at: [2.52, -4.262] }
const bowl = { ...place(feast.at), y: stairBay.sill + flatStep * rise + tableTop + .06 }
const spots = { pot: place(stove), pan: place(stove), kettle: place(jug) }
const beat = 1.9

// Standing at the cooker, whatever is in the hand goes in the pot, or else the
// last thing bought that can be cooked. `s.pot` stays where it was left.
export function cookPlay({ s, bag, hold, sound = () => {}, fits = () => true, offBy = () => Infinity }) {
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
  // Standing, you have to look at the bowl. On the couch it is within reach.
  function helping() {
    if (s.season !== feast.season || s.mode !== 'walk' || s.wave || s.binoculars || s.stairStep !== flatStep || s.food === feast.dish) return
    if (Math.hypot(bowl.x - s.x, bowl.z - s.z) < 1.6 && offBy(bowl) < .24) return { dish: feast.dish, ready: true, bowl: true }
  }
  const target = () => helping() ?? (s.seat ? undefined : cooker())
  function cooker() {
    if (!near()) return
    if (s.pot) return s.pot.ready ? { dish: s.pot.dish, ready: true } : undefined
    if (s.food === 'thermos') return s.foodLeft < food('thermos').portions ? { flask: true, dish: 'thermos' } : undefined
    const from = larder()
    if (from) return { from, dish: dishOf(from) }
  }
  function use() {
    const found = target()
    if (!found) return
    const { dish, from, ready, flask, bowl: shared } = found
    if (flask) {
      bag.buyFood('thermos', food('thermos').portions - s.foodLeft)
      s.foodLeft = food('thermos').portions
      sound('pour', spots.kettle)
      return { started: dish }
    }
    if (ready) {
      if (bag.foods().reduce((n, id) => n + count(id, bag.portions(id)), 0) >= roomFor || !fits(dish)) return 'full'
      bag.buyFood(dish)
      if (shared) sound('clink', bowl)
      else s.pot = null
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
