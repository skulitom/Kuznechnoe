// How the cats live: their characters, their visits, their voices, and what
// friends on one walk see and hear of it.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readHeights, readTown } from './townData.mjs'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { roadIndex } from '../src/roads.js'
import { albumCats, cats, neighbourhoodCats } from '../src/cats.js'
import { catPaths } from '../src/catPaths.js'
import { besideWays } from '../src/birdPlan.js'
import { flocks } from '../src/birds.js'
import { fishIds, rodId } from '../src/fishPlan.js'
import { groundSheets } from '../src/surfaces.js'
import { catModel, petModel, strideLength, trotLength, washing } from '../src/catModel.js'
import { trimColor, woolColor } from '../src/handWool.js'
import { jacketColor } from '../src/partyPlayers.js'
import { acts, angling, comfort, doze, fright, keen, lie, natures, offered, pastime, sit, springs, stalk, wash, welcome } from '../src/catNature.js'
import { catCall, catRows, catTake, cries, cryHeard, cryKinds, cryRange, crySound, cryTakes, cryWave, mouthAt, voiceTakes } from '../src/catVoice.js'
import { readCats } from '../src/sharedCats.js'
import { bandpass, dice } from '../src/synth.js'

const town = readTown()
const H = sampler(readHeights())
const roads = roadIndex(town.roads), tick = 1 / 30
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('the street sample uses the outdoor coat without placing a cat in the world', () => {
  const scene = new T.Scene(), pets = neighbourhoodCats(scene, H, roads, dice(3))
  const old = scene.children.slice()
  const sample = pets.streetSample()
  assert.deepEqual(scene.children, old)
  assert.equal(sample.parent, null)
  assert.ok(sample.geometry.attributes.position.count <= 4)
  const home = pets.prepareHome().getObjectByName('face')
  const street = pets.models[0]().getObjectByName('face')
  assert.equal(sample.material, street.material)
  assert.equal(sample.receiveShadow, street.receiveShadow)
  assert.ok(home.material.userData.cabin)
  assert.ok(!sample.material.userData.cabin)
  for (const key of ['position', 'normal', 'color', 'uv']) {
    assert.equal(sample.geometry.attributes[key].itemSize, street.geometry.attributes[key].itemSize)
  }
})

