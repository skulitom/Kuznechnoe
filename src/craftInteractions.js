import { craftResult } from './craftBook.js'

// Keep the feedback in view even when Ready filters out the finished card.
// Each timeout owns only its stamp, so it cannot dismiss a newer result.
export function showCraftResult(root, id, grade, icon) {
  const result = root.querySelector('.craftResult')
  if (!result) return
  result.innerHTML = craftResult(id, grade, icon)
  const stamp = result.firstElementChild
  setTimeout(() => stamp.remove(), 3500)
  root.querySelector(`[data-project="${id}"]`)?.classList.add('crafted')
}

// The two missing parts share a single short clue. The full notes have both.
export function ingredientClue(card, button) {
  const current = card.querySelector('[data-ingredient][aria-expanded=true]')
  if (!current && !button) return
  current?.setAttribute('aria-expanded', 'false')
  const show = button && current !== button
  const clue = card.querySelector('.craftClue')
  clue.classList.remove('restored')
  clue.textContent = show ? button.title + ' · ' + button.dataset.hint : ''
  if (show) {
    card.querySelector('details').open = false
    button.setAttribute('aria-expanded', 'true')
  }
}

// A trade, an unlock or a craft can replace the whole list. Restore by
// project and material, since the order and even the cost may have changed.
export function refreshCraft(root, render) {
  const body = root.querySelector('.craftBody')
  const top = body.scrollTop
  const active = document.activeElement
  const cardId = active.closest('[data-project]')?.dataset.project
  const notes = body.querySelectorAll('.craftAction details[open], .craftHints[open]')
  const missing = body.querySelectorAll('[data-ingredient]')
  const dishes = body.querySelectorAll('[data-recipe][open]')
  const stamp = root.querySelector('.craftStamp')
  render('craft')
  if (stamp) {
    stamp.classList.remove('fresh')
    root.querySelector('.craftResult')?.append(stamp)
  }
  const card = id => root.querySelector(`[data-project="${id}"]`)
  for (const dish of dishes) {
    const panel = root.querySelector(`[data-recipe="${dish.dataset.recipe}"]`)
    if (panel) {
      panel.classList.add('restored')
      panel.open = true
      if (dish.contains(active)) panel.querySelector('summary').focus({ preventScroll: true })
    }
  }
  for (const note of notes) {
    const id = note.closest('[data-project]')?.dataset.project
    const target = id ? card(id)?.querySelector('details') : root.querySelector('.craftHints')
    if (target) {
      target.classList.add('restored')
      target.open = true
    }
  }
  for (const old of missing) {
    const project = card(old.closest('[data-project]').dataset.project)
    if (!project) continue
    const kind = old.dataset.ingredient
    project.querySelector(`[data-supplied="${kind}"]`)?.classList.add('received')
    if (old.getAttribute('aria-expanded') === 'true') {
      const button = project.querySelector(`[data-ingredient="${kind}"]`)
      if (button) {
        ingredientClue(project, button)
        project.querySelector('.craftClue').classList.add('restored')
      }
    }
  }
  root.querySelector('.craftBody').scrollTop = top
  const ready = root.querySelector('[data-ready-only]:enabled')
  if (cardId) {
    const project = card(cardId)
    if (!project || (ready?.getAttribute('aria-pressed') === 'true' && !project.querySelector('[data-make]:enabled'))) {
      ready?.focus({ preventScroll: true })
      return
    }
    const control = active.matches('summary') ? 'summary' :
      active.dataset.ingredient ? `[data-ingredient="${active.dataset.ingredient}"]` :
      active.dataset.make ? '[data-make]:enabled' : null
    const focus = (control && project.querySelector(control)) || project
    focus.focus({ preventScroll: true })
  } else if (active.matches('[data-ready-only]')) ready?.focus({ preventScroll: true })
  else if (active.matches('.craftHints summary')) root.querySelector('.craftHints summary')?.focus({ preventScroll: true })
}
