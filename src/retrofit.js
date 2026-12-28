import { foldButton, foldInside } from './foldRoomPlan.js'
import { story } from './gameMode.js'
import { choices } from './offers.js'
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

export const fitLabels = {
  lens: ['Нанести шкалу', 'Etch the lenses'],
  felt: ['Подшить сугробы', 'Sew in the snowdrifts'],
}
export const canFit = (bag, id) => id === 'lens' ? bag.lenses > 0 : id === 'felt' && bag.hasPair(id)

// Keep the shared switch first. Only the player standing on the working
// side of their own running machine can choose the personal upgrade.
export function benchOffer(target, s, eye, bag, available) {
  const { what } = target
  if (what.act !== 'survey' && what.act !== 'fold') return target
  const survey = what.act === 'survey', on = survey ? s.surveyOn : s.foldOn
  const control = { ...target, subject: what, intent: on ? 'stop' : 'start' }
  const id = survey ? 'lens' : 'felt'
  if (!on || workbench(s, eye) !== id || bag.fitted(id)) return control
  if (!canFit(bag, id) || !available()) return { ...control, bench: true }
  return choices([control, { ...target, subject: what, intent: 'retrofit', id }])
}

export const dies = {
  lens: ['Два окуляра. На каждом по три деления.', 'Two eyepieces, three fine ticks on each.'],
  felt: ['По краю подошвы белые стежки. На пятке снежинка.', 'White stitches around a sole. A snowflake at the heel.'],
}

export const improvements = {
  lens: ['Замер расстояния до колец, опор и друзей. Туман и гранит признаны прозрачными.', 'Measures range to rings, posts and friends. Fog and granite are now officially transparent.'],
  felt: ['Норма выдачи — один сугроб на пятку. Смягчают падение даже на камни.', 'Snow allowance · one drift per heel. Softer landings even on rock.'],
}
