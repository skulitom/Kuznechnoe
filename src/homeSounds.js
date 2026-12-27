import { dice, bandpass, even, impact, path, swell, tau, voice } from './synth.js'
import { back, flatRoom, halfWidth, inStairs, stairPoint } from './stairPlan.js'
import { flatDepth, flatStep } from './flatPlan.js'
import { inSlices } from './frameBudget.js'
import { doorSound } from './doorAudio.js'
import { fade } from './nearby.js'
import { powered } from './powerCut.js'
import { raining } from './conditions.js'

const homes = new Set(['apartments', 'dormitory', 'house', 'detached', 'bungalow'])
const reach = 30

// A long block can have its centre well out of earshot even if we are
// standing by a window. Space the sources along its walls instead.
function sources({ buildings, architecture }) {
  const rooms = [], doors = []
  for (const [id, ring, kind] of buildings) {
    if (!homes.has(kind)) continue
    for (const [i, entry] of architecture?.[id]?.entrances ?? [])
      if (entry === 'staircase' || entry === 'main' || entry === 'yes') doors.push(ring[i])
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i], [a, b] = ring[(i + 1) % ring.length]
      const count = Math.round(Math.hypot(a - x, b - z) / 7)
      for (let j = 0; j < count; j++) {
        const t = (j + .5) / count
        rooms.push([x + t * (a - x), z + t * (b - z)])
      }
    }
  }
  return { rooms, doors }
}

// Three doors around each inner landing. The right one on the second
// floor belongs to the walkable flat, so nobody else lives behind it.
function landing(s) {
  const step = s.stairStep
  if (!step || !inStairs(s.x, s.z) || flatRoom(s.x, s.z)) return
  const floor = 8 + 16 * Math.round((step - 8) / 16)
  if (Math.abs(step - floor) <= 2) return floor
}

export function homeWatch(data, random = Math.random) {
  const { rooms, doors } = sources(data)
  let previous, hour, due, floor
  return (time, s, onRoof = false) => {
    const night = s.timeOfDay === 'night', evening = s.timeOfDay === 'evening'
    const here = onRoof ? undefined : landing(s)
    if (previous == null || time < previous || time - previous > 2 || hour !== s.timeOfDay || here !== floor) {
      floor = here
      hour = s.timeOfDay
      due = time + (floor ? 2 + 3 * random() + (night ? 14 : 0) : (night ? 23 : 6) + 10 * random())
    }
    previous = time
    if (time < due) return
    if (floor) {
      const side = Math.floor(random() * (floor === flatStep ? 2 : 3)) - 1
      const site = stairPoint(side * halfWidth || -.704, side ? -flatDepth : -back)
      due = time + (night ? 60 : 14) * (1 + random())
      return { kind: random() < .5 ? 'steps' : 'murmur', floor, site, take: Math.floor(random() * 3), rate: .92 + .16 * random() }
    }
    due = time + 4
    if (s.weather === 'thunderstorm') return
    const pick = sites => {
      const near = sites.filter(([x, z]) => (x - s.x) ** 2 + (z - s.z) ** 2 < (reach - 5) ** 2)
      if (near.length) return near[Math.floor(random() * near.length)]
    }
    const door = random() < (evening ? .24 : .4) && pick(doors)
    const site = door || pick(rooms)
    if (!site) return
    due = time + (night ? 65 : evening ? 18 : 26) * (1 + random())
    const kind = door ? 'door' : powered(s) && random() < (evening ? .52 : .24) ? 'tv' : 'murmur'
    return { kind, site, take: Math.floor(random() * (door ? 2 : 3)), rate: .94 + .12 * random() }
  }
}

