import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { walker } from '../src/walk.js'
import { catPurr } from '../src/ambience.js'
import { cats, visitors, albumCats, neighbourhoodCats } from '../src/cats.js'
import { hiders } from '../src/hiders.js'
import { catPaths } from '../src/catPaths.js'
import { catModel, strideLength } from '../src/catModel.js'
import { album, pocket } from '../src/pocket.js'
import { roadIndex } from '../src/roads.js'
import { periods, skies } from '../src/conditions.js'
import { atmosphere, outdoorMaterials } from '../src/atmosphere.js'
import { sampler } from '../src/landscape.js'
import { readTown, readHeights } from './townData.mjs'

const town = readTown()
const H = sampler(readHeights())

test('visitor locations and pet prompts follow all season, weather and time combinations', () => {
  const pets = neighbourhoodCats(new THREE.Scene(), H)
  const regulars = cats.map(c => c.name)
  assert.equal(new Set(albumCats.map(c => c.name)).size, 27)
  for (const season of [0, 1, 2, 3]) for (const weather of skies) for (const timeOfDay of periods) {
    const s = { mode: 'walk', x: 0, z: 0, season, weather, timeOfDay }
    const expected = [...regulars]
    if (timeOfDay === 'night') expected.push('Luna', 'Iskra', 'Nochka')
    if (timeOfDay === 'evening') expected.push('Iskra')
    if (season === 3) expected.push('Snezhok', 'Plyushka')
    if (weather === 'rain' || weather === 'thunderstorm') expected.push('Kaplya')
    if (weather === 'mist') expected.push('Tuman')
    if (timeOfDay === 'morning' || timeOfDay === 'evening') expected.push('Luchik')
    if (timeOfDay === 'night' && weather === 'snow') expected.push('Metel')
    pets.step(s, 0)
    assert.deepEqual(pets.locations().map(c => c.name), expected)
    for (const c of visitors) {
      const place = pets.locations().find(cat => cat.name === c.name) ?? c
      const here = { ...s, x: place.x, z: place.z + 1, yaw: 0, pitch: .45 }
      assert.equal(pets.action(here, H)?.name === c.name, expected.includes(c.name))
    }
  }
})

test('the same two visitors take a second walk by the wire at dusk and keep their original haunts', () => {
  const pets = neighbourhoodCats(new THREE.Scene(), H)
  const s = { mode: 'walk', season: 1, timeOfDay: 'evening', weather: 'clear', x: 1251.4, z: 202.8, yaw: 0, pitch: .5 }
  const places = () => Object.fromEntries(pets.locations().map(c => [c.name, c]))
  pets.step(s, .01)
  assert.equal(places().Iskra.x, 1251.4)
  assert.equal(places().Luchik.x, 1246.3)
  assert.ok(pets.pet(s, H))
  s.timeOfDay = 'night'
  pets.step(s, .01)
  assert.ok(!pets.petting && !places().Luchik)
  assert.equal(places().Iskra.x, visitors.find(c => c.name === 'Iskra').x)
  s.timeOfDay = 'morning'
  pets.step(s, .01)
  assert.equal(places().Luchik.x, visitors.find(c => c.name === 'Luchik').x)
})

test('a visiting cat leaves cleanly mid-stroke and can roam and be petted on its next visit', () => {
  const scene = new THREE.Scene()
  const pets = neighbourhoodCats(scene, H, roadIndex(town.roads), () => .31)
  const c = visitors.find(cat => cat.name === 'Metel')
  const s = { mode: 'walk', x: c.x, z: c.z + 1.2, yaw: 0, pitch: .6, timeOfDay: 'night', season: 3, weather: 'clear' }
  const draw = () => pets.draw(s, 1, new THREE.Vector3(s.x, H(s.x, s.z) + 1.77, s.z), new THREE.Vector3(), 68, false, 1.6)
  assert.equal(draw(), 68)
  assert.equal(scene.children.length, 0)
  s.weather = 'snow'
  pets.step(s, .01)
  assert.ok(pets.pet(s, H))
  pets.step(s, 1)
  assert.ok(draw() < 68)
  const model = scene.children.find(o => o.position.x === c.x && o.position.z === c.z)
  assert.ok(model.visible)
  s.timeOfDay = 'morning'
  pets.step(s, .01)
  assert.equal(draw(), 68)
  assert.ok(!model.visible && !pets.petting && !pets.pet(s, H))
  assert.notEqual(pets.status(s, H)?.name, c.name)
  s.timeOfDay = 'night'
  pets.step(s, .01)
  draw()
  assert.ok(model.visible && pets.pet(s, H))
  const far = { ...s, x: 0, z: 0 }
  for (let i = 0; i < 160; i++) pets.step(far, .1)
  const at = () => pets.locations().find(o => o.name === c.name)
  const pos = at()
  assert.ok(Math.hypot(pos.x - c.x, pos.z - c.z) > 4)
  pets.step({ ...far, season: 1 }, 0)
  assert.deepEqual(at(), pos)
  pets.step({ ...far, weather: 'mist' }, .1)
  assert.equal(at(), undefined)
  pets.step(s, .01)
  assert.deepEqual(at(), { name: c.name, x: c.x, z: c.z })
})

