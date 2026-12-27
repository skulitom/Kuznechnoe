import './compass.css'
import { tr } from './language.js'
import { story } from './gameMode.js'

const { PI, round } = Math
const wide = 2 // pixels for a degree

// The names of the directions, clockwise from north, an eighth of a turn apart.
export const winds = () => tr('С СВ В ЮВ Ю ЮЗ З СЗ', 'N NE E SE S SW W NW').split(' ')
// Where a view faces, in degrees clockwise from north.
export const bearing = yaw => ((-yaw * 180 / PI) % 360 + 360) % 360

// A narrow strip in the middle of the top edge, so that nobody has to look into a corner for it. It
// says which way one faces. Nothing on it marks a friend or a place: those are found by the map.
export function compass(root) {
  root.innerHTML = '<div></div><i></i>'
  const [strip] = root.children
  let place, uncertain = false
  return {
    // Once round and a quarter more at either end, which is further than one sees at a time.
    print() {
      const names = winds()
      strip.innerHTML = Array.from({ length: 13 }, (_, i) => `<b style="left:${90 * (i - 2)}px">${names[(i + 6) % 8]}</b>`).join('')
    },
    turn(yaw, disoriented = 0, reduced = false) {
      const drifting = disoriented > 0 && story()
      if (drifting !== uncertain) {
        uncertain = drifting
        root.classList.toggle('uncertain', uncertain)
      }
      // Only the strip loses north. A fixed half-wind replaces the slow
      // swing with reduced motion. The map and the walker keep true yaw.
      if (uncertain) yaw += reduced ? PI / 8 :
        PI / 6 * Math.cos(disoriented * PI / 5) * Math.min(1, disoriented / 4)
      const next = round(4 * wide * bearing(yaw)) / 4
      if (next === place) return
      place = next
      strip.style.transform = `translateX(${-next}px)`
    },
  }
}
