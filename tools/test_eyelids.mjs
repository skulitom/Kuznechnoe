import assert from 'node:assert/strict'
import test from 'node:test'
import { element, installPageImports } from './pageParts.mjs'

installPageImports()
globalThis.document ??= { createElement: element }
const { dozing, eyelids } = await import('../src/eyelids.js')

function eyes() {
  let now = 0, waiting = []
  const lids = eyelids(element(), (run, ms) => waiting.push({ at: now + ms, run }), () => now)
  return { lids, pass(seconds) {
    const end = now + 1000 * seconds
    for (let next; next = waiting.filter(w => w.at <= end).sort((a, b) => a.at - b.at)[0];) {
      waiting = waiting.filter(w => w !== next)
      now = next.at
      next.run()
    }
    now = end
  } }
}

test('falling asleep takes a while, and any press on the way wakes up again', () => {
  const { lids, pass } = eyes()
  let slept = 0
  lids.doze(() => slept++)
  pass(dozing - .5)
  assert.ok(lids.dozing && !slept)
  lids.wake()
  assert.equal(lids.shut, 0)
  lids.doze(() => slept++)
  assert.ok(!lids.dozing, 'the press that woke them up is no wish to sleep')
  pass(9)
  assert.equal(slept, 0)
  lids.doze(() => slept++)
  pass(dozing + .1)
  assert.deepEqual([slept, lids.shut], [1, 1])
})

test('the town changes while nothing can be seen, and then the eyes open', () => {
  const { lids, pass } = eyes()
  let shut
  lids.heavy(.5)
  lids.night(() => { shut = lids.shut })
  lids.heavy(.5)
  assert.equal(lids.shut, 1, 'nothing opens them before that')
  pass(.5)
  assert.equal(shut, undefined)
  pass(.6)
  assert.equal(shut, 1)
  lids.wake()
  pass(1.5)
  assert.equal(lids.shut, 0)
  lids.heavy(0)
  assert.equal(lids.shut, 0)
})

test('eyes that are shut already open again if nothing comes of it', () => {
  const { lids, pass } = eyes()
  lids.doze(() => {})
  pass(dozing)
  lids.heavy(0)
  assert.equal(lids.shut, 0)
})

test('a visit prepared under the loading screen opens directly into the room', () => {
  const { lids, pass } = eyes()
  lids.open(true)
  assert.equal(lids.shut, 0)
  lids.heavy(.2)
  pass(2)
  assert.equal(lids.shut, .2, 'no delayed wake-up can cancel another transition')
  lids.open()
  assert.equal(lids.shut, 1)
  pass(1.1)
  assert.equal(lids.shut, 0)
})
