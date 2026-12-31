import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import * as T from 'three'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { invitation, passOn, poseActions, position, readPosition, shorten, walkParty } = await import('../src/walkParty.js')
const { lobbySeats } = await import('../src/lobbySeats.js')
const { preparation } = await import('../src/lobbyRoster.js')
const { pocket } = await import('../src/pocket.js')
const { play } = await import('../src/gameMode.js')
const { dialTrials } = await import('../src/dialPlan.js')
const { storyClock } = await import('../src/storyClock.js')
const { resistance } = await import('../src/resistance.js')
const { tossPlay } = await import('../src/toss.js')
const { heldHelmet, toggleHelmet, useHouse } = await import('../src/powerHousePlan.js')
const { readGrip, writeGrip } = await import('../src/gripPlan.js')
const { cleanName, cleanWords, readName, writeName } = await import('../src/names.js')
const { rodId } = await import('../src/fishPlan.js')
const { trailWalker } = await import('../src/trailWalker.js')
const { pullUp } = await import('../src/roofWalk.js')

// Players in one process, joined by plain objects in place of the network.
const player = { surface: () => 27.123, climbing: false, onRoof: false }
const base = { x: 1190.123, z: 66.321, yaw: 1.234, pitch: -.12, crouch: 0, immersion: 0, jump: 0, fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }
const hosts = new Map(), walks = []
function makePeer(id) {
  const peer = Object.assign(new EventEmitter(), { open: false, destroy() { peer.destroyed = true } })
  peer.connect = (to, { metadata, serialization }) => {
    const ends = [0, 1].map(() => Object.assign(new EventEmitter(), { serialization, metadata, open: false }))
    for (const [i, c] of ends.entries()) {
      c.send = data => queueMicrotask(() => ends[1 - i].emit('data', data))
      c.close = () => {
        if (!c.open) return
        c.open = false
        c.emit('close')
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
function person(more, hooks = {}) {
  const s = { ...base, ...more }, me = { s, seen: new Map(), names: new Map(), heard: [] }
  me.party = walkParty({
    makePeer, sample: () => position(s, player), receive: (p, first, slot) => me.seen.set(slot, p), removed: slot => me.seen.delete(slot),
    changed(state, code) {
      me.state = state
      me.code = code ?? me.code
    },
    named: () => me.name, onNamed: (name, slot) => me.names.set(slot, name), onSay: (words, slot) => me.heard.push([slot, words]), ...hooks,
  })
  walks.push(me.party)
  return me
}
const until = async (ready, what) => {
  for (let i = 0; i < 300; i++) {
    if (ready()) return
    await new Promise(done => setTimeout(done, 10))
  }
  assert.fail(what ?? String(ready))
}
async function group(...people) {
  people[0].party.start()
  await until(() => people[0].code, 'the host opens a walk')
  for (const [i, guest] of people.slice(1).entries()) {
    guest.party.start(people[0].code)
    await until(() => people.slice(0, i + 2).every(p => p.seen.size === i + 1), 'everybody sees guest ' + (i + 1))
  }
  return people
}
after(() => {
  for (const party of walks) party.leave()
})

const sky = { season: 1, weather: 'mist', timeOfDay: 'morning' }
function waiting(name) {
  const me = { name, seen: new Set(), received: [], waves: [], greetings: [] }
  const lobby = me.lobby = lobbySeats({
    party: () => me.party, name: () => me.name, changed() {},
    waved(slot, who) {
      me.waves.push(slot)
      me.greetings.push(who)
    },
  })
  const changed = state => { me.state = state }
  me.party = walkParty({ makePeer, lobby, changed })
  me.load = () => {
    lobby.progress(1)
    me.party.enter({
      changed, sample: () => position(base, player), receive: (p, first, slot) => me.seen.add(slot),
      conditions: () => sky, onConditions: value => { me.sky = value },
      homeNow: () => ['morning'], onHome: row => me.received.push(row),
    })
  }
  walks.push(me.party)
  return me
}

test('the lobby distinguishes a missing friend, a ready vote and an unfinished download, even beyond the planned group size', () => {
  const players = new Map([[1, ['Max', 100, true]]])
  const message = () => preparation(players, 1, 2)
  const missing = message()
  players.set(0, ['Jo', 100, true])
  const start = message()
  assert.notEqual(start, missing)
  players.set(3, ['Вера', 39, false])
  const preparing = message()
  assert.match(preparing, /Вера/)
  players.set(3, ['Вера', 39, true])
  assert.match(message(), /Вера/)
  assert.notEqual(message(), preparing)
  players.set(3, ['Вера', 100, true])
  assert.equal(message(), start)
})

test('the lobby carries names and progress before either town and keeps the same seats for the first morning', async () => {
  const host = waiting('Таня'), guest = waiting('Max'), other = waiting('Лев')
  try {
    await host.party.start()
    host.lobby.plan(3)
    host.lobby.toggle()
    host.lobby.progress(.41)
    await guest.party.start(host.party.session.code)
    await other.party.start(host.party.session.code)
    await until(() => guest.lobby.players().get(2)?.[0] === 'Лев')
    const identity = guest.party.session
    assert.equal(guest.lobby.size, 3)
    assert.deepEqual(guest.lobby.players().get(0), ['Таня', 41, true])
    guest.lobby.plan(4)
    assert.equal(guest.lobby.size, 3)
    guest.lobby.toggle()
    guest.load()
    await until(() => host.lobby.players().get(1)?.[2])
    assert.deepEqual(host.lobby.players().get(1), ['Max', 100, true])
    assert.equal(guest.seen.size, 0)
    assert.deepEqual(guest.received, [])
    host.load()
    await until(() => guest.received.length && host.seen.has(1))
    assert.equal(host.seen.size, 1)
    assert.deepEqual(guest.received, ['morning'])
    assert.deepEqual(guest.sky, sky)
    assert.deepEqual(guest.party.session, identity)
    other.load()
    await until(() => other.received.length && guest.seen.has(2))
    assert.deepEqual(other.received, ['morning'])
    host.lobby.plan(4)
    assert.equal(host.lobby.ready, false)
  } finally {
    for (const p of [other, guest, host]) p.party.leave()
  }
})

test('lobby waves reach the other seats once without posing, voting or letting a guest speak for another', async () => {
  const host = waiting('Max'), guest = waiting('Jo'), other = waiting('Лев')
  try {
    await host.party.start()
    assert.equal(host.party.lobbyWave(), false)
    const { code } = host.party.session
    let link
    hosts.get(invitation(code).id).once('connection', conn => { link = conn })
    await guest.party.start(code)
    await other.party.start(code)
    await until(() => guest.lobby.players().size === 3 && other.lobby.players().get(1)?.[0] === 'Jo')
    const before = host.lobby.row()
    for (const text of ['lobby-wave 0', 'lobby-wave 2', 'lobby-wave!', 'lobby-wave ']) link.emit('data', text)
    assert.deepEqual(host.waves, [])
    assert.ok(guest.party.lobbyWave())
    assert.equal(guest.party.lobbyWave(), false)
    await until(() => other.waves.length)
    link.emit('data', 'lobby-wave')
    assert.ok(host.party.lobbyWave())
    await until(() => guest.waves.length === 2)
    for (const p of [host, guest, other]) {
      assert.deepEqual(p.waves, [1, 0])
      assert.equal(p.seen.size, 0)
      assert.equal(p.lobby.ready, false)
    }
    assert.equal(host.lobby.row(), before)
    other.lobby.close()
    assert.equal(other.party.lobbyWave(), false)
  } finally {
    for (const p of [other, guest, host]) p.party.leave()
  }
})

test('a wave just after a name edit reaches every seat with the new name', async () => {
  const people = ['Max', 'Jo', 'Nat', 'Anton'].map(waiting)
  const [host, , , guest] = people
  try {
    await host.party.start()
    for (const friend of people.slice(1)) await friend.party.start(host.party.session.code)
    await until(() => people.every(p => p.lobby.players().get(3)?.[0] === 'Anton'))
    guest.name = 'Шура'
    assert.ok(guest.party.lobbyWave())
    await until(() => people.every(p => p.waves.length))
    for (const p of people) {
      assert.deepEqual(p.waves, [3])
      assert.deepEqual(p.greetings, ['Шура'])
    }
  } finally {
    for (const p of people.reverse()) p.party.leave()
  }
})

test('a departing lobby guest frees a seat without leaving their name or readiness behind', async () => {
  const host = waiting('Al'), guest = waiting('Max'), next = waiting('Jo')
  try {
    await host.party.start()
    guest.lobby.toggle()
    await guest.party.start(host.party.session.code)
    await until(() => host.lobby.players().get(1)?.[2])
    for (const text of ['[3,[]]', '["<b>",90,false]', '["A",999,true]', '["A",1,1]', 'null', '{'])
      host.lobby.match(text, 1)
    assert.deepEqual(host.lobby.players().get(1), ['Max', 0, true])
    guest.party.leave()
    await until(() => host.lobby.players().size === 1)
    await next.party.start(host.party.session.code)
    await until(() => host.lobby.players().get(1)?.[0] === 'Jo')
    assert.deepEqual(host.lobby.players().get(1), ['Jo', 0, false])
  } finally {
    for (const p of [guest, next, host]) p.party.leave()
  }
})

test('a lobby guest in the original host’s seat sees everyone after the lead changes hands', async () => {
  const host = waiting('Max'), guest = waiting('Jo')
  try {
    // The second player leads now. The new guest gets the vacant first seat.
    const code = 'K2-' + 'a'.repeat(32) + '-' + 'b'.repeat(32)
    await host.party.start(code, { host: true, slot: 0, faces: '1023', term: 1 })
    await guest.party.start(code)
    await until(() => guest.party.lead === 1 && guest.lobby.players().size === 2, 'new guest sees both seats')
    assert.equal(guest.party.slot, 0)
    assert.deepEqual([...guest.lobby.players()], [[0, ['Jo', 0, false]], [1, ['Max', 0, false]]])
  } finally {
    guest.party.leave()
    host.party.leave()
  }
})

test('an invite from a loaded save shows its real waiting seats before a new friend has a pose', async () => {
  let size = 3, host
  const board = lobbySeats({
    party: () => host.party, name: () => 'Max', changed() {},
    inTown: {
      size: () => size,
      player: n => n === 0 ? ['Max', 100, true] : n === 1 ? ['Jo', 100, false] : undefined,
    },
  })
  host = person({}, { waitingLobby: board })
  const first = person({}), guest = waiting('Лев')
  try {
    await group(host, first)
    guest.lobby.progress(.37)
    await guest.party.start(host.code)
    await until(() => guest.lobby.players().get(1)?.[0] === 'Jo')
    await until(() => board.players().get(2)?.[0] === 'Лев')
    assert.equal(guest.lobby.size, 3)
    assert.deepEqual(guest.lobby.players().get(0), ['Max', 100, true])
    assert.deepEqual(board.players().get(2), ['Лев', 37, false])
    assert.equal(host.seen.size, 1)
    board.match('playing', 2, true)
    guest.lobby.match('playing', 1, true)
    guest.lobby.match('playing', 0, false)
    assert.ok(!board.playing && !guest.lobby.playing)
    size = 4
    await until(() => guest.lobby.size === 4)
    guest.party.leave()
    await until(() => board.players().size === 2)
  } finally {
    for (const p of [guest, first, host]) p.party.leave()
  }
})

test('a loading late arrival sees the friends already standing still before spawning beside the host', async () => {
  const host = person({}, { conditions: () => sky, homeNow: () => ['late'] }), guest = waiting('Alex')
  const first = person({ x: base.x + 1 }), second = person({ x: base.x - 1 })
  try {
    await group(host, first, second)
    await guest.party.start(host.code)
    await until(() => guest.state === 'connected')
    await until(() => guest.lobby.playing)
    assert.equal(guest.received.length, 0)
    assert.equal(guest.seen.size, 0)
    assert.equal(host.seen.size, 2)
    guest.load()
    await until(() => guest.received.length)
    assert.deepEqual([...guest.seen], [first.party.slot, second.party.slot, host.party.slot])
    assert.deepEqual(guest.sky, sky)
    assert.deepEqual(guest.received, ['late'])
  } finally {
    for (const p of [guest, second, first, host]) p.party.leave()
  }
})

test('the last part of loading can finish between the welcome and the first network tick', async () => {
  const host = person({}, { conditions: () => sky, homeNow: () => ['late'] }), guest = waiting('Jo')
  try {
    await host.party.start()
    await guest.party.start(host.code)
    await new Promise(done => setImmediate(done))
    assert.equal(guest.state, 'connected')
    guest.load()
    await until(() => guest.received.length)
    assert.deepEqual(guest.sky, sky)
  } finally {
    guest.party.leave()
    host.party.leave()
  }
})

test('a shared walk pools Tishka clues on joining, after a find and for late arrivals', async () => {
  const bags = [1, 2, 0].map(tishkaTrail => pocket(undefined, () => ({
    getItem: () => JSON.stringify({ tishkaTrail }), setItem() {},
  }), null))
  const people = bags.map(bag => person({}, {
    trailNow: () => bag.tishkaTrail, onTrail: bits => bag.followTishka(bits),
  }))
  const [host, guest, late] = people
  try {
    await group(host, guest)
    await until(() => bags[0].tishkaTrail === 3 && bags[1].tishkaTrail === 3)
    bags[1].followTishka(4)
    guest.party.trail(bags[1].tishkaTrail)
    await until(() => bags[0].tishkaTrail === 7)
    bags[0].petCat('Tishka')
    assert.ok(bags[0].answerTishka('wool'))
    late.party.start(host.code)
    await until(() => bags[2].tishkaTrail === 7)
    for (const bag of bags.slice(1)) {
      assert.equal(bag.petted.has('Tishka'), false)
      assert.equal(bag.knowsRecipe('signal'), false)
    }
  } finally {
    for (const p of people.reverse()) p.party.leave()
  }
})

test('only the host can announce the time or start an automatic morning', async () => {
  const news = [[], [], []]
  const groupPages = await group(...news.map((list, i) => person({ x: base.x + i }, {
    watchNow: () => i + 1 + ' 25', onWatch: row => list.push(row), onDawn: word => list.push(word),
  })))
  const [host, guest] = groupPages
  try {
    assert.deepEqual(news, [[], ['1 25'], ['1 25']])
    assert.ok(guest.party.askDawn('auto'))
    host.party.tellDawn('auto 1')
    host.party.tellDawn('auto')
    assert.ok(guest.party.askDawn('ask'))
    await until(() => news[0].includes('ask') && news[2].includes('auto'))
    assert.deepEqual(news, [['ask'], ['1 25', 'auto'], ['1 25', 'auto']])
  } finally {
    for (const p of groupPages.reverse()) p.party.leave()
  }
})

test('morning votes still accept an earlier guest and an immediate change of mind', async () => {
  const words = [], heard = [], legacy = []
  const host = person({}, { onWatch() {}, onDawn(word, by) {
    words.push([word, by])
    if (word === 'ask') host.party.tellDawn('ask ' + by)
  } })
  const current = person({ x: base.x + 1 }, { onDawn: word => heard.push(word) })
  const earlier = person({ x: base.x + 2 }, {
    makePeer(id) {
      const peer = makePeer(id), connect = peer.connect
      peer.connect = (to, options) => {
        delete options.metadata.dawnRounds
        delete options.metadata.dawnAck
        const channel = connect(to, options)
        channel.on('data', message => { if (message.startsWith('dawn ')) legacy.push(message) })
        return channel
      }
      return peer
    },
    onDawn(word) { if (word === 'ask') earlier.party.askDawn('yes') },
  })
  await group(host, current, earlier)
  try {
    host.party.tellDawn('ask 0')
    await until(() => words.length)
    assert.deepEqual(legacy, ['dawn ask 0'])
    assert.deepEqual(words, [['yes', 2]])
    host.party.tellDawn('off 0')
    await until(() => heard.includes('off'))
    // The cancellation leaves before the host's echo arrives.
    assert.ok(current.party.askDawn('ask'))
    assert.ok(current.party.askDawn('no'))
    await until(() => words.length >= 3)
    assert.deepEqual(words.slice(1, 3), [['ask', 1], ['no', 1]])
    host.party.tellDawn('now')
    await until(() => legacy.includes('dawn now') && heard.includes('now'))
    assert.ok(earlier.party.toss({ x: base.x, y: 27, z: base.z, k: 'leaves', n: 1, a: 0, s: 4 }))
    await until(() => host.party.drops.size === 1)
  } finally {
    for (const p of [earlier, current, host]) p.party.leave()
  }
})

test('an Explore reset keeps the chosen weather but leaves both players in the morning with both TVs off', async () => {
  for (const queued of [true, false]) {
    // The host already has the right hour and power settings, so clearing
    // the guest's request alone would leave their screens disagreeing.
    const town = { ...sky, event: 'none' }, seen = {}, power = {}, changed = []
    const host = person({}, {
      conditions: () => town, onConditions: edits => Object.assign(town, edits),
      tvTime: () => null, onTV: (value, set) => changed.push([set, value]),
    })
    let wire, morning
    const guest = person({ x: base.x + 1 }, {
      makePeer(id) {
        const peer = makePeer(id), connect = peer.connect
        peer.connect = (...args) => (wire = connect(...args))
        return peer
      },
      onConditions: edits => Object.assign(seen, edits),
      onTV: (value, set) => { power[set] = value },
      onDawn: word => { morning = word },
    })
    await group(host, guest)
    try {
      await until(() => seen.timeOfDay && power.lounge === null)
      // Either the outgoing buffer is full or the host calls dawn as
      // the previous night's switches cross its message on the wire.
      if (queued) wire.dataChannel = { bufferedAmount: 5000 }
      for (const [key, value] of Object.entries({ season: 3, weather: 'snow', event: 'new-year', timeOfDay: 'night' })) {
        seen[key] = value
        guest.party.changeCondition(key, value)
      }
      for (const set of ['study', 'lounge']) {
        power[set] = 0
        guest.party.switchTV(true, set)
      }
      host.party.tellDawn('now')
      await until(() => morning === 'now')
      if (queued) wire.dataChannel.bufferedAmount = 0
      await until(() => town.weather === 'snow' && power.study === null && power.lounge === null)
      assert.deepEqual(town, { season: 3, weather: 'snow', event: 'new-year', timeOfDay: 'morning' })
      assert.deepEqual(seen, town)
      assert.deepEqual(changed, [])
      assert.deepEqual(power, { study: null, lounge: null })
      guest.party.changeCondition('timeOfDay', 'evening')
      guest.party.switchTV(true)
      await until(() => seen.timeOfDay === 'evening' && changed.length)
      assert.deepEqual(changed, [['study', 0]])
    } finally {
      guest.party.leave()
      host.party.leave()
    }
  }
})

test('the morning cancels queued switches and answers old kitchen and snow requests', async () => {
  const changes = [], replies = []
  const host = person({}, {
    onWatch() {}, onTV: power => changes.push(power),
    onHome(text) { changes.push(text); return true },
    onTea(text) { changes.push(text); return true },
  })
  const guest = person({ x: base.x + 1 }, {
    onWatch() {}, onHome: text => replies.push(text), onTea: text => replies.push(text),
  })
  await group(host, guest)
  try {
    guest.party.switchTV(true)
    host.party.tellDawn('auto')
    // Sent in the old town, received after the host calls dawn.
    assert.ok(guest.party.askHome('water flush'))
    assert.ok(guest.party.askHome('tape unfit'))
    assert.ok(guest.party.askHome('snow wear 1 1 1 0'))
    assert.ok(guest.party.askTea('take 1'))
    await until(() => replies.length === 3)
    assert.deepEqual(replies, ['tape no', 'snow no', 'no'])
    // Leave time for a batched switch to reach the host.
    await new Promise(done => setTimeout(done, 250))
    assert.deepEqual(changes, [])
    guest.party.switchTV(true)
    assert.ok(guest.party.askHome('water flush'))
    assert.ok(guest.party.askTea('take 1'))
    await until(() => changes.length === 3)
    assert.deepEqual(changes, ['water flush', 'take 1', 0])
  } finally {
    guest.party.leave()
    host.party.leave()
  }
})

test('the guest gets credit for each dial change when the replies arrive together', async t => {
  play('tuesday')
  t.after(() => play('explore'))
  const town = { ...sky, event: 'none', dial: 3 }, seen = { ...sky, event: 'none' }
  const earned = [], replies = []
  const trial = dialTrials(seen, { neural: true, learn: key => earned.push(key) })
  const host = person({ dial: 3 }, { conditions: () => town, onConditions: edit => Object.assign(town, edit) })
  const guest = person({}, { onConditions: (next, tried) => replies.push(() => {
    trial.confirm(next, tried)
    Object.assign(seen, next)
  }) })
  const other = person()
  try {
    await group(host, guest, other)
    for (const apply of replies.splice(0)) apply()
    // A report of a friend's edit can arrive while ours is in flight.
    trial.request('event', 'new-year')
    other.party.changeCondition('event', 'new-year')
    await until(() => replies.length)
    for (const apply of replies.splice(0)) apply()
    assert.deepEqual(earned, [])
    for (const [key, value] of [['season', 2], ['weather', 'rain'], ['weather', 'clear'], ['timeOfDay', 'night']]) {
      trial.request(key, value)
      guest.party.changeCondition(key, value)
      const count = replies.length
      await until(() => town[key] === value && replies.length > count)
    }
    for (const apply of replies) apply()
    assert.deepEqual(seen, { season: 2, weather: 'clear', timeOfDay: 'night', event: 'new-year' })
    assert.deepEqual(earned, ['dial-leaf', 'dial-sky', 'dial-hour'])
  } finally {
    for (const p of [guest, other, host]) p.party.leave()
  }
})

test('a guest’s equipped watch sets the shared pace until stowed or away', async t => {
  play('tuesday')
  t.after(() => play('explore'))
  const pages = [1, 2, 0].map(watchGrade => {
    const p = person()
    const localStorage = { getItem: key => key.endsWith('pocket.v1') ? JSON.stringify({ noticedRepeat: true, watchGrade }) : null, setItem() {} }
    p.bag = pocket(undefined, () => localStorage, null)
    Object.defineProperty(p.s, 'watchTier', { get: () => p.bag.watchTier })
    p.watch = storyClock({ localStorage }, () => p.bag.watchTier, () => p.seen.values())
    return p
  })
  const [host, wearer, other] = pages
  try {
    await group(...pages)
    const see = check => [host, other].every(p => check(p.seen.get(wearer.party.slot)))
    assert.ok(see(p => p.watchTier === 2))
    assert.ok(pages.every(p => p.watch.duration === 2700))
    host.watch.step(150)
    assert.equal(host.watch.time, '07:00')

    wearer.s.busy = 'away'
    wearer.party.moved(true)
    await until(() => see(p => p.busy === 'away'))
    assert.equal(host.watch.duration, 1800)
    assert.equal(other.watch.duration, 1800)
    host.watch.step(100)
    assert.equal(host.watch.time, '08:00')

    delete wearer.s.busy
    assert.ok(wearer.bag.clip('watch', null))
    wearer.party.moved(true)
    await until(() => see(p => !p.busy && !('watchTier' in p)))
    assert.ok(pages.every(p => p.watch.duration === 1800))
    assert.ok(host.bag.clip('watch', null))
    host.party.moved(true)
    await until(() => pages.every(p => p.watch.duration === 900))
    host.watch.step(50)
    assert.equal(host.watch.time, '09:00')
  } finally {
    for (const p of [other, wearer, host]) p.party.leave()
  }
  const pose = position(base, player)
  for (const watchTier of [3, '2', null]) assert.ok(!('watchTier' in readPosition(JSON.stringify({ ...pose, watchTier }))))
  play('explore')
  assert.ok(!('watchTier' in position({ ...base, watchTier: 2 }, player)))
  assert.ok(!('watchTier' in readPosition(JSON.stringify({ ...pose, watchTier: 2 }))))
})

test('each guest sees the other breakfast places change while everyone stands still', async t => {
  play('tuesday')
  t.after(() => play('explore'))
  const pages = [1, 3, 0].map(breakfast => person({ watch: { day: 4 }, tea: { placemat: true, breakfast } }))
  const [, guest] = pages
  const agree = () => pages.every(from => pages.every(to => {
    if (to === from) return true
    const p = to.seen.get(from.party.slot)
    return p?.breakfastDay === from.s.watch.day && p.breakfast === from.s.tea.breakfast
  }))
  try {
    await group(...pages)
    assert.ok(agree())
    const changed = poseActions()
    changed(guest.s, player)
    guest.s.tea.breakfast = 2
    assert.ok(changed(guest.s, player))
    assert.ok(!changed(guest.s, player))
    guest.party.moved(true)
    await until(agree)
    // The regular pump also carries the empty plate without a movement event.
    guest.s.tea.breakfast = 0
    await until(agree)
    changed(guest.s, player)
    guest.s.watch.day++
    assert.ok(changed(guest.s, player))
    await until(agree)
  } finally {
    for (const p of pages.reverse()) p.party.leave()
  }
})

test('breakfast is a validated story-only mark, even on a fully equipped step through the host', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const usual = position(base, player), watch = { day: 1 }, tea = { placemat: true, breakfast: 0 }
  const marked = position({ ...base, watch, tea }, player)
  assert.deepEqual(marked, { ...usual, b: 4 })
  assert.deepEqual(position({ ...base, tea }, player), usual)
  assert.deepEqual(position({ ...base, watch }, player), usual)
  for (const day of [undefined, 0, 1.5, '1', 1000000])
    assert.deepEqual(position({ ...base, watch: { day }, tea }, player), usual)
  for (const breakfast of [undefined, -1, '1', 2.5, 4])
    assert.deepEqual(position({ ...base, watch, tea: { ...tea, breakfast } }, player), usual)
  assert.deepEqual(position({ ...base, watch, tea: { ...tea, placemat: false } }, player), usual)
  for (const b of [3, '4', 4.5, 4000000, null, true]) {
    const text = JSON.stringify({ ...usual, b, breakfast: 3, breakfastDay: 1 })
    assert.deepEqual(readPosition(text), usual)
    assert.deepEqual(JSON.parse(passOn(text)), usual)
  }
  const s = { ...base, watch: { day: 999999 }, tea: { ...tea, breakfast: 3 }, pack: true, receiver: true,
    neural: true, watchTier: 2, mapper: true, dial: 3, hat: 'ushanka', packedHelmet: 2, top: 'teal', bottom: 'jeans',
    flashlight: true, smart: 1, pot: { dish: 'home-borsch', ready: true }, food: 'home-tea', foodLeft: 1,
    seat: { yaw: 1.234 }, busy: 'phone', use: { x: 1190.433, y: 27.414, z: 66.309 } }
  const text = JSON.stringify({ ...position(s, player), t: 99999 })
  const short = shorten(text), full = readPosition(text)
  assert.equal(full.breakfastDay, 999999)
  assert.equal(full.breakfast, 3)
  assert.deepEqual(readPosition(short, true), full)
  const relayed = passOn(short, full)
  assert.equal(JSON.parse(relayed).b, 3999999)
  const stamped = JSON.stringify({ ...JSON.parse(relayed), t: 99999 })
  assert.ok(('from 1 ' + stamped).length <= 440)
  assert.deepEqual(readPosition(stamped), full)
  assert.equal(readPosition(text.padEnd(433)), undefined)
  assert.equal(readPosition(JSON.stringify(usual).padEnd(421)), undefined)
  play('explore')
  assert.deepEqual(position({ ...base, watch, tea }, player), usual)
  assert.deepEqual(readPosition(JSON.stringify(marked)), usual)
})

test('nearby sounds reach the host and other guests once, never the sender', async () => {
  const heard = [[], [], [], []]
  const [host, one, two, three] = await group(...heard.map((list, i) =>
    person({ x: base.x + i }, { onSound: (cue, slot) => list.push([slot, cue]) })))
  try {
    one.party.sound('step leaves 4')
    one.party.sound('step leaves 4')
    one.party.sound('crunch')
    two.party.sound('land snow 0')
    three.party.sound('step no-such-surface 2')
    host.party.sound('sip')
    await until(() => heard[3].length >= 4)
    const all = [[0, { kind: 'sip' }], [1, { surface: 'leaves', pace: 4, landing: false }],
      [1, { kind: 'crunch' }], [2, { surface: 'snow', pace: 0, landing: true }]]
    for (const [me, list] of heard.entries()) {
      assert.deepEqual(list.sort(([a], [b]) => a - b), all.filter(([slot]) => slot !== me))
    }
  } finally {
    for (const p of [three, two, one, host]) p.party.leave()
  }
})

test('hat changes travel with ordinary and short steps, including an explicitly bare head', () => {
  const changed = poseActions(), s = { ...base }, usual = position(s, player)
  assert.ok(!('hat' in usual))
  changed(s, player)
  for (const hat of [null, 'pompom', 'ushanka', 'cap', 'brim', null, undefined]) {
    s.hat = hat
    assert.ok(changed(s, player))
    assert.ok(!changed(s, player))
    const step = JSON.stringify(position(s, player)), short = shorten(step)
    const expected = hat === undefined ? usual : { ...usual, hat }
    assert.deepEqual(readPosition(step), expected)
    assert.deepEqual(readPosition(passOn(short, readPosition(short, true))), expected)
  }
  for (const hat of [false, 0, 'helmet', 'constructor', ['cap'], {}]) {
    const step = JSON.stringify({ ...usual, hat })
    assert.deepEqual(readPosition(step), usual)
    assert.deepEqual(JSON.parse(passOn(step)), usual)
  }
})

test('a step shares only the worn garments, and each rail has its own numbers', () => {
  const usual = position(base, player)
  const s = { ...base, top: 'teal', bottom: 'jeans', roubles: 30, wardrobe: ['puffer'] }
  const step = position(s, player)
  assert.deepEqual(step, { ...usual, top: 0, bottom: 0 })
  const text = JSON.stringify(step), short = shorten(text)
  const expected = { ...usual, top: 'teal', bottom: 'jeans' }
  assert.deepEqual(readPosition(text), expected)
  assert.deepEqual(readPosition(passOn(short, readPosition(short, true))), expected)
  assert.deepEqual(position({ ...s, top: 'jeans', bottom: 'teal' }, player), usual)
  const plain = position({ ...base, top: 'baseTop', bottom: 'baseBottom' }, player)
  assert.deepEqual(plain, { ...usual, top: 4, bottom: 2 })
  const packet = shorten(JSON.stringify(plain))
  assert.deepEqual(readPosition(passOn(packet, readPosition(packet, true))), { ...usual, top: 'baseTop', bottom: 'baseBottom' })
  const covered = position({ ...s, canvas: true }, player)
  assert.deepEqual(covered, { ...usual, canvas: true, bottom: 0 })
  assert.deepEqual(readPosition(passOn(JSON.stringify({ ...covered, top: 0 }))), { ...usual, canvas: true, bottom: 'jeans' })
  for (const id of [-1, 1.2, 99, '0', 'constructor', null, false, [0], {}]) {
    const raw = JSON.stringify({ ...usual, top: id, bottom: id })
    assert.deepEqual(readPosition(raw), usual)
    assert.deepEqual(JSON.parse(passOn(raw)), usual)
  }
})

test('a guest changing clothes without walking is seen by the host and the other guest', async () => {
  const [host, guest, other] = await group(person(), person({ top: 'stripeKnit', bottom: 'trousers' }), person())
  try {
    const seen = () => [host, other].every(p => {
      const pose = p.seen.get(guest.party.slot)
      return pose && !!pose.canvas === !!guest.s.canvas &&
        pose.top === (guest.s.canvas ? undefined : guest.s.top) && pose.bottom === guest.s.bottom
    })
    const changed = poseActions()
    changed(guest.s, player)
    assert.ok(seen())
    for (const change of [{ top: 'hoodieOrange' }, { canvas: true }, { canvas: false }, { top: 'baseTop', bottom: 'baseBottom' }, { bottom: undefined }, { top: undefined }]) {
      Object.assign(guest.s, change)
      assert.ok(changed(guest.s, player))
      assert.ok(!changed(guest.s, player))
      guest.party.moved(true)
      await until(seen)
    }
  } finally {
    for (const p of [other, guest, host]) p.party.leave()
  }
})

test('two guests trade their actual starter hats across dawn and the host sees both changes', async () => {
  function guest() {
    const p = person({ mode: 'walk', season: 3 }, { onPickup(item) {
      const { item: hat } = p.toss.collect(item)
      if (hat && !p.bag.hat) assert.ok(p.bag.wearHat(hat))
      p.party.moved(true)
    } })
    let saved
    p.load = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, v) => { saved = v } }), null, undefined, () => p.party.slot)
    p.bag = p.load()
    Object.defineProperty(p.s, 'hat', { get: () => p.bag.hat })
    p.toss = tossPlay({ s: p.s, bag: p.bag, drops: () => p.party.drops, send: p.party.toss,
      player: { ...player, dropPoint: () => ({ x: base.x, y: player.surface(), z: base.z - 1 }) } })
    return p
  }
  const pages = await group(person(), guest(), guest()), [host, one, two] = pages
  const at = { x: base.x, z: base.z, y: player.surface() }
  const agree = () => [one, two].every(from => pages.every(to => from === to || from.s.hat === to.seen.get(from.party.slot)?.hat))
  try {
    assert.ok(host.party.toss({ ...at, k: 'sticks', s: 0 }))
    for (const [p, k] of [[one, 'ushanka'], [two, 'cap']]) {
      assert.equal(p.s.hat, k)
      assert.equal(resistance(p.s).affected, k === 'cap')
      assert.equal(p.toss.put(k), k)
      assert.equal(p.load().hat, null)
      assert.equal(resistance(p.s).cold, 3)
      p.party.moved(true)
    }
    await until(() => agree() && pages.every(p => p.party.drops.size === 3))
    host.party.sweep(true)
    await until(() => pages.every(p => p.party.drops.size === 2))
    const ids = new Map(Array.from(host.party.drops, ([id, item]) => [item.k, id]))
    one.party.pickUp(ids.get('cap'))
    two.party.pickUp(ids.get('ushanka'))
    await until(() => agree() && pages.every(p => !p.party.drops.size))
    assert.equal(one.load().hat, 'cap')
    assert.equal(two.load().hat, 'ushanka')
    assert.equal(resistance(one.s).affected, true)
    assert.equal(resistance(two.s).affected, false)
    assert.equal(one.toss.put('cap'), 'cap')
    await until(() => host.party.drops.size === 1)
    const [last] = host.party.drops.keys()
    await until(() => [one, two].every(p => p.party.drops.has(last)))
    one.party.pickUp(last)
    two.party.pickUp(last)
    await until(() => pages.every(p => !p.party.drops.size))
    const copies = p => Number(p.bag.hat === 'cap') + p.bag.hats('cap')
    assert.equal(copies(one) + copies(two), 1)
  } finally {
    for (const p of [two, one, host]) p.party.leave()
  }
})

