import { sockets, validDial } from './dialPlan.js'
import { story } from './gameMode.js'
import { isPart } from './partPlan.js'
import { ripe } from './foragePlan.js'
import { firstMorning } from './partDays.js'

export const radius = 140

// Only the local walker's view changes. Keep the actual crop as the handle
// so a picked or regrown part cannot inherit another part's forecast.
export function partForecast({ s, bag, nearby, taken, blocked, sound }) {
  let target, grade, day
  const available = p => firstMorning(p.food) <= s.watch.day && !!(ripe(p, s.season) & ~taken(p))
  const allowed = () => story() && s.watch && s.mode === 'walk' && bag.neural && validDial(bag.dial)
  function stop() {
    target = null
    delete s.partForecast
  }
  function step() {
    if (!target) return
    if (!story() || !bag.neural || s.watch?.day !== day || grade !== bag.dial || !available(target) ||
        grade < sockets.length && bag.portions(target.food)) return stop()
    s.partForecast.y = target.y
  }
  function read(part) {
    if (!allowed() || blocked?.() || !isPart(part) || sockets[bag.dial] && part !== sockets[bag.dial]) return
    sound?.()
    stop()
    if (bag.dial < sockets.length && bag.portions(part)) return 'carried'
    let range = radius
    for (const p of nearby(s.x, s.z, radius)) {
      if (p.kind !== 'part' || p.food !== part || !Number.isFinite(p.y) || !available(p)) continue
      const distance = Math.hypot(p.x - s.x, p.z - s.z)
      if (distance <= range) {
        range = distance
        target = p
      }
    }
    if (!target) return 'dry'
    grade = bag.dial
    day = s.watch.day
    const { x, y, z } = target
    s.partForecast = { id: part, x, y, z }
    bag.learn('updraft')
    return 'rain'
  }
  return { step, read, stop }
}
