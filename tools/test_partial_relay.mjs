import assert from 'node:assert/strict'
import { walkPeer } from '../src/walkPeer.js'
import { internet, until, wait } from './coopNetwork.mjs'
import { ownTime } from './ownTime.mjs'

const { test } = ownTime()
const pass = { id: 'kuz1-' + 'ab'.repeat(16), key: '0123456789abcdef'.repeat(2) }

for (const backup of [true, false]) test(`a guest losing only the shared subscription catches up ${backup ? 'on the slower relay' : 'with no other relay'}`, async t => {
  const net = internet()
  net.strict.add('host')
  if (backup) net.emqx.delay = 40
  else net.emqx.fail()
  function peer(name, id = name) {
    const { Peer, Socket } = net.on(name)
    const p = walkPeer(Peer, id, pass, { Socket })
    t.after(() => p.destroy())
    return p
  }
  const host = peer('host', pass.id), guests = ['one', 'two', 'three'].map(name => peer(name))
  const links = new Map()
  host.on('connection', link => links.set(link.src, link))
  await until(() => host.open && guests.every(g => g.open))
  const all = guests.map(g => {
    const link = g.connect(pass.id, { metadata: { me: g.id.padEnd(32, '0') } })
    const heard = []
    link.on('data', text => heard.push(text))
    return { link, heard }
  })
  await until(() => all.every(g => g.link.open) && links.size === 3)
  await wait(1200)
  const hive = host.line.list[0]
  for (const link of links.values()) assert.equal(link.road.server, hive)

  // This guest can still speak and hear private replies. Only the shared
  // topic carrying everyone's play stopped delivering to that one socket.
  const [topic, listeners] = [...net.hive.topics].find(([, sockets]) => sockets.length === 3)
  net.hive.topics.set(topic, listeners.filter(s => s.who !== 'one'))
  const news = Array.from({ length: 100 }, (_, i) => 'item ' + i + ' ' + 'x'.repeat(200))
  for (const link of links.values()) for (const word of news) link.send(word)
  await wait(1000)
  assert.deepEqual(all[0].heard, [])
  for (const g of all.slice(1)) assert.deepEqual(g.heard, news)
  await until(() => all[0].heard.length >= news.length, 8000)
  for (const link of links.values()) link.send('door 5 1')
  await until(() => all.every(g => g.heard.includes('door 5 1')))
  for (const g of all) assert.deepEqual(g.heard, [...news, 'door 5 1'])
  for (const name of ['two', 'three']) assert.equal(links.get(name).road.server, hive)
  assert.equal(links.get('one').road.server, host.line.list[backup ? 1 : 0])
  if (backup) {
    // Trying the preferred relay again must not cause the same blackout.
    await until(() => links.get('one').road.server === hive, 20000)
    links.get('one').send('door 5 0')
    await until(() => all[0].heard.at(-1) === 'door 5 0', 1000)
  }
})
