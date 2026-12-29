// What the phone keeps to itself: missing cats until somebody tears a strip off a poster or finds them, and
// secret achievements until they happen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Raycaster, Scene, Texture, Vector3 } from 'three'
import { installCanvas } from './pageParts.mjs'
import { badges, chapters, collected, goals, riddles, sealed } from '../src/badges.js'
import { albumCats, cats, visitors } from '../src/cats.js'
import { hiders } from '../src/hiders.js'
import { layOut, wallWriting } from '../src/notePlan.js'
import { hangsBy, nextStrip, posterOf, posters, sheetHalf, sheets, spotOn, stripAt, tornOff, within } from '../src/posterPlan.js'
import { postersView } from '../src/posterView.js'
import { posterPlay, tearing } from '../src/posterPlay.js'
import { signs } from '../src/pals.js'
import { album, pocket, rumours } from '../src/pocket.js'
import { rareIds } from '../src/rarePlan.js'
import { secretTapes } from '../src/tapeList.js'
import { play as mode } from '../src/gameMode.js'
import { stairThread, trailStops } from '../src/tishkaCase.js'
import { eyeHeight, walker } from '../src/walk.js'
import { sampler } from '../src/paving.js'
import { camps } from '../src/firePlan.js'
import { stairBay, stairPoint } from '../src/stairPlan.js'
import { stairwell } from '../src/stairwell.js'

