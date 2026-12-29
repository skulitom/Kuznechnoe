import { flatStep } from './flatPlan.js'
import { toolOf } from './fitPlan.js'
import { flatRoom } from './stairPlan.js'
import { deckId, deskTop, home, side } from './tapePlan.js'
import { bandpass, dice, tau } from './synth.js'

// Short pieces for the cassettes, written for this walk and played note by note: a guitar, an
// accordion, and the sort of band that played for dancing. Those of the hidden cassettes are in
// tapeTunes.js. Each one goes round without a seam. All of it comes through one small loudspeaker,
// and a tape that does not run quite evenly.
export const musicRate = 24000
const { sin, exp, min, abs, hypot, round, floor } = Math
const pitch = n => 440 * 2 ** ((n - 69) / 12)

// Notes ring on past the end, into the beginning.
export function plucked(wave, random, at, n, level, { dull = 0.5, last = 2.4, fall = 0.9965 } = {}) {
  const rate = musicRate, period = rate / pitch(n) - dull, size = floor(period), part = period - size, line = new Float32Array(size + 1)
  let soft = 0
  for (let i = 0; i <= size; i++) line[i] = soft += (random() * 2 - 1 - soft) * 0.42
  const first = round(at * rate), count = round(last * rate), length = wave.length
  let a = 0, held = 0
  for (let i = 0; i < count; i++) {
    const b = (a + 1) % (size + 1), v = line[b] + part * (line[a] - line[b])
    // Averaging takes the edge off, a little more with every turn.
    const next = fall * ((1 - dull) * v + dull * held)
    held = v
    line[a] = next
    a = b
    wave[(first + i) % length] += level * v * min(1, i / 30, (count - i) / 900)
  }
}
// One turn of a steady tone, from the levels of its partials. High notes keep only the lower ones.
const turns = new Map(), size = 2048
function turnOf(partials, hertz) {
  const top = min(partials.length, floor(5200 / hertz)), key = top + ':' + partials
  if (!turns.has(key)) {
    const kept = partials.slice(0, top)
    turns.set(key, Float32Array.from({ length: size + 1 }, (_, i) => kept.reduce((sum, gain, k) => sum + gain * sin(tau * (k + 1) * i / size + 1.7 * k), 0)))
  }
  return turns.get(key)
}
// Steady notes. `reeds` sound together, each a little off the pitch.
export function sung(wave, at, long, n, level, partials, { rise = 0.03, end = 0.05, fall = 0, sway = 0, reeds = [1] } = {}) {
  const rate = musicRate, first = round(at * rate), count = round((long + end) * rate), hertz = pitch(n), length = wave.length, turn = turnOf(partials, hertz)
  const fade = exp(-fall / rate)
  for (const reed of reeds) {
    const step = size * hertz * reed / rate
    let u = 0, gain = level
    for (let i = 0; i < count; i++) {
      u += sway && i > 2400 ? step * (1 + sway * min(1, i / 12000) * sin(tau * 5.2 * i / rate)) : step
      if (u >= size) u -= size
      const k = floor(u), v = turn[k] + (u - k) * (turn[k + 1] - turn[k])
      wave[(first + i) % length] += gain * v * min(1, i / rate / rise, (count - i) / (end * rate))
      gain *= fade
    }
  }
}
const chords = { Am: [45, 57, 60, 64], Dm: [50, 57, 62, 65], G: [43, 55, 59, 62], C: [48, 55, 60, 64], F: [41, 57, 60, 65], E: [40, 56, 59, 64],
  Gm: [43, 58, 62, 67], Cm: [48, 60, 63, 67], D7: [50, 60, 66, 69], G7: [43, 59, 62, 65], Bb: [46, 58, 62, 65], F7: [41, 60, 63, 69], A: [45, 57, 61, 64] }
// Lines of [note, length], with 0 for a rest.
export const line = text => text.split('|').map(bar => bar.trim().split(/\s+/).map(v => v.split(':').map(Number)))