test('guests swap jackets and boots on the ground, and everybody sees whose they are now wearing', async () => {
  function guest() {
    const p = person({ mode: 'walk', season: 1 }, { onPickup(item) {
      const { item: id } = p.toss.collect(item)
      if (id) assert.ok(p.bag.wears(id) || (p.bag.wearGarment('top', id) || p.bag.wearPair('feet', id)))
      p.party.moved(true)
    }, onReturn: item => p.toss.collect(item, true) })
    let saved
    p.load = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, v) => { saved = v } }), null, undefined, () => p.party.slot)
    p.bag = p.load()
    for (const key of ['hat', 'top', 'bottom', 'shoes', 'socks', 'bareHands']) Object.defineProperty(p.s, key, { get: () => p.bag[key] })
    p.toss = tossPlay({ s: p.s, bag: p.bag, drops: () => p.party.drops, send: p.party.toss,
      player: { ...player, dropPoint: () => ({ x: base.x, y: player.surface(), z: base.z - 1 }) } })
    return p
  }
  const pages = await group(guest(), guest(), guest()), [host, one, two] = pages
  const everybody = check => until(() => pages.every(check))
  const seen = who => pages.filter(p => p !== who).map(p => p.seen.get(who.party.slot))
  try {
    for (const p of [one, two]) for (const id of ['starterJacket', 'starterBoots']) {
      assert.ok(p.toss.put(id))
      p.party.moved(true)
    }
    await everybody(p => p.party.drops.size === 4 && Array.from(p.party.drops.keys()).every(id => id > 0))
    assert.deepEqual(Array.from(host.party.drops.values(), item => item.k).sort(), ['jacketAmber', 'jacketPink', 'starterBoots', 'starterBoots'])
    await until(() => [one, two].every(who => seen(who).every(pose => pose.top === 'baseTop' && pose.socks)))
    // What was left for a friend is still there after midnight.
    host.party.sweep(true)
    for (const [p, k, id] of [[one, 'jacketPink', 'jacketPink'], [two, 'jacketAmber', 'jacketAmber']]) {
      const [drop] = Array.from(host.party.drops).find(([, item]) => item.k === k)
      assert.ok(p.party.pickUp(drop))
      await until(() => p.bag.top === id && seen(p).every(pose => pose.top === id))
      assert.equal(p.load().top, id)
    }
    // Both reach for the same boots.
    const [boots] = Array.from(host.party.drops).find(([, item]) => item.k === 'starterBoots')
    for (const p of [one, two]) p.party.pickUp(boots)
    await everybody(p => p.party.drops.size === 1)
    assert.equal(one.bag.wears('starterBoots') + two.bag.wears('starterBoots'), 1)
    // Your own colour is your own jacket again.
    assert.equal(one.toss.put('jacketPink'), 'jacketPink')
    await until(() => two.party.drops.size === 2 && Array.from(two.party.drops.keys()).every(id => id > 0))
    two.party.pickUp(Array.from(two.party.drops).find(([, item]) => item.k === 'jacketPink')[0])
    await until(() => two.bag.packed('starterJacket') + Number(two.bag.wears('starterJacket')) === 1)
  } finally {
    for (const p of [two, one, host]) p.party.leave()
  }
})

