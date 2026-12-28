import { foodIds } from './foodPlan.js'
import { story } from './gameMode.js'
import { grandmaStops, isGrandmaPosition } from './grandmaPaths.js'
import { partySize } from './partyPlayers.js'

const gestures = ['idle', 'wave', 'knit', 'stir', 'watch', 'listen', 'offer', 'point', 'mend', 'shush', 'stroke', 'sleep', 'taste', 'spoon']
const requests = ['greet', 'show', 'tea', 'help', 'sew', 'pie']
const beat = .2
const angle = a => Math.atan2(Math.sin(a), Math.cos(a))
const round = n => Math.round(n * 1000) / 1000
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const ticket = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => n.toString(16).padStart(2, '0')).join('')
const valid = (act, key, by) => requests.includes(act) && typeof key === 'string' && /^[0-9a-f]{16}$/.test(key) &&
  Number.isInteger(by) && by >= 0 && by < partySize

// Only the host sends frames. A confirmation rides on the gesture it started.
// Keep both well below the 440 character limit, including the home prefix.
function frame(p, receipt = []) {
  return JSON.stringify([p.stop, round(p.x), round(p.z), round(angle(p.yaw)), round(p.turn), round(p.tilt),
    round(p.walk), round(angle(p.stride)), p.act, round(p.progress), p.cup, round(p.time), ...receipt])
}

function level(p, outing) {
  return isGrandmaPosition(p) ? grandmaStops[p.stop].y : outing?.height(p)
}
function readFrame(text, outing) {
  if (typeof text !== 'string' || text.length > 256) return
  let list
  try { list = JSON.parse(text) } catch { return }
  if (!Array.isArray(list) || list.length !== 12 && list.length !== 15) return
  const [stop, x, z, yaw, turn, tilt, walk, stride, act, progress, cup, time, reply, key, by] = list
  if (act === 'spoon' && (!cup || stop !== 'kettle' || distance({ x, z }, grandmaStops.kettle) > .012)) return
  if (act === 'taste' && cup || reply === 'pie' && act !== 'taste') return
  if (act === 'stroke' && (stop !== 'cat' || distance({ x, z }, grandmaStops.cat) > .005)) return
  if (act === 'sleep' && (stop !== 'quilt' || distance({ x, z }, grandmaStops.quilt) > .005 ||
      Math.abs(angle(yaw - grandmaStops.quilt.yaw)) > .005 || walk || cup)) return
  const leg = outing?.way(stop), y = level({ x, z, stop }, outing)
  const validAct = leg ? act === (leg.gathering ? 'gather' : 'idle') : gestures.includes(act)
  if (!Number.isFinite(y) || !validAct || typeof cup !== 'boolean' ||
      ![yaw, turn, tilt, stride].every(n => Number.isFinite(n) && Math.abs(n) <= 3.142) ||
      ![walk, progress].every(n => Number.isFinite(n) && n >= 0 && n <= 1) ||
      !Number.isFinite(time) || time < 0 || time > 1e9 || list.length === 15 && !valid(reply, key, by)) return
  return { pose: { stop, x, z, y, yaw, turn, tilt, walk, stride, act, progress, cup, time }, reply, key, by }
}

// When a frame spans a bend, finish the old aisle before following the next.
// In particular, a guest promoted to host always starts on a legal segment.
function glide(pose, next, outing) {
  const from = { ...pose }, via = grandmaStops[from.stop] ?? outing?.way(from.stop)
  const bend = from.stop !== next.stop && !Number.isFinite(level({ ...from, stop: next.stop }, outing))
  const first = bend ? distance(from, via) : 0
  const length = first + distance(bend ? via : from, next)
  if (next.act === 'sleep' && from.act !== 'sleep' || length > .7 || bend && !Number.isFinite(level({ ...via, stop: next.stop }, outing))) {
    Object.assign(pose, next)
    return
  }
  let age = 0
  const progress = next.progress - from.progress
  return dt => {
    age += dt
    if (age >= beat) {
      Object.assign(pose, next)
      return true
    }
    const t = age / beat, d = t * length
    const [a, b, u] = d < first ? [from, via, d / first] :
      [bend ? via : from, next, length > first ? (d - first) / (length - first) : 1]
    pose.stop = d < first ? from.stop : next.stop
    pose.x = a.x + (b.x - a.x) * u
    pose.z = a.z + (b.z - a.z) * u
    pose.y = level(pose, outing)
    pose.yaw = from.yaw + angle(next.yaw - from.yaw) * t
    pose.stride = from.stride + angle(next.stride - from.stride) * t
    for (const k of ['turn', 'tilt', 'walk', 'time']) pose[k] = from[k] + (next[k] - from[k]) * t
    if (next.act === 'sleep') pose.progress = from.progress + progress * t
    else pose.progress = from.act === next.act ? (from.progress + (progress < -.5 ? progress + 1 : progress) * t) % 1 : next.progress
  }
}

