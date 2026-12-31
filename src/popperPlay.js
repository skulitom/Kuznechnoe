import { swallow } from './foodPlan.js'
import { walkerId } from './partyPlayers.js'
import { before } from './toyPlan.js'
import { aimOf, burst, fallsTo, flakeAt, highest, popperId, smokeLasts, timeTo } from './popperPlan.js'
import { eyeHeight } from './walk.js'

// Party poppers. Friends only say that they are pulling the string, which they
// do anyway, and every screen makes its own confetti from that.
const { hypot, min, max, floor, round } = Math
const mostOn = 14, apart = .16
// Milliseconds of looking about in one step of the game.
const effort = 2

export function popperPlay({ s, player, rooms, friends = () => [], cling = () => {}, sound = () => {}, heard = () => {}, random = Math.random, clock = () => performance.now() }) {
  const fresh = [], puffs = [], due = [], falling = [], pulling = new Map(), at = {}
  let now = 0, until = 0, popped = 0, dusted = 0, mine = null
  const room = (x, y, z) => player.room?.(x, y, z)
  const ownEyes = () => ({ x: s.x, y: player.surface(s.x, s.z) + s.jump + eyeHeight(s), z: s.z, yaw: s.yaw, pitch: s.pitch })
  const theirEyes = p => ({ x: p.x, y: p.y + (p.seatYaw != null ? 1.2 : 1.7) - (p.crouch || 0), z: p.z, yaw: p.yaw, pitch: p.pitch })

  // The walls and furniture as they are drawn, where that is known.
  function surroundings(eyes) {
    if (hypot(eyes.x - s.x, eyes.z - s.z) > 36) return
    const inside = room(eyes.x, eyes.y - .3, eyes.z)
    return inside ? rooms?.columns?.(inside.floor - .5, min(inside.ceiling + .1, eyes.y + 2.4)) : rooms?.columns?.(eyes.y - 6, eyes.y + 3.4)
  }
  // While the string is being pulled there is time to look where it points.
  function lookAhead(space, eyes) {
    if (!space) return
    const aim = aimOf(eyes), flat = hypot(aim.x, aim.z) || 1, enough = clock() + effort
    for (let d = 0; d < 3.8 * flat + .7; d += .5) for (const a of [0, .24, -.24, .5, -.5]) {
      space.gather(eyes.x + d * (aim.x - a * aim.z) / flat, eyes.z + d * (aim.z + a * aim.x) / flat)
      if (clock() > enough) return
    }
  }

  // Find out where the pieces of one burst hit a wall. They fly almost straight until
  // the air has stopped them, and those that go the same way share one look.
  function stops(from, inside, space) {
    const looks = new Map(), walls = new Map()
    const wall = (x, y, z) => {
      const key = floor(x * 5) + ' ' + floor(y * 2.5) + ' ' + floor(z * 5)
      if (!walls.has(key)) walls.set(key, inside ? !room(x, y, z) && !!player.snowBlocked(x, y, z) : !!player.wallAt(x, y, z))
      return walls.get(key)
    }
    return p => {
      p.top = inside ? max(p.y, inside.ceiling - .04) : Infinity
      const fast = hypot(p.vx, p.vz)
      if (fast < .2) return
      if (space) {
        flakeAt(p, .6, at)
        const dx = at.x - p.x, dy = at.y - p.y, dz = at.z - p.z, far = hypot(dx, dy, dz), key = round(12 * dx / far) + ' ' + round(12 * dy / far) + ' ' + round(12 * dz / far)
        if (!looks.has(key)) looks.set(key, space.along(p.x, p.y, p.z, dx / far, dy / far, dz / far, 4.2) ?? Infinity)
        const t = timeTo(max(.01, looks.get(key) * hypot(dx, dz) / far - .05) / fast)
        if (t < 4) p.halt = t
        return
      }
      // One look for every step of a hand's length, so that no wall is too thin.
      for (let far = apart, clear = 0; ; far += apart) {
        const t = timeTo(far / fast)
        if (!(t < 2.5)) return
        flakeAt(p, t, at)
        if (wall(at.x, at.y, at.z)) return void (p.halt = .9 * clear)
        clear = t
      }
    }
  }
  function ground({ from, inside, space }, x, y, z, halted) {
    const drawn = space?.down(x, y, z), lake = !inside && player.waterAt?.(x, z)
    if (lake) return max(lake.level, drawn ?? -Infinity)
    // Stopped by the wall itself, it slides down on this side.
    return drawn ?? (inside && (room(x, from.y, z)?.floor ?? (halted ? inside.floor : undefined))) ?? player.surface(x, z)
  }
  // Where and when a piece comes to rest. It is in the air for a while, so there is
  // no need to know at once.
  function settle({ p, pop }) {
    const high = highest(p) + .03, halted = p.halt < Infinity
    let level = pop.floor
    for (let i = 0; i < 2; i++) {
      flakeAt(p, fallsTo(p, level), at)
      level = ground(pop, at.x, high, at.z, halted)
    }
    p.land = level + .004 + .005 * random()
    p.lands = max(.02, fallsTo(p, p.land))
    until = max(until, pop.born + p.lands + .2)
  }

  function fire(eyes, who, space) {
    const aim = aimOf(eyes), from = before(eyes, .1, .12, .5), dx = from.x - eyes.x, dy = from.y - eyes.y, dz = from.z - eyes.z, far = hypot(dx, dy, dz)
    if (space ? space.along(eyes.x, eyes.y, eyes.z, dx / far, dy / far, dz / far, far) !== undefined : player.wallAt?.(from.x, from.y, from.z)) Object.assign(from, { x: eyes.x, z: eyes.z })
    const inside = room(from.x, from.y - .3, from.z), out = burst(from, aim, random, { indoors: !!inside }), stop = stops(from, inside, space)
    popped++
    const pop = { ...from, from, aim, inside, space, born: now, floor: inside?.floor ?? player.surface(from.x, from.z), ...out }
    for (const p of [...out.flakes, ...out.streamers.flatMap(r => r.links)]) {
      stop(p)
      p.land = pop.floor - 4
      falling.push({ p, pop, down: now + fallsTo(p, pop.floor) })
    }
    // Those that come down first are looked at first.
    falling.sort((a, b) => b.down - a.down)
    fresh.push(pop)
    puffs.push(pop)
    // Whatever nobody has drawn by now was out of sight.
    if (fresh.length > 12) fresh.shift()
    shower(pop, who)
    const up = from.y - player.surface(s.x, s.z) - s.jump
    sound('popper', { x: from.x, y: from.y, z: from.z, room: inside?.name, up: inside ? up : 0 })
    heard(from, who)
    return pop
  }
  // Some of it stays on the hats and shoulders of whoever is in the way.
  function touches(piece, p) {
    const high = piece.y - p.y + (p.crouch || 0)
    return high >= .9 && high <= 2 && hypot(piece.x - p.x, piece.z - p.z) <= .36
  }
  function shower({ flakes, from }, who) {
    for (const p of friends()) {
      if (p.slot === who || p.swimming || p.x === undefined) continue
      const low = p.y - (p.crouch || 0) + .9
      let caught = 0
      for (const f of flakes) {
        if (caught >= mostOn) break
        for (let t = .06; t < 4; t += .11) {
          flakeAt(f, t, at)
          if (at.y < low) break
          if (!touches(at, p)) continue
          due.push({ target: walkerId(p), at: now + t, color: f.color, from, x: at.x, y: at.y, z: at.z })
          caught++
          break
        }
      }
    }
  }

  function step(dt) {
    now += dt
    // Your own: the string comes out at the same moment as in your hand.
    if (s.food !== popperId || !(s.mealAge < swallow.pop)) mine = s.food === popperId && s.mealAge < Infinity ? mine : null
    else {
      const eyes = ownEyes()
      if (!mine || s.mealAge < mine.age) mine = { space: surroundings(eyes) }
      mine.age = s.mealAge
      lookAhead(mine.space, eyes)
    }
    const here = new Set(), others = friends()
    for (const p of others) {
      if (p.food !== popperId || !p.eating) continue
      const id = walkerId(p)
      here.add(id)
      // Somebody who comes into sight halfway has already pulled it.
      const was = pulling.get(id) ?? { age: 0, done: !p.left, space: p.left ? surroundings(theirEyes(p)) : undefined }
      pulling.set(id, was)
      was.age += dt
      if (was.done) continue
      if (was.age < swallow.pop) {
        lookAhead(was.space, theirEyes(p))
        continue
      }
      was.done = true
      if (hypot(p.x - s.x, p.z - s.z) < 160) fire(theirEyes(p), p.slot, was.space)
    }
    for (const id of pulling.keys()) if (!here.has(id)) pulling.delete(id)
    for (const enough = clock() + effort; falling.length && (falling.at(-1).down < now + .15 || clock() < enough);) settle(falling.pop())
    for (let i = due.length - 1; i >= 0; i--) {
      if (due[i].at > now) continue
      const [piece] = due.splice(i, 1)
      // They may have stepped away, dived in, or left the walk while it fell.
      const p = others.find(p => walkerId(p) === piece.target)
      if (p && !p.swimming && touches(piece, p) && cling(p.slot, piece.color, piece.from)) dusted++
    }
    while (puffs.length && now > puffs[0].born + smokeLasts) puffs.shift()
    return now < until || falling.length > 0 || puffs.length > 0
  }
  return {
    step, fresh, puffs,
    // The string in your own hand has come out.
    pop() {
      const eyes = ownEyes()
      return fire(eyes, 'me', mine ? mine.space : surroundings(eyes))
    },
    get now() { return now },
    status: () => ({ popped, dusted, flying: now < until || falling.length > 0 }),
  }
}
