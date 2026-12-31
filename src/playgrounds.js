import { advanceRide, chuteTime, deckTime, freshMotion, pointOn, rides, rideView, seatAt, shove, slideTime, turn } from './ridePlan.js'
import { walkerId } from './partyPlayers.js'

const { sin, cos, abs, hypot, atan2, PI } = Math
const keys = Object.keys(rides)
const latest = p => p.told ?? p
const gap = (a, b) => hypot(a.x - b.x, a.z - b.z)
const same = (a, b) => a?.key === b.key && a.seat === b.seat

// Listen to the axle once, however many people share it. Ignore tiny
// reversals from settling or network corrections near the turning point.
function listen(m, kind, q, v, dt, sound) {
  m.quiet = Math.max(0, (m.quiet ?? 0) - dt)
  if (m.quiet || q === m.q) return
  let cue
  if (kind === 'slide') {
    if (q < chuteTime && m.q >= chuteTime) cue = 'downSlide'
  } else if (kind === 'roundabout') {
    if (abs(m.v) > .25 && cos(2 * m.q) * cos(2 * q) <= 0) cue = 'turnHub'
  } else if (kind === 'swing') {
    if (v * m.v < 0 && abs(m.q) > .16) cue = 'chainSwing'
  } else if (abs(m.q) > .161 && v * m.v < 0) cue = 'rockBoard'
  if (!cue) return
  m.quiet = .55
  sound(cue, seatAt({ key: m.key, seat: 0, q: m.q }))
}