// The household already keeps one row per resident object for visits, a
// new morning and returning from a friend's town. Only a destination belongs
// in that row. Saving every change of expression would dirty an idle town.
export function grandmaSync({ guest = () => false, friends = () => [], send = () => {}, ask = () => false,
  slot = () => 0, pose, outing, simulate, perform, acknowledge, reset, resume = () => {} }) {
  let interpolation, pending, listeners = 0, wait = 0
  const heard = new Map()
  function clear() {
    interpolation = pending = null
    listeners = wait = 0
    heard.clear()
  }
  function fresh() {
    clear()
    reset()
  }
  function adopt() {
    clear()
    resume()
  }
  function match(text) {
    if (!story() || typeof text !== 'string') return false
    const asleep = text === 'asleep'
    if (asleep) text = 'quilt'
    const leg = outing?.way(text)
    if (leg || Object.hasOwn(grandmaStops, text)) {
      // Rejoining the same walk can repeat the destination half way down
      // an aisle. Wait for the next live frame before taking a step.
      if (guest() && pose.stop === text && asleep === (pose.act === 'sleep') && Number.isFinite(level(pose, outing))) {
        clear()
        return true
      }
      fresh()
      const { x, z, yaw } = leg ?? grandmaStops[text]
      Object.assign(pose, { x, z, yaw, stop: text })
      pose.y = level(pose, outing)
      if (text !== 'kettle' && pose.act === 'spoon') pose.act = 'idle'
      if (asleep) Object.assign(pose, { act: 'sleep', progress: 1, cup: false })
      if (leg) Object.assign(pose, { cup: false, act: leg.gathering ? 'gather' : 'idle', progress: text === 'lift' ? .5 : 0 })
      resume()
      return true
    }
    if (!guest()) return false
    const next = readFrame(text, outing)
    if (!next) return false
    interpolation = glide(pose, next.pose, outing)
    pose.act = next.pose.act
    pose.cup = next.pose.cup
    if (pending && pending.key === next.key && pending.act === next.reply && next.by === slot() && performance.now() < pending.until) {
      pending = null
      acknowledge(next.reply)
    }
    return true
  }
  const waiting = () => !!pending && performance.now() < pending.until
  function use(act) {
    if (!story() || !requests.includes(act)) return false
    if (!guest()) {
      if (!perform(act, null, slot())) return false
      acknowledge(act)
      if (friends().length) send(frame(pose))
      wait = beat
      return true
    }
    if (waiting()) return false
    const key = ticket()
    pending = { act, key, until: performance.now() + 4000 }
    if (ask(act + ' ' + key)) return true
    pending = null
    return false
  }
  function requested(text, visitor, by) {
    if (!story() || guest() || !visitor || visitor.hid || visitor.busy === 'away' || by === slot() ||
        typeof text !== 'string' || text.length > 24) return false
    const [act, key, extra] = text.split(' ')
    if (extra !== undefined || !valid(act, key, by) || heard.get(by) === key) return false
    // Together supplies the slot and the latest validated feet. Only the
    // item actually held can be shown, regardless of what a guest asks for.
    const food = Number.isInteger(visitor.food) ? foodIds[visitor.food] : undefined
    if (!perform(act, { ...visitor, food }, by)) return false
    heard.set(by, key)
    send(frame(pose, [act, key, by]))
    wait = beat
    return true
  }
  function step(dt) {
    if (!story()) return false
    if (guest()) {
      if (!interpolation) return false
      if (interpolation(dt)) interpolation = null
      return true
    }
    const was = pose.stop, asleep = pose.act === 'sleep', tucked = pose.progress === 1
    const active = simulate(dt)
    let near = 0
    if (active) for (const p of friends()) {
      if (p.busy !== 'away' && distance(p, pose) < 30) near |= 1 << p.slot
    }
    wait -= dt
    // A walker who stayed home still needs the result of an outing, and
    // can become host while Grandma is on the other side of the yard.
    const leg = outing?.way(pose.stop)
    const changed = was !== pose.stop && (leg || outing?.way(was))
    const bedtime = asleep !== (pose.act === 'sleep') || asleep && !tucked && pose.progress === 1
    const landmark = bedtime || changed && (!near || !leg || leg.gathering)
    if (near && (near !== listeners || wait <= 0) || landmark && friends().length) {
      send(frame(pose))
      wait = beat
    }
    listeners = near
    return active
  }
  return { row: () => pose.act === 'sleep' ? 'asleep' : pose.stop, fresh, match, requested, adopt, step, use, waiting }
}
