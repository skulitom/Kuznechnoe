import { eyeHeight } from './walk.js'
import { again, edible, fizzy, food, foodCount, keeps, left, mealPose, mealTime, openTime, pinchAt, plated, remainder, roomFor, sealed, sealGrip, single, softPacket, staysInHand, swallow } from './foodPlan.js'
import { aimedWare, restock, takeWare } from './wares.js'
import { story } from './gameMode.js'
import { treats } from './cookPlan.js'
import { strewTime } from './feedPlan.js'

const crisp = new Set(['sushki', 'rakovye', 'monpanse', 'kozinaki', 'kurabye', 'ovsyanoe', 'artek', 'solomka', 'tort', 'petushok', 'ledenets', 'korochki', 'vafli', 'kirieshki', 'kartofel', 'palochki', 'semechki', 'semerenko', 'aport', 'cucumber', 'carrot', 'onion', 'ogurtsy', 'rafinad', 'askorbinka', 'fistashki', 'arahis', 'doshirak', 'kurochka', 'rollton', 'bigbon', 'kapusta'])
const tins = new Set('goroshek kukuruza tushonka turist shproty kilka saira tresk kapusta vetchina ikra kabachok ogurtsy lecho honey jam gorchitsa hren dip-salsa dip-ranch'.split(' '))
const crunchy = id => crisp.has(id) || /^(chips|snack|hanging)-/.test(id) || /^sweets-(?!pie|banana|cocoa)/.test(id)

