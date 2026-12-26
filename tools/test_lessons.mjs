import assert from 'node:assert/strict'
import { test } from 'node:test'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
globalThis.location = { href: 'https://example.test/', search: '' }
globalThis.history = { state: null, replaceState() {} }
const { toggleLanguage } = await import('../src/language.js')
const { badgeLine, foundLine, lessons, lineUp } = await import('../src/lessons.js')
const { walker } = await import('../src/walk.js')
const { roofField } = await import('../src/roofWalk.js')
const { pocket } = await import('../src/pocket.js')
const { places } = await import('../src/places.js')

// The line on the page, and somebody who can say something more urgent on it.
function screen() {
  const page = { text: '', covered: false, seen: [] }
  const lines = lineUp({ read: () => page.text, write(text) { if (text) page.seen.push(text); page.text = text }, covered: () => page.covered })
  return { page, lines, go(seconds, each) { for (let t = 0; t < seconds; t += .05) { each?.(.05); lines.step(.05) } } }
}

test('news waits in line and each piece can be read', () => {
  const { page, lines, go } = screen()
  for (const name of ['one', 'two', 'three']) lines.news(() => name)
  go(.1)
  assert.equal(page.text, 'one')
  go(2.3)
  assert.equal(page.text, 'one')
  go(.8)
  assert.equal(page.text, 'two')
  go(6)
  assert.equal(page.text, '')
  assert.deepEqual(page.seen, ['one', 'two', 'three'])
})

test('a warning takes the line at once, and news that nobody could read comes again', () => {
  const { page, lines, go } = screen()
  lines.news(() => 'a fountain')
  go(.5)
  page.text = 'your arms gave out'
  go(3)
  assert.equal(page.text, 'your arms gave out', 'nothing covers it')
  page.text = ''
  go(.5)
  assert.equal(page.text, 'a fountain')
  // This time it could be read for long enough.
  go(1.4)
  page.text = 'a blast'
  go(.2)
  page.text = ''
  go(5)
  assert.deepEqual(page.seen, ['a fountain', 'a fountain'])
})

test('the line stands still behind the phone', () => {
  const { page, lines, go } = screen()
  page.covered = true
  lines.news(() => 'a cat')
  go(20)
  assert.equal(page.text, '')
  page.covered = false
  go(1)
  assert.equal(page.text, 'a cat')
  page.covered = true
  go(20)
  assert.equal(page.text, 'a cat')
  page.covered = false
  go(2)
  assert.equal(page.text, '')
})

// Somebody who does what the lessons are about, with a memory of their own.
function pupil({ hand = 'keys', known = [], can = false, company } = {}) {
  const { page, lines, go } = screen(), seen = new Set(known), learnt = []
  const s = { x: 0, z: 0, yaw: 0, pitch: 0, swimming: false }, player = { climbing: false, canPull: () => can }
  const teacher = lessons({ s, player, lines, hand: () => hand, company,
    memory: { learned: id => seen.has(id), learn(id) { seen.add(id); learnt.push(id) } } })
  // `pace` in metres a second. Zero while pushing is a wall.
  const act = (seconds, { push = 0, pace = push ? 3.8 : 0, fast = false, duck = false, turn = 0 } = {}) => go(seconds, dt => {
    s.z -= pace * dt
    s.yaw += turn * dt
    teacher.step(dt, 0, -push, fast, duck)
  })
  return { page, lines, teacher, s, player, act, learnt }
}

test('a lesson on show names what somebody plays with now', () => {
  const { page, lines, go } = screen()
  let hand = 'WASD'
  lines.teach('walk', () => hand + ' to walk', 5)
  go(1)
  hand = 'Left stick'
  lines.reword()
  assert.equal(page.text, 'Left stick to walk')
  go(3)
  assert.equal(page.text, 'Left stick to walk')
  // It does not stay any longer for that.
  go(2)
  assert.equal(page.text, '')
  lines.reword()
  assert.equal(page.text, '')
  // News and warnings stay as they are.
  lines.news(() => hand)
  go(.1)
  hand = 'WASD'
  lines.reword()
  assert.equal(page.text, 'Left stick')
  page.text = 'your arms gave out'
  lines.reword()
  assert.equal(page.text, 'your arms gave out')
})