test('legacy sightings without strokes do not reveal portraits or complete either collection', () => {
  let data = JSON.stringify({ seen: albumCats.map(c => c.name), petted: ['Ryzhik', 'Nyusha', 'Luna'],
    earned: ['pet', 'cats', 'visitors', 'bench'], steps: 312 })
  const storage = () => ({ getItem: () => data, setItem: (_, text) => { data = text } })
  const bag = pocket(undefined, storage)
  assert.deepEqual([...bag.seen], ['Ryzhik', 'Nyusha', 'Luna'])
  assert.deepEqual([...bag.earned], ['pet', 'bench'])
  bag.petCat('Busya')
  const saved = pocket(undefined, storage)
  assert.deepEqual([...saved.seen], ['Ryzhik', 'Busya', 'Nyusha', 'Luna'])
  assert.equal(saved.steps, 312)
  assert.deepEqual(JSON.parse(data).seen, JSON.parse(data).petted)
})

test('visitor hearts and their achievement survive a reload alongside the original cat collection', () => {
  const locals = cats.map(c => c.name)
  let data = JSON.stringify({ seen: locals, petted: locals, earned: ['cats', 'pet'] })
  const awards = []
  const store = () => ({ getItem: () => data, setItem: (_, text) => { data = text } })
  const bag = pocket(id => awards.push(id), store)
  for (const cat of visitors) {
    assert.ok(album[cat.name])
    assert.deepEqual(awards, [])
    bag.petCat(cat.name)
  }
  const saved = pocket(id => awards.push(id), store)
  saved.petCat(visitors[0].name)
  assert.deepEqual(awards, ['visitors'])
  assert.deepEqual([...saved.petted], [...locals, ...visitors.map(c => c.name)])
  assert.ok(saved.earned.has('cats') && saved.earned.has('visitors'))
  assert.equal(saved.seen.size, 17)
})

test('the cats are reachable from the street and petting never moves the walker', () => {
  const player = walker(town, {}, true, H)
  assert.equal(new Set(cats.map(c => c.name)).size, cats.length)
  for (const c of cats) {
    const scene = new THREE.Scene()
    const neighbourhood = neighbourhoodCats(scene, H)
    assert.deepEqual(player.start(c.x, c.z, 0), { x: c.x, z: c.z })
    const s = { mode: 'walk', x: c.x + 1.39 * Math.sin(c.yaw), z: c.z + 1.39 * Math.cos(c.yaw),
      yaw: c.yaw, pitch: 0.6, jump: 0 }
    assert.equal(neighbourhood.action(s, H)?.name, c.name)
    for (const off of [{ yaw: c.yaw + Math.PI }, { swimming: true }, { jump: 1 },
      { mode: 'map' }, { z: c.z + 2.1 }]) {
      assert.equal(neighbourhood.pet({ ...s, ...off }, H), false)
    }
    assert.equal(neighbourhood.pet(s, (x, z) => H(x, z) + 3), false)
    const before = { ...s }
    assert.ok(neighbourhood.pet(s, H))
    assert.equal(neighbourhood.pet(s, H), false)
    neighbourhood.step(s, 1.1)
    assert.ok(neighbourhood.status(s, H).petting)
    const draw = aspect => neighbourhood.draw(s, 1.1, new THREE.Vector3(s.x, H(s.x, s.z) + 1.77, s.z),
      new THREE.Vector3(), 68, false, aspect)
    assert.ok(draw(0.46) > draw(1.6))
    const neighbours = [...cats, ...hiders.filter(cat => cat.room === undefined)].filter(cat => Math.hypot(cat.x - s.x, cat.z - s.z) < 42)
    assert.equal(scene.children.filter(o => o.visible).length, neighbours.length)
    neighbourhood.step(s, 2)
    assert.ok(neighbourhood.status(s, H).canPet)
    assert.deepEqual(s, before)
    for (const off of [{ x: s.x + 0.4 }, { pitch: 0 }, { mode: 'map' }, { jump: 0.1 }]) {
      assert.ok(neighbourhood.pet(s, H))
      neighbourhood.step({ ...s, ...off }, 0.1)
      assert.equal(neighbourhood.petting, false)
    }
  }
})