const { atan2, cos, hypot, sin } = Math
function drawer(data = null) {
  let saved = data
  const won = [], told = []
  const open = () => pocket(id => won.push(id), () => ({ getItem: () => saved, setItem: (_, text) => { saved = text } }), null, (...news) => told.push(news))
  return { won, told, open, get saved() { return JSON.parse(saved) } }
}
// Somebody who stands so far in front of a poster and looks at it.
function reader(p, far = 1.2, more = {}) {
  const s = { mode: 'walk', x: p.x + far * sin(p.face), z: p.z + far * cos(p.face), yaw: p.face, pitch: 0, bob: 0, jump: 0, crouch: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', mains: 1, ...more }
  const feet = p.y - 1.5
  s.pitch = atan2(feet + eyeHeight(s) - p.y, far)
  return { s, feet }
}

const porch = sheets.find(p => p.wall === 'porch')
test('the nearby landing and porch sheets appear on the first frame, sharing art with distant copies', t => {
  installCanvas()
  globalThis.Image = class { complete = true }
  t.after(() => { delete globalThis.Image; delete globalThis.document; delete globalThis.Path2D })
  const landing = posterOf('Ugolyok'), { s } = reader(landing)
  for (const still of [false, true]) {
    const scene = new Scene(), update = postersView(scene, still)
    const visible = () => sheets.filter((_, i) => scene.children[i]?.visible)
    for (let i = 0; !scene.children.length && i < posters.length; i++) update(s)
    assert.deepEqual(visible(), [landing, porch])
    const original = posterOf('Tishka'), mesh = p => scene.children[sheets.indexOf(p)]
    assert.equal(original.wall, 'everest')
    assert.equal(mesh(porch).material.map, mesh(original).material.map)
    assert.deepEqual(mesh(porch).geometry.attributes.uv.array, mesh(original).geometry.attributes.uv.array)
    const street = posterOf('Volt')
    update(reader(street).s)
    assert.ok(visible().includes(street) && !visible().includes(landing) && !visible().includes(porch))
  }
})

test('taking a strip removes just its lower flap on every copy without another upload', t => {
  installCanvas()
  globalThis.Image = class { complete = true }
  t.after(() => { delete globalThis.Image; delete globalThis.document; delete globalThis.Path2D })
  const scene = new Scene(), update = postersView(scene, true)
  const { s } = reader(porch, 1, { heard: new Set(), taken: new Map(), petted: new Set() })
  update(s)
  const { map } = scene.children[0].material, version = map.version
  function check(p, n) {
    const mesh = scene.children[sheets.indexOf(p)], { geometry } = mesh
    assert.ok(geometry.drawRange.start + geometry.drawRange.count <= geometry.index.count)
    function hit(k, v) {
      const eye = new Vector3(...spotOn(p, stripAt(k), v, 1))
      return new Raycaster(eye, new Vector3(-sin(p.face), 0, -cos(p.face))).intersectObject(mesh).length > 0
    }
    for (const [i, k] of p.left.entries()) {
      assert.equal(hit(k, -.84), i >= n, `${p.name} strip ${k} after ${n} tears`)
      assert.ok(hit(k, -.69), 'the top of the strip stays on the poster')
    }
    assert.equal(geometry.index.version, 0)
    assert.equal(geometry.attributes.uv.version, 0)
    assert.equal(map.version, version)
  }
  for (const p of posters) {
    check(p, 0)
    s.heard.add(p.name)
    for (let n = 1; n <= p.left.length; n++) {
      s.taken.set(p.name, n - 1)
      update(s)
      check(p, n)
      if (p.name === porch.name) check(porch, n)
    }
    s.heard.clear()
    s.taken.clear()
    update(s)
    check(p, 0)
  }
  s.petted.add(porch.name)
  update(s)
  assert.ok(map.version > version, 'a found stamp still repaints the poster')
})

test('the flat prepares only its landing poster and never waits for a late portrait', t => {
  installCanvas()
  const images = []
  globalThis.Image = class { constructor() { images.push(this) } }
  t.after(() => { delete globalThis.Image; delete globalThis.document; delete globalThis.Path2D })
  const door = { mode: 'walk', x: 1203.2, z: 88.2 }
  const state = { ...door, heard: new Set(['Ugolyok']), petted: new Set(['Volt']) }
  const scene = new Scene(), update = postersView(scene, false)
  assert.equal(update.prepare({ ...door, mode: 'map' }, state), undefined)
  assert.equal(update.prepare({ mode: 'walk', x: 0, z: 0 }, state), undefined)
  assert.equal(images.length, 0)
  const steps = update.prepare(door, state)
  assert.equal(images.length, posters.length)
  assert.equal(scene.children.length, 0)
  for (const image of images) image.complete = true
  for (const _ of posters) assert.ok(!steps.next().done)
  assert.equal(scene.children.length, 0)
  const { value: prepared, done } = steps.next()
  assert.ok(done)
  assert.deepEqual(prepared, [scene.children[posters.indexOf(posterOf('Ugolyok'))]])
  const { map } = prepared[0].material, version = map.version
  update(state)
  assert.equal(prepared[0].material.map, map)
  assert.equal(map.version, version, 'the first view reuses the sheet including missing strips')

  const { value: samples } = update.prepare(door, state, true).next()
  assert.equal(samples.length, 2)
  assert.equal(samples[0], prepared[0])
  assert.ok(samples[1].material.isMeshLambertMaterial)
  assert.equal(samples[1].material.map, map)
  assert.equal(map.version, version, 'the street sample reuses the same painting')
  assert.equal(images.length, posters.length)

  const later = new Scene(), visit = postersView(later, false)
  assert.deepEqual(visit.prepare(door, state).next(), { done: true, value: [] })
  assert.equal(later.children.length, 0)
  for (const image of images) image.complete = true
  for (const _ of posters) visit(state)
  assert.equal(images.length, 2 * posters.length)
  assert.equal(later.children.filter(mesh => mesh.visible).length, 2)
})

test('every missing cat has an original poster in two languages, a long way from where it sits', () => {
  assert.deepEqual(posters.map(p => p.name).sort(), hiders.map(c => c.name).sort())
  const measure = (text, size) => text.length * size * .56
  for (const p of posters) {
    const cat = hiders.find(c => c.name === p.name), [ru, en] = p.words
    assert.deepEqual(p.called, [album[p.name][0], p.name])
    assert.ok(/[а-яё]/i.test(ru) && !/[a-z]/i.test(ru) && !/[а-яё]/i.test(en), p.name)
    assert.ok(hypot(cat.x - p.x, cat.z - p.z) > 500, `${p.name} would be found at once`)
    for (const text of p.words) {
      const { size, lines } = layOut(text, 296, 136, measure)
      assert.ok(size >= 17 && lines.length <= 7, `${p.name}: ${size}`)
    }
    // No poster covers another poster or writing on the same wall.
    for (const o of [...wallWriting, ...posters]) if (o !== p && o.wall === p.wall && Math.abs(o.y - p.y) < 1)
      assert.ok(hypot(o.x - p.x, o.z - p.z) > .23 || Math.abs(o.y - p.y) > .26, `${p.name} and ${o.id ?? o.name}`)
  }
})

test('a strip is within reach from in front, close by and looked at', () => {
  for (const p of sheets) {
    const { s, feet } = reader(p)
    assert.equal(within(s, feet), p, p.name)
    assert.ok(!within({ ...s, yaw: s.yaw + 1 }, feet), 'looking past it')
    assert.ok(!within(s, feet + 3), 'from another floor')
    // Right at the wall the strips are far below the picture.
    const close = reader(p, .45), low = { ...close.s, pitch: atan2(feet + eyeHeight(close.s) - p.y + sheetHalf[1], .45) }
    assert.equal(within(close.s, feet), p)
    assert.equal(within(low, feet), p)
    const back = reader(p, -1.2)
    assert.ok(!within({ ...back.s, yaw: p.face + Math.PI }, feet), 'from behind the wall')
    const far = reader(p, 2)
    assert.ok(!within(far.s, far.feet), 'too far for an arm')
  }
})

test('there is a strip left for everybody, and it hangs on its poster', () => {
  for (const p of posters) {
    // Three friends and you.
    assert.ok(p.left.length >= 4 && new Set(p.left).size === p.left.length, `${p.name}: ${p.left}`)
    for (let friends = 0; friends < 12; friends++) {
      const mine = nextStrip(p, friends)
      assert.ok(p.left.includes(mine) && !tornOff(p, false, friends).includes(mine), 'it still hangs there')
      assert.deepEqual(tornOff(p, true, friends), [...tornOff(p, false, friends), mine], 'and is the one that goes')
    }
    const [x, y, z] = spotOn(p, stripAt(p.left[0]), -1)
    assert.ok(hypot(x - p.x, z - p.z) < sheetHalf[0] && y < p.y - .9 * sheetHalf[1])
  }
})

test('no bench, trolley or fence keeps anybody from a poster outside', () => {
  const read = name => readFileSync(new URL(`../public/geo/${name}`, import.meta.url)), raw = read('height.bin')
  const town = JSON.parse(read('town.json')), H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))
  for (const p of sheets.filter(p => !p.indoors)) {
    const { s } = reader(p, 2.6), player = walker(town, s, true, H, H)
    for (let t = 0; t < 2; t += .05) player.step(.05, 0, -1, false)
    const dx = s.x - p.x, dz = s.z - p.z, far = hypot(dx, dz), feet = player.surface(s.x, s.z)
    const looks = { ...s, yaw: atan2(dx, dz), pitch: atan2(feet + eyeHeight(s) - p.y, far) }
    assert.equal(within(looks, feet), p, `${p.name}: ${far.toFixed(2)} m away`)
  }
})