test('the first line is there at once and goes with the first steps, for good', () => {
  const p = pupil()
  p.teacher.begin()
  assert.match(p.page.text, /WASD/)
  assert.doesNotMatch(p.page.text, /меню|menu/, 'Esc only gives the cursor back')
  p.act(60)
  assert.match(p.page.text, /WASD/)
  p.act(1.7, { push: 1 })
  assert.equal(p.page.text, '')
  assert.deepEqual(p.learnt, ['walk'])
  p.teacher.begin()
  assert.equal(p.page.text, '')
})

test('a newcomer meets one lesson at a time, and none that they have done already', () => {
  const p = pupil()
  p.teacher.begin()
  p.act(130, { push: 1 })
  const [walk, look, run, phone, ...more] = p.page.seen
  assert.match(walk, /WASD/)
  assert.match(look, /^Мышь/)
  assert.match(run, /Shift/)
  assert.match(phone, /^Q /)
  assert.ok(more.some(line => /^M /.test(line)), more.join(' | '))
  // Whoever looks round, runs and opens the phone by themselves never hears of it.
  const q = pupil()
  q.teacher.begin()
  q.act(2, { push: 1, turn: .5 })
  q.act(1.5, { push: 1, pace: 8, fast: true })
  q.teacher.did('phone')
  q.teacher.did('map')
  q.act(200, { push: 1 })
  assert.equal(q.page.seen.length, 1)
  assert.deepEqual(q.teacher.left, ['pull', 'dive', 'draw'])
})

test('friends hear once that they can draw on the map, and nobody who walks alone', () => {
  let near = false
  const known = ['walk', 'look', 'run', 'phone'], p = pupil({ known: [...known, 'map'], company: () => near })
  p.act(200, { push: 1 })
  assert.deepEqual(p.page.seen, [])
  near = true
  p.act(30, { push: 1 })
  assert.deepEqual(p.page.seen, [], 'first there is a friend to look at')
  p.act(30, { push: 1 })
  assert.equal(p.page.seen.length, 1)
  assert.match(p.page.seen[0], /^M — рисовать/)
  // On the map they see the pen.
  p.teacher.did('map')
  p.act(900, { push: 1 })
  assert.equal(p.page.seen.length, 1)
  // Whoever has drawn before does not need it.
  const q = pupil({ known, company: () => true })
  q.teacher.did('draw')
  q.act(90, { push: 1 })
  assert.deepEqual(q.page.seen, [])
})

test('a lesson goes as soon as it has been followed, and comes back less and less until then', () => {
  const p = pupil({ known: ['walk', 'look', 'phone', 'map'] })
  p.act(10, { push: 1 })
  assert.match(p.page.text, /Shift/)
  p.act(1, { push: 1, pace: 8, fast: true })
  assert.equal(p.page.text, '')
  assert.ok(p.learnt.includes('run'))
  const idle = pupil({ known: ['walk', 'look', 'phone', 'map'] })
  idle.act(600, { push: 1 })
  assert.equal(idle.page.seen.length, 4, 'after 9, 96, 183 and 350 seconds')
})

test('pushing against something in reach of the hands teaches the jump, once', () => {
  const known = ['walk', 'look', 'run', 'phone', 'map']
  const wall = pupil({ known })
  wall.act(5, { push: 1, pace: 0 })
  assert.equal(wall.page.text, '', 'not at a wall that is too high')
  const p = pupil({ known, can: true })
  p.act(.4, { push: 1, pace: 0 })
  assert.equal(p.page.text, '')
  p.act(.4, { push: 1, pace: 0 })
  assert.match(p.page.text, /^Пробел — залезть$/)
  p.player.climbing = true
  p.act(.1, { push: 1, pace: 0 })
  assert.equal(p.page.text, '')
  p.player.climbing = false
  p.act(100, { push: 1, pace: 0 })
  assert.equal(p.page.seen.length, 1)
  // At a slant one slips along the wall, at a walk and at a run.
  for (const [pace, fast, told] of [[2.6, false, true], [5.4, true, true], [3.8, false, false], [8, true, false]]) {
    const slant = pupil({ known, can: true })
    slant.act(1, { push: 1, pace, fast })
    assert.equal(slant.page.seen.length, +told, `${pace} m/s`)
  }
})

