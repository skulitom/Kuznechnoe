import { resistance } from './resistance.js'

const hot = new Set(['thermos', 'flask-tea', 'home-tea', 'travyanoy', 'uha'])
const cool = new Set([
  'borjomi', 'ess4', 'ess17', 'narzan', 'polustrovo', 'istochnik', 'kruzhka', 'nikola', 'ochakovo',
  'mors', 'juice-mors', 'soktomat', 'sokyabloko', 'sokbereza', 'gazirovka', 'buratino', 'kremsoda', 'sayany',
  'lasunka', 'vafli', 'sovcup', 'stakan', 'leningrad', 'lakomka', 'kopeek',
])
const { abs, sign, min, max } = Math
const ease = (value, points) => abs(value) <= points ? 0 : value - sign(value) * points
export const freshExposure = () => ({ strain: 0, drink: null, left: 0, zone: null, fire: false })
export const drinkProtection = id => hot.has(id) ? 'cold' : cool.has(id) ? 'heat' : null

// One signed scale, from cold to heat. A drink can ease a chill but never
// pushes the wearer into the opposite extreme. Refill, don't stack.
export function sip(t, id) {
  drinkAgainst(t, drinkProtection(id))
}

export function drinkAgainst(t, drink) {
  if (drink !== 'cold' && drink !== 'heat') return
  t.drink = drink
  t.left = 60
  if (drink === 'cold' ? t.strain < 0 : t.strain > 0)
    t.strain = ease(t.strain, 30)
}

function advance(s, dt, wet) {
  const t = s.thermal, before = t.strain
  const r = resistance(s)
  if (!r.affected) {
    const recovery = t.fire || s.swimming || !r.exposure ? 8 : 4
    t.strain = ease(before, dt * recovery * (wet && before > 0 ? 2 : 1))
    return 0
  }
  const direction = r.exposure === 'cold' ? -1 : 1
  const deficit = r.minimum - (direction < 0 ? r.cold : r.heat)
  // Mild discomfort affects running only. Deeper exposure takes health,
  // but always leaves the player able to walk back to safety.
  const rate = t.zone ? 10 : deficit * (wet && direction < 0 ? 1.2 : .8)
  const limit = t.zone || deficit >= 2 ? 100 : 65
  let load = before * direction
  if (load > limit) load = max(limit, load - dt * 4)
  else load = min(limit, load + dt * rate)
  t.strain = direction * load
  return limit > 80 ? max(0, dt - max(0, 80 - before * direction) / rate) : 0
}

// Return only the time actually spent in danger, even when a large step
// straddles a threshold or the last sip wears off.
export function expose(s, dt, wet = s.soaked) {
  const t = s.thermal
  if (!t || s.mode !== 'walk' || s.seat?.woken || !Number.isFinite(dt) || dt <= 0) return 0
  let danger = 0
  if (t.left > 0) {
    const spent = min(dt, t.left)
    danger = advance(s, spent, wet)
    dt -= spent
    t.left -= spent
    if (t.left < 1e-8) {
      t.left = 0
      t.drink = null
    }
  }
  return dt > 0 ? danger + advance(s, dt, wet) : danger
}
