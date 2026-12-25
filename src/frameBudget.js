// Wait for time that no frame needs. A few batches in a row would hold the
// next frame up, so there is one in each pause between two frames. A busy
// page still gets one every tenth of a second. Safari has no such callback.
const spareTime = () => new Promise(resolve => {
  if (globalThis.requestIdleCallback) requestIdleCallback(resolve, { timeout: 100 })
  else setTimeout(resolve, 0)
})

// Let everybody else have a turn between two pieces of loading work: finished
// pictures from the workers, the moving bar and the browser itself. A timer
// would wait at least four milliseconds each time.
let door
const waiting = []
export const breathe = () => new Promise(resolve => {
  if (typeof MessageChannel !== 'function') return void setTimeout(resolve)
  if (!door) {
    door = new MessageChannel()
    door.port1.onmessage = () => waiting.shift()()
  }
  waiting.push(resolve)
  door.port2.postMessage(0)
})

// Do a long piece of loading work with such a turn after every so many milliseconds.
export async function inTurns(steps, pause = breathe, span = 40) {
  for (let end = performance.now() + span; ;) {
    const step = steps.next()
    if (step.done) return step.value
    if (performance.now() < end) continue
    await pause()
    end = performance.now() + span
  }
}

// The same work in one go.
export function atOnce(steps) {
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
  }
}

// Do long work in short batches, with input and drawing in between. What is of no
// use for a while can wait for `wanted` before each of them.
export async function inSlices(steps, wanted = () => {}) {
  while (true) {
    await wanted()
    const spare = (await spareTime())?.timeRemaining() ?? 0
    const end = performance.now() + Math.min(8, Math.max(3, spare / 2))
    do {
      const step = steps.next()
      if (step.done) return step.value
    } while (performance.now() < end)
  }
}

// Something large that is made ahead of time, one step in each pause of a walk. Calling it
// makes the rest at once, for whoever needs it sooner, and returns the result. `make` is a
// generator, `at` the object that tells how far away the thing is going to stand, and `reach`
// from how many metres it is seen.
export function stepwise(make, at, reach = 60) {
  let steps, result, done = false
  function step() {
    const { value, done: last } = (steps ??= make()).next()
    if (last) [result, done, steps] = [value, true]
  }
  function all() {
    while (!done) step()
    return result
  }
  function* ahead() {
    while (!done) {
      step()
      yield
    }
  }
  return Object.assign(all, { at, reach, ahead })
}

// Lower the drawing resolution on a graphics chip that cannot keep up, and
// raise it again when there is room. Only an unbroken run of drawn animation
// frames says anything about speed. A still view is redrawn less often.
export function frameBudget(top, { slow = 35, quick = 18, sample = 40, rest = 30 } = {}) {
  const least = value => Math.min(value, Math.max(0.7, value / 2))
  let ratio = top, floor = least(top)
  let last = null, streak = 0, times = [], trial = null, calm = 0, pause = 0
  // Returns true when the canvas has to change size.
  function frame(consecutive, now) {
    const gap = last == null ? 0 : now - last
    last = now
    // A long gap is loading, a hidden tab or a menu, not a slow frame.
    if (!consecutive || gap <= 0 || gap > 400) {
      streak = 0
      return false
    }
    if (++streak < 5) return false
    times.push(gap)
    if (times.length < sample) return false
    const typical = times.sort((a, b) => a - b)[sample >> 1]
    times = []
    if (trial) {
      const { from, cost } = trial
      trial = null
      // Fewer pixels did not help, so the limit is the processor or a 30 Hz
      // screen. Give the sharpness back and wait longer before each retry.
      if (typical > cost * 0.93) {
        ratio = from
        pause = rest
        rest *= 4
        return true
      }
    }
    if (pause) {
      pause--
      return false
    }
    if (typical > slow && ratio > floor + 0.01) {
      trial = { from: ratio, cost: typical }
      ratio = Math.max(floor, ratio * Math.min(0.9, Math.max(0.7, Math.sqrt(slow / typical))))
      calm = 0
      return true
    }
    // The wide gap between the two limits keeps the size from swinging.
    calm = typical < quick ? calm + 1 : 0
    if (calm > 6 && ratio < top - 0.01) {
      ratio = Math.min(top, ratio * 1.12)
      calm = 0
      return true
    }
    return false
  }
  return {
    frame,
    get ratio() { return ratio },
    // Another monitor or browser zoom starts again at full quality.
    fit(value) {
      if (value === top) return ratio
      top = ratio = value
      floor = least(value)
      trial = null
      times = []
      return ratio
    },
  }
}