test('the first swim teaches the dive, and nobody is told to run in the water', () => {
  const p = pupil({ known: ['walk', 'look', 'run', 'phone', 'map', 'draw', 'pull'] })
  p.s.swimming = true
  p.act(1.4, { push: 1 })
  assert.match(p.page.text, /C — нырнуть/)
  p.act(.6, { push: 1, duck: true })
  assert.equal(p.page.text, '')
  assert.deepEqual(p.teacher.left, [])
  const q = pupil({ known: ['walk', 'look', 'phone', 'map', 'pull', 'dive'] })
  q.s.swimming = true
  q.act(30, { push: 1, pace: 1.2 })
  assert.equal(q.page.text, '')
  q.s.swimming = false
  q.act(1, { push: 1 })
  assert.match(q.page.text, /бежать/)
})

test('nothing is learnt by accident, and nobody is taught while sitting or holding on', () => {
  const p = pupil({ known: ['walk', 'phone', 'map', 'pull', 'dive'] })
  // Shift held at a wall, and then a link that turns the view.
  p.act(5, { push: 1, pace: 0, fast: true })
  p.s.yaw += 2
  p.act(.1)
  assert.deepEqual(p.learnt, [])
  for (const busy of ['seat', 'hang', 'climb']) {
    const q = pupil({ known: ['walk', 'look', 'pull', 'dive'] })
    q.act(8, { push: 1 })
    q.s[busy] = {}
    q.act(30, { push: 1 })
    assert.equal(q.page.text, '', busy)
    q.s[busy] = null
    q.act(5, { push: 1 })
    assert.match(q.page.text, /Shift/)
  }
})

test('touch and gamepad lessons never name a key, in either language', () => {
  for (const hand of ['touch', 'pad', 'touch', 'pad']) {
    if (hand === 'touch') toggleLanguage()
    const p = pupil({ hand, can: true })
    p.teacher.begin()
    p.act(3, { push: 1 })
    p.act(9, { push: 1, pace: 0 })
    p.s.swimming = true
    p.act(9, { push: 1 })
    p.s.swimming = false
    p.act(100, { push: 1 })
    assert.equal(new Set(p.page.seen).size, 7)
    assert.equal(p.page.seen.some(text => /WASD|Shift|Space|пробел|Esc|\bC\b|\bQ\b|\bM\b/i.test(text)), false, p.page.seen.join('\n'))
  }
})

test('good news comes before a lesson, and a lesson makes room for it', () => {
  const p = pupil({ known: ['walk', 'look', 'phone', 'map'] })
  p.act(8, { push: 1 })
  p.lines.news(() => 'a hill')
  p.act(2, { push: 1 })
  assert.equal(p.page.text, 'a hill')
  p.act(3, { push: 1 })
  assert.match(p.page.text, /Shift/)
  p.lines.news(() => 'a cat')
  p.act(3, { push: 1 })
  assert.equal(p.page.text, 'a cat')
})

