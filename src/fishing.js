import { raining } from './conditions.js'
import {
  bendOf, castAt, fish, floatPose, haul, hooked, isFish, lasts, lineOut, longest, nextBite, openWater, rodId, snaps, swing,
} from './fishPlan.js'

// Fishing from the bank with the rod in hand. One button does it all: hold and
// let go to cast, press when the float goes under, then hold to wind in.
// `s.line` is what the rod is doing, and friends are sent the same.
const { hypot, min, max, sin, cos } = Math
const patience = 45

export function fishPlay({ s, player, bag, friends = () => [], hold = () => {}, stow = () => false, sound = () => {}, splash = () => {}, turned = () => {}, random = Math.random }) {
  const line = s.line = { stage: 'ready', age: 0, x: 0, z: 0, level: 0, id: null, bend: 0, force: 0, out: false, winding: false }
  let held = 0, look = 0, stir = 0, clock = 0, plan, touch = 0, missed = 0, from, heading, fight, wound = 0, swim = 0
  let casts = 0, landed = 0, lost = 0
  const heard = new Map()

  const busy = () => s.mode !== 'walk' || s.swimming || player.climbing || !!s.hang || !!s.onShoulders || !!s.wave || !!s.binoculars || s.season === 3
  const ground = () => player.surface(s.x, s.z)
  const world = { waterAt: (x, z) => player.waterAt(x, z), wallAt: (x, y, z) => player.wallAt?.(x, y, z) }
  const spot = force => castAt({ x: s.x, z: s.z, yaw: s.yaw, y: ground() }, force, world)
  const wet = (x, z) => player.waterAt(x, z)?.depth > .05
  function turn(stage, more) {
    if (stage === 'ready') stir = 1.2
    // A fish moves the float about, and friends have to be told.
    Object.assign(line, { stage, age: 0, drifting: stage === 'bite' || stage === 'playing' }, more)
    turned(stage, line.id)
  }
  const ring = (kind, size = 1) => splash({ kind, size, x: line.x, y: line.level, z: line.z })

  function wait(again = 0) {
    const { x, z } = line
    clock = touch = 0
    missed = again
    plan = nextBite(random, {
      open: openWater(world.waterAt, x, z), far: hypot(x - s.x, z - s.z), again,
      dim: s.timeOfDay === 'morning' || s.timeOfDay === 'evening', wet: raining(s.weather),
    })
    // What will bite is known already, so that its picture can be made in time.
    turn('waiting', { id: null, bend: 0, next: plan.id })
  }
  function bringBack() {
    line.winding = false
    if (wet(line.x, line.z)) {
      ring('plip')
      sound('plip', line, .6)
    }
    sound('reel', s, .5)
    turn('back', { id: null, bend: .12 })
  }
  // A swimmer close by keeps the fish away.
  const disturbed = () => friends().some(p => p.swimming && hypot(p.x - line.x, p.z - line.z) < 12)

  // Says what stopped it, so that the player can be told.
  function press() {
    if (s.food !== rodId || s.fling < Infinity) return
    if (line.stage === 'caught') return keep()
    if (busy()) return s.season === 3 && s.mode === 'walk' ? 'ice' : undefined
    if (line.stage === 'ready') {
      if (!spot(0)) return 'dry'
      held = 0
      turn('swing', { force: 0 })
      return 'swing'
    }
    if (line.stage === 'waiting' || line.stage === 'nibble') {
      // Too soon: it lets go of the bait.
      bringBack()
      return 'back'
    }
    if (line.stage === 'bite') {
      const { id } = line
      line.winding = true
      fight = hooked(id)
      wound = swim = 0
      ring('dip')
      sound('strike', line)
      turn('playing', { id, bend: bendOf(fight, true) })
      return 'hooked'
    }
    if (line.stage === 'playing') {
      line.winding = true
      return 'wind'
    }
  }
  function release() {
    line.winding = false
    if (line.stage !== 'swing') return
    const to = busy() ? null : spot(swing(held))
    if (!to) return void turn('ready', { force: 0, bend: 0 })
    casts++
    sound('cast', s)
    turn('flying', { x: to.x, z: to.z, level: to.level, force: 0, bend: .3, id: null })
    return true
  }
  // The hand does something else, so nothing is thrown.
  function rest() {
    line.winding = false
    if (line.stage === 'swing') turn('ready', { force: 0, bend: 0 })
  }
  // Into the bag, or back into the water.
  function keep() {
    const { id } = line
    if (line.stage !== 'caught') return
    if (!stow(id)) return 'full'
    sound('rustle', s)
    turn('ready', { id: null, bend: 0 })
    return 'kept'
  }
  function near() {
    const dx = -sin(s.yaw), dz = -cos(s.yaw)
    for (let far = .8; far <= 4; far += .4) {
      const x = s.x + dx * far, z = s.z + dz * far, water = player.waterAt(x, z)
      if (water?.depth > .05 && ground() - water.level < 5) return { x, z, level: water.level }
    }
  }
  // A fish in the hand that can be let go here.
  function action() {
    if (line.stage === 'caught') return line.id
    return isFish(s.food) && s.foodLeft && !busy() && !(s.fling < Infinity) && near() ? s.food : undefined
  }
  function letGo() {
    const id = action()
    if (!id) return
    const to = near()
    if (to) {
      splash({ kind: 'rise', size: .5 + fish[id].long, x: to.x, y: to.level, z: to.z })
      sound('slip', to)
    }
    if (line.stage === 'caught') turn('ready', { id: null, bend: 0 })
    else {
      bag.eatFood(id)
      hold(bag.portions(id) ? id : null)
    }
    return id
  }

  // The rod is put away, or its owner has gone off somewhere.
  function leave() {
    line.winding = false
    if (line.stage === 'caught') stow(line.id)
    turn('ready', { id: null, bend: 0, force: 0 })
  }
  function play(dt) {
    const dx = s.x - line.x, dz = s.z - line.z, far = hypot(dx, dz) || 1, was = fight.running
    let moved = haul(fight, dt, line.winding, random)
    if (fight.running && !was) {
      ring('dip', .8)
      sound('run', s)
    }
    if (fight.strain >= snaps) {
      lost++
      ring('rise', .7)
      sound('slip', line)
      return bringBack()
    }
    // It never takes out more line than there is, or swims ashore.
    if (moved < 0 && far - moved > longest - 1) moved = 0
    swim += dt
    const side = .34 * (.3 + fish[line.id].fight) * cos(swim * 1.15) * dt
    const to = (along, across) => [line.x + dx / far * along - dz / far * across, line.z + dz / far * along + dx / far * across]
    const next = [to(moved, side), to(moved, 0)].find(at => wet(...at))
    if (next) [line.x, line.z] = next
    line.bend += (bendOf(fight, line.winding) - line.bend) * min(1, 7 * dt)
    if (line.winding && (wound -= dt) <= 0) {
      wound = .42
      sound('reel', s, fight.running ? .3 : .7)
    }
    if (moved > 0 && (!next || far - moved < 2)) {
      ring('rise', .5 + fish[line.id].long)
      sound('slip', line)
      line.winding = false
      turn('lifting', { bend: .5 })
    }
  }

  // Friends send what their rod is doing, and it sounds the same from here.
  function listen() {
    let any = false
    for (const p of friends()) {
      const was = heard.get(p.slot) ?? 'ready', now = p.food === rodId && p.line || 'ready'
      if (now !== 'ready' && now !== 'waiting') any = true
      if (now === was) continue
      heard.set(p.slot, now)
      any = true
      const at = { x: p.floatX, z: p.floatZ }, y = lineOut(now) && player.waterAt(at.x, at.z)?.level
      const wave = (kind, size) => y !== false && y !== undefined && splash({ kind, size, ...at, y })
      if (now === 'flying') sound('cast', p)
      if (now === 'waiting' && was === 'flying' || now === 'bite') wave('plip', 1)
      if (now === 'waiting' && was === 'flying') sound('plip', at)
      if (now === 'playing') wave('dip', 1)
      if (now === 'playing' || now === 'back') sound('reel', p, .4)
      if (now === 'lifting') {
        wave('rise', .5 + fish[p.fish].long)
        sound('slip', at)
      }
    }
    return any
  }

  function step(dt) {
    const others = listen()
    if (line.stage === 'ready') {
      // The rod is pulled out where there is something to cast into.
      if ((look -= dt) < 0) {
        look = .25
        const out = s.food === rodId && !busy() && !!spot(0)
        if (out !== line.out) {
          stir = 1.2
          line.out = out
          if (out) turned('ready')
        }
      }
      stir -= dt
      return others || stir > 0
    }
    const before = line.age
    line.age += dt
    if (s.food !== rodId || busy() || s.fling < Infinity) {
      leave()
      return true
    }
    if (lineOut(line.stage) && hypot(line.x - s.x, line.z - s.z) > longest && line.stage !== 'back') bringBack()
    const { stage, age } = line, over = age >= lasts[stage]
    if (stage === 'swing') {
      held += dt
      line.force = swing(held)
    } else if (stage === 'flying') {
      if (over) {
        ring('plip', 1.2)
        sound('plip', line)
        wait()
      }
    } else if (stage === 'waiting') {
      if (!disturbed()) clock += dt
      // Nobody should wait all day for a cast that brings nothing.
      if (plan.wait === Infinity && clock >= patience && clock - dt < patience) turned('quiet')
      if (clock >= plan.wait) {
        // It swims off to one side, away from the bank.
        const dx = line.x - s.x, dz = line.z - s.z, far = hypot(dx, dz) || 1, side = random() < .5 ? -1 : 1
        from = { x: line.x, z: line.z }
        heading = { x: (.45 * dx - side * .9 * dz) / far, z: (.45 * dz + side * .9 * dx) / far }
        ring('plip')
        sound('plip', line, .8)
        turn('bite', { id: plan.id })
      } else if (clock >= plan.touches[touch]) {
        touch++
        ring('plip', .7)
        sound('plip', line, .15)
        turn('nibble')
      }
    } else if (stage === 'nibble') {
      clock += dt
      if (over) turn('waiting')
    } else if (stage === 'bite') {
      const { along } = floatPose('bite', age, line.id), x = from.x + heading.x * along, z = from.z + heading.z * along
      if (wet(x, z)) Object.assign(line, { x, z })
      if (before < .8 && age >= .8) ring('plip', 1.1)
      // Gone, and the bait is still there.
      if (age >= fish[line.id].bite) wait(missed + 1)
    } else if (stage === 'playing') play(dt)
    else if (stage === 'lifting') {
      line.bend = max(0, line.bend - dt * .6)
      if (over) {
        landed++
        turn('caught', { bend: 0 })
      }
    } else if (stage === 'back' && over) turn('ready', { bend: 0 })
    // While nothing happens the float moves so slowly that the usual few
    // pictures a second are enough.
    return others || !(line.stage === 'waiting' && age > 1.2 || line.stage === 'caught' && age > 4)
  }
  return {
    line, press, release, rest, step, action, letGo, keep,
    // A finger on the screen acts at once, instead of waiting to see if it moves.
    get urgent() { return s.food === rodId && (line.stage === 'bite' || line.stage === 'playing') },
    status: () => ({
      stage: line.stage, fish: line.id, casts, landed, lost, force: line.force, bend: +line.bend.toFixed(2),
      ...(lineOut(line.stage) && { float: [+line.x.toFixed(1), +line.z.toFixed(1)] }),
      ...(line.stage === 'playing' && { running: fight.running, strain: +fight.strain.toFixed(2) }),
    }),
  }
}
