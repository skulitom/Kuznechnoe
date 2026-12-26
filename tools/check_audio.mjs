// Optional release check. Decode what Pages will serve and measure headroom
// along the Walk route. Run with node tools/check_audio.mjs after npm run build.
import { strict as assert } from 'node:assert'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { eastBeachWalk, beachReeds } from '../src/shoreAccess.js'
import { pondAxes } from '../src/pondFork.js'
import { natureMap, layers, windy, snowSlots, snowSeconds, snowMaxGain, rainLoop } from '../src/ambience.js'
import { eastMap } from '../src/eastRidge.js'
import { skies } from '../src/conditions.js'
import { hums, humLoop, humMap } from '../src/townHums.js'
import { splashes, stepLevel, stepSound, surfaces, takes, wetStep } from '../src/stepAudio.js'
import { doorGain, doorKinds, doorSound } from '../src/doorAudio.js'
import { callKinds, callSound, callWatch } from '../src/farCalls.js'
import { contacts, contactLength, stepRows, floorRows, trackRows, stride, brushes, brushStride, brushLength, iceLoop, stormRain, mouthfuls, mealLength, mealRows, mealStride,
  handlingRows, handlingTakes, handlingStride, handlingLength,
  kitchenRows, kitchenTake, actions, actionTake, hearthLoop, cycleRows, cycleTake,
  doorRows, doorTakes, doorStride, doorLength, deckRows, deckTake, waterRows, waterTake, winterRows, winterTake } from '../src/walkFoley.js'
import { footing } from '../src/footing.js'
import { gust } from '../src/soundStage.js'
import { catRows, catTake } from '../src/catVoice.js'
import { fireworkRows, fireworkTake } from '../src/fireworkAudio.js'
import { bandpass, dice, limited, limitRange } from '../src/synth.js'
import { recordings } from '../src/tapeMusic.js'
import { dialogueTakes } from '../src/dialogueTakes.js'
import { pickerLines } from '../src/pickerLines.js'

const town = eastMap(JSON.parse(readFileSync('dist/geo/town.json')))
const mix = natureMap(town), humsAt = humMap(town), underfoot = footing(town)
const seasons = isMainThread ? [] : [workerData.season]
const rate = 32000
const decibels = (value) => (20 * Math.log10(value)).toFixed(1)
let measured = workerData
if (isMainThread) measured = await decodeAll()
const { snowPeak, sounds, landings, doorPeak, callPeak } = measured

async function decodeAll() {
function decode(name, channels) {
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', `dist/audio/${name}.mp3`, '-ac', String(channels), '-ar', String(rate), '-f', 'f32le', '-'],
    { maxBuffer: 24000000 },
  )
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4)
}

// Moving air has no pitch. A narrow band that stands out from its neighbours,
// in any second, sounds like wind blowing down a pipe.
function hollow(samples) {
  const tones = Array.from({ length: 41 }, (_, i) => 160 * 2 ** (i / 9))
  const seconds = Math.floor(samples.length / rate)
  const levels = tones.map(hertz => {
    const band = bandpass(hertz, 14, rate), energy = new Float64Array(seconds)
    for (let i = 0; i < seconds * rate; i++) energy[Math.floor(i / rate)] += band(samples[i]) ** 2 / hertz
    return energy.map(e => 10 * Math.log10(e + 1e-15))
  })
  let most = 0
  for (let t = 0; t < seconds; t++) for (let i = 3; i < tones.length - 3; i++)
    most = Math.max(most, levels[i][t] - Math.max(levels[i - 3][t], levels[i + 3][t]))
  return most
}
for (const name of ['wind', 'frost', 'leaves', 'reeds']) {
  const most = hollow(decode(name, 1))
  console.log(name, 'narrow tones at most', most.toFixed(1), 'dB')
  assert.ok(most < 4, `${name} sounds hollow`)
}
// Winter air is dark. Hiss on top of it sounds like static.
const hiss = name => {
  const samples = decode(name, 1), energy = hertz => {
    const band = bandpass(hertz, 1.4, rate)
    return samples.reduce((sum, v) => sum + band(v) ** 2, 0)
  }
  return 10 * Math.log10((energy(4000) + energy(8000)) / (energy(360) + energy(720)))
}
assert.ok(hiss('frost') < hiss('wind'), `winter air hisses: ${hiss('frost').toFixed(1)} dB`)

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

