import { hourOf } from './summerNight.js'

export const moon = [.57, .52, .82]

// The story still changes period, opens shops and runs events at the
// same times. Only the light between those hours follows the minute hand.
function sample(from, to = from, blend = 0) {
  const weight = name => (from === name ? 1 - blend : 0) + (to === name ? blend : 0)
  const white = weight('whiteNight')
  return { from, to, blend, day: weight('daytime'), night: weight('night') + white, white }
}

const still = Object.fromEntries(['morning', 'daytime', 'evening', 'night', 'whiteNight'].map(name => [name, sample(name)]))
function between(from, to, minute, start, end) {
  if (minute <= start) return still[from]
  if (minute >= end) return still[to]
  const t = (minute - start) / (end - start)
  return sample(from, to, t * t * (3 - 2 * t))
}

// All materials painted in one frame use the same sample. Midday
// and sunset each have a short interval of steady light.
let lastMinute, lastSummer, light
export function daylightAt(state) {
  const minute = state.watch && (state.skyMinutes ?? state.watch.minutes)
  if (!Number.isFinite(minute)) return still[hourOf(state)] ?? still.daytime
  const summer = state.season === 1
  if (minute !== lastMinute || summer !== lastSummer) {
    lastMinute = minute
    lastSummer = summer
    light = minute <= 11 * 60 ? between('morning', 'daytime', minute, 6 * 60, 11 * 60)
      : minute <= 17 * 60 ? between('daytime', 'evening', minute, 13 * 60, 17 * 60)
      : between('evening', summer ? 'whiteNight' : 'night', minute, 18 * 60 + 15, 21 * 60)
  }
  return light
}

// The wire and saves only carry whole ticks. Follow the last pair of
// readings between packets, without predicting a hand past a paused host.
// A deliberate turn of the dial crosses the intervening skies briefly.
export function skyClock() {
  const dialTurn = 3, packet = 1
  let day, wasGuest, last, start, elapsed = 0, duration = 0
  return (state, dt, guest, still) => {
    const { minutes, day: today } = state.watch
    if (today !== day || wasGuest !== guest || still || !Number.isFinite(last)) {
      duration = 0
    } else if (Math.abs(minutes - last) > 6) {
      start = state.skyMinutes
      duration = dialTurn
      elapsed = 0
    } else if (guest && minutes !== last && duration !== dialTurn) {
      start = state.skyMinutes
      duration = packet
      elapsed = 0
    }
    elapsed += dt
    if (elapsed >= duration) duration = 0
    state.skyShift = duration === dialTurn
    if (duration) {
      const t = elapsed / duration
      const weight = state.skyShift ? t * t * (3 - 2 * t) : t
      state.skyMinutes = start + (minutes - start) * weight
    } else state.skyMinutes = minutes
    last = minutes
    day = today
    wasGuest = guest
  }
}

export function lightLevel(state, levels) {
  const { from, to, blend } = daylightAt(state)
  const a = levels[from] ?? levels.night, b = levels[to] ?? levels.night
  return a + (b - a) * blend
}