// Buying what is under the crosshair in a shop, and eating it wherever you
// like. `s.food` is in the hand, with `s.foodLeft` goes left in this one. A
// press is one go, and holding on carries on to the last bite in the bag.
export function foodPlay({ s, player, bag, inside, hold, sound = () => {}, tasted = () => {}, after = () => null, aim = aimedWare, fits = () => true, refuse = () => {}, blow = () => {}, pop = () => {} }) {
  let bought = 0, spent = 0, goes = 0
  let finishing = false, ready = 0, afterSugar = false, nextPack = null
  s.food ??= null
  s.foodLeft = 0
  s.mealAge = Infinity
  s.mealRound = 0
  s.mealMore = false

  const busy = () => s.mode !== 'walk' || s.swimming || player.climbing || !!s.wave || !!s.binoculars
  const eating = () => !!s.food && s.mealAge < mealTime[food(s.food).way]
  function target() {
    if (busy() || s.seat || s.onShoulders || player.onRoof || !inside(s.x, s.z)) return
    return aim({ x: s.x, y: player.surface(s.x, s.z) + s.jump + eyeHeight(s), z: s.z }, s.yaw, s.pitch)
  }

  const hasRoom = id => foodCount(bag) < roomFor && fits(id)
  function stow(id, packKey) {
    if (packKey != null) return fits(id) && bag.takeEmpty(id, packKey)
    if (!hasRoom(id)) return false
    bag.buyFood(id)
    return true
  }
  // A press has already resolved the shelf and all competing actions.
  function buy(found = target(), origin) {
    if (!found || found.ware.gone) return
    const { id, price } = found.ware
    if (!hasRoom(id)) return 'full'
    // Only a shelf sale has a price. Commit it before moving the pack.
    if (story()) {
      if (single(id) && bag.portions(id)) return 'owned'
      if (bag.roubles < price) return 'poor'
      if (!bag.purchaseFood(id, price)) return 'offline'
    } else bag.buyFood(id)
    takeWare(found)
    bought++
    spent += price
    sound('coins', s)
    hold(id, 'reach', origin)
    return id
  }
  // Call after something else has been taken in hand.
  function held() {
    afterSugar = false
    nextPack = null
    if (!finishing) s.mealMore = false
    ready = 0
    s.mealAge = Infinity
    s.mealRound = 0
    s.foodLeft = s.food ? left(s.food, bag.portions(s.food)) : 0
  }
  // Finishing one notebook frees a packet. Only finishing the whole
  // stack frees its pocket. A pickup can start while the page is folding.
  function canFold() {
    const pages = bag.portions('tetrad') + (bag.incoming?.get('tetrad') ?? 0)
    const planes = bag.portions('samolyotik') + (bag.incoming?.get('samolyotik') ?? 0)
    return planes < roomFor && (pages === 1 || fits('samolyotik')) &&
      (left('tetrad', pages) === 1 || foodCount(bag) < roomFor)
  }
  const lastPortion = id => (id === s.food ? s.foodLeft : left(id, bag.portions(id))) === 1
  // The first empty can take the pack's place unless another pack of
  // the same kind is staying there or is on its way back.
  function roomForEmpty(id) {
    const empty = lastPortion(id) && remainder(id)
    return !empty || bag.portions(id) === 1 && !bag.incoming?.has(id) || fits(empty)
  }
  function noRoom() {
    s.mealMore = false
    s.mealAge = Infinity
    refuse()
  }
  function use() {
    if (!s.food || !edible(s.food) || eating() || busy() || !(s.foodLeft > keeps(s.food)) || s.fling < Infinity || s.strewing < strewTime) return
    if (s.food === 'tetrad' ? !canFold() : !roomForEmpty(s.food)) return noRoom()
    // Keep a quick tap while the other hand still has the sugar. Lifting
    // the glass too early would hide the cube before it fell in.
    afterSugar = s.food === 'home-tea' && !!s.tea?.addingSugar
    if (afterSugar) return true
    s.mealRound = 0
    s.mealAge = sealed(s.food, s.foodLeft) ? -openTime : 0
    return true
  }
  function press() {
    s.mealMore = true
    return use()
  }
  // The bottle or the wrapper stays in the hand, unless another one is waiting.
  function finished(id) {
    return bag.portions(id) ? id : after(id) ?? remainder(id)
  }
  // Save the empty with the last bite, even if the player switches hands
  // or reloads before the animation lowers the pack. Only the grip waits.
  function swallowOne(id) {
    if (!bag.usePortion(id, s.foodLeft === 1)) return false
    s.foodLeft--
    if (!s.foodLeft) nextPack = finished(id)
    return true
  }
  function lowerPack() {
    // A recipe or handoff may have used the empty in the meantime.
    const next = nextPack && bag.portions(nextPack) ? nextPack : null
    if (next !== s.food) s.mealMore = false
    finishing = true
    hold(next)
    finishing = false
  }
  // One mouthful for a cat, or for whoever has the other `likes`.
  const canShare = () => !eating() && !busy() && !(s.fling < Infinity)
  const treat = (likes = treats, id = s.food) => id && likes.has(id) && !bag.lent.has(id) &&
    (id === s.food ? s.foodLeft : bag.portions(id)) && canShare() && roomForEmpty(id) ? id : null
  // Ask only about a species in reach. Looking for a treat never draws it
  // or makes the walker smell like food to the surrounding wildlife.
  function snacks(likes = treats) {
    if (!canShare() || s.strewing < strewTime) return []
    const list = bag.foods().filter(id => treat(likes, id))
    const at = list.indexOf(s.food)
    if (at > 0) list.unshift(...list.splice(at, 1))
    return list
  }
  function share(likes, picked) {
    const id = treat(likes, picked)
    const last = id && lastPortion(id)
    if (!id || !bag.usePortion(id, last)) return
    if (s.food === id) {
      s.foodLeft--
      if (!s.foodLeft) hold(finished(id))
    } else if (last) finished(id)
    return id
  }
  // The same for something thrown. What comes into the hand after the last portion is returned,
  // and taken up with `next`.
  function spend(likes) {
    const id = treat(likes)
    if (!id || !bag.usePortion(id, s.foodLeft === 1)) return
    s.foodLeft--
    return s.foodLeft ? undefined : finished(id)
  }
  function release() {
    s.mealMore = false
  }
  function step(dt) {
    restock(s)
    if (!s.food) return false
    if (!eating()) {
      if (afterSugar) {
        if (s.tea?.addingSugar) return true
        afterSugar = false
        return !!use()
      }
      ready += dt
      // The next pack comes up first.
      return s.mealMore && ready > .4 && !!use()
    }
    if (busy()) {
      if (s.foodLeft) held()
      else {
        release()
        lowerPack()
      }
      return true
    }
    const id = s.food, { way } = food(id), before = s.mealAge, loop = again[way]
    s.mealAge += dt
    const passed = at => before < at && s.mealAge >= at
    if (passed(swallow[way]) && !roomForEmpty(id)) {
      noRoom()
      return true
    }
    // A toy never runs out. Holding on goes on blowing or squirting.
    if (way === 'soap' || way === 'squirt') {
      const repeat = s.mealMore && passed(loop.at)
      if (repeat || passed(swallow[way])) sound(way === 'soap' ? 'breath' : 'squirt', s, way === 'soap' ? .3 : 1)
      if (repeat) {
        s.mealAge = swallow[way]
        s.mealRound++
      } else if (s.mealAge >= mealTime[way]) s.mealAge = Infinity
      return true
    }
    if (way === 'fold') {
      if (passed(.3)) sound('tear', s)
      if (passed(swallow.fold)) sound('rustle', s)
      if (s.mealAge >= mealTime.fold) {
        s.mealAge = Infinity
        s.mealMore = false
        if (!canFold()) noRoom()
        else if (bag.usePortion(id)) hold('samolyotik')
      }
      return true
    }
    if (way === 'pop') {
      if (passed(swallow.pop) && swallowOne(id)) {
        // The tube stays in the hand for a moment, also when there are more.
        s.foodStays = !bag.portions(id)
        goes++
        pop()
      }
      if (s.mealAge < mealTime.pop) return true
      lowerPack()
      return true
    }
    if (way === 'blow') {
      if (passed(swallow.blow)) blow()
      if (s.mealAge >= mealTime.blow) s.mealAge = Infinity
      return true
    }
    if (passed(sealGrip - openTime)) sound(way === 'drink' ? fizzy.has(id) ? 'fizz' : 'uncap' : tins.has(id) ? 'uncap' : 'wrapper', s)
    if (way === 'drink' && passed(.5)) sound('sip', s)
    if (way === 'bag' && plated(id) && passed(.27)) sound('clink', s, .4)
    if (way === 'bag' && passed(pinchAt) && softPacket(id)) sound('rustle', s, .18)
    if (way !== 'drink' && passed(way === 'bag' ? .72 : swallow.bite)) sound(crunchy(id) ? 'crunch' : 'munch', s)
    const lumps = id === 'home-tea' ? bag.teaLumps : undefined
    if (passed(swallow[way]) && swallowOne(id)) {
      s.foodStays = !s.foodLeft && staysInHand(id) && nextPack === remainder(id)
      goes++
      tasted(id, lumps)
    }
    if (s.mealMore && s.foodLeft > keeps(id) && passed(loop.at)) {
      s.mealAge -= loop.at - loop.to
      s.mealRound++
    }
    if (s.mealAge < mealTime[way]) return true
    // The next one of these comes out of the bag, if there is another.
    if (s.foodLeft) s.mealAge = Infinity
    else lowerPack()
    return true
  }
  // Lean back a little to drink, and nod as a bite comes off.
  function kick() {
    if (!s.food || !eating() || s.mode !== 'walk' || ['soap', 'squirt', 'fold', 'pop'].includes(food(s.food).way)) return null
    const { raise, tug } = mealPose(food(s.food).way, s.mealAge, s.mealRound)
    return { pitch: food(s.food).way === 'drink' ? .022 * raise : -.009 * tug, roll: 0 }
  }
  return {
    target, buy, stow, hasRoom, held, use, press, treat, snacks, share, spend, next: id => hold(id), release, step, eating, kick,
    status: () => {
      const at = target()?.ware
      return {
        held: s.food, left: s.foodLeft, eating: eating(), holding: s.mealMore, aimed: at?.id ?? null, price: at?.price ?? null,
        bag: Object.fromEntries(bag.foods().map(id => [id, bag.portions(id)])), bought, spent, goes,
      }
    },
  }
}
