import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blastAt, blastCooldown, quarryEvents, tremor } from '../src/quarry.js'
import { groundRoll, quarryReport } from '../src/quarryAudio.js'
import { readTown } from './townData.mjs'

const town = readTown()

test('a quarry shot trembles underfoot, then arrives at the speed of sound, without lasting camera offsets', () => {
  const yard = blastAt(town.buildings, { x: 1193, z: 66.9 })
  const pit = blastAt(town.buildings, { x: 953, z: -1519 })
  const far = blastAt(town.buildings, { x: 123, z: 1600 })
  const inside = blastAt(town.buildings, { x: 1192, z: 60 }, true)
  assert.ok(pit.strength > yard.strength && yard.strength > far.strength)
  for (const e of [pit, yard, far]) {
    assert.ok(Math.abs(e.air * 343 - e.distance) < 1e-6)
    assert.ok(e.ground < e.air / 5)
  }
  assert.ok(yard.rattle > 0.15 && inside.rattle > yard.rattle)
  assert.equal(pit.rattle, 0)
  assert.equal(blastAt([], { x: 1193, z: 66.9 }).rattle, 0)
  // Facing the pit, turned left of it, then turned right of it.
  const toPit = Math.atan2(1193 - 555, 66.9 + 1745)
  for (const [turn, side] of [[0, 0], [0.5, 1], [-0.5, -1]])
    assert.equal(Math.sign(+blastAt([], { x: 1193, z: 66.9, yaw: toPit + turn }).bearing.toFixed(6)), side)
  const strongest = (e, jolt) => {
    let most = 0, last
    for (let t = 0; t < e.air + 6; t += 0.004) {
      const v = tremor({ ...e, elapsed: t })
      if (t <= e.ground) assert.equal(v, null)
      if (!v) continue
      for (const k in v) assert.ok(Number.isFinite(v[k]), k)
      assert.ok(Math.hypot(v.x, v.y, v.z) < 0.16 && Math.abs(v.roll) < 0.04)
      if (last) assert.ok(Math.abs(v.pitch - last.pitch) < jolt, `jolt at ${t}`)
      last = v
      most = Math.max(most, Math.hypot(v.pitch, v.yaw))
    }
    const rest = tremor({ ...e, elapsed: e.air + 3 })
    assert.ok(!rest || Math.hypot(rest.pitch, rest.yaw) < 0.0004, 'it dies away')
    return most
  }
  // In town it swells and fades, and no single frame may jolt the view.
  const near = strongest(pit, 0.008), town_ = strongest(yard, 0.0024), edge = strongest(far, 0.0024)
  assert.ok(town_ > 0.008 && town_ < 0.016, `town shake ${town_}`)
  assert.ok(near > 2 * town_ && near < 0.06 && town_ > 1.3 * edge, `${near} ${town_} ${edge}`)
  // Every step towards the pit is felt, right up to the drill holes.
  const steps = [3000, 2000, 1300, 800, 450, 250, 120].map(d => strongest(blastAt([], { x: 555, z: -1745 + d }), 0.04))
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i] > 1.12 * steps[i - 1], steps.join(' '))
  assert.ok(steps.at(-1) < 0.12)
})

test('the pressure wave pushes a walker near the pit away from it, whichever way they look', () => {
  for (const yaw of [0, 1, 2.5, 4, 5.5]) {
    const e = blastAt([], { x: 555 + 90, z: -1745 + 120, yaw })
    const push = { ...tremor({ ...e, elapsed: e.air + 0.05 }) }, still = { ...tremor({ ...e, elapsed: e.air + 0.05, bearing: 0, ahead: 0 }) }
    const right = push.x - still.x, back = push.z
    // From the camera's own axes to the map's.
    const x = right * Math.cos(yaw) + back * Math.sin(yaw), z = -right * Math.sin(yaw) + back * Math.cos(yaw)
    assert.ok(Math.hypot(x, z) > 0.02 && (x * 90 + z * 120) / Math.hypot(x, z) / 150 > 0.99, `${yaw}: ${x} ${z}`)
  }
})