test('the host and another guest keep the same peg empty until a packed helmet is returned', async () => {
  const [host, one, two] = await group(person(), person({ helmet: 3 }), person())
  const both = check => [host, two].every(p => check(p.seen.get(1)))
  try {
    assert.ok(both(p => p.helmet === 3))
    assert.ok(toggleHelmet(one.s))
    one.party.moved(true)
    await until(() => both(p => !p.helmet && heldHelmet(p) === 3))
    useHouse(one.s, { act: 'doff', n: 3 })
    one.party.moved(true)
    await until(() => both(p => !heldHelmet(p)))
  } finally {
    for (const p of [two, one, host]) p.party.leave()
  }
})

test('guests see what the other guests hold, and not only the host does', async () => {
  const [host, one, two] = await group(person({ food: 'alenka', foodLeft: 3 }), person({ x: 1192, food: 'buratino', foodLeft: 3, offer: 'clink' }), person({ x: 1194, can: 'sprayRed', spraying: 1.2 }))
  const hand = p => p && Object.fromEntries(['food', 'left', 'can', 'spray', 'up'].filter(k => p[k] != null).map(k => [k, p[k]]))
  assert.deepEqual(hand(two.seen.get(1)), { food: 'buratino', left: 3, up: 'clink' })
  assert.deepEqual(hand(one.seen.get(2)), { can: 'sprayRed', spray: 1.2 })
  assert.deepEqual(hand(two.seen.get(0)), { food: 'alenka', left: 3 })
  Object.assign(one.s, { food: rodId, foodLeft: 1, offer: null, line: { stage: 'waiting', out: true, id: null, bend: .2, x: 1197, z: 66 } })
  one.party.moved(true)
  await until(() => two.seen.get(1)?.food === rodId)
  const { line, bend, floatX, floatZ } = two.seen.get(1)
  assert.deepEqual([line, bend, floatX, floatZ], ['waiting', .2, 1197, 66])
  // Nothing about them is lost on the way round.
  for (const more of [{ finds: 'blueberry' }, { cracker: 'petarda' }, { pot: { dish: 'pelmeni', ready: true }, food: null }]) {
    Object.assign(one.s, { food: null, line: null, ...more })
    one.party.moved(true)
    await new Promise(done => setTimeout(done, 60))
    assert.deepEqual(two.seen.get(1), host.seen.get(1), JSON.stringify(more))
  }
})

