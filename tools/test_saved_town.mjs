import { collectToken } from './tokenFixture.mjs'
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
const gameMode = await import('../src/gameMode.js')
const { discoveryLog, hosted, recordCrew } = await import('../src/crewSave.js')
const { deleteStory, menuSaves } = await import('../src/menuSaves.js')
const { daySheet } = await import('../src/daySheet.js')
const { collectionPanel } = await import('../src/collection.js')
const { overnight, questBits, questMask } = await import('../src/questTracker.js')
const { angelPlay } = await import('../src/angels.js')
const { campfirePlay } = await import('../src/campfire.js')
const { cyclePlay } = await import('../src/cycling.js')
const { fortPlay } = await import('../src/fortPlay.js')
const { heavyPlay } = await import('../src/heavy.js')
const { pocket } = await import('../src/pocket.js')
const { ropePlay } = await import('../src/ropes.js')
const { snowmanPlay } = await import('../src/snowmen.js')
const { topOf } = await import('../src/summitPlan.js')
const { summitPlay } = await import('../src/summits.js')
const { tapePlay } = await import('../src/tapePlay.js')
const { full } = await import('../src/teaPlan.js')
const { teaPlay } = await import('../src/teaPlay.js')
const { waterPlay } = await import('../src/waterPlay.js')
const { addStick, light, makeFire, writeFire } = await import('../src/firePlan.js')

