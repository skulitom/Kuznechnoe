// Rooms, sounds and the map can all be waiting for a pause. Share one
// callback so their timeouts cannot all claim a slice of the same frame.
const idle = []
function askForTime() {
  if (globalThis.requestIdleCallback) requestIdleCallback(resume, { timeout: 100 })
  else setTimeout(resume, 0)
}
function resume(deadline) {
  idle.shift()(deadline)
  if (idle.length) askForTime()
}
const spareTime = () => new Promise(resolve => {
  if (idle.push(resolve) === 1) askForTime()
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
    const deadline = await spareTime()
    // Make a little progress even on a busy page. Without idle callbacks
    // keep the short timer batches used by Safari.
    const span = deadline ? Math.min(8, Math.max(1, deadline.timeRemaining() / 2)) : 3
    const end = performance.now() + span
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

// While the map or pause menu covers a walk, the browser keeps its last picture.
// Give that picture one paint on return, without copying the WebGL buffer.
export function walkPicture() {
  const fields = ['x', 'z', 'yaw', 'pitch', 'fov', 'sunUpper', 'stairStep', 'seat', 'crouch', 'flashlight', 'lightGrade', 'season', 'weather', 'timeOfDay']
  const last = {}
  let ready = false, covered = false
  const settled = s => s.mode === 'walk' && !s.target && !s.binoculars && !s.seatMotion &&
    !s.ride && !s.jump && !s.hang && !s.climb && !s.immersion
  function clear() {
    ready = covered = false
  }
  function cover() {
    covered = ready
  }
  function drawn(s, overWalk) {
    if (s.mode === 'map' && overWalk) return cover()
    clear()
    if (!settled(s)) return
    for (const key of fields) last[key] = s[key]
    ready = true
  }
  function matches(s) {
    return ready && settled(s) && fields.every(key => last[key] === s[key])
  }
  function uncover(s) {
    if (!covered || s.mode === 'map') return false
    covered = false
    return matches(s)
  }
  return { drawn, cover, uncover, clear, matches }
}

// A longer interval can be a suspended tab, even in the middle of a turn.
export const slowStep = ms => ms >= 250 && ms < 10000

// Lower the drawing resolution on a graphics chip that cannot keep up, and
// raise it again when there is room. Only an unbroken run of drawn animation
// frames says anything about speed. A still view is redrawn less often.
export function frameBudget(top, { slow = 24, quick = 18, sample = 24, rest = 40 } = {}) {
  const least = value => Math.min(value, Math.max(0.7, value / 2))
  let ratio = top, floor = least(top)
  const times = []
  let last = null, streak = 0, trial = null, calm = 0, pause = 0, retry = rest
  let allowHalf = true
  let recovery = 12, slowTicks = 0, lastDraw = 0, early = false
  function backOff() {
    pause = retry
    retry = Math.min(rest * 4, retry * 2)
  }
  // Returns true when the canvas has to change size.
  function frame(consecutive, now, fast = false, delayedStep = false, backedUp = false) {
    const gap = last == null ? 0 : now - last
    last = now
    // Ignore isolated waits for a menu or hidden tab. A desktop walk
    // can also take more than 400 ms on every step.
    if (!consecutive || gap <= 0 || gap > 400 && !delayedStep) {
      times.length = streak = slowTicks = 0
      // Let brief pauses in a turn pass without resizing the canvas.
      if ((trial || ratio < top) && now - lastDraw >= 350) {
        const changed = ratio !== top
        // Delay a new trial after a short burst. If the ordinary
        // minimum already helped, keep it available on the next turn.
        if (trial && ratio < trial.from && ratio >= floor) backOff()
        early = false
        trial = null
        ratio = top
        calm = 0
        return changed
      }
      return false
    }
    lastDraw = now
    if (++streak < 5 && !delayedStep) return false
    // Count slower ticks within this sample. A reversal often slows
    // for one tick. A long gap still rules out a short trial.
    if (gap > 100) slowTicks = 2
    else if (!fast) slowTicks++
    times.push(gap)
    // During a sustained run or turn, three missed refreshes in twelve
    // warrant a small trial. Judge it over the same number of frames.
    const sustained = slowTicks === 0 || (slowTicks === 1 && times.length >= 12)
    const short = sustained && !pause && (trial ? trial.motion : ratio === top)
    // With lighter water, five slow steps or three one-second waits
    // justify trying the minimum. A limited queue already has two slow
    // completions, so one more second is enough. Keep all twelve
    // frames for judging the smaller view.
    let minimum = 5
    if (!trial && delayedStep && gap >= 1000) {
      if (backedUp) minimum = 1
      else if (times.every(ms => ms >= 1000)) minimum = 3
    }
    const stalled = trial ? trial.stalled : delayedStep && times.length >= minimum && times.every(slowStep)
    const count = stalled && !trial ? minimum : stalled || short ? 12 : sample
    if (times.length < Math.min(count, sample)) return false
    // Use the median for a stalled walk. A few full-size pictures can
    // still be queued. During ordinary motion the 80th percentile catches
    // one missed refresh in four even with a smooth median.
    const typical = times.sort((a, b) => a - b)[Math.floor((stalled ? .5 : .8) * times.length)]
    times.length = slowTicks = 0
    if (trial) {
      const { from, cost } = trial
      trial = null
      // More pixels brought the stutter back. Keep the last smooth setting
      // and wait for a longer clear run before trying to go up again.
      if (ratio > from) {
        if (typical > slow) {
          ratio = from
          recovery = Math.min(96, recovery * 2)
          return true
        }
        recovery = 12
        if (ratio === top) early = false
      }
      // Fewer pixels did not help, so the limit is the processor or a 30 Hz
      // screen. Give the sharpness back and wait longer before each retry.
      else if (typical > cost * 0.93) {
        // Only the last reduction failed. Keep the ordinary minimum
        // available for the next turn even if half resolution is no help.
        if (ratio < floor) allowHalf = false
        else backOff()
        ratio = from
        if (ratio === top) early = false
        return true
      } else {
        retry = rest
        // The ordinary minimum helped but a typical step still
        // takes a second. Give that same moving view one smaller
        // trial. A stop or an unsuccessful trial restores detail.
        if (allowHalf && stalled && ratio === floor && typical >= 1000) {
          trial = { from: ratio, cost: typical, stalled: true }
          ratio = .5
          return true
        }
      }
    }
    if (pause) {
      pause--
      return false
    }
    if (typical > slow && ratio > floor + 0.01) {
      const motion = short && ratio === top
      trial = { from: ratio, cost: typical, motion, stalled }
      if (motion || stalled) early = true
      const scale = motion ? .9 : Math.min(.9, Math.max(.7, Math.sqrt(slow / typical)))
      ratio = stalled ? floor : Math.max(floor, ratio * scale)
      calm = 0
      return true
    }
    // The wide gap between the two limits keeps the size from swinging.
    calm = typical < quick ? calm + 1 : 0
    if (calm >= (early && recovery === 12 ? 3 : recovery) && ratio < top - 0.01) {
      trial = { from: ratio }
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
      allowHalf = true
      last = trial = null
      times.length = streak = slowTicks = calm = pause = 0
      early = false
      retry = rest
      recovery = 12
      return ratio
    },
  }
}

// A modal leaves only the edges of the landscape visible. On a phone
// five updates per second keep those edges alive without spending a full
// frame on them for every scroll. Never throttle a map or a panorama.
export function behindDialog() {
  let next = 0
  return (time, mode, covered, panelFirst = false) => {
    if (!covered || (mode !== 'walk' && mode !== 'aerial')) {
      next = 0
      return false
    }
    if (time < next) return true
    // When the panel and the landscape compete for the same slow
    // renderer, give the panel the first interval to appear.
    const opening = !next
    next = time + 200
    return opening && panelFirst
  }
}
