import { line, musicRate, plucked, sung } from './tapeMusic.js'
import { bandpass, tau } from './synth.js'

// The six tunes that are on no cassette of the house. All of them were written for this walk, and
// are played note by note the first time that one is put on, so the page only fetches this then.
const { sin, exp, min, round, PI } = Math
const rate = musicRate
const empty = seconds => new Float32Array(round(seconds * rate))
// A blow or a knock, painted sample by sample. It rings on into the beginning.
function hit(wave, at, long, level, paint) {
  const first = round(at * rate), count = round(long * rate)
  for (let i = 0; i < count; i++) wave[(first + i) % wave.length] += level * paint(i / rate) * min(1, (count - i) / 200)
}
// A bed of noise from short grains that overlap, so that it has no seam either.
function* bed(wave, random, { level, hertz, q, long = 0.5, shape = () => 1 }) {
  const count = round(wave.length / rate / long * 2), size = round(long * rate)
  for (let k = 0; k < count; k++) {
    // The purr shapes every sample. Pause even inside the longest grains.
    yield
    const first = round(k * wave.length / count), tone = bandpass(hertz, q, rate)
    for (let i = -600; i < size; i++) {
      if (i > 0 && i % 8192 === 0) yield
      const v = tone(random() * 2 - 1)
      if (i >= 0) wave[(first + i) % wave.length] += level * v * sin(PI * i / size) * shape((first + i) / rate)
    }
  }
}
const bass = [1, 0.5, 0.2, 0.08]
// An electric piano, a felted one, a comb of steel teeth, and the square waves of a television game.
const tines = [1, 0.22, 0.05, 0.16, 0, 0.03], felt = [1, 0.42, 0.2, 0.1, 0.05, 0.025], comb = [1, 0.04, 0.1, 0, 0, 0.16], square = [1, 0, 0.33, 0, 0.2, 0, 0.14, 0, 0.11, 0, 0.09], saw = [1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.14, 0.12]