test('the whole porch sheet clears the lock and hangs just off the utility door', () => {
  const scene = new Scene()
  stairwell(scene, () => new Texture())
  scene.updateMatrixWorld(true)
  const normal = new Vector3(sin(porch.face), 0, cos(porch.face))
  for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
    const origin = new Vector3(...spotOn(porch, u, v, 1))
    const ray = new Raycaster(origin, normal.clone().negate(), 0, 1.02)
    const [hit] = ray.intersectObject(scene)
    assert.ok(hit && Math.abs(hit.distance - 1.012) < .001, `door at ${u},${v}`)
  }
})

// Somebody in front of a poster, with time to spend.
function at(name, more) {
  const box = drawer(), bag = box.open(), heard = [], sent = [], { s, feet } = reader(posterOf(name)), player = { climbing: false, surface: () => feet, ...more }
  const play = posterPlay({ s, player, bag, sound: kind => heard.push(kind), sign: what => sent.push(what) })
  return { box, bag, s, feet, player, play, heard, sent, wait(seconds) { for (let t = 0; t < seconds; t += 1 / 60) play.step(1 / 60) } }
}

test('the phone learns of a missing cat when a strip comes off, and not from looking', () => {
  const { box, bag, s, play, heard, sent, wait } = at('Volt')
  wait(5)
  assert.deepEqual([box.told, heard, play.target()?.name], [[], [], 'Volt'])
  assert.ok(play.pull())
  assert.ok(!play.target() && !play.pull() && play.busy, 'one at a time')
  wait(tearing.off - .1)
  assert.ok(s.tear && !bag.heard.size && !heard.length, 'it holds for a moment')
  wait(.2)
  assert.deepEqual([box.told, heard, sent], [[['poster', 'Volt']], ['tear'], ['tear']])
  assert.ok(signs.includes(sent[0]) && s.heard.has('Volt'))
  wait(tearing.gone)
  assert.ok(!s.tear && !play.busy && !play.target() && !play.pull(), 'one is enough')
  assert.deepEqual(box.saved.heard, ['Volt'])
  assert.deepEqual([...box.open().heard], ['Volt'], 'still known on the next visit')
})