// Every line is started and stopped independently, including when replayed
// in the phone. Check the actual boundaries after decoding the Pages files.
for (const [language, lines] of Object.entries(dialogueTakes)) {
  for (const actor of ['grandma', 'picker']) {
    const samples = decode(actor + '-' + language, 1)
    for (const [key, [offset, seconds]] of Object.entries(lines)) {
      if (Object.hasOwn(pickerLines, key) !== (actor === 'picker')) continue
      const start = Math.round(rate * offset), length = Math.round(rate * seconds)
      const line = samples.subarray(start, start + length)
      const name = language + ' ' + key
      assert.equal(line.length, length, name)
      const rms = Math.sqrt(line.reduce((sum, v) => sum + v * v, 0) / length)
      assert.ok(rms > .05 && rms < .14 && line.every(v => Math.abs(v) < .95), name + ' voice level')
      assert.ok(Math.abs(line[0]) + Math.abs(line.at(-1)) < .002, name + ' voice boundary')
    }
  }
  console.log(language, Object.keys(lines).length, 'spoken lines checked')
}

function measureLayer(name) {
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
}
const sounds = layers.map(measureLayer)
const leaves = sounds.find(s => s.name === 'leaves')
leaves.peak = Math.max(leaves.peak, measureLayer('autumn').peak)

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
// Allow for the synthesized shower if the lighter loop couldn't load.
// Both rain layers use the same fade, so the louder endpoint bounds the blend.
const rain = sounds.find(s => s.name === 'rain')
const heavy = measureLayer('downpour')
const patter = Math.max(rain.peak, .120001)
rain.peak = Math.max(patter, patter * stormRain.rain + heavy.peak * stormRain.downpour)
for (const name of ['thunder', 'hills']) {
  const wave = decode(name, 1)
  assert.ok(wave.length >= 6 * rate && wave.some(v => Math.abs(v) > .05), name)
  assert.ok(wave.every(v => Math.abs(v) <= .16), name + ' exceeds thunder allowance')
  assert.ok(Math.abs(wave[0]) + Math.abs(wave.at(-1)) < .003, name + ' clicks at ends')
}
function clips(file, rows, count, spacing, duration, late, limit = .7) {
  const samples = decode(file, 1), width = Math.round(rate * spacing), length = Math.round(rate * duration)
  assert.equal(samples.length, rows.length * count * width)
  return Object.fromEntries(rows.map((name, row) => [name, Array.from({ length: count }, (_, i) => {
    const at = (row * count + i) * width, take = samples.subarray(at, at + length)
    assert.ok(take.subarray(0, rate * late).some(v => Math.abs(v) > .02), name + ' late attack ' + i)
    assert.ok(take.some(v => Math.abs(v) > .2) && take.every(v => Math.abs(v) < limit), name + ' level ' + i)
    assert.ok(Math.abs(take[0]) < .004 && samples.subarray(at + length - 1, at + width - 128).every(v => Math.abs(v) < .002),
      name + ' clip boundary ' + i)
    return take
  })]))
}
function checkBalance(name, row) {
  const energy = row.map(step => step.reduce((sum, v) => sum + v * v, 0))
  assert.ok(Math.max(...energy) < 2 * Math.min(...energy), name + ' takes differ by over 3 dB')
}
const recorded = clips('steps', stepRows, contacts, stride, contactLength, .035)
for (const [name, row] of Object.entries(recorded)) checkBalance(name, row)
Object.assign(recorded, clips('floors', floorRows, contacts, stride, contactLength, .035))
Object.assign(recorded, clips('tracks', trackRows, contacts, stride, contactLength, .035))
const { leaves: fallen } = clips('underfoot', ['leaves'], contacts, stride, contactLength, .06)
recorded.leaves = [...fallen, ...recorded.litter]
clips('meal', mealRows, mouthfuls, mealStride, mealLength, .13)
clips('handling', handlingRows, handlingTakes, handlingStride, handlingLength, .1)
clips('brush', ['leaves on sleeves'], brushes, brushStride, brushLength, .06)
clips('puddle', ['shallow splash'], contacts, stride, contactLength, .035)
for (const [name, { offset, duration }] of [['glide', iceLoop], ['hearth', hearthLoop]]) {
  const loop = decode(name, 1)
  const from = Math.round(offset * rate), to = from + Math.round(duration * rate)
  assert.equal(loop.length, from + to, name)
  assert.ok(loop.every(v => Math.abs(v) < .7) && loop.some(v => Math.abs(v) > .15), name + ' level')
  assert.ok(Math.abs(loop[from] - loop[to - 1]) < .08, name + ' seam')
}
console.log(Object.keys(recorded).length * contacts, 'footsteps and splashes,', mealRows.length * mouthfuls, 'bites and sips checked')
const doors = clips('doors', doorRows, doorTakes, doorStride, doorLength, .095, .95)
for (const [name, row] of Object.entries(doors)) {
  checkBalance(name, row)
  if (name.endsWith('shut')) for (const clip of row)
    assert.ok(clip.subarray(0, rate * .05).some(v => Math.abs(v) > .1), name + ' impact trails the frame')
}
console.log(doorRows.length * doorTakes, 'door and handling clips checked')
for (const { file, seconds } of Object.values(recordings)) {
  const samples = decode(file, 1)
  assert.ok(Math.abs(samples.length - seconds * rate) <= 1, file + ' duration')
  const rms = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length)
  assert.ok(Math.abs(rms - .115) < .01 && samples.every(v => Math.abs(v) < .7), file + ' level')
  assert.ok(Math.abs(samples[0]) + Math.abs(samples.at(-1)) < .002, file + ' join')
  console.log(file, 'second piece', samples.length / rate, 's, RMS', decibels(rms), 'dBFS')
}
// Action banks include the quiet guard at the end of every slot.
for (const [file, rows] of Object.entries(actions)) {
  const samples = decode(file, 1)
  let cursor = 0, count = 0
  for (const [kind, [width, takes]] of Object.entries(rows)) {
    for (let take = 0; take < takes; take++) {
      const { offset, duration } = actionTake(kind, take)
      assert.equal(Math.round(offset * rate), cursor, kind)
      const clip = samples.subarray(cursor, cursor + Math.round(duration * rate))
      cursor += Math.round(width * rate / 1000)
      assert.ok(clip.some(v => Math.abs(v) > .08) && clip.every(v => Math.abs(v) < .8), kind + ' level')
      assert.ok(Math.abs(clip[0]) < .012 && Math.abs(clip.at(-1)) < .005, kind + ' cut')
      count++
    }
  }
  assert.equal(samples.length, cursor, file)
  console.log(count, file, 'action clips checked')
}
// These files have unequal rows. Check the actual playback windows, including
// both edges of each loop, against the decoded assets that ship.
for (const [file, rows, select] of [['cats', catRows, catTake], ['fireworks', fireworkRows, fireworkTake], ['water', waterRows, waterTake],
  ['winter', winterRows, winterTake], ['deck', deckRows, deckTake], ['kitchen', kitchenRows, kitchenTake], ['cycle', cycleRows, cycleTake]]) {
  const samples = decode(file, 1)
  let end = 0, checked = 0
  for (const [kind, [first, spacing, count]] of Object.entries(rows)) {
    assert.equal(Math.round(first * rate), end, kind)
    const takes = []
    for (let i = 0; i < count; i++) {
      const { offset, duration, loop } = select(kind, i)
      const start = Math.round(rate * offset), stop = Math.round(rate * (offset + duration))
      end = Math.round((first + (i + 1) * spacing) * rate)
      const clip = samples.subarray(start, stop)
      if (file === 'water') takes.push(clip)
      assert.ok(start >= end - Math.round(spacing * rate) && stop < end, kind)
      assert.ok(clip.some(v => Math.abs(v) > .05) && clip.every(v => Math.abs(v) < .98), kind)
      if (kind === 'boot') assert.ok(clip.every(v => Math.abs(v) <= snowPeak), 'ice exceeds snow allowance')
      if (loop || kind === 'spark' || kind === 'fuse') {
        assert.ok(Math.abs(clip[0] - clip.at(-1)) < .08, kind + ' loop seam')
      } else {
        assert.ok(Math.abs(clip[0]) < .012 && Math.abs(clip.at(-1)) < .004, kind + ' cut')
      }
      checked++
    }
    if (file === 'water') checkBalance(kind, takes)
  }
  assert.equal(end, samples.length)
  console.log(checked, file, 'clips checked')
}
const loops = { createBuffer(channels, frames) {
  const data = Array.from({ length: channels }, () => new Float32Array(frames))
  return { getChannelData: (ch) => data[ch] }
} }
const peakOf = async buffer => (await buffer).getChannelData(0).reduce((most, v) => Math.max(most, Math.abs(v)), 0)
const loudest = async list => Math.max(...await Promise.all(list))
for (const name of hums) sounds.push({ name, peak: await peakOf(humLoop(loops, name)) })
// Every step varies in level by up to 8%, and rain adds a splash that starts
// with it. Contacts are at least 240 ms apart, so only the tail of one can
// lie under the next. At the slowest playback rate that tail starts 208 ms in.
const waves = make => Promise.all(Array.from({ length: takes }, async (_, take) => (await make(take)).getChannelData(0)))
const wetSteps = [...recorded.wet, ...await waves(take => wetStep(loops, take % 3))]
// A splash is picked independently of the footstep. Bound every pairing.
const spray = new Float32Array(Math.max(...wetSteps.map(step => step.length)))
for (const step of wetSteps) for (let i = 0; i < step.length; i++) spray[i] = Math.max(spray[i], Math.abs(step[i]))
const landings = {}
for (const name of surfaces) {
  const level = stepLevel(name, 0, true) * 1.08
  const steps = await waves(take => stepSound(loops, name, take))
  steps.push(...(recorded[name] ?? []))
  const contact = splash => {
    let peak = 0, tail = 0
    const over = splash ? spray : []
    for (const step of steps) {
      for (let i = 0; i < Math.max(step.length, over.length); i++) {
        const size = Math.abs(step[i] ?? 0) + (over[i] ?? 0) * .75
        peak = Math.max(peak, size)
        if (i > .208 * rate) tail = Math.max(tail, size)
      }
    }
    return { peak: level * peak, both: level * (peak + tail) }
  }
  landings[name] = { dry: contact(false), wet: contact(splashes(name)) }
  assert.ok(landings[name].dry.peak <= snowPeak * snowMaxGain * 1.02, `Landing on ${name} is louder than on snow`)
}
const doorPeak = await loudest(doorKinds.flatMap(kind => ['open', 'close', 'shut'].map(async move => {
  const takes = doors[kind + move] ?? []
  const peak = await peakOf(doorSound(loops, kind, move))
  return doorGain(kind) * Math.max(peak, ...takes.map(wave => wave.reduce((max, v) => Math.max(max, Math.abs(v)), 0)))
})))
// Follow the distant calls for five minutes in many places and conditions.
const callPeaks = Object.fromEntries(await Promise.all(callKinds.map(async kind => [kind, await peakOf(callSound(loops, kind, 0))])))
let callPeak = 0, called = 0
const listen = callWatch(town, dice(77))
let clock = 0
for (let i = 0; i < town.route.length; i += Math.ceil(town.route.length / 12)) for (const season of [0, 1, 2, 3])
  for (const weather of ['clear', 'snow']) for (const timeOfDay of ['morning', 'daytime', 'evening', 'night']) {
    const [x, z] = town.route[i]
    clock += 100
    for (let t = 0; t < 300; t += .5) for (const { kind, level } of listen(clock += .5, { x, z, yaw: 0, season, weather, timeOfDay })) {
      callPeak = Math.max(callPeak, level * callPeaks[kind])
      called++
    }
  }
