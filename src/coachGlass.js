import { useTime } from './busyPlan.js'
import { carbonLanding, carbonSite } from './carbonLanding.js'
import { coachGlass, coachGlassTarget, coachSide } from './coachGlassPlan.js'
import { food, mealTime, warmCup } from './foodPlan.js'
import { tr } from './language.js'

export const coachLabel = act => act === 'ride' ? tr('Поехать обратно', 'Take the return train')
  : act === 'press' ? tr('Оставить отпечаток ладони', 'Leave a handprint')
    : act === 'match' ? tr('Приложить ладонь к следу', 'Match the handprint')
      : act === 'breathe' ? tr('Подышать на стекло', 'Breathe on glass')
        : tr('Постучать в окно', 'Knock on the glass')

const mistTime = 15
const failed = () => tr('Не удалось сохранить. Попробуй ещё раз.', 'Couldn’t save. Please try again.')

export function coachPlay({ s, bag, eye, offBy, sound, travel, blocked }) {
  let day, heat = 0, hands = 0

  // A trip across the forecourt shouldn't use up the return half.
  function reserve(player, arrival) {
    if (bag.coachPrint !== 3 || bag.railway !== 3 || bag.seatUsed || bag.seatReturn ||
        Math.hypot(s.x - arrival.x, s.z - arrival.z) < 30) return
    const site = carbonSite(s, player)
    if (site && !bag.reserveSeat(site)) return failed()
  }

  function target() {
    if (!s.watch || s.offer || s.fling < Infinity || s.food && s.mealAge < mealTime[food(s.food)?.way]) return
    const part = coachGlassTarget(s, eye, offBy)
    if (!part) return
    const outside = part.what === 'outside'
    const seat = outside && bag.neural && bag.seatReturn
    const act = seat ? 'ride' : !s.coachMist ? 'breathe'
      : outside && !bag.coachPrint ? 'press' : !outside && bag.coachPrint === 2 ? 'match' : 'knock'
    return { ...part, act, seat }
  }

  function use(shown, player, others) {
    const part = target()
    if (!part || shown?.kind !== part.kind || shown.what !== part.what || shown.act !== part.act ||
        shown.seat !== part.seat || day !== s.watch.day || s.coachSide !== part.what) return false
    if (part.seat) {
      const problem = blocked()
      if (problem) return problem
      const at = carbonLanding(part.seat, player, others.flatMap(p => p.told ? [p, p.told] : [p]))
      if (!at) return tr('Место посадки занято. Бронь в силе.', 'Boarding spot blocked. Your seat is still reserved.')
      if (!bag.punchSeat(part.seat)) return failed()
      sound('clunk', coachGlass)
      travel({ ...at, flashlight: s.flashlight, fov: s.fov, autoLens: s.autoLens })
      sound('clink', at)
      return true
    }
    if ((part.act === 'press' || part.act === 'match') && !bag.pressCoach(part.what)) return failed()
    s.use = { ...coachGlass, left: useTime }
    s.coachTouch = 1
    heat = mistTime
    s.coachMist = true
    sound(part.act === 'breathe' ? 'rustle' : 'clink', coachGlass, .55)
    return true
  }

  function step(dt, others, turningDay) {
    const active = !turningDay && s.watch && s.mode === 'walk'
    const side = active ? coachSide(s) : undefined
    const before = s.coachMist
    if (!active || day !== s.watch.day) {
      day = active ? s.watch.day : undefined
      heat = hands = s.coachTouch = 0
    }
    s.coachSide = side
    // Let the condensation linger for the walk round through the door.
    if (side) {
      let warm = s.thermal?.drink === 'cold' && s.thermal.left > 0 || warmCup(s.food, s.foodLeft)
      let touching = 0
      for (const friend of others) {
        const p = friend.told ?? friend
        if (p.busy || p.hid || p.climbing || p.swimming || !coachSide(p)) continue
        if (p.warm === true || warmCup(p.food, p.left)) warm = true
        if (p.use && Math.hypot(p.use.x - coachGlass.x, p.use.y - coachGlass.y, p.use.z - coachGlass.z) < .015)
          touching |= 1 << friend.slot
      }
      if (warm || touching & ~hands) heat = mistTime
      hands = touching
    } else hands = 0
    heat = Math.max(0, heat - dt)
    s.coachMist = heat > 0
    const touch = s.coachTouch
    if (touch) {
      s.coachTouch = Math.max(0, touch - dt)
      if (side && touch > .58 && s.coachTouch <= .58) sound('clink', coachGlass, .38)
    }
    return !!touch || before !== s.coachMist
  }

  return { step, reserve, target, use }
}
