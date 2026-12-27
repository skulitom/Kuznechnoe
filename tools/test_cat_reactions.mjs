import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { albumCats, cats, neighbourhoodCats, visitors } from '../src/cats.js'
import { acts, doze, lie, sit, wash } from '../src/catNature.js'
import { play } from '../src/gameMode.js'
import { grandmaStops } from '../src/grandmaPaths.js'
import { itemReactions } from '../src/disturbance.js'
import { readCats } from '../src/sharedCats.js'
import { dice } from '../src/synth.js'
import { flatStep } from '../src/flatPlan.js'
import { pocket } from '../src/pocket.js'

const home = cats[0], dt = 1 / 60, floor = () => 0
const by = (c, dx = 0, dz = 1.3) => ({ mode: 'walk', x: c.x + dx, z: c.z + dz,
  yaw: Math.atan2(dx, dz), pitch: .6, jump: 0, season: 1, timeOfDay: 'daytime' })
function street() {
  const scene = new Scene(), pets = neighbourhoodCats(scene, floor, undefined, dice(5), dice(7))
  const quiet = { disturb() {} }
  const actions = itemReactions({ cats: pets, birds: quiet, animals: quiet, crickets: quiet,
    glowworms: quiet, snakes: quiet, insects: quiet, dragonflies: quiet })
  const s = by(home), at = () => pets.status(s, floor)
  function run(seconds, lead = true) {
    const calls = []
    for (let i = 0; i < Math.round(seconds / dt); i++) {
      const last = pets.at(0)
      pets.step(s, dt, [], lead)
      const p = pets.at(0)
      assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 3.5 * dt)
      calls.push(...pets.words.map(w => w.kind))
    }
    return calls
  }
  return { scene, pets, s, actions, at, run }
}

test('paper nearby interrupts petting with one hiss, flattened ears and a short refusal', () => {
  const { scene, pets, actions, s, at, run } = street()
  const paper = { k: 'samolyotik' }
  assert.ok(pets.pet(s, floor))
  run(.5)
  assert.ok(pets.purring)
  actions.landing(paper, { ...home, y: 4 }, .6)
  actions.landing(paper, { ...home, z: home.z + 4, y: 0 }, .6)
  assert.deepEqual(run(.1), [])
  assert.ok(pets.purring)
  actions.landing(paper, at(), .6)
  assert.deepEqual(run(.2), ['hiss'])
  assert.equal(at().doing, 'irritated')
  assert.ok(!pets.purring && !pets.petting && !pets.pet(s, floor))
  pets.draw(s, 1, new Vector3(s.x, 1.7, s.z), new Vector3(), 60, false, 1)
  assert.ok(scene.getObjectByName('left ear').rotation.x < -.5)
  assert.ok(scene.getObjectByName('jaw').visible)
  actions.squirt(at())
  assert.deepEqual(run(2.4), [])
  assert.ok(at().canPet && at().doing === 'sit')
})

test('the loudest impact wins, and a street cat bolts and eventually resumes its walk', () => {
  const { actions, at, run } = street()
  const bang = { ...at(), kind: 'owls', x: home.x + 3 }
  actions.cracker({ ...bang, x: home.x + 40 })
  actions.cracker({ ...bang, wet: true, x: home.x + 20 })
  run(.2)
  assert.equal(at().doing, 'sit')
  actions.snow(at())
  actions.cracker(bang)
  actions.squirt(at())
  assert.deepEqual(run(.1), [])
  assert.equal(at().doing, 'dash')
  assert.ok(!at().canPet)
  run(2)
  assert.ok(Math.hypot(at().x - home.x, at().z - home.z) > 2)
  assert.ok(Math.hypot(at().x - bang.x, at().z - bang.z) > 4)
  run(18)
  assert.notEqual(at().doing, 'dash')
})