// Hands on the wall above, boots below, as climb.js has them.
const wall = { x: 1190.123, y: 31.5, z: 66.321, nx: .6, nz: .8 }
const limb = (side, up, out) => ({ side, x: wall.x + side * .8 - out * .6, y: wall.y + up, z: wall.z - side * .6 - out * .8 })
const climb = { ...wall, limbs: [limb(-.24, 1.66, .42), limb(.26, 1.92, .46), limb(-.15, .1, .4), limb(.17, .42, .38)] }

test('friends are told where hands and boots of a climber are', () => {
  const grip = writeGrip(climb)
  assert.ok(readGrip(grip))
  assert.equal(grip.length, 13)
  const s = { ...base, climb, jump: 4.4, food: 'alenka', foodLeft: 2 }, up = { ...player, climbing: true }
  const pose = readPosition(JSON.stringify(position(s, up)))
  assert.deepEqual(pose.grip, grip)
  assert.equal(pose.y, 31.5)
  assert.ok(!pose.food, 'the hands are full')
  // Nonsense is dropped, and the rest of the pose stays.
  for (const bad of [[0], grip.slice(1), [...grip, 1], [4, ...grip.slice(1)], [0, ...Array(12).fill(1e4)], [0, ...Array(12).fill(.5)], 'grip']) {
    const read = readPosition(JSON.stringify({ ...position(s, up), grip: bad }))
    assert.ok(read && !('grip' in read), JSON.stringify(bad))
  }
  assert.ok(!('grip' in readPosition(JSON.stringify({ ...position(s, up), climbing: false }))))
})