test('outdoor cats start in distinct areas with room to approach and routes to roam', () => {
  const player = walker(town, {}, true, H)
  const exits = catPaths(cats)
  const outside = [...cats, ...visitors]
  for (const [i, c] of outside.entries()) {
    const x = c.x + 1.39 * Math.sin(c.yaw), z = c.z + 1.39 * Math.cos(c.yaw)
    assert.deepEqual(player.start(x, z, 0), { x, z }, c.name)
    assert.ok(exits.has(c.site || c.name), c.name)
    for (const other of outside.slice(i + 1)) {
      const separation = Math.hypot(c.x - other.x, c.z - other.z)
      assert.ok(separation > (c.when || other.when ? 75 : 200), c.name + ' and ' + other.name)
    }
  }
})

test('all cat routes stay on walkable ground, including the corners', () => {
  const player = walker(town, {}, true, H)
  const exits = catPaths(cats)
  for (const { path, length, from, to } of new Set([...exits.values()].flat())) {
    const samples = Math.ceil(length * 5)
    for (let i = 0; i <= samples; i++) {
      const { x, z } = path.getPointAt(i / samples)
      assert.ok(!player.start(x, z, 0).error, `${from} to ${to} at ${x}, ${z}`)
    }
  }
})

test('all eight cats explore offscreen, rest and can be found again away from home', () => {
  const scene = new THREE.Scene()
  const pets = neighbourhoodCats(scene, H, roadIndex(town.roads), () => 0.41)
  const far = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
  const records = cats.map(() => ({ travel: 0, reach: 0, rest: false }))
  let last = pets.locations()
  for (let tick = 0; tick < 3600; tick++) {
    assert.equal(pets.step(far, 0.1), false)
    const current = pets.locations()
    current.forEach(({ x, z, name }, i) => {
      const delta = Math.hypot(x - last[i].x, z - last[i].z)
      const away = Math.hypot(x - cats[i].x, z - cats[i].z)
      assert.ok(delta < 0.13, `${name} jumped ${delta}`)
      const record = records[i]
      record.travel += delta
      record.reach = Math.max(record.reach, away)
      if (!delta && away > 8) record.rest = true
    })
    last = current
  }
  assert.equal(scene.children.length, 0)
  pets.step({ ...far, mode: 'map' }, 1)
  assert.deepEqual(pets.locations(), last)
  for (const [i, { travel, reach, rest }] of records.entries()) {
    const { x, z, name } = last[i]
    assert.ok(reach > 20 && travel > 100 && rest, name)
    const visitor = { ...far, x, z }
    const cat = pets.status(visitor, H)
    assert.equal(cat.name, name)
    assert.ok(cat.y >= H(x, z) && cat.y <= H(x, z) + 0.115)
    assert.ok(pets.pet(visitor, H), name)
    pets.step({ ...visitor, mode: 'map' }, 0.1)
  }
})

test('a roaming cat can choose different streets at the same junction', () => {
  function walk(choice) {
    const pets = neighbourhoodCats(new THREE.Scene(), H, undefined, () => choice)
    const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0 }
    for (let i = 0; i < 2000; i++) pets.step(s, 0.1)
    return pets.locations()[0]
  }
  const left = walk(0), right = walk(0.99)
  assert.ok(Math.hypot(left.x - right.x, left.z - right.z) > 30)
})

