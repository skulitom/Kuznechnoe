import { cycleAt, cycleStands, cycleTints, footingAt, freeSpot, fromRack, pedal, roadsterId, rolls, swing } from './cyclePlan.js'
import { onRidePath } from './anglerPath.js'
import { clearLine } from './clearLine.js'
import { openGround } from './outskirts.js'
import { cycleTyre } from './cycleTyres.js'
import { readCycle } from './cyclePose.js'
import { besideBike, pushSide, walkBike, wheelFooting } from './cycleWalk.js'

const { sin, cos, hypot, atan2, abs, max } = Math
const wrap = a => atan2(sin(a), cos(a))
// How far up or down somebody still reaches for a bike, and the seconds it takes to lift one out.
const arm = .7, carry = .7

const parkedBikes = cycleStands.map(stand => stand && { x: stand[0], z: stand[1], yaw: Math.PI / 2 - stand[2] })

// The stands share one inventory with the bikes left around town.
// A moving bike belongs to the pose of the person riding it.
export function cyclePlay({ s, player, friends = () => [], slot = () => 0, indoors = () => false,
  underfoot = () => 'asphalt', drawn = () => {}, empty = () => {}, sound = () => {},
  guest = () => false, send = () => {}, ask = () => {}, blocked = () => {}, reduced = false,
  npcBike = () => {}, walking = () => {} }) {
  const path = player.bike
  const visible = [], ground = {
    level: player.sled.level,
    stops(x, z, y) {
      const lake = player.waterAt(x, z)
      return (lake && lake.level >= y - .12) || indoors(x, z) || player.sled.stops(x, z, y)
    },
    front: cycleTyre(s, player, underfoot),
    rear: cycleTyre(s, player, underfoot),
  }
  let left = new Map(), bell = 0
  const occupied = id => s.seat?.cycle?.id === id || friends().some(p => p.cycle?.id === id)
  const taken = () => left.has(roadsterId) || occupied(roadsterId)
  function target() {
    if (s.mode !== 'walk' || s.target || s.seat || s.ride || s.hold || s.offer || s.tied || s.hang ||
        s.fling < Infinity || s.swimming || s.wading || s.jump || s.onShoulders || s.binoculars ||
        s.climb || player.onRoof || player.climbing || player.reeling || s.pitch < -.38) return
    let best, score = Infinity
    for (let id = 0; id < cycleTints.length; id++) {
      if (occupied(id)) continue
      const steal = id === roadsterId && !left.has(id)
      const rider = steal && npcBike()
      if (steal ? !rider : !visible[id]) continue
      const { x, z } = rider || left.get(id) || parkedBikes[id]
      const dx = x - s.x, dz = z - s.z, far = hypot(dx, dz)
      if (far > 2.4) continue
      // Several bikes can be parked together. Favour the one in view.
      const facing = far ? (-dx * sin(s.yaw) - dz * cos(s.yaw)) / far : 1
      const off = 1 - facing + .12 * far
      if (far > .85 && facing < .66 || off >= score) continue
      const y = ground.level(x, z)
      if (abs(y - player.surface(s.x, s.z)) > arm || indoors(s.x, s.z)) continue
      // Reach over the low tubes at the shop, never through a wall.
      if (!clearLine(player.wallAt, s, { x, z }, y + 1.22)) continue
      score = off
      best = { id, x, y: y + .77, z, ...(steal && { steal, yaw: rider.yaw, speed: rider.speed }) }
    }
    return best
  }
  // Over a kerb or a low rail, but never through a wall, onto somebody or indoors.
  const clearing = (p, side) => freeSpot(ground, p, at => !player.start(at.x, at.z, 0).error &&
    !friends().some(q => hypot(q.x - at.x, q.z - at.z) < .9) && clearLine(player.wallAt, p, at, p.level + 1.22), side)
  const shown = (x, z, y) => max(y, drawn(x, y, z) ?? y, s.season === 3 ? player.snowTop(x, z) : y)
  function mount(id, pushIt = false) {
    const here = target()
    if (here?.id !== id) return false
    const start = here.steal ? here : left.get(id) ?? fromRack(id, s)
    let { x, z } = start, yaw = wrap(start.yaw)
    let at = footingAt(ground, x, z, yaw, ground.level(x, z))
    // A parked bike can still be walked away from the middle of a flight.
    const side = (pushIt || !at && !ground.stops(x, z, ground.level(x, z))) && pushSide(path, start, friends())
    if (side) at = wheelFooting(path, start)
    else if (pushIt) return false
    if (!at) {
      // Something has come to stand in its way since. Pull it clear first.
      const free = clearing({ x, z, yaw, level: ground.level(x, z) })
      if (!free || here.steal && !onRidePath(free.x, free.z)) return false
      x = free.x
      z = free.z
      yaw = wrap(free.yaw)
      at = footingAt(ground, x, z, yaw, free.level)
    }
    if (abs(at.y - player.surface(s.x, s.z)) > arm) return false
    const cycle = cycleAt(id, { x, z, yaw }, at.y)
    cycle.slope = cycle.pitch = at.pitch
    cycle.y = shown(x, z, at.y)
    empty()
    if (side) cycle.push = side
    player.rest({ x, z, yaw, y: cycle.y, cycle, pickup: { x, z, yaw, level: at.y }, eye: side ? 1.65 : 1.52, pitch: .31, exit: { x, z } })
    if (here.steal) {
      if (!side) cycle.speed = Math.min(3, here.speed || 0)
      // Keep a fallback at the handover if the rider disconnects before parking.
      left.set(id, parkedAt(cycle))
      if (guest()) ask('take')
      else send(row())
    }
    sound('mount', cycle)
    return true
  }

  function push(on, direction = 0) {
    const p = s.seat?.cycle
    if (!p || p.lift || !!p.push === on) return false
    const side = on && pushSide(path, p, friends(), direction)
    if (on && !side) return false
    const at = on ? wheelFooting(path, p) : footingAt(ground, p.x, p.z, p.yaw, p.level)
    if (!at) return false
    if (on) p.push = side
    else delete p.push
    Object.assign(p, { speed: 0, steer: 0, lean: 0, heave: 0, spun: 0, effort: 0, pedalling: false,
      backing: false, braking: false, told: false, pitch: at.pitch, slope: at.pitch, level: at.y })
    s.seat.eye = on ? 1.65 : 1.52
    follow(p, 0)
    if (direction) walking()
    else sound('mount', p)
    return true
  }

  function besideAnother(x, z) {
    for (let id = 0; id < cycleStands.length; id++) {
      if (!visible[id] || occupied(id)) continue
      const other = left.get(id) ?? parkedBikes[id]
      if (!other) continue
      const dx = x - other.x, dz = z - other.z, { yaw } = other
      if (abs(dx * sin(yaw) + dz * cos(yaw)) < 1.05 && abs(dx * cos(yaw) - dz * sin(yaw)) < .47) return true
    }
    return false
  }
  // Check the whole step to the side, so the rider never gets off on
  // the other side of a rail. In a tight gap put both feet straight down.
  function beside(p, pickup) {
    const others = friends()
    function safe(x, z, from) {
      if (abs(path.level(x, z) - from.level) > .24 || player.start(x, z, 0, false, true).error) return false
      // An end post can fit between the bike and the midpoint of the step.
      const dx = x - from.x, dz = z - from.z, n = Math.ceil(hypot(dx, dz) / .025)
      for (let i = 1; i <= n; i++) {
        if (path.stops(from.x + dx * i / n, from.z + dz * i / n, from.level)) return false
      }
      return true
    }
    const clear = (x, z) => !others.some(q => hypot(q.x - x, q.z - z) < .6 ||
      q.told && hypot(q.told.x - x, q.told.z - z) < .6)
    const exit = (x, z) => ({ x, z, yaw: atan2(x - p.x, z - p.z), pitch: .75 })
    // The three losing jackets may only have heard from the winner.
    // Count clear steps around the pickup in slot order, even if one
    // rider has already pedalled a little before hearing the news.
    if (pickup) {
      const at = hypot(pickup.x - p.x, pickup.z - p.z) < .75 ? pickup : p
      let places = 0, spare
      for (const [r, n] of [[1.3, 12], [.68, 6]]) for (let i = 0; i < n; i++) {
        const a = at.yaw + Math.PI * (2 * i / n - .5)
        const x = at.x + r * sin(a), z = at.z + r * cos(a)
        if (!safe(x, z, at) || besideAnother(x, z)) continue
        places++
        if (!clear(x, z) || at !== p && !safe(x, z, p)) continue
        if ((places - 1) % 3 === slot() - 1) return exit(x, z)
        if (!spare || places > 3) spare = exit(x, z)
      }
      if (spare) return spare
    }
    for (const side of p.push ? [p.push * besideBike, -p.push * besideBike] : [-1.05, 1.05, -.8, .8, -.58, .58]) {
      const x = p.x + cos(p.yaw) * side, z = p.z - sin(p.yaw) * side
      if (clear(x, z) && safe(x, z, p) && !besideAnother(x, z)) return exit(x, z)
    }
    return { x: p.x, z: p.z, pitch: .2 }
  }
  function park() {
    const p = s.seat?.cycle
    if (!p) return false
    if (p.lift) follow(p, setDown(p))
    s.seat.exit = beside(p)
    const spot = parkedAt(p)
    left.set(p.id, spot)
    // Ask before getting up, while the pose still includes the bike.
    if (guest()) {
      p.parked = true
      ask(String(p.id))
    } else send(row())
    player.toggleSeat()
    sound('park', spot)
    return true
  }
  function ring() {
    if (!s.seat?.cycle || bell > 0) return false
    bell = .52
    sound('ring', s.seat.cycle)
    return true
  }
  // With no room either way the rider gets off, lifts the bike out and sets it down.
  function lifting(p, dt) {
    const { from, to } = p.lift, f = p.lift.time = Math.min(1, p.lift.time + dt / carry), k = f * f * (3 - 2 * f)
    if (f === 1) return setDown(p)
    const yaw = from.yaw + (to.yaw - from.yaw) * k, turn = wrap(yaw - p.yaw)
    p.x = from.x + (to.x - from.x) * k
    p.z = from.z + (to.z - from.z) * k
    p.level = from.level + (to.level - from.level) * k
    p.yaw = yaw
    p.raised = reduced ? 0 : .3 * sin(Math.PI * k)
    return turn
  }
  function setDown(p) {
    const { x, z, yaw, level } = p.lift.to, turn = wrap(yaw - p.yaw)
    Object.assign(p, { x, z, yaw, level, raised: 0, heave: 0, lift: null })
    p.slope = p.pitch = footingAt(ground, x, z, yaw, level)?.pitch ?? 0
    sound('park', p)
    return turn
  }
  // Steering without pedalling swings a standing bike round where it is.
  // So does pedalling into something, until there is a way on.
  function wriggle(p, dt, right, back, fast) {
    const way = back > .15 ? -1 : back < -.15 ? 1 : 0, turns = abs(right) > .25
    const stopping = way < 0 && p.braking && !p.backing
    if (p.speed || stopping || !way && !turns) {
      p.effort = 0
      if (abs(p.speed) > 1) p.spun = 0
      return
    }
    if (!way) p.braking = false
    const on = rolls(ground, p, 1), off = rolls(ground, p, -1)
    if (way > 0 && on || way < 0 && off) {
      // The bend may be blocked where the way straight on is not.
      const turn = pedal(p, dt, right, back, fast, ground)
      if (p.speed || !turns) return turn
    }
    if (way && p.effort >= .22 && push(true, way)) return 0
    const { x, z, yaw } = p, turn = turns ? swing(p, dt, right, ground) : 0
    const moved = p.x !== x || p.z !== z || p.yaw !== yaw
    // Once right round without finding a way on is enough.
    if (way) p.spun += abs(turn)
    p.effort = moved && p.spun < 6 ? 0 : p.effort + dt
    if (p.effort < .45) return turn
    if (!turns && (on || off)) {
      if (way > 0 && !p.told) blocked()
      p.told ||= way > 0
      return turn
    }
    const to = turns && clearing(p, Math.sign(right)) || !on && !off && clearing(p)
    p.spun = p.effort = 0
    if (!to) return turn
    p.lift = { from: { x: p.x, z: p.z, yaw: p.yaw, level: p.level }, to, time: 0 }
    p.steer = p.lean = 0
    p.pedalling = false
    sound('mount', p)
    return turn + lifting(p, dt)
  }
  // The rider and the view go along with the bike.
  function follow(p, turn) {
    const { seat } = s
    s.yaw += turn
    p.yaw = wrap(p.yaw)
    if (reduced) p.lean = 0
    s.x = seat.x = p.x
    s.z = seat.z = p.z
    seat.y = p.y = shown(p.x, p.z, p.level) + (p.raised ?? 0)
    seat.yaw = p.yaw
    seat.exit.x = p.x
    seat.exit.z = p.z
  }
  function drive(dt, right, back, fast) {
    const seat = s.seat, p = seat.cycle
    bell = max(0, bell - dt)
    // Simultaneous pickups resolve the same way on both screens.
    if (friends().some(q => q.cycle?.id === p.id && q.slot < slot())) {
      if (p.lift) follow(p, setDown(p))
      seat.exit = beside(p, seat.pickup)
      player.toggleSeat()
      return true
    }
    if (p.lift) {
      follow(p, lifting(p, dt))
      return true
    }
    if (!right && !back && !p.speed && !p.steer && !p.lean && !p.braking && !p.heave) return false
    p.swings = false
    const turn = p.push ? walkBike(path, p, dt, right, back, friends())
      : wriggle(p, dt, right, back, fast) ?? pedal(p, dt, right, back, fast, ground)
    if (p.heave && !p.swings) {
      // The wheel comes down again.
      p.heave = p.heave < .02 ? 0 : p.heave * Math.exp(-9 * dt)
      p.pitch = p.slope + .07 * p.heave
    }
    follow(p, turn)
    return true
  }

  // Only the host accepts a parking spot. It comes from the same validated
  // rider position everybody sees, never coordinates in a parking request.
  function parkedAt({ id, x, z, yaw }) {
    const y = ground.level(x, z)
    return { id, x, z, yaw, y: shown(x, z, y), pitch: wheelFooting(path, { x, z, yaw })?.pitch ?? 0, parked: true }
  }
  function requested(text, pose) {
    const id = readCycle(pose?.cycle)?.id
    if (id == null || s.seat?.cycle?.id === id) return false
    const { x, z, seatYaw: yaw } = pose
    const handover = id === roadsterId && !left.has(id)
    if (text === 'take' ? !handover : text !== String(id)) return false
    if (![x, z, yaw].every(Number.isFinite) || abs(yaw) > 3.142) return false
    const allowed = (x, z) => openGround(x, z) && (!handover || onRidePath(x, z))
    if (!allowed(x, z)) return false
    const spot = { id, x, z, yaw }
    // The pose rounds the centre to millimetres and the angle to
    // milliradians. Together they can put a tyre just under 1 mm into a
    // rail. Only accept a correction if both wheels still have footing.
    if (!wheelFooting(path, spot)) {
      let clear = false
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8
        spot.x = x + .001 * cos(angle)
        spot.z = z + .001 * sin(angle)
        if (!allowed(spot.x, spot.z) || !wheelFooting(path, spot)) continue
        clear = true
        break
      }
      if (!clear) return false
    }
    left.set(id, parkedAt(spot))
    send(row())
    return true
  }
  function row() {
    const parked = new Map(left), p = s.seat?.cycle
    if (p && !guest()) parked.set(p.id, p)
    return JSON.stringify(Array.from(parked.values(), ({ id, x, z, yaw }) => [id, x, z, yaw]))
  }
  function match(text) {
    let rows
    try { rows = JSON.parse(text) } catch { return false }
    if (!Array.isArray(rows) || rows.length > cycleTints.length) return false
    const next = new Map()
    for (const item of rows) {
      if (!Array.isArray(item) || item.length !== 4 || !item.every(Number.isFinite)) return false
      const [id, x, z, yaw] = item
      if (!Number.isInteger(id) || !cycleTints[id] || next.has(id) || !openGround(x, z) || abs(yaw) > 3.142) return false
      next.set(id, parkedAt({ id, x, z, yaw }))
    }
    left = next
    return true
  }
  return {
    target, mount, push, park, ring, drive, visible, occupied, taken, requested, row, match,
    left: id => left.get(id),
    fresh() { left.clear() },
    status: () => ({ riding: s.seat?.cycle ?? null, parked: [...left.values()].filter(p => !occupied(p.id)) }),
  }
}
