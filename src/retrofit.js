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

export const dies = {
  lens: ['Два окуляра. На каждом по три деления.', 'Two eyepieces, three fine ticks on each.'],
  felt: ['По краю подошвы белые стежки. На пятке снежинка.', 'White stitches around a sole. A snowflake at the heel.'],
}

export const improvements = {
  lens: ['Замер расстояния до колец, опор и друзей. Туман и гранит признаны прозрачными.', 'Measures range to rings, posts and friends. Fog and granite are now officially transparent.'],
  felt: ['Норма выдачи — один сугроб на пятку. Смягчают падение даже на камни.', 'Snow allowance · one drift per heel. Softer landings even on rock.'],
}
