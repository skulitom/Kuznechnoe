import test from 'node:test'
import assert from 'node:assert/strict'
import { beat, cricketCell, cricketKinds, cricketReach, crickets, cricketSize, inSong, singerIn, singing } from '../src/crickets.js'
import { cricketHeard, cricketLevel, cricketTakes, cricketWave } from '../src/cricketSound.js'
import { cricketGeometry, plantain } from '../src/cricketView.js'

const { abs, hypot, max, min, sqrt } = Math
const seasons = [0, 1, 2, 3], hours = ['morning', 'daytime', 'evening', 'night']
const evening = { season: 1, timeOfDay: 'evening', weather: 'clear' }, start = 1.79e9
// A meadow without end and somebody in it. `go` moves them for some seconds, `each` looks at every step.
function meadow(more = {}, place = () => true) {
  const s = { mode: 'walk', x: 400, z: -300, yaw: 0, ...evening, ...more }, grass = crickets({ place, ground: () => 5 })
  let clock = start
  const go = (seconds, { vx = 0, vz = 0, others = [], fps = 60, each = () => {} } = {}) => {
    for (let n = 0; n < seconds * fps; n++) {
      s.x += vx / fps
      s.z += vz / fps
      clock += 1 / fps
      grass.step(s, 1 / fps, others, clock)
      each(clock)
    }
  }
  return { s, grass, go }
}

test('the brown ones sing on warm evenings and nights, the green ones by day', () => {
  for (const season of seasons) for (const weather of ['rain', 'thunderstorm', 'snow']) for (const timeOfDay of hours)
    for (const kind of cricketKinds) assert.equal(singing(kind, { season, weather, timeOfDay }), 0)
  for (const timeOfDay of hours) for (const kind of cricketKinds) assert.equal(singing(kind, { season: 3, weather: 'clear', timeOfDay }), 0)
  const at = (kind, timeOfDay, more) => singing(kind, { ...evening, timeOfDay, ...more })
  assert.equal(at('cricket', 'evening'), 1)
  assert.equal(at('cricket', 'daytime'), 0)
  assert.equal(at('hopper', 'daytime'), 1)
  assert.equal(at('hopper', 'night'), 0)
  assert.ok(at('cricket', 'evening', { season: 0 }) < .5 && at('hopper', 'daytime', { season: 0 }) === 0)
  assert.ok(at('hopper', 'daytime', { weather: 'overcast' }) < .5)
  // They slow down as it gets colder.
  assert.ok(beat('cricket', evening, .5) < beat('cricket', { ...evening, timeOfDay: 'night' }, .5))
  assert.ok(beat('cricket', evening, .5) < beat('cricket', { ...evening, season: 2 }, .5))
})

test('they live only where there is grass, and at the same spots for everybody', () => {
  const grass = (x, z) => (Math.floor(x / 11) + Math.floor(z / 11)) % 2 === 0
  let count = 0
  for (const kind of cricketKinds) for (let i = -30; i < 30; i++) for (let j = -30; j < 30; j++) {
    const s = { ...evening, timeOfDay: kind === 'cricket' ? 'evening' : 'daytime' }, c = singerIn(kind, i, j, s, grass)
    assert.deepEqual(c, singerIn(kind, i, j, s, grass))
    if (!c) continue
    count++
    for (const l of c.leaves) assert.ok(grass(l.x, l.z))
    assert.ok(c.leaves[0].x >= i * cricketCell && c.leaves[0].x <= (i + 1) * cricketCell)
    for (const l of c.leaves.slice(1)) assert.ok(hypot(l.x - c.leaves[0].x, l.z - c.leaves[0].z) < 1.7)
  }
  assert.ok(count > 600 && count < 5000, `${count}`)
  assert.equal(singerIn('cricket', 3, 4, evening, () => false), undefined)
  // Two people who arrive by different ways find the same ones.
  const a = meadow(), b = meadow({ x: 380, z: -290 })
  a.go(.1)
  b.go(5, { vx: 4, vz: -2 })
  const near = m => m.grass.list.filter(c => hypot(c.leaves[0].x - 400, c.leaves[0].z + 300) < 25).map(c => c.id).sort()
  assert.ok(near(a).length > 5)
  assert.deepEqual(near(a), near(b))
})

test('friends hear the same chirps at the same moment, whatever their frame rate', () => {
  const hear = fps => {
    const m = meadow(), at = []
    m.go(20, { fps, each: clock => { for (const v of m.grass.sounds) at.push([v.x, v.z, v.take, clock + v.delay]) } })
    return at.filter(v => v[3] > start + 1 && v[3] < start + 19)
  }
  const fast = hear(120), slow = hear(20)
  assert.ok(fast.length > 40, `${fast.length}`)
  for (const [x, z, take, t] of fast) assert.ok(slow.some(v => v[0] === x && v[1] === z && v[2] === take && abs(v[3] - t) < .005), `${t - start}`)
  assert.equal(fast.length, slow.length)
})

