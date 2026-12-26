// The town stays as it was left, on every visit and through every walk with friends, until somebody
// begins a new morning: whole pages of src/together.js with the real doors, fires, ropes and rooms.
import assert from 'node:assert/strict'
import { after, afterEach } from 'node:test'
import { ownTime } from './ownTime.mjs'
import { isDeepStrictEqual } from 'node:util'
import { internet, until, wait } from './coopNetwork.mjs'
import { element, found, installWalkPage } from './pageParts.mjs'

const { test } = ownTime()

const net = internet()
const document = installWalkPage(net.on('here'))
const { together } = await import('../src/together.js')
const { angelPlay } = await import('../src/angels.js')
const { campfirePlay } = await import('../src/campfire.js')
const { flatStep } = await import('../src/flatPlan.js')
const { fortPlay } = await import('../src/fortPlay.js')
const { play, story } = await import('../src/gameMode.js')
const { grandmaFarm } = await import('../src/grandmaFarm.js')
const { grandmaStops } = await import('../src/grandmaPaths.js')
const { heavyPlay } = await import('../src/heavy.js')
const { pocket } = await import('../src/pocket.js')
const { ropePlay } = await import('../src/ropes.js')
const { snowmanPlay } = await import('../src/snowmen.js')
const { tapePlay } = await import('../src/tapePlay.js')
const { teaPlay } = await import('../src/teaPlay.js')
const { waterPlay } = await import('../src/waterPlay.js')
const { addStick, light, makeFire, writeFire } = await import('../src/firePlan.js')

