import { raining } from './conditions.js'
import { iron } from './cragField.js'

const { max, min, hypot, abs } = Math
// Going on after a rest on a ledge is still the same wall. A walk along it starts a new one.
const stroll = 2.5
// Less up and down than this is only the body moving on its holds.
const sway = .4
// Farther down than a jump on the spot comes back.
const fell = 1.6
// No jump gets the boots higher up than this.
const hop = 2
// Farther than a sprint could go in one frame is a trip over the map.
const trip = 12
const heights = [[5, 'offGround'], [10, 'tenMetres'], [20, 'quarryWall']]

// The climbing log on the phone: metres that were really climbed, by the ledges of a rock or on a rope
// beside it, with no points for them. The few achievements that ask for a height are told from the same
// numbers.
export function climbLog({ s, player, bag }) {
  // The climb under way: its lowest and highest point, and where the climber stood on a ledge.
  let climb = null, up = 0
  // Heights of the last safe stand and of the top of a fall.
  let stood, top, lastX, lastZ, clock = 0
  // Under an overhang the ground there is the top of the rock, but a climber knows better.
  const feet = () => s.climb ? s.climb.y : player.surface(s.x, s.z) + s.jump

  // Written down now and then, not in every frame.
  function write() {
    bag.climbedTo({ wall: climb.best, up: bag.climbs.up + up })
    up = 0
  }
  function finish() {
    if (climb) write()
    climb = null
  }
  // Ladders, masts and trees have holds for hands as well, but this is about rock.
  const strange = limb => limb?.pole || limb?.bark || limb?.hand && (!limb.kind || limb.kind === iron)
  // What climbPlay hears from the walker: hands on a rope, and the body over an edge. Of an edge `limb`
  // tells what it is made of, nothing for anything built.
  function tell(kind, limb) {
    const y = feet(), low = min(y, stood ?? y), begin = () => climb ??= { low, peak: low, high: max(y, stood ?? y), best: 0 }
    if (kind === 'over') {
      if (limb?.kind) begin()
      if (!climb) return
      climb.other ||= limb?.kind === 0
      climb.over = true
      climb.rest = false
      return void (top = stood = undefined)
    }
    if (climb && strange(limb)) climb.other = true
    if (kind !== 'grab') return
    const limbs = s.climb?.limbs ?? []
    if (top - y > fell && !s.tied && limbs.some(limb => limb.hand && (limb.bark || limb.cord))) bag.unlock('caught')
    begin()
    // That holds from the first moment, before a hand has moved.
    climb.other ||= limbs.some(strange)
    // After a fall the way down starts again.
    if (top !== undefined) climb.high = y
    climb.over = climb.rest = false
    // From here on a fall begins where the hands were, not where the boots last stood.
    top = stood = undefined
  }
  function reach(y) {
    if (climb.other) return
    climb.low = min(climb.low, y)
    climb.high = max(climb.high, y)
    up += max(0, y - climb.peak)
    climb.peak = max(y, min(climb.peak, y + sway))
    climb.best = max(climb.best, y - climb.low)
    for (const [metres, id] of heights) if (climb.best >= metres) bag.unlock(id)
    if (climb.high - y >= 8) bag.unlock('downClimb')
  }
  function land(y) {
    if (top - y > 2) bag.climbedTo({ fall: top - y })
  }
  function stand(y) {
    land(y)
    // Down again, on the ground or on some ledge. The rock beside a tree is a climb of its own.
    if (top - y > fell || climb?.other) finish()
    if (climb && !climb.rest) {
      if (climb.over) reach(y)
      if (climb.over && raining(s.weather) && y - climb.low >= 4) bag.unlock('wetRock')
      Object.assign(climb, { rest: true, x: s.x, z: s.z, y })
      write()
    } else if (climb) {
      const near = hypot(s.x - climb.x, s.z - climb.z) < stroll, rise = y - climb.y
      // Between two ledges a jump can be enough.
      if (near && top !== undefined && rise > .6 && rise < hop) {
        reach(y)
        Object.assign(climb, { x: s.x, z: s.z, y })
        write()
      } else if (!near || abs(rise) > 1) finish()
    }
    // A hop onto a block at the foot of a wall is part of the wall, unless one stays up there.
    stood = top !== undefined && y - stood < hop ? min(y, stood) : y
    top = undefined
  }
  return {
    tell,
    step(dt) {
      if (s.mode !== 'walk') return
      // On a sled, on a bench or on a friend nobody climbs or falls.
      const carried = s.ride || s.seat || s.onShoulders
      if (carried || hypot(s.x - lastX, s.z - lastZ) > trip) {
        // The longest falls end flat on the back, and that is a seat as well.
        if (s.seat?.fallen) land(feet())
        finish()
        stood = top = undefined
      }
      lastX = s.x
      lastZ = s.z
      if (carried) return
      if (s.climb) return climb && reach(feet())
      // Over an edge or a fence: neither standing nor falling.
      if (player.climbing) return
      if (s.jump > 0) {
        top = max(top ?? stood ?? -Infinity, feet())
        return
      }
      if ((clock += dt) < .25 && top === undefined && !climb) return
      clock = 0
      const y = feet(), from = bag.walk?.from
      stand(y)
      if (!player.onRoof && !s.swimming && from && hypot(s.x - from[0], s.z - from[1]) > 50) bag.climbedTo({ high: y })
    },
  }
}
