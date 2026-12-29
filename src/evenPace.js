import { betweenCycles } from './cyclePose.js'

// Friends walk on this screen as evenly as on their own. Every step says when it was taken, by the
// friend’s own clock, and is shown a moment late, so that the next one is already here when it is
// needed. How late depends on how unevenly the steps have been arriving. Nobody walks on by guess.
const { min, max, abs, atan2, sin, cos, hypot } = Math
// The last steps, at least those of this many milliseconds, tell how late to be, and it is never
// more than this after the quickest of them.
const remembered = 48, memory = 1600, latest = 260
// Whoever goes further than this in one step has been taken there, and does not run.
const leap = 7.5, fastest = 20
const wrap = 100000
const between = ['x', 'y', 'z', 'pitch', 'crouch', 'depth']
// These belong to the place of the body. Whatever else friends do is seen as soon as it is known.
const bodily = ['jumping', 'flip', 'swimming', 'climbing', 'hang', 'grip', 'weak', 'sliding', 'onShoulders', 'seatYaw', 'lying', 'woken', 'sweep', 'cycle']
const far = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z)
// A few lost frames can look like a rest, especially for someone turning on the spot.
// Count a short gap as movement if the same part of the pose is still changing.
const inPlace = ['yaw', 'pitch', 'crouch', 'depth'], phases = ['flip', 'sweep']
function continued(before, last, p, gap, way) {
  if (!before) return false
  const pace = far(before.p, last.p) / max(1, last.t - before.t)
  // The height of a new jump says nothing about how far they walked.
  const along = p.jumping && !last.p.jumping ? hypot(p.x - last.p.x, p.z - last.p.z) : way
  if (pace > (gap > latest ? .0004 : 0) && along > .5 * pace * gap) return true
  if (gap > latest) return false
  return inPlace.some(key => before.p[key] !== last.p[key] && last.p[key] !== p[key]) ||
    phases.some(key => last.p[key] != null && p[key] != null && last.p[key] !== p[key])
}
// What is new about somebody does not move them. `onMe` is from src/carrying.js.
export function stay(from, to) {
  for (const key of [...between, 'yaw', ...bodily, 'onMe']) to[key] = from[key]
}
// Sitting or lying down takes no steps, and neither does being taken somewhere, however long they
// had been standing before.
const leaps = (a, b, time) => (a.seatYaw == null) !== (b.seatYaw == null) || a.cycle?.id !== b.cycle?.id || !a.lying !== !b.lying || far(a, b) > max(leap, fastest * min(1, time / 1000))
// How fast time passes for somebody who is so many milliseconds behind. A little is made up unseen.
const haste = behind => behind < 0 ? max(.85, 1 + behind / 700) : 1 + min(.1, behind / 1200) + min(2, max(0, behind - 150) / 250)

export function evenPace() {
  const steps = [], needs = [], lags = []
  let clock = 0, wait = 0, usual = 40, heard = 0, seen = 0
  const clear = () => { steps.length = needs.length = lags.length = 0 }

  // `t` is when the friend was there and `now` when we heard of it, in milliseconds. `shown` is
  // how they are drawn at the moment. Says whether their pace can be evened out.
  function hear(p, t, now, shown) {
    // Older pages do not say when, and mounted riders already follow a shared moving board.
    if (t === undefined || p.ride != null || p.play) return clear(), false
    const last = steps.at(-1)
    let start = last, at = t, gap = usual
    if (last) {
      at = last.t + ((t - last.t) % wrap + 1.5 * wrap) % wrap - wrap / 2
      gap = max(1, at - last.t)
      // The same moment once more, said again in case it got lost, or because they turned between two pictures.
      if (at === last.t) return last.p = p, true
      // Whoever stands still says so again now and then. If that got lost and comes late, nobody has waited for it.
      if (now - at > wait && [...between, 'yaw', ...bodily].every(key => p[key] === last.p[key])) return true
    }
    if (!last || abs(gap - now + heard) > 1500) {
      // The first step, or a clock that has started anew. They go on from where they are drawn.
      gap = max(usual, min(600, shown ? 100 * far(shown, p) : 0))
      clear()
      steps.push(start = { t: clock = at - gap, p: shown ? { ...shown } : p })
    } else {
      const often = gap < 250 ? usual + (gap - usual) * .1 : usual
      if (gap > 1.7 * usual) {
        // The first step after a rest may be missing, e.g. the start of a jump.
        // Allow time for the distance covered, without replaying the rest as motion.
        const way = far(last.p, p), taken = leaps(last.p, p, gap)
        const span = taken || way > leap ? usual : max(usual, 100 * way)
        if (gap > 1.7 * span && (taken || !continued(steps.at(-2), last, p, gap, way))) {
          steps.push(start = { t: at - span, p: last.p })
          gap = span
        }
      }
      usual = often
    }
    at = start.t + gap
    steps.push({ t: at, p })
    heard = now
    lags.push(now - at)
    needs.push(now - start.t)
    while (needs.length > max(remembered, memory / usual)) {
      needs.shift()
      lags.shift()
    }
    // And a little to spare.
    wait = min(max(...needs) + 6, min(...lags) + latest)
    // This one came too late, and they have waited where they were.
    clock = min(clock, start.t)
    // Nobody looks.
    if (steps.length > 90) steps.splice(0, steps.length - 90)
    return true
  }

  // Moves somebody on, `dt` seconds after the last time, and says whether it could be done.
  function step(dt, now, p) {
    if (!steps.length) return false
    // A slow page moves on by a tenth of a second at the most, but friends do not wait for it.
    const passed = dt < .099 ? 1000 * dt : max(100, now - seen), end = steps.at(-1).t, due = now - wait, behind = due - clock
    if (dt) seen = now
    clock = behind > 1500 ? due : clock + passed * haste(behind)
    if (clock > end) clock = max(end, min(clock, due))
    while (steps.length > 2 && steps[1].t <= clock) steps.shift()
    const [{ t, p: a }, { t: next, p: b }] = steps, part = min(1, max(0, (clock - t) / (next - t)))
    const f = part < 1 && leaps(a, b, next - t) ? 0 : part
    // The feet leave the ground as soon as the jump starts, and land at the end.
    const on = f === 1 || f > 0 && !a.jumping && b.jumping ? b : a
    for (const key of between) p[key] = a[key] + (b[key] - a[key]) * f
    p.yaw = a.yaw + atan2(sin(b.yaw - a.yaw), cos(b.yaw - a.yaw)) * f
    for (const key of bodily) p[key] = on[key]
    // These phases only exist during their own action. Never blend into a different pose.
    for (const key of phases) if (a[key] != null && b[key] != null) p[key] = a[key] + (b[key] - a[key]) * f
    if (on.cycle && f > 0 && f < 1) {
      const turn = b.seatYaw - a.seatYaw
      p.seatYaw = a.seatYaw + atan2(sin(turn), cos(turn)) * f
      p.cycle = betweenCycles(a.cycle, b.cycle, f)
    }
    // Hands and boots stay on the rock, and hands on the bar, while the body moves past.
    if (on.grip) p.grip = on.grip.map((d, i) => i ? d + 100 * (on[between[(i - 1) % 3]] - p[between[(i - 1) % 3]]) : d)
    if (on.hang) p.hang = [on.hang[0] + on.y - p.y, on.hang[1]]
    return true
  }
  return { hear, step, clear, status: () => ({ wait: wait - min(...lags), usual, steps: steps.length }) }
}
