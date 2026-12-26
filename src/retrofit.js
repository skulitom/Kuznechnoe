import { foldButton, foldInside } from './foldRoomPlan.js'
import { story } from './gameMode.js'
import { surveyPoint, surveyTurn } from './surveyPlan.js'

// The switch is shared. Each walker fits their own equipment, without
// emptying the bench for the next person.
export function workbench(s, eye) {
  if (!story() || s.mode !== 'walk' || s.jump || s.swimming || s.seat || s.ride || s.climb) return
  if (s.foldOpen && s.foldOn && foldInside(s.x, s.z) && s.z < foldButton.z &&
      Math.hypot(s.x - foldButton.x, s.z - foldButton.z, eye() - foldButton.y) < 2.6) return 'felt'
  if (!s.surveyOn) return
  const x = s.x - surveyPoint.x, z = s.z - surveyPoint.z
  if (x * Math.sin(surveyTurn) + z * Math.cos(surveyTurn) > 0 &&
      Math.hypot(x, z, eye() - surveyPoint.y) < 2.6) return 'lens'
}

export function fitAt(s, eye, bag, id) {
  return !!id && workbench(s, eye) === id && bag.retrofit(id)
}

export const improvements = {
  lens: ['Сквозь туман и гранит видны расстояния до колец, опор и друзей.', 'Read the distance to rings, posts and friends through fog and granite.'],
  felt: ['Под каждой пяткой по сугробу. Смягчают падение даже на камни.', 'A snowdrift under each heel. Softens a fall even on rock.'],
}
