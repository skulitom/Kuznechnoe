import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'
import { heldItem } from '../src/pocket.js'
import { deckId } from '../src/tapeList.js'
import { poseActions, position, walkParty } from '../src/walkParty.js'
import { walkPeer } from '../src/walkPeer.js'
import { internet, until, wait } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'

const { test } = ownTime()
const player = { surface: () => 10.532, climbing: false, onRoof: false }
const standing = { mode: 'walk', x: 1124.726, z: -29.281, yaw: 1.265, pitch: -.413, crouch: 0, immersion: 0, jump: 0 }
const still = position(standing, player)

// Keep everyone still. None of the changes should need a step or a turn.
function page(net, name, initial) {
  const { Peer, Socket } = net.on(name), action = poseActions()
  const s = { ...standing, ...initial, roubles: 52000, slots: { alenka: '2' }, wardrobe: ['puffer', 'teal'] }
  const me = { seen: new Map() }
  me.party = walkParty({
    makePeer: (id, pass, lead) => walkPeer(Peer, id, pass, { Socket, ...lead }),
    clock: () => me.frame ?? Date.now(), sample: () => position(s, player),
    changed(state, code) { if (code) me.code = code },
    onWays(ways) { me.ways = ways },
    onThrow(origin, slot) { me.thrown = { origin, slot } },
    removed: slot => me.seen.delete(slot),
    receive({ t, ...pose }, first, slot) { me.seen.set(slot, pose) },
  })
  const changed = () => action(s, player, s.food || heldItem(s))
  changed()
  me.change = fields => {
    Object.assign(s, fields)
    me.party.moved(changed())
  }
  return me
}

function sees(viewer, wearer, visible) {
  // Exact snapshots catch stale fields and disclosure of pocket contents.
  assert.deepEqual(viewer.seen.get(wearer.party.slot), { ...still, ...visible })
  assert.ok(!viewer.seen.has(viewer.party.slot))
}

