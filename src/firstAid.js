import { injuries } from './injury.js'
import { pharmacy, counter } from './pharmacyPlan.js'

const [x, z] = pharmacy.point(counter.left + .86, counter.front + .06)
const windowAt = { x, z, y: pharmacy.level + 1.1 }

// Part of the walker's own bag. A visitor in somebody else's town still
// has the same dressings and the same sore knee.
export function firstAid({ s, bag, sound }) {
  let supply = bag.kerchief?.pocket ? 3 : 2
  const patient = injuries({ s, sound, saved: bag.care?.injury })
  const n = bag.care?.dressings
  let dressings = Number.isInteger(n) && n >= 0 && n <= supply ? n : supply
  let reserved
  const status = () => ({ ...patient.status(), dressings })
  const save = () => {
    const injury = patient.record()
    bag.saveCare(injury || dressings < supply ? { injury, dressings } : null)
  }
  function target(offBy) {
    if (reserved || dressings === supply || s.mode !== 'walk' || s.jump || s.seat || !pharmacy.inside(s.x, s.z)) return
    const [u, d] = pharmacy.coords(s.x, s.z)
    if (u < 4.1 || d > counter.front || Math.hypot(s.x - x, s.z - z) > 1.85) return
    const off = offBy(windowAt)
    if (off < .51) return { kind: 'dressings', what: windowAt, at: windowAt, off: Math.max(0, off - .29) }
  }
  return {
    status, target,
    get capacity() { return supply },
    enlarge() {
      if (supply === 3 || !bag.kerchief?.pocket) return
      supply = 3
      dressings++
      save()
    },
    impact(speed, kind, sink) {
      if (patient.impact(speed, kind, sink)) save()
    },
    step(dt) {
      if (!patient.step(dt)) return false
      save()
      return true
    },
    // Keep one aside for the reply. A timeout, refusal or old receipt
    // after a new morning must never take one out of the bag.
    reserve() {
      if (reserved || !dressings) return
      const settle = used => {
        if (reserved !== settle) return false
        reserved = null
        if (used) {
          dressings--
          save()
        }
        return true
      }
      reserved = settle
      return settle
    },
    receive() {
      if (!patient.bandage()) return false
      save()
      return true
    },
    bandage() {
      if (reserved || s.mode !== 'walk' || s.swimming || s.climb || !dressings || !patient.bandage()) return false
      dressings--
      save()
      return true
    },
    refill() {
      if (reserved) return false
      dressings = supply
      sound('rip', s, .32)
      save()
    },
    dawn() {
      reserved = null
      patient.reset()
      dressings = supply
      save()
    },
  }
}