test('either Tishka sheet gives one lead, with the hand reaching the right door', () => {
  for (const first of [porch, posterOf('Tishka')]) {
    const { box, s, player, play, wait } = at('Tishka')
    const approach = p => {
      const { s: pose, feet } = reader(p)
      Object.assign(s, pose)
      player.surface = () => feet
    }
    approach(first)
    assert.equal(play.target(), first)
    assert.ok(play.pull())
    assert.equal(s.tear.poster, first)
    wait(tearing.gone)
    approach(first === porch ? posterOf('Tishka') : porch)
    assert.ok(!play.target() && !play.pull())
    assert.deepEqual(box.told, [['poster', 'Tishka']])
  }
  // A friend on the doorstep can be within range of the two different cats' posters.
  for (const [w, sheet] of [[.6, porch], [-.6, posterOf('Ugolyok')]]) {
    const [x, z] = stairPoint(-.1, w)
    assert.equal(hangsBy({ x, z, y: stairBay.sill }), sheet)
  }
})

test('nobody tears a strip about a cat that is home, or with both hands busy', () => {
  const { box, bag, s, player, play, heard, wait } = at('Tishka')
  s.binoculars = true
  assert.ok(!play.target())
  s.binoculars = false
  // Let go before it gave.
  play.pull()
  wait(.2)
  player.climbing = true
  wait(1)
  assert.ok(!s.tear && !bag.heard.size && !heard.length)
  player.climbing = false
  assert.ok(play.target())
  bag.petCat('Tishka')
  assert.ok(!play.target())
  assert.ok(bag.knownCats().some(c => c.name === 'Tishka'), 'found without a poster, and in the phone')
  box.told.length = 0
  bag.hear('Tishka')
  bag.hear('Ryzhik')
  bag.hear('nobody')
  assert.deepEqual(box.told, [])
  assert.deepEqual([...drawer(JSON.stringify({ heard: ['Ryzhik', 'Volt', 7] })).open().heard], ['Volt'])
})

test('the strip stays on the original sheet if I move away before it comes off', () => {
  for (const move of ['back', 'up', 'behind', 'other']) {
    const { s, bag, player, play, heard, sent, wait } = at('Volt')
    const sheet = play.target()
    assert.ok(play.pull(sheet))
    wait(.3)
    if (move === 'up') s.jump = 3
    if (move === 'other') {
      const { s: pose, feet } = reader(posterOf('Ryska'))
      Object.assign(s, pose)
      player.surface = () => feet
    }
    if (move === 'back' || move === 'behind') Object.assign(s, reader(sheet, move === 'back' ? 3 : -1).s)
    wait(.25)
    assert.ok(!s.tear && !bag.heard.size && !heard.length && !sent.length, move)
  }
})

test('I can look away while holding the strip and leave once it comes off', () => {
  const { s, bag, play, sent, wait } = at('Volt')
  assert.ok(play.pull())
  s.yaw += Math.PI
  s.crouch = .6
  wait(.5)
  s.x += 40
  wait(tearing.gone)
  assert.deepEqual([...bag.heard], ['Volt'])
  assert.deepEqual(sent, ['tear'])
})