for (const server of [false, true]) test(`four players see each other's clothes and held items ${server ? 'through the server' : 'on direct links'}`, async () => {
  play('tuesday')
  const net = internet()
  if (server) net.strict.add('host')
  const coat = {
    canvas: true, bottom: 'jeans', hat: 'cap', pack: true, gloves: true, gaiters: true,
    shoes: 'felt', padded: true, gear: { neck: 'lens', watch: 'pogoda', hip: 'thermos', light: 'light', map: 'karta', ear: 'token' },
  }
  const host = page(net, 'host', { top: 'teal', hat: 'brim' })
  const guest = page(net, 'guest', {
    ...coat, gear: { ...coat.gear, strap: deckId }, top: 'puffer', food: 'alenka', foodLeft: 2, flashlight: true, receiver: true, neural: true,
  })
  const late = page(net, 'late', { top: 'stripeKnit', bottom: 'trousers', hat: null, lens: true })
  const fourthLook = { gear: { hip: 'verevka' }, helmet: 1, shoes: 'studs', rocket: true }
  const fourth = page(net, 'fourth', fourthLook)
  const all = [host, guest, late, fourth]
  let back
  try {
    host.party.start()
    await until(() => host.code)
    guest.party.start(host.code)
    await until(() => host.seen.size && guest.seen.size, 9000)
    late.party.start(host.code)
    await until(() => [host, guest, late].every(p => p.seen.size === 2), 9000)
    fourth.party.start(host.code)
    await until(() => all.every(p => p.seen.size === 3), 9000)
    for (const p of [host, guest, late]) sees(p, fourth, fourthLook)
    const route = server ? 'server' : 'direct'
    await until(() => [guest, late, fourth].every(p => host.ways.get(p.party.slot)?.way === route), 9000)
    for (const p of [guest, late, fourth]) sees(p, host, { top: 'teal', hat: 'brim' })
    for (const p of [host, late, fourth]) sees(p, guest, { ...coat, food: 'alenka', left: 2, torch: true, receiver: 'linked' })
    for (const p of [host, guest, fourth]) sees(p, late, { top: 'stripeKnit', bottom: 'trousers', hat: null, lens: true })

    // Only the clips change. Even losing the direct, unordered step from the
    // host to the other guest must not leave the old equipment on screen.
    let dropped = false
    net.lost = text => {
      if (!text.startsWith('from ' + guest.party.slot + ' ')) return false
      dropped = true
      return true
    }
    const gear = { belt: 'thermos', neck: 'whistle', light: 'light', ear: 'token' }
    guest.change({ gear: { ...gear, strap: deckId } })
    await until(() => [host, late, fourth].every(p => p.seen.get(guest.party.slot)?.gear?.neck === 'whistle'))
    assert.equal(dropped, !server)
    net.lost = () => false
    for (const p of [host, late, fourth]) sees(p, guest, { ...coat, gear, food: 'alenka', left: 2, torch: true, receiver: 'linked' })

    // The throw also carries a pose. Expanding the clothes to their full
    // names during relay would overflow the packet with this many tools.
    guest.change({ food: null, foodLeft: undefined, gear: coat.gear })
    const aim = { yaw: 1.042, pitch: .12, speed: 17.023 }
    guest.party.throwSnowball(aim)
    await until(() => host.thrown && late.thrown && fourth.thrown)
    assert.deepEqual(host.thrown, {
      origin: { ...still, ...coat, ...aim, torch: true, receiver: 'linked' }, slot: guest.party.slot,
    })
    assert.deepEqual(late.thrown, host.thrown)
    assert.deepEqual(fourth.thrown, host.thrown)

    // Removing the coat reveals the top again. Clear old equipment while
    // both other players also change their outfits and what they are holding.
    guest.change({
      canvas: false, neural: false, hat: null, food: null, flashlight: false, pack: false, receiver: false,
      gloves: false, gaiters: false, shoes: 'street', padded: false, gear: {},
    })
    late.change({ top: undefined, bottom: undefined, lens: false, snowball: true })
    const changed = { top: 'hoodieOrange', hat: 'ushanka', pack: true, shoes: 'rubber', gear: { watch: 'watch' } }
    host.change(changed)
    await until(() => [host, late, fourth].every(p => p.seen.get(guest.party.slot)?.top === 'puffer') &&
      [host, guest, fourth].every(p => p.seen.get(late.party.slot)?.snowball) &&
      [guest, late, fourth].every(p => p.seen.get(host.party.slot)?.pack))
    for (const p of [host, late, fourth]) sees(p, guest, { top: 'puffer', bottom: 'jeans', hat: null })
    for (const p of [host, guest, fourth]) sees(p, late, { snowball: true, hat: null })
    for (const p of [guest, late, fourth]) sees(p, host, changed)

    const session = guest.party.session
    guest.party.pause()
    await until(() => [host, late, fourth].every(p => !p.seen.has(session.slot)))
    late.change({ snowball: false, food: deckId, foodLeft: 1, tapes: true })
    await until(() => host.seen.get(late.party.slot)?.tapes)
    back = page(net, 'guest', { hat: 'pompom', top: 'teal' })
    back.party.start(session.code, session)
    await until(() => [host, late, fourth, back].every(p => p.seen.size === 3), 9000)
    assert.equal(back.party.slot, session.slot)
    sees(back, host, changed)
    sees(back, fourth, fourthLook)
    sees(back, late, { food: deckId, left: 1, tapes: true, hat: null })
    for (const p of [host, late, fourth]) sees(p, back, { hat: 'pompom', top: 'teal' })
  } finally {
    for (const p of [...all, back]) p?.party.leave()
    net.close()
    play('explore')
  }
})

async function trio(t) {
  const net = internet(), host = page(net, 'host'), guest = page(net, 'guest'), friend = page(net, 'friend')
  t.after(() => {
    for (const p of [host, guest, friend]) p.party.leave()
    net.close()
  })
  host.party.start()
  await until(() => host.code)
  guest.party.start(host.code)
  await until(() => host.seen.size === 1)
  friend.party.start(host.code)
  await until(() => friend.seen.size === 2)
  await wait(100)
  return { net, host, guest, friend }
}

