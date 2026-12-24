import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { EventEmitter } from 'node:events'

const paint = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 40 }) : () => {}, set: () => true })
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
globalThis.Path2D ??= class { rect() {} ellipse() {} moveTo() {} }
const { toggleLanguage } = await import('../src/language.js')
const { cleanWords, longestWords } = await import('../src/names.js')
const { allowance, heightMark, onScreen, ownWords, phrases, readingTime, readWords, wayName, whereabouts, wrapWords, writePhrase } = await import('../src/words.js')
const { position, walkParty } = await import('../src/walkParty.js')

function inEnglish(run) {
  toggleLanguage()
  try {
    return run()
  } finally {
    toggleLanguage()
  }
}

test('a phrase is read in the language of whoever hears it', () => {
  for (const [key, [russian, english]] of phrases) {
    const sent = writePhrase(key)
    assert.ok(cleanWords(sent) === sent && sent.length < 40, sent)
    assert.equal(readWords(sent), russian)
    assert.equal(inEnglish(() => readWords(sent)), english)
    assert.equal(readWords(inEnglish(() => writePhrase(key))), russian, 'whatever language it was sent in')
  }
  assert.ok(phrases.size < 10, 'one digit is enough for each')
})

test('an older page still shows the words of a phrase that it does not know', () => {
  assert.equal(readWords('/bears Медведь!'), 'Медведь!')
  assert.equal(readWords('/bears'), '')
  assert.equal(readWords('Просто слова'), 'Просто слова')
  assert.equal(readWords('/Не ключ'), '/Не ключ')
})

test('typed words stay words', () => {
  assert.equal(ownWords('  /come  back '), 'come back')
  assert.equal(ownWords('//  /'), '')
  assert.equal(ownWords(' \n '), '')
  assert.equal(ownWords('<b>Привет</b>'), '<b>Привет</b>', 'they are only ever shown as text')
  assert.equal(ownWords('ы'.repeat(400)).length, longestWords)
  assert.equal(readWords(ownWords('/come here')), 'come here')
})

test('long words wrap into the width there is, whatever is written', () => {
  const measure = text => Array.from(text).length
  assert.deepEqual(wrapWords('иди сюда скорее', 9, measure), ['иди сюда', 'скорее'])
  assert.deepEqual(wrapWords('да', 9, measure), ['да'])
  const long = wrapWords('Ааааааааааааааааа ' + '🌲'.repeat(23), 9, measure)
  assert.ok(long.every(line => measure(line) <= 9 && !line.includes('\ufffd') && line.isWellFormed()))
  assert.equal(long.join(''), 'Ааааааааааааааааа' + '🌲'.repeat(23), 'nothing is lost')
  assert.ok(wrapWords('я'.repeat(5), .5, measure).length === 5, 'also when not even one letter fits')
})

test('nobody can say more than the pages of the others let through', () => {
  const allowed = allowance(), at = []
  for (let t = 0; t < 60000; t += 50) if (allowed(t)) at.push(t)
  assert.equal(at.filter(t => t < 1000).length, 3)
  // The rule of src/walkParty.js for whatever arrives: four at once, then one every 1.43 s.
  let left = 4, last = 0
  for (const t of at) {
    left = Math.min(4, left + (t - last) * .0007)
    last = t
    assert.ok(left >= 1, `refused after ${t} ms`)
    left--
  }
  assert.ok(at.length > 36)
})

test('words stay long enough to be read, and not much longer', () => {
  assert.ok(readingTime('Да') > 3 && readingTime('Да') < 5)
  assert.ok(readingTime('я'.repeat(longestWords)) > 9 && readingTime('я'.repeat(longestWords)) < 13)
})

test('the arrow says who is above whom, and does not flicker about it', () => {
  assert.equal(heightMark(2.4), 0)
  assert.equal(heightMark(2.6), 1)
  assert.equal(heightMark(2.2, 1), 1, 'still up there')
  assert.equal(heightMark(1.9, 1), 0)
  assert.equal(heightMark(-2.2, 1), 0)
  assert.equal(heightMark(-2.6), -1)
  assert.equal(heightMark(-2.6, 1), -1)
})

test('somebody out of sight is said to be where one has to look', () => {
  const me = { x: 100, y: 20, z: 50 }
  const at = (dx, dz, up = 0, yaw = 0) => whereabouts(me, yaw, { x: 100 + dx, y: 20 + up, z: 50 + dz })
  // Ahead is north, to -z.
  assert.equal(at(0, -30), 'ahead')
  assert.equal(at(0, 30), 'behind')
  assert.equal(at(30, 0), 'right')
  assert.equal(at(-30, 0), 'left')
  // Turned to the west.
  assert.equal(at(-30, 0, 0, Math.PI / 2), 'ahead')
  assert.equal(at(0, -30, 0, Math.PI / 2), 'right')
  assert.equal(at(0, -30, 0, Math.PI / 2 + 6 * Math.PI), 'right')
  assert.equal(at(3, -4, 9), 'above')
  assert.equal(at(3, -4, -9), 'below')
  assert.equal(at(0, -30, 9), 'ahead', 'a hill far ahead is ahead')
  assert.equal(at(.1, .1, 1.5), 'above', 'on the shoulders')
  assert.equal(wayName('above'), 'над вами')
  assert.equal(inEnglish(() => wayName('left')), 'on your left')
})

