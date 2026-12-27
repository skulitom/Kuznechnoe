// The two missing parts share a single short clue. The full notes have both.
export function ingredientClue(card, button) {
  const current = card.querySelector('[data-ingredient][aria-expanded=true]')
  if (!current && !button) return
  current?.setAttribute('aria-expanded', 'false')
  const show = button && current !== button
  const clue = card.querySelector('.craftClue')
  clue.textContent = show ? button.dataset.hint : ''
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
  const clues = body.querySelectorAll('[data-ingredient][aria-expanded=true]')
  render('craft')
  const card = id => root.querySelector(`[data-project="${id}"]`)
  for (const note of notes) {
    const id = note.closest('[data-project]')?.dataset.project
    const target = id ? card(id)?.querySelector('details') : root.querySelector('.craftHints')
    if (target) target.open = true
  }
  for (const old of clues) {
    const project = card(old.closest('[data-project]').dataset.project)
    const button = project?.querySelector(`[data-ingredient="${old.dataset.ingredient}"]`)
    if (button) ingredientClue(project, button)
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
