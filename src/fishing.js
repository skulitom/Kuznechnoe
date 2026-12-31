import { raining } from './conditions.js'
import { choices } from './offers.js'
import { forgetDeparted, walkerId } from './partyPlayers.js'
import {
  bendOf, castAt, fish, fishIds, floatPose, haul, hooked, isFish, lasts, lineOut, longest, nextBite, openWater, rodId, snaps, swing,
} from './fishPlan.js'
import { deepest, flaps, iceHoles, iceLasts, iceLeash, jigging, lineDown, nearHole, quiet, taken } from './icePlan.js'

// Fishing from the bank with the rod in hand. One button does it all: hold and
// let go to cast, press when the float goes under, then hold to wind in.
// In winter the line goes down through a hole in the ice at the first press,
// and the end of the rod nods instead of a float.
// `s.line` is what the rod is doing, and friends are sent the same.
const { hypot, min, max, sin, cos, PI } = Math
const patience = 45

export function fishPlay({ s, player, bag, friends = () => [], hold = () => {}, stow = () => false, sound = () => {}, splash = () => {}, turned = () => {}, random = Math.random }) {
  const line = s.line = { stage: 'ready', age: 0, x: 0, z: 0, level: 0, id: null, bend: 0, force: 0, out: false, winding: false, ice: s.season === 3 }
  let held = 0, look = 0, stir = 0, clock = 0, plan, touch = 0, missed = 0, from, heading, fight, wound = 0, swim = 0, deep = 0
  let casts = 0, landed = 0, lost = 0, pending, retry = 0
  const heard = new Map()

  const busy = () => s.mode !== 'walk' || s.swimming || player.climbing || !!s.hang || !!s.onShoulders || !!s.wave || !!s.binoculars
  const putAway = () => s.food !== rodId || busy() || s.fling < Infinity
  const indicator = () => bag?.craftGrade?.('bite') ?? 0
  function cue() {
    if (line.stage !== 'bite' && line.stage !== 'playing') return null
    if (s.food !== rodId || busy() || s.fling < Infinity || line.ice !== (s.season === 3)) return null
    if (line.stage === 'bite') return indicator() ? 'strike' : null
    // haul adds strain only while winding against a run. A resting fish
    // lets the line relax even with the reel turning.
    return indicator() === 2 ? fight.running ? 'ease' : 'reel' : null
  }
  const tension = () => line.stage === 'playing' && indicator() === 2 ? Math.ceil(3 * fight.strain / snaps) : 0
  const ground = () => player.surface(s.x, s.z)
  const world = {
    // No fishing through a deck or a bridge.
    waterAt(x, z) {
      const water = player.waterAt(x, z)
      return water && player.surface(x, z) <= water.level ? water : null
    },
    wallAt: (x, y, z) => player.wallAt?.(x, y, z),
  }
  // Everybody has a hole to themselves.
  const free = h => {
    const water = player.waterAt(h.x, h.z)
    return water?.depth > .5 && Math.abs(ground() - water.level) < .8 && !taken(h, friends())
  }
  const spot = force => line.ice ? nearHole(s, free) : castAt({ x: s.x, z: s.z, yaw: s.yaw, y: ground() }, force, world)
  const wet = (x, z) => player.waterAt(x, z)?.depth > .05
  function turn(stage, more) {
    if (stage === 'ready') stir = 1.2
    // A fish moves the float about, and friends have to be told.
    Object.assign(line, { stage, age: 0, drifting: stage === 'bite' || stage === 'playing' }, more)
    turned(stage, line.id)
  }
  // Nothing spreads on the water where there is ice.
  const ring = (kind, size = 1) => line.ice || splash({ kind, size, x: line.x, y: line.level, z: line.z })

  function wait(again = 0) {
    const { x, z } = line
    clock = touch = 0
    missed = again
    plan = nextBite(random, {
      open: openWater(world.waterAt, x, z), far: line.ice ? 8 : hypot(x - s.x, z - s.z), again,
      dim: s.timeOfDay === 'morning' || s.timeOfDay === 'evening', wet: raining(s.weather),
    })
    // What will bite is known already, so that its picture can be made in time.
    turn('waiting', { id: null, bend: 0, next: plan.id })
  }
  function bringBack() {
    line.winding = false
    if (line.ice) sound('slush', line, .5)
    else if (wet(line.x, line.z)) {
      ring('plip')
      sound('plip', line, .6)
    }
    sound('reel', s, line.ice ? .3 : .5)
    turn('back', { id: null, bend: .12 })
  }
  // Nothing bites here. Somewhere else in reach one shows itself, or stirs under another hole.
  function elsewhere() {
    if (line.ice) {
      const other = iceHoles.filter(h => hypot(h.x - line.x, h.z - line.z) > .5 && hypot(h.x - s.x, h.z - s.z) < 14 && free(h)).sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z))[0]
      if (other) sound('slip', other, .5)
      return
    }
    const begin = random() * 2 * PI
    for (let i = 0; i < 24; i++) {
      const way = begin + i * 2.4, far = longest * (.45 + .4 * (i % 3) / 2), x = s.x + far * sin(way), z = s.z + far * cos(way), water = world.waterAt(x, z)
      if (!(water?.depth > .5) || hypot(x - line.x, z - line.z) < 7) continue
      splash({ kind: 'rise', size: .9, x, y: water.level, z })
      sound('slip', { x, z })
      return
    }
  }
  // A swimmer close by keeps the fish away.
  const disturbed = () => friends().some(p => p.swimming && hypot(p.x - line.x, p.z - line.z) < 12)

  // Says what stopped it, so that the hand can show it.
  function press() {
    if (s.food !== rodId || s.fling < Infinity) return
    if (line.stage === 'caught') return keep()
    if (busy() || line.ice !== (s.season === 3)) return
    if (pending) return 'full'
    if (line.stage === 'ready') {
      const hole = spot(0)
      if (!hole) return line.ice ? 'ice' : 'dry'
      if (line.ice) {
        casts++
        sound('slush', hole)
        turn('flying', { x: hole.x, z: hole.z, level: player.waterAt(hole.x, hole.z).level, force: 0, bend: 0, id: null })
        return 'lowered'
      }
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
      deep = lineDown(random)
      ring('dip')
      sound('strike', s, line.ice ? .5 : 1)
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
    if (line.ice) return nearHole(s, free)
    const dx = -sin(s.yaw), dz = -cos(s.yaw)
    for (let far = .8; far <= 4; far += .4) {
      const x = s.x + dx * far, z = s.z + dz * far, water = player.waterAt(x, z)
      if (water?.depth > .05 && ground() - water.level < 5) return { x, z, level: water.level }
    }
  }
  // Only suggest a pocket rod at the water's edge. Use a few cheap water
  // probes before tracing a cast past walls and decks. On ice, remember the
  // particular hole, since a friend can take it between frames.
  function castingSpot() {
    if (pending || line.stage !== 'ready' || line.ice !== (s.season === 3) || busy() || s.jump || s.ride ||
        s.seat?.lying || s.seat?.snow || s.seat?.tub || s.seat?.woken || s.seat?.fallen ||
        s.hold || s.fling < Infinity || s.food === rodId || isFish(s.food) || s.pitch < -.08) return
    if (line.ice) {
      const hole = spot(0)
      if (hole) return { kind: 'cast', what: 'ice', intent: 'lower', subject: hole }
      return
    }
    if (s.pitch > 1.15) return
    const dx = -sin(s.yaw), dz = -cos(s.yaw)
    for (let d = 1; d <= 6; d++) {
      if (!wet(s.x + d * dx, s.z + d * dz)) continue
      const at = spot(0)
      if (at?.far <= 8) return { kind: 'cast', what: 'water', intent: 'cast' }
      break
    }
  }
  // A kept fish needs water within arm's reach. It is only an alternative
  // to a cast, never something a tap can spend from an unrelated pocket.
  const inBag = id => bag.portions(id) > 0 && !bag.lent?.has(id)
  function castTarget() {
    const cast = castingSpot()
    if (!cast) return
    const packed = fishIds.filter(inBag)
    if (!packed.length || !cast.subject && !near()) return cast
    return choices([cast, ...packed.map(what => ({
      kind: 'fish', what, intent: 'return-' + what, subject: cast.subject, pocket: true,
    }))])
  }
  // A fish in the hand that can be let go here.
  const onRod = () => line.stage === 'caught' && s.food === rodId
  const away = () => hypot(line.x - s.x, line.z - s.z) > (line.ice ? iceLeash : longest)
  function action() {
    if (busy() || s.fling < Infinity || line.ice !== (s.season === 3)) return
    if (onRod()) {
      if (line.ice && away()) return
      return line.id
    }
    return isFish(s.food) && s.foodLeft && near() ? s.food : undefined
  }
  function fishOffer(off, hasRoom) {
    const what = action()
    if (!what) return
    const caught = onRod()
    const release = { kind: 'fish', what, off, intent: caught ? 'release' : 'held', subject: what }
    if (!caught || !hasRoom(what)) return release
    return choices([release, { ...release, intent: 'keep' }])
  }
  function letGo(packed) {
    const id = packed ?? action()
    if (!id || packed && (!isFish(id) || !inBag(id) || !castingSpot())) return
    const caught = onRod()
    const to = caught && line.ice ? line : near()
    if (!caught && (!to || !bag.eatFood(id))) return
    if (to) {
      if (!line.ice) splash({ kind: 'rise', size: .5 + fish[id].long, x: to.x, y: to.level, z: to.z })
      sound('slip', to, line.ice ? .6 : 1)
    }
    if (caught) turn('ready', { id: null, bend: 0 })
    else if (!packed) hold(bag.portions(id) ? id : null)
    return id
  }

  // The rod is put away, or its owner has gone off somewhere.
  function leave() {
    line.winding = false
    // A full bag must not lose the catch, tie up both hands or leave
    // a line in the water for friends. No new cast until it is settled.
    if (line.stage === 'caught' && !stow(line.id)) {
      pending = { id: line.id, ice: line.ice }
      retry = .5
      line.out = false
    }
    turn('ready', { id: null, bend: 0, force: 0 })
  }
  function settle(dt) {
    // Returning to the rod restores the choice to keep or release.
    // On ice the fish needs its original hole, which a friend may now use.
    if (!putAway() && pending.ice === line.ice && (!line.ice || !away() && free(line))) {
      const { id } = pending
      pending = null
      turn('caught', { id })
      return true
    }
    if ((retry -= dt) > 0) return false
    retry = .5
    if (!stow(pending.id)) return false
    pending = null
    sound('rustle', s)
    return true
  }
  // Up through the hole: there is only the depth to bring in.
  function pull(dt) {
    const was = fight.running, moved = haul(fight, dt, line.winding, random)
    if (fight.running && !was) sound('run', s, .5)
    if (fight.strain >= snaps) {
      lost++
      sound('slip', line, .5)
      return bringBack()
    }
    deep = min(deepest, deep - moved)
    line.bend += (bendOf(fight, line.winding) - line.bend) * min(1, 7 * dt)
    if (line.winding && (wound -= dt) <= 0) {
      wound = .42
      sound('reel', s, fight.running ? .2 : .45)
    }
    if (moved > 0 && deep <= 0) {
      sound('slush', line)
      sound('slip', line, .6)
      line.winding = false
      turn('lifting', { bend: .5 })
    }
  }
  function play(dt) {
    if (line.ice) return pull(dt)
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
    const others = friends()
    forgetDeparted(heard, others)
    for (const p of others) {
      const id = walkerId(p), was = heard.get(id) ?? 'ready', now = p.food === rodId && p.line || 'ready'
      if (now !== 'ready' && now !== 'waiting') any = true
      if (now === was) continue
      if (now === 'ready') heard.delete(id)
      else heard.set(id, now)
      any = true
      const at = { x: p.floatX, z: p.floatZ }, ice = s.season === 3, y = !ice && lineOut(now) && player.waterAt(at.x, at.z)?.level
      // The bite comes from the float or ice hole, the strike and reel from the rod.
      if (now === 'bite') sound('bite', at, ice ? .3 : .8)
      if (now === 'playing') sound('strike', p, ice ? .5 : 1)
      if (ice) {
        if (now === 'flying' || now === 'lifting' || now === 'back') sound('slush', at, now === 'back' ? .5 : 1)
        if (now === 'playing') sound('reel', p, .3)
        if (now === 'caught') sound('flap', at)
        continue
      }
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
    if (line.ice !== (s.season === 3)) {
      if (line.stage !== 'ready') leave()
      line.ice = !line.ice
      line.out = false
      return true
    }
    if (pending) return settle(dt) || others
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
    // Give the angler one more second. Stretch only the true bite so the
    // float and winter rod keep signalling until the strike window closes.
    if (line.stage === 'bite' && indicator()) {
      const span = fish[line.id].bite
      line.age += dt * span / (span + 1)
      if (span - line.age < 1e-9) line.age = span
    } else line.age += dt
    if (putAway()) {
      leave()
      return true
    }
    const gone = away()
    if (lineOut(line.stage) && gone && line.stage !== 'back') bringBack()
    // What lies on the snow is not left behind.
    if (line.stage === 'caught' && line.ice && gone) {
      leave()
      if (!pending) sound('rustle', s)
      return true
    }
    const { stage, age } = line, over = age >= (line.ice ? iceLasts : lasts)[stage]
    if (stage === 'swing') {
      held += dt
      line.force = swing(held)
    } else if (stage === 'flying') {
      if (over) {
        ring('plip', 1.2)
        if (!line.ice) sound('plip', line)
        wait()
      }
    } else if (stage === 'waiting') {
      if (!disturbed()) clock += dt
      // Nobody should wait all day for a cast that brings nothing.
      if (plan.wait === Infinity && clock >= patience && clock - dt < patience) elsewhere()
      if (clock >= plan.wait) {
        // It swims off to one side, away from the bank.
        const dx = line.x - s.x, dz = line.z - s.z, far = hypot(dx, dz) || 1, side = random() < .5 ? -1 : 1
        from = { x: line.x, z: line.z }
        heading = { x: (.45 * dx - side * .9 * dz) / far, z: (.45 * dz + side * .9 * dx) / far }
        ring('plip')
        sound('bite', line, line.ice ? .3 : .8)
        turn('bite', { id: plan.id })
      } else if (clock >= plan.touches[touch]) {
        touch++
        ring('plip', .7)
        if (!line.ice) sound('plip', line, .15)
        turn('nibble')
      }
    } else if (stage === 'nibble') {
      clock += dt
      if (over) turn('waiting')
    } else if (stage === 'bite') {
      const { along } = floatPose('bite', age, line.id), x = from.x + heading.x * along, z = from.z + heading.z * along
      if (!line.ice && wet(x, z)) Object.assign(line, { x, z })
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
    } else if (stage === 'caught' && line.ice) {
      for (const [at, loud] of flaps) if (before < at && age >= at) sound('flap', line, loud)
    } else if (stage === 'back' && over) turn('ready', { bend: 0 })
    // While nothing happens the float moves so slowly that the usual few
    // pictures a second are enough.
    if (line.ice && line.stage === 'waiting' && jigging(age)) return true
    return others || !(line.stage === 'waiting' && age > 1.2 || line.stage === 'caught' && age > (line.ice ? quiet : 4))
  }
  return {
    line, press, release, rest, step, action, letGo, keep, castTarget, fishOffer,
    get cue() { return cue() },
    get tension() { return tension() },
    // A finger on the screen acts at once, instead of waiting to see if it moves.
    get urgent() { return s.food === rodId && (line.stage === 'bite' || line.stage === 'playing') },
    status() {
      const signal = cue()
      return {
        stage: line.stage, fish: line.id, casts, landed, lost, force: line.force, bend: +line.bend.toFixed(2),
        ...(lineOut(line.stage) && { float: [+line.x.toFixed(1), +line.z.toFixed(1)] }),
        ...(line.ice && { ice: true }),
        ...(signal && { cue: signal, tension: tension() }),
        ...(line.stage === 'playing' && { running: fight.running, strain: +fight.strain.toFixed(2) }),
      }
    },
  }
}
