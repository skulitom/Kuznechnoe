// Run on an idle machine. One unusually slow slice is enough to miss a frame.
import assert from 'node:assert/strict'
import test from 'node:test'
import { musicWave, tunes } from '../src/tapeMusic.js'
import { hidden } from '../src/tapeTunes.js'
import { runningWave, runs } from '../src/tapSound.js'

function measure(name, run, limit) {
  test(`${name} gives the page a turn within ${limit} ms`, t => {
    let next, slowest = 0
    do {
      const start = process.threadCpuUsage()
      next = run.next()
      const { user, system } = process.threadCpuUsage(start)
      slowest = Math.max(slowest, (user + system) / 1000)
    } while (!next.done)
    t.diagnostic(`Longest step for ${name} took ${slowest} ms of CPU time`)
    assert.ok(slowest < limit, `${name} holds up a frame for ${slowest} ms`)
  })
}

for (const [i, name] of tunes.entries()) measure(name, musicWave(i, hidden), 60)
for (const kind of runs) measure(kind, runningWave(kind), 80)