test('a climbing friend is drawn with palms and toes on the holds', () => {
  const figure = trailWalker(true), pose = readPosition(JSON.stringify(position({ ...base, climb, jump: 4.4 }, { ...player, climbing: true })))
  for (let i = 0; i < 60; i++) figure.update(pose, 1 / 60)
  figure.root.updateMatrixWorld(true)
  const at = new T.Vector3(), off = ({ x, y, z }) => at.distanceTo(new T.Vector3(x, y, z))
  for (const [i, { fist, foot }] of figure.limbs.entries()) {
    fist.getWorldPosition(at)
    assert.ok(off(climb.limbs[i]) < .16, `hand ${i} is ${off(climb.limbs[i]).toFixed(2)} m off`)
    foot.localToWorld(at.set(0, -.1, -.15))
    assert.ok(off(climb.limbs[2 + i]) < .16, `boot ${i} is ${off(climb.limbs[2 + i]).toFixed(2)} m off`)
  }
  // The back is towards whoever stands below.
  figure.head.getWorldPosition(at)
  assert.ok(at.y > wall.y + 1.2 && at.y < wall.y + 1.9, at.y)
})

// How far parts of a friend get in one frame, from one drawn moment to the next.
function leaps(figure) {
  const nodes = [figure.head, ...figure.limbs.flatMap(l => [l.foot, l.fist])], last = nodes.map(() => new T.Vector3()), at = new T.Vector3()
  return () => {
    figure.root.updateMatrixWorld(true)
    return nodes.map((node, i) => {
      const gone = node.getWorldPosition(at).distanceTo(last[i])
      last[i].copy(at)
      return gone
    })
  }
}

