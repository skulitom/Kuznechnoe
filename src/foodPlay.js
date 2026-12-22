import { eyeHeight } from './walk.js'
import { count, food, left, mealTime, roomFor, swallow } from './foodPlan.js'
import { aimedWare, restock, takeWare } from './wares.js'

const fizzy = new Set(['buratino', 'kremsoda', 'sayany', 'dushes', 'baikal', 'tarhun', 'chernoburatino', 'borjomi', 'ess4', 'ess17', 'narzan', 'nikola', 'ochakovo'])
const crisp = new Set(['sushki', 'korochki', 'vafli', 'kirieshki', 'kartofel', 'palochki', 'semechki', 'semerenko', 'aport', 'cucumber'])
const loose = new Set(['borodinsky', 'darnitsky', 'kirpich', 'nareznoy', 'bublik', 'vatrushka', 'bulochka', 'pirozhok', 'sloyka', 'cheburek',
  'semerenko', 'aport', 'mandarin', 'lemon', 'tomato', 'cucumber', 'kruzhka', 'soktomat', 'sokyabloko', 'sokbereza'])
const crunchy = id => crisp.has(id) || /^(chips|snack|hanging)-/.test(id) || /^sweets-(?!pie|banana|cocoa)/.test(id)

// Buying what is under the crosshair in a shop, and eating it wherever you
// like. `s.food` is in the hand, with `s.foodLeft` goes left in this one.
export function foodPlay({ s, player, bag, inside, hold, sound = () => {}, tasted = () => {}, aim = aimedWare }) {
  let bought = 0, spent = 0, goes = 0
  s.food ??= null
  s.foodLeft = 0
  s.mealAge = Infinity

  const busy = () => s.mode !== 'walk' || s.swimming || player.climbing || !!s.wave || !!s.binoculars
  const eating = () => !!s.food && s.mealAge < mealTime[food(s.food).way]
  function target() {
    if (busy() || s.seat || s.onShoulders || player.onRoof || !inside(s.x, s.z)) return
    return aim({ x: s.x, y: player.surface(s.x, s.z) + s.jump + eyeHeight(s), z: s.z }, s.yaw, s.pitch)
  }
  const carried = () => bag.foods().reduce((n, id) => n + count(id, bag.portions(id)), 0)

  function buy() {
    const found = target()
    if (!found) return
    if (carried() >= roomFor) return 'full'
    const { id, price } = found.ware
    bag.buyFood(id)
    takeWare(found)
    bought++
    spent += price
    sound('coins', s)
    hold(id)
    return id
  }
  // Call after something else has been taken in hand.
  function held() {
    s.mealAge = Infinity
    s.foodLeft = s.food ? left(s.food, bag.portions(s.food)) : 0
  }
  function use() {
    if (!s.food || eating() || busy() || !s.foodLeft) return
    const { way, portions } = food(s.food)
    s.mealAge = 0
    if (s.foodLeft === portions && !loose.has(s.food)) sound(way === 'drink' ? fizzy.has(s.food) ? 'fizz' : 'uncap' : 'wrapper', s)
    return true
  }
  function step(dt) {
    restock(s)
    if (!s.food || s.mealAge === Infinity) return false
    const id = s.food, { way } = food(id), before = s.mealAge
    s.mealAge += dt
    const passed = at => before < at && s.mealAge >= at
    if (way === 'drink' && passed(.5)) sound('sip', s)
    if (way !== 'drink' && passed(way === 'bag' ? .72 : swallow.bite)) sound(crunchy(id) ? 'crunch' : 'munch', s)
    if (passed(swallow[way]) && bag.eatFood(id)) {
      s.foodLeft--
      goes++
      tasted(id)
    }
    if (s.mealAge >= mealTime[way]) {
      // The next one of these comes out of the bag, if there is another.
      if (!s.foodLeft) hold(bag.portions(id) ? id : null)
      else s.mealAge = Infinity
    }
    return true
  }
  return {
    target, buy, held, use, step, eating,
    status: () => {
      const at = target()?.ware
      return {
        held: s.food, left: s.foodLeft, eating: eating(), aimed: at?.id ?? null, price: at?.price ?? null,
        bag: Object.fromEntries(bag.foods().map(id => [id, bag.portions(id)])), bought, spent, goes,
      }
    },
  }
}