export const hidden = {
  // Five to the bar, as the old songs are, on a few strings that ring into each other.
  * kantele(random) {
    const beat = 0.31, a = '62:1 65:1 64:1 62:1 60:1|62:1 64:1 65:1 67:2|69:1 67:1 65:1 64:1 65:1|62:2 64:1 62:2', b = '69:1 70:1 69:1 67:1 65:1|67:1 69:1 67:1 65:2|65:1 67:1 65:1 64:1 62:1|64:1 60:1 64:1 62:2'
    const c = '74:2 72:1 70:1 69:1|70:1 69:1 67:1 69:2|67:1 65:1 64:1 65:1 67:1|69:2 67:1 69:2'
    const tune = line([a, a, b, b, c, a, c, b].join('|')), wave = empty(tune.length * 5 * beat)
    const under = [[50, 57], [48, 55], [46, 53], [50, 57]]
    for (const [bar, notes] of tune.entries()) {
      const start = bar * 5 * beat, [low, high] = under[bar % 4], loose = () => 0.014 * random()
      yield
      plucked(wave, random, start, low, 0.5, { dull: 0.42, last: 3, fall: 0.998 })
      yield
      plucked(wave, random, start + 3 * beat + loose(), high, 0.34, { dull: 0.42, last: 2.6, fall: 0.998 })
      let u = 0
      for (const [n, long] of notes) {
        yield
        plucked(wave, random, start + u * beat + loose(), n + 12, 0.8 * (u ? 0.9 : 1.1) * (0.9 + 0.2 * random()), { dull: 0.24, last: 2.3, fall: 0.9988 })
        // Later on another string answers between the beats.
        if (bar >= 16 && long < 2) {
          yield
          plucked(wave, random, start + (u + 0.5) * beat + loose(), [62, 65, 69, 65, 62][u], 0.3, { dull: 0.36, last: 1.5, fall: 0.998 })
        }
        u += long
      }
    }
    return wave
  },
  // Soft keys over the joints of the rails.
  * train(random) {
    const beat = 0.6, sets = { F: [41, 57, 60, 64, 67], E: [40, 55, 59, 62, 67], D: [38, 57, 60, 65, 69], C: [36, 55, 59, 64, 67], G: [43, 57, 59, 65, 69], A: [45, 55, 60, 64, 67] }
    const names = 'F E D C F E D G F E D C D G C A F E A D'.split(' ')
    const tune = line('0:1 72:1 76:1 79:1|78:1 76:3|0:1 74:1 77:1 76:1|74:1 72:3|0:1 72:1 77:1 81:1|79:2 76:2|77:1 76:1 74:2|71:3 0:1|81:1 79:1 76:1 72:1|74:1 76:3|77:1 76:1 74:1 69:1|72:3 0:1|74:1 77:1 81:1 84:1|83:2 79:2|79:1 76:1 72:2|76:3 0:1|77:1 76:1 72:1 69:1|71:1 74:3|72:1 71:1 69:1 64:1|65:3 0:1')
    const wave = empty(names.length * 4 * beat)
    yield* bed(wave, random, { level: 0.05, hertz: 260, q: 0.5, long: 0.8, shape: t => 1 + 0.3 * sin(tau * t / 2.4) })
    for (const [bar, name] of names.entries()) {
      const [low, ...chord] = sets[name], start = bar * 4 * beat
      for (const half of [0, 1]) {
        yield
        // Ta-dam, ta-dam.
        for (const [at, level] of [[0, 0.42], [0.13, 0.3]]) {
          const knock = bandpass(420, 0.9, rate)
          hit(wave, start + 2 * half * beat + at, 0.16, level, t => (sin(tau * 78 * t) + 0.9 * knock(random() * 2 - 1)) * exp(-34 * t))
        }
        sung(wave, start + 2 * half * beat, beat * 1.7, half ? low + 7 : low, 0.26, bass, { rise: 0.02, end: 0.1, fall: 0.8 })
      }
      for (const [at, level] of [[0, 1], [1.5, 0.7], [3, 0.55]]) for (const [i, n] of chord.entries()) {
        if (i === 2) yield
        sung(wave, start + at * beat + 0.012 * i, beat * 1.2, n, 0.075 * level, tines, { rise: 0.006, end: 0.3, fall: 2 })
      }
      let u = 0
      for (const [n, long] of tune[bar]) {
        yield
        if (n) sung(wave, start + u * beat + 0.01 * random(), long * beat * 0.95, n, 0.16, tines, { rise: 0.01, end: 0.25, fall: 1.3, sway: long > 1 ? 0.003 : 0 })
        u += long
      }
    }
    return wave
  },
  // A little box with a crank, and somebody asleep beside it.
  * cat(random) {
    const beat = 0.43, a = '88:2 84:1|83:1 84:1 86:1|84:2 79:1|81:3|81:1 83:1 84:1|86:2 83:1|84:1 83:1 81:1|79:3', b = '91:2 88:1|89:1 88:1 86:1|88:2 84:1|86:3|84:1 86:1 88:1|89:2 86:1|83:1 86:1 83:1|84:3'
    const tune = line([a, b, a, b, a].join('|')), under = [[60, 67, 72], [55, 62, 67], [57, 64, 69], [53, 60, 65], [53, 60, 65], [55, 62, 67], [57, 64, 69], [60, 64, 67]], wave = empty(tune.length * 3 * beat)
    // Breathing in and out, both of them purred.
    const breath = wave.length / rate / 18
    yield* bed(wave, random, { level: 0.5, hertz: 105, q: 0.8, long: 0.35, shape: t => (0.35 + 0.65 * sin(PI * (t / breath % 1)) ** 2) * (0.5 + 0.5 * sin(tau * round(25.5 * wave.length / rate) * t * rate / wave.length)) ** 2 })
    for (const [bar, notes] of tune.entries()) {
      const start = bar * 3 * beat
      for (const [i, n] of under[bar % 8].entries()) {
        yield
        sung(wave, start + i * beat + 0.02 * random(), 1.1, n + 12, 0.09, comb, { rise: 0.003, end: 0.5, fall: 3.4 })
      }
      let u = 0
      for (const [n, long] of notes) {
        yield
        sung(wave, start + u * beat + 0.012 * random(), 1.3, n, 0.2, comb, { rise: 0.002, end: 0.6, fall: 3 })
        u += long
      }
    }
    return wave
  },
  // Machines that keep perfect time, far from home.
  * moon(random) {
    const beat = 0.5, sets = { Am: [33, 57, 60, 64], F: [29, 53, 57, 60], C: [36, 55, 60, 64], G: [31, 55, 59, 62], Dm: [38, 57, 62, 65], E: [28, 56, 59, 64] }
    const names = 'Am Am F F C C G G Am Am F F Dm Dm E E Am F C G Am F E E'.split(' '), wave = empty(names.length * 4 * beat)
    const tune = line('0:8|0:8|0:8|0:8|76:6 74:1 72:1|79:8|74:6 72:1 71:1|67:8|69:4 72:2 76:2|81:6 79:2|77:4 76:2 72:2|69:8|74:4 77:4|81:4 77:2 74:2|76:8|68:8|76:4 81:4|84:4 81:4|79:4 76:4|74:6 71:2|72:4 69:4|77:4 72:4|71:8|64:8')
    const mild = saw.map((v, i) => v * [1, 0.8, 0.55, 0.35, 0.2, 0.12, 0.06, 0.03][i])
    for (const [bar, name] of names.entries()) {
      const [low, ...chord] = sets[name], start = bar * 4 * beat, wander = [0, 1, 2, 1, 0, 2, 1, 2]
      for (const n of chord) {
        yield
        sung(wave, start, 4 * beat - 0.1, n, 0.028, mild, { reeds: [0.996, 1.004], rise: 0.5, end: 0.5 })
      }
      for (let i = 0; i < 16; i++) {
        yield
        const at = start + i * beat / 4
        sung(wave, at, 0.07, chord[wander[i % 8]] + (i % 4 === 3 ? 24 : 12), 0.06 + 0.02 * sin(tau * (bar * 16 + i) / 64), mild, { rise: 0.004, end: 0.08, fall: 9 })
        if (i % 2 === 0) sung(wave, at, 0.13, low + (i % 8 === 6 ? 24 : 12), 0.24, mild, { rise: 0.005, end: 0.04, fall: 5 })
      }
      if (bar >= 4) for (let i = 0; i < 4; i++) {
        yield
        hit(wave, start + i * beat, 0.16, 0.42, t => sin(tau * (45 * t + 2.6 * (1 - exp(-30 * t)))) * exp(-19 * t))
        yield
        const tick = bandpass(4600, 0.9, rate)
        hit(wave, start + (i + 0.5) * beat, 0.05, 0.16, t => tick(random() * 2 - 1) * exp(-70 * t))
      }
      let u = 0
      for (const [n, long] of tune[bar]) {
        yield
        if (n) sung(wave, start + u * beat / 2, long * beat / 2 * 0.96, n, 0.12, [1, 0.3, 0.12, 0.05], { rise: 0.06, end: 0.2, sway: 0.006, reeds: [1, 1.003] })
        u += long
      }
    }
    return wave
  },
  // Three voices and some noise, which was all there was.
  * eight(random) {
    const beat = 0.39, sets = { C: [48, 60, 64, 67], G: [43, 59, 62, 67], Am: [45, 57, 60, 64], F: [41, 57, 60, 65], Dm: [50, 57, 62, 65], E: [40, 56, 59, 64] }
    const first = 'C G Am F C G F G', second = 'Am F C G Dm Am F G', names = [first, first, second, first].join(' ').split(' '), wave = empty(names.length * 4 * beat)
    const a = '76:1 79:1 84:2 83:1 79:3|74:1 79:1 83:2 81:1 79:3|72:1 76:1 81:2 79:1 76:1 72:2|69:1 72:1 77:2 76:1 74:1 72:2|76:1 79:1 84:2 86:1 88:3|86:1 83:1 79:2 81:1 83:3|84:1 81:1 77:2 81:1 84:3|83:2 79:2 74:2 0:2'
    const b = '81:3 79:1 76:2 72:2|77:3 76:1 72:4|79:3 76:1 72:2 67:2|74:3 71:1 67:4|74:2 77:2 81:2 77:2|76:2 72:2 69:4|77:1 0:1 77:1 0:1 81:2 77:2|79:1 0:1 79:1 0:1 83:4'
    const tune = line([a, a, b, a].join('|'))
    for (const [bar, name] of names.entries()) {
      const [low, ...chord] = sets[name], start = bar * 4 * beat
      for (let i = 0; i < 8; i++) {
        yield
        const at = start + i * beat / 2
        sung(wave, at, beat * 0.4, low - (i % 2 ? 0 : 12) + 12, 0.22, [1, 0, 0.11, 0, 0.04], { rise: 0.002, end: 0.01 })
        // A chord as one voice can play it.
        for (let k = 0; k < 4; k++) sung(wave, at + k * beat / 8, beat / 8 - 0.004, chord[k % 3], 0.045, square, { rise: 0.001, end: 0.003 })
        const noise = i % 4 === 2, crisp = bandpass(noise ? 2400 : 5000, 0.5, rate)
        hit(wave, at, noise ? 0.09 : 0.03, noise ? 0.3 : 0.1, t => crisp(random() * 2 - 1) * exp(-(noise ? 34 : 90) * t))
      }
      let u = 0
      for (const [n, long] of tune[bar]) {
        yield
        if (n) {
          sung(wave, start + u * beat / 2, long * beat / 2 * 0.86, n, 0.125, square, { rise: 0.002, end: 0.012, sway: long > 2 ? 0.006 : 0 })
          // Its own echo.
          sung(wave, start + (u + 0.75) * beat / 2, long * beat / 2 * 0.6, n, 0.03, square, { rise: 0.002, end: 0.02 })
        }
        u += long
      }
    }
    return wave
  },
  // A felted piano in a room under the roof.
  * rain(random) {
    const beat = 0.74, sets = { Dm: [38, 53, 57, 60], Bb: [34, 53, 58, 62], F: [41, 53, 57, 60], C: [36, 52, 55, 60], Gm: [43, 55, 58, 62], A: [33, 52, 55, 61] }
    const names = 'Dm Bb F C Dm Bb Gm A Bb C Dm F Gm Bb A Dm'.split(' '), wave = empty(names.length * 4 * beat)
    const tune = line('0:1 77:1 76:1 74:1|74:3 72:1|69:4|0:1 67:1 72:1 76:1|77:2 81:2|79:1 77:1 74:2|70:2 74:2|73:3 0:1|74:1 77:1 82:2|81:1 79:1 76:2|77:3 76:1|72:4|70:1 74:1 79:2|77:2 74:2|76:2 73:2|74:4')
    yield* bed(wave, random, { level: 0.075, hertz: 2600, q: 0.35, long: 0.7 })
    // Drops on the tin of the window sill.
    for (let i = 0; i < 150; i++) {
      if (i % 5 === 0) yield
      const hertz = 1300 + 2300 * random(), quick = 70 + 80 * random()
      hit(wave, random() * wave.length / rate, 0.06, 0.05 * random() ** 1.5 + 0.008, t => sin(tau * hertz * t * (1 - 0.8 * t)) * exp(-quick * t) * min(1, t * 900))
    }
    for (const [bar, name] of names.entries()) {
      const [low, ...chord] = sets[name], start = bar * 4 * beat, slow = () => 0.03 * random()
      yield
      sung(wave, start + slow(), 3 * beat, low, 0.3, felt, { rise: 0.012, end: 0.6, fall: 0.8 })
      for (const [i, k] of [0, 1, 2, 1, 2, 1].entries()) {
        yield
        sung(wave, start + (i + 1.5) * beat / 2 + slow(), beat * 1.1, chord[k], 0.1, felt, { rise: 0.012, end: 0.5, fall: 1.7 })
      }
      let u = 0
      for (const [n, long] of tune[bar]) {
        yield
        if (n) sung(wave, start + u * beat + slow(), long * beat, n, 0.2, felt, { rise: 0.01, end: 0.6, fall: 1.1 })
        u += long
      }
    }
    return wave
  },
}