assert.ok(called > 500, `Only ${called} calls`)
return { snowPeak, sounds, landings, doorPeak, callPeak }
}

// The strongest gust lifts everything that the wind moves.
const strongest = storm => {
  let most = 0
  for (let t = 0; t < 900; t += 0.25) most = Math.max(most, gust(t, storm))
  return most
}
const calm = strongest(false), stormy = strongest(true)

// For stereo inputs a panner keeps one channel and adds a fraction of
// the other. Bound the peak even if the loudest samples coincide in time.
let max = 0, bedMax = 0,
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
      for (const season of seasons) {
        const ground = underfoot({ x, z, season })
        for (const weather of skies) {
          for (const timeOfDay of ['morning', 'daytime', 'evening', 'night']) {
            const gains = mix({
              x, z, season, weather, timeOfDay,
              overcast: weather !== 'clear',
              yaw: Math.atan2(u - a, v - b),
            })
            Object.assign(gains, humsAt({ x, z, season, weather, timeOfDay, yaw: Math.atan2(u - a, v - b) }, false, gains.outside))
            // The longest snow sample lasts 445 ms. The 240 ms minimum gap
            // permits at most two overlapping contacts, even on landing.
            const wet = weather === 'rain' || weather === 'thunderstorm'
            const contact = season === 3 ? gains.snow * 2 * snowPeak * snowMaxGain : landings[ground][wet ? 'wet' : 'dry'].both
            const thunder = weather === 'thunderstorm' ? .16 * .9 : 0
            let bed = 0
            for (const { name, peak } of sounds) {
              const pan = gains[name + 'Pan'] ?? 0
              assert.ok(gains[name] >= 0 && Math.abs(pan) <= 1)
              const lift = !windy.has(name) ? 1 : weather === 'thunderstorm' ? stormy : calm
              bed += peak * gains[name] * lift * (1 + Math.abs(Math.sin((Math.PI * pan) / 2)))
              if (gains[name] > 0) heard.add(name)
            }
            bedMax = Math.max(bedMax, bed)
            // At full footstep volume, allow a bite at the same instant as a landing.
            max = Math.max(max, bed + contact + thunder + doorPeak + callPeak + .12 * 1.45 * .7)
            count++
          }
        }
      }
    }
  }
