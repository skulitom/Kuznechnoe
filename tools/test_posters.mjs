// What the phone keeps to itself: missing cats until somebody reads a poster or finds them, and
// secret achievements until they happen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { badges, chapters, collected, goals, riddles, sealed } from '../src/badges.js'
import { albumCats, cats, visitors } from '../src/cats.js'
import { feats } from '../src/feats.js'
import { hiders } from '../src/hiders.js'
import { layOut, notes } from '../src/notePlan.js'
import { posterOf, posters, reading } from '../src/posterPlan.js'
import { album, pocket, rumours } from '../src/pocket.js'
import { rareIds } from '../src/rarePlan.js'
import { secretTapes } from '../src/tapeList.js'
import { eyeHeight } from '../src/walk.js'
import { camps } from '../src/firePlan.js'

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

test('every missing cat has one poster in two languages, a long way from where it sits', () => {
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
    // No poster covers another sheet on the same wall.
    for (const o of [...notes, ...posters]) if (o !== p && o.wall === p.wall && Math.abs(o.y - p.y) < 1)
      assert.ok(hypot(o.x - p.x, o.z - p.z) > .23 || Math.abs(o.y - p.y) > .26, `${p.name} and ${o.id ?? o.name}`)
  }
})

test('a poster is read from in front, close by and looked at', () => {
  for (const p of posters) {
    const { s, feet } = reader(p)
    assert.equal(reading(s, feet), p, p.name)
    assert.ok(!reading({ ...s, yaw: s.yaw + 1 }, feet), 'looking past it')
    assert.ok(!reading(s, feet + 3), 'from another floor')
    const back = reader(p, -1.2)
    assert.ok(!reading({ ...back.s, yaw: p.face + Math.PI }, feet), 'from behind the wall')
    const far = reader(p, 4)
    assert.ok(!reading(far.s, far.feet), 'too far for the small words')
  }
})

test('reading takes more than a glance and is told once, and never about a cat that is home', () => {
  const box = drawer(), bag = box.open(), volt = posterOf('Volt'), { s, feet } = reader(volt)
  bag.walk = { from: [0, 0], at: [0, 0], via: [] }
  const friends = { others: [] }, player = { onRoof: false, surface: () => feet }
  const look = feats({ s, player, bag, friends, cats: () => null, animals: () => null })
  look.step(0, 0)
  assert.deepEqual(box.told, [])
  look.step(0, .25)
  look.step(0, .5)
  assert.deepEqual(box.told, [['poster', 'Volt']])
  assert.deepEqual(box.saved.heard, ['Volt'])
  assert.deepEqual([...box.open().heard], ['Volt'], 'still known on the next visit')
  bag.petCat('Tishka')
  box.told.length = 0
  bag.hear('Tishka')
  bag.hear('Ryzhik')
  bag.hear('nobody')
  assert.deepEqual(box.told, [])
  assert.deepEqual([...drawer(JSON.stringify({ heard: ['Ryzhik', 'Volt', 7] })).open().heard], ['Volt'])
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
