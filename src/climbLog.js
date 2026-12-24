import { raining } from './conditions.js'

const { max, min, hypot, abs } = Math
// Climbing on after a rest on a ledge is still the same wall. A walk along it starts a new one.
const stroll = 2.5
// Less up and down than this is only the body moving on its holds.
const sway = .4
// Farther down than a jump on the spot comes back.
const fell = 1.6
// Farther than a sprint could go in one frame is a trip over the map.
const leap = 12

// The climbing log on the phone: metres that were really climbed, with no points for them. The few
// achievements that ask for a height are told from the same numbers.
export function climbLog({ s, player, bag }) {
  // The climb under way: its lowest and highest point, the top of the way down, and where it paused.
  let climb = null, stood = null, flight = null, last = null, up = 0, clock = 0
  // Under an overhang the ground there is the top of the rock, but a climber knows better.
  const feet = () => s.climb ? s.climb.y : player.surface(s.x, s.z) + s.jump

  function finish() {
    if (climb) bag.climbedTo({ wall: climb.best, up: bag.climbs.up + up })
    climb = null
    up = 0
  }
  // What climbPlay hears from the walker: hands on the rock, and the body over the edge.
  function tell(kind, limb) {
    // Masts and trees have holds too, but this is about rock.
    if (climb && (limb?.pole || limb?.bark)) climb.other = true
    if (kind === 'over' && climb) climb.over = true
    if (kind !== 'grab') return
    const y = feet()
    if (flight && flight.top - y > fell) bag.unlock('caught')
    const from = min(y, stood?.y ?? y)
    climb ??= { low: from, peak: from, high: max(y, stood?.y ?? y), best: 0 }
    // After a flight the way down starts again.
    if (flight) climb.high = y
    climb.over = climb.pause = flight = null
  }
  function holding(y) {
    if (climb.other) return
    climb.low = min(climb.low, y)
    climb.high = max(climb.high, y)
    if (y > climb.peak) {
      up += y - climb.peak
      climb.peak = y
    } else climb.peak = min(climb.peak, y + sway)
    const gained = y - climb.low
    if (gained <= climb.best) return
    climb.best = gained
    for (const [metres, id] of [[5, 'offGround'], [10, 'tenMetres'], [20, 'quarryWall']]) if (gained >= metres) bag.unlock(id)
  }
  function standing(y) {
    if (flight) {
      const drop = flight.top - y
      flight = null
      if (drop > 2) bag.climbedTo({ fall: drop })
      // Down again, on the ground or on some ledge.
      if (drop > fell) finish()
    }
    if (climb) {
      if (!climb.pause) {
        climb.pause = { x: s.x, z: s.z, y }
        if (climb.over && !climb.other && raining(s.weather) && y - climb.low >= 4) bag.unlock('wetRock')
        bag.climbedTo({ wall: climb.best, up: bag.climbs.up + up })
        up = 0
      } else if (hypot(s.x - climb.pause.x, s.z - climb.pause.z) > stroll || abs(y - climb.pause.y) > 1) finish()
    }
    stood = { y }
  }
  return {
    tell,
    step(dt) {
      if (s.mode !== 'walk') return
      if (last && hypot(s.x - last.x, s.z - last.z) > leap) {
        finish()
        stood = flight = null
      }
      last = { x: s.x, z: s.z }
      const aloft = s.jump > 0 && !player.climbing && !s.onShoulders && !s.ride && !s.seat
      if (s.climb || aloft) {
        const y = feet()
        if (s.climb && climb) {
          holding(y)
          if (climb && !climb.other && climb.high - y >= 8) bag.unlock('downClimb')
        } else if (aloft) flight = { top: max(flight?.top ?? stood?.y ?? y, y) }
        return
      }
      // Over the edge, over a fence or on a friend: neither standing nor falling.
      if (player.climbing || s.onShoulders || s.ride || s.seat) return
      if ((clock += dt) < .25 && !flight && !climb) return
      clock = 0
      const y = feet()
      standing(y)
      const from = bag.walk?.from
      if (!player.onRoof && !s.swimming && from && hypot(s.x - from[0], s.z - from[1]) > 50) bag.climbedTo({ high: y })
    },
  }
}