test('a cat with somebody running rings around it makes off instead of swinging to and fro on the spot', () => {
  for (const [i, name] of cats.map(c => c.name).entries()) {
    const pets = neighbourhoodCats(new Scene(), floor, undefined, dice(3), dice(53)), s = by(cats[i], 6, 4)
    pets.explore({ open: () => true, level: floor })
    pets.step(s, 0)
    const c = pets.roaming[i]
    let dashing = 0, run = 0, side = 0, turned = 0, swings = []
    for (let t = 0; t < 12; t += dt) {
      // Runners turn towards the cat a little late, so they overshoot it and come round again.
      const aim = Math.atan2(s.x - c.x, s.z - c.z) - s.yaw
      s.yaw += .14 * Math.atan2(Math.sin(aim), Math.cos(aim))
      s.x -= 6.9 * dt * Math.sin(s.yaw)
      s.z -= 6.9 * dt * Math.cos(s.yaw)
      const { x, z, heading } = c
      pets.step(s, dt)
      if (acts[c.act] !== 'dash') { side = turned = 0; continue }
      dashing += dt
      run += Math.hypot(c.x - x, c.z - z)
      const turn = c.heading - heading, way = Math.sign(turn)
      if (way && way !== side) {
        if (turned > .3) swings.push(t)
        side = way
        turned = 0
      }
      turned += Math.abs(turn)
      swings = swings.filter(at => at > t - 2)
      assert.ok(swings.length < 5, `${name} swung ${swings.length} times in two seconds`)
    }
    assert.ok(dashing > 3 && run / dashing > 1, `${name} got ${run.toFixed(1)} m away in ${dashing.toFixed(1)} s`)
  }
})

test('a blast during a visit sends the cat away over clear ground, then back to its route', () => {
  const { pets, actions, at, s, run } = street()
  Object.assign(s, by(home, .9, .9))
  pets.explore({ open: () => true, level: floor })
  run(7)
  assert.ok(at().visiting)
  const bang = { ...at(), x: at().x - .4 }
  actions.popper(bang)
  run(1)
  assert.equal(at().doing, 'dash')
  run(3)
  assert.ok(at().x > bang.x + 5)
  run(15)
  assert.ok(!at().visiting && at().doing !== 'dash')
})

test('friends hear one hiss and see one fright, without replaying either on join', () => {
  const host = street(), guest = street(), late = street()
  const tell = (other, joining = false) => {
    for (const text of host.pets.news()) other.pets.hear(readCats(text), other.s, joining)
  }
  host.run(.2)
  tell(guest, true)
  assert.ok(guest.pets.pet(guest.s, floor))
  for (const view of [host, guest]) view.actions.landing({ k: 'rest-alenka' }, view.at(), .4)
  assert.deepEqual(guest.run(.1, false), [])
  assert.ok(guest.pets.petting)
  assert.deepEqual(host.run(dt), ['hiss'])
  tell(guest)
  assert.deepEqual(guest.run(dt, false), ['hiss'])
  assert.ok(!guest.pets.petting && guest.at().doing === 'irritated')
  tell(guest)
  tell(late, true)
  assert.deepEqual(guest.run(.2, false), [])
  assert.deepEqual(late.run(.2, false), [])
  host.actions.cracker(host.at())
  host.run(dt)
  tell(guest)
  guest.run(dt, false)
  assert.equal(guest.at().doing, 'dash')
})

test('the cat upstairs wakes and hisses without leaving the bed', () => {
  const { pets, s, run, actions } = street(), bed = albumCats.find(c => c.name === 'Nyusha')
  Object.assign(s, by(bed, .5, .4), { stairStep: flatStep })
  const at = () => pets.status(s)
  run(.1)
  actions.landing({ k: 'tetrad' }, bed, .5)
  assert.deepEqual(run(.3), ['hiss'])
  assert.equal(at().doing, 'irritated')
  actions.popper(bed)
  run(1)
  assert.equal(at().doing, 'startled')
  run(2)
  assert.notEqual(at().doing, 'startled')
  assert.deepEqual([at().x, at().y, at().z], [bed.x, bed.y, bed.z])
})

function byBed(t) {
  play('tuesday')
  t.after(() => play('explore'))
  const page = street(), { pets, s } = page
  const bed = albumCats.find(c => c.name === 'Nyusha'), index = cats.length + visitors.length
  const grandma = { ...grandmaStops.cat, stop: 'cat', act: 'watch', progress: 0 }
  Object.assign(s, by(bed, .5, .4), { stairStep: flatStep, grandma })
  const rest = act => pets.hear([[index, 0, 0, 0, 300, 0, 0, act, 0]], s, true)
  return { ...page, grandma, bed, index, rest }
}

