import assert from 'node:assert/strict'
import { walkPeer } from '../src/walkPeer.js'
import { internet, until, wait } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'

const { test } = ownTime()
const pass = { id: 'kuz1-' + 'ab'.repeat(16), key: '0123456789abcdef'.repeat(2) }

async function pair(t) {
  const net = internet()
  function peer(name, id) {
    const { Peer, Socket } = net.on(name)
    const p = walkPeer(Peer, id, pass, { Socket })
    t.after(() => p.destroy())
    return p
  }
  const host = peer('host', pass.id), guest = peer('guest', 'guest')
  let a
  host.on('connection', link => { a = link })
  await until(() => host.open && guest.open)
  const b = guest.connect(pass.id, { metadata: { me: '1'.repeat(32) } })
  await until(() => a?.open && b.open && a.hurry('{}') && b.hurry('{}'))
  await wait(10)
  return { net, a, b }
}

for (const sender of ['host', 'guest']) test(`steps still arriving cannot hide a stalled action from the ${sender}`, async t => {
  const { net, a, b } = await pair(t)
  const [from, to] = sender === 'host' ? [a, b] : [b, a]
  const actions = []
  // Replayed movement can have empty placeholders for superseded steps.
  to.on('data', text => { if (text && !text.startsWith('{')) actions.push(text) })
  // The direct link has been healthy long enough to stop listening for relays.
  await wait(32000)
  const walking = setInterval(() => {
    for (const link of [a, b]) if (!link.hurry('{}')) link.send('{}')
  }, 50)
  t.after(() => clearInterval(walking))
  net.stuck = true
  from.send('take 5')
  from.send('open door')
  await until(() => a.way === 'server' && b.way === 'server', 6500)
  await until(() => actions.length >= 2)
  net.stuck = false
  net.flow()
  await until(() => a.way === 'direct' && b.way === 'direct', 12000)
  from.send('close door')
  await until(() => actions.length >= 3)
  assert.deepEqual(actions, ['take 5', 'open door', 'close door'])
})

test('a stalled direct link can recover on its own when both relays are unavailable', async t => {
  const { net, a, b } = await pair(t)
  net.hive.fail()
  net.emqx.fail()
  const received = []
  a.on('data', text => received.push(text))
  const walking = setInterval(() => { if (!a.hurry('{}')) a.send('{}') }, 50)
  t.after(() => clearInterval(walking))
  net.stuck = true
  b.send('take 5')
  await wait(4000)
  assert.deepEqual(received, [])
  net.stuck = false
  net.flow()
  await wait(1200)
  if (!b.hurry('{"x":2}')) b.send('{"x":2}')
  await wait(10)
  assert.ok(b.hurry('{"x":3}'))
  await wait(10)
  assert.deepEqual(received, ['take 5', '{"x":2}', '{"x":3}'])
  assert.deepEqual([a.way, b.way], ['direct', 'direct'])
})

test('old direct steps cannot overwrite a newer pose after a switch to the server', async t => {
  const { net, a, b } = await pair(t)
  const old = b.road.conn.steps
  net.strict.add('guest')
  await until(() => a.way === 'server' && b.way === 'server')
  const poses = []
  b.on('data', text => poses.push(text))
  a.send('{"x":2}')
  await until(() => poses.length)
  old.onmessage({ data: '{"x":1}' })
  assert.deepEqual(poses, ['{"x":2}'])
})