test('each cat paw plants once per stride, holds its ground and clears the other paws', () => {
  const body = new THREE.Group()
  const pose = catModel(body, 'ginger', new THREE.MeshLambertMaterial())
  const paws = ['hindRight', 'foreRight', 'hindLeft', 'foreLeft'].map(name => body.getObjectByName(name))
  const landings = []
  let previous = []
  for (let i = 0; i <= 100; i++) {
    const cycle = i / 100
    body.position.z = strideLength * cycle
    pose(cycle / 2, 0, 0, 0, 0, 1, 1, cycle)
    const feet = paws.map(p => p.getWorldPosition(new THREE.Vector3()))
    assert.ok(feet.filter(p => p.y < 1e-8).length >= 2)
    for (const [j, foot] of feet.entries()) {
      assert.ok(foot.y >= 0 && foot.y <= 0.045)
      if (i && foot.y < 1e-8) {
        if (previous[j].y >= 1e-8) landings.push(paws[j].name)
        else assert.ok(foot.distanceTo(previous[j]) < 1e-6)
      }
      if (j % 2) assert.ok(foot.distanceTo(feet[j - 1]) > 0.095)
    }
    previous = feet
  }
  assert.deepEqual(landings, ['foreRight', 'hindLeft', 'foreLeft', 'hindRight'])
})

test('a nearby cat eases into its first bend at a similar pace across frame rates', () => {
  const walk = fps => {
    const pets = neighbourhoodCats(new THREE.Scene(), H, undefined, () => 0.41)
    const s = { mode: 'walk', x: 1203.37, z: 88.55, yaw: 0, pitch: 0.45 }
    let last = cats[0], previousSpeed = 0
    for (let frame = 0; frame < 5 * fps; frame++) {
      pets.step(s, 1 / fps)
      const cat = pets.status(s, H)
      const speed = fps * Math.hypot(cat.x - last.x, cat.z - last.z)
      assert.ok(speed < 0.95 && Math.abs(speed - previousSpeed) < 0.2)
      if (speed > 0.4) assert.ok(pets.closeMotion)
      previousSpeed = speed
      last = cat
    }
    assert.ok(last.x < cats[0].x - 1.4)
    pets.step({ ...s, yaw: Math.PI }, 1 / fps)
    assert.equal(pets.closeMotion, false)
    return last
  }
  const low = walk(30), high = walk(120)
  assert.ok(Math.hypot(high.x - low.x, high.z - low.z) < 0.075)
})

test('preloaded cats skip hidden poses and refresh on the first frame back', () => {
  const scene = new THREE.Scene()
  scene.matrixAutoUpdate = false
  const pets = neighbourhoodCats(scene, H)
  const [cat] = pets.furnish(), body = cat.children[0]
  const home = cats[0]
  const s = { mode: 'walk', x: home.x + 1, z: home.z + 1, yaw: home.yaw, pitch: 0.7 }
  function draw() {
    pets.draw(s, 0, new THREE.Vector3(s.x, 2, s.z), new THREE.Vector3(), 60, false, 1)
    scene.updateMatrixWorld()
  }
  draw()
  assert.ok(cat.visible)
  const before = body.matrixWorld.clone()
  s.x += 1000
  draw()
  assert.ok(!cat.visible)
  cat.position.x += 2
  draw()
  assert.ok(body.matrixWorld.equals(before))
  scene.updateMatrixWorld(true)
  assert.ok(!body.matrixWorld.equals(before))
  s.x -= 1000
  draw()
  assert.ok(cat.visible)
  assert.ok(body.matrixWorld.equals(before))
})

test('a moving cat can be petted on the spot, then continues its walk', () => {
  const scene = new THREE.Scene()
  const pets = neighbourhoodCats(scene, H)
  const home = cats[0]
  const s = { mode: 'walk', x: home.x + 0.86, z: home.z + 1.09, yaw: home.yaw, pitch: 0.7 }
  function advance(frames) {
    for (let i = 0; i < frames; i++) pets.step(s, 1 / 60)
    return pets.status(s, H)
  }
  const cat = advance(206)
  assert.ok(cat.walking && cat.canPet && cat.x < home.x - 0.1)
  pets.draw(s, 3.43, new THREE.Vector3(s.x, cat.y + 1.7, s.z), new THREE.Vector3(), 60, false, 1)
  assert.deepEqual(scene.children[0].position.toArray(), [cat.x, cat.y, cat.z])
  assert.ok(pets.pet(s, H))
  const held = advance(92)
  assert.ok(held.petting && !held.walking && !held.canPet)
  assert.deepEqual([held.x, held.z], [cat.x, cat.z])
  assert.ok(advance(112).canPet)
  const next = advance(280)
  assert.ok(next.walking && next.x < cat.x - 0.2)
  s.mode = 'map'
  assert.equal(advance(360), null)
  s.mode = 'walk'
  assert.deepEqual(pets.status(s, H), next)
})