test('quarry scheduling counts eligible walks only and a manual or shared blast restarts the interval', () => {
  const s = { mode: 'map', timeOfDay: 'daytime', x: 1193, z: 67 }
  const felt = [], heard = [], sent = []
  const q = quarryEvents({ state: s, buildings: town.buildings, inside: () => s.indoors,
    feel: event => felt.push(event), hear: event => heard.push({ ...event }),
    send: () => sent.push(1), random: () => 0 })
  q.step(800, true)
  assert.equal(q.trigger(), false)
  s.mode = 'walk'
  q.step(800, false)
  s.timeOfDay = 'night'
  q.step(800, true)
  s.timeOfDay = 'morning'
  q.step(419, true)
  assert.equal(felt.length, 0)
  q.step(1, true)
  assert.equal(felt.length, 1)
  assert.equal(q.trigger(), false)
  // Nothing to draw or hear while the sound is still on its way.
  assert.equal(q.step(1, true), true)
  assert.equal(q.step(4, true), true)
  assert.equal(q.step(0.1, true), false)
  assert.equal(heard.length, 0)
  s.indoors = true
  q.step(1, true)
  assert.equal(heard.length, 1)
  assert.equal(heard[0].inside, true)
  q.step(3, true)
  assert.equal(q.event, null)
  assert.equal(q.trigger(true), false)
  q.step(blastCooldown - 9, true)
  assert.equal(q.trigger(true), true)
  assert.equal(felt.length, 2)
  assert.equal(sent.length, 1)
  s.mode = 'map'
  q.step(blastCooldown, true)
  assert.equal(q.event, null)
  assert.equal(heard.length, 1)
  s.mode = 'walk'
  s.timeOfDay = 'night'
  assert.ok(q.trigger())
  assert.equal(sent.length, 2)
  s.timeOfDay = 'daytime'
  q.step(10, true)
  q.step(418, true)
  assert.equal(felt.length, 3)
  // From the far corner a second shot waits until the first has been heard.
  Object.assign(s, { x: -1900, z: 1900 })
  assert.ok(q.trigger())
  assert.ok(q.cooldown > q.event.air)
})

test('the quarry sound is a rolling boom that loses its edge with distance, with a few dull taps at the windows', () => {
  let seed = 73
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const context = { createBuffer: (count, length, sampleRate) => {
    const channels = Array.from({ length: count }, () => new Float32Array(length))
    return { getChannelData: i => channels[i], sampleRate, numberOfChannels: count, length }
  } }
  const energy = (samples, from = 0, to = samples.length) => {
    let sum = 0
    for (let i = Math.floor(from); i < to; i++) sum += samples[i] ** 2
    return sum
  }
  const report = (x, z, inside) => {
    const event = blastAt(town.buildings, { x, z }, inside)
    const { boom, panes: windows } = quarryReport(context, event, random), panes = windows(event)
    const wave = boom.getChannelData(0), rate = boom.sampleRate
    let peak = 0, low = 0, bright = 0
    for (const v of wave) {
      assert.ok(Number.isFinite(v))
      peak = Math.max(peak, Math.abs(v))
      low += 0.23 * (v - low) // about 500 Hz
      bright += (v - low) ** 2
    }
    for (const ear of [wave, boom.getChannelData(1)]) assert.equal(Math.abs(ear.at(-1)), 0)
    // Quiet start, a swell, then echoes that outlast the shot.
    assert.ok(energy(wave, 0, rate * 0.03) < 0.02 * energy(wave))
    assert.ok(energy(wave, rate * 2) > 0.01 * energy(wave))
    return { event, panes, peak, bright: bright / energy(wave) }
  }
  const pit = report(953, -1519), yard = report(1193, 66.9), far = report(123, 1600)
  const shop = report(1192, 60, true)
  assert.ok(pit.peak < 0.5 && pit.peak > yard.peak && yard.peak > far.peak && far.peak > 0.2)
  assert.ok(pit.bright > 2 * yard.bright && yard.bright > 2 * far.bright)
  assert.ok(yard.bright < 0.08, `too much hiss in town: ${yard.bright}`)
  assert.equal(pit.panes, null)
  const loudness = panes => energy(panes.getChannelData(0)) + energy(panes.getChannelData(1))
  assert.ok(loudness(shop.panes) > loudness(yard.panes) && loudness(yard.panes) > 0)
  for (const { panes, peak } of [yard, shop])
    for (const v of panes.getChannelData(0)) assert.ok(Math.abs(v) < 0.6 * peak)
  // Loose windows knock a few times far from the shot and clatter close to it.
  const knocks = rattle => {
    let count = 0, total = 0
    for (let i = 0; i < 6; i++) {
      const buffer = quarryReport(context, { ...yard.event, rattle }, random).panes({ ...yard.event, rattle })
      const [a, b] = [0, 1].map(i => buffer.getChannelData(i))
      for (const ear of [a, b]) assert.ok(ear.at(-1) === 0 && ear.every(v => Math.abs(v) < 0.35))
      total += loudness(buffer)
      for (let j = 0; j + 480 < a.length; j += 480) if (a.subarray(j, j + 480).some(v => Math.abs(v) > 0.003)) count++
    }
    return { count, total }
  }
  const [few, some, many] = [0.12, 0.3, 0.7].map(knocks)
  assert.ok(few.count > 0 && some.count > 1.5 * few.count && many.count > some.count, `${few.count} ${some.count} ${many.count}`)
  assert.ok(some.total > 3 * few.total && many.total > 3 * some.total)
  assert.equal(quarryReport(context, yard.event, random).panes({ ...yard.event, rattle: 0 }), null)
  const murmur = groundRoll(context, yard.event, random).roll.getChannelData(0)
  assert.ok(Math.abs(murmur[0]) < 1e-6 && Math.abs(murmur.at(-1)) < 1e-6)
  assert.ok(energy(murmur) > 0 && murmur.every(v => Math.abs(v) < 0.5 * yard.peak))
})