test('Nyusha sits up, leans into Grandma’s hand and purrs without moving the camera', t => {
  const { pets, s, scene, grandma, bed, rest, run } = byBed(t)
  grandma.act = 'knit'
  rest(lie)
  run(6)
  assert.equal(pets.nyusha, 'resting')
  grandma.act = 'watch'
  assert.deepEqual(run(1.4), ['trill'])
  assert.equal(pets.nyusha, 'ready')
  grandma.act = 'stroke'
  const camera = new Vector3(s.x, bed.y + 1, s.z), view = new Vector3()
  const original = camera.clone()
  for (let i = 0; i <= 60; i++) {
    grandma.progress = i / 60
    run(.1)
    assert.equal(pets.nyusha, 'ready')
    assert.equal(pets.stroked, null)
    assert.equal(!!pets.purring, grandma.progress > .18 && grandma.progress < .82)
    if (i === 30) {
      assert.equal(pets.purring.name, 'Nyusha')
      assert.equal(pets.draw(s, 3, camera, view, 65, false, 1), 65)
      const cat = scene.children.find(c => c.position.x === bed.x && c.position.z === bed.z)
      assert.ok(cat.getObjectByName('face').parent.position.y > .38)
      assert.deepEqual(camera, original)
      assert.equal(view.length(), 0)
    }
  }
  assert.ok(!pets.petting && pets.status(s).canPet)
})

test('Grandma never wakes Nyusha, interrupts washing or takes a turn from a visitor', t => {
  const { pets, s, grandma, actions, bed, rest, run, index } = byBed(t)
  for (const [pose, state] of [[doze, 'asleep'], [wash, 'resting']]) {
    rest(pose)
    run(2)
    assert.equal(pets.nyusha, state)
  }
  rest(sit)
  run(1)
  Object.assign(grandma, { act: 'stroke', progress: .5 })
  run(.1)
  assert.ok(pets.purring)
  pets.step(s, dt, [{ ...s, slot: 1, pet: index, y: bed.y - .5 }])
  assert.equal(pets.nyusha, 'busy')
  assert.ok(!pets.purring)
  run(.6)
  assert.ok(pets.pet(s, () => bed.y - .5))
  run(.5)
  assert.equal(pets.nyusha, 'busy')
  assert.equal(pets.stroked, index)
  actions.popper(bed)
  run(.1)
  assert.equal(pets.nyusha, 'upset')
  assert.ok(!pets.purring && !pets.petting)
})

test('a guest can hear the purr by the bed while the host is outside, and Explore stays quiet', t => {
  const { s, pets, run, bed, grandma } = byBed(t)
  Object.assign(grandma, { act: 'stroke', progress: .5 })
  play('explore')
  run(.1)
  assert.ok(!pets.purring)
  play('tuesday')
  run(.1, false)
  assert.ok(pets.purring)
  Object.assign(s, { ...grandmaStops.sofa })
  run(.1, false)
  assert.ok(!pets.purring)
  const guest = { ...by(bed, .5, .4), slot: 1, y: bed.y - .5 }
  Object.assign(s, by(home), { stairStep: 0 })
  for (let i = 0; i < 400; i++) pets.step(s, dt, [guest])
  assert.equal(pets.nyusha, 'ready')
  assert.ok(!pets.purring)
})

test('a whistle gets a delayed answer and calls a friendly cat across open ground', () => {
  const { pets, s, run, at } = street()
  Object.assign(s, by(home, 0, 11))
  pets.explore({ open: () => true, level: floor })
  pets.whistle()
  assert.deepEqual(run(.65), [])
  assert.equal(at().visiting, false)
  assert.deepEqual(run(1), ['trill'])
  assert.ok(at().visiting)
  for (let i = 0; i < 8; i++) {
    pets.whistle()
    assert.deepEqual(run(.8), [])
  }
  assert.ok(at().distance < 2)
})

test('a shy cat watches a caller from the street and comes for a crouching caller', () => {
  const shy = cats.find(c => c.name === 'Sima')
  for (const crouch of [0, 1]) {
    const { pets, s, run, at } = street()
    Object.assign(s, by(shy, 0, 10), { crouch })
    pets.explore({ open: () => true, level: floor })
    pets.whistle()
    assert.deepEqual(run(1.6), crouch ? ['mew'] : [])
    assert.equal(at().name, shy.name)
    assert.equal(at().visiting, !!crouch)
    assert.ok(Math.cos(at().heading) > .65)
  }
})