const nothing = () => {}, quiet = things => new Proxy(things, { get: (_, key) => key in things ? things[key] : nothing })
let pages = []
afterEach(() => {
  for (const p of pages) p.stop()
  pages = []
})
after(() => net.close())
// A browser with its own storage. `open` is a visit, `refresh` one in the same tab.
function browser(x) {
  const storage = map => ({ getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k) })
  const stored = new Map()
  let tab = new Map(), last
  const visit = type => {
    last?.stop()
    if (type === 'navigate') tab = new Map()
    const heard = {}, timing = { getEntriesByType: () => [{ type }], now: () => performance.now() }
    globalThis.window = { addEventListener: (what, then) => { heard[what] = then }, removeEventListener: nothing, document, performance: timing, sessionStorage: storage(tab), localStorage: storage(stored) }
    last = page(x, heard, globalThis.window)
    last.friends.resume()
    return last
  }
  return { open: () => visit('navigate'), refresh: () => visit('reload') }
}
function page(x, heard, window) {
  const s = { mode: 'walk', x, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0, season: 3, weather: 'clear', timeOfDay: 'daytime', event: 'none', planted: [], worn: [], fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }
  const modal = element(), said = [], bag = pocket(nothing, null, null), towns = [], mornings = []
  const player = quiet({ surface: () => s.y ?? 10, snowGround: () => 10, climbing: false, onRoof: false, giveWay: () => false, beside: p => ({ x: p.x + 1, z: 0 }) })
  const world = quiet({ cats: quiet({ news: () => [], petting: false, stirred: false, visiting: false }), tv: { study: { elapsed: null }, lounge: { elapsed: null } } })
  let friends
  const both = { s, player, bag, offBy: () => 1, friends: () => friends?.others ?? [], slot: () => friends?.slot ?? 0, guest: () => !!friends && !friends.schedulesBlasts }
  const at = name => ({ ...both, send: text => friends?.tellHome(name + ' ' + text), ask: text => friends.askHome(name + ' ' + text) })
  const plays = {
    fires: campfirePlay({ ...both, send: text => friends?.tellFire(text), ask: deed => friends.askFire(deed) }),
    ropes: ropePlay({ ...both, send: text => friends?.tellRope(text), ask: text => friends.askRope(text) }),
    angels: angelPlay({ ...both, send: text => friends.tellAngel(text), ask: text => friends.askAngel(text) }),
    tea: teaPlay({ ...both, send: text => friends?.tellTea(text), ask: text => friends.askTea(text) }),
    heavy: heavyPlay(both),
    home: { tape: tapePlay({ ...at('tape'), hold: id => { s.food = id } }), sofa: fortPlay(at('sofa')), water: waterPlay(at('water')), snow: snowmanPlay(at('snow')) },
  }
  if (story()) {
    s.grandma = { ...grandmaStops.bedroom }
    plays.home.garden = grandmaFarm(at('garden'))
  }
  // Storage belongs to the page, whichever of them runs.
  const here = run => (...args) => {
    const other = globalThis.window
    globalThis.window = window
    try { return run(...args) } finally { globalThis.window = other }
  }
  friends = together(quiet({ world, s, player, modal, reduced: true, icon: () => '', tell: text => said.push(text), startHost: () => true, travel: at => Object.assign(s, at), sledding: nothing, points: quiet({}), sketch: quiet({}),
    belaying: () => quiet({}), summits: () => quiet({ news: () => [] }), ...Object.fromEntries(Object.entries(plays).map(([k, play]) => [k, () => play])),
    onFire: (text, pose) => pose ? plays.fires.requested(text, pose) : plays.fires.receive(text),
    onTown: (town, away) => towns.push([town, away]), onDawn: turn => mornings.push(turn),
    dialog(html, kind) {
      modal.classList.add(kind)
      Object.assign(modal, { innerHTML: html, open: true, close: () => { modal.open = false } })
    } }))
  friends.mount()
  const step = here(() => friends.update(.03)), timer = setInterval(step, 30), open = found.get('together').onclick
  const me = { s, said, friends, plays, towns, mornings, open, sees: () => friends.others.map(p => p.slot),
    press(id) {
      open()
      here(found.get(id).onclick)()
    },
    join(link) {
      open()
      found.get('invitation').value = link
      here(found.get('inviteForm').onsubmit)({ preventDefault() {} })
    },
    // The night of src/main.js without its curtain.
    async sleep() {
      await until(() => mornings.length)
      here(mornings.shift())()
    },
    leave: here(() => {
      heard.pagehide()
      clearInterval(timer)
    }),
    stop() {
      if (me.stopped) return
      me.stopped = true
      me.leave()
    },
  }
  // Everything there is, as somebody walking about in it would find it.
  me.town = () => ({
    things: Array.from(friends.drops.values(), i => i.k).sort(), sun: !!s.sunOpen, car: Math.round(s.heavy.car * 10) / 10, tea: s.tea.pot, sofa: s.fort.list.filter(p => p.at === 'floor').length,
    tap: s.water.sink !== null, fires: [...plays.fires.fires.values()].filter(f => f.wood).map(f => f.id).sort(), angels: plays.angels.list.length, ropes: plays.ropes.ropes.length,
  })
  // Leaves traces everywhere.
  me.use = (k, id) => {
    s.sunOpen = true
    friends.toss({ x: s.x, y: 10, z: 1, k, n: 1, ...(k === 'baikal' && { r: 3 }), a: 0, s: 1 })
    const fire = makeFire(id, s.x + 3, 10, 5)
    for (let i = 0; i < 5; i++) addStick(fire)
    light(fire)
    plays.fires.rekindle([writeFire(fire)])
    plays.ropes.restore([`${id - 100} ${s.x} 10 4 0 8`])
    plays.angels.restore([`${s.x} -4 0 20 20 4`])
    plays.heavy.match('640 -130 0.5 0 2')
    plays.tea.match('- 4 00000')
    plays.home.water.match('- 0 - -')
    // Record opening the door here before a visit can begin on the same tick.
    step()
  }
  pages.push(me)
  return me
}
const untouched = { things: [], sun: false, car: 0, tea: 0, sofa: 0, tap: false, fires: [], angels: 0, ropes: 0 }
const left = (k, id) => ({ things: [k], sun: true, car: 2, tea: 4, sofa: 0, tap: true, fires: [id], angels: 1, ropes: 1 })
async function invite(host) {
  host.press('hostWalk')
  await until(() => host.friends.state().status === 'waiting')
  host.open()
  return found.get('inviteLink').value
}
const same = (p, town) => until(() => isDeepStrictEqual(p.town(), town)).catch(() => assert.deepEqual(p.town(), town))
const reunited = (...friends) => until(() => friends.every(p => p.friends.state().status === 'connected' && p.sees().length === friends.length - 1), 9000)

test('a town is as it was left on the next visit, and in another season', () => {
  const home = browser(0), first = home.open()
  assert.deepEqual(first.town(), untouched)
  first.use('baikal', 105)
  const was = first.town()
  assert.deepEqual(was, left('baikal', 105))
  first.leave()
  const next = home.open()
  assert.deepEqual(next.town(), was)
  next.s.season = 1
  assert.equal(next.town().angels, 0)
  next.leave()
  assert.deepEqual(home.refresh().town(), was, 'the angel was under the grass')
  assert.equal(home.open().towns.length, 1)
})

