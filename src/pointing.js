import { story } from './gameMode.js'
import { heldItem } from './pocket.js'
import { laserLife, laserRange } from './catLaser.js'

export const pointLife = 3, armTime = 2.2
const closing = .5 // seconds for the circle to close on the spot
const skyward = 400 // metres to a circle in the open sky
const raiseTime = .2
const ready = .12 // seconds from one point to the next

function smoothstep(v, a, b) {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// The arm goes up quickly, stays while others look round, and comes down.
export function pointPose(age, reduced, duration = armTime) {
  if (!(age >= 0 && age < duration)) return 0
  return reduced ? 1 : smoothstep(age, 0, raiseTime) * (1 - smoothstep(age, duration - .4, duration))
}
// The circle in units of its final radius, and how clearly it shows.
export function circlePose(age, reduced) {
  if (!(age >= 0 && age < pointLife)) return null
  const left = reduced ? 0 : 1 - Math.min(1, age / closing)
  return { radius: 1 + 3.2 * left ** 3, opacity: (reduced ? 1 : .6 + .4 * smoothstep(age, 0, .08)) * (1 - smoothstep(age, pointLife - .6, pointLife)) }
}

const round = n => Math.round(n * 100) / 100
export function writePoint({ x, y, z, grade }) {
  if (grade === 0 && x == null) return 'beam0'
  return [x, y, z].map(round).join(' ') + (laserRange(grade) ? ' beam' + grade : '')
}
export function readPoint(text) {
  if (text === 'beam0') return { grade: 0 }
  const parts = /^(-?\d{1,5}(?:\.\d{1,2})?) (-?\d{1,4}(?:\.\d{1,2})?) (-?\d{1,5}(?:\.\d{1,2})?)(?: beam([12]))?$/.exec(text)
  if (!parts) return
  const [x, y, z, grade] = parts.slice(1).map(Number)
  if (Math.abs(x) <= 12000 && Math.abs(z) <= 12000 && y >= -200 && y <= 5000) return { x, y, z, ...(grade && { grade }) }
}

// Everyone has one spot at a time. Only circles need a projection.
export function pointPlay({ s, player, sight, busy = () => false, send = () => {}, miss = () => {}, reduced = false }) {
  const marks = new Map(), me = 'me'
  const empty = Object.freeze([])
  const lasers = () => marks.size ? [...marks.values()].filter(m => m.grade) : empty
  const projected = () => !story() || s.neural === true ? [...marks.values()] : lasers()
  const mark = (who, at, seen) => marks.set(who, { ...at, who, age: 0,
    ...(!at.grade && { checked: seen ? 0 : -Infinity, behind: false, seen }) })
  const ground = ({ x, y, z }) => !player.waterAt(x, z) && Math.abs(y - player.surface(x, z)) <= .45
  function stop(who) {
    if (!marks.get(who)?.grade) return
    marks.delete(who)
    if (who === me) send({ grade: 0 })
  }
  // Allow a second click to overtake a slow read without building up a queue.
  let latest, pending = 0, elapsed = ready, raised = 0, laserLift = 0
  // `aim` is a spot on the screen, or nothing for the middle of the view.
  function point(aim, grade = 0) {
    if (s.mode !== 'walk' || !sight || elapsed < ready || pending >= 2) return false
    if (grade !== 0 && (!laserRange(grade) || heldItem(s))) return false
    const ray = sight(aim)
    // Redirect a raised arm without dropping it for a frame. The lowering
    // motion is twice as long as the lift, with the same easing in reverse.
    const old = marks.get(me)
    const age = old?.grade ? old.age + laserLift : old?.raised != null ? old.age + old.raised : 0
    const duration = old?.grade ? laserLife(old.grade) + laserLift : armTime
    raised = latest && raised !== null ? Math.min(raiseTime, raised + elapsed) :
      Math.max(0, Math.min(raiseTime, age, (duration - age) / 2))
    latest = null
    elapsed = 0
    if (!ray.distance?.then) return place(ray, ray.distance, grade)
    latest = { ray, grade }
    pending++
    function finish(distance) {
      pending--
      if (latest?.ray !== ray) return
      latest = null
      if (s.mode === 'walk' && elapsed < pointLife && !(grade && heldItem(s))) place(ray, distance, grade)
    }
    ray.distance.then(finish, () => finish(null))
    return true
  }
  function failed(reason) {
    miss(reason)
    return false
  }
  function place({ from, way }, distance, grade) {
    if (grade && (!Number.isFinite(distance) || distance <= 0)) return failed('ground')
    if (distance == null) return false
    const far = Number.isFinite(distance) ? distance : skyward
    const at = d => ({ x: from.x + way.x * d, y: from.y + way.y * d, z: from.z + way.z * d })
    let hit = at(far)
    if (grade) {
      if (Math.hypot(hit.x - (s.x ?? from.x), hit.z - (s.z ?? from.z)) > laserRange(grade)) return failed('range')
    } else {
      // The bed shows through the water, but it is the lake you point at.
      const level = player.waterAt(hit.x, hit.z)?.level
      if (level > hit.y && from.y > level) hit = at(far * (from.y - level) / (from.y - hit.y))
    }
    // Check the same centimetre-rounded location friends and cats will use.
    const spot = readPoint(writePoint({ ...hit, grade }))
    if (!spot || (grade && !ground(spot))) return grade ? failed('ground') : false
    // The sightline already established visibility from this position.
    mark(me, spot, from)
    if (grade) laserLift = Math.min(raised + elapsed, raiseTime)
    else marks.get(me).raised = raised === null ? null : Math.min(raised + elapsed, raiseTime)
    send(spot)
    return true
  }
  function step(dt) {
    elapsed += dt
    if (s.mode !== 'walk' || elapsed >= pointLife) latest = null
    // A pickup ends the gesture, even if the hit is still on its way.
    // Keep the circle and the pending read. Only a new click raises the arm.
    const mine = marks.get(me)
    if ((latest || mine) && heldItem(s)) {
      raised = null
      if (latest?.grade) latest = null
      if (mine?.grade) stop(me)
      else if (mine) mine.raised = null
    }
    if (!marks.size) return !!(latest || mine)
    for (const [who, m] of marks) if ((m.age += dt) >= (laserLife(m.grade) || pointLife)) marks.delete(who)
    return true
  }
  return {
    point, step,
    cancel() {
      latest = null
      stop(me)
    },
    receive(at, slot) {
      if (at.grade === 0) return stop(slot)
      if (!at.grade || (laserRange(at.grade) && ground(at))) mark(slot, at)
    },
    forget: slot => { marks.delete(slot) },
    clear() {
      latest = null
      elapsed = ready
      marks.clear()
    },
    get marks() { return projected() },
    get lasers() { return lasers() },
    // Where an arm points and how far it is raised.
    arm(who = me) {
      // Raise the arm along the click ray immediately. Only the precise
      // hit on the surface gets a circle or is sent to friends.
      if (who === me && latest) {
        if (raised === null) return null
        const { ray: { from, way }, grade } = latest
        return { x: from.x + way.x * skyward, y: from.y + way.y * skyward, z: from.z + way.z * skyward,
          lift: pointPose(Math.min(raised + elapsed, raiseTime), reduced), ...(grade && { grade }) }
      }
      const m = marks.get(who)
      if (!m || m.raised === null) return null
      const offset = m.grade && who === me ? laserLift : m.raised ?? 0
      const lift = pointPose(m.age + offset, reduced, m.grade ? laserLife(m.grade) + offset : armTime)
      return lift ? { x: m.x, y: m.y, z: m.z, lift, ...(m.grade && { grade: m.grade }) } : null
    },
    // Your own arm, unless the hand has found something else to do.
    get hand() { return heldItem(s) || s.wave || s.binoculars || busy() ? null : this.arm() },
    status: () => ({ marks: projected().map(({ who, x, y, z, behind, grade }) => ({ who, x, y, z, ...(behind && { behind }), ...(grade && { grade }) })) }),
  }
}