test('a friend who goes over an edge presses down on it, and nothing of them jumps', () => {
  const figure = trailWalker(false), measure = leaps(figure), s = { ...base, x: 0, z: .45, yaw: 0 }, floor = { climbing: false, onRoof: false, surface: () => s.over ? 1.6 : 0 }
  const pull = { x: 0, z: .45, feet: 0, dx: 0, dz: -.9, top: 1.6, clearance: 1.68, time: 0, duration: .62 }, palm = new T.Vector3()
  let pose, next = 0, pressed = 0, most = 0
  for (let t = 0; t < 1.8; t += 1 / 60) {
    if (t > .5 && !s.over) {
      const { z, y, done } = pullUp(pull, 1 / 60)
      Object.assign(s, { z, jump: done ? 0 : y, over: done, press: done ? null : { x: 0, y: 1.6, z: 0, nx: 0, nz: 1, rise: [0, .05], level: false, low: 0, t: pull.time / pull.duration } })
      floor.climbing = !done
    }
    // Poses come 25 times a second.
    if (t >= next) {
      pose = readPosition(JSON.stringify(position(s, floor)))
      next += .04
      assert.equal(!!pose.grip, !!s.press)
    }
    figure.update(pose, 1 / 60)
    const [head] = measure()
    if (t > .1) most = Math.max(most, head)
    if (s.press?.t > .45 && s.press.t < .6) for (const { side, fist } of figure.limbs) {
      fist.getWorldPosition(palm)
      assert.ok(Math.hypot(palm.x - .25 * side, palm.y - 1.6, palm.z + .08) < .2, `${side}: ${palm.toArray().map(v => v.toFixed(2))}`)
      pressed++
    }
  }
  assert.ok(pressed > 6)
  assert.ok(most < .16, `the head went ${most.toFixed(2)} m in one frame`)
  assert.ok(Math.abs(figure.head.getWorldPosition(palm).y - 3.17) < .1, palm.y)
})

