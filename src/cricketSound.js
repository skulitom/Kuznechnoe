// One chirp of a cricket or one rasp of a bush-cricket, drawn sample by sample. A cricket
// draws one wing over the other: a few pure pulses near 4.5 kHz. A bush-cricket's rasp has no
// pitch at all, only the ticking of the teeth on its wing.
import { cricketReach } from './crickets.js'
import { dice, draw, finish, grains, puff, tau } from './synth.js'
import { fade } from './nearby.js'

const rate = 32000
export const cricketTakes = 3
const seconds = { cricket: .15, hopper: .95 }
export function cricketWave(kind, take) {
  const wave = new Float32Array(Math.round(seconds[kind] * rate)), random = dice(71001 + 7919 * take + (kind === 'hopper' ? 104729 : 0))
  for (let i = 0; i < 8; i++) random()
  if (kind === 'cricket') {
    const pulses = take ? 4 : 3
    for (let n = 0; n < pulses; n++) {
      const first = Math.round((.004 + .029 * n) * rate), size = Math.round((.0165 + .004 * random()) * rate), high = 4560 + 90 * random(), loud = Math.min(1, .5 + .22 * n) * (.92 + .16 * random())
      let phase = random() * tau, grit = 0
      for (let i = 0; i < size; i++) {
        const p = i / size
        // The wing slows down as it closes, and every tooth gives it a small push.
        phase += tau * (high - 330 * p) / rate
        grit += .2 * (random() - .5 - grit)
        const v = Math.sin(phase) + .07 * Math.sin(2 * phase + 1) + .025 * Math.sin(3 * phase)
        wave[first + i] += loud * Math.sin(Math.PI * p ** .72) ** 1.3 * (1 + .5 * grit) * v
      }
    }
  } else {
    const strokes = 9 + 2 * take
    for (let n = 0; n < strokes; n++) {
      const at = .004 + (.8 / strokes) * (n + .16 * random()), loud = Math.min(1, .3 + .16 * n) * (n > strokes - 3 ? .75 : 1)
      grains(wave, rate, random, { at, length: .036, count: 24, low: 5200, high: 10500, level: .5 * loud, decay: 1500 })
      puff(wave, rate, random, { at, attack: .012, decay: 70, length: .05, hertz: 7600, q: .9, level: .16 * loud, rough: .8 })
    }
  }
  return finish(wave, rate, .8, .001, .006)
}
export const cricketSound = (context, kind, take) => draw(context, seconds[kind], rate, wave => wave.set(cricketWave(kind, take)))

// Quiet. At night a cricket is still heard some way off, for the rest is quieter.
export const cricketLevel = { cricket: .05, hopper: .06 }
export function cricketHeard({ kind, x, z }, s) {
  const dx = x - s.x, dz = z - s.z, distance = Math.hypot(dx, dz)
  if (distance >= cricketReach) return
  return {
    level: cricketLevel[kind] * 3.6 / (3.6 + distance) * fade(distance, cricketReach) ** .6 * (s.timeOfDay === 'daytime' && kind === 'cricket' ? .7 : 1),
    pan: distance < .4 ? 0 : .8 * (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / Math.max(1.4, distance),
    dull: 5200 + 14000 * Math.exp(-distance / 16),
  }
}