test('a cat answers from behind a wall, and a fright takes priority over an invitation', () => {
  const { pets, s, run, at } = street()
  Object.assign(s, by(home, 0, 11))
  pets.explore({ open: (x, z) => z < home.z + 5, level: floor })
  pets.whistle()
  assert.deepEqual(run(1.6), ['trill'])
  assert.equal(at().visiting, false)
  const other = street()
  other.pets.explore({ open: () => true, level: floor })
  other.pets.whistle()
  other.run(.5)
  other.actions.cracker(other.at())
  assert.deepEqual(other.run(1.2), [])
  assert.equal(other.at().doing, 'dash')
})

test('the host follows a friend’s whistle, the friend hears one reply, and departed callers are forgotten', () => {
  const host = street(), guest = street()
  Object.assign(host.s, by(home, 0, 19))
  Object.assign(guest.s, by(home, 11, 0))
  const caller = { ...guest.s, slot: 3, y: 0 }
  host.pets.explore({ open: () => true, level: floor })
  host.pets.step(host.s, dt, [caller])
  for (const text of host.pets.news()) guest.pets.hear(readCats(text), guest.s, true)
  host.pets.whistle(caller.slot)
  guest.pets.whistle()
  const heard = []
  for (let i = 0; i < 240; i++) {
    host.pets.step(host.s, dt, [caller])
    if (i % 12 === 0) for (const text of host.pets.news()) guest.pets.hear(readCats(text), guest.s, false)
    heard.push(...guest.run(dt, false))
  }
  assert.deepEqual(heard, ['trill'])
  assert.ok(host.pets.at(0).x > home.x + 2)
  const alone = street()
  Object.assign(alone.s, host.s)
  alone.pets.explore({ open: () => true, level: floor })
  alone.pets.whistle(caller.slot)
  alone.pets.step(alone.s, dt, [caller])
  assert.deepEqual(alone.run(2), [])
  assert.ok(!alone.at().visiting)
})

test('a street cat remembers a particular thrower and forgives a returning walker after treats', () => {
  let saved = JSON.stringify({ catTrust: { Sima: 900, Busya: '5', unknown: 21 } })
  const load = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, value) => { saved = value } }))
  const bag = load()
  assert.equal(bag.catTrust.get('Sima'), 0)
  const angry = street()
  angry.pets.explore({ trust: bag.catTrust })
  const paper = { k: 'tetrad', by: 0 }
  const caller = { ...angry.s, slot: 1, y: 0 }
  angry.actions.landing({ ...paper, by: 1 }, angry.at(), .4)
  angry.pets.step(angry.s, dt, [caller])
  assert.equal(bag.catTrust.get(home.name), 0, 'a friend’s prank is not mine')
  for (let i = 0; i < 2; i++) {
    angry.run(2.6)
    angry.actions.landing(paper, angry.at(), .4)
    angry.run(.1)
  }
  assert.deepEqual(JSON.parse(saved).catTrust, { Ryzhik: -52 })
  function invite() {
    const { s, pets, run, at } = street()
    pets.explore({ open: () => true, level: floor, trust: load().catTrust })
    Object.assign(s, by(home, 0, 11))
    pets.whistle()
    run(1.6)
    return at().visiting
  }
  assert.equal(invite(), false)
  const kind = street()
  kind.pets.explore({ trust: load().catTrust })
  assert.ok(kind.pets.pet(kind.s, floor, 'sosiski'))
  kind.run(4.6)
  assert.equal(invite(), true)
})

test('the evening pair groom on clear ground, then part, and a splash can interrupt them', () => {
  for (const interrupt of [true, false]) {
    const { pets, s, actions, run } = street()
    Object.assign(s, { x: 1241, z: 186, timeOfDay: 'evening', weather: 'clear' })
    pets.explore({ open: () => true, level: floor })
    run(11)
    const a = pets.roaming.find(c => c.name === 'Iskra'), b = pets.roaming.find(c => c.name === 'Luchik')
    const apart = () => Math.hypot(a.x - b.x, a.z - b.z)
    assert.ok(a.groom > .95 && b.nuzzle > .95)
    assert.ok(apart() >= .35 && apart() <= .38)
    assert.ok(Math.cos(a.heading - b.heading) < -.95)
    if (interrupt) {
      actions.squirt(a)
      run(.7)
      assert.ok(a.bristle && b.bristle && a.groom < .03 && b.nuzzle < .03)
    }
    run(15)
    assert.ok(!a.groom && !b.nuzzle && apart() > 3)
  }
})