test('friends sit down, lie down, get up and start to climb without a jump', () => {
  const up = readPosition(JSON.stringify(position(base, player))), { y } = up, seat = { ...up, y: y + .45, seatYaw: 1.234 }, bed = { ...seat, y: y + .5, lying: true }, wall = { ...up, climbing: true }
  for (const [from, to] of [[up, seat], [seat, up], [up, bed], [bed, up], [up, wall], [wall, up], [{ ...wall, hang: [2.2, 1.234] }, up]]) {
    const figure = trailWalker(false), measure = leaps(figure)
    let most = 0
    for (let i = 0; i < 150; i++) {
      figure.update(i < 60 ? from : to, 1 / 60)
      const gone = Math.max(...measure())
      if (i > 50) most = Math.max(most, gone)
    }
    assert.ok(most < .2, `${most.toFixed(2)} m in one frame`)
  }
})

test('friends see somebody who lies on the ground, however often they have turned round', () => {
  for (const yaw of [0, 3, 3.2, 6.5, -3.3, -40]) {
    const pose = readPosition(JSON.stringify(position({ ...base, yaw, seat: { yaw, y: 27.123, lying: true } }, player)))
    assert.ok(pose, `turned to ${yaw}`)
    assert.ok(Math.abs(Math.sin(pose.seatYaw - yaw)) < .01 && Math.cos(pose.seatYaw - yaw) > .99, `${pose.seatYaw} for ${yaw}`)
  }
})

