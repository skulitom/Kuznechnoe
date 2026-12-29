import { drinkAgainst } from './exposure.js'
import { food } from './foodPlan.js'
import { story } from './gameMode.js'
import { hot, kettleAt, spot } from './teaPlan.js'
import { roomOf, sink, taps } from './waterPlan.js'

const kettle = spot(kettleAt)

// The thermos always keeps its last measure, even when empty. Refilling
// must update the held model only if it was already in the player's hand.
export function needsTea(s, bag) {
  const left = bag.portions('thermos')
  return left > 0 && left < food('thermos').portions && !bag.lent.has('thermos') && !bag.thermosReserved &&
    (s.food !== 'thermos' || s.foodLeft === left)
}

export function refillTea(s, bag) {
  if (!needsTea(s, bag) || !bag.refillThermos()) return false
  if (s.food === 'thermos') s.foodLeft = bag.portions('thermos')
  return true
}

export function canTopUp(bag) {
  const water = bag.flask
  return story() && water?.kind !== 'hot' && (water?.left ?? 0) < bag.craftGrade('flask')
}

// Draw water only at the running kitchen sink. Heat the water the walker
// already carries, leaving the group's tea and the shared tap untouched.
export function flaskOptions(s, bag) {
  const grade = bag.craftGrade('flask')
  if (!story() || !grade || !s.thermal || s.mode !== 'walk' || s.target || s.jump || s.swimming || s.climb ||
      s.hang || s.press || s.onShoulders || s.ride || s.seat?.woken || s.seat?.fallen || s.wave || s.binoculars)
    return { fill: false, heat: false, drink: false }
  const water = bag.flask, tap = s.water?.sink
  const kitchen = !s.seat && roomOf(s) === 'kitchen'
  const near = (p, reach) => Math.hypot(s.x - p.x, s.z - p.z) < reach
  const boiling = kitchen && near(kettle, 1.45) && Number.isFinite(s.tea?.boil) && hot(s.tea) && !s.tea.act
  return {
    fill: kitchen && near(sink, 1.4) && Number.isFinite(tap) && tap >= 0 && tap < taps.sink.runs &&
      canTopUp(bag),
    heat: water?.kind === 'cool' && (boiling || s.flaskFire === true),
    drink: !!water,
  }
}

export function useFlask(s, bag, action) {
  const ready = flaskOptions(s, bag)
  if (action === 'fill') return ready.fill && bag.fillFlask()
  if (action === 'heat') return ready.heat && bag.heatFlask()
  if (action !== 'drink' || !ready.drink) return false
  const { kind } = bag.flask
  if (!bag.drinkFlask()) return false
  drinkAgainst(s.thermal, kind === 'hot' ? 'cold' : 'heat')
  return true
}
