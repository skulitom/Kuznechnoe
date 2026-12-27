// Timers run only while walking in Tuesday Again.
export const durations = { infected: 90, poisoned: 15, brokenBone: 60, haste: 20, tank: 45 }
export const tankHP = 25
export const reliefSeconds = 30
export const hastePercent = 20

const ids = Object.keys(durations)
const seconds = time => Math.ceil(time - 1e-9)
const valid = (time, limit) => Number.isFinite(time) && time > 0 && time <= limit

// A fresh serving refreshes a benefit, never stacks it. Only unspent Tank
// points survive a save, and they never become permanent health on expiry.
export function ailments(saved) {
  const left = {}
  let bonus = 0
  for (const id of ids) {
    const value = saved?.effects?.[id]
    if (!valid(value, durations[id])) continue
    if (id === 'tank') {
      if (!valid(saved.bonusHealth, tankHP)) continue
      bonus = saved.bonusHealth
    }
    left[id] = value
  }
  function apply(id) {
    if (typeof id !== 'string' || !Object.hasOwn(durations, id)) return false
    left[id] = durations[id]
    if (id === 'tank') bonus = tankHP
    return true
  }
  function reduce(id, time) {
    if (left[id] > time + 1e-9) left[id] -= time
    else {
      delete left[id]
      if (id === 'tank') bonus = 0
    }
  }
  return {
    get poisoned() { return !!left.poisoned },
    get active() { return ids.some(id => left[id] > 0) },
    apply,
    remedy(id) {
      if (id === 'haste' || id === 'tank') return apply(id)
      if (!left[id]) return false
      reduce(id, reliefSeconds)
      return true
    },
    get pace() { return (left.haste ? 1 + hastePercent / 100 : 1) * (left.brokenBone ? .7 : 1) },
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
      for (const id in left) dt = Math.min(dt, left[id])
      return dt
    },
    step(dt) {
      let changed = false
      for (const id in left) {
        const before = seconds(left[id])
        reduce(id, dt)
        if (!left[id] || before !== seconds(left[id])) changed = true
      }
      return changed
    },
    reset() {
      for (const id in left) delete left[id]
      bonus = 0
    },
    snapshot(rounded) {
      if (!this.active) return
      const effects = {}
      for (const id in left) effects[id] = rounded ? seconds(left[id]) : left[id]
      return { effects, ...(bonus && { bonusHealth: rounded ? seconds(bonus) : bonus }) }
    },
  }
}
