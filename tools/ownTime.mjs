// A clock of their own for the tests of one file. It moves on only when
// everything under way is done, straight to the next moment something is due.
// So nothing depends on how busy the computer is, and nobody waits for real.
// Use the returned test function so Node sets a real timeout on each case.
import { afterEach, beforeEach, test as nodeTest } from 'node:test'

export function ownTime() {
  const { setImmediate } = globalThis, timers = new Set(), origin = Date.now()
  let now = origin, number = 0, sealing = 0, running = null, wake = null
  Date.now = () => now
  performance.now = () => now - origin
  // As in Node, a wait is at least one whole millisecond.
  const start = (then, ms, words, every) => {
    const wait = Math.max(1, Math.trunc(ms) || 0)
    const timer = { at: now + wait, wait, every, n: number++, fire: () => then(...words), ref: () => timer, unref: () => timer }
    timers.add(timer)
    wake?.()
    return timer
  }
  globalThis.setTimeout = (then, ms, ...words) => start(then, ms, words, false)
  globalThis.setInterval = (then, ms, ...words) => start(then, ms, words, true)
  globalThis.clearTimeout = globalThis.clearInterval = timer => void timers.delete(timer)
  // Messages are sealed and opened outside of this thread.
  const { subtle } = crypto
  for (const name of ['digest', 'importKey', 'encrypt', 'decrypt']) {
    const work = subtle[name].bind(subtle)
    subtle[name] = (...what) => {
      sealing++
      return work(...what).finally(() => sealing--)
    }
  }

  async function run(mine) {
    while (running === mine) {
      do await new Promise(done => setImmediate(done))
      while (sealing)
      if (running !== mine) return
      let next = null
      for (const timer of timers) if (!next || timer.at < next.at || (timer.at === next.at && timer.n < next.n)) next = timer
      if (!next) {
        await new Promise(done => { wake = done })
        wake = null
        continue
      }
      now = Math.max(now, next.at)
      if (next.every) Object.assign(next, { at: now + next.wait, n: number++ })
      else timers.delete(next)
      try {
        next.fire()
      } catch (error) {
        // Reported like any other error in a timer, and the clock goes on.
        setImmediate(() => { throw error })
      }
    }
  }
  beforeEach(() => {
    // A test's t.after callbacks can schedule more timers after afterEach.
    timers.clear()
    run(running = {})
  })
  afterEach(() => {
    running = null
    wake?.()
  })
  return {
    test: (name, run) => nodeTest(name, { timeout: 15000 }, run),
    // The page does nothing for so long, and everything due meanwhile comes late.
    stand(ms) { now += Math.round(ms) },
  }
}