if (!isMainThread) parentPort.postMessage({ max, bedMax, count, heard })
else {
  await Promise.all([0, 1, 2, 3].map(season => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { season, ...measured } })
    worker.on('error', reject)
    worker.on('message', part => {
      max = Math.max(max, part.max)
      bedMax = Math.max(bedMax, part.bedMax)
      count += part.count
      for (const name of part.heard) heard.add(name)
      resolve()
    })
  })))
  for (const name of [...layers, 'transformer', 'corona', 'eaves']) assert.ok(heard.has(name), name + ' is never heard on the route')
  // The limiter must leave the steady background as it is, even in the
  // moment when every loop peaks at once. It rounds off the sum of two
  // landings, thunder, a door and a nearby call on top of that, which has to
  // stay on its curve. Nothing may be cut flat.
  assert.ok(bedMax > 0 && limited(bedMax) > bedMax * 0.99, `The background alone reaches ${bedMax}`)
  assert.ok(max < limitRange, `Potential clipping at ${max}`)
  console.log('Loudest landing', decibels(Math.max(...Object.values(landings).map(step => step.dry.peak))), 'dBFS, door', decibels(doorPeak), ', call', decibels(callPeak))
  console.log(count, 'mixes checked. Background peaks at', decibels(bedMax), 'dBFS at most. Everything at once reaches', decibels(max), ', or', decibels(limited(max)), 'after the limiter.')
  console.log('Audible along the route', [...heard].join(', '))
}
