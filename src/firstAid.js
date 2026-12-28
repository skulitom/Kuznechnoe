import { durations } from './ailments.js'
import { freshExposure, sip } from './exposure.js'
import { felt } from './falling.js'
import { injuries } from './injury.js'
import { fullLoop, registeredSplit } from './loopIds.js'
import { pharmacy, counter } from './pharmacyPlan.js'
import { story } from './gameMode.js'
import { foodBonuses, foodRecovery, hydrates, instantRecovery, mealRecovery } from './provisions.js'
import { smartTime, stingSeconds } from './remedy.js'

const [x, z] = pharmacy.point(counter.left + .86, counter.front + .06)
const windowAt = { x, z, y: pharmacy.level + 1.1 }

// Part of the walker's own bag. A visitor in somebody else's town still
// has the same dressings and the same sore knee.
export function firstAid({ s, bag, sound }) {
  if (story()) s.thermal = freshExposure()
  let supply = bag.visits?.pocket ? 3 : 2
  const stored = bag.care?.foodRecovery
  const savedSting = bag.care?.sting
  let sting = story() && Number.isInteger(savedSting) && savedSting > 0 && savedSting <= smartTime ? savedSting : 0
  if (sting) Object.assign(s, { sore: 'sting', smart: sting / smartTime })
  let energy = story() && Number.isFinite(stored) && stored > 0 && stored <= mealRecovery ? stored : 0
  function useFood(points) {
    const used = Math.min(energy, points)
    energy -= used
    if (energy < 1e-9) energy = 0
    return used
  }
  const patient = injuries({ s, sound, saved: bag.care?.injury, useFood })
  const n = bag.care?.dressings
  let dressings = Number.isInteger(n) && n >= 0 && n <= supply ? n : supply
  let reserved
  const canBandage = () => !reserved && s.mode === 'walk' && !s.swimming && !s.climb && dressings > 0 && patient.bleeding
  const status = () => ({ ...patient.status(), dressings, ...(energy && { foodRecovery: Math.ceil(energy) }) })
  const save = () => {
    const injury = patient.record()
    sting = stingSeconds(s)
    bag.saveCare(injury || dressings < supply || energy || sting
      ? { injury, dressings, ...(energy && { foodRecovery: energy }), ...(sting && { sting }) } : null)
  }
  function target(offBy) {
    if (reserved || dressings === supply || s.mode !== 'walk' || s.jump || s.seat || !pharmacy.inside(s.x, s.z)) return
    const [u, d] = pharmacy.coords(s.x, s.z)
    if (u < 4.1 || d > counter.front || Math.hypot(s.x - x, s.z - z) > 1.85) return
    const off = offBy(windowAt)
    if (off < .51) return { kind: 'dressings', what: windowAt, at: windowAt, off: Math.max(0, off - .29) }
  }
  // Story events can apply the same timed effects as hazards and food.
  function applyEffect(id) {
    const short = id === 'splintered' && bag.loopMask === fullLoop
    if (!patient.applyEffect(id, short ? registeredSplit : undefined)) return false
    save()
    return true
  }
  return {
    status, target, applyEffect,
    clearEffect(id) {
      if (!patient.clearEffect(id)) return false
      save()
      return true
    },
    blast(close) {
      if (!patient.applyEffect('ringingEars')) return
      if (close) patient.applyEffect('dazed')
      save()
    },
    mapArrival() {
      const effects = patient.status().effects
      return !!(effects?.infected || effects?.shocked) && applyEffect('splintered')
    },
    salvage(id) {
      return id === 'ferrit' && !s.gloves && applyEffect('infected')
    },
    get capacity() { return supply },
    enlarge() {
      if (supply === 3 || !bag.visits?.pocket) return
      supply = 3
      dressings++
      save()
    },
    impact(speed, kind, sink) {
      // A drop that would cut bare heels yet leaves the wearer unhurt.
      if (s.padded && (kind === 'stone' || kind === 'ballast') && speed >= 9.5 && felt(speed, sink) < 9.5)
        bag.learn('soft-step')
      if (patient.impact(speed, kind, sink)) save()
    },
    taste(id, lumps = 0) {
      if (!story() || s.mode !== 'walk') return
      const points = foodRecovery(id)
      if (!points) return
      sip(s.thermal, id)
      const sweet = id === 'home-tea' && (lumps === 1 || lumps === 2) &&
        patient.applyEffect('haste', durations.haste * lumps / 2)
      const quenched = hydrates(id) && patient.clearEffect('dehydrated')
      const helped = patient.nourish(instantRecovery(id), foodBonuses(id))
      if (!sweet && !helped && !quenched && points <= energy) return
      energy = Math.max(energy, points)
      save()
    },
    step(dt) {
      const before = energy
      // Save along with the health bar and once more if the very last
      // fraction ran out between two whole points of health.
      if (!patient.step(dt) && !(before && !energy) && (!story() || sting === stingSeconds(s))) return false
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
    canBandage,
    bandage() {
      if (!canBandage() || !patient.bandage()) return false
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
      energy = 0
      if (s.sore === 'sting') Object.assign(s, { sore: null, smart: 0 })
      if (s.thermal) Object.assign(s.thermal, freshExposure())
      patient.reset()
      dressings = supply
      save()
    },
  }
}
