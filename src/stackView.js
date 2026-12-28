import { Hand, Layers } from 'lucide'
import { itemPicture } from './craftMaterials.js'
import { kindName } from './items.js'
import { tr } from './language.js'

// A mixed slot has two different numbers: how many different things you
// can choose from and how much of the pictured one you actually have.
export const frontItem = place => place.items.find(i => i.id === place.id) ?? place
export const itemLabel = item => item.source ? item.name + ' · ' + item.source : item.name
export const stackLabel = place => kindName(place.slot) + ' · ' +
  tr('Вариантов', 'Choices') + ' ' + place.items.length + ' · ' + itemLabel(frontItem(place))

export function layers(place, icon) {
  return place.items.length < 2 ? '' :
    `<i class="slotLayers" aria-hidden="true">${icon(Layers, 13)}${place.items.length}</i>`
}

export function portions(item) {
  if (!(item.portions > 1 && item.rest < item.portions)) return ''
  return `<i class="slotPortions" aria-hidden="true"><i style="width:${100 * item.rest / item.portions}%"></i></i>`
}

export function portionLabel(item) {
  if (!(item.portions > 1 && item.rest < item.portions)) return ''
  return ' · ' + tr(`Осталось ${item.rest} из ${item.portions}`, `${item.rest} of ${item.portions} left`)
}

export function stackPicture(i, icon) {
  return `${itemPicture(i.id) || icon(i.shape, 30)}<span>${i.source || i.name}</span>${i.count === null ? '' : `<b>×${i.count}</b>`}
    ${i.held ? `<i aria-label="${tr('В руке', 'In hand')}" role="img">${icon(Hand, 14)}</i>` : ''}`
}
