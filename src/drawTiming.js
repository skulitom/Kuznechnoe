import { raining } from './conditions.js'
import { daylightAt } from './daylight.js'
import { inShop } from './marketPlan.js'

// The double only animates during the first three seconds of each ten.
// Rest accelerates the timer, so leave the double out while seated.
export function splinterAge(s) {
  if (!s.splintered || s.mode !== 'walk' || s.target || s.seat) return
  const age = Math.ceil(s.splintered / 10) * 10 - s.splintered
  if (age < 3) return age
}

// Simulation milliseconds. Only a completed paint resets the scene timers.
export function drawTiming(s, world, reduced) {
  let lastFrame = 0, sketchedAt = 0, gesturing = false
  const gesture = () => s.mode === 'walk' && !!(s.restGrip || s.friendMotion)
  let light, shifting = false
  let pendingInfo = false, informedAt = -Infinity
  return {
    get lastFrame() { return lastFrame },
    labelsDue: time => time - lastFrame > 400,
    animationDue(time) {
      const gap = time - lastFrame
      if (world?.tv.needsFrame && gap > (world.software ? 80 : 20)) return true
      if (s.mode === 'walk' && s.printerUntil > lastFrame &&
          (time >= s.printerUntil || !reduced && gap > (world?.software ? 85 : 32))) return true
      // Quiet software views can otherwise keep their last sky until the
      // next input. Only repaint a changing sky and let input go first.
      if (s.watch && s.mode === 'walk') {
        const interval = shifting || s.skyShift ? (world?.software ? 100 : 32) : 500
        if (gap > interval && (shifting || light !== daylightAt(s)) &&
            !(world?.frames?.overloaded && world.frames.deferBackground(interval))) return true
      }
      if (reduced || (s.mode !== 'aerial' && s.mode !== 'walk')) return false
      // Only request extra frames during a visible gesture. Paint the
      // return to rest once, including on an otherwise static software view.
      if (gesturing && !gesture()) return true
      if (gesture() && gap > (world?.software ? 100 : 32)) return true
      const weatherGap = world?.software ? 85 : 28
      if (splinterAge(s) != null) return gap > weatherGap
      // Once a scene takes longer to draw than its animation interval,
      // avoid starting the next background draw at the first opportunity
      // to open a door or switch on a light. Input bypasses animationDue.
      if (raining(s.weather) || s.weather === 'snow')
        return gap > weatherGap && !(world?.frames?.overloaded && world.frames.deferBackground(weatherGap))
      if (!world?.software) return gap > 65 && !world?.frames?.opening
      if (s.mode !== 'walk' || gap <= 100) return false
      const busy = s.samovarHot || s.teaLiftWarm || inShop(s.x, s.z) || world.movingStreet
      if (!busy && !world.movingWindows) return false
      // Distant curtains and household lights are slow. On an overloaded
      // renderer let the player act before redrawing the whole street for them.
      return !world.frames?.overloaded || !world.frames.deferBackground(!busy && world.frames.newView ? 500 : 100)
    },
    drawn(time, dirty) {
      lastFrame = time
      gesturing = gesture()
      light = s.watch && daylightAt(s)
      shifting = !!s.skyShift
      // Only a change in the view queues a refresh of the street name and links.
      if (dirty) pendingInfo = true
    },
    forceWalkInfo() {
      pendingInfo = true
      informedAt = -Infinity
    },
    walkInfoDue(time, locked) {
      if (!pendingInfo || s.mode !== 'walk' || locked || time - informedAt <= 250) return false
      pendingInfo = false
      informedAt = time
      return true
    },
    // The sketch advances even between paints. Keep its clock current off the map too.
    sketchDelta(time) {
      const seconds = (time - sketchedAt) / 1000
      sketchedAt = time
      return Math.max(0, Math.min(.1, seconds))
    },
  }
}