const pieces = {
  // Six to the bar, bass and three strings, with the tune on top.
  * guitar(random) {
    const beat = 0.272, names = 'Am Dm G C F Dm E Am Am Dm G C F Dm E Am F G C Am Dm Am E Am F G C Am Dm Am E E'.split(' ')
    const a = '72:3 76:3|77:2 76:1 74:3|74:3 79:3|76:4 74:1 72:1|72:3 77:3|74:2 72:1 69:3|71:3 68:3|69:6'
    const b = '81:3 77:3|79:2 77:1 74:3|76:3 79:3|76:4 72:2|74:2 76:1 77:3|76:3 72:3|71:2 72:1 74:2 71:1|69:6'
    const tune = line([a, a, b, b].join('|')), wave = new Float32Array(round(names.length * 6 * beat * musicRate))
    for (const [bar, name] of names.entries()) {
      const chord = chords[name], start = bar * 6 * beat, late = () => 0.012 * random(), soft = bar % 8 === 7 ? 0.8 : 1
      for (const [i, s] of [0, 1, 2, 3, 2, 1].entries()) {
        yield
        plucked(wave, random, start + i * beat + late(), chord[s], (s ? 0.34 : 0.62) * soft * (0.85 + 0.3 * random()), { dull: s ? 0.5 : 0.42, last: s ? 1.7 : 2.6 })
      }
      let u = 0
      for (const [n, long] of tune[bar]) {
        yield
        plucked(wave, random, start + u * beat + late(), n, 0.86 * soft, { dull: 0.36, last: min(2.4, long * beat + 0.7), fall: 0.998 })
        // The second time a third goes along underneath.
        if (bar >= 8 && bar < 16 || bar >= 24) plucked(wave, random, start + u * beat + 0.018, [77, 74, 81].includes(n) ? n - 3 : n - 4, 0.3, { dull: 0.5, last: 1.4 })
        u += long
      }
    }
    return wave
  },
  // Three to the bar: a low reed, then two short chords, under two reeds a hair apart.
  * waltz(random) {
    const beat = 0.392, a = 'Gm Gm Cm Cm D7 D7 Gm Gm Gm G7 Cm Cm D7 D7 Gm Gm', b = 'Bb Bb F7 F7 F7 F7 Bb Bb Gm Gm Cm Cm D7 D7 Gm Gm'
    const names = [a, b, a].join(' ').split(' ')
    const first = '74:1.5 75:.5 74:1|70:2 67:1|72:1.5 74:.5 75:1|79:2 77:1|74:1 72:1 69:1|72:2 70:1|70:1 67:1 62:1|67:3|74:1.5 75:.5 74:1|77:2 74:1|75:1 79:1 84:1|82:2 79:1|81:1 78:1 74:1|75:1 74:1 72:1|70:1 69:1 70:1|67:3'
    const second = '77:2 74:1|77:1 79:1 77:1|75:2 72:1|75:3|72:1 74:1 75:1|81:2 79:1|77:3|74:2 0:1|82:2 79:1|82:1 81:1 79:1|79:2 75:1|72:3|74:1 75:1 78:1|81:2 78:1|79:3|79:2 0:1'
    const tune = line([first, second, first].join('|')), wave = new Float32Array(round(names.length * 3 * beat * musicRate))
    const reed = [1, 0.62, 0.5, 0.28, 0.22, 0.12, 0.09, 0.05], low = [1, 0.6, 0.35, 0.2]
    for (const [bar, name] of names.entries()) {
      yield
      const [bass, ...chord] = chords[name], start = bar * 3 * beat
      sung(wave, start, beat * 0.72, bar % 2 && name !== 'D7' ? bass + 7 - (bass > 45 ? 12 : 0) : bass, 0.34, low, { rise: 0.02 })
      for (const i of [1, 2]) {
        yield
        for (const n of chord) sung(wave, start + i * beat, beat * 0.34, n, 0.075, reed, { rise: 0.014 })
      }
      let u = 0
      for (const [n, long] of tune[bar]) {
        yield
        if (n) sung(wave, start + u * beat + 0.01 * random(), long * beat * 0.93, n, 0.19, reed, { reeds: [0.9984, 1.0028], rise: 0.035, sway: long > 1.5 ? 0.0022 : 0 })
        if (n && bar >= 32) sung(wave, start + u * beat, long * beat * 0.9, n - (bar % 3 ? 4 : 3), 0.05, reed, { rise: 0.04 })
        u += long
      }
    }
    return wave
  },
  // Four to the bar, with a jumping bass, a drum machine and a tune on a small keyboard.
  * dance(random) {
    const beat = 60 / 114, names = 'Dm Dm Bb Bb C C Am A Gm C F Dm Gm A Dm Dm Gm C F Dm Gm A Dm Dm'.split(' ')
    const verse = '69:3 74:3 72:2|69:6 0:2|70:3 74:3 77:2|74:6 0:2|76:3 79:3 77:2|76:4 72:4|76:3 74:3 72:2|73:6 0:2'
    const chorus = '79:2 77:2 74:2 70:2|76:4 79:4|81:3 77:3 72:2|74:6 0:2|70:2 74:2 79:2 82:2|81:4 76:4|77:3 76:3 74:2|74:6 0:2'
    const tune = line([verse, chorus, chorus].join('|')), wave = new Float32Array(round(names.length * 4 * beat * musicRate)), rate = musicRate
    const drum = (at, long, level, paint) => { const first = round(at * rate), count = round(long * rate); for (let i = 0; i < count; i++) wave[(first + i) % wave.length] += level * paint(i / rate) * min(1, (count - i) / 200) }
    const synth = [1, 0.5, 0.34, 0.2, 0.12], keys = [1, 0.25, 0.3, 0, 0.13, 0, 0.05], deep = [1, 0.6, 0.4, 0.2, 0.12], bell = [1, 0.4]
    for (const [bar, name] of names.entries()) {
      const chord = chords[name], start = bar * 4 * beat, bass = chord[0] > 45 ? chord[0] - 12 : chord[0]
      for (let i = 0; i < 4; i++) {
        yield
        const at = start + i * beat
        drum(at, 0.2, 0.62, t => sin(tau * (47 * t + 3.4 * (1 - exp(-34 * t)))) * exp(-17 * t))
        const tick = bandpass(5200, 0.8, rate)
        drum(at + beat / 2, 0.07, 0.3, t => tick(random() * 2 - 1) * exp(-60 * t))
        // Drums, bass and runs need separate turns on a slow page.
        if (i % 2) {
          yield
          const clap = bandpass(1500, 0.8, rate)
          drum(at, 0.16, 0.62, t => clap(random() * 2 - 1) * exp(-26 * t))
        }
        yield
        for (const k of [0, 1]) sung(wave, at + k * beat / 2, beat * 0.36, bass + 12 * k, 0.24, deep, { rise: 0.005, fall: 5 })
        yield
        // A run of small high notes round the chord.
        for (let k = 0; k < 4; k++) sung(wave, at + k * beat / 4, 0.06, chord[1 + (k + i) % 3] + 12, 0.045, bell, { rise: 0.004, fall: 14 })
      }
      yield
      for (const n of chord.slice(1)) sung(wave, start, 4 * beat - 0.05, n, 0.022, synth, { reeds: [0.9965, 1.0035], rise: 0.12, end: 0.12 })
      let u = 0
      for (const [n, long] of tune[bar]) {
        yield
        if (n) sung(wave, start + u * beat / 2, long * beat / 2 * 0.88, n, 0.17, keys, { rise: 0.012, fall: 0.6, sway: long > 2 ? 0.004 : 0 })
        u += long
      }
    }
    return wave
  },
}
// How loud it is for somebody, and how much of the top is left. It is a small player turned low:
// good to sit by, faint from the kitchen, and out of hearing from the far end of a beach.
const through = { cactus: [1, 9000], hall: [0.55, 3200], nyusha: [0.42, 1900], living: [0.4, 1900], balcony: [0.42, 1900], foyer: [0.4, 2200] }
export const outOfHearing = 72
const flatFloor = home.y - deskTop, silent = { level: 0 }
export function deckHeard({ x, z, stairStep }, deck, room = () => null, y = deck.y) {
  // A second loudspeaker carries farther.
  const { loud = 1, wide = 1 } = toolOf(deckId, deck.fit) ?? {}
  // In the own hand it is right here, and in the bag it is behind a layer of cloth.
  if (deck.mine) return deck.bagged ? { level: 0.12 * loud, tone: 1500 } : { level: 0.23 * loud, tone: 9000 }
  const dx = (deck.x - x) / wide, dz = (deck.z - z) / wide
  if (abs(dx) > outOfHearing || abs(dz) > outOfHearing) return silent
  const cloth = deck.bagged ? 0.55 : 1, away = hypot(dx, dz, (deck.y - y - 0.6) / wide), here = stairStep === flatStep && flatRoom(x, z), there = abs(deck.y - flatFloor - 0.8) < 1.6 && flatRoom(deck.x, deck.z)
  if (here && there) {
    const [pass, tone] = here === there ? through.cactus : there === 'cactus' ? through[here] ?? [0.26, 1300] : [0.4, 1900]
    return { level: 0.26 * loud * cloth * pass / (1 + (away / 2.6) ** 2), tone: tone * cloth }
  }
  if (away > outOfHearing) return silent
  const fade = min(1, (outOfHearing - away) / 26), level = 0.3 * loud * cloth * fade * fade / (1 + (away / 6) ** 2)
  // Through a wall, or a window at the most.
  if (here || there) return { level: 0.14 * level, tone: 700 }
  if (room(x, z) !== room(deck.x, deck.z)) return { level: 0.3 * level, tone: 900 }
  return { level, tone: 9000 * cloth / (1 + away / 16) }
}
export const tunes = ['guitar', 'waltz', 'dance', 'kantele', 'train', 'cat', 'moon', 'eight', 'rain']

