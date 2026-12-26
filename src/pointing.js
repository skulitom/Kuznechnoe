import { story } from './gameMode.js'
import { heldItem } from './pocket.js'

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
export function pointPose(age, reduced) {
  if (!(age >= 0 && age < armTime)) return 0
  return reduced ? 1 : smoothstep(age, 0, raiseTime) * (1 - smoothstep(age, armTime - .4, armTime))
}
// The circle in units of its final radius, and how clearly it shows.
export function circlePose(age, reduced) {
  if (!(age >= 0 && age < pointLife)) return null
  const left = reduced ? 0 : 1 - Math.min(1, age / closing)
  return { radius: 1 + 3.2 * left ** 3, opacity: (reduced ? 1 : .6 + .4 * smoothstep(age, 0, .08)) * (1 - smoothstep(age, pointLife - .6, pointLife)) }
}

const round = n => Math.round(n * 100) / 100
export const writePoint = ({ x, y, z }) => [x, y, z].map(round).join(' ')
export function readPoint(text) {
  const parts = /^(-?\d{1,5}(?:\.\d{1,2})?) (-?\d{1,4}(?:\.\d{1,2})?) (-?\d{1,5}(?:\.\d{1,2})?)$/.exec(text)
  if (!parts) return
  const [x, y, z] = parts.slice(1).map(Number)
  if (Math.abs(x) <= 12000 && Math.abs(z) <= 12000 && y >= -200 && y <= 5000) return { x, y, z }
}

// Everyone has one circle at a time. Pointing again moves it.
export function pointPlay({ s, player, sight, busy = () => false, send = () => {}, reduced = false }) {
  const marks = new Map(), me = 'me'
  // The gesture belongs to the walker. The projection belongs to the viewer.
  const projected = () => !story() || s.neural === true ? [...marks.values()] : []
  const mark = (who, at, seen) => marks.set(who, { ...at, who, age: 0, checked: seen ? 0 : -Infinity, behind: false, seen })
  // Allow a second click to overtake a slow read without building up a queue.
  let latest, pending = 0, elapsed = ready, raised = 0
  // `aim` is a spot on the screen, or nothing for the middle of the view.
  function point(aim) {
    if (s.mode !== 'walk' || !sight || elapsed < ready || pending >= 2) return false
    const ray = sight(aim)
    // Redirect a raised arm without dropping it for a frame. The lowering
    // motion is twice as long as the lift, with the same easing in reverse.
    const old = marks.get(me)
    const age = old?.raised != null ? old.age + old.raised : 0
    raised = latest && raised !== null ? Math.min(raiseTime, raised + elapsed) :
      Math.max(0, Math.min(raiseTime, age, (armTime - age) / 2))
    latest = null
    elapsed = 0
    if (!ray.distance?.then) return place(ray, ray.distance)
    latest = ray
    pending++
    function finish(distance) {
      pending--
      if (latest !== ray) return
      latest = null
      if (s.mode === 'walk' && elapsed < pointLife) place(ray, distance)
    }
    ray.distance.then(finish, () => finish(null))
    return true
  }
  function place({ from, way }, distance) {
    if (distance == null) return false
    let far = Number.isFinite(distance) ? distance : skyward
    const at = () => ({ x: from.x + way.x * far, y: from.y + way.y * far, z: from.z + way.z * far })
    // The bed shows through the water, but it is the lake you point at.
    const bed = at(), level = player.waterAt(bed.x, bed.z)?.level
    if (level > bed.y && from.y > level) far *= (from.y - level) / (from.y - bed.y)
    const spot = readPoint(writePoint(at()))
    if (!spot) return false
    // The sightline already established visibility from this position.
    mark(me, spot, from)
    marks.get(me).raised = raised === null ? null : Math.min(raised + elapsed, raiseTime)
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
      if (mine) mine.raised = null
    }
    if (!marks.size) return !!latest
    for (const [who, m] of marks) if ((m.age += dt) >= pointLife) marks.delete(who)
    return true
  }
  return {
    point, step,
    cancel() { latest = null },
    receive: (at, slot) => { mark(slot, at) },
    forget: slot => { marks.delete(slot) },
    clear() {
      latest = null
      elapsed = ready
      marks.clear()
    },
    get marks() { return projected() },
    // Where an arm points and how far it is raised.
    arm(who = me) {
      // Raise the arm along the click ray immediately. Only the precise
      // hit on the surface gets a circle or is sent to friends.
      if (who === me && latest) {
        if (raised === null) return null
        const { from, way } = latest
        return { x: from.x + way.x * skyward, y: from.y + way.y * skyward, z: from.z + way.z * skyward,
          lift: pointPose(Math.min(raised + elapsed, raiseTime), reduced) }
      }
      const m = marks.get(who), lift = m && m.raised !== null ? pointPose(m.age + (m.raised ?? 0), reduced) : 0
      return lift ? { x: m.x, y: m.y, z: m.z, lift } : null
    },
    // Your own arm, unless the hand has found something else to do.
    get hand() { return heldItem(s) || s.wave || s.binoculars || busy() ? null : this.arm() },
    status: () => ({ marks: projected().map(({ who, x, y, z, behind }) => ({ who, x, y, z, ...(behind && { behind }) })) }),
  }
}
