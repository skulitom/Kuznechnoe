// Sample each guest at the end of each step, otherwise they jump a whole
// second on the first one. Count milliseconds to avoid a stray 11th step.
export function catchUp(previous, now, step) {
  for (let left = Math.min(60000, now - previous); left > 0; left -= 100) {
    step(Math.min(100, left) / 1000, now - Math.max(0, left - 100))
  }
}

// Simulation time is in milliseconds. Only a hidden host supplies an extra
// wall clock sample to the systems that normally read their own clock.
export function gameLoop({ s, friends, update, draw, skipDraw, diagnostics, paused = () => false }, browser = window) {
  let time = browser.performance.now(), previous = time, primed = false
  function step(dt, now) {
    time += dt * 1000
    update(dt, time, now)
  }
  function frame(stamp) {
    // An error in one frame mustn't stop all the others.
    browser.requestAnimationFrame(frame)
    if (paused()) {
      diagnostics?.reset()
      previous = stamp
      return
    }
    if (diagnostics?.enabled && (browser.document.hidden || browser.walkProfiler)) diagnostics.reset()
    const profile = browser.walkProfiler ?? (!browser.document.hidden ? diagnostics?.active : null)
    profile?.begin(stamp)
    step(Math.max(0, Math.min(.1, (stamp - previous) / 1000)))
    profile?.updated()
    previous = stamp
    // Input, sound and friends keep running even when the picture can wait.
    if (!skipDraw(stamp)) draw(time)
    profile?.end()
  }
  function background() {
    if (!browser.document.hidden || paused()) return
    const now = browser.performance.now(), since = previous
    previous = now
    if (!friends.others.length || !friends.schedulesBlasts) return
    // Nobody can look for a better hold while away.
    const { arms } = s
    catchUp(since, now, (dt, stamp) => {
      step(dt, stamp)
      if (s.climb) s.arms = Math.max(s.arms, arms)
    })
  }
  return {
    // Set up the opening scene once without starting the clock, polling
    // input on every paint, or queuing more pictures behind the first.
    prime() {
      step(0)
      draw(time)
      primed = true
    },
    start() {
      if (primed) {
        previous = browser.performance.now()
        browser.requestAnimationFrame(frame)
      } else {
        // Manual steps can run while the page is still waiting for the world.
        previous = time
        frame(time)
      }
      browser.setInterval(background, 1000)
    },
    draw: () => draw(time),
    advance(ms) {
      if (paused()) return
      const n = Math.max(1, Math.ceil(ms / 16.667))
      for (let i = 0; i < n; i++) step(ms / (n * 1000))
      draw(time, true)
      previous = browser.performance.now()
    },
  }
}
