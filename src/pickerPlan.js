import { dialId } from './dialPlan.js'
import { hookId, strandKind, wireId } from './strandTools.js'
import { foldRoom } from './foldRoomPlan.js'
import { mapperId } from './mapperPlan.js'
import { goodMushrooms, isMushroom, poisonous } from './mushroomPlan.js'
import { choices } from './offers.js'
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
const reach = 3.35

// The walkers' hands are already visible to everyone. Resolve simultaneous
// offers in slot order, independent of which side of the walk draws the scene.
export function pickerPlay(ground, still = false) {
  const pose = { interest: 0, point: 0, visible: false }
  const spoken = new Set()
  let showing, held, age = 0, linger = 0, clock = 0
  // Only the story has a picker. He already notices a specimen in a
  // visitor's hand. Don't interrupt it or advertise the same reply again.
  function target(s, bag, eye, offBy, available) {
    if (!pose.visible || pose.item || showing || s.mode !== 'walk' || s.seat || s.jump || s.seatMotion) return
    const post = watchPost(s.season)
    const d = hypot(s.x - post.x, s.z - post.z)
    if (post !== pose.at || d > reach || accepts(s.food, s.season) || abs(eye() - pose.y - 1.35) > 1.6) return
    const at = { x: post.x, y: pose.y + 1.26, z: post.z }
    const angle = offBy(at)
    if (angle > .08 + atan2(.36, d) || !available()) return
    const list = [], seen = new Set(spoken)
    function add(id) {
      if (!accepts(id, s.season) || !bag.portions(id) || bag.lent.has(id)) return
      const cue = pickerLine(s.season, id, s.foldOn)
      if (seen.has(cue)) return
      seen.add(cue)
      list.push({ kind: 'specimen', what: id, at, off: min(angle, .12), subject: post, intent: cue + '-' + id })
    }
    // He asks for a device first in the cold months. Edible mushrooms
    // give the same answer as one another, so prefer the player's choice.
    add(dialId)
    add(mapperId)
    const ready = bag.rememberedItem('mushrooms')
    if (isMushroom(ready)) add(ready)
    for (const id of goodMushrooms) add(id)
    add(hookId)
    add(wireId)
    return choices(list)
  }
  function show(id, release) {
    showing = { id, release, left: 2 }
  }
  function step(s, dt, slot, others, sound, speak) {
    const at = watchPost(s.season)
    const distance = abs(s.x - at.x) < 58 ? hypot(s.x - at.x, s.z - at.z) : Infinity
    const near = s.mode === 'walk' && distance < 58
    if (showing && (!near || distance > reach || s.food !== showing.id || (showing.left -= dt) <= 0)) {
      const { id, release } = showing
      showing = undefined
      release(id)
    }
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
      if (d <= reach && who < rank && accepts(p.food, s.season)) {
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
  return { pose, step, target, show }
}
export function pickerBlocks(season, x, z, from) {
  const at = watchPost(season)
  if (abs(x - at.x) > 1.5 || abs(z - at.z) > 1.5) return false
  // A change of season must never leave somebody pinned in place.
  const closer = (p, r) => hypot(x - p.x, z - p.z) < r && (!from || hypot(from.x - p.x, from.z - p.z) >= r)
  return closer(at, .48) || closer(at.board, .36)
}
