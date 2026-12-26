import { dice, bandpass, even, path, swell, tau, voice } from './synth.js'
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

export function homeWatch(data, random = Math.random) {
  const { rooms, doors } = sources(data)
  let previous, hour, due
  return (time, s) => {
    const night = s.timeOfDay === 'night', evening = s.timeOfDay === 'evening'
    if (previous == null || time < previous || time - previous > 2 || hour !== s.timeOfDay) {
      hour = s.timeOfDay
      due = time + (night ? 23 : 6) + 10 * random()
    }
    previous = time
    if (time < due) return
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
export function homeHeard({ kind, site: [x, z], rate }, s, outside = 1) {
  if (kind === 'tv' && !powered(s)) return
  const dx = x - s.x, dz = z - s.z, distance = Math.hypot(dx, dz)
  const door = kind === 'door', quiet = s.timeOfDay === 'night' ? .6 : 1
  const level = (door ? .083 : .054) * fade(distance, reach) * quiet * outside * (raining(s.weather) ? .56 : 1)
  if (level < .001) return
  return {
    level, rate, room: 'open', echo: .14,
    pan: .74 * (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / Math.max(4, distance),
    dull: (door ? 2500 : 1150) / (1 + .025 * distance),
  }
}

// Overlapping vowel sounds. There are no words. Each voice has a different
// register and cadence, and trails off towards the end of its breath.
const rate = 16000
function* murmur(wave, random, start, span, hertz, pace) {
  for (let at = start; at < start + span - .08;) {
    const length = Math.min(start + span - at, pace * (.66 + .8 * random()))
    const f = hertz * (1.1 - .2 * (at - start) / span + .21 * (random() - .5))
    const stress = .38 + .62 * random(), envelope = swell(.24, .43)
    yield* voice(wave, rate, random, {
      at, length, count: 8, breath: .085, rough: .13, level: p => stress * envelope(p),
      pitch: path([0, f * .94], [.34, f * (1 + random() * .13)], [1, f * .9]),
      formants: [[320 + 330 * random(), 170, 1], [980 + 680 * random(), 315, .48]],
      mouth: path([0, .73], [.36, 1], [1, .84]),
    })
    at += length * (.83 + .46 * random())
  }
}

export function homeSound(context, kind, take) {
  if (kind === 'door') return doorSound(context, take ? 'steel' : 'flat', 'shut')
  return inSlices(function* () {
    const random = dice(37003 + 104729 * take)
    const buffer = context.createBuffer(1, rate * 3, rate), wave = buffer.getChannelData(0)
    if (kind === 'tv') {
      // A fast commentator on a small, tinny speaker. The crowd swells
      // behind the voice and the set hums at twice the mains frequency.
      yield* murmur(wave, random, .12, 2.64, 147 + 38 * random(), .155)
      const speaker = bandpass(890, 1.3, rate), crowd = bandpass(650, 1.1, rate)
      const envelope = swell(.11, .24)
      for (let i = 0; i < wave.length; i++) {
        if (i % 4096 === 0) yield
        const p = i / wave.length
        wave[i] = envelope(p) * (speaker(wave[i]) + .028 * Math.sin(tau * 100 * i / rate) +
          (.13 + .32 * p) * crowd(2 * random() - 1))
      }
    } else {
      const low = 102 + 26 * random()
      yield* murmur(wave, random, .04, 1.48, low, .23)
      yield* murmur(wave, random, 1.06, 1.45, 176 + 42 * random(), .185)
      yield* murmur(wave, random, 2.31, .61, low, .24)
    }
    yield
    even(wave, rate, .17, .83)
    return buffer
  }())
}
