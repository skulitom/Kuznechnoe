import { blooms } from './burstPlan.js'

const { sin, exp, min, max, PI, floor } = Math
const rate = 24000

// The bursts of the rare fireworks. All of them are softer than an ordinary one: a boom
// with less of a crack, and then whatever the stars do on their way down.
const seconds = [0, 5.6, 3.3, 3.6, 2.9, 4.6]
export function rareBurst(context, kind) {
  const buffer = context.createBuffer(1, floor(rate * seconds[kind]), rate), wave = buffer.getChannelData(0)
  let seed = 4111 * kind + 713
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // A thump that sinks in pitch, with a breath of air round it.
  function boom(at, loud, pitch, long) {
    let phase = 0, low = 0
    for (let i = floor(at * rate), n = 0; i < wave.length; i++, n++) {
      const t = n / rate, fall = exp(-t / long)
      if (fall < .002) break
      phase += 2 * PI * pitch * (1 + 1.3 * exp(-17 * t)) / rate
      low += .075 * (2 * random() - 1 - low)
      wave[i] += loud * min(1, t * 420) * (.42 * sin(phase) * exp(-1.9 * t / long) + low * fall)
    }
  }
  // Many tiny sparks, each a few thousandths of a second long. `f` shapes how thick they
  // come between two moments.
  function sparks(from, to, count, loud, f, dull) {
    for (let n = 0; n < count; n++) {
      const u = random()
      if (random() > f(u)) continue
      const start = floor((from + (to - from) * u) * rate), strong = loud * (.25 + .75 * random() ** 2), fade = exp(-1 / (rate * (.0012 + .0035 * random())))
      let low = 0, now = strong
      for (let i = start; i < wave.length && now > .0008; i++) {
        low += dull * (2 * random() - 1 - low)
        wave[i] += low * now
        now *= fade
      }
    }
  }
  if (kind === 1) {
    boom(0, .82, 52, .34)
    // The long branches hiss as they fall.
    let low = 0, soft = 0, sway = 0
    for (let i = 0; i < wave.length; i++) {
      const t = i / rate, noise = 2 * random() - 1
      low += .38 * (noise - low)
      soft += .09 * (noise - soft)
      if (i % 1200 === 0) sway += .5 * (random() - sway)
      wave[i] += .1 * (low - soft) * min(1, t * 1.6) * max(0, 1 - t / seconds[1]) ** 1.5 * (.55 + .8 * sway)
    }
    sparks(.8, 5.2, 320, .08, u => 1 - u, .5)
  } else if (kind === 2) {
    boom(0, .78, 60, .24)
    sparks(1.35, 3.1, 620, .34, u => sin(PI * u) ** 1.2, .55)
  } else if (kind === 3) {
    boom(0, .88, 41, .62)
    boom(.34, .3, 37, .8)
    boom(.8, .15, 35, .9)
  } else if (kind === 4) {
    boom(0, .5, 62, .22)
    blooms.forEach((at, i) => boom(at, .44 - .03 * i, 74 + 7 * (i % 3), .2))
  } else {
    boom(0, .55, 64, .24)
    sparks(.35, 4.3, 520, .1, u => (1 - u) ** .7, .85)
  }
  for (let i = wave.length - 2400, n = 0; i < wave.length; i++, n++) wave[i] *= 1 - n / 2400
  return buffer
}