test('a friend’s town is only a visit: mine waits at home, and theirs is not mixed into it', async () => {
  const one = browser(0), two = browser(6), host = one.open(), guest = two.open()
  host.use('baikal', 105)
  guest.use('sticks', 106)
  guest.plays.tea.match('- 2 00000')
  const mine = guest.town(), theirs = host.town()
  guest.join(await invite(host))
  await reunited(host, guest)
  await until(() => guest.town().things[0] === 'baikal' && guest.town().tea === 4)
  assert.deepEqual(guest.town(), theirs)
  // What the guest does there stays there.
  assert.ok(guest.friends.toss({ x: 6, y: 10, z: 2, k: 'leaves', n: 1, a: 0, s: 2 }))
  guest.s.sunOpen = false
  await until(() => host.town().things.length === 2 && !host.town().sun)
  // Closing the tab in the middle of the walk is as good as leaving it.
  guest.leave()
  assert.deepEqual(two.open().town(), mine)
  assert.deepEqual(host.town(), { ...theirs, things: ['baikal', 'leaves'], sun: false })
  await until(() => !host.sees().length)
  host.press('leaveWalk')
  assert.deepEqual(one.open().town(), { ...theirs, things: ['baikal', 'leaves'], sun: false })
})

for (const [name, slow] of [['', false], [', although the host has put it down', true]]) test('what a guest carries in a friend’s town is in their hand again after a refresh' + name, async () => {
  const two = browser(6), host = browser(0).open()
  let guest = two.open()
  guest.plays.tea.match('- 2 00000')
  const mine = guest.town(), alone = guest.plays.home.tape.row()
  guest.join(await invite(host))
  await reunited(host, guest)
  host.plays.home.tape.match('2 1 50 b1 take')
  host.friends.tellHome('tape 2 1 50 b1 take')
  await until(() => guest.plays.home.tape.mine())
  guest.leave()
  if (slow) await until(() => {
    host.plays.home.tape.step(.03)
    return !host.plays.home.tape.row().includes('b1')
  })
  // The place is kept by src/main.js.
  const { x, z } = guest.s
  guest = two.refresh()
  Object.assign(guest.s, { x, z })
  await reunited(host, guest)
  await until(() => {
    guest.plays.home.tape.step(.03)
    return guest.s.food === 'magnitofon' && guest.plays.home.tape.mine()
  })
  assert.ok(guest.plays.home.tape.mine())
  assert.match(host.plays.home.tape.row(), /b1/)
  // At home it stands on the desk as before.
  guest.press('leaveWalk')
  assert.deepEqual([guest.town(), guest.plays.home.tape.row()], [mine, alone])
  assert.deepEqual(two.open().town(), mine)
})

test('a guest who leaves is home at once, and is told what is there', async () => {
  const host = browser(0).open(), guest = browser(6).open()
  host.use('baikal', 105)
  const mine = guest.town()
  guest.join(await invite(host))
  await reunited(host, guest)
  await until(() => guest.town().tea === 4)
  const before = guest.towns.length
  guest.press('leaveWalk')
  assert.deepEqual(guest.town(), mine)
  assert.equal(guest.towns.length, before + 1)
  assert.deepEqual(guest.towns.at(-1)[0].items, [])
})

test('whoever leads a friend’s walk keeps the friend’s town going, also over a refresh, and has their own again afterwards', async () => {
  const two = browser(6), host = browser(0).open(), other = browser(12).open()
  let heir = two.open()
  host.use('baikal', 105)
  heir.use('sticks', 106)
  heir.plays.tea.match('- 2 00000')
  const mine = heir.town(), theirs = host.town(), link = await invite(host)
  heir.join(link)
  await reunited(host, heir)
  other.join(link)
  await reunited(host, heir, other)
  await until(() => heir.town().tea === 4)
  host.press('leaveWalk')
  await reunited(heir, other)
  await same(other, theirs)
  assert.deepEqual([heir.town(), host.town()], [theirs, theirs])
  heir = two.refresh()
  assert.deepEqual(heir.town(), theirs)
  await reunited(heir, other)
  await same(other, theirs)
  heir.press('endWalk')
  assert.deepEqual(heir.town(), mine)
  assert.deepEqual(two.open().town(), mine)
})

test('alone, a new morning puts everything back, and it stays that way', async () => {
  const home = browser(0), me = home.open()
  me.use('baikal', 105)
  me.s.planted = [{ x: 1, y: 10, z: 1 }]
  assert.ok(me.friends.propose())
  assert.equal(me.friends.question, null, 'nobody to ask')
  assert.equal(me.town().things.length, 1, 'not before it is dark')
  await me.sleep()
  assert.deepEqual(me.town(), untouched)
  assert.deepEqual(me.s.planted, [])
  assert.deepEqual(me.towns.at(-1)[0].items, [])
  assert.deepEqual(home.open().town(), untouched)
})

