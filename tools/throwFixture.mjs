import assert from 'node:assert/strict'
import { left } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { fits } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'
import { snowPlay } from '../src/snowPlay.js'
import { readThing, writeThing } from '../src/tossPlan.js'
import { tossPlay } from '../src/toss.js'

export const flat = { surface: () => 0, wallAt: () => false, roofTop: () => -Infinity, climbing: false, onRoof: false,
  velocity: () => ({ x: 0, z: 0 }), waterAt() {}, snowGround: () => 0, dropPoint: () => ({ x: 0, y: 0, z: -.9 }) }

// A walker with a real save, bag, hand and throw. `load` reopens the game.
export function walker(data, { game = 'explore', slot = 0, rims = [] } = {}) {
  play(game)
  let file = data && JSON.stringify(data), full = false, write = true
  const store = { getItem: () => file, setItem(_, value) {
    if (!write) throw Error('quota')
    file = value
  } }
  const load = () => pocket(undefined, () => store, null, undefined, () => slot)
  const bag = load(), lying = new Map()
  const s = { mode: 'walk', planted: [], x: 0, z: 0, yaw: 0, pitch: .3, crouch: 0, jump: 0, bob: 0, season: 1, get hat() { return bag.hat } }
  bag.bindForage(s)
  const snow = snowPlay(s, flat)
  const hold = item => {
    snow.takeInHand(item)
    s.foodLeft = s.food ? left(s.food, bag.portions(s.food)) : 0
    toss.changed()
  }
  let next = 0, pending
  const toss = tossPlay({ s, bag, hold, player: flat, bins: rims, random: () => .37, drops: () => lying, fits: id => fits(s, bag, id),
    send(item) {
      if (full) return false
      const thing = readThing(writeThing(item))
      assert.ok(thing, writeThing(item))
      pending = item
      lying.set(++next, thing)
      return true
    } })
  hold(null)
  const run = time => { for (let t = 0; t < time; t += 1 / 60) toss.step(1 / 60) }
  // The last thing on the ground goes back into a bag.
  const lift = (who = { toss }) => {
    const [id, thing] = [...lying].at(-1)
    const got = who.toss.collect(thing)
    if (got) lying.delete(id)
    return got
  }
  return { s, bag, load, toss, lying, hold, run, lift,
    get pending() { return pending },
    changeSlot(next) { slot = next },
    throwIt(held = .4) {
      toss.press()
      run(held)
      return toss.release()
    },
    saved: () => JSON.parse(file ?? '{}'), fill(on = true) { full = on }, quota(on = true) { write = !on } }
}