test('each chirps to an even beat and rests between its songs', () => {
  const m = meadow(), times = new Map()
  m.go(90, { each: clock => { for (const v of m.grass.sounds) { const k = `${v.x} ${v.z}`; times.set(k, [...times.get(k) ?? [], clock + v.delay]) } } })
  let even = 0, all = 0, rests = 0
  for (const t of times.values()) for (let n = 2; n < t.length; n++) {
    const a = t[n - 1] - t[n - 2], b = t[n] - t[n - 1]
    all++
    if (abs(a - b) < .01) even++
    if (b > 5) rests++
  }
  assert.ok(all > 150 && even > .8 * all, `${even} of ${all}`)
  assert.ok(rests > 1, `${rests}`)
  const c = { seed: .4, n: 77 }
  let on = 0
  for (let t = 0; t < 5000; t++) on += inSong(c, start + t)
  assert.ok(on > 3000 && on < 4200, `${on}`)
})

test('only a few can be told apart at once, and none drowns out the evening', () => {
  for (const timeOfDay of hours) {
    const m = meadow({ timeOfDay })
    let most = 0, loudest = 0
    m.go(30, { each: () => {
      most = max(most, m.grass.sounds.length)
      for (const v of m.grass.sounds) loudest = max(loudest, cricketHeard(v, m.s)?.level ?? 0)
      assert.ok(m.grass.sounds.every(v => v.delay >= 0 && v.delay < .13))
    } })
    assert.ok(most <= 6 && loudest > .005 && loudest <= .06, `${timeOfDay} ${most} ${loudest}`)
  }
})

test('one falls silent when somebody walks up and sings again once they stand still', () => {
  const m = meadow()
  m.go(.1)
  const c = m.grass.list.filter(c => c.kind === 'cricket').sort((a, b) => a.d - b.d)[0], away = 9
  Object.assign(m.s, { x: c.x - away, z: c.z })
  m.go(.2)
  const me = () => m.grass.list.find(o => o.id === c.id)
  assert.equal(me().quiet, 0)
  m.go((away - 2.2) / 1.6, { vx: 1.6 })
  assert.ok(me().quiet > 3 && !me().sings && !me().leap)
  let sang = 0
  m.go(40, { each: () => { sang += me().sings } })
  assert.ok(sang > 60, `${sang}`)
  // Creeping up on it slowly does not disturb it from so far.
  const low = meadow({ x: c.x - away, z: c.z, crouch: 1 })
  low.go(.2)
  low.go((away - 2.2) / 1.1, { vx: 1.1 })
  assert.equal(low.grass.list.find(o => o.id === c.id).quiet, 0)
})

test('one leaps to another leaf before anybody treads on it, for friends too', () => {
  for (const friend of [false, true]) {
    const m = meadow()
    m.go(.1)
    const c = m.grass.list.filter(c => c.leaves.length > 2).sort((a, b) => a.d - b.d)[0], from = { x: c.x, z: c.z }, pal = { slot: 2, x: c.x - 4, z: c.z }
    Object.assign(m.s, friend ? { x: c.x, z: c.z - 6 } : { x: c.x - 4, z: c.z })
    m.go(.1, { others: [pal] })
    let highest = 0, leapt = false, step = 0, last = { ...from }
    const me = () => m.grass.list.find(o => o.id === c.id), others = friend ? [pal] : []
    m.go(2.2, { vx: friend ? 0 : 1.7, others, each: () => {
      if (friend) pal.x += 1.7 / 60
      const o = me()
      leapt ||= !!o.leap
      highest = max(highest, o.y - 5)
      step = max(step, hypot(o.x - last.x, o.z - last.z))
      last = { x: o.x, z: o.z }
    } })
    assert.ok(leapt && highest > .2 && highest < .8, `${leapt} ${highest}`)
    assert.ok(step < .2, `${step}`)
    assert.ok(hypot(me().x - from.x, me().z - from.z) > .5)
    assert.ok(me().quiet > 0 && (me().leap || me().leaves.some(l => hypot(l.x - me().x, l.z - me().z) < .09)))
  }
})

