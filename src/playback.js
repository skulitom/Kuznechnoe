// A friend's steps, shown as evenly as they were made. Each step says when it was made by the
// clock of its own page, so neither the timer it waited for nor the network shows in the walk.
// Steps from older pages say nothing, and count from when they arrive.
export function playback() {
  // `every` is the usual time between two steps, and `behind` how late they are shown: usually
  // just late enough for the next step to be there.
  let steps = [], every = 40, behind, head = 0, heard = 0
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
  return {
    get every() { return every },
    hear({ x, y, z, yaw, t }, now) {
      const last = steps.at(-1), at = t ?? now, gap = last ? at - last.at : 0, step = { x, y, z, yaw, at }
      // Whoever is suddenly somewhere else does not fly there.
      const near = last && Math.hypot(x - last.x, y - last.y, z - last.z) < 7.5
      if (near && gap > 0 && gap < 400) {
        every += (gap - every) * .12
        // After a stall many come at once. Only the first counts, and not as much as it was late.
        const late = Math.min(60, now - last.at - behind)
        if (now - heard > 8) behind += late * (late > 0 ? .2 : .07)
        heard = now
        steps.push(step)
        while (steps.length > 2 && (steps[1].at < head || steps.length > 20)) steps.shift()
        return
      }
      // Off again after a rest, or from a page that was refreshed.
      const from = at - every
      steps = [{ ...near ? last : step, at: from }, step]
      if (!(Math.abs(now - from - behind) < 300)) behind = now - from
      head = Math.min(from, now - behind)
    },
    // Where to draw them now. Without news they stay at the last step, and never go beyond it.
    at(dt, now) {
      if (!steps.length) return
      head += dt * 1000
      const off = now - behind - head
      head += Math.abs(off) > 400 ? off : off * (1 - Math.exp(-3 * dt))
      const i = steps.findIndex(s => s.at > head)
      if (i < 1) {
        const { x, y, z, yaw } = steps.at(i)
        return { x, y, z, yaw }
      }
      const a = steps[i - 1], b = steps[i], f = (head - a.at) / (b.at - a.at)
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, yaw: a.yaw + wrap(b.yaw - a.yaw) * f }
    },
  }
}