test('names are short, plain and safe', () => {
  assert.equal(cleanName('  Аня   Петрова '), 'Аня Петрова')
  assert.equal(cleanName('<b x=1>Bob</b>'), 'b x1Bobb')
  assert.equal(cleanName('Žofie O’Neil-Śmith'), 'Žofie O’Neil-Śmi')
  assert.equal(cleanName('👩‍🚀 & "'), '')
  assert.equal(cleanName(undefined), '')
  assert.equal(readName(writeName('Анна')), 'Анна')
  assert.equal(readName('[]'), '')
  for (const bad of ['', '{}', '[1]', '["a","b"]', 'Анна']) assert.equal(readName(bad), undefined, bad)
  assert.equal(cleanWords(' to\u202e  the\ntop '), 'to the top')
  assert.equal(cleanWords('x'.repeat(500)).length, 120)
})

test('everybody learns the names, late joiners too, and words reach the whole group', async () => {
  const people = [person({}), person({ x: 1192 }), person({ x: 1194 })], [host, one, two] = people
  host.name = 'Оля'
  one.name = 'Bob'
  await group(...people)
  await until(() => two.names.get(1) === 'Bob' && two.names.get(0) === 'Оля' && one.names.get(0) === 'Оля' && host.names.get(1) === 'Bob')
  two.name = 'Лёша'
  two.party.moved(true)
  await until(() => host.names.get(2) === 'Лёша' && one.names.get(2) === 'Лёша')
  one.party.say('Сюда!')
  await until(() => host.heard.length && two.heard.length)
  assert.deepEqual([host.heard, two.heard, one.heard], [[[1, 'Сюда!']], [[1, 'Сюда!']], []])
  // Nobody can flood the others.
  for (let i = 0; i < 20; i++) one.party.say('a' + i)
  await new Promise(done => setTimeout(done, 80))
  assert.ok(two.heard.length <= 5, two.heard.length)
})