test('rain, winter and the map send them away at once', () => {
  const m = meadow()
  m.go(1)
  assert.ok(m.grass.list.length > 5 && m.grass.status(m.s).singing > 0)
  m.s.weather = 'rain'
  m.go(.05)
  assert.equal(m.grass.list.length + m.grass.sounds.length, 0)
  m.s.weather = 'clear'
  m.go(.05)
  assert.ok(m.grass.list.length > 5)
  m.s.season = 3
  m.go(.05)
  assert.equal(m.grass.list.length, 0)
  Object.assign(m.s, evening, { mode: 'orbit' })
  m.go(.05)
  assert.equal(m.grass.list.length, 0)
})

test('nobody jumps when a walker is set down far away', () => {
  const m = meadow()
  m.go(1)
  Object.assign(m.s, { x: -900, z: 1200 })
  m.go(.1)
  assert.ok(m.grass.list.length > 5 && m.grass.list.every(c => hypot(c.x + 900, c.z - 1200) < cricketReach + 8))
  assert.ok(m.grass.list.every(c => !c.quiet || c.d < .5))
})

test('a chirp is a few pure pulses, a rasp has no pitch', () => {
  // How strong one pitch is in a sound.
  const tone = (wave, hertz) => {
    let a = 0, b = 0
    for (let i = 0; i < wave.length; i++) {
      a += wave[i] * Math.cos(2 * Math.PI * hertz * i / 32000)
      b += wave[i] * Math.sin(2 * Math.PI * hertz * i / 32000)
    }
    return hypot(a, b)
  }
  const band = (wave, from, to) => {
    let sum = 0
    for (let h = from; h < to; h += 20) sum += tone(wave, h) ** 2
    return sum
  }
  for (const kind of cricketKinds) for (let take = 0; take < cricketTakes; take++) {
    const wave = cricketWave(kind, take), peak = wave.reduce((m, v) => max(m, abs(v)), 0), rms = sqrt(wave.reduce((s, v) => s + v * v, 0) / wave.length)
    assert.ok(abs(peak - .8) < .02 && rms > .02, `${kind} ${peak} ${rms}`)
    assert.ok(abs(wave[0]) < .01 && abs(wave.at(-1)) < .01)
    const pure = band(wave, 4000, 5000) / band(wave, 1000, 12000)
    assert.ok(kind === 'cricket' ? pure > .9 : pure < .15, `${kind} ${take} ${pure}`)
  }
  assert.notDeepEqual(cricketWave('cricket', 0), cricketWave('cricket', 1))
})

test('each is heard from its own side and fades with the distance', () => {
  const s = { x: 0, z: 0, yaw: 0, timeOfDay: 'evening' }, at = (x, z, kind = 'cricket') => cricketHeard({ kind, x, z }, s)
  assert.ok(at(5, 0).pan > .5 && at(-5, 0).pan < -.5 && abs(at(0, -5).pan) < 1e-9)
  assert.ok(at(2, 0).level > at(8, 0).level && at(8, 0).level > at(20, 0).level)
  assert.ok(at(2, 0).dull > at(20, 0).dull)
  assert.equal(at(cricketReach + 1, 0), undefined)
  assert.ok(at(.1, 0).level <= cricketLevel.cricket)
})

test('they are as small as real ones and sit on broad leaves', () => {
  for (const kind of cricketKinds) {
    const g = cricketGeometry(kind)
    g.computeBoundingBox()
    const { min: a, max: b } = g.boundingBox, body = cricketSize[kind]
    // The feelers and the hind legs reach out beyond the body.
    assert.ok(b.x - a.x < 1.4 && b.z - a.z < 3 && b.y - a.y < 1, `${kind}`)
    assert.ok(body > .015 && body < .045)
    assert.ok(g.attributes.position.count < 6000, `${g.attributes.position.count}`)
    assert.ok([...g.attributes.position.array].every(Number.isFinite))
  }
  const leaf = plantain()
  leaf.computeBoundingBox()
  assert.ok(leaf.boundingBox.min.y > -.01 && leaf.boundingBox.max.y < .06 && leaf.boundingBox.max.x < .13)
  assert.ok(min(...leaf.attributes.normal.array.filter((_, i) => i % 3 === 1)) > -.2)
})

test('a bang silences one patch of grass, and the singers come back on their own beats', () => {
  const { grass, go } = meadow()
  go(.1)
  const singer = grass.list.find(c => c.sings && c.d > 3 && c.leaves.length > 1)
  const event = { kind: 'blast', x: singer.x, y: singer.y, z: singer.z, radius: 14 }
  const far = grass.list.filter(c => hypot(c.x - singer.x, c.z - singer.z) > 15)
  grass.disturb(event)
  assert.ok(singer.leap)
  assert.ok(far.length && far.every(c => !c.quiet))
  go(5, { each: () => assert.ok(!singer.sings) })
  let cameBack = false
  go(60, { fps: 10, each: () => cameBack ||= singer.sings })
  assert.ok(cameBack)
})
