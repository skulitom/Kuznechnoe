import { between, carAt, carBlocks, carOutline, handsOn, ladder, lid, logHome, logLength, places, reach, readHeavy, sameGrip, writeHeavy } from './heavyPlan.js'
import { pushLoads } from './loads.js'

const { sin, cos, hypot, abs, max, min, PI } = Math
const near = (p, x, z, r) => hypot(p.x - x, p.z - z) < r

// Who has hold of what is part of everybody's pose. The host works out from it
// where the car and the log end up, and tells the others.
export function heavyPlay({ s, player, friends = () => [], slot = () => 0, guest = () => false, empty = () => {}, sound = () => {}, fires = () => [], feed = () => {}, reduced = false, loads: street }) {
  const state = s.heavy = { log: { ...logHome, fire: 0 }, lift: [0, 0], car: 0, sway: 0, stone: 0, crew: 0 }
  const loads = pushLoads({ s, player, friends, guest, sound, reduced, ...street })
  let beat = 0, carried = false, was = 0, told = 0, outline, landing
  s.hold = null

  const busy = () => s.mode !== 'walk' || s.swimming || s.seat || s.jump || s.onShoulders || s.hang || s.binoculars || player.climbing
  const number = p => p === s ? slot() : p.slot
  // A grip can be taken on several screens before the first pose arrives.
  // Count only the lowest slot at each one, even before the others let go.
  function crew(kind) {
    const all = friends().filter(p => p.hold === kind)
    if (s.hold === kind) all.push(s)
    if (all.length < 2) return all
    all.sort((p, q) => number(p) - number(q))
    const first = all[0], other = all.find(p => !sameGrip(kind, first.told ?? first, p.told ?? p))
    return other ? [first, other] : [first]
  }
  // The nearest of the two places that nobody has taken.
  function place(kind, r) {
    const mates = friends().filter(p => p.hold === kind)
    return places(kind, state).filter(p => near(p, s.x, s.z, r) && !mates.some(m => sameGrip(kind, p, m.told ?? m)))
      .sort((p, q) => hypot(p.x - s.x, p.z - s.z) - hypot(q.x - s.x, q.z - s.z))[0]
  }
  const ahead = (p, least) => {
    const dx = p.x - s.x, dz = p.z - s.z, d = hypot(dx, dz)
    return d < .4 || (-dx * sin(s.yaw) - dz * cos(s.yaw)) / d > least
  }
  function target() {
    if (busy()) return
    if (s.hold) return { act: s.hold === 'log' && crew('log').length > 1 && fireBy() ? 'feed' : 'release' }
    if (near(ladder.top, s.x, s.z, 1.9) && player.onRoof) return { act: s.ladderDown ? 'raise' : 'lower', at: ladder.top, y: .1 }
    if (player.onRoof) return
    if (s.ladderDown && near(ladder.foot, s.x, s.z, 1.5) && ahead(ladder, .3)) return { act: 'climb', at: ladder, y: 1.4 }
    if (near(lid, s.x, s.z, 1.7) && ahead(lid, .5) && place('stone', 2)) return { act: 'stone', at: lid, y: .1 }
    if (state.car < 1 && near(carAt(state.car), s.x, s.z, 3.8) && place('car', 1.25) && ahead(carAt(state.car), .5)) return { act: 'car', at: carAt(state.car), y: .8 }
    if (!state.log.fire && near(state.log, s.x, s.z, 2.4)) {
      const spot = place('log', 1.35)
      if (spot && ahead(state.log, .1)) return { act: 'log', at: { x: (spot.x + state.log.x) / 2, z: (spot.z + state.log.z) / 2 }, y: .15 }
    }
    return loads.target()
  }
  // Any part of the log will do, so it can also come head first.
  function fireBy() {
    const { x, z, a } = state.log
    return fires().find(f => {
      const along = Math.max(-logLength / 2, Math.min(logLength / 2, (f.x - x) * cos(a) + (f.z - z) * sin(a)))
      return near(f, x + along * cos(a), z + along * sin(a), 1.9)
    })
  }
  function release() {
    if (!s.hold) return
    // Let the shared drop below speak for a log carried by two.
    if (s.hold === 'log' && !carried) sound('logDrop', s, .35)
    else if (s.hold === 'car' || s.hold === 'stone' && was < 2) sound('grasp', s, .35)
    s.hold = null
  }
  function use(job = target()) {
    if (!job) return
    const { act } = job
    if (act === 'push') return !busy() && loads.use(job)
    if (act === 'release' || act === 'feed') release()
    else if (act === 'lower' || act === 'raise') s.ladderDown = act === 'lower'
    else if (act === 'climb') player.scale({ ...ladder.foot, dx: ladder.top.x - ladder.foot.x, dz: ladder.top.z - ladder.foot.z, yaw: ladder.yaw })
    else {
      const spot = place(act, 2)
      if (!spot) return
      empty()
      player.stepTo(spot)
      s.hold = act
      sound('grasp', s)
    }
    return act
  }
  // Movement keys while something is held: together the log can be carried,
  // slowly. Otherwise a step lets go.
  function steer(right, back) {
    const effort = hypot(right, back)
    if (!s.hold || effort < .1) return [right, back]
    if (s.hold === 'log' && crew('log').length > 1) {
      // Apply the carrying pace to one step, even on a diagonal.
      const pace = .62 / max(1, effort)
      return [right * pace, back * pace]
    }
    // Leaning on a car, forward is pushing.
    if (s.hold === 'car' && back < 0 && abs(right) < .5) return [0, 0]
    release()
    return [right, back]
  }
  // A delayed pull can cover more than a metre. Check the whole step,
  // including any narrow fence or ditch before the landing.
  function clearStep(dx, dz) {
    const y = player.surface(s.x, s.z), steps = Math.ceil(hypot(dx, dz) / .1)
    for (let i = 1; i <= steps; i++) {
      const x = s.x + dx * i / steps, z = s.z + dz * i / steps, ground = player.surface(x, z)
      if (abs(ground - y) > .4 || player.blockedAt(x, z, y + .4)) return false
      const lake = player.waterAt?.(x, z)
      if (s.season !== 3 && lake?.depth >= .9 && ground <= lake.level + .04) return false
    }
    return true
  }
  // Slot zero always keeps its grip. Leave the other three different
  // places to step back to, away from the neighbouring grip.
  function stepBack() {
    const [left, right] = places(s.hold, state)
    const at = sameGrip(s.hold, left, s) ? left : right
    release()
    const me = slot(), back = me === 3 ? 1.44 : .72, side = me === 2 ? (at === left ? -.72 : .72) : 0
    const dx = back * sin(at.yaw) + side * cos(at.yaw), dz = back * cos(at.yaw) - side * sin(at.yaw)
    const x = s.x + dx, z = s.z + dz
    if (friends().some(p => near(p.told ?? p, x, z, .6))) return
    if (clearStep(dx, dz)) player.stepTo({ x, z })
  }
  // Nobody can walk away with one end only.
  function tether() {
    if (s.hold !== 'log') return
    const other = crew('log').find(p => p !== s), mate = other?.told ?? other
    if (!mate) return
    const dx = s.x - mate.x, dz = s.z - mate.z, d = hypot(dx, dz)
    if (d > reach + 1.6) return release()
    const fit = max(reach - .3, min(reach + .12, d))
    if (d < .2 || abs(fit - d) < .001) return
    const x = mate.x + dx / d * fit, z = mate.z + dz / d * fit
    if (clearStep(x - s.x, z - s.z)) {
      s.x = x
      s.z = z
    }
  }

  function step(dt) {
    if (s.hold && busy()) release()
    if (s.hold && !crew(s.hold).includes(s)) stepBack()
    tether()
    const before = JSON.stringify([state.lift, state.car, state.sway, state.stone, state.log, s.ladder]), ease = k => reduced ? 1 : 1 - Math.exp(-dt * k)
    beat += dt
    // The ladder unrolls or is pulled up.
    const down = s.ladderDown ? 1 : 0, l = s.ladder ?? 0
    s.ladder = reduced ? down : l + max(-dt / 1.1, min(dt / .8, down - l))
    // One pair of hands only makes the stone rock.
    const stone = crew('stone').length, open = stone > 1 ? 1 : stone ? .06 + .03 * sin(beat * 7) : 0
    if (stone > 1 && was < 2) sound('stoneSlide', lid)
    if (stone < 2 && was > 1) sound('stoneDrop', lid)
    was = stone
    state.stone += (open - state.stone) * ease(stone > 1 ? 2.6 : 7)
    if (abs(open - state.stone) < .001) state.stone = open

    const pushing = state.crew = state.car < 1 ? crew('car').length : 0, from = state.car
    const heave = max(0, sin(beat * 3.4))
    state.sway += ((pushing ? (pushing > 1 ? .11 : .035) * sin(beat * 3.4) : 0) - state.sway) * ease(9)
    if (abs(state.sway) < .0005) state.sway = 0
    if (!guest()) {
      if (state.car >= 1) state.car = min(2, state.car + dt / 2.6)
      else if (pushing > 1) state.car = min(1, state.car + dt * heave / 2.1)
      else state.car = max(0, state.car - dt * .16)
      told = state.car
    } else state.car = abs(told - state.car) < .003 ? told : state.car + (told - state.car) * ease(12)
    if (pushing && heave > .97 && beat - (state.squelch ?? -9) > 1) {
      state.squelch = beat
      sound('squelch', carAt(state.car))
    }
    if (from < 1 && state.car >= 1) sound('splash', carAt(1))
    if (s.hold === 'car' && state.car >= 1) s.hold = null
    else if (from !== state.car && (s.hold === 'car' || carBlocks(state.car, s.x, s.z) && !busy())) {
      // Walk along behind it, or be pushed along in front of it.
      const a = carAt(from), b = carAt(state.car)
      s.x += b.x - a.x
      s.z += b.z - a.z
    }

    const { log } = state, bearers = log.fire ? [] : crew('log')
    // A stationary log is sent just once. Its last position may have
    // arrived before the pose that lets go of it.
    if (landing && bearers.length < 2) {
      Object.assign(log, landing)
      landing = null
    }
    if (bearers.length === 2) {
      if (landing && !guest()) landing = null
      // Keep each end with whoever took it.
      const [p, q] = bearers, along = (q.x - p.x) * cos(log.a) + (q.z - p.z) * sin(log.a)
      Object.assign(log, along < 0 ? between(q, p) : between(p, q))
      carried = true
    } else if (carried) {
      carried = false
      sound('logDrop', log)
      const fire = !guest() && !log.fire && fireBy()
      if (fire) {
        Object.assign(log, { x: fire.x, z: fire.z, fire: fire.id })
        feed(fire)
      }
    }
    for (const i of [0, 1]) {
      const end = i ? 1 : -1, held = bearers.length === 2 ? .72 : bearers.some(p => ((p.x - log.x) * cos(log.a) + (p.z - log.z) * sin(log.a)) * end > 0) ? .16 + .02 * sin(beat * 6) : 0
      state.lift[i] += (held - state.lift[i]) * ease(held ? 6 : 11)
      if (abs(held - state.lift[i]) < .002) state.lift[i] = held
    }
    if (log.fire && s.hold === 'log') s.hold = null
    // Burnt down. There is always another one where that came from.
    if (log.fire && !guest() && !fires().some(f => f.id === log.fire && f.wood > 1.5)) Object.assign(log, logHome, { fire: 0 })
    return loads.step(dt) || before !== JSON.stringify([state.lift, state.car, state.sway, state.stone, state.log, s.ladder])
  }

  return {
    target, use, steer, step, release, state, loads,
    blocks: (x, z) => carBlocks(state.car, x, z),
    outline(x, z) {
      if (outline?.go !== state.car) outline = { go: state.car, ...carOutline(state.car) }
      return x > outline.west && x < outline.east && z > outline.north && z < outline.south ? outline : undefined
    },
    // Where things can lie on the bonnet or the roof of the car, and on the log.
    boxes() {
      const at = (id, { x, z, a }, from, to, u, v) => {
        const low = player.snowGround(x, z)
        return [id, { x, y: low + from, z, a: PI / 2 - a, top: low + to, u, v, low }]
      }
      return [at('car', carAt(state.car), .5, 1.5, 2.1, .85), at('log', state.log, .1, .34, logLength / 2, .15), ...loads.boxes]
    },
    hands: p => p.hold ? handsOn(p.hold, state, p).map(({ x, z, up }) => ({ x, y: player.snowGround(x, z) + up, z })) : null,
    row: () => writeHeavy(state),
    // The host says where things are. What is in people's hands stays there.
    match(text) {
      const next = readHeavy(text)
      if (!next) return false
      if (next.log.fire || crew('log').length < 2) {
        Object.assign(state.log, next.log)
        landing = null
        if (next.log.fire && s.hold === 'log') s.hold = null
      } else landing = next.log
      // The car goes there smoothly, or is there at once for whoever has just come.
      told = next.car
      if (abs(told - state.car) > .3) state.car = told
      return true
    },
    // As on the first morning. The ladder is each player's own.
    fresh() {
      loads.fresh()
      Object.assign(state.log, logHome, { fire: 0 })
      state.car = told = 0
      landing = null
      s.hold = null
      s.ladderDown = carried = false
    },
  }
}
