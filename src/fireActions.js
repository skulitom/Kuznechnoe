import { Flame, FlameKindling } from 'lucide'
import { food } from './foodPlan.js'
import { tr } from './language.js'
import { choices } from './offers.js'
import { firePrompt } from './walkPrompt.js'

export function fireOffer(jobs, aim, near) {
  if (!jobs.length) return
  const [first] = jobs
  if (!first.fire) return { kind: 'hearth', what: first, off: near }
  const { at, off } = aim(first.fire)
  return choices(jobs.map(what => {
    const { act, fire, from } = what
    if (act === 'heat') return { kind: 'flask', what: act, intent: act, subject: fire, off, at }
    return { kind: 'hearth', what, off, at, intent: from ?? act, subject: fire }
  }))
}

export function fireLabel({ what }, menu) {
  const { act, count, need, id, from } = what
  const name = act === 'lay' ? tr('Сложить костёр', 'Build a campfire')
    : act === 'add' ? need ? tr('Добавить палку · ', 'Add a stick · ') + Math.min(count, need) + tr(' из ', ' of ') + need : tr('Подбросить палку', 'Add a stick')
      : act === 'light' ? tr('Разжечь костёр', 'Light the campfire')
        : act === 'skewer' ? skewerLabel(id, from, menu)
          : act === 'bury' ? tr('Закопать картошку в угли', 'Bury the potato in the coals') : tr('Достать картошку', 'Take out a potato')
  return [name, act === 'light' ? Flame : FlameKindling, firePrompt(what, from)]
}

function skewerLabel(id, from, menu) {
  if (menu) return tr('Насадить на палку · ', 'Skewer · ') + tr(...food(from).name)
  if (id === 'fire-bread') return tr('Насадить хлеб на палку', 'Put bread on a stick')
  if (id === 'fire-mushroom') return tr('Насадить гриб на палку', 'Put a mushroom on a stick')
  if (id === 'fire-fish' || id === 'fire-chunks') return tr('Насадить рыбу на палку', 'Put the fish on a stick')
  return tr('Насадить сосиску на палку', 'Put a sausage on a stick')
}
