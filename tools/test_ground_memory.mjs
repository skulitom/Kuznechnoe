import test from 'node:test'
import assert from 'node:assert/strict'
import { groundMemory } from '../src/groundMemory.js'
import { snowPlay, maxPrints, printLife } from '../src/snowPlay.js'
import { sandPrints, sandLife } from '../src/sandPrints.js'

function yard(season) {
  const s = { mode: 'walk', season, x: 100, z: 100, yaw: 0, jump: 0 }
  const player = { surface: () => 1, snowGround: () => 1, waterAt: () => false }
  const snow = snowPlay(s, player), sand = sandPrints(s, player, () => 'sand')
  let time = 1000000
  return { s, play: season === 3 ? snow : sand, memory: groundMemory(s, snow, sand, () => time), wait(t) { time += t * 1000 } }
}

test('boots and paws outlast a reload in their own season without extending their lifetime', () => {
  for (const [season, life] of [[3, printLife], [1, sandLife]]) {
    const { s, play, memory, wait } = yard(season)
    play.step(.1)
    s.x++
    play.step(.1)
    play.paws.prints.push({ x: 100, z: 100, yaw: .25, side: -1, born: play.paws.time })
    const record = JSON.parse(JSON.stringify(memory.keep()))
    assert.equal(record.boots.length, 1)
    wait(life / 2)
    assert.deepEqual(memory.keep(), record)
    memory.fresh()
    assert.equal(play.prints.length + play.paws.prints.length, 0)
    memory.restore(record)
    assert.deepEqual(memory.keep(), record)
    assert.ok(play.prints[0].born < 0 && play.paws.prints[0].born < 0)
    play.step(life / 2 + .1)
    assert.equal(play.prints.length + play.paws.prints.length, 0)
    wait(life)
    memory.restore(record)
    assert.equal(play.prints.length + play.paws.prints.length, 0)
  }
})

test('a town cannot restore unbounded, malformed, future or wrong-season footprints', () => {
  const { play, memory } = yard(3)
  const stamp = [100, 100, 0, 1, 1000000]
  memory.restore({ winter: false, boots: [stamp] })
  assert.equal(play.prints.length, 0)
  memory.restore({ winter: true, boots: Array(maxPrints + 50).fill(stamp),
    paws: [null, [1], [1, 2, 0, 0, 1000000], [1, 2, 0, 1, 1100000], [1e8, 2, 0, 1, 1000000]] })
  assert.equal(play.prints.length, maxPrints)
  assert.equal(play.paws.prints.length, 0)
})