test('a strip that a friend tears off is gone here too, and tells this phone nothing', () => {
  const { bag, s, feet, play } = at('Ryska'), p = posterOf('Ryska'), friend = { ...reader(p, 1).s, y: feet }
  assert.equal(hangsBy(friend), p)
  assert.ok(play.theirs(friend))
  assert.deepEqual(play.status().taken, { Ryska: 1 })
  assert.ok(!bag.heard.size && play.target() === p)
  play.pull()
  assert.equal(s.tear.strip, p.left[1])
  assert.ok(!play.theirs({ ...friend, x: friend.x + 9 }) && !play.theirs({ ...friend, y: feet + 4 }), 'nowhere near one')
})

test('the phone knows of a missing cat only from its poster or from finding it', () => {
  const box = drawer(), bag = box.open(), named = () => bag.knownCats().map(c => c.name)
  assert.equal(named().length, albumCats.length - hiders.length)
  bag.hear('Ryska')
  bag.petCat('Volt')
  assert.deepEqual(named().slice(-2).sort(), ['Ryska', 'Volt'])
  assert.deepEqual(box.told, [['poster', 'Ryska'], ['missing', 'Volt']], 'and nobody says how many are left')
  // About the rest there is a rumour, which gives away no name.
  for (const { name } of [...visitors, { name: 'Nyusha' }]) {
    const [ru, en] = rumours[name]
    assert.ok(/[а-яё]/i.test(ru) && !/[а-яё]/i.test(en) && !ru.includes(album[name][0]) && !en.includes(name), name)
  }
  for (const { name } of cats) assert.ok(!rumours[name], 'the street cats are only seen about')
})

test('secret achievements stay out of the phone until they happen', () => {
  const listed = chapters.flatMap(c => c.ids), box = drawer(), bag = box.open()
  for (const id of [...sealed, ...collected, ...Object.keys(riddles)]) assert.ok(badges[id], id)
  for (const id of Object.keys(riddles)) {
    const [ru, en] = riddles[id]
    assert.ok(!sealed.has(id) && /[а-яё]/i.test(ru) && !/[а-яё]/i.test(en) && ru !== badges[id][2], id)
  }
  assert.ok(sealed.size + collected.size > listed.length / 5 && sealed.size + collected.size < listed.length / 3)
  // Everybody can see enough to do in every chapter.
  for (const { ids, name } of chapters) assert.ok(ids.filter(bag.revealed).length >= 5, name[1])
  assert.equal(listed.filter(id => !bag.revealed(id)).length, sealed.size + collected.size)
  bag.unlock('flip')
  assert.ok(bag.revealed('flip') && !bag.revealed('dive'))
  // What counts comes to light with the first find.
  bag.note('tapes', secretTapes[0])
  bag.note('rings', 0)
  bag.hunt(rareIds[0], 3)
  for (const id of collected) assert.ok(bag.revealed(id) && goals[id] > 1, id)
  bag.petCat('Volt')
  assert.ok(bag.revealed('peek') && !bag.revealed('hiders') && !bag.revealed('allCats'), 'how many there are stays a secret')
  assert.ok(camps.length > goals.rings)
})

test('the readme gives away neither the cats nor the secret achievements', () => {
  const readme = readFileSync('README.md', 'utf8')
  for (const { name } of hiders) assert.ok(!readme.includes(name), name)
  for (const id of sealed) assert.ok(!readme.includes(`**${badges[id][1]}**`), id)
})

test('Tishka needs a personal mark on either poster, after finding the way and the cat', t => {
  mode('tuesday')
  t.after(() => mode('explore'))
  for (const first of [porch, posterOf('Tishka')]) {
    const { bag, s, player, play, wait } = at('Tishka')
    if (first === porch) {
      assert.ok(play.pull())
      wait(tearing.gone)
    }
    bag.petCat('Tishka')
    assert.ok(!play.target())
    bag.followTishka(7)
    const approach = p => {
      const { s: pose, feet } = reader(p)
      Object.assign(s, pose)
      player.surface = () => feet
    }
    approach(first)
    assert.equal(play.target(), first)
    assert.ok(!play.pull())
    s.binoculars = true
    assert.ok(!play.target())
    s.binoculars = false
    const line = stairThread(bag)
    for (const id of trailStops) line.touch(id)
    assert.ok(bag.markPoster(line))
    assert.ok(!play.target())
    approach(first === porch ? posterOf('Tishka') : porch)
    assert.ok(!play.target())
  }
})
