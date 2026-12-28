import { Snowflake } from 'lucide'
import { choices } from './offers.js'
import { tr } from './language.js'
import { titleOf } from './items.js'

export function snowOffer(actions) {
  if (!actions.length || actions[0].act === 'start') return
  return choices(actions.map(what => {
    const { act, id, part, kind, off } = what
    const intent = part ? [act, part, kind].join('-') : act
    return { kind: 'lump', what, subject: id, intent, off }
  }))
}

export function snowLabel({ what: lump }) {
  const { act, part, help, item, count } = lump, dressed = act === 'wear' || act === 'bare'
  const name = tr(...dressed ? {
    arms: [['Вставить руку', 'Add an arm'], ['Вынуть руку', 'Take the arm out']], nose: [['Приделать нос', 'Give it a nose'], ['Снять нос', 'Take the nose off']],
    eyes: [['Сделать глаза', 'Give it eyes'], ['Снять глаза', 'Take the eyes off']], buttons: [['Сделать пуговицы', 'Give it buttons'], ['Снять пуговицы', 'Take the buttons off']],
    hat: [['Надеть на голову', 'Put it on its head'], ['Снять с головы', 'Take it off its head']],
  }[part][act === 'wear' ? 0 : 1] : { start: ['Катить ком', 'Roll a big snowball'], roll: help ? ['Помочь катить', 'Help push'] : ['Катить ком', 'Roll it'], drop: ['Отпустить ком', 'Let go of it'],
    top: ['Поставить сверху', 'Lift it on top'], off: ['Снять верхний ком', 'Take the top one off'], fix: ['Поправить голову', 'Straighten the head'] }[act])
  const material = item ? ' · ' + titleOf(item) + (count > 1 ? ' × ' + count : '') : ''
  return [name + material, Snowflake, { pose: dressed ? part : 'snow', item: item ?? (part === 'arms' ? 'sticks' : null) }]
}
