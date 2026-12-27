import assert from 'node:assert/strict'
import { angelPlay } from '../src/angels.js'
import { writeAngel } from '../src/angelPlan.js'
import { position, walkParty } from '../src/walkParty.js'
import { walkPeer } from '../src/walkPeer.js'
import { internet, until } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'

const { test } = ownTime()
const player = { surface: () => 10, climbing: false, onRoof: false }

function walk(t) {
  const net = internet(), pages = []
  t.after(() => {
    for (const p of pages) p.party.leave()
    net.close()
  })
  return name => {
    const { Peer, Socket } = net.on(name)
    const s = { x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0, season: 3 }
    const page = { snapshots: 0 }
    page.angels = angelPlay({ s, player, guest: () => !page.party.schedulesBlasts })
    page.party = walkParty({
      makePeer: (id, pass, lead) => walkPeer(Peer, id, pass, { Socket, ...lead }),
      clock: Date.now, sample: () => position(s, player), receive() {},
      changed(state, code) { page.state = state; if (code) page.code = code },
      angelNews: page.angels.snapshot,
      onAngel: (text, pose) => pose ? page.angels.requested(text, pose) : page.angels.receive(text),
      // Tea follows the whole snow field, including an empty one.
      teaNow: () => '- 4 02000', onTea: () => page.snapshots++,
    })
    pages.push(page)
    return page
  }
}

for (const empty of [false, true]) test(`snow angels are replaced on reconnect to ${empty ? 'fresh snow' : 'a different field'}`, async t => {
  const open = walk(t), host = open('host'), guest = open('guest')
  const before = '11 0.5 2 9 9 1', after = empty ? [] : ['21.5 0.5 1 20 20 4']
  const solo = ['32 1 0 9 9 2']
  guest.angels.restore(solo)
  host.angels.restore([before])
  host.party.start()
  await until(() => host.code)
  guest.party.start(host.code)
  await until(() => guest.snapshots === 1, 9000)
  assert.deepEqual(guest.angels.list.map(writeAngel), [before])
  const session = host.party.session
  host.party.pause()
  await until(() => guest.state === 'returning')
  const back = open('host')
  back.angels.restore(after)
  back.party.start(session.code, session)
  await until(() => guest.snapshots === 2, 12000)
  assert.deepEqual(guest.angels.list.map(writeAngel), after)
  // Only the host can replace the whole field. Guests can still add to it.
  const nearby = '1 0 0 10 10 2'
  assert.ok(guest.party.askAngel('all'))
  assert.ok(guest.party.askAngel(nearby))
  await until(() => guest.angels.list.some(a => a.x === 1))
  assert.deepEqual(guest.angels.list.map(writeAngel), [...after, nearby])
  guest.party.leave()
  assert.deepEqual(guest.angels.list.map(writeAngel), solo)
})