// Three direct players in motion. Lose only the unordered packets; the
// action channel and its acknowledgements are still getting through.
for (const lost of ['guest', 'host']) test(`continuous movement catches up while every quick step from the ${lost} is lost`, async t => {
  const { net, host, guest, friend } = await trio(t)
  let dropped = 0
  net.lost = (text, who) => {
    if (who !== lost) return false
    dropped++
    return true
  }
  for (let i = 1; i <= 100; i++) {
    for (const p of [guest, host]) p.change({ x: 1125 + i / 10, hat: i > 50 ? 'cap' : null })
    await wait(16)
    if (i === 50 || i === 100) {
      for (const [viewer, mover] of [[host, guest], [friend, guest], [friend, host]]) {
        const seen = viewer.seen.get(mover.party.slot)
        assert.ok(seen.x > 1125 + (i - 45) / 10, `still at ${seen.x} after ${i} frames`)
        assert.equal(seen.hat, i > 50 ? 'cap' : null)
      }
    }
  }
  assert.ok(dropped > 80)
})

// A movement frame and an inventory click can share the same browser
// timestamp. WebRTC is free to deliver the click before that frame.
for (const hop of ['guest', 'host']) test(`delayed movement from the ${hop} cannot undo a same-frame item change`, async t => {
  const { net, host, guest, friend } = await trio(t)
  const slot = guest.party.slot, delayed = []
  net.lost = (text, who) => {
    if (who !== hop || !text.includes('"x":1125,') || text.includes('"hat"')) return false
    delayed.push(text)
    return true
  }
  guest.frame = Date.now()
  guest.change({ x: 1125 })
  guest.change({ hat: 'cap' })
  await until(() => friend.seen.get(slot)?.hat === 'cap')
  assert.equal(delayed.length, 1)
  const to = hop === 'guest' ? 'host' : 'friend'
  const wire = [...net.wires].find(w => w.open && w.owner === to && w.other.owner === hop)
  wire.steps.onmessage({ data: delayed[0] })
  await wait(10)
  for (const viewer of [host, friend]) sees(viewer, guest, { x: 1125, hat: 'cap' })

  // The final change can be the last frame rendered before a tab hides.
  // Even losing both quick hops must not leave the old hat until the idle heartbeat.
  await wait(100)
  net.lost = () => true
  guest.change({ hat: null, gear: { neck: 'whistle' } })
  await wait(280)
  for (const viewer of [host, friend]) sees(viewer, guest, { x: 1125, hat: null, gear: { neck: 'whistle' } })
})

test('a delayed step from a departed guest cannot move or dress a new arrival in the same slot', async t => {
  const { net, host, guest, friend } = await trio(t)
  const slot = guest.party.slot, delayed = []
  net.lost = (text, who) => {
    if (who !== 'host' || !text.startsWith('from ' + slot + ' ') || !text.includes('"x":1180,')) return false
    delayed.push(text)
    return true
  }
  // The first page has been open longer, so its packet looks newer on the second page's clock.
  guest.frame = Date.now() + 8000
  guest.change({ x: 1180, hat: 'cap' })
  await until(() => delayed.length)
  guest.party.leave()
  await until(() => !friend.seen.has(slot))
  const next = page(net, 'next', { x: 1130, hat: 'brim' })
  t.after(() => next.party.leave())
  next.party.start(host.code)
  await until(() => friend.seen.get(slot)?.x === 1130)
  assert.equal(next.party.slot, slot)
  await wait(100)
  const wire = [...net.wires].find(w => w.open && w.owner === 'friend' && w.other.owner === 'host')
  wire.steps.onmessage({ data: delayed[0] })
  await wait(10)
  sees(friend, next, { x: 1130, hat: 'brim' })
  next.change({ x: 1131 })
  await wait(50)
  sees(friend, next, { x: 1131, hat: 'brim' })
})
