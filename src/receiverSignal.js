import { Color } from 'three'
import { story } from './gameMode.js'
import { printerRate, printerSpectrum } from './printerSignal.js'

// One pass over the glass, at the same speed as the paper feed.
const shades = printerSpectrum.map(hex => new Color(hex))
const sweep = shades.slice(0, -1).flatMap((from, i) =>
  Array.from({ length: 8 }, (_, j) => from.clone().lerp(shades[i + 1], j / 8)))
const ink = sweep.map(color => '#' + color.getHexString())
export const signalColor = turn => sweep[Math.floor(turn * sweep.length) % sweep.length]
export const signalAngle = step => -2 * Math.PI * step / sweep.length

// Near the telephone the carrier alone can peg the meter. During a
// transmission give the pauses as much room as the pips, even on mute.
export function signalLevel(deck) {
  const a = deck.air
  return !a ? 0 : deck.answering ? a.line || 0 : Math.max(a.line || 0, a.call || 0, a.stone || 0, a.bin || 0)
}

// Line identity survives the gaps between pips. The normal range readings
// can be strong even in complete silence, so they never trigger a sweep.
export function receiverSignal(reduced) {
  let message, age
  return (deck, line, dt) => {
    const before = deck.shimmer
    if (!deck.air || !line || !story()) message = null
    else if (line === message) age += dt
    else if (deck.air.line) {
      message = line
      age = 0
    }
    deck.shimmer = message && deck.air.line && age < 3 / printerRate
      ? reduced ? 0 : Math.floor(age * printerRate / 3 * sweep.length) : undefined
    return before !== deck.shimmer
  }
}

export function receiverMeter(meter) {
  let lastBars = -1, lastStep
  return s => {
    const air = s.mode === 'walk' && s.deck?.receiver && s.deck.air
    const bars = air ? Math.ceil(4 * Math.sqrt(signalLevel(s.deck))) : -1
    const step = air?.line ? s.deck.shimmer : undefined
    if (bars === lastBars && step === lastStep) return
    lastBars = bars
    lastStep = step
    meter.hidden = bars < 0
    for (let n = 0; n < meter.children.length; n++) {
      const bar = meter.children[n]
      bar.classList.toggle('lit', n < bars)
      bar.style.backgroundColor = step === undefined || n >= bars ? '' : ink[(step + n * 8) % ink.length]
    }
  }
}
