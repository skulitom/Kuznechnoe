import { dialId } from './dialPlan.js'
import { strandKind } from './strandTools.js'
import { foldRoom } from './foldRoomPlan.js'
import { mapperId } from './mapperPlan.js'
import { isMushroom, poisonous } from './mushroomPlan.js'
import { pickerLine } from './pickerLines.js'

const { hypot, abs, sin, cos, atan2, min } = Math
export const pickerGlade = [587.4, -106.6]
export const pickerGladeAt = (x, z) => hypot(x - pickerGlade[0], z - pickerGlade[1]) < .85
export const stash = [567.96, -121.41]
function station(x, z, yaw, [tx, tz], side) {
  return { x, z, yaw, turn: atan2(tx - x, tz - z), board: { x: x + side * .94 * cos(yaw), z: z - side * .94 * sin(yaw) } }
}
const roadside = station(589, -109, 2.05, stash, -1)
const pond = station(560, -121.6, -1.26, [560, -135], 1)
export const watchPost = season => season === 3 ? pond : roadside
const instrument = (id, season) => (season === 0 || season === 3) && (id === dialId || id === mapperId)
const accepts = (id, season) => isMushroom(id) && !poisonous(id) || instrument(id, season) || !!strandKind(id)

// The walkers' hands are already visible to everyone. Resolve simultaneous
// offers in slot order, independent of which side of the walk draws the scene.
export function pickerPlay(ground, still = false) {
  const pose = { interest: 0, point: 0, visible: false }
  const spoken = new Set()
  let held, age = 0, linger = 0, clock = 0
  function step(s, dt, slot, others, sound, speak) {
    const at = watchPost(s.season)
    const distance = abs(s.x - at.x) < 58 ? hypot(s.x - at.x, s.z - at.z) : Infinity
    const near = s.mode === 'walk' && distance < 58
    // Opening the map or backing up to read the board is still the same visit.
    if (spoken.size && (distance > 10 || at !== pose.at)) spoken.clear()
    if (!near && !pose.visible) return false
    if (!near || !pose.visible || at !== pose.at) {
      held = pose.item = undefined
      age = linger = pose.point = pose.interest = 0
      pose.at = at
      pose.yaw = at.yaw
      if (!near) {
        const previous = pose.visible
        pose.visible = false
        return previous
      }
      pose.y = ground(at.x, at.z)
    }
    pose.visible = true
    let visitor, offer, rank = Infinity, closest = 4
    function see(p, who, d = hypot(p.x - at.x, p.z - at.z)) {
      if (d > 4 || abs((p.y ?? pose.y) - pose.y) > 2.5) return
      if (d < closest) {
        visitor = p
        closest = d
      }
      if (d <= 3.35 && who < rank && accepts(p.food, s.season)) {
        offer = p
        rank = who
      }
      return true
    }
    const close = see(s, slot, distance)
    for (const p of others) see(p, p.slot)
    if (offer) {
      linger = 2.8
      if (held !== offer.food) {
        age = 0
        held = pose.item = offer.food
        sound('pickup', at)
      }
    } else if ((linger -= dt) <= 0) {
      age = 0
      held = pose.item = undefined
    }
    const pip = held && age < 1.35 && age + dt >= 1.35
    if (pip) sound('pip', at)
    if (held) age += dt
    // Don't ask for a specimen already on its way into reach. A companion
    // can still hear the answer from a little farther down the path.
    const greet = close && !spoken.size && !held && !accepts(s.food, s.season)
    if (speak && (greet || pip && distance <= 10 && abs((s.y ?? pose.y) - pose.y) <= 4)) {
      const cue = pickerLine(s.season, held, s.foldOn)
      if (!spoken.has(cue)) {
        spoken.add(cue)
        speak(cue)
      }
    }
    const turn = age >= 1.35, look = offer ?? visitor
    const face = look ? atan2(look.x - at.x, look.z - at.z) : at.yaw
    const bearing = atan2(foldRoom.x - at.x, foldRoom.z - at.z)
    const aim = !turn ? face : !strandKind(held) ? at.turn : s.foldOn ? face : bearing
    const diff = aim - pose.yaw, shift = still ? 1 : min(1, dt * 5)
    pose.yaw += atan2(sin(diff), cos(diff)) * shift
    pose.interest += (Number(!!look && !held) - pose.interest) * shift
    pose.point += (Number(turn) - pose.point) * shift
    if (!still) clock += dt
    pose.time = clock
    return true
  }
  return { pose, step }
}
export function pickerBlocks(season, x, z, from) {
  const at = watchPost(season)
  if (abs(x - at.x) > 1.5 || abs(z - at.z) > 1.5) return false
  // A change of season must never leave somebody pinned in place.
  const closer = (p, r) => hypot(x - p.x, z - p.z) < r && (!from || hypot(from.x - p.x, from.z - p.z) >= r)
  return closer(at, .48) || closer(at.board, .36)
}