// Treat a pair of swings as two independent rides. On shared equipment
// everyone simulates all inputs. The lowest occupied player slot supplies
// corrections, so the ride works solo and survives its first rider leaving.
export function playgrounds({ s, player, H, hinges, friends = () => [], slot = () => 0,
  empty = () => {}, blocked = () => {}, sound = () => {} }) {
  const moving = new Map(), nudges = new Map()
  let tap = 0, seq = 0
  const floor = ({ site }) => H(site[0], site[1])
  function motion(key) {
    if (!moving.has(key)) moving.set(key, { ...freshMotion(key), riders: [], inputs: [] })
    return moving.get(key)
  }
  function target() {
    if (s.mode !== 'walk' || s.target || s.seat || s.ride || s.hold || s.offer || s.tied || s.hang ||
        s.fling < Infinity || s.swimming || s.wading || s.jump || s.onShoulders || s.binoculars ||
        s.climb || player.climbing || player.reeling || s.pitch < -.45) return
    let best, score = Infinity
    const choose = (what, at, far, extra = 0) => {
      const dx = at.x - s.x, dz = at.z - s.z, distance = hypot(dx, dz)
      if (distance > far) return
      const along = -dx * sin(s.yaw) - dz * cos(s.yaw)
      if (distance > .55 && along < .56 * distance) return
      const next = distance + 1.8 * (distance - along) + extra
      if (next < score) {
        best = { ...what, ...at }
        score = next
      }
    }
    for (const key of keys) {
      const ride = rides[key], [x, z, a] = ride.site
      if (abs(s.x - x) > 4.5 || abs(s.z - z) > 4.5 || hinges && !ride.track && !hinges.has(key)) continue
      const base = floor(ride), feet = player.surface(s.x, s.z) - base
      if (feet < -1.2 || feet > 2) continue
      // Keep the local visit along with the most recently reported seat.
      const company = friends().filter(p => latest(p).play?.key === key)
      if (ride.track) {
        if (company.length) continue
        const { steps, deck, chute } = ride.track
        const u = (s.x - x) * cos(a) + (s.z - z) * sin(a), v = (s.z - z) * cos(a) - (s.x - x) * sin(a)
        const above = abs(v) < .58 && feet > .5 && u <= chute[0][0] + .4 && u >= steps[0][0] - .2
        if (above) {
          const onDeck = u >= deck[0] - deck[3] / 2 - .05
          const q = onDeck ? deckTime : deckTime * Math.min(.95, feet / deck[1])
          return { key, seat: 0, act: 'slide', q, ...pointOn(ride, chute[0][0], 0, chute[0][1] + .09, base) }
        }
        // Only the ladder end is an entrance. The run-out stays clear.
        if (u < steps[0][0] + .3 && abs(v) < 1.12)
          choose({ key, seat: 0, act: 'slide', q: 0 }, pointOn(ride, steps[0][0], 0, .87, base), 1.95)
        continue
      }
      if (feet > .85) continue
      const q = moving.get(key)?.q ?? (company.length ? latest(company[0]).play.q : 0)
      for (let seat = 0; seat < ride.count; seat++) {
        const rider = company.find(p => latest(p).play.seat === seat)
        const at = seatAt({ key, seat, q }, base)
        if (rider) {
          if (ride.kind === 'seesaw') continue
          // The chain passes the same point on each stroke. A friend can
          // wait there without chasing the seat or aiming at a moving head.
          const near = ride.kind === 'swing' ? seatAt({ key, seat, q: 0 }, base) : at
          choose({ key, seat, act: 'push', slot: rider.slot, visit: rider.visit }, { ...near, y: near.y + .42 }, 2.15)
        } else {
          choose({ key, seat, act: company.length ? 'join' : 'sit' }, { ...at, y: at.y + .08 },
            ride.kind === 'roundabout' ? 1.65 : 1.85)
        }
      }
    }
    return best
  }

  function use(what) {
    if (what.act === 'off') return leave()
    const near = target()
    if (!same(near, what) || near.act !== what.act || near.slot !== what.slot || near.visit !== what.visit) return false
    const { key, seat, act } = near, ride = rides[key], m = motion(key)
    if (act === 'push') {
      if (s.nudge) return false
      empty()
      s.nudge = { key, seat, slot: near.slot, seq: ++seq % 256, left: .62 }
      sound('push', near)
      return true
    }
    if (ride.track) m.q = near.q
    const play = { key, seat, q: m.q, v: m.v, input: 0 }
    const exit = { x: s.x, z: s.z, yaw: s.yaw, pitch: .23 }
    const at = seatAt(play, floor(ride))
    empty()
    s.nudge = null
    tap = 0
    player.rest({ ...at, play, pitch: ride.pitch, exit })
    sound('sit', at)
    return true
  }

  // Allow for the frame and any friends still standing around it.
  // A slide finishes past its lip. Getting off early uses the ladder end.
  function landing({ play, exit }, displaced) {
    const ride = rides[play.key], base = floor(ride), choices = []
    // Several people can lose a claim before they see one another. Slot
    // zero always wins, so the other three can pick separate starting
    // points without waiting for the next round of positions.
    const side = displaced ? [0, 0, -1, 1][slot()] : 0
    function add(u, v, face = s.yaw + ride.site[2]) {
      const at = pointOn(ride, u, v, 0, base, face)
      choices.push({ x: at.x, z: at.z, yaw: at.yaw, pitch: .22 })
    }
    if (ride.track) {
      const { steps, chute } = ride.track, down = play.q > slideTime - .8
      const offsets = side ? [side * .69, 0, -side * .69] : [0, -.69, .69]
      for (const far of [.91, 1.28, 1.66]) for (const v of offsets)
        add(down ? chute.at(-1)[0] + far : steps[0][0] - far, v, -PI / 2)
    } else if (ride.kind === 'swing') {
      const front = play.q > .05 ? -1 : 1
      if (side) add(ride.u, side * 2.12)
      // If the moving seat blocks a short step, try the other side.
      // A longer step in the same direction would crowd the outer exits.
      const steps = displaced ? [1.32] : [1.32, 1.86]
      for (const dir of [front, -front]) for (const far of steps)
        add(ride.u, dir * far)
    } else if (ride.kind === 'seesaw') {
      if (side) add(play.seat ? 1.36 : -1.36, side * 1.72)
      for (const v of [1, -1, 1.36, -1.36]) add(play.seat ? 1.36 : -1.36, v)
    } else {
      const radial = atan2(s.z - ride.site[1], s.x - ride.site[0]) - ride.site[2]
      for (const by of [0, .47, -.47, .94, -.94]) {
        const a = radial + by
        add(1.84 * cos(a), 1.84 * sin(a), PI / 2 - a)
      }
    }
    choices.push(exit)
    const free = choices.filter(at => !player.start(at.x, at.z, 0).error)
    return free.find(at => friends().every(p => gap(at, p) > .62)) ?? free[0] ?? exit
  }
  // Glide starts at the seat centre. Carry through the actual camera
  // position, even if we were still sitting down when a claim arrived.
  function fromSeat(change) {
    const eye = rideView(s.seat), old = s.seatMotion
    const left = old?.remaining ?? 0, blend = left * left * (3 - 2 * left)
    change()
    const motion = s.seatMotion
    if (!motion) return
    for (const k of ['dx', 'dy', 'dz']) motion[k] += eye[k] * (1 - left) + (old?.[k] ?? 0) * blend
    if (old) {
      motion.turn = turn(motion.turn + old.turn * blend)
      motion.tilt += old.tilt * blend
    }
  }
  function leave(displaced = false) {
    if (!s.seat?.play) return false
    s.seat.exit = landing(s.seat, displaced)
    fromSeat(() => player.toggleSeat())
    tap = 0
    return true
  }

  function press() {
    if (!s.seat?.play || rides[s.seat.play.key].track) return
    tap = .74
  }
  function sit(m, play) {
    play.q = m.q
    play.v = m.v
    const at = seatAt(play, floor(rides[m.key]))
    s.yaw = turn(s.yaw + turn(at.yaw - s.seat.yaw))
    s.x = at.x
    s.z = at.z
    Object.assign(s.seat, at)
  }

  function claim(p, who, away) {
    const m = motion(p.key), old = m.riders[p.seat]
    if (!old || who < old.slot) m.riders[p.seat] = { play: p, slot: who, away }
  }
  // Several people can pick the same seat before any of them sees a
  // companion sit. Keep the original winners in place. In slot order,
  // give everyone else the nearest empty seat on that same board.
  function moveOver(m, mine, others) {
    const ride = rides[m.key]
    if (ride.count < 2) return false
    const spare = Array.from({ length: ride.count }, (_, i) => i).filter(i => !m.riders[i])
    if (!spare.length) return false
    const waiting = others.filter(p => {
      const play = latest(p).play
      return p.slot < slot() && play?.key === m.key && m.riders[play.seat].slot !== p.slot
    }).sort((a, b) => a.slot - b.slot)
    if (waiting.length >= spare.length) return false
    function reserve(seat) {
      const distance = i => Math.min(abs(i - seat), ride.count - abs(i - seat))
      spare.sort((a, b) => distance(a) - distance(b) || a - b)
      return spare.shift()
    }
    for (const p of waiting) reserve(latest(p).play.seat)
    fromSeat(() => {
      mine.seat = reserve(mine.seat)
      const at = seatAt(mine, floor(ride))
      player.rest({ ...at, play: mine, pitch: s.pitch, exit: s.seat.exit })
    })
    claim(mine, slot(), s.busy === 'away')
    return true
  }

  function step(dt, right = 0, back = 0) {
    const mine = s.seat?.play, others = friends()
    if (!mine && !s.nudge && !moving.size && !nudges.size && !others.some(p => latest(p).play)) return false
    let changed = false
    if (s.nudge && (s.nudge.left -= dt) <= 0) {
      s.nudge = null
      changed = true
    }
    for (const m of moving.values()) m.riders.length = m.inputs.length = 0
    for (const p of others) {
      const { play } = latest(p)
      if (play) claim(play, p.slot, p.busy === 'away')
    }
    if (mine) {
      const { kind } = rides[mine.key]
      const input = kind === 'slide' ? 0 : back > .26 ? -1
        : kind === 'roundabout' && right < -.3 ? -2
          : back < -.2 || tap > 0 || kind === 'roundabout' && right > .3 ? 1 : 0
      tap = Math.max(0, tap - dt)
      if (input !== mine.input) changed = true
      mine.input = input
      claim(mine, slot(), s.busy === 'away')
      const m = moving.get(mine.key)
      if (m.riders[mine.seat].slot !== slot()) {
        if (!moveOver(m, mine, others)) {
          leave(true)
          blocked()
        }
        changed = true
      }
    }
    for (const who of nudges.keys()) if (!others.some(p => walkerId(p) === who)) nudges.delete(who)
    for (const p of others) {
      const push = latest(p).nudge, id = walkerId(p)
      if (!push || nudges.get(id) === push.seq) continue
      nudges.set(id, push.seq)
      const m = moving.get(push.key)
      if (m?.riders[push.seat]?.slot !== push.slot) continue
      shove(m, push.seat)
      sound('push', p)
      changed = true
    }
    for (const [key, m] of moving) {
      const ride = rides[key]
      let first
      // Keep a temporarily absent rider's weight, not a held control
      // or a frozen correction that would fight the other players.
      for (const rider of m.riders) if (rider && !rider.away && (!first || rider.slot < first.slot)) first = rider
      if (ride.track && !m.riders.length) {
        moving.delete(key)
        continue
      }
      m.riders.forEach(({ play, away }, i) => { m.inputs[i] = away ? 0 : play.input })
      const remote = first && first.slot !== slot() && first.play
      if (remote && remote !== m.source) {
        m.aim = { ...remote }
        if (!m.source && m.lead == null) {
          m.q = remote.q
          m.v = remote.v
        }
      }
      m.source = remote
      m.lead = first?.slot
      const { q, v } = m
      advanceRide(m, dt, m.inputs)
      if (remote) {
        // Predict both boards between updates. Ease in the latest correction
        // along the short arc, including as the roundabout passes ±pi.
        advanceRide(m.aim, dt, m.inputs)
        const blend = 1 - Math.exp(-dt * 14)
        const delta = m.aim.q - m.q
        m.q = ride.kind === 'roundabout' ? turn(m.q + turn(delta) * blend) : m.q + delta * blend
        m.v += (m.aim.v - m.v) * blend
      }
      listen(m, ride.kind, q, v, dt, sound)
      hinges?.get(key)?.(m.q)
      if (m.q !== q || m.v !== v) changed = true
      if (s.seat?.play?.key === key) {
        sit(m, mine)
        if (ride.track && m.q >= slideTime) {
          sound('land', s)
          leave()
          changed = true
        }
      }
      if (!first && !m.v && !m.q) moving.delete(key)
    }
    return changed
  }

  function shown(p) {
    const play = p.play, m = play && moving.get(play.key)
    if (!m) return
    const displayed = { ...play, q: m.q, v: m.v }
    const { x, y, z, yaw } = seatAt(displayed, floor(rides[play.key]))
    return { ...p, x, y, z, yaw: p.yaw + turn(yaw - p.seatYaw), seatYaw: yaw, play: displayed }
  }
  const status = () => s.seat?.play ? { ...s.seat.play } : null
  return { target, use, leave, press, step, shown, status }
}
