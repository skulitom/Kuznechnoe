import { ailments, durations } from './ailments.js'
import { expose } from './exposure.js'
import { felt, sprawls } from './falling.js'
import { story } from './gameMode.js'
import { bruiseProtection } from './resistance.js'

const { min, max, hypot, round, ceil } = Math
const pause = 6, longestBleed = 15
const valid = (value, limit) => Number.isFinite(value) && value > 0 && value <= limit

// The walker's jump comes back down at 7.4 m/s. Leave room for a step
// down on the far side. Only a fall on exposed rock can open a cut.
function landing(speed, kind, sink) {
  const soft = kind === 'snow' || kind === 'bog' ? .09 : kind === 'sand' ? .04 : 0
  const hit = felt(speed, max(soft, Number.isFinite(sink) ? sink : 0))
  const sharp = (kind === 'stone' || kind === 'ballast') && hit >= 9.5
  const bruise = hit > 11 ? round(2 + 1.65 * (hit - 11) ** 1.55) : 0
  return { broken: hit > sprawls, bruise, bleed: sharp ? min(longestBleed, 7 + hit - 9.5) : 0 }
}

export function injuries({ s, sound = () => {}, saved, useFood = () => 0 }) {
  const effects = ailments(story() && saved)
  let bogTime = 0
  let hp = 100, bleed = 0, wait = 0, cut = false, bruised = false, bandaged = false
  let x = s.x, z = s.z, changed = false, exposure
  const walking = () => story() && s.mode === 'walk'
  const seated = () => s.seat && !s.seat.woken && !s.seat.fallen && !s.seat.snow && !s.seatMotion
  const health = () => hp === 0 || hp === 100 ? hp : max(1, min(99, round(hp)))
  const seconds = () => wait ? max(1, ceil(wait - 1e-9)) : 0
  function pace() {
    s.shocked = effects.remaining('shocked')
    s.splintered = effects.remaining('splintered')
    s.ringingEars = effects.remaining('ringingEars')
    s.soaked = effects.remaining('soaked')
    s.dehydrated = effects.remaining('dehydrated')
    s.dazed = effects.remaining('dazed')
    s.disoriented = effects.remaining('disoriented')
    s.entangled = effects.remaining('entangled')
    s.feverish = effects.remaining('feverish')
    s.strongArms = effects.remaining('strongArms')
    s.nightVision = effects.remaining('nightVision')
    s.lightfoot = effects.remaining('lightfoot')
    s.secondWind = effects.remaining('secondWind')
    s.grounded = effects.remaining('grounded')
    s.attuned = effects.remaining('attuned')
    s.maxHealth = effects.maxHealth
    s.hurtRest = wait > 0 || s.shocked > durations.shocked - .7
    s.effectPace = effects.pace
    s.hurtPace = max(.45, .45 + .55 * hp / s.maxHealth - (bleed ? .08 : 0))
  }

  if (story() && Number.isFinite(saved?.health) && saved.health >= 0 && saved.health < 100) {
    hp = saved.health
    cut = saved.cut === true
    if (saved.exposure === 'cold' || saved.exposure === 'heat') exposure = saved.exposure
    bruised = saved.bruised === true || (saved.bruised == null && !cut && !exposure)
    bandaged = cut && saved.bandaged === true
    if (hp === 0) wait = valid(saved.wait, pause) ? saved.wait : pause
    else if (cut && !bandaged && valid(saved.bleed, longestBleed)) bleed = saved.bleed
  }
  hp = min(hp, effects.maxHealth)
  pace()

  function reset() {
    effects.reset()
    bogTime = 0
    heal()
  }

  function heal() {
    changed ||= hp !== effects.maxHealth
    hp = effects.maxHealth
    wait = bleed = 0
    cut = bruised = bandaged = false
    exposure = undefined
    x = s.x
    z = s.z
    pace()
  }

  // At zero the walker has to catch their breath, even with no supplies.
  function exhausted() {
    hp = bleed = 0
    wait = pause
  }

  function impact(speed, kind, sink) {
    if (!walking() || wait || s.seat || s.swimming || s.wading || s.onShoulders || s.ride) return false
    if (!Number.isFinite(speed) || speed < 9.5) return false
    const hit = landing(speed, kind, sink)
    if (s.canvas) hit.bruise = max(0, hit.bruise - bruiseProtection)
    if (!hit.bleed && !hit.bruise) return false
    const damage = effects.absorb(hit.bruise + (hit.bleed ? 4 : 0))
    if (!damage) return true
    if (hit.broken) {
      effects.apply('brokenBone')
      if (!s.helmet) effects.apply('dazed')
    }
    if (hit.bleed) {
      cut = true
      bandaged = false
      bleed = max(bleed, hit.bleed)
      if (effects.remaining('contaminated')) infectCut()
    }
    if (hit.bruise) bruised = true
    hp -= damage
    if (hp <= 0) exhausted()
    pace()
    changed = true
    sound('ouch', s)
    return true
  }

  function treat(dressed) {
    if (!walking() || !bleed) return false
    bleed = 0
    bandaged = dressed
    pace()
    changed = true
    sound('soothe', s)
    return true
  }
  const rest = () => !!seated() && treat(false)
  const bandage = () => treat(true)

  function infectCut() {
    if (bleed && !effects.remaining('infected')) effects.apply('infected')
  }

  function clearEffect(id) {
    if (!walking() || !effects.clear(id)) return false
    pace()
    return true
  }

  function applyEffect(id, duration) {
    if (!walking() || id === 'shocked' && (s.gloves || s.grounded || s.shocked || wait)) return false
    if (id === 'dazed' && s.helmet) return false
    if (id === 'ringingEars' && !s.helmet && s.hat === 'ushanka') duration = durations.ringingEars / 2
    if (!effects.apply(id, duration)) return false
    if (id === 'contaminated') infectCut()
    if (id === 'shocked' && s.soaked) hp = max(1, hp - effects.absorb(8))
    pace()
    return true
  }

  function nourish(points, remedies) {
    if (!walking()) return false
    let helped = false
    for (const remedy of remedies) {
      if (remedy === 'bleeding' && bleed) {
        bleed /= 2
        helped = true
      } else if (effects.remedy(remedy)) helped = true
    }
    if (!bleed && !wait && hp < effects.maxHealth) {
      hp += points * effects.recovery
      if (hp >= effects.maxHealth) heal()
      helped = true
    }
    if (helped) pace()
    return helped
  }

  function progress(dt, danger, moving, speed) {
    // Spend only the part of this frame up to the next change, including
    // when the last point is lost between two frames.
    if (bleed) {
      const rate = !moving ? .65 : speed > 4.25 ? 1.8 : 1.2
      // Poison and bleeding overlap until the poison reaches its safety
      // floor. Only the cut can keep draining health below that point.
      if (effects.poisoned && hp > 35) {
        const both = min(dt, bleed, (hp + effects.bonus - 35) / (rate + 1))
        hp -= effects.absorb((rate + 1) * both)
        bleed -= both
        dt -= both
      }
      const time = min(dt, bleed, (hp + effects.bonus) / rate)
      hp -= effects.absorb(rate * time)
      bleed -= time
      dt -= time
      if (hp < 1e-9) exhausted()
      if (bleed < 1e-9) bleed = 0
    }
    if (wait) {
      const time = min(dt, wait)
      wait -= time
      dt -= time
      if (wait < 1e-9) {
        wait = 0
        hp = 35
      }
    }
    if (dt <= 0 || wait || bleed) return
    const poison = effects.poisoned ? dt : 0
    if (danger > 0 || poison) {
      // Keep enough health to walk out of danger. Never heal and take
      // environmental damage in the same interval.
      if (hp > 35) {
        const damage = poison + min(dt, danger) * (s.thermal?.zone ? 3 : 1)
        const loss = effects.absorb(damage)
        if (loss && danger) exposure = s.thermal.strain < 0 ? 'cold' : 'heat'
        hp = max(35, hp - loss)
      }
      return
    }
    if (hp >= effects.maxHealth) return
    const recovery = dt * effects.recovery
    if (!moving) hp += recovery * (seated() ? 4 : .8)
    else if (!s.jump && !s.climb && !s.swimming && !s.seat && !s.seatMotion && !s.onShoulders && !s.ride)
      hp += useFood(min(recovery, effects.maxHealth - hp))
    if (hp >= effects.maxHealth - 1e-9) heal()
  }

  function step(dt) {
    const distance = hp < 100 ? hypot(s.x - x, s.z - z) : 0
    x = s.x
    z = s.z
    if (!walking() || !Number.isFinite(dt) || dt <= 0) return false
    if (s.stuck !== 'bog') bogTime = 0
    // Waking in bed preserves injuries until the walker gets up.
    if (s.seat?.woken) dt = min(dt, wait)
    const before = health(), left = seconds(), bleeding = !!bleed, bonus = ceil(effects.bonus)
    const stopped = s.hurtRest
    const speed = distance < 14 * dt ? distance / dt : 0
    const moving = !seated() && (s.jump || s.climb || s.swimming || speed > .35)
    if (bleed && seated()) rest()
    while (dt > 0) {
      if (effects.environment(s, seated())) changed = true
      const bog = s.stuck === 'bog' && bogTime < 3
      // A cool drink delays dehydration only for the protected part of a sprint.
      const cool = s.sprinting && s.thermal?.drink === 'heat' && s.thermal.left
      const span = effects.interval(min(dt, bog ? 3 - bogTime : dt, cool > 0 ? cool : dt))
      dt -= span
      const danger = expose(s, span, effects.remaining('soaked'))
      progress(span, danger, moving, speed)
      const clean = !effects.remaining('contaminated')
      if (effects.step(span)) {
        if (clean && effects.remaining('contaminated')) infectCut()
        hp = min(hp, effects.maxHealth)
        changed = true
        if (dt > 0) pace()
      }
      if (bog) {
        bogTime += span
        if (bogTime >= 3 - 1e-9) {
          bogTime = 3
          effects.apply('poisoned')
          changed = true
        }
      }
    }
    pace()
    // Save the end of the brief stun even if the displayed second hasn't changed.
    const visible = changed || stopped !== s.hurtRest || bonus !== ceil(effects.bonus) ||
      before !== health() || left !== seconds() || bleeding !== !!bleed
    changed = false
    return visible
  }

  return {
    impact, step, reset, bandage, rest, applyEffect, clearEffect, nourish,
    get bleeding() { return bleed > 0 },
    status: () => ({ health: health(), ...effects.snapshot(true), ...(exposure && { exposure }), cut, bruised, bleeding: bleed > 0, bandaged, recovering: wait > 0, restSeconds: seconds() }),
    record: () => hp === 100 && !effects.active ? null : { health: hp, ...effects.snapshot(false), ...(exposure && { exposure }), cut, bruised, bleed, bandaged, wait },
  }
}
