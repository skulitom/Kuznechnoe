import { tr } from './language.js'
import { displayTime, storyDate } from './storyClock.js'
import { watchLights } from './watchPlan.js'

function busy(s) {
  return s.mode !== 'walk' || s.target || s.binoculars || s.wave || s.tear ||
    s.hang || s.climb || s.press || s.ride || s.seat?.cycle || s.seat?.play || s.guard || s.help
}

// A tap gives enough time to read the watch. Holding T leaves the wrist up.
// This pose is local to the camera. It never swaps out a held item.
export function wristGlance(root, s, bag) {
  const label = document.createElement('output')
  label.id = 'wristGlance'
  const time = document.createElement('time'), note = document.createElement('span')
  time.className = 'spoken'
  label.append(time, note)
  label.hidden = true
  root.append(label)
  let pose = null, raised = false, height = 0, elapsed = 0, seen = 0

  function clear() {
    raised = false
    seen = 0
    height = 0
    pose = null
    label.hidden = true
    return true
  }
  function step(dt, held, reduced, blocked) {
    if (!raised && !pose) return false
    if (blocked || busy(s)) return clear()
    elapsed += dt
    if (elapsed > 3.5 && !held) raised = false
    if (reduced) height = raised ? 1 : 0
    else height = raised ? Math.min(1, height + dt / .34) : Math.max(0, height - dt / .26)
    if (!height && !raised) return clear()
    const lift = height * height * (3 - 2 * height)
    const wrist = bag.wornTools().watch || 'empty', reading = displayTime(s, bag)
    const day = s.watch?.day
    const lights = wrist === 'watch' ? watchLights(s.watch, bag.watchGrade, true) : undefined
    const { beats, tick } = lights ?? {}
    if (pose?.lift === lift && pose.wrist === wrist && pose.time === reading && pose.day === day &&
        pose.beats === beats && pose.tick === tick) return false
    if (raised && lift === 1 && pose?.lift !== 1 && day && reading !== '--:--') {
      bag.learn?.('watch')
      bag.observeDate?.(day)
    }
    // Count a full cycle in view. Toggling the wrist, a cut to the next
    // period or a change of pace during the glance starts a fresh reading.
    if (!raised || lift < 1 || pose?.lift !== 1 || pose.day !== day || pose.beats !== beats ||
        tick === undefined || tick !== pose.tick + 1) seen = 0
    else if (++seen === beats) {
      const borrowed = beats > 1 + bag.watchGrade
      bag.learn?.(borrowed ? 'watch-together' : beats === 3 ? 'watch-three' : 'watch-two')
    }
    if (!pose || pose.wrist !== wrist || pose.time !== reading || pose.day !== day || pose.beats !== beats) {
      label.dataset.wrist = wrist
      time.textContent = wrist === 'empty' ? '' : reading
      time.ariaLabel = day && reading !== '--:--' ? storyDate() + ' · ' + reading : null
      if (beats) time.ariaLabel += beats === 3 ? tr(' · Три деления', ' · Three bars') : tr(' · Два деления', ' · Two bars')
      note.textContent = wrist === 'empty' ? tr('Часы в сумке.', 'Watch in your bag.')
        : reading === '--:--' ? tr('Гнездо часов пусто.', 'The hour socket is empty.') : ''
      label.hidden = false
    }
    pose = { lift, wrist, time: reading, day, ...lights }
    return true
  }
  return {
    get pose() { return pose },
    get active() { return raised || !!pose },
    toggle() { raised = !raised; elapsed = 0 },
    step, clear,
  }
}
