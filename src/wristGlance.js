import { tr } from './language.js'
import { displayTime, storyDate } from './storyClock.js'

function busy(s) {
  return s.mode !== 'walk' || s.target || s.binoculars || s.wave || s.tear ||
    s.hang || s.climb || s.press || s.ride || s.seat?.cycle || s.guard || s.help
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
  let pose = null, raised = false, height = 0, elapsed = 0

  function clear() {
    raised = false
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
    if (pose?.lift === lift && pose.wrist === wrist && pose.time === reading && pose.day === day) return false
    if (raised && lift === 1 && pose?.lift !== 1 && day && reading !== '--:--') {
      bag.learn?.('watch')
      bag.observeDate?.(day)
    }
    if (!pose || pose.wrist !== wrist || pose.time !== reading || pose.day !== day) {
      label.dataset.wrist = wrist
      time.textContent = wrist === 'empty' ? '' : reading
      time.ariaLabel = day && reading !== '--:--' ? storyDate() + ' · ' + reading : null
      note.textContent = wrist === 'empty' ? tr('Часы в сумке.', 'Watch in your bag.')
        : reading === '--:--' ? tr('Гнездо часов пусто.', 'The hour socket is empty.') : ''
      label.hidden = false
    }
    pose = { lift, wrist, time: reading, day }
    return true
  }
  return {
    get pose() { return pose },
    get active() { return raised || !!pose },
    toggle() { raised = !raised; elapsed = 0 },
    step, clear,
  }
}
