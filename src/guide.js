import { Check, ChevronsDown, ChevronsUp, Navigation2, X } from 'lucide'
import { tr } from './language.js'

const { abs, atan2, hypot, PI, round } = Math

// Where somebody wants to go on foot. `s.goal` is { x, z, name }, with `y` for a place high up or
// deep down, `place` for one from the map and `cat` for a cat, which walks about. There is a
// direction and a distance and nothing else, as on a compass, because finding the way is the game.
const same = (a, b) => a.cat || b.cat || a.place || b.place ? a.cat === b.cat && a.place === b.place : hypot(a.x - b.x, a.z - b.z) < 1
export const leads = (s, goal) => !!s.goal && !!goal && same(s.goal, goal)
// Show the way there. Asked for the same place again, or for nothing, it stops. Gives back
// whether it shows the way now. The name is text, or a pair in Russian and English.
export function lead(s, goal) {
  s.goal = goal && !leads(s, goal) ? { ...goal } : null
  return !!s.goal
}

const near = 20, level = 5
const named = ({ name }) => Array.isArray(name) ? tr(...name) : name
// What the badge shows, in the steps in which it shows it.
export function bearings(s, goal, feet) {
  const dx = goal.x - s.x, dz = goal.z - s.z, far = hypot(dx, dz)
  const rise = Number.isFinite(goal.y) ? goal.y - feet() : 0
  return {
    name: named(goal),
    turn: round((atan2(dx, -dz) + s.yaw) * 180 / PI),
    metres: far < 100 ? round(far) : 10 * round(far / 10),
    mark: rise > level ? 'up' : rise < -level ? 'down' : '',
    // Whoever stands below a cliff has not reached the top of it.
    there: far < near && abs(rise) <= level || far < 3,
  }
}

export function wayfinder({ s, feet, cats = () => [], show, say = () => {} }) {
  let goal = null, wait = 0, bye = 0, patience = 0
  return {
    step(dt) {
      if (bye > 0 && (bye -= dt) <= 0) show(null)
      if ((s.goal ?? null) !== goal) {
        goal = s.goal ?? null
        wait = bye = 0
        // Back from a refresh, a guest only hears from the host what time it is, and so who is out.
        patience = 30
        if (!goal) show(null)
      }
      if (!goal || s.mode !== 'walk') return
      // A cat goes its own way. Once a second is often enough to follow it.
      if (goal.cat && (wait -= dt) <= 0) {
        wait = 1
        const cat = cats().find(c => c.name === goal.cat)
        if (cat) {
          goal.x = cat.x
          goal.z = cat.z
          patience = 0
        } else if (--patience < 0) {
          const name = named(goal)
          s.goal = null
          say(() => name + tr(' сейчас не гуляет', ' has gone home'))
          return
        }
      }
      const now = bearings(s, goal, feet)
      show(now)
      if (!now.there) return
      s.goal = goal = null
      bye = 2.5
    },
  }
}

// The badge at the top left, below those of the friends. Only what changed goes to the page.
export function goalBadge({ root, icon, stop }) {
  const badge = document.createElement('button')
  badge.id = 'goal'
  badge.className = 'glass'
  badge.hidden = true
  badge.innerHTML = `<i class="needle">${icon(Navigation2, 16)}</i><i class="arrived">${icon(Check, 17)}</i><b></b>
    <i class="up">${icon(ChevronsUp, 16)}</i><i class="down">${icon(ChevronsDown, 16)}</i><span></span><i class="stop">${icon(X, 14)}</i>`
  root.append(badge)
  const needle = badge.querySelector('.needle svg'), metres = badge.querySelector('b'), name = badge.querySelector('span')
  let shown = {}
  badge.onclick = stop
  return now => {
    if (!now) {
      badge.hidden = true
      shown = {}
      return
    }
    const words = now.there ? tr('Вы на месте', 'You’re here') : now.metres + tr(' м', ' m')
    if (now.turn !== shown.turn) needle.style.transform = 'rotate(' + now.turn + 'deg)'
    if (words !== shown.words || now.name !== shown.name || now.mark !== shown.mark) {
      metres.textContent = words
      name.textContent = now.name
      badge.dataset.mark = now.mark
      badge.classList.toggle('there', now.there)
      badge.setAttribute('aria-label', now.name + ' · ' + words + ({ up: tr(', выше вас', ', above you'), down: tr(', ниже вас', ', below you') }[now.mark] ?? ''))
      badge.title = now.there ? '' : tr('Больше не показывать дорогу', 'Stop showing the way')
    }
    badge.hidden = false
    shown = { ...now, words }
  }
}