// The recorded second pieces, in seconds after trimming to fit the side.
export const recordings = {
  guitar: { file: 'embers', seconds: 47.776 },
  waltz: { file: 'tape-waltz', seconds: 43.552 },
  dance: { file: 'tape-dance', seconds: 49.473667 },
  kantele: { file: 'tape-kantele', seconds: 50.4 },
  train: { file: 'tape-train', seconds: 52 },
  cat: { file: 'tape-cat', seconds: 48.4 },
  moon: { file: 'tape-moon', seconds: 52 },
  eight: { file: 'tape-eight', seconds: 50.08 },
  rain: { file: 'tape-rain', seconds: 52.64 },
}

// Two pieces, three times through on one side. Count on the
// shared tape clock so a decoder's extra samples never shift a friend's next song.
export const pairDuration = side / 3
export function tapePosition(at, first, second, recording) {
  if (!second) return first ? { buffer: first, offset: at % first.duration } : {}
  // Friends may be listening to the recording before the opening piece
  // has been made locally. Its cut is known to the nearest sample.
  const place = at % pairDuration, cut = first?.duration ?? pairDuration - recording.seconds
  if (place >= cut) return { buffer: second, offset: place - cut }
  return { buffer: first, offset: place }
}

// A small loudspeaker in a plastic box has no depth and no sparkle. The filters run in before the
// start, so that the end still meets the beginning.
function* throughTape(wave, level) {
  const rate = musicRate, length = wave.length, out = new Float32Array(length), lead = 6000
  const once = hertz => 1 - exp(-tau * hertz / rate), low = once(170), high = once(4300)
  const body = bandpass(620, 0.6, rate)
  let sum = 0, floorLevel = 0, a = 0, b = 0
  // Whole turns of the capstan and of the reels go into the piece.
  const slow = round(0.55 * length / rate), quick = round(5.5 * length / rate)
  for (let i = -lead; i < length; i++) {
    if (i % 8192 === 0) yield
    const u = tau * i / length, from = i + rate * (0.0006 * sin(slow * u) + 0.000022 * sin(quick * u)), k = floor(from), part = from - k
    const v = wave[(k + length) % length] * (1 - part) + wave[(k + 1 + length) % length] * part
    floorLevel += (v - floorLevel) * low
    const thin = v - floorLevel
    a += (thin - a) * high
    b += (a - b) * high
    const w = b + 0.5 * body(thin)
    if (i >= 0) {
      // Measure the rounded samples here. A second pass would visit
      // more than a million samples before the next pause.
      out[i] = w
      sum += out[i] * out[i]
    }
  }
  const gain = level / Math.sqrt(sum / length)
  for (let i = 0; i < length; i++) {
    if (i % 16384 === 0) yield
    // The tape rounds off the loudest notes.
    out[i] = 0.7 * Math.tanh(out[i] * gain / 0.7)
  }
  return out
}
// `hidden` has the tunes that are only fetched once somebody has found their cassette.
export function* musicWave(tape, hidden) {
  const random = dice(5167 + 977 * tape)
  for (let i = 0; i < 8; i++) random()
  return yield* throughTape(yield* (pieces[tunes[tape]] ?? hidden[tunes[tape]])(random), 0.12)
}