// Software WebGL can accept several frames before it blocks the page to
// catch up. Leave input and simulation running and submit the latest view
// as soon as the last one is done. Explicit draws (e.g. a manual time step)
// can overtake it, so only the newest completion can open the gate.
export function softwareFrames(now = () => performance.now()) {
  let pending, previous, sky, lastX, lastZ, slow = 0
  let heavy = 0, recovered = 0, starting = false
  let lastYaw, lastPitch, newView = false
  let finished = -Infinity, background = Infinity, inputGap = 0
  function ready(gap) {
    return !pending && now() - finished >= Math.max(gap, inputGap)
  }
  return {
    // Two consecutive software draws below eight frames a second leave
    // little room to render the whole town again in a reflection. Keep
    // the lighter water for this visit so it never flickers in and out.
    get slow() { return slow >= 2 },
    // A full view may take seconds even with the simpler water. Wait
    // for two such draws, then require sustained headroom to go back.
    get overloaded() { return heavy >= 2 },
    get newView() { return newView },
    // The windows can start another slow draw even before the browser
    // captures the mouse. Let the first step or turn go ahead of them.
    startWalk() {
      if (heavy >= 2 && Number.isFinite(finished)) {
        starting = true
        inputGap = now() - finished + 650
      }
    },
    // The first submitted picture, even for a turn in place, ends
    // this reservation. Input never waits for it to expire.
    get opening() { return starting && !ready(0) },
    // A train or a distant animal can otherwise claim the very first tick
    // after every slow draw. Count its usual gap from completion, remembering
    // even a final movement until the next picture. Input never waits here.
    deferBackground(gap) {
      if (ready(gap)) return false
      background = Math.min(background, gap)
      return true
    },
    get backgroundDue() {
      return background !== Infinity && ready(background)
    },
    sent(done, weather, triangles = Infinity, here) {
      newView = !!here && (lastX !== here.x || lastZ !== here.z || lastYaw !== here.yaw || lastPitch !== here.pitch)
      lastYaw = here?.yaw
      lastPitch = here?.pitch
      lastX = here?.x
      lastZ = here?.z
      background = Infinity
      const start = now()
      starting = false
      previous = pending
      pending = done
      sky = weather
      const clear = () => {
        if (pending === done) pending = previous = undefined
        if (previous === done) previous = undefined
      }
      done.then(() => {
        if (pending === done) {
          const end = now(), costly = end - start >= 125
          if (slow < 2) slow = costly ? slow + 1 : 0
          // The foreground pass for a watch says little about the cost
          // of the world behind it. Ignore it in both directions.
          if (triangles >= 20000) {
            if (heavy < 2) heavy = end - start >= 500 ? heavy + 1 : 0
            else {
              recovered = end - start < 175 ? recovered + 1 : 0
              if (recovered >= 8) heavy = recovered = 0
            }
          }
          // A distant animal can otherwise start another multi-second
          // paint before the player has time to react to this one. Leave
          // a fifth of the last draw for input, at most a quarter second.
          inputGap = heavy >= 2 ? Math.min(250, (end - start) / 5) : 0
          finished = costly ? end : -Infinity
        }
        clear()
      }, clear)
    },
    busy(mode, weather, here) {
      if (!pending || mode !== 'walk' && mode !== 'aerial') return false
      // A new sky or a jump across town can start preparing while the
      // old view finishes. They share one slot even on repeated changes.
      if (previous) return true
      if (weather != null && weather !== sky) return false
      // Use the same distance as a jump in fieldView. The walker is a
      // mutable object, so compare with the coordinates at submission.
      if (mode === 'walk' && here && lastX != null &&
          (here.x - lastX) ** 2 + (here.z - lastZ) ** 2 > 24 ** 2) return false
      return true
    },
    shown() { return pending },
  }
}

// The camera can settle after the initial uploads, bringing more shapes
// into view. Wait only for pictures the game already requested. A hidden
// tab may receive no frame callbacks, and an animated view can keep
// revealing new materials indefinitely.
export async function openingView(frames, memory, browser = window) {
  await frames.shown()
  for (let i = 0; i < 4 && !browser.document.hidden; i++) {
    const { geometries, textures } = memory
    await new Promise(resolve => browser.requestAnimationFrame(resolve))
    const drawing = frames.shown()
    if (!drawing) return
    await drawing
    if (memory.geometries === geometries && memory.textures === textures) return
  }
}
