// Friends agree on a new morning: the rules of src/dawn.js one by one. How it goes on whole pages is
// in tools/test_saved_town.mjs.
import assert from 'node:assert/strict'
import { ownTime } from './ownTime.mjs'
import { dawnVote, patience } from '../src/dawn.js'
import { position, walkParty } from '../src/walkParty.js'
import { walkPeer } from '../src/walkPeer.js'
import { internet, until } from './coopNetwork.mjs'

const { test } = ownTime()

// A host and guests whose words arrive at once.
function group(count) {
  const all = [], here = new Set(Array.from({ length: count }, (_, i) => i))
  for (let i = 0; i < count; i++) {
    const me = { ends: [], mornings: 0, line: true }
    me.vote = dawnVote({
      self: () => i, leads: () => i === 0, present: () => [...here].filter(n => n !== i),
      ask: word => me.line && (all[0].vote.heard(word, i), true),
      tell(text, to) {
        const [word, who] = text.split(' ')
        for (const p of to === undefined ? all.slice(1) : [all[to]]) if (p.line) p.vote.heard(word, who === undefined ? undefined : +who)
      },
      told: (...news) => me.ends.push(news), begin: () => me.mornings++,
    })
    all.push(me)
  }
  return { all, here, run: seconds => { for (let t = 0; t < seconds; t += .25) for (const p of all) p.vote.step(.25) }, mornings: () => all.map(p => p.mornings) }
}

test('alone there is nobody to ask', () => {
  const { all: [me], mornings } = group(1)
  assert.ok(me.vote.propose())
  assert.deepEqual([mornings(), me.vote.question], [[1], null])
})

test('it takes everybody, and whoever asks again has agreed', () => {
  const { all, mornings } = group(4), [host, one, two, three] = all
  one.vote.propose()
  assert.deepEqual(all.map(p => p.vote.question), [{ by: 1, mine: false, answered: false }, { by: 1, mine: true, answered: true }, { by: 1, mine: false, answered: false }, { by: 1, mine: false, answered: false }])
  host.vote.answer(true)
  two.vote.answer(true)
  assert.deepEqual(mornings(), [0, 0, 0, 0])
  three.vote.propose()
  assert.deepEqual(mornings(), [1, 1, 1, 1])
  assert.ok(all.every(p => !p.vote.question && !p.ends.length))
})

test('no answer is a no, and it is said whose is missing', () => {
  const { all, run, mornings } = group(3), [host, one] = all
  host.vote.propose()
  one.vote.answer(true)
  run(patience - 1)
  assert.ok(host.vote.question)
  run(1.5)
  assert.deepEqual(all.map(p => p.ends), [[['late', 2, true]], [['late', 2, false]], [['late', 2, false]]])
  assert.deepEqual(mornings(), [0, 0, 0])
})

test('whoever goes away is not waited for, and takes their own question along', () => {
  const { all, here, run, mornings } = group(3), [host, one] = all
  host.vote.propose()
  one.vote.answer(true)
  here.delete(2)
  run(.5)
  assert.deepEqual(mornings(), [1, 1, 1])
  one.vote.propose()
  here.delete(1)
  run(.5)
  assert.deepEqual([host.vote.question, host.ends], [null, [['off', 1, false]]])
  assert.equal(host.mornings, 1)
})

test('a town is not put back while its host is out of reach', () => {
  const { all: [host, one], run } = group(2)
  one.line = false
  assert.equal(one.vote.propose(), false)
  one.line = true
  one.vote.propose()
  one.line = false
  run(patience + 6)
  assert.deepEqual([one.ends, host.ends], [[['late', undefined, true]], [['late', 0, false]]])
})

