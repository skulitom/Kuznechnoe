import { cycleAt, footingAt, fromRack, pedal, racks } from './cyclePlan.js'
import { openGround } from './outskirts.js'
import { readCycle } from './cyclePose.js'

const { sin, cos, hypot, atan2, abs, max } = Math
const wrap = a => atan2(sin(a), cos(a))
const gravel = new Set(['gravel', 'ballast', 'stone'])
const slow = new Set(['earth', 'grass', 'litter', 'sand', 'bog', 'snow'])

// The three stands share one inventory with the bikes left around town.
// A moving bike belongs to the pose of the person riding it.
export function cyclePlay({ s, player, friends = () => [], slot = () => 0, indoors = () => false,
  underfoot = () => 'asphalt', drawn = () => {}, empty = () => {}, sound = () => {},
  guest = () => false, send = () => {}, ask = () => {}, reduced = false }) {
  const visible = [], ground = {
    level: player.sled.level,
    stops(x, z, y) {
      const lake = player.waterAt(x, z)
      return (lake && lake.level >= y - .12) || indoors(x, z) || player.sled.stops(x, z, y)
    },
    rough(x, z) {
      const on = underfoot(x, z)
      return (slow.has(on) ? 1 : gravel.has(on) ? .46 : 0) + player.sled.thick(x, z)
    },
  }
  let left = new Map(), bell = 0
  const occupied = id => s.seat?.cycle?.id === id || friends().some(p => p.cycle?.id === id)
  const where = id => left.get(id) ?? { id, x: racks[id][0], z: racks[id][1] }
  function target() {
    if (s.mode !== 'walk' || s.target || s.seat || s.ride || s.hold || s.offer || s.tied || s.hang ||
        s.fling < Infinity || s.swimming || s.wading || s.jump || s.onShoulders || s.binoculars ||
        s.climb || player.onRoof || player.climbing || player.reeling || s.pitch < -.38) return
    for (let id = 0; id < racks.length; id++) {
      if (!visible[id] || occupied(id)) continue
      const { x, z } = where(id), dx = x - s.x, dz = z - s.z, far = hypot(dx, dz)
      if (far > 2.4 || far > .85 && -dx * sin(s.yaw) - dz * cos(s.yaw) < .66 * far) continue
      const y = ground.level(x, z)
      if (abs(y - player.surface(s.x, s.z)) > .7 || indoors(s.x, s.z)) continue
      // Reach over the low tubes at the shop, never through a wall.
      for (let i = .2; i < far; i += .2)
        if (player.wallAt(s.x + dx * i / far, y + 1.22, s.z + dz * i / far)) return
      return { id, x, y: y + .77, z }
    }
  }
  const shown = (x, z, y) => max(y, drawn(x, y, z) ?? y, s.season === 3 ? player.snowTop(x, z) : y)
  function mount(id) {
    if (target()?.id !== id) return false
    const start = left.get(id) ?? fromRack(id, s)
    const { x, z } = start, yaw = wrap(start.yaw)
    const at = footingAt(ground, x, z, yaw, ground.level(x, z))
    if (!at || abs(at.y - player.surface(s.x, s.z)) > .65) return false
    const cycle = cycleAt(id, { x, z, yaw }, at.y)
    cycle.pitch = at.pitch
    cycle.y = shown(x, z, at.y)
    empty()
    player.rest({ x, z, yaw, y: cycle.y, cycle, eye: 1.52, pitch: .31, exit: { x, z } })
    sound('mount', cycle)
    return true
  }

  // Check the whole step to the side, so the rider never gets off on
  // the other side of a rail. In a tight gap put both feet straight down.
  function beside(p) {
    for (const side of [-1.05, 1.05, -.8, .8, -.58, .58]) {
      const dx = cos(p.yaw) * side, dz = -sin(p.yaw) * side
      const x = p.x + dx, z = p.z + dz
      if (player.start(x, z, 0).error || player.start(p.x + dx / 2, p.z + dz / 2, 0).error ||
          abs(ground.level(x, z) - p.level) > .24 || ground.stops(x, z, p.level) ||
          friends().some(q => hypot(q.x - x, q.z - z) < .6)) continue
      return { x, z, yaw: atan2(dx, dz), pitch: .75 }
    }
    return { x: p.x, z: p.z, pitch: .2 }
  }
  function park() {
    const p = s.seat?.cycle
    if (!p) return false
    s.seat.exit = beside(p)
    const spot = parkedAt(p)
    left.set(p.id, spot)
    // Ask before getting up, while the pose still includes the bike.
    if (guest()) ask(String(p.id))
    else send(row())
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
  function drive(dt, right, back, fast) {
    const seat = s.seat, p = seat.cycle
    bell = max(0, bell - dt)
    // Simultaneous pickups resolve the same way on both screens.
    if (friends().some(q => q.cycle?.id === p.id && q.slot < slot())) {
      seat.exit = beside(p)
      player.toggleSeat()
      return true
    }
    if (!right && !back && !p.speed && !p.steer && !p.braking) return false
    const turn = pedal(p, dt, right, back, fast, ground)
    s.yaw += turn
    p.yaw = wrap(p.yaw)
    if (reduced) p.lean = 0
    s.x = seat.x = p.x
    s.z = seat.z = p.z
    seat.y = p.y = shown(p.x, p.z, p.level)
    seat.yaw = p.yaw
    seat.exit.x = p.x
    seat.exit.z = p.z
    return true
  }

  // Only the host accepts a parking spot. It comes from the same validated
  // rider position everybody sees, never coordinates in a parking request.
  function parkedAt({ id, x, z, yaw }) {
    const y = ground.level(x, z)
    return { id, x, z, yaw, y: shown(x, z, y), pitch: footingAt(ground, x, z, yaw, y)?.pitch ?? 0, parked: true }
  }
  function requested(text, pose) {
    if (!/^[0-2]$/.test(text) || readCycle(pose?.cycle)?.id !== +text || s.seat?.cycle?.id === +text) return false
    const { x, z, seatYaw: yaw } = pose
    if (![x, z, yaw].every(Number.isFinite) || abs(yaw) > 3.142) return false
    if (!openGround(x, z) || !footingAt(ground, x, z, yaw, ground.level(x, z))) return false
    left.set(+text, parkedAt({ id: +text, x, z, yaw }))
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
    if (!Array.isArray(rows) || rows.length > racks.length) return false
    const next = new Map()
    for (const item of rows) {
      if (!Array.isArray(item) || item.length !== 4 || !item.every(Number.isFinite)) return false
      const [id, x, z, yaw] = item
      if (!Number.isInteger(id) || !racks[id] || next.has(id) || !openGround(x, z) || abs(yaw) > 3.142) return false
      next.set(id, parkedAt({ id, x, z, yaw }))
    }
    left = next
    return true
  }
  return {
    target, mount, park, ring, drive, visible, occupied, requested, row, match,
    left: id => left.get(id),
    fresh() { left.clear() },
    status: () => ({ riding: s.seat?.cycle ?? null, parked: [...left.values()].filter(p => !occupied(p.id)) }),
  }
}