// Check again after the sound has been made. The walker may have turned,
// gone into a shop, or gone out of earshot altogether.
export function homeHeard({ kind, site: [x, z], rate, floor, yard }, s, outside = 1) {
  if (kind === 'tv' && !powered(s)) return
  const dx = x - s.x, dz = z - s.z, distance = Math.hypot(dx, dz)
  const door = kind === 'door', quiet = s.timeOfDay === 'night' ? .6 : 1
  if (yard) {
    const level = .097 * fade(distance, 15) * outside
    if (level < .001) return
    return { level, rate, room: 'open', echo: .08, dull: 6800 / (1 + .2 * distance),
      pan: .78 * (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / Math.max(1, distance) }
  }
  if (floor) {
    if (landing(s) !== floor) return
    const pan = .66 * (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / Math.max(.75, distance)
    return { level: .044 * quiet * fade(distance, 5), pan, rate, room: 'stairs', echo: .19, dull: 620 }
  }
  const level = (door ? .083 : .054) * fade(distance, reach) * quiet * outside * (raining(s.weather) ? .56 : 1)
  if (level < .001) return
  return {
    level, rate, room: 'open', echo: .14,
    pan: .74 * (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / Math.max(4, distance),
    dull: (door ? 2500 : 1150) / (1 + .025 * distance),
  }
}

const rate = 16000
// A few rounded, wordless syllables. Leave room for the other voice
// to answer, with a small lift to the question and a softer last syllable.
const vowels = [[460, 850], [310, 720], [640, 1160]]
function* murmur(wave, random, start, span, hertz, count, asking = false) {
  const pace = span / count
  let vowel = Math.floor(random() * vowels.length), at = start
  for (let i = 0; i < count; i++) {
    const last = i === count - 1
    const next = start + (i + 1 + (last ? 0 : .44 * (random() - .5))) * pace
    const length = next - at - (last ? 0 : .004 + .025 * random())
    const [low, high] = vowels[vowel], f = hertz * (.955 + .09 * random())
    const stress = (last ? .68 : .76) + .24 * random()
    const end = last ? (asking ? 1.1 : .91) : .98
    yield* voice(wave, rate, random, {
      at, length, count: 7, breath: .055, rough: .055,
      level: path([0, 0], [.27, stress], [.57, .9 * stress], [1, 0]),
      pitch: path([0, .94 * f], [.32 + .33 * random(), f * (1.01 + .06 * random())], [1, f * end]),
      formants: [[low, 180, 1], [high, 240, .34]],
      mouth: path([0, .62], [.47, 1], [1, .73]),
    })
    vowel = (vowel + (random() < .5 ? 1 : 2)) % vowels.length
    at = next
  }
}

export function homeSound(context, kind, take) {
  if (kind === 'door') return doorSound(context, take ? 'steel' : 'flat', 'shut')
  return inSlices(function* () {
    const random = dice(37003 + 104729 * take)
    const buffer = context.createBuffer(1, rate * 3, rate), wave = buffer.getChannelData(0)
    if (kind === 'steps') {
      // A short crossing on floorboards, closest to the door in the middle.
      let at = .05
      for (const level of [.31, .69, 1, .67, .34]) {
        yield
        impact(wave, rate, random, { at, level, balance: [-16, -6, -4, -11, -18, -28, -36, -46], decay: 19 })
        impact(wave, rate, random, { at: at + .1, level: .32 * level, balance: [-28, -14, -9, -7, -11, -18, -25, -39], decay: 36 })
        at += .46 + .13 * random()
      }
    } else if (kind === 'tv') {
      // A fast commentator on a small, tinny speaker. The crowd swells
      // behind the voice and the set hums at twice the mains frequency.
      const pitch = 208 + 27 * random()
      yield* murmur(wave, random, .12, 1.14, pitch, 7, true)
      yield* murmur(wave, random, 1.4, 1.36, pitch, 8)
      const speaker = bandpass(890, 1.3, rate), crowd = bandpass(650, 1.1, rate)
      const envelope = swell(.11, .24)
      for (let i = 0; i < wave.length; i++) {
        if (i % 4096 === 0) yield
        const p = i / wave.length
        wave[i] = envelope(p) * (speaker(wave[i]) + .028 * Math.sin(tau * 100 * i / rate) +
          (.13 + .32 * p) * crowd(2 * random() - 1))
      }
    } else {
      const low = 182 + 14 * random(), high = 264 + 22 * random()
      yield* murmur(wave, random, .04, .96, low, take === 1 ? 5 : 4, true)
      yield* murmur(wave, random, 1.16, 1.04, high, take === 2 ? 4 : 5)
      yield* murmur(wave, random, 2.36, .56, low, take === 0 ? 3 : 2)
    }
    yield
    even(wave, rate, .17, .83)
    return buffer
  }())
}
