import { Trash2 } from 'lucide'
import { food } from './foodPlan.js'
import { titleOf } from './items.js'
import { tr } from './language.js'
import { choices } from './offers.js'

// Never interpret a held empty as permission to spend the rest of the
// stack. When the hand holds something else, name each spare pack by
// its source so that two empty bottles remain distinguishable.
export function binOffer(target, bag, heldPack, others = []) {
  const subject = target.at, list = [...others]
  const { spare } = bag.partsRoll()
  if (heldPack) {
    if (spare.has(heldPack)) list.unshift({ ...target, kind: 'discard', what: heldPack,
      subject, intent: 'discard-' + heldPack })
  } else if (spare.size) {
    // A recipe pin or handoff can change even a same-size stack.
    const contents = [...spare].map(([id, n]) => id + '_' + n).join('-')
    const count = [...spare.values()].reduce((a, b) => a + b)
    list.push({ ...target, kind: 'bin', what: true, count, subject, intent: 'tidy-' + contents,
      id: count === 1 ? spare.keys().next().value : undefined })
    if (count > 1) for (const what of spare.keys()) {
      list.push({ ...target, kind: 'discard', what, pocket: true, subject, intent: 'single-' + what })
    }
  }
  return choices(list)
}

export function binLabel({ kind, what, id, count, pocket }, menu) {
  const item = kind === 'discard' ? what : id
  if (item) {
    const pack = food(item)
    const name = pocket ? tr('Выбросить 1 шт.', 'Bin one empty') :
      tr('Выбросить ', 'Bin the ') + tr(...pack.ask)
    return [name + (menu ? ' · ' + titleOf(pack.of) : ''), Trash2, { item }]
  }
  return [menu ? tr('Выбросить свободную тару · ', 'Bin spare empties · ') + count
    : count > 1 ? tr('Выбросить пустое · ', 'Bin the empties · ') + count : tr('Выбросить', 'Put in the bin'), Trash2]
}
