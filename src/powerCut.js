import { whiteNight } from './summerNight.js'

// In a thunderstorm the power sometimes fails across the whole town. Street lamps, windows and
// shops go dark together, and whatever hums falls silent. Remembered: it stayed out for a few hours
// and candles were lit. On a walk it is six to ten minutes, and it is back as soon as the storm is over.
// The longest cut, in seconds. Friends believe no longer one.
export const longestCut = 600
// 1 when there is power, 0 without, and in between while the lamps dip or come back.
export const mains = s => s.mains ?? 1
export const powered = s => mains(s) > 0.5

// What comes in through the windows of a shop once its lamps are out.
const sky = { morning: 0.3, daytime: 0.42, evening: 0.15, night: 0.035 }
export const unlit = s => whiteNight(s) ? 0.17 : sky[s.timeOfDay] ?? sky.daytime
export const roomLevel = s => unlit(s) + (1 - unlit(s)) * mains(s)

const { ceil, floor, max, min } = Math
const slope = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
// A moment after the flash the lamps dip, come back once, and go out.
export function failing(age, reduced) {
  if (reduced) return 1 - slope(0.35, 1.5, age)
  return age < 0.7 ? 1 - 0.7 * slope(0.35, 0.47, age) + 0.6 * slope(0.55, 0.7, age) : 0.9 * (1 - slope(1.25, 1.6, age))
}

// How many of the candles in the windows of the town are burning, from 0 to 1. People find theirs
// one after another.
export const candlesLit = s => mains(s) > 0.5 ? 0 : s.candles ?? 0

// The host counts the strikes and tells everybody when the power goes and when it is back.
export function powerCut({ state, reduced, send, random = Math.random }) {
  let strikes = null, left = 0, age = 0, own = false
  function begin(seconds, passed = 0) {
    left = seconds
    age = passed
  }
  function end() {
    if (own) send(0, 0)
    left = 0
    own = false
  }
  return {
    // Called by whoever decides about the lightning, for every strike.
    struck() {
      if (left > 0) return
      strikes ??= 3 + floor(3 * random())
      if (--strikes > 0) return
      strikes = 8 + floor(6 * random())
      begin(longestCut - 240 + floor(241 * random()))
      own = true
      send(left, 0)
    },
    // What the host said. If the host leaves meanwhile, the power still comes back by itself.
    receive(seconds, passed) {
      own = false
      if (seconds) begin(seconds + 5, passed)
      else left = 0
    },
    step(dt) {
      const before = mains(state), burning = state.candles
      if (state.weather !== 'thunderstorm') {
        end()
        strikes = null
      } else if (left > 0) {
        age += dt
        left -= dt
        if (left <= 0) end()
      }
      state.mains = left > 0 ? failing(age, reduced) : min(state.routine?.mains ?? 1, before + dt / 0.6)
      state.candles = left > 0 ? floor(40 * slope(18, 170, age)) / 40 : 0
      return state.mains !== before || state.candles !== burning
    },
    // For a friend who joins in the dark: seconds to go, and since when.
    get now() { return left > 0 ? [ceil(left), min(999, floor(age))] : null },
  }
}