test('a spot in the world is found on the screen', () => {
  const eye = { x: 0, y: 2, z: 0 }, view = { yaw: 0, pitch: 0, fov: 90 }
  assert.deepEqual(onScreen(eye, view, 800, 600, { x: 0, y: 2, z: -10 }), { x: 400, y: 300 })
  const aside = onScreen(eye, view, 800, 600, { x: 5, y: 7, z: -10 })
  assert.ok(Math.abs(aside.x - 550) < 1e-9 && Math.abs(aside.y - 150) < 1e-9)
  assert.equal(onScreen(eye, view, 800, 600, { x: 0, y: 2, z: 10 }), null, 'behind')
  assert.equal(onScreen(eye, view, 800, 600, { x: 20, y: 2, z: -10 }), null, 'beside the picture')
  // Looking up at a wall, a friend high above comes into the middle.
  const up = onScreen(eye, { yaw: 0, pitch: -Math.PI / 4, fov: 60 }, 800, 600, { x: 0, y: 12, z: -10 })
  assert.ok(Math.hypot(up.x - 400, up.y - 300) < 1e-9)
  const west = onScreen(eye, { yaw: Math.PI / 2, pitch: 0, fov: 60 }, 800, 600, { x: -10, y: 2, z: 0 })
  assert.ok(Math.hypot(west.x - 400, west.y - 300) < 1e-9)
})

// Players in one process, joined by plain objects in place of the network.
const hosts = new Map(), walks = []
function makePeer(id) {
  const peer = Object.assign(new EventEmitter(), { open: false, destroy() {} })
  peer.connect = (to, { metadata, serialization }) => {
    const ends = [0, 1].map(() => Object.assign(new EventEmitter(), { serialization, metadata, open: false }))
    for (const [i, c] of ends.entries()) {
      c.send = data => queueMicrotask(() => ends[1 - i].emit('data', data))
      c.close = () => {
        if (!c.open) return
        for (const end of ends) {
          if (!end.open) continue
          end.open = false
          end.emit('close')
        }
      }
    }
    queueMicrotask(() => {
      hosts.get(to).emit('connection', ends[1])
      for (const c of ends) c.open = true
      for (const c of ends) c.emit('open')
    })
    return ends[0]
  }
  queueMicrotask(() => {
    hosts.set(id, peer)
    peer.open = true
    peer.emit('open')
  })
  return peer
}
const player = { surface: () => 27, climbing: false, onRoof: false }
// The names of the others are kept as src/together.js keeps them.
function person(name, hooks = {}) {
  const s = { x: 1190, z: 66, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0, fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }
  const me = { name, names: new Map(), seen: new Set(), heard: [] }
  me.party = walkParty({ makePeer, sample: () => position(s, player),
    receive(p, first, slot) {
      if (!me.seen.has(slot)) me.names.delete(slot)
      me.seen.add(slot)
    },
    removed(slot) {
      me.seen.delete(slot)
      me.names.delete(slot)
    },
    changed(state, code) {
      me.state = state
      me.code = code ?? me.code
    },
    named: () => me.name, onNamed: (called, slot) => me.names.set(slot, called), onSay: (words, slot) => me.heard.push([slot, readWords(words)]), ...hooks })
  walks.push(me.party)
  return me
}
const until = async (ready, what) => {
  for (let i = 0; i < 400; i++) {
    if (ready()) return
    await new Promise(done => setTimeout(done, 10))
  }
  assert.fail(what)
}
async function walkWith(...people) {
  people[0].party.start()
  await until(() => people[0].code, 'the host opens a walk')
  for (const [i, guest] of people.slice(1).entries()) {
    guest.party.start(people[0].code)
    await until(() => people.slice(0, i + 2).every(p => p.seen.size === i + 1), 'everybody sees guest ' + (i + 1))
  }
}
after(() => walks.forEach(party => party.leave()))

test('a name goes with its owner, and the next one in that place has their own', async () => {
  const host = person('Маша'), one = person('Олег'), two = person('Аня'), next = person('')
  await walkWith(host, one, two)
  await until(() => [host, one, two].every(p => p.names.size === 2), 'everybody knows the others')
  assert.deepEqual([...one.names].sort(), [[0, 'Маша'], [2, 'Аня']], 'who came later too')
  one.party.leave()
  await until(() => host.seen.size === 1 && two.seen.size === 1, 'one is gone')
  next.party.start(host.code)
  await until(() => two.seen.size === 2 && next.names.size === 2, 'another has come')
  assert.equal(next.party.slot, 1, 'in the same place')
  await new Promise(done => setTimeout(done, 250))
  assert.equal(host.names.get(1) ?? '', '')
  assert.equal(two.names.get(1) ?? '', '')
  next.name = 'Игорь'
  await until(() => host.names.get(1) === 'Игорь' && two.names.get(1) === 'Игорь', 'a new name arrives in the middle of a walk')
})

test('phrases and typed words reach everybody, also through a host with an older page', async () => {
  // A page from before knows nothing of names and words, and passes them on all the same.
  const host = person('', { named: undefined, onNamed: undefined, onSay: undefined }), one = person('Олег'), two = person('Аня')
  await walkWith(host, one, two)
  one.party.say(writePhrase('rope'))
  one.party.say(ownWords('Тут <b>скользко</b>'))
  await until(() => two.heard.length === 2, 'both arrive')
  assert.deepEqual(two.heard, [[1, 'Скинь верёвку!'], [1, 'Тут <b>скользко</b>']])
  await until(() => two.names.get(1) === 'Олег', 'the name too')
  assert.equal(one.heard.length, 0, 'nobody hears themselves')
})