const nothing = () => {}, quiet = things => new Proxy(things, { get: (_, key) => key in things ? things[key] : nothing })
let pages = []
afterEach(() => {
  for (const p of pages) p.stop()
  pages = []
  gameMode.play('explore')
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
    globalThis.window = { addEventListener: (what, then) => { heard[what] = then }, removeEventListener: nothing, document, location, performance: timing, sessionStorage: storage(tab), localStorage: storage(stored) }
    last = page(x, heard, globalThis.window)
    last.friends.resume()
    return last
  }
  return { open: () => visit('navigate'), refresh: () => visit('reload') }
}
function page(x, heard, window) {
  const s = { mode: 'walk', x, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0, season: 3, weather: 'clear', timeOfDay: 'daytime', event: 'none', planted: [], worn: [], fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }
  const modal = element(), said = [], bag = pocket(nothing, () => window.localStorage, null), towns = [], mornings = []
  const automatic = [], resumed = []
  const watch = {
    value: '1 0', home: '1 0', heard: [],
    get day() { return Number(this.value.split(' ')[0]) },
    row() { return this.value },
    receive(row) {
      this.value = row
      this.heard.push(row)
      return true
    },
    restore() { this.value = this.home },
  }
  const journal = gameMode.story() ? discoveryLog(questMask, window) : null
  if (journal) s.watch = watch
  modal.querySelectorAll = () => []
  const player = quiet({
    surface: () => 10, snowGround: () => 10, snowTop: () => 10, climbing: false, onRoof: false, reeling: false,
    giveWay: () => false, beside: p => ({ x: p.x + 1, z: 0 }), start: (x, z) => ({ x, z }),
    stand: () => ({ level: 10 }),
    bike: { level: () => 10, stops: () => false, step: .37 },
    sled: { level: () => 10, stops: () => false, thick: () => 0 },
    rest(seat) { Object.assign(s, { seat, x: seat.x, z: seat.z, yaw: seat.yaw, pitch: seat.pitch }) },
    toggleSeat() { Object.assign(s, s.seat.exit, { seat: null }) },
  })
  const world = quiet({ cats: quiet({ news: () => [], petting: false, stirred: false, visiting: false }), tv: { study: { elapsed: null }, lounge: { elapsed: null } } })
  let friends
  const both = { s, player, bag, offBy: () => 1, friends: () => friends?.others ?? [], slot: () => friends?.slot ?? 0, guest: () => !!friends && !friends.schedulesBlasts }
  const at = name => ({ ...both, send: text => friends?.tellHome(name + ' ' + text), ask: text => friends.askHome(name + ' ' + text) })
  const plays = {
    fires: campfirePlay({ ...both, send: text => friends?.tellFire(text), ask: deed => friends.askFire(deed) }),
    ropes: ropePlay({ ...both, send: text => friends?.tellRope(text), ask: text => friends.askRope(text) }),
    summits: summitPlay({ ...both, visiting: () => friends?.visiting, name: () => s.name, send: text => friends.tellSummit(text), ask: text => friends.askSummit(text) }),
    angels: angelPlay({ ...both, send: text => friends.tellAngel(text), ask: text => friends.askAngel(text) }),
    tea: teaPlay({ ...both, send: text => friends?.tellTea(text), ask: text => friends.askTea(text) }),
    heavy: heavyPlay(both),
    home: { tape: tapePlay({ ...at('tape'), hold: id => { s.food = id } }), sofa: fortPlay(at('sofa')), water: waterPlay(at('water')), snow: snowmanPlay(at('snow')), bikes: cyclePlay(at('bikes')) },
  }
  // Storage belongs to the page, whichever of them runs.
  const here = run => (...args) => {
    const other = globalThis.window
    globalThis.window = window
    try { return run(...args) } finally { globalThis.window = other }
  }
  friends = together(quiet({ world, s, player, modal, journal, watch, reduced: true, icon: () => '', tell: text => said.push(text), startHost: () => true, travel: at => Object.assign(s, at), sledding: nothing, points: quiet({}), sketch: quiet({}),
    belaying: () => quiet({}), ...Object.fromEntries(Object.entries(plays).map(([k, play]) => [k, () => play])),
    onFire: (text, pose) => pose ? plays.fires.requested(text, pose) : plays.fires.receive(text),
    onTown: (town, away) => towns.push([town, away]), onDawn(turn, auto, resumedDay) {
      automatic.push(!!auto)
      if (resumedDay) resumed.push(resumedDay)
      mornings.push(() => {
        if (turn() === false) return false
        if (journal) bag.nextDay(overnight(journal.bits))
        return true
      })
    },
    dialog(html, kind) {
      modal.classList.add(kind)
      Object.assign(modal, { innerHTML: '<button id="dismiss"></button>' + html, open: true, close: () => { modal.open = false } })
    } }))
  friends.mount()
  const step = here(() => {
    friends.update(.03)
    plays.summits.step()
  }), timer = setInterval(step, 30), open = found.get('together').onclick
  const me = { s, said, friends, plays, towns, mornings, automatic, resumed, watch, open, bag, modal, sees: () => friends.others.map(p => p.slot),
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
      return here(mornings.shift())()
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

test('friends can take turns on one bicycle and the host keeps its last parking spot across a refresh', async () => {
  const one = browser(0), two = browser(6), host = one.open(), guest = two.open()
  const home = host.plays.home.bikes, away = guest.plays.home.bikes
  home.match('[[1,1,0,0]]')
  guest.join(await invite(host))
  await reunited(host, guest)
  await until(() => away.left(1)?.x === 1)
  home.visible[1] = away.visible[1] = true
  assert.ok(away.mount(1))
  away.drive(1.5, 0, -1)
  await until(() => home.occupied(1) && host.friends.others[0].z < -2)
  // Park between position updates. The request must include the last metre.
  away.drive(.25, 0, -1)
  const stop = guest.s.z
  assert.ok(away.park())
  await until(() => !home.occupied(1) && home.left(1)?.z < -2 && home.row() === away.row())
  const { x, z } = home.left(1)
  assert.ok(Math.abs(z - stop) < .001)
  Object.assign(host.s, { x, z })
  assert.ok(home.mount(1))
  home.drive(1.5, 0, -1)
  await until(() => away.occupied(1) && guest.friends.others[0].z < z - 2)
  assert.ok(home.park())
  const parked = home.row()
  await until(() => !away.occupied(1) && away.row() === parked)
  guest.leave()
  await until(() => !host.sees().length)
  host.press('leaveWalk')
  assert.equal(one.refresh().plays.home.bikes.row(), parked)
  assert.equal(two.open().plays.home.bikes.row(), '[]')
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

test('a dormant town cannot recreate a deleted slot or undo another tab’s shared game', () => {
  const id = '012345abcdef'
  gameMode.play('tuesday', id)
  const home = browser(0)
  home.open()
  assert.ok(recordCrew(0, false))
  const solo = home.open()
  assert.ok(recordCrew(1, true))
  const changed = hosted()
  solo.leave()
  assert.deepEqual(hosted(), changed)
  const shared = home.open()
  assert.ok(deleteStory(id))
  shared.leave()
  assert.ok(!menuSaves().some(row => row.id === id))
})

test('a town with an outdated watch cannot move its slot ahead of another story on exit', () => {
  const id = '012345abcdef'
  gameMode.play('tuesday', id)
  const home = browser(0)
  home.open()
  assert.ok(recordCrew(0, false))
  const old = home.open()
  old.watch.matchesSave = () => false
  gameMode.play('tuesday', '123456abcdef')
  assert.ok(recordCrew(0, true))
  gameMode.play('tuesday', id)
  const changed = hosted()
  old.leave()
  assert.deepEqual(hosted(), changed)
})

test('numbered solo slots use the same bin defaults and personal leads as the original solo slot', () => {
  for (const [id, shared] of [['', false], ['012345abcdef', false], ['012345abcdef', true]]) {
    gameMode.play('tuesday', id)
    const home = browser(0)
    home.open()
    if (id) assert.ok(recordCrew(0, shared))
    const { s, bag, friends } = home.open()
    assert.equal(friends.sharedStory, shared)
    assert.ok(collectToken(bag) && bag.installChip() && bag.registerKit())
    bag.buyFood('alenka')
    const discoveries = questBits({ mapper: true }, bag)
    Object.assign(s, { discoveries, overnight: overnight(discoveries), neural: true,
      sharedJournal: !!id && friends.sharedStory })
    const panel = collectionPanel({ x: 1, z: 1, i: 1 }, bag, () => '', 0, s, friends.sharedStory)
    assert.ok(panel.includes(shared ? 'value="night" checked' : 'value="first" checked'))
    assert.equal(daySheet(s, bag, () => '', () => '').includes('crewFinds'), shared)
  }
})

test('refresh during a visit still lets the guest save changes made back at home', async () => {
  const host = browser(0).open(), home = browser(6)
  host.use('baikal', 105)
  let guest = home.open()
  guest.use('sticks', 106)
  const mine = guest.town()
  guest.join(await invite(host))
  await reunited(host, guest)
  await same(guest, host.town())
  guest = home.refresh()
  await reunited(host, guest)
  await same(guest, host.town())
  host.press('endWalk')
  await until(() => guest.friends.state().status === 'ended')
  assert.deepEqual(guest.town(), mine)
  guest.s.sunOpen = false
  guest.plays.tea.match('- 2 00000')
  assert.ok(guest.friends.toss({ x: 6, y: 10, z: 2, k: 'leaves', n: 1, a: 0, s: 2 }))
  await wait(120)
  assert.deepEqual(home.open().town(), { ...mine, sun: false, tea: 2, things: ['leaves', 'sticks'] })
})

test('a shared story waits through a refresh, shares finds both ways and stays with the next host', async () => {
  gameMode.play('tuesday', '012345abcdef')
  const one = browser(0), two = browser(6), first = one.open()
  assert.equal(first.friends.sharedStory, false)
  first.use('baikal', 105)
  first.s.feederOn = true
  const town = first.town(), link = await invite(first)
  assert.ok(link.endsWith('~' + gameMode.crew))
  const host = one.refresh(), guest = two.open()
  assert.ok(host.friends.waiting)
  assert.equal(host.s.feederOn, true)
  host.watch.value = '8 834'
  assert.equal(host.friends.rollover(), false, 'still in the ready check')
  guest.join(link)
  await reunited(host, guest)
  assert.ok(host.friends.sharedStory && guest.friends.sharedStory)
  await until(() => guest.friends.state().waiting === 2)
  assert.equal(guest.watch.value, host.watch.value)
  host.press('readyWalk')
  await until(() => guest.friends.state().ready === 1)
  assert.ok([host, guest].every(p => p.modal.open && p.friends.waiting))
  guest.press('readyWalk')
  await until(() => [host, guest].every(p => !p.modal.open && !p.friends.waiting))
  await same(guest, town)

  host.bag.rememberGrandma('greet')
  const greeting = questBits(host.s, host.bag)
  host.friends.discover(greeting)
  await until(() => guest.friends.state().progress === greeting)
  assert.ok(collectToken(guest.bag) && guest.bag.installChip())
  guest.bag.takeDial()
  const find = questBits(guest.s, guest.bag), both = greeting | find
  guest.friends.discover(find)
  await until(() => [host, guest].every(p => p.friends.state().progress === both))
  assert.equal(host.bag.dial, undefined)
  assert.equal(host.bag.hasToken, false, 'the shared lead cannot give the host a token')
  assert.equal(guest.bag.visits, null)

  host.press('leaveWalk')
  await until(() => guest.friends.state().host && guest.friends.state().status === 'waiting', 9000)
  assert.ok(!guest.friends.waiting)
  assert.equal(guest.friends.visiting, false)
  assert.equal(guest.s.feederOn, true)
  guest.press('leaveWalk')
  assert.equal(guest.watch.value, '8 834', 'the shared clock belongs to the new host')
  const next = two.open()
  assert.deepEqual(next.town(), town)
  assert.equal(next.s.feederOn, true, 'the new host saved the contact with the shared town')
  assert.equal(next.friends.sharedStory, true)
  assert.equal(next.friends.state().progress, both)
  assert.ok(hosted().some(row => row.id === gameMode.crew && row.bits === both && row.together))
})

test('a guest can engage the feeder while the host powers the yard, until dawn for the whole party', async () => {
  gameMode.play('tuesday')
  const one = browser(0), two = browser(6), host = one.open(), guest = two.open()
  host.s.sunOpen = true
  const link = await invite(host)
  guest.join(link)
  await reunited(host, guest)
  assert.ok(host.friends.sharedStory && guest.friends.sharedStory)
  await until(() => guest.s.sunOpen)
  host.s.strandWire = true
  guest.s.feederOn = true
  await until(() => host.s.feederOn && guest.s.strandWire)
  const late = browser(12).open()
  late.join(link)
  await reunited(host, guest, late)
  await until(() => late.s.feederOn && late.s.strandWire)
  const back = two.refresh()
  await reunited(host, back, late)
  const party = [host, back, late]
  assert.ok(party.every(p => p.s.feederOn && p.s.strandWire))
  assert.ok(host.friends.rollover())
  assert.deepEqual(await Promise.all(party.map(p => p.sleep())), [true, true, true])
  await until(() => party.every(p => !p.s.feederOn && !p.s.strandWire))
  late.press('leaveWalk')
  back.press('leaveWalk')
  assert.equal(back.friends.sharedStory, false)
  assert.equal(back.s.feederOn, false, 'visiting did not power the private town')
  assert.equal(one.open().s.feederOn, false, 'the new day stays clear on disk')
})

test('sleep restores the personal breakfast without adding a shared drink, even on a solo save', async () => {
  gameMode.play('tuesday')
  const home = browser(0), first = home.open()
  first.bag.rememberGrandma('tea')
  first.friends.discover(questBits(first.s, first.bag))
  assert.equal(first.s.tea.breakfast, 3)
  assert.ok(first.bag.takeBreakfast('home-tea'))
  const next = home.open()
  assert.equal(next.s.tea.breakfast, 2)
  assert.deepEqual(next.s.tea.cups, [0, 0, 0, 0, 0])
  assert.ok(next.friends.propose())
  assert.ok(await next.sleep())
  assert.equal(next.s.tea.breakfast, 3)
  assert.deepEqual(next.s.tea.cups, [0, 0, 0, 0, 0])
  const back = home.refresh()
  assert.equal(back.s.tea.breakfast, 3)
  assert.deepEqual(back.s.tea.cups, [0, 0, 0, 0, 0])
})

test('a returning walker catches up once without clearing the current shared town', async () => {
  gameMode.play('tuesday', '012345abcdef')
  const host = browser(0).open(), two = browser(6)
  let guest = two.open()
  host.watch.value = '7 104'
  const link = await invite(host)
  guest.join(link)
  await reunited(host, guest)
  await until(() => guest.friends.state().waiting === 2)
  host.press('readyWalk')
  guest.press('readyWalk')
  await until(() => !guest.friends.waiting)
  await wait(100)
  assert.deepEqual(guest.automatic, [], 'a newcomer has no earlier morning here')
  guest.bag.rememberGrandma('tea')
  guest.friends.discover(questBits(guest.s, guest.bag))
  await until(() => host.friends.state().progress === questBits(guest.s, guest.bag))
  guest.press('leaveWalk')
  await until(() => !host.sees().length)

  host.watch.value = '9 650'
  host.use('baikal', 105)
  host.bag.rememberGrandma('greet')
  assert.equal(host.bag.installChip(), false)
  assert.ok(collectToken(host.bag))
  assert.ok(host.bag.installChip())
  host.bag.buyFood('karta')
  assert.ok(host.bag.registerKit())
  host.bag.takeDial(1)
  host.friends.discover(questBits(host.s, host.bag))
  const town = host.town()
  guest = two.open()
  guest.join(link)
  await reunited(host, guest)
  await until(() => guest.mornings.length)
  guest.press('leaveWalk')
  assert.equal(await guest.sleep(), false, 'an interrupted wake leaves the bag and its date alone')
  await until(() => !host.sees().length)

  guest = two.open()
  guest.bag.buyFood('whistle')
  guest.bag.buyFood('alenka')
  guest.bag.buyFood('buratino')
  assert.equal(guest.bag.deposit('alenka', 'a', 1, true), false, 'each player must install their own chip')
  guest.join(link)
  await reunited(host, guest)
  await same(guest, town)
  assert.ok(await guest.sleep())
  assert.deepEqual(guest.resumed, [9])
  assert.deepEqual(guest.bag.foods(), [], 'shared clock-in cannot carry gear for an unlinked guest')
  assert.equal(guest.bag.neural, false)
  assert.equal(guest.watch.value, '9 650')
  assert.deepEqual(guest.town(), town)
  assert.deepEqual(host.town(), town)
  assert.deepEqual(guest.s.tea.cups, [0, 0, 0, 0, 0], 'no extra drinks on catch-up')
  assert.deepEqual(host.automatic, [])
  guest = two.refresh()
  await reunited(host, guest)
  await until(() => guest.watch.value === host.watch.value && !guest.friends.waiting)
  await wait(100)
  assert.deepEqual(guest.automatic, [], 'refreshing on the same day is safe')
  host.bag.rememberGrandma('sew')
  host.friends.discover(questBits(host.s, host.bag))
  assert.ok(host.bag.takeBreakfast('home-tea'))
  assert.ok(guest.bag.takeBreakfast(guest.s.tea.dish))
  assert.equal(host.s.tea.breakfast, 2)
  assert.equal(guest.s.tea.breakfast, 1)
  await until(() => host.s.tea.settings?.[1] === 1 && guest.s.tea.settings?.[0] === 2)
  assert.deepEqual(host.s.tea.settings, [2, 1, null, null])
  assert.deepEqual(guest.s.tea.settings, host.s.tea.settings)
  assert.ok(host.friends.rollover())
  assert.ok(await host.sleep())
  host.watch.value = '10 0'
  await until(() => guest.watch.value === host.watch.value)
  assert.ok(await guest.sleep())
  await wait(100)
  assert.deepEqual(guest.automatic, [true], 'the watch cannot double a live dawn')
  assert.deepEqual(guest.resumed, [])
  assert.equal(host.s.tea.breakfast, 3)
  assert.equal(guest.s.tea.breakfast, 3)
  assert.deepEqual(host.s.tea.settings, [3, 3, null, null])
  assert.deepEqual(guest.s.tea.settings, host.s.tea.settings)
  assert.deepEqual(host.s.tea.cups, [0, 0, 0, 0, full])
  assert.deepEqual(guest.s.tea.cups, host.s.tea.cups)
})

test('taking over a walk keeps private summit pages at home, even across a refresh', async () => {
  const host = browser(0).open(), home = browser(6), other = browser(12).open()
  let heir = home.open()
  const sign = (p, id, name) => {
    const { x, z } = topOf(id)
    Object.assign(p.s, { x, z: z + 1.5, yaw: 0, name })
    assert.ok(p.plays.summits.sign(id))
  }
  const lines = p => ['west', 'school', 'cliff', 'pit'].map(id => p.plays.summits.entries(id).map(entry => entry.name))
  sign(host, 'west', 'Аня')
  sign(heir, 'west', 'Вера')
  sign(heir, 'pit', 'Вера')
  const link = await invite(host)
  heir.join(link)
  await reunited(host, heir)
  other.join(link)
  await reunited(host, heir, other)
  await until(() => lines(heir)[0][0] === 'Аня')
  sign(heir, 'school', 'Вера')
  await until(() => lines(other)[1].length)
  host.press('leaveWalk')
  await reunited(heir, other)
  const shared = [['Аня'], ['Вера'], [], []]
  assert.deepEqual(lines(heir), shared, 'only the pages of this walk pass to the new host')
  assert.deepEqual(lines(other), shared)
  sign(heir, 'cliff', 'Вера')
  shared[2].push('Вера')
  await until(() => lines(other)[2].length)
  heir = home.refresh()
  await reunited(heir, other)
  assert.deepEqual(lines(heir), shared)
  assert.deepEqual(lines(other), shared)
  heir.press('endWalk')
  const own = [['Вера'], ['Вера'], ['Вера'], ['Вера']]
  assert.deepEqual(lines(heir), own, 'both personal signatures made during the visit come home')
  assert.deepEqual(lines(home.open()), own)
})

test('the story watch follows the host and the next host at most once a second', async () => {
  gameMode.play('tuesday')
  const host = browser(0).open(), two = browser(6), other = browser(12).open()
  let heir = two.open()
  host.watch.value = '4 62'
  const link = await invite(host)
  heir.join(link)
  await reunited(host, heir)
  await until(() => heir.watch.heard.length)
  assert.deepEqual(heir.watch.heard, ['4 62'])
  host.watch.value = '4 63'
  await wait(300)
  host.watch.value = '4 64'
  other.join(link)
  await reunited(host, heir, other)
  await until(() => other.watch.heard.length)
  assert.deepEqual(other.watch.heard, ['4 64'])
  assert.deepEqual(heir.watch.heard, ['4 62'])
  await until(() => heir.watch.value === host.watch.value)
  await wait(1300)
  assert.deepEqual(heir.watch.heard, ['4 62', '4 64'])
  assert.deepEqual(other.watch.heard, ['4 64'])
  assert.deepEqual(host.watch.heard, [])
  host.press('leaveWalk')
  await reunited(heir, other)
  assert.ok(heir.friends.visiting, 'still looking after another player’s town')
  heir.watch.value = '4 65'
  await until(() => other.watch.value === heir.watch.value)
  heir = two.refresh()
  assert.equal(heir.watch.value, '4 65')
  await reunited(heir, other)
  heir.press('endWalk')
  assert.equal(heir.watch.value, heir.watch.home)
})

test('automatic dawn cancels a pending vote and resets just the shared town when the curtain closes', async () => {
  gameMode.play('tuesday')
  const host = browser(0).open(), guest = browser(6).open()
  host.use('baikal', 105)
  guest.use('sticks', 106)
  const mine = guest.town(), theirs = host.town()
  guest.watch.home = guest.watch.value = '13 325'
  host.watch.value = '2 2699'
  guest.join(await invite(host))
  await reunited(host, guest)
  await same(guest, theirs)
  assert.equal(guest.watch.value, host.watch.value)
  assert.ok(guest.friends.visiting)
  assert.equal(guest.friends.rollover(), false)
  assert.ok(guest.friends.propose())
  await until(() => host.friends.question)
  assert.ok(host.friends.rollover())
  assert.equal(host.friends.rollover(), false, 'already changing day')
  await until(() => guest.mornings.length)
  for (const player of [host, guest]) {
    assert.equal(player.friends.question, null)
    assert.deepEqual(player.automatic, [true])
    assert.deepEqual(player.town(), theirs)
    assert.equal(player.friends.propose(), false)
  }
  assert.deepEqual(await Promise.all([host.sleep(), guest.sleep()]), [true, true])
  host.watch.value = '3 0'
  await same(guest, untouched)
  await until(() => guest.watch.value === host.watch.value)
  assert.deepEqual(host.town(), untouched)
  guest.press('leaveWalk')
  assert.equal(guest.watch.value, guest.watch.home)
  assert.deepEqual(guest.town(), mine)
  assert.ok(guest.friends.rollover(), 'now playing alone')
  assert.ok(await guest.sleep())
  assert.deepEqual(guest.town(), untouched)
})

for (const automatic of [true, false]) for (const relay of [false, true]) test(
  (automatic ? 'automatic dawn' : 'an agreed Explore reset') + ' overtakes guest changes on ' + (relay ? 'a relay' : 'a direct connection'), async t => {
  if (automatic) gameMode.play('tuesday')
  net.peerjs = !relay
  t.after(() => { net.peerjs = true })
  const host = browser(0).open(), guest = browser(6).open()
  guest.join(await invite(host))
  await reunited(host, guest)
  const point = { x: 6, y: 10, z: 2 }
  function build() {
    const { x, z } = guest.s
    assert.ok(guest.friends.askFire(JSON.stringify({ o: 'lay', x, z: z + 1.7 })))
    assert.ok(guest.friends.askRope(`tie ${x.toFixed(1)} 10 ${(z - 2).toFixed(1)} 0 8`))
    assert.ok(guest.friends.askAngel(`${x.toFixed(2)} ${(z + 1).toFixed(2)} 0 20 20 4`))
    guest.s.sunOpen = true
    guest.friends.update(.03)
  }
  let credits = 0
  if (!automatic) {
    assert.ok(guest.friends.propose())
    await until(() => host.friends.question)
  }
  build()
  assert.ok(guest.friends.toss({ ...point, k: 'leaves', n: 1, a: 0, s: 2 }, () => credits++))
  assert.ok(guest.friends.toss({ ...point, k: 'cap', s: 3 }))
  if (automatic) assert.ok(host.friends.rollover())
  else host.friends.answer(true)
  assert.ok(await host.sleep())
  assert.ok(await guest.sleep())
  if (automatic) {
    host.watch.value = '2 0'
    await until(() => guest.watch.value === host.watch.value)
  }
  await same(guest, { ...untouched, things: ['cap'] })
  assert.deepEqual(host.town(), guest.town())
  build()
  assert.ok(guest.friends.toss({ ...point, k: 'sticks', n: 1, a: 0, s: 4 }))
  await until(() => host.town().things.includes('sticks') && ![...guest.friends.drops.keys()].some(id => id < 0))
  const fresh = { ...untouched, things: ['cap', 'sticks'], sun: true, fires: [100], ropes: 1, angels: 1 }
  for (const p of [host, guest]) await same(p, fresh)
  assert.equal(credits, 0)
})

test('alone, a new morning puts everything back, and it stays that way', async () => {
  const home = browser(0), me = home.open()
  me.use('baikal', 105)
  assert.equal(me.friends.rollover(), false, 'no automatic morning in Explore')
  me.s.planted = [{ x: 1, y: 10, z: 1 }]
  assert.ok(me.friends.propose())
  assert.equal(me.friends.question, null, 'nobody to ask')
  assert.equal(me.town().things.length, 1, 'not before it is dark')
  await me.sleep()
  assert.deepEqual(me.automatic, [false])
  assert.deepEqual(me.town(), untouched)
  assert.deepEqual(me.s.tea.cups, [0, 0, 0, 0, 0])
  assert.deepEqual(me.s.planted, [])
  assert.deepEqual(me.towns.at(-1)[0].items, [])
  assert.deepEqual(home.open().town(), untouched)
})

test('a hat left on the ground is still there after dawn and a reload', async () => {
  const home = browser(0), me = home.open()
  me.use('sticks', 105)
  assert.ok(me.friends.toss({ x: 0, y: 10, z: 1, k: 'pompom', s: 2 }))
  assert.ok(me.friends.propose())
  await me.sleep()
  assert.deepEqual(me.town().things, ['pompom'])
  assert.deepEqual(home.open().town().things, ['pompom'])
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

test('a friend who arrives during the vote gets to keep the current morning', async () => {
  const host = browser(0).open(), guest = browser(6).open(), third = browser(12).open(), link = await invite(host)
  guest.join(link)
  await reunited(host, guest)
  host.use('baikal', 105)
  assert.ok(host.friends.propose())
  await until(() => guest.friends.question)
  third.join(link)
  const all = [host, guest, third]
  await reunited(...all)
  guest.friends.answer(true)
  await until(() => third.friends.question || host.mornings.length)
  assert.ok(third.friends.question)
  assert.ok(guest.friends.question.answered)
  third.friends.answer(false)
  await until(() => all.every(p => !p.friends.question))
  assert.ok(all.every(p => !p.mornings.length))
  assert.ok(host.town().sun)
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
  assert.equal(await guest.sleep(), false)
  assert.deepEqual(guest.town(), mine)
})