// Somebody a few steps from the place where one of the cats starts out.
function meet(name, x, z, { seed = 5, land = true, ...more } = {}) {
  const home = cats.find(c => c.name === name)
  const s = { mode: 'walk', x: home.x + x, z: home.z + z, yaw: 0, pitch: 0, jump: 0, crouch: 0, stairStep: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', ...more }
  const player = walker(town, s, true, H, H)
  // The walker stands up when it starts.
  s.crouch = more.crouch ?? 0
  const pets = neighbourhoodCats(new T.Scene(), H, roads, dice(seed))
  const open = (a, b) => { const at = player.start(a, b, 0); return !at.error && !at.offset }
  if (land) pets.explore({ open, level: player.surface })
  const cat = () => {
    const at = pets.locations(s).find(c => c.name === name)
    return { ...pets.status({ ...s, x: at.x, z: at.z }, H), x: at.x, z: at.z, distance: far(at, s) }
  }
  const said = []
  let last = cat()
  const run = (seconds, each = () => {}, more = {}) => {
    for (let t = 0; t < seconds; t += tick) {
      if (each(t) === false) return true
      pets.step(s, tick, more.friends)
      said.push(...pets.words.map(w => ({ ...w })))
      const now = cat()
      assert.ok(open(now.x, now.z), `${name} at ${now.x}, ${now.z}`)
      assert.ok(far(now, last) < 3.6 * tick, `${name} jumped ${far(now, last)}`)
      assert.ok(Math.abs(now.y - last.y) < .06, `${name} rose ${now.y - last.y}`)
      last = now
    }
  }
  const comes = () => run(60, () => !(cat().visiting && !cat().walking && cat().distance < 1.15))
  const stroll = (dx, dz, seconds, pace = 3.8) => run(seconds, () => {
    const d = Math.hypot(dx, dz), to = [s.x + dx / d * pace * tick, s.z + dz / d * pace * tick]
    if (open(...to)) [s.x, s.z] = to
  })
  return { s, pets, player, cat, run, comes, stroll, said, home }
}

test('every cat has a character of its own', () => {
  assert.deepEqual(Object.keys(natures).sort(), albumCats.map(c => c.name).sort())
  assert.equal(new Set(Object.values(natures).map(n => Object.values(n).join())).size, albumCats.length)
  for (const { bold, chatty, lazy, pitch } of Object.values(natures)) {
    for (const v of [bold, chatty, lazy]) assert.ok(v > 0 && v <= 1)
    assert.ok(pitch > .75 && pitch < 1.3)
  }
})

test('each cat keeps its own voice through every kind of call and purr', () => {
  const profiles = new Set()
  for (const { name } of albumCats) {
    const n = natures[name]
    profiles.add([n.voice, n.pitch, n.bend].join())
    for (const [id, kind] of cryKinds.entries()) {
      const takes = new Set(), deliveries = new Set()
      for (let i = 0; i < cryTakes; i++) {
        const call = catCall(n, 10 * i + id)
        assert.equal(call.voice, n.voice)
        assert.equal(call.kind, kind)
        assert.equal(Math.sign(call.bend), Math.sign(n.bend))
        const clip = catTake(kind, call.take, call.voice)
        assert.equal(!clip, kind === 'hiss')
        const source = clip?.offset ?? call.take
        takes.add(source)
        deliveries.add([source, call.pitch, call.bend].join())
      }
      assert.equal(takes.size, kind === 'hiss' ? cryTakes : voiceTakes)
      assert.equal(deliveries.size, cryTakes)
    }
  }
  assert.equal(profiles.size, albumCats.length)
  // Every recorded slot is reachable, with different sources for cats
  // that have exactly the same pitch.
  for (const [kind, [, , count]] of Object.entries(catRows)) {
    const clips = n => Array.from({ length: voiceTakes }, (_, i) => catTake(kind, i, n.voice).offset)
    const heard = new Set(Object.values(natures).flatMap(clips))
    assert.equal(heard.size, count)
    for (let i = 0; i < count; i++) assert.ok(heard.has(catTake(kind, i).offset))
    assert.notDeepEqual(clips(natures.Busya), clips(natures.Metel))
  }
  assert.ok(mouthAt('trill', .17, 1, 'rolled') > .4)
  assert.ok(mouthAt('trill', .17, 1, 'airy') < .1)
})

test('cats lie down where it is warm and dry, and the lazy ones for longest', () => {
  const at = more => comfort({ season: 1, weather: 'clear', timeOfDay: 'daytime', ...more })
  for (const bad of [{ weather: 'rain' }, { weather: 'thunderstorm' }, { weather: 'snow' }, { season: 3 }]) assert.equal(at(bad), 0)
  assert.ok(at() > at({ weather: 'overcast' }) && at({ timeOfDay: 'evening' }) > at({ timeOfDay: 'night' }))
  const day = { season: 1, weather: 'clear', timeOfDay: 'daytime' }, random = dice(7)
  const asleep = (name, s) => Array.from({ length: 900 }, () => pastime(natures[name], s, random)).filter(p => p.act === lie || p.act === doze).length
  assert.ok(asleep('Sonya', day) > 2 * asleep('Metel', day) && asleep('Metel', day) > 0)
  assert.equal(asleep('Sonya', { ...day, season: 3 }), 0)
  for (let i = 0; i < 300; i++) {
    const { act, seconds } = pastime(natures.Barsik, day, random)
    assert.ok(acts[act] && seconds >= 3 && seconds < 60)
  }
})

test('standing still, crouching and sausage win a cat over, each to its own degree', () => {
  const calm = { still: 9, crouch: false, food: false }
  assert.ok(welcome(natures.Ryzhik, calm).reach > welcome(natures.Busya, calm).reach)
  assert.equal(welcome(natures.Ryzhik, { ...calm, still: .1 }), undefined)
  assert.equal(welcome(natures.Sima, calm), undefined)
  assert.ok(welcome(natures.Sima, { ...calm, crouch: true }) && welcome(natures.Sima, { ...calm, food: true }))
  assert.ok(fright(natures.Sima) > 1.5 * fright(natures.Ryzhik))
  assert.ok(offered({ food: 'sosiski', foodLeft: 2 }) && offered({ food: 'sosiski', left: 1 }))
  assert.ok(!offered({ food: 'sosiski', foodLeft: 0 }) && !offered({ food: 'alenka', foodLeft: 3 }) && !offered({}))
})

test('a friendly cat comes up, stays for a while and goes back to its own way', () => {
  const { cat, run, comes, said, pets, s } = meet('Ryzhik', 3, 2.5)
  assert.ok(comes(), 'it comes')
  const at = cat()
  assert.ok(at.distance > .85)
  // It has turned to whoever it came to see.
  s.yaw = Math.atan2(s.x - at.x, s.z - at.z)
  s.pitch = .4
  assert.equal(pets.action(s, H)?.name, 'Ryzhik')
  assert.ok(run(100, () => cat().visiting), 'and leaves')
  assert.ok(said.length && said.length < 7, said.length + ' cries')
  run(12)
  assert.ok(!cat().visiting)
})

test('a cat follows a walker over open ground and finds the way home', () => {
  for (const [name, dx, dz] of [['Marusya', -1, 1], ['Persik', -1, .4], ['Ryzhik', 1, -2.2]]) {
    const { cat, run, comes, stroll } = meet(name, 3, 2.5, { seed: 11 })
    assert.ok(comes(), name + ' comes')
    const from = cat()
    stroll(dx, dz, 5)
    assert.ok(cat().visiting && cat().distance > 2.5, name)
    run(5)
    assert.ok(cat().distance < 2.6 && far(cat(), from) > 8, `${name} came along ${far(cat(), from)}`)
    assert.ok(run(200, () => cat().visiting), name + ' goes home')
  }
})

test('a cat lets go of somebody who goes indoors, into the water or far away at once', () => {
  for (const change of [{ swimming: true }, { x: 0, z: 0 }]) {
    const { s, cat, run, comes } = meet('Marusya', 3, 2.5, { seed: 11 })
    assert.ok(comes())
    Object.assign(s, change)
    run(1)
    assert.ok(run(90, () => cat().visiting))
  }
})

test('running at a cat sends it off, and a walk past does not', () => {
  const past = pace => {
    const { cat, stroll, home } = meet('Barsik', -9, .8, { seed: 3, land: false })
    const from = cat()
    assert.ok(far(from, home) < .1)
    let fled = false
    for (let i = 0; i < 12; i++) {
      stroll(1, 0, .25, pace)
      fled ||= cat().doing === 'dash'
    }
    return fled
  }
  assert.ok(past(8) && !past(3.8))
})

test('far enough off, a cat that has bolted sits down and looks back', () => {
  for (const seed of [3, 4, 6]) {
    const { s, cat, run, stroll } = meet('Persik', 7, 6, { seed })
    for (let i = 0; i < 40 && cat().doing !== 'dash'; i++) {
      const c = cat()
      stroll(c.x - s.x, c.z - s.z, .1, 8)
    }
    assert.equal(cat().doing, 'dash')
    assert.ok(run(20, () => cat().doing === 'dash'))
    const from = cat()
    assert.ok(from.distance > 5, String(from.distance))
    run(3)
    const { x, z, heading } = cat(), a = Math.atan2(s.x - x, s.z - z) - heading
    assert.ok(Math.cos(a) > .8, `seed ${seed}: ${Math.cos(a).toFixed(2)}`)
  }
})

test('a shy cat stays away until somebody crouches or brings something, and warms up to them', () => {
  const alone = meet('Sima', 4, 3)
  alone.run(25, () => assert.ok(!alone.cat().visiting))
  assert.ok([1, 2, 3, 4].filter(seed => meet('Sima', 4, 3, { crouch: 1, seed }).comes()).length > 1)
  const { s, cat, comes, pets, run, said } = meet('Sima', 4, 3, { food: 'sosiski', foodLeft: 3 })
  assert.ok(comes())
  run(9)
  assert.ok(said.some(w => w.kind === 'plea'), 'it asks for the sausage')
  s.yaw = Math.atan2(s.x - cat().x, s.z - cat().z)
  s.pitch = .4
  assert.ok(pets.pet(s, H, 'sosiski'))
  run(1.6)
  assert.equal(pets.purring, null, 'no purring over the bite')
  run(.5)
  assert.equal(pets.purring.name, 'Sima')
  run(2.6)
  assert.equal(pets.purring, null)
  assert.ok(!pets.petting && cat().visiting && cat().distance < 1.3)
})

test('petting stops a visiting cat where it is, whatever it was doing', () => {
  const { s, cat, comes, run, pets } = meet('Ryzhik', 3, 2.5)
  assert.ok(comes())
  assert.ok(run(60, () => cat().doing === 'sit'), 'it finds something to do')
  s.yaw = Math.atan2(s.x - cat().x, s.z - cat().z)
  s.pitch = .4
  assert.ok(pets.pet(s, H))
  run(1)
  const held = cat()
  run(1)
  assert.deepEqual([cat().x, cat().z], [held.x, held.z])
  assert.ok(cat().petting && !cat().walking)
  assert.equal(pets.purring.name, 'Ryzhik')
  s.yaw += .5
  run(.1)
  assert.equal(pets.purring, null, 'turning away interrupts the purr')
})

// The town as somebody at (x, z) finds it, with every cat about its own business.
function watch(x, z, seed, more) {
  const s = { mode: 'walk', x, z, yaw: 0, pitch: 0, jump: 0, crouch: 0, stairStep: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', ...more }
  const player = walker(town, s, true, H, H), pets = neighbourhoodCats(new T.Scene(), H, roads, dice(seed))
  pets.explore({ open: (a, b) => { const at = player.start(a, b, 0); return !at.error && !at.offset }, level: player.surface })
  return { s, pets }
}

test('two cats that see each other stop and stare, then go their ways', () => {
  const { s, pets } = watch(1204, 60, 4), at = name => pets.locations(s).find(c => c.name === name)
  let stared = 0
  for (const link of [0, 3, 5, 6, 8, 9]) {
    // Two cats, twelve metres apart, walk towards each other along one path.
    pets.hear([[0, link, 1, 40, 0, 400, 1], [2, link, 0, 160, 0, 400, 1]], s, true)
    const still = [0, 0]
    let longest = 0, before = [at('Ryzhik'), at('Dymok')]
    assert.ok(far(...before) > 6)
    for (let i = 0; i < 30 * 25; i++) {
      pets.step(s, tick)
      const now = [at('Ryzhik'), at('Dymok')]
      now.forEach((c, j) => { still[j] = far(c, before[j]) < 1e-9 ? still[j] + tick : 0 })
      if (far(...now) < 8) longest = Math.max(longest, Math.min(...still))
      before = now
    }
    if (longest > 2) stared++
    assert.ok(longest < 14, 'they carry on')
    // By then they do not care about each other any more.
    pets.hear([[0, 1, 1, 0, 0, 400, 1], [2, 2, 1, 0, 0, 400, 1]], s, true)
    for (let i = 0; i < 90 * 5; i++) pets.step(s, .2)
  }
  assert.ok(stared > 1, stared + ' of 6')
})

test('cats speak now and then, softly, from where they are', () => {
  const { s, pets } = watch(1206, 80, 9), times = [], kinds = new Set()
  for (let i = 0; i < 40 * 60 * 20; i++) {
    // Look a different cat up every minute, and keep a few steps away.
    if (i % 1200 === 0) {
      const at = pets.locations(s)[i / 1200 % cats.length]
      s.x = at.x + 6
      s.z = at.z + 2
    }
    pets.step(s, .05)
    for (const { kind, take, x, z } of pets.words) {
      assert.ok(pets.about, 'the cries have been prepared')
      assert.ok(cryKinds.includes(kind) && take < cryTakes && Math.hypot(x - s.x, z - s.z) < 42)
      times.push(i * .05)
      kinds.add(kind)
    }
  }
  assert.ok(times.length > 5 && times.length < 60, times.length + ' cries in forty minutes')
  assert.ok(kinds.size > 1)
  times.slice(1).forEach((t, i) => assert.ok(t - times[i] > 3))

  const at = (x, z, more) => cryHeard({ x, z }, { x: 0, z: 0, yaw: 0 }, more)
  assert.ok(at(1, 0).level < .3 && at(1, 0).level > 3 * at(20, 0).level && at(cryRange + 1, 0) === undefined)
  assert.ok(at(6, 0).pan > .3 && at(-6, 0).pan < -.3 && Math.abs(at(0, 6).pan) < .01)
  assert.ok(at(3, 0, true).level < .5 * at(3, 0).level && at(3, 0, true).dull < 1000)
  assert.equal(cryHeard({ x: 1, z: 0, inside: true }, { x: 0, z: 0, yaw: 0 }, false), undefined)
})

test('a cry has the pitch and the mouth of a cat, and starts and ends in silence', async () => {
  const context = { createBuffer: (_, length, rate) => { const wave = new Float32Array(length); return { duration: length / rate, getChannelData: () => wave } } }
  for (const kind of cryKinds) {
    const takes = []
    for (let take = 0; take < cryTakes; take++) {
      const sound = crySound(context, kind, take)
      if (kind === 'hiss') assert.ok(sound.getChannelData, 'the first hiss can play in the impact frame')
      const buffer = await sound, wave = buffer.getChannelData(0), rate = 24000
      assert.ok(buffer.duration > .35 && buffer.duration < 1.3)
      const peak = wave.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
      assert.ok(peak > .1 && peak < .81, `${kind} ${peak}`)
      assert.ok(Math.abs(wave[0]) < .002 && Math.abs(wave.at(-1)) < .002)
      const energy = hertz => { const f = bandpass(hertz, 2, rate); return wave.reduce((sum, v) => sum + f(v) ** 2, 0) }
      // The body of a meow lies between 500 and 2500 Hz. A hiss is
      // strongest above that band, while the mouth is wide open.
      const body = energy(600) + energy(1200) + energy(2000)
      // The trill starts lower, with the mouth shut.
      assert.ok(energy(130) < (kind === 'trill' ? .08 : .01) * body, kind)
      if (kind === 'hiss') {
        assert.ok(energy(4000) > body && energy(8000) > .1 * body)
        assert.ok(mouthAt(kind, .08) > .9 && mouthAt(kind, .3) > .8)
      } else assert.ok(energy(8000) < .03 * body, kind)
      takes.push(wave.join())
    }
    assert.equal(new Set(takes).size, cryTakes, 'no two takes are alike')
    assert.ok(mouthAt(kind, 0) < .1 && mouthAt(kind, 9) < .2)
  }
  assert.ok(mouthAt('meow', .4 * cries.meow.seconds) > .9 && mouthAt('trill', .2) < .1)
  const steps = [...cryWave('mew', 0)]
  assert.ok(steps.length > 3, 'it is drawn in slices')
})

test('the same glove supports a treat and strokes the forehead between the ears', () => {
  const root = new T.Group(), light = new T.MeshLambertMaterial(), heart = new T.MeshBasicMaterial(), show = petModel(root, light, heart)
  const other = new T.Group()
  petModel(other, light, heart)
  const hand = root.getObjectByProperty('material', light)
  const { position, color } = hand.geometry.attributes
  assert.equal(position, other.getObjectByProperty('material', light).geometry.attributes.position)
  const tint = new T.Color(), palette = () => new Set(Array.from({ length: color.count }, (_, i) => tint.fromBufferAttribute(color, i).getHex()))
  assert.deepEqual(palette(), new Set([trimColor, woolColor, jacketColor(0)]))
  const { fingers } = hand.geometry.userData
  const tips = () => fingers.slice(0, 4).map(({ curve }) => hand.localToWorld(curve.getPoint(1)))
  const back = () => new T.Vector3(0, 0, 1).transformDirection(hand.matrixWorld)
  for (const offer of [.5, 1]) {
    show(0, 0, 0, offer, 'okun', 0, 2)
    root.updateMatrixWorld()
    const food = root.children.find(o => o.isMesh && o.material !== heart)
    assert.ok(food.visible && back().y < -.8)
    assert.ok(tips().some(t => t.y < food.position.y && t.distanceTo(food.position) < .026))
    assert.ok(palette().has(jacketColor(2)))
  }
  const body = new T.Group(), sit = catModel(body, 'ginger', new T.MeshLambertMaterial())
  const head = body.getObjectByName('left ear').parent
  for (let phase = 0; phase < 2 * Math.PI; phase += Math.PI / 4) {
    sit(.78 + phase / 8, 0, .19, 1, phase, 0, 0, 0)
    show(1, phase, .5)
    root.updateMatrixWorld()
    const gap = Math.min(...tips().map(t => t.distanceTo(head.position)))
    assert.ok(back().y > .8 && gap > .088 && gap < .116, [phase, gap])
  }
  assert.ok(palette().has(jacketColor(0)))
  assert.ok(root.getObjectByProperty('material', heart).visible)
  show(0, 0, 1)
  root.traverseVisible(o => assert.ok(!o.isMesh))
})

test('no pose sinks into the ground or comes apart', () => {
  const body = new T.Group(), pose = catModel(body, 'ginger', new T.MeshLambertMaterial()), box = new T.Box3(), part = new T.Box3()
  const calm = { lie: 0, sleep: 0, wash: 0, beat: 0, stretch: 0, tail: 0, mouth: 0, run: 0, crouch: 0, wiggle: 0 }
  const look = (rise, mood, stride = 0, cycle = 0) => {
    pose(1, 0, 0, 0, 0, rise, stride, cycle, 1, 0, { ...calm, ...mood })
    body.updateMatrixWorld(true)
    box.makeEmpty()
    body.traverseVisible(o => { if (o.isMesh && o.material.isMeshLambertMaterial) box.union(part.setFromObject(o, true)) })
    return { low: box.min.y, high: box.max.y, long: box.max.z - box.min.z }
  }
  const sitting = look(0, {}), standing = look(1, {})
  for (const [name, rise, mood, stride] of [['lying', 0, { lie: 1 }], ['asleep', 0, { lie: 1, sleep: 1 }], ['stretching', 1, { stretch: 1 }], ['calling', 0, { mouth: 1 }], ['stalking', 1, { crouch: 1 }], ['ready to spring', 1, { crouch: 1, wiggle: 1 }],
    ...Array.from({ length: 12 }, (_, i) => ['washing', 0, { wash: 1, beat: i * washing / 12 }]), ...Array.from({ length: 10 }, (_, i) => ['trotting', 1, { run: 1 }, 1, i / 10])]) {
    const { low, high } = look(rise, mood, stride)
    // The soft belly of a cat that lies down goes a little into the grass.
    assert.ok(low > -.035 && low < .02, `${name}: ${low}`)
    assert.ok(high > .25 && high < .85, `${name}: ${high}`)
  }
  assert.ok(look(0, { lie: 1 }).high < sitting.high - .1)
  // Behind a bird it is no higher than its ears, and the tail stays down.
  assert.ok(look(1, { crouch: 1 }).high < standing.high - .2 && look(1, { crouch: 1 }).high < .36)
  assert.ok(look(1, { tail: 1 }).high > standing.high && look(1, { tail: -1 }).high < standing.high)
  assert.ok(look(1, { stretch: 1 }).long > standing.long)
})

test('the paws keep to the ground at a trot, two by two', () => {
  const body = new T.Group(), pose = catModel(body, 'ginger', new T.MeshLambertMaterial())
  const mood = { lie: 0, sleep: 0, wash: 0, beat: 0, stretch: 0, tail: 0, mouth: 0, run: 1 }
  const paws = ['hindRight', 'foreRight', 'hindLeft', 'foreLeft'].map(name => body.getObjectByName(name))
  for (let i = 0; i < 100; i++) {
    body.position.z = trotLength * i / 100
    pose(0, 0, 0, 0, 0, 1, 1, i / 100, 1, 0, mood)
    const up = paws.map(p => p.position.y > 1e-6)
    assert.equal(up[0], up[3])
    assert.equal(up[1], up[2])
  }
  assert.ok(trotLength > 1.5 * strideLength)
})

for (const seed of [1, 2, 3, 4]) test('friends see the same visit and hear the same cries, ' + seed, t => {
  t.mock.method(Math, 'random', dice(seed))
  const home = cats[0], S = (x, z, more) => ({ mode: 'walk', x: home.x + x, z: home.z + z, yaw: 0, pitch: 0, jump: 0, stairStep: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', ...more })
  const h = S(24, -18), g = S(3, 2.5), player = walker(town, h, true, H, H)
  const land = { open: (x, z) => { const at = player.start(x, z, 0); return !at.error && !at.offset }, level: player.surface }
  const [host, guest] = [1, 2].map(() => neighbourhoodCats(new T.Scene(), H, roads))
  host.explore(land)
  guest.explore(land)
  const as = (p, slot) => ({ x: p.x, z: p.z, yaw: p.yaw, y: H(p.x, p.z), slot })
  const at = (town, s) => town.locations(s).find(c => c.name === 'Ryzhik')
  let next = 0, soon = 0, visited = 0, spared = 0, worst = 0
  const heard = [[], []]
  for (const text of host.news()) guest.hear(readCats(text), g, true)
  for (let i = 0; i < 30 * 150; i++) {
    // The guest stands, walks off and stands again.
    const t = i * tick
    if (t > 40 && t < 45 && land.open(g.x + .05, g.z - .116)) {
      g.x += .05
      g.z -= .116
    }
    host.step(h, tick, [as(g, 1)], true)
    const before = guest.at(0)
    guest.step(g, tick, [as(h, 0)], false)
    assert.ok(far(before, guest.at(0)) < 3.6 * tick, 'a guest walks every step back to the street')
    next -= tick
    soon -= tick
    if (next < 0 || host.stirred || (soon < 0 && host.visiting)) {
      const news = host.news(next >= 0)
      if (!news.length) spared++
      for (const text of news) {
        const list = readCats(text)
        assert.ok(list, text)
        guest.hear(list, g, false)
      }
      soon = .2
      if (next < 0) next = 1
    }
    for (const [k, town] of [host, guest].entries()) for (const w of town.words) if (Math.hypot(w.x - g.x, w.z - g.z) < 20 && Math.hypot(w.x - h.x, w.z - h.z) < 40) heard[k].push([w.kind, w.take, w.voice, w.pitch, w.bend])
    if (host.visiting) visited++
    if (t > 2) worst = Math.max(worst, far(at(host, h), at(guest, g)))
  }
  assert.ok(visited > 200, 'the cat visits the guest: ' + visited)
  assert.ok(spared > 20, 'nothing to say while it sits there: ' + spared)
  assert.ok(worst < 2.4, 'never far apart: ' + worst.toFixed(2))
  assert.ok(far(at(host, h), at(guest, g)) < 1.2)
  assert.ok(heard[0].length)
  assert.deepEqual(heard[1], heard[0])
})

test('when the host leaves in the middle of a visit, the cat finds its own way back', t => {
  t.mock.method(Math, 'random', dice(1))
  const home = cats[0], s = { mode: 'walk', x: home.x + 3, z: home.z + 2.5, yaw: 0, pitch: 0, jump: 0, stairStep: 0, season: 1, weather: 'clear', timeOfDay: 'daytime' }
  const player = walker(town, s, true, H, H), [host, guest] = [1, 2].map(() => neighbourhoodCats(new T.Scene(), H, roads))
  for (const town of [host, guest]) town.explore({ open: (x, z) => { const at = player.start(x, z, 0); return !at.error && !at.offset }, level: player.surface })
  const at = town => town.locations(s).find(c => c.name === 'Ryzhik')
  for (let i = 0, after = 0; i < 30 * 60 && after < 30 * 6; i++) {
    host.step(s, tick)
    if (host.visiting) after++
  }
  for (const text of host.news()) guest.hear(readCats(text), s, true)
  assert.ok(host.visiting && guest.visiting && far(at(host), at(guest)) < .2)
  let last = at(guest)
  for (let i = 0; i < 30 * 200 && guest.visiting; i++) {
    guest.step(s, tick)
    const now = at(guest)
    assert.ok(far(now, last) < 3.6 * tick)
    last = now
  }
  assert.ok(!guest.visiting)
})

test('word of a visit is short, and nonsense is turned away', () => {
  const row = '1,2,1,0,0,0,5,2,31,62345,40123'
  assert.deepEqual(readCats(row)[0].slice(7), [2, 31, 62345, 40123])
  assert.ok(readCats('1,2,1,0,0,0,5') && readCats('1,2,1,0,0,0,5,3,0'))
  for (const bad of ['1,2,1,0,0,0,5,2', '1,2,1,0,0,0,5,16,0', '1,2,1,0,0,0,5,2,1000', row + ',1', '1,2,1,0,0,0,5,2,31,62345', '1,2,1,0,0,0,5,2,31,-5,3', '1,2,1,0,0,0,5,2,31,999999,3'])
    assert.equal(readCats(bad), undefined, bad)
})

test('a cat has its mouth free when it speaks', () => {
  let spoken = 0
  for (const [name, seed] of [['Ryzhik', 1], ['Ryzhik', 2], ['Marusya', 3], ['Marusya', 7], ['Persik', 5], ['Persik', 6]]) {
    const { cat, comes, run, said } = meet(name, 3, 2.5, { seed })
    assert.ok(comes())
    let before = said.length
    run(35, () => {
      if (said.length > before) {
        spoken++
        assert.ok(!['wash', 'doze'].includes(cat().doing), cat().doing)
      }
      before = said.length
    })
  }
  assert.ok(spoken > 2, 'they ask for attention: ' + spoken)
})

// Real birds beside the real streets, and one cat to watch.
function yard(name, seed, more) {
  const life = flocks({ beside: besideWays(new Set([...catPaths(cats).values()].flat())), where: () => 'yard', water: () => null, ground: H, random: dice(seed + 90) })
  const met = meet(name, 18, 14, { seed, ...more })
  const open = (x, z) => { const at = met.player.start(x, z, 0); return !at.error && !at.offset }
  life.explore({ open, level: met.player.surface })
  met.pets.explore({ prey: life.prey })
  const fly = () => { life.step(met.s, tick, [], 0, met.pets.prowling) }
  return { ...met, life, fly }
}

test('small birds feed beside the streets of the cats, in the same places for everybody', () => {
  const ways = [...new Set([...catPaths(cats).values()].flat())], spots = besideWays(ways)
  assert.ok(spots.length > 30 && spots.length < 90, String(spots.length))
  assert.deepEqual(besideWays(ways), spots)
  assert.equal(new Set(spots.map(p => p.id)).size, spots.length)
  for (const p of spots) {
    assert.ok(p.count > 1 && p.count < 6 && p.kinds.at(-1) === 'sparrow')
    for (const [x, z] of p.sides) assert.ok(far({ x, z }, p) > 3.4 && far({ x, z }, p) < 7.1)
    assert.ok(spots.every(o => o === p || far(o, p) >= 20))
  }
})

test('a cat creeps up on a bird, springs too late and goes home again', () => {
  let hunts = 0, sprung = 0, watched = 0
  for (const [name, seed] of [['Marusya', 1], ['Marusya', 2], ['Persik', 1], ['Persik', 2], ['Persik', 4]]) {
    const { pets, cat, run, life, fly, said } = yard(name, seed)
    let was = cat(), since = 0, quick = 0, words = 0, before = 0
    run(480, () => {
      fly()
      const now = cat(), pace = far(now, was) / tick
      if (was.doing === 'stalk') assert.ok(before - pace < 1.2, `it lands instead of stopping dead from ${before.toFixed(1)} m/s`)
      before = pace
      if (now.doing === 'stalk') {
        if (was.doing !== 'stalk') { hunts++; since = quick = 0; words = said.length }
        since += tick
        quick = Math.max(quick, pace)
        // It keeps quiet, and not one feather is hurt.
        assert.ok(since < 40, 'it gives up in the end')
        for (const b of life.list) if (b.mode === 'stand') assert.ok(Math.hypot(b.x - now.x, b.z - now.z) > .4, b.kind)
      } else if (was.doing === 'stalk') {
        if (quick > 2) sprung++
        assert.equal(now.doing, 'sit')
        watched++
      }
      was = now
    })
    // Afterwards it finds its way back to its street.
    for (let i = 0; i < 90 && cat().visiting; i++) run(1, fly)
    assert.ok(!cat().visiting, name)
  }
  assert.ok(hunts >= 5, 'hunts: ' + hunts)
  assert.ok(sprung >= 2 && sprung <= watched, `springs: ${sprung} of ${hunts}`)
})

test('lively cats hunt and lazy ones look on, and nobody hunts while visiting', () => {
  const { Metel, Marusya, Ryzhik, Sonya, Plyushka } = natures
  assert.ok(keen(Metel) > keen(Ryzhik) && keen(Ryzhik) > 10 * keen(Sonya) && keen(Plyushka) < .01)
  const { s, pets, cat, comes, run, home } = meet('Marusya', 3, 2.5, { seed: 3 })
  // A bird that never flies, right beside the person.
  const bird = { x: s.x + 1, z: s.z + 2, y: 0, yaw: 0, mode: 'stand', kind: 'sparrow' }
  assert.ok(comes())
  pets.explore({ prey: () => bird })
  run(12, () => assert.notEqual(cat().doing, 'stalk'))
  assert.ok(home)
})

test('birds let a cat creep up, and are off when it runs', () => {
  const at = cat => {
    const s = { mode: 'walk', season: 1, weather: 'clear', timeOfDay: 'daytime', x: 40, z: 0, yaw: 0, crouch: 0 }
    const life = flocks({ beside: [{ kinds: ['sparrow'], x: 0, z: 0, sides: [[0, 0]], id: 'c0.0', seed: .4, count: 1 }], where: x => Math.abs(x) < 3 ? 'yard' : undefined, water: () => null, ground: () => 0, random: dice(4) })
    life.step(s, tick, [], 0)
    const [bird] = life.list
    assert.equal(bird.kind, 'sparrow')
    assert.equal(life.prey(1, 1, 12), bird)
    assert.equal(life.prey(1, 1, .5), null)
    for (let i = 0; i < 20; i++) life.step(s, tick, [], 0, [{ x: bird.x + cat.off, z: bird.z, ...cat }])
    return bird.mode
  }
  assert.equal(at({ off: 1.3, pace: .3, low: true }), 'stand')
  assert.equal(at({ off: .7, pace: .3, low: true }), 'fly')
  assert.equal(at({ off: 1.3, pace: .8, low: false }), 'fly')
  assert.equal(at({ off: 3, pace: 2.8, low: false }), 'fly')
  assert.equal(at({ off: 3, pace: .8, low: false }), 'stand')
  assert.equal(at({ off: 1.2, pace: 0, low: false }), 'stand')
})

test('stroked behind a bird, it forgets the hunt and still finds the way back', () => {
  for (const seed of [2, 5, 8]) {
    const { s, pets, cat, run, home } = meet('Marusya', 18, 14, { seed })
    // One that turns up five metres away, now on this side and now on that.
    let bird = null, asked = 0
    pets.explore({ prey: (x, z) => bird = { x: x + 5 * Math.sin(++asked), z: z + 5 * Math.cos(asked), y: 0, yaw: 0, mode: 'stand', kind: 'sparrow' } })
    assert.ok(run(120, () => cat().doing !== 'stalk'), 'it sets off')
    run(1.5)
    // Whoever creeps up on the cat can stroke it.
    const c = cat()
    Object.assign(s, { x: c.x + .9, z: c.z + .4 })
    s.yaw = Math.atan2(s.x - c.x, s.z - c.z)
    s.pitch = .5
    assert.ok(pets.pet(s, H))
    pets.explore({ prey: null })
    run(5)
    assert.notEqual(cat().doing, 'stalk')
    Object.assign(s, { x: home.x + 40, z: home.z + 40 })
    for (let i = 0; i < 90 && cat().visiting; i++) run(1)
    assert.ok(!cat().visiting)
  }
})

test('a friend is walked round once, or past where there is a wall, and the cat ends up in front', () => {
  let rounds = 0, passes = 0
  for (const [name, seed] of [['Ryzhik', 1], ['Ryzhik', 2], ['Ryzhik', 3], ['Ryzhik', 4], ['Marusya', 3], ['Marusya', 5], ['Persik', 5], ['Persik', 6], ['Persik', 7]]) {
    const { s, cat, comes, run } = meet(name, 3, 2.5, { seed })
    // They look at the cat as it comes.
    s.yaw = .8
    assert.ok(comes(), name + seed)
    let turned = 0, way = 0, close = 9, before = cat()
    run(14, () => {
      const c = cat(), a = Math.atan2(before.x - s.x, before.z - s.z), b = Math.atan2(c.x - s.x, c.z - s.z), by = Math.atan2(Math.sin(b - a), Math.cos(b - a))
      turned += by
      way += Math.abs(by)
      close = Math.min(close, c.distance)
      before = c
    })
    assert.ok(close > .36, 'not through the legs: ' + close.toFixed(2))
    if (way < 1.5) continue
    if (Math.abs(turned) > 2.6) rounds++
    else passes++
    assert.ok(way < 7.5, 'once is enough: ' + way.toFixed(1))
    const c = cat(), front = Math.cos(Math.atan2(c.x - s.x, c.z - s.z) - s.yaw - Math.PI)
    assert.ok(front > .8 && c.distance > .8 && c.distance < 1.2, `${name}: ${front.toFixed(2)}, ${c.distance.toFixed(2)}`)
  }
  assert.ok(rounds >= 2 && passes >= 2, `rounds: ${rounds}, passes: ${passes}`)
})

test('every fish interests a cat, and so does somebody with a rod', () => {
  for (const id of fishIds) assert.ok(offered({ food: id, foodLeft: 1 }), id)
  assert.ok(angling({ food: rodId }) && !angling({ food: 'okun' }) && !offered({ food: rodId, foodLeft: 1 }))
  // A shy one comes for that too, but only a fish makes it plead.
  const words = food => {
    const { pets, run, said, s } = meet('Sima', 3, 2.5, { seed: 4, food, foodLeft: 1 })
    let near = 0
    run(70, () => { near += pets.visiting })
    return [near > 0, said.filter(w => w.kind === 'plea' || w.said === 'plea').length, s]
  }
  assert.ok(!words(undefined)[0])
  assert.ok(words(rodId)[0] && words('shchuka')[0])
})

test('friends see a cat creep, and a pose that their page does not know is a cat that sits', () => {
  const home = cats.find(c => c.name === 'Marusya'), index = cats.indexOf(home)
  const { s, pets, cat, run } = meet('Marusya', 6, 5)
  run(1)
  const send = act => pets.hear(readCats(`${index},${pets.news()[0].split(';').find(t => t.startsWith(index + ',')).split(',').slice(1, 7).join()},${act},0,${50000 + Math.round(10 * cat().x)},${50000 + Math.round(10 * cat().z)}`), s)
  send(stalk)
  pets.step(s, tick, [], false)
  assert.equal(cat().doing, 'stalk')
  assert.ok(acts.length < 16)
  send(15) // Highest pose allowed on the wire.
  pets.step(s, tick, [], false)
  assert.equal(cat().doing, 'sit')
  assert.ok(springs > 1)
})

test('paws find the paving that is drawn above the soil', () => {
  const scene = new T.Scene(), sheet = (y, size, data, own = {}) => {
    const m = new T.Mesh(new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2).translate(0, y, 0), new T.MeshLambertMaterial())
    Object.assign(m.material.userData, data)
    Object.assign(m.userData, own)
    scene.add(m)
  }
  sheet(2, 60, { terrain: true })
  sheet(2.08, 10, { pavement: true })
  sheet(2.044, 4, {}, { ground: true })
  // A bench is no ground.
  sheet(2.4, 2, {})
  let clock = 0
  const at = groundSheets(scene, () => clock)
  // Measured bit by bit: nothing is known at first, and never twice in one frame.
  let asked = 0
  while (at(3, 2, 3) === undefined && asked++ < 99) clock += 16
  assert.ok(asked < 99)
  assert.ok(Math.abs(at(3, 2, 3) - 2.08) < 1e-6)
  assert.ok(Math.abs(at(20, 2, 3) - 2) < 1e-6)
  assert.ok(Math.abs(at(.5, 2, .5) - 2.08) < 1e-6)
  // On a step above it the paws stay on the step.
  assert.equal(at(4, 2.3, 4), 2.3)
  // Somebody up on a roof has asked first, and those below still learn where the paving is.
  assert.equal(at(3.6, 3.1, 3.6), 3.1)
  assert.ok(Math.abs(at(3.6, 2, 3.6) - 2.08) < 1e-6)
  // The pitch is ground as well.
  const field = new T.Scene()
  const turf = new T.Mesh(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2).translate(0, .044, 0), new T.MeshLambertMaterial())
  turf.userData.ground = true
  field.add(turf)
  const pitch = groundSheets(field, () => clock += 16)
  while (pitch(1, 0, 1) === undefined);
  assert.ok(Math.abs(pitch(1, 0, 1) - .044) < 1e-6)
})

test('a cat off its street stands on what is drawn there, as soon as that is known', () => {
  let known = false
  const { pets, s, cat, comes, run, player } = meet('Marusya', 3, 2.5, { seed: 3 })
  pets.explore({ drawn: (x, y) => known ? y + .044 : undefined })
  assert.ok(comes())
  run(6)
  const low = cat().y - player.surface(cat().x, cat().z)
  known = true
  run(1.5)
  const high = cat().y - player.surface(cat().x, cat().z)
  assert.ok(Math.abs(high - .044) < .004, `${low.toFixed(3)} then ${high.toFixed(3)}`)
})

test('small birds stand on the paving too', () => {
  const s = { mode: 'walk', season: 1, weather: 'clear', timeOfDay: 'daytime', x: 40, z: 0, yaw: 0, crouch: 0 }
  const life = flocks({ beside: [{ kinds: ['sparrow'], x: 0, z: 0, sides: [[0, 0]], id: 'c0.0', seed: .4, count: 3 }], where: () => 'yard', water: () => null, ground: () => 0, random: dice(4) })
  life.explore({ open: () => true, level: () => 1, drawn: (x, y) => y + .08 })
  for (let i = 0; i < 300; i++) {
    life.step(s, tick, [], 0)
    for (const b of life.list) if (b.mode === 'stand') assert.ok(b.y >= 1.08 - 1e-9 && b.y < 1.2, String(b.y))
  }
  assert.ok(life.list.length >= 3)
})

test('when the weather or the hour drives the birds away, the cat gives up at once', () => {
  for (const [name, seed, change] of [['Marusya', 1, { timeOfDay: 'night' }], ['Persik', 2, { weather: 'rain' }]]) {
    const { s, pets, cat, run, life, fly } = yard(name, seed)
    let bird
    pets.explore({ prey: (x, z, reach) => bird = life.prey(x, z, reach) })
    assert.ok(run(480, () => { fly(); return cat().doing !== 'stalk' }), 'it sets off')
    assert.ok(bird && !bird.gone)
    Object.assign(s, change)
    fly()
    assert.ok(bird.gone)
    run(.2, fly)
    assert.equal(cat().doing, 'sit', name)
  }
})

test('a bird behind a wall is watched, not run after', () => {
  const { s, pets, cat, run, player } = meet('Marusya', 18, 14, { seed: 5 })
  let wall = false
  const bird = { y: 0, yaw: 0, mode: 'stand', kind: 'sparrow' }
  pets.explore({
    open: (x, z) => { const at = player.start(x, z, 0); return !at.error && !at.offset && !(wall && Math.hypot(x - bird.x, z - bird.z) < .8) },
    prey: (x, z) => Object.assign(bird, { x: x + 5, z: z + 1 }),
  })
  assert.ok(run(120, () => cat().doing !== 'stalk'), 'it sets off')
  wall = true
  const at = { ...bird }
  pets.explore({ prey: null })
  assert.ok(run(3, () => cat().doing === 'stalk'))
  run(2.2)
  const c = cat(), turn = Math.atan2(at.x - c.x, at.z - c.z) - c.heading
  assert.equal(c.doing, 'sit')
  assert.ok(Math.cos(turn) > .8, Math.cos(turn).toFixed(2))
})