test('a cat turns back if a walker is standing in its way', () => {
  const pets = neighbourhoodCats(new THREE.Scene(), H)
  const s = { mode: 'walk', x: cats[0].x - 1.37, z: cats[0].z + 0.57, yaw: 0, pitch: 0.5 }
  let approached = false, retreated = false
  for (let i = 0; i < 600; i++) {
    pets.step(s, 1 / 60)
    const cat = pets.status(s, H)
    assert.ok(cat.distance > 0.62)
    if (cat.distance < 0.7 && !cat.walking) approached = true
    if (approached && cat.distance > 1.2 && cat.walking) retreated = true
  }
  assert.ok(retreated)
})

test('cats and the glove share outdoor light and pick up the ground under the current paws', () => {
  const visit = (cat, season = 1, weather = 'clear') => {
    const scene = new THREE.Scene()
    const light = atmosphere()
    const pets = neighbourhoodCats(scene, H)
    // The world grades its materials before any cat or glove has been drawn.
    const [fur, heart] = pets.materials.slice(cats.indexOf(cat) * 2)
    const materials = outdoorMaterials(light)
    materials.prepare(fur)
    const prepared = fur.onBeforeCompile
    materials.finish(scene, null, [], pets.materials)
    assert.equal(fur.onBeforeCompile, prepared)
    const icon = { ...THREE.ShaderLib.basic, uniforms: {} }
    heart.onBeforeCompile(icon)
    assert.equal(icon.uniforms.daylight, light.daylight)
    const shader = { ...THREE.ShaderLib.lambert, uniforms: {} }
    fur.onBeforeCompile(shader)
    const { daylight, air, catGround, catLevel } = shader.uniforms
    assert.equal(daylight, light.daylight)
    assert.equal(air, light.air)
    assert.match(shader.fragmentShader, /gl_FragColor\.rgb \*= daylight/)
    assert.match(shader.fragmentShader, /reflectedLight\.indirectDiffuse \*= mix/)
    const s = { x: cat.x, z: cat.z + 1.3, mode: 'walk', yaw: 0, pitch: 0.6, season, weather }
    assert.ok(pets.pet(s, H))
    pets.step(s, 1.1)
    pets.draw(s, 1.1, new THREE.Vector3(s.x, H(s.x, s.z) + 1.7, s.z), new THREE.Vector3(), 60, false, 1)
    let lit = 0
    scene.traverseVisible(o => {
      if (!o.material?.isMeshLambertMaterial) return
      assert.ok(pets.materials.includes(o.material))
      if (o.material !== fur) return
      assert.equal(o.receiveShadow, true)
      lit++
    })
    assert.ok(lit >= 5) // body, tail, head, eyelids and glove
    assert.equal(catLevel.value, H(cat.x, cat.z) + cat.lift)
    pets.step(s, 3)
    return catGround.value.clone()
  }
  const meadow = cats.find(c => c.surface === 'grass')
  const grass = visit(meadow)
  const asphalt = visit(cats.find(c => c.surface === 'asphalt'))
  const snow = visit(meadow, 3)
  assert.ok(grass.g > grass.r && grass.g > asphalt.g)
  assert.ok(snow.b > snow.r && snow.b > grass.b)
  assert.ok(visit(meadow, 2).r > grass.r)
  assert.ok(visit(meadow, 1, 'rain').g < grass.g)
  assert.deepEqual(visit(meadow), grass)
})

test('the purr has audible pulses and fades to silence at both ends', () => {
  const buffer = catPurr({
    createBuffer(channels, length, rate) {
      assert.equal(channels, 1)
      assert.equal(rate, 24000)
      const samples = new Float32Array(length)
      return { getChannelData: () => samples }
    },
  })
  const sound = buffer.getChannelData(0)
  const peak = sound.reduce((v, x) => Math.max(v, Math.abs(x)), 0)
  assert.ok(peak > 0.025 && peak < 1)
  assert.ok(Math.abs(sound[0]) < 0.0001 && Math.abs(sound.at(-1)) < 0.0001)
})
