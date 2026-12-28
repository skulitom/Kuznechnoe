import { Footprints, Snowflake } from 'lucide'
import { discId, sledId } from './sledPlan.js'
import { choices } from './offers.js'
import { tr } from './language.js'
import { titleOf } from './items.js'

// At the feet, after every aimed object and the fishing hole. Never
// offer to unclip the player's cleats while they are moving on the ice.
export function winterOffer(s, bag, player, sledding, available, angel) {
  const snow = angel && { kind: 'snow', what: angel, off: Infinity }
  if (s.season !== 3 || s.mode !== 'walk' || s.seat || s.jump || s.seatMotion || s.pitch < .4) return snow
  // onIce covers lake water. The rink and frozen streams also have an
  // ice surface, except when a bridge or roof supports the player.
  if (s.onIce || s.pitch >= 1.05 && !player.onRoof && player.sled.ice(s.x, s.z)) {
    if (s.pitch < 1.05 || !bag.craftGrade('cleats') || !available()) return snow
    const v = player.velocity()
    if (Math.hypot(v.x, v.z) >= .3) return snow
    const what = s.cleatsGrade ? 'unclip' : 'fit'
    return { kind: 'cleats', what, intent: what, subject: 'ice', off: Infinity }
  }
  const gear = [discId, sledId].filter(id => bag.portions(id) && !bag.lent.has(id))
  if (!gear.length || !available() || !sledding?.downhill()) return snow
  if (s.food === sledId) gear.reverse()
  const subject = Math.round(s.x) + '/' + Math.round(s.z)
  const rides = gear.map(what => ({ kind: 'downhill', what, intent: what, subject, off: Infinity }))
  if (snow) rides.unshift({ ...snow, intent: 'angel', subject })
  return choices(rides)
}

export function winterLabel({ kind, what }) {
  if (kind === 'snow') return [tr('Упасть в снег', 'Fall back in the snow'), Snowflake]
  if (kind === 'cleats') return [what === 'fit' ? tr('Надеть ледоступы', 'Fit cleats') : tr('Снять ледоступы', 'Remove cleats'), Footprints]
  return [what === discId ? tr('Сесть на ледянку', 'Sit on the snow slider') :
    tr('Сесть на санки', 'Sit on the sled'), Snowflake, { item: what }]
}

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