test('an answer belongs to a visit, even if a number changes hands between frames', () => {
  const visits = [{}, {}, {}], asked = []
  let mornings = 0
  const vote = dawnVote({
    self: () => 0, present: () => [1, 2], visit: slot => visits[slot], leads: () => true,
    tell: (word, to) => asked.push([word, to]), begin: () => mornings++,
  })
  vote.propose()
  vote.heard('yes', 1)
  visits[1] = {}
  vote.heard('yes', 2)
  assert.equal(mornings, 0)
  vote.step(.1)
  assert.deepEqual(asked, [['ask 0', undefined], ['ask 0', 1]])
  vote.heard('no', 1)
  assert.equal(vote.question, null)
  vote.heard('ask', 2)
  visits[2] = {}
  vote.heard('yes', 1)
  vote.answer(true)
  assert.equal(mornings, 0)
  assert.deepEqual(asked.at(-1), ['off 2', undefined])
})

test('only the returning player is asked again and the original deadline stands', () => {
  const { all: [host, one, two, three], here, run, mornings } = group(4)
  host.vote.propose()
  one.vote.answer(true)
  here.delete(2)
  two.vote.forget()
  run(patience - 1)
  here.add(2)
  run(.25)
  assert.ok(one.vote.question.answered)
  assert.equal(two.vote.question.answered, false)
  three.vote.answer(true)
  run(1)
  assert.deepEqual(mornings(), [0, 0, 0, 0])
  assert.deepEqual(host.ends, [['late', 2, true]])
})

function pair(strict) {
  const net = internet(), player = { surface: () => 10, climbing: false, onRoof: false }
  if (strict) for (const name of ['host', 'guest']) net.strict.add(name)
  const page = (name, x) => {
    const { Peer, Socket } = net.on(name), me = { words: [] }, s = { mode: 'walk', x, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0 }
    me.party = walkParty({ makePeer: (id, pass, lead) => walkPeer(Peer, id, pass, { Socket, ...lead }), clock: () => performance.now(), sample: () => position(s, player),
      receive() { me.joined = true }, onDawn(word) { me.words.push(word) },
      changed(state, code) { Object.assign(me, { state, code: code ?? me.code }) } })
    return me
  }
  return { net, host: page('host', 0), guest: page('guest', 5) }
}

for (const strict of [false, true]) test(`late answers cannot settle the next morning vote, ${strict ? 'through a server' : 'over a direct link'}`, async () => {
  const { net, host, guest } = pair(strict)
  try {
    host.party.start()
    await until(() => host.code)
    guest.party.start(host.code)
    await until(() => host.joined && guest.joined)
    for (const [old, next] of [['yes', 'no'], ['no', 'yes']]) {
      host.words.length = guest.words.length = 0
      host.party.tellDawn('ask 0')
      await until(() => guest.words.length)
      assert.ok(guest.party.askDawn(old))
      // Cancel and ask again while the answer is still on its way.
      host.party.tellDawn('off 0')
      host.party.tellDawn('ask 0', 1)
      await until(() => guest.words.length === 3)
      assert.ok(guest.party.askDawn(next))
      await until(() => host.words.includes(next))
      assert.deepEqual(host.words, [next])
      host.party.tellDawn('off 0')
      await until(() => guest.words.length === 4)
    }
  } finally {
    guest.party.leave()
    host.party.leave()
    net.close()
  }
})

for (const strict of [false, true]) test(`four hundred things reach whoever joins, ${strict ? 'through a server' : 'over a direct link'}`, async () => {
  const { net, host, guest } = pair(strict)
  try {
    host.party.layOut(Array.from({ length: 450 }, (_, i) => JSON.stringify({ x: i / 10, y: 10, z: 3, k: 'sticks', n: 1, a: 0, s: i })))
    assert.equal(host.party.drops.size, 400)
    host.party.start()
    await until(() => host.code)
    guest.party.start(host.code)
    await until(() => guest.party.drops.size === 400, 9000)
    host.party.sweep()
    await until(() => !guest.party.drops.size, 9000)
  } finally {
    guest.party.leave()
    host.party.leave()
    net.close()
  }
})
