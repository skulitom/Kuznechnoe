// Optional release check. Decode what Pages will serve and measure headroom
// along the Walk route. Run with node tools/check_audio.mjs after npm run build.
import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { eastBeachWalk, beachReeds } from '../src/shoreAccess.js'
import { pondAxes } from '../src/pondFork.js'
import { natureMap, layers, snowSlots, snowSeconds, snowMaxGain, rainLoop } from '../src/ambience.js'
import { eastMap } from '../src/eastRidge.js'
import { skies } from '../src/conditions.js'

const town = eastMap(JSON.parse(readFileSync('dist/geo/town.json')))
const mix = natureMap(town)
const rate = 32000
const decibels = (value) => (20 * Math.log10(value)).toFixed(1)
function decode(name, channels) {
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', `dist/audio/${name}.mp3`, '-ac', String(channels), '-ar', String(rate), '-f', 'f32le', '-'],
    { maxBuffer: 24000000 },
  )
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4)
}

const snow = decode('snow', 1)
const slot = rate * snowSeconds
assert.equal(snow.length, snowSlots * slot)
let snowPeak = 0
for (let i = 0; i < snowSlots; i++) {
  const step = snow.subarray(i * slot, (i + 1) * slot)
  const rms = Math.sqrt(step.reduce((sum, s) => sum + s * s, 0) / slot)
  assert.ok(rms > 0.06 && rms < 0.15, `snow step ${i} has unexpected volume`)
  assert.ok(Math.abs(step[0]) < 0.003 && Math.abs(step.at(-1)) < 0.003, `snow step ${i} boundary`)
  for (const s of step) snowPeak = Math.max(snowPeak, Math.abs(s))
}
console.log(snowSlots, 'snow contacts checked, peak', decibels(snowPeak), 'dBFS')

const sounds = layers.filter((name) => name !== 'rain').map((name) => {
  const samples = decode(name, 2)
  let peak = 0,
    energy = 0
  for (const v of samples) {
    peak = Math.max(peak, Math.abs(v))
    energy += v * v
  }
  const rms = Math.sqrt(energy / samples.length)
  assert.ok(samples.length > rate * 4 && rms > 0.001 && peak < 1, name)
  if (name !== 'birds' && name !== 'owl') {
    for (const c of [0, 1]) {
      const jump = Math.abs(samples[c] - samples[samples.length - 2 + c])
      assert.ok(jump < rms * 4, `${name} loop boundary jumps by ${jump}`)
    }
  }
  console.log(name, (samples.length / (rate * 2)).toFixed(1), 's, RMS', decibels(rms), 'dBFS')
  return { name, peak }
})

let allocated = false
const pendingShower = rainLoop({
  createBuffer(channels, frames, rate) {
    allocated = true
    assert.deepEqual([channels, frames, rate], [2, 11 * 24000, 24000])
    const data = Array.from({ length: channels }, () => new Float32Array(frames))
    return { getChannelData: (ch) => data[ch] }
  },
})
assert.equal(allocated, false, 'rain generation must leave the first wet frame free')
const shower = await pendingShower
for (let ch = 0; ch < 2; ch++) {
  const a = shower.getChannelData(ch)
  assert.equal(Math.abs(a[0]) + Math.abs(a.at(-1)), 0)
  assert.ok(Math.sqrt(a.reduce((sum, v) => sum + v * v, 0) / a.length) > 0.012)
  assert.ok(a.every((v) => Math.abs(v) <= 0.120001))
}
sounds.push({ name: 'rain', peak: 0.120001 })

// For stereo inputs a panner keeps one channel and adds a fraction of
// the other. Bound the peak even if the loudest samples coincide in time.
let max = 0,
  count = 0
const heard = new Set()
// Include the places where several stereo layers are loud at once.
const paths = [
  town.route,
  pondAxes(town).spur,
  eastBeachWalk,
  ...beachReeds,
  [
    [-697, -1442],
    [-686, -1445],
  ],
  [
    [273, -108],
    [267, -126],
    [254, -151],
  ],
]
for (const path of paths)
  for (const [i, [a, b]] of path.slice(1).entries()) {
    const [u, v] = path[i]
    const steps = Math.ceil(Math.hypot(a - u, b - v))
    for (let j = 0; j <= steps; j++) {
      const t = j / Math.max(steps, 1)
      const x = u + (a - u) * t,
        z = v + (b - v) * t
      for (const season of [0, 1, 2, 3]) {
        for (const weather of skies) {
          for (const timeOfDay of ['morning', 'daytime', 'evening', 'night']) {
            const gains = mix({
              x, z, season, weather, timeOfDay,
              overcast: weather !== 'clear',
              yaw: Math.atan2(u - a, v - b),
            })
            // The longest sample lasts 445 ms. The 240 ms minimum gap
            // permits at most two overlapping contacts, even on landing.
            let bound = gains.snow * 2 * snowPeak * snowMaxGain
            if (weather === 'thunderstorm') bound += .16 * .9
            for (const { name, peak } of sounds) {
              const pan = gains[name + 'Pan'] ?? 0
              assert.ok(gains[name] >= 0 && Math.abs(pan) <= 1)
              bound += peak * gains[name] * (1 + Math.abs(Math.sin((Math.PI * pan) / 2)))
              if (gains[name] > 0) heard.add(name)
            }
            max = Math.max(max, bound)
            count++
          }
        }
      }
    }
  }
assert.deepEqual(heard, new Set(layers))
assert.ok(max < 1 && max > 0, `Potential clipping at ${max}`)
console.log(count, 'mixes checked with a peak bound of', decibels(max), 'dBFS.')
console.log('Audible along the route', [...heard].join(', '))
