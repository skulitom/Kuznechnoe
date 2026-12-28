import { beamHitsStamp } from './carbonLight.js'
import { sip } from './exposure.js'
import { food, mealTime } from './foodPlan.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { onSamovarSide, samovarStamp, samovarTap, samovarTarget } from './samovarPlan.js'

const words = {
  turn: ['Повернуть кран', 'Turn the tap'],
  drink: ['Выпить горячего чаю', 'Drink hot tea'],
  fill: ['Набрать кипяток во флягу', 'Fill flask with hot water'],
  heat: ['Нагреть воду во фляге', 'Heat flask water'],
  thermos: ['Налить чай в термос', 'Refill thermos with tea'],
}
export const samovarLabel = act => tr(...words[act])

// The glass is always there for a quick drink. The beach thermos is
// for sharing. The crafted flask keeps its own supply of drinking water.
function order(s, bag, what) {
  if (!s.samovarHot) return 'turn'
  if (what === 'glass') return 'drink'
  // Holding the thermos chooses it first. In a pocket it can wait until
  // the trail flask is hot and full.
  const capacity = bag.craftGrade('flask')
  if (capacity && s.food !== 'thermos') {
    const water = bag.flask
    if (water?.kind === 'cool') return 'heat'
    if (!water || water.left < capacity) return 'fill'
  }
  const left = bag.portions('thermos')
  return left > 0 && left < food('thermos').portions && !bag.lent.has('thermos') ? 'thermos' : 'drink'
}

export function samovarPlay({ s, bag, eye, offBy, sound }) {
  let warmth = 0, day, drinking
  function target() {
    if (!s.thermal || s.offer || s.fling < Infinity || s.food && s.mealAge < mealTime[food(s.food)?.way]) return
    const part = samovarTarget(s, eye, offBy)
    if (part) return { ...part, act: order(s, bag, part.what) }
  }

  function use(shown) {
    // A friend can light the brass between the tap and the next frame.
    // A cold handle must never become an unasked-for change of water.
    if (shown?.kind !== 'samovar' || s.samovarPour || s.samovarRattle) return false
    const part = target()
    if (!part || part.what !== shown.what || part.act !== shown.act) return false
    const { act } = part
    if (act === 'turn') {
      s.samovarRattle = .6
      sound('clink', samovarTap)
      return true
    }
    if (act === 'fill' && !bag.topUpHotWater()) return false
    if (act === 'heat' && !bag.heatFlask()) return false
    if (act === 'thermos') {
      const held = s.food === 'thermos'
      if (held && s.foodLeft !== bag.portions('thermos')) return false
      if (!bag.refillThermos()) return false
      if (held) s.foodLeft = bag.portions('thermos')
    }
    drinking = act === 'drink'
    if (drinking) sip(s.thermal, 'flask-tea')
    s.samovarPour = .95
    sound('pour', samovarTap)
    bag.learn('samovar')
    return true
  }

  function step(dt, others, reduced, turningDay) {
    if (!story() || turningDay || s.mode !== 'walk' || !onSamovarSide(s) || !s.watch) {
      if (!warmth && !s.samovarPour && !s.samovarRattle) return false
      warmth = s.samovarPour = s.samovarRattle = 0
      s.samovarHot = false
      return true
    }
    if (day !== s.watch.day) {
      day = s.watch.day
      warmth = s.samovarPour = s.samovarRattle = 0
    }
    // A little retained heat gives a solo player time to turn to the glass.
    // Everyone sees the same beam. No player owns or drains the kettle.
    const beam = beamHitsStamp(s, eye, others, reduced, samovarStamp, 0, onSamovarSide) ||
      beamHitsStamp(s, eye, others, reduced, samovarTap, 0, onSamovarSide)
    warmth = beam ? 4 : Math.max(0, warmth - dt)
    const hot = warmth > 0, changed = hot !== !!s.samovarHot
    s.samovarHot = hot
    if (changed && hot) sound('clink', samovarStamp, .65)
    const pour = s.samovarPour, rattle = s.samovarRattle
    s.samovarPour = Math.max(0, pour - dt)
    s.samovarRattle = Math.max(0, rattle - dt)
    if (pour > .36 && s.samovarPour <= .36) sound(drinking ? 'sip' : 'clink', samovarTap, .7)
    if (rattle > .32 && s.samovarRattle <= .32) sound('clink', samovarTap, .55)
    return !!(changed || pour || rattle)
  }

  return { target, use, step }
}