test('every find says how many there are, and the achievement for it comes second', () => {
  store.clear()
  const heard = [], bag = pocket(id => heard.push(id), () => null, null, (...find) => heard.push(find))
  bag.petCat('Ryzhik')
  assert.deepEqual(heard, [['cats', 'Ryzhik', 1, 18], 'pet'])
  bag.petCat('Ryzhik')
  assert.equal(heard.length, 2)
  heard.length = 0
  bag.visit('fountain')
  bag.climb(1, 2)
  bag.climb(400, 2)
  bag.climb(800, 2)
  assert.deepEqual(heard, [['places', 'fountain', 1, 25], ['hills', undefined, 1, 3], ['hills', undefined, 2, 3], ['hills', undefined, 3, 3], 'hills'])
  heard.length = 0
  for (const id of ['blueberries', 'alenka', 'home-tea', 'fire-bread']) bag.taste(id)
  assert.deepEqual(heard, [['berries', 'blueberries', 1, 3], ['snacks', 'alenka', 1, 10], ['kitchen', 'home-tea', 1, 5]])
  for (const p of places) bag.visit(p.id)
  assert.equal(heard.filter(([kind]) => kind === 'places').length, 24, 'counting stops at the goal')
})

test('finds and the first achievement read like sentences', () => {
  assert.equal(foundLine('places', 'Фонтан', 3, 25), 'Фонтан · 3 из 25 мест')
  assert.equal(foundLine('cats', 'Рыжик', 1, 27), 'Рыжик · 1 из 27 кошек')
  assert.equal(foundLine('missing', 'Вольт'), 'Пропажа нашлась · Вольт')
  assert.equal(foundLine('poster', 'Пропал кот Вольт'), 'Пропал кот Вольт · приметы в телефоне')
  assert.equal(badgeLine(['Хвостиком', 'A little shadow'], false, 'keys', true), 'Тайное достижение · Хвостиком')
  assert.equal(foundLine('hills', 'Холм выше 60 м', 2, 3), 'Холм выше 60 м · 2 из 3')
  assert.equal(badgeLine(['Первые следы', 'First tracks'], false, 'keys'), 'Достижение · Первые следы')
  assert.equal(badgeLine(['Первые следы', 'First tracks'], true, 'keys'), 'Достижение · Первые следы. Остальные — в телефоне: Q')
  assert.equal(badgeLine(['Первые следы', 'First tracks'], true, 'touch'), 'Достижение · Первые следы. Остальные — в телефоне справа')
  assert.equal(badgeLine(['Привет!', 'Hello there'], true, 'keys'), 'Достижение · Привет! Остальные — в телефоне: Q')
  toggleLanguage()
  assert.equal(foundLine('berries', 'Blueberries', 1, 3), 'Blueberries · 1 of 3 kinds of berry')
  assert.equal(badgeLine(['Первые следы', 'First tracks'], true, 'pad'), 'Achievement · First tracks. The rest are in your phone: Y')
  toggleLanguage()
})

// A garage or a canopy to the north, or a fence with a top one can stand on.
function edge({ height, z = .55, yaw = 0, wall }) {
  const s = { x: 0, z, yaw, season: 0 }, ring = [[-3, 0], [3, 0], [3, -6], [-3, -6]], roof = roofField(() => 0)
  if (!wall) roof.face(ring.map(([x, z]) => [x, height, z]))
  const w = walker({ buildings: wall ? [] : [[11, ring]], lakes: [] }, s, true, () => 0, () => 0,
    wall ? [{ ring: [[-2, 0], [2, 0], [2, -.15], [-2, -.15]], top: () => height }] : [], roof)
  return { s, w }
}

test('the walker knows which edges a jump and two hands can reach', () => {
  for (const wall of [false, true]) for (const [height, can] of [[1, false], [2.4, true], [3, true], [3.5, true], [3.9, false]]) {
    const { s, w } = edge({ height, wall })
    w.step(.5, 0, -1, false)
    const before = JSON.stringify(s)
    assert.equal(w.canPull(0, -1), can, `${wall ? 'fence' : 'roof'} ${height}`)
    assert.equal(JSON.stringify(s), before, 'asking changes nothing')
    assert.equal(w.canPull(0, 1), false, 'not behind the back')
    assert.equal(w.canPull(0, 0), false)
    // The promise holds.
    w.jump()
    let pulled = false
    for (let i = 0; i < 90; i++) {
      w.step(1 / 60, 0, -1, false)
      pulled ||= w.climbing
    }
    if (height > 1.6) assert.equal(pulled, can, `${wall ? 'fence' : 'roof'} ${height}`)
  }
})
