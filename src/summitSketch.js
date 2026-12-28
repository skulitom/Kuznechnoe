import { craftArt } from './craftArt.js'
import { craftStep } from './craftPlan.js'
import { story } from './gameMode.js'
import { openRubbing } from './graphitePage.js'
import { tr } from './language.js'
import { sketches, sketchPairs, sketchProject } from './summitRiddles.js'
import { topOf } from './summitPlan.js'

const partner = id => sketchPairs[sketchProject[id]].find(top => top !== id)

// The phone can point back to the tin. Lifting the sketch takes a visit.
export function sketchLead(id, bag) {
  if (!Object.hasOwn(sketches, id) || bag.knowsRecipe(sketchProject[id])) return ''
  const other = partner(id)
  if (story() && !bag.solvedSketch(id) && !bag.solvedSketch(other) && !bag.signed.has(id)) return ''
  const words = bag.solvedSketch(id) ? tr('Половина рисунка', 'Half a sketch') + ' → ' + tr(...topOf(other).name) :
    bag.solvedSketch(other) ? tr('Вторая половина рисунка', 'Matching half of a sketch') : tr('Пометка карандашом', 'Pencil mark')
  return `<br><strong class="sketchLead">✎ ${words}</strong>`
}

export function sketchSlip(id, bag, open) {
  if (!Object.hasOwn(sketches, id)) return ''
  const clue = sketches[id], solved = bag.solvedSketch(id), other = partner(id)
  const complete = solved && bag.solvedSketch(other)
  const title = complete ? tr('Рисунок собран', 'Sketch complete') :
    solved ? tr('Половина рисунка', 'Half a sketch') : tr('Листок между страницами', 'A slip between the pages')
  const tab = `<button data-sketch-toggle aria-expanded="${open}"><span aria-hidden="true">✎</span>${title}</button>`
  if (!open || story() && !solved) return tab
  let body
  if (complete) {
    const project = sketchProject[id]
    body = `<div data-sketch-recipe>${craftArt(project, 1)}
      <div><strong>${tr(...craftStep(project, 1).name)}</strong>
      <small>${tr('Рецепт в инвентаре → Сборка', 'Recipe saved in Inventory → Craft')}</small></div></div>`
  } else if (solved) {
    const project = sketchProject[id], side = sketchPairs[project][0] === id ? 'left' : 'right'
    body = `<div data-sketch-saved>
      <div class="sketchHalf ${side}" aria-hidden="true">${craftArt(project, 1)}</div>
      <div>${tr(...clue.note)}
      <strong>${tr('Второй листок', 'Other half')} → ${tr(...topOf(other).name)}</strong></div></div>`
  } else {
    body = `<strong>${tr(...clue.question)}</strong>
      <div class="sketchChoices">${clue.choices.map((words, index) =>
        `<button data-sketch-answer="${index}">${tr(...words)}</button>`).join('')}</div>
      <small data-sketch-note role="status"></small>`
  }
  return tab + `<div class="sketchPaper">${body}</div>`
}

export function insertSketch(held, id, options) {
  if (!Object.hasOwn(sketches, id)) return
  const { bag, valid, sound } = options
  const slip = document.createElement('div')
  slip.className = 'sketchSlip'
  held.querySelector('h2').after(slip)
  // The notebook is rewritten after a signature, even a friend's.
  function show(open) {
    held.dataset.sketchOpen = open ? 'yes' : 'no'
    slip.innerHTML = sketchSlip(id, bag, open)
  }
  show(held.dataset.sketchOpen === 'yes')
  slip.onclick = e => {
    const button = e.target.closest('button')
    if (!button || !slip.isConnected || !valid()) return
    if (button.hasAttribute('data-sketch-toggle')) {
      const opening = held.dataset.sketchOpen !== 'yes'
      sound('rustle')
      if (opening && story() && !bag.solvedSketch(id)) return openRubbing(held, id, options)
      show(opening)
      if (opening && !bag.solvedSketch(id)) held.querySelector('ol').scrollTop = 0
    } else if (!story()) {
      const answer = Number(button.dataset.sketchAnswer)
      if (!bag.answerSketch(id, answer)) {
        slip.querySelector('[data-sketch-note]').textContent = answer === sketches[id].answer ?
          tr('Не удалось сохранить. Попробуйте ещё раз.', 'Couldn’t save. Try again.') : tr(...sketches[id].hint)
        return
      }
      sound('scratch')
      show(true)
    }
    slip.querySelector('[data-sketch-toggle]').focus({ preventScroll: true })
  }
}
