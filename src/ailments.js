import { raining } from './conditions.js'

// Timers run only while walking in Tuesday Again.
export const durations = {
  infected: 90, poisoned: 15, brokenBone: 60, haste: 20, tank: 45,
  shocked: 8, splintered: 30, ringingEars: 12, soaked: 45,
  dehydrated: 45, dazed: 5, entangled: 10, contaminated: 60, disoriented: 20, feverish: 30,
  strongArms: 45, nightVision: 90, lightfoot: 60, secondWind: 30, grounded: 60, attuned: 45,
}
export const tankHP = 25
export const reliefSeconds = 30
export const hastePercent = 20
export const armSaving = 30
export const restSeconds = 5
const foodBenefits = new Set(['haste', 'tank', 'strongArms', 'nightVision', 'lightfoot'])

const ids = Object.keys(durations)
const seconds = time => Math.ceil(time - 1e-9)
const valid = (time, limit) => Number.isFinite(time) && time > 0 && time <= limit

// A fresh serving refreshes a benefit, never stacks it. Only unspent Tank
// points survive a save, and they never become permanent health on expiry.
export function ailments(saved) {
  const left = {}
  let bonus = 0, dose = 0, treated = false, rest = 0, comfortable = false
  // Short encounters don't count. Once the threshold is reached the
  // timer stays full until the walker leaves the source of the effect.
  const rain = { id: 'soaked', threshold: 8, time: 0 }
  const heat = { id: 'dehydrated', threshold: 20, time: 0 }
  const cabinet = { id: 'contaminated', threshold: 8, time: 0 }
  const risks = [rain, heat, cabinet]
  const rates = { soaked: 1, dehydrated: 1, contaminated: 1, splintered: 1, secondWind: 1 }
  for (const id of ids) {
    const value = saved?.effects?.[id]
    if (!valid(value, durations[id])) continue
    if (id === 'tank') {
      if (!valid(saved.bonusHealth, tankHP)) continue
      bonus = saved.bonusHealth
    }
    left[id] = value
  }
  if (left.contaminated && valid(saved.dose, 20)) dose = saved.dose
  treated = !!left.infected && saved?.treated === true
  function apply(id, protectedEars = false) {
    if (typeof id !== 'string' || !Object.hasOwn(durations, id)) return false
    const time = id === 'ringingEars' && protectedEars ? durations[id] / 2 : durations[id]
    left[id] = Math.max(left[id] ?? 0, time)
    if (id === 'tank') bonus = tankHP
    if (id === 'infected') treated = false
    if (id === 'grounded') clear('shocked')
    return true
  }
  function clear(id) {
    if (id === 'dehydrated') heat.time = 0
    if (!Object.hasOwn(left, id)) return false
    delete left[id]
    if (id === 'tank') bonus = 0
    if (id === 'contaminated') dose = 0
    return true
  }
  function reduce(id, time) {
    if (left[id] > time + 1e-9) left[id] -= time
    else clear(id)
  }
  return {
    get poisoned() { return !!left.poisoned },
    get active() { return ids.some(id => left[id] > 0) },
    remaining: id => left[id] ?? 0,
    apply, clear,
    get maxHealth() { return 100 - Math.floor(dose + 1e-9) },
    environment(s, resting) {
      const showers = raining(s.weather)
      const sunny = s.sprinting && s.season === 1 && s.timeOfDay === 'daytime' && s.weather === 'clear'
      const sheltered = (showers || left.soaked || sunny) && s.sheltered
      rain.speed = !sheltered && showers ? s.weather === 'thunderstorm' ? 2 : 1 : 0
      heat.speed = sunny && !sheltered && !s.swimming && s.thermal?.drink !== 'heat' ? 1 : 0
      cabinet.speed = s.thermal?.zone && !(s.canvas && s.lined) ? 1 : 0
      rates.splintered = resting ? 6 : 1
      comfortable = resting && s.seat.comfortable && !s.ride && !s.stuck && !s.thermal?.zone
      if (!comfortable) rest = 0
      rates.secondWind = rest >= restSeconds ? 0 : 1
      rates.soaked = rain.speed || s.swimming ? 0 : s.thermal?.fire ? 8 : sheltered ? 4 : 1
      rates.dehydrated = heat.speed ? 0 : 1
      rates.contaminated = cabinet.speed ? 0 : 1
      let changed = false
      for (const risk of risks) {
        const id = risk.id
        if (!risk.speed) risk.time = 0
        if (!rates[id] && (left[id] || id === 'soaked' && s.swimming) && left[id] !== durations[id]) {
          apply(id)
          changed = true
        }
      }
      return changed
    },
    remedy(id) {
      if (foodBenefits.has(id)) return apply(id)
      if (!left[id]) return false
      if (id === 'infected') {
        treated = true
        clear('feverish')
      }
      reduce(id, reliefSeconds)
      return true
    },
    get pace() {
      const stride = left.entangled ? .6 : left.brokenBone ? .7 : 1
      return stride * (left.haste ? 1 + hastePercent / 100 : 1)
    },
    get recovery() { return left.infected ? .5 : 1 },
    get bonus() { return bonus },
    absorb(damage) {
      const spent = Math.min(bonus, damage)
      bonus -= spent
      if (spent && bonus < 1e-9) reduce('tank', durations.tank)
      return damage - spent
    },
    // Split at a deadline so a long frame never extends poison, protection or a penalty.
    interval(dt) {
      if (comfortable && rest < restSeconds) dt = Math.min(dt, restSeconds - rest)
      for (const risk of risks) {
        if (risk.speed && !left[risk.id]) dt = Math.min(dt, (risk.threshold - risk.time) / risk.speed)
      }
      if (!treated && left.infected > durations.feverish)
        dt = Math.min(dt, left.infected - durations.feverish)
      for (const id in left) {
        const speed = rates[id] ?? 1
        if (speed) dt = Math.min(dt, left[id] / speed)
      }
      return dt
    },
    step(dt) {
      let changed = false
      if (cabinet.speed && left.contaminated && dose < 20) {
        const before = this.maxHealth
        dose = Math.min(20, dose + dt)
        changed = before !== this.maxHealth
      }
      const split = left.splintered
      const fever = !treated && left.infected > durations.feverish && left.infected - dt <= durations.feverish + 1e-9
      for (const id in left) {
        const before = seconds(left[id])
        reduce(id, dt * (rates[id] ?? 1))
        if (!left[id] || before !== seconds(left[id])) changed = true
      }
      // Only finishing recovery reveals anomalies. Clearing the day's
      // effects or starting an ordinary map trip never grants Attuned.
      if (split && !left.splintered) apply('attuned')
      if (comfortable && rest < restSeconds) {
        rest += dt
        if (rest >= restSeconds - 1e-9) {
          rest = restSeconds
          apply('secondWind')
          changed = true
        }
      }
      if (fever) {
        apply('feverish')
        changed = true
      }
      for (const risk of risks) {
        if (!risk.speed || left[risk.id]) continue
        risk.time += dt * risk.speed
        if (risk.time >= risk.threshold - 1e-9) {
          risk.time = 0
          apply(risk.id)
          changed = true
        }
      }
      return changed
    },
    reset() {
      for (const id in left) delete left[id]
      for (const risk of risks) risk.time = 0
      rest = dose = bonus = 0
      treated = false
    },
    snapshot(rounded) {
      if (!this.active) return
      const effects = {}
      for (const id in left) effects[id] = rounded ? seconds(left[id]) : left[id]
      const result = { effects }
      if (bonus) result.bonusHealth = rounded ? seconds(bonus) : bonus
      if (rounded && left.contaminated) result.maxHealth = this.maxHealth
      if (!rounded && dose) result.dose = dose
      if (!rounded && treated && left.infected) result.treated = true
      return result
    },
  }
}