test('friends are asked, and then the morning comes for all of them, but not to the guest’s own town', async () => {
  const two = browser(6), host = browser(0).open(), guest = two.open()
  host.use('baikal', 105)
  guest.use('sticks', 106)
  const mine = guest.town()
  guest.join(await invite(host))
  await reunited(host, guest)
  await until(() => guest.town().tea === 4)
  assert.ok(guest.friends.propose())
  await until(() => host.friends.question)
  assert.deepEqual([host.friends.question, guest.friends.question], [{ by: 1, mine: false, answered: false }, { by: 1, mine: true, answered: true }])
  assert.equal(host.mornings.length, 0)
  host.friends.answer(true)
  await Promise.all([host.sleep(), guest.sleep()])
  await same(guest, untouched)
  await wait(100)
  assert.deepEqual([host.town(), guest.town()], [untouched, untouched])
  assert.deepEqual([host.friends.question, guest.friends.question], [null, null])
  guest.press('leaveWalk')
  assert.deepEqual(guest.town(), mine)
  assert.deepEqual(two.open().town(), mine)
})

test('a shared Tuesday ripens the host’s garden once and keeps both harvests separate over a refresh', async t => {
  play('tuesday')
  t.after(() => play('explore'))
  const one = browser(0), two = browser(6), host = one.open()
  let guest = two.open()
  const farm = p => p.plays.home.garden
  const agreed = () => until(() => farm(guest).row() === farm(host).row())
  assert.ok(farm(host).tend() && farm(host).tend())
  farm(host).step(37)
  assert.ok(farm(guest).tend())
  farm(guest).step(24)
  const mine = farm(guest).row()
  guest.join(await invite(host))
  await reunited(host, guest)
  await agreed()

  // The guest plants a strawberry, but leaves it dry overnight.
  const { x, y, z } = grandmaStops.study
  Object.assign(guest.s, { x, y, z, stairStep: flatStep })
  await until(() => Math.abs(host.friends.others[0]?.y - y) < .01)
  assert.ok(farm(guest).use(2))
  await until(() => farm(host).state().plots[2] === 1)
  await agreed()
  assert.deepEqual(farm(host).state(), { day: 1, plots: [2, 2, 1], harvest: 1 })
  assert.ok(guest.friends.propose())
  await until(() => host.friends.question)
  host.friends.answer(true)
  await Promise.all([host.sleep(), guest.sleep()])
  await agreed()
  assert.deepEqual(farm(guest).state(), { day: 2, plots: [3, 3, 1], harvest: 1 })
  assert.ok(farm(guest).use(0))
  await until(() => farm(host).state().harvest === 2)
  await agreed()
  const shared = { day: 2, plots: [0, 3, 1], harvest: 2 }
  assert.deepEqual(farm(host).state(), shared)

  guest = two.refresh()
  await reunited(host, guest)
  await agreed()
  assert.deepEqual(farm(guest).state(), shared)
  guest.press('leaveWalk')
  assert.deepEqual(farm(guest).state(), { day: 1, plots: [1, 2, 0], harvest: 1 })
  assert.equal(farm(guest).row(), mine)
  assert.equal(farm(two.open()).row(), mine)
  await until(() => !host.sees().length)
  host.press('leaveWalk')
  assert.deepEqual(farm(one.refresh()).state(), shared)
  assert.deepEqual(farm(one.open()).state(), shared)
})

test('one no is enough, whoever asked can take it back, and nobody is asked who is not looking', async () => {
  const host = browser(0).open(), guest = browser(6).open(), third = browser(12).open(), link = await invite(host)
  guest.join(link)
  await reunited(host, guest)
  third.join(link)
  await reunited(host, guest, third)
  host.use('baikal', 105)
  const all = [host, guest, third], over = () => until(() => all.every(p => !p.friends.question)), words = all.map(p => p.said.length)
  host.friends.propose()
  await until(() => all.every(p => p.friends.question))
  guest.friends.answer(true)
  third.friends.answer(false)
  await over()
  third.friends.propose()
  await until(() => all.every(p => p.friends.question))
  third.friends.answer(false)
  await over()
  assert.deepEqual(all.map(p => p.said.length), words, 'it is shown and not told')
  assert.ok(all.every(p => !p.mornings.length) && host.town().sun)
  // Two at the same moment want the same.
  guest.friends.propose()
  third.friends.propose()
  await until(() => host.friends.question)
  await wait(100)
  host.friends.answer(true)
  await until(() => all.every(p => p.mornings.length === 1))
})

test('if the walk changes hands before it is dark, the morning does not come to a town that nobody asked about', async () => {
  const host = browser(0).open(), guest = browser(6).open()
  guest.use('sticks', 106)
  const mine = guest.town()
  guest.join(await invite(host))
  await reunited(host, guest)
  host.friends.propose()
  await until(() => guest.friends.question)
  guest.friends.answer(true)
  await until(() => guest.mornings.length)
  guest.press('leaveWalk')
  await guest.sleep()
  assert.deepEqual(guest.town(), mine)
})
